import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import { type Workspace, ok, refused } from "../../support/fixture.mts";
import { createLaunchReader, createLaunchWriter } from "../../../packages/domain/src/launch/index.ts";

let f: Awaited<ReturnType<typeof fixture>>;
let reader: ReturnType<typeof createLaunchReader>;
let writer: ReturnType<typeof createLaunchWriter>;
type Row = Record<string, unknown>;
const one = async <R extends Row = Row>(q: SQL) => (await f.admin.execute<R>(q)).rows[0]!;
type Who = { actor: Parameters<typeof reader.readPlan>[1] };
const plan = async (who: Who) => ok(await reader.readPlan(f.db, who.actor)).plan;
const journal = async (who: Who) => ok(await reader.readJournal(f.db, who.actor)).entries;
const setGoal = async (who: Who, goal: unknown, requestKey = randomUUID(), expectedRevision?: string) =>
	writer.setTeamGoal(f.db, who.actor, {
		requestKey,
		expectedRevision: expectedRevision ?? (await plan(who)).revision,
		input: { goal },
	});
const goalRow = (w: { id: string }) =>
	one<{ team_goal: number | null; revision: string }>(
		sql`SELECT team_goal,revision::text FROM launch WHERE plant_id=${w.id}`,
	);
const goalAudits = (w: { id: string }) =>
	f.admin
		.execute<{ kind: string; before: unknown; after: unknown; event: string; actor: string }>(
			sql`SELECT kind,before_value AS before,after_value AS after,metadata->>'event' AS event,actor_id::text AS actor
		FROM audit_event WHERE tenant_id=${w.id} AND metadata->>'event' LIKE 'team_goal_%' ORDER BY occurred_at,id`,
		)
		.then((r) => r.rows);
const footprint = (w: { id: string }) =>
	one(sql`SELECT
		(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'stage',stage,'state',state,'revision',revision::text) ORDER BY id),'[]')
			FROM person WHERE tenant_id=${w.id}) people,
		(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'status',status,'revision',revision::text) ORDER BY id),'[]')
			FROM task WHERE plant_id=${w.id}) tasks,
		(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'done',completed_at,'revision',revision::text) ORDER BY id),'[]')
			FROM launch_milestone WHERE plant_id=${w.id}) milestones,
		(SELECT count(*)::int FROM phase_transition WHERE plant_id=${w.id}) moves,
		(SELECT jsonb_build_object('phase',phase,'material',material_revision::text) FROM plant WHERE id=${w.id}) plant,
		(SELECT to_jsonb(l)-'team_goal'-'revision' FROM launch l WHERE plant_id=${w.id}) launch,
		(SELECT count(*)::int FROM audit_event WHERE tenant_id=${w.id}) audits,
		(SELECT count(*)::int FROM job WHERE tenant_id=${w.id}) jobs,
		(SELECT count(*)::int FROM notice WHERE tenant_id=${w.id}) notices`);

async function seated(w: Workspace, role: "owner" | "admin" | "member", name: string) {
	const a = await f.account();
	await f.admin.execute(
		sql`UPDATE auth_user SET name=${name} WHERE id=(SELECT auth_user_id FROM account WHERE id=${a.id})`,
	);
	await f.seat(a, w, role);
	return { ...a, actor: await f.actor(a.session) };
}
async function people(w: { id: string }, stage: string, n: number, state = "live") {
	const ids: string[] = [];
	for (let i = 0; i < n; i++) {
		const id = randomUUID();
		ids.push(id);
		await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
			commitment_state,pipeline_position,state,retired_at,created_at)
			VALUES(${id},${w.id},${w.id},${`${stage} ${i}`},'other',${stage},'adult','unknown',${String(i + 1)},${state},
			${state === "live" ? null : sql`clock_timestamp()`},clock_timestamp())`);
	}
	return ids;
}
async function church() {
	const w = await f.workspace("plant");
	await f.admin.execute(sql`UPDATE plant SET name='Harvest Point', timezone='America/Chicago' WHERE id=${w.id}`);
	const owner = await seated(w, "owner", "Olivia Owner");
	const admin = await seated(w, "admin", "Adam Admin");
	const member = await seated(w, "member", "Mia Member");
	const team = await people(w, "launch_team", 14);
	const core = await people(w, "core_group", 3);
	await people(w, "launch_team", 2, "retired");
	return { w, owner, admin, member, team, core };
}

before(async () => {
	f = await fixture();
	reader = createLaunchReader();
	writer = createLaunchWriter({ notices: async () => {} });
});
after(() => f?.close());

test("AC:CASE-LCH-012 with no goal recorded the plan shows the live Launch team count and no goal, with nothing in its place", async () => {
	const c = await church();
	for (const who of [c.owner, c.admin, c.member])
		assert.deepEqual((await plan(who)).launchTeam, { count: 14, goal: null });
	const other = await f.workspace("plant");
	await people(other, "launch_team", 4);
	assert.equal((await plan(c.owner)).launchTeam.count, 14, "another church's people never count");
});

test("AC:CASE-LCH-012 the Owner sets, changes and clears the goal; each is revision-checked, read back and in Launch history with the old and new goal", async () => {
	const c = await church();
	const set = ok(await setGoal(c.owner, 30));
	assert.equal(set.outcome, "changed");
	assert.deepEqual(set.plan.launchTeam, { count: 14, goal: 30 });
	assert.deepEqual((await plan(c.member)).launchTeam, { count: 14, goal: 30 }, "a fresh read keeps it");
	assert.equal((await goalRow(c.w)).team_goal, 30);

	const changed = ok(await setGoal(c.owner, "40"));
	assert.deepEqual([changed.outcome, changed.plan.launchTeam.goal], ["changed", 40]);
	const same = ok(await setGoal(c.owner, 40));
	assert.equal(same.outcome, "noop", "saving the same goal writes nothing");
	const cleared = ok(await setGoal(c.owner, null));
	assert.deepEqual([cleared.outcome, cleared.plan.launchTeam], ["changed", { count: 14, goal: null }]);
	assert.equal((await goalRow(c.w)).team_goal, null);

	assert.deepEqual(
		(await goalAudits(c.w)).map((a) => [a.event, a.kind, a.before, a.after, a.actor]),
		[
			["team_goal_set", "create", { teamGoal: null }, { teamGoal: 30 }, c.owner.id],
			["team_goal_changed", "edit", { teamGoal: 30 }, { teamGoal: 40 }, c.owner.id],
			["team_goal_cleared", "remove", { teamGoal: 40 }, { teamGoal: null }, c.owner.id],
		],
	);
	const history = (await journal(c.owner)).filter((e) => e.change.kind === "team_goal");
	assert.deepEqual(
		history.map((e) => [e.change, e.actor?.displayName]),
		[
			[{ kind: "team_goal", from: 40, to: null }, "Olivia Owner"],
			[{ kind: "team_goal", from: 30, to: 40 }, "Olivia Owner"],
			[{ kind: "team_goal", from: null, to: 30 }, "Olivia Owner"],
		],
	);
});

test("AC:CASE-LCH-012 a goal that is not a whole number from 1 to 10,000 is refused and the recorded goal stays", async () => {
	const c = await church();
	ok(await setGoal(c.owner, 30));
	const kept = await goalRow(c.w);
	for (const bad of [0, -5, 12.5, 10001, "0", "-5", "12.5", "10001", "1e3", "thirty", "30 people", "", "   "]) {
		refused(await setGoal(c.owner, bad), "invalid_goal");
		assert.deepEqual(await goalRow(c.w), kept, `${JSON.stringify(bad)} changed nothing`);
	}
	refused(await setGoal(c.owner, true), "invalid_input");
	assert.equal(ok(await setGoal(c.owner, " 10000 ")).plan.launchTeam.goal, 10000);
	assert.equal(ok(await setGoal(c.owner, 1)).plan.launchTeam.goal, 1);
});

test("AC:CASE-LCH-012 an Admin sets, changes and clears the goal; a Member reads it and their write is refused with nothing saved", async () => {
	const c = await church();
	assert.equal(ok(await setGoal(c.admin, 25)).plan.launchTeam.goal, 25);
	assert.equal(ok(await setGoal(c.admin, 35)).plan.launchTeam.goal, 35);
	const before = await footprint(c.w);
	const row = await goalRow(c.w);
	for (const goal of [50, null]) refused(await setGoal(c.member, goal), "access_denied");
	assert.deepEqual(await footprint(c.w), before, "a Member's write saves nothing");
	assert.deepEqual(await goalRow(c.w), row);
	assert.deepEqual((await plan(c.member)).launchTeam, { count: 14, goal: 35 });
	assert.equal(ok(await setGoal(c.admin, null)).plan.launchTeam.goal, null);
	assert.deepEqual(
		(await goalAudits(c.w)).map((a) => [a.event, a.actor]),
		[
			["team_goal_set", c.admin.id],
			["team_goal_changed", c.admin.id],
			["team_goal_cleared", c.admin.id],
		],
	);
});

test("AC:CASE-LCH-012 a save against a stale plan is refused and the newer plan kept; the same request sent twice saves once", async () => {
	const c = await church();
	const loaded = (await plan(c.owner)).revision;
	ok(
		await writer.schedule(f.db, c.admin.actor, {
			requestKey: randomUUID(),
			expectedRevision: loaded,
			input: { date: "2027-03-07", reason: null },
		}),
	);
	const newer = await footprint(c.w);
	refused(await setGoal(c.owner, 30, randomUUID(), loaded), "conflict");
	assert.deepEqual(await footprint(c.w), newer);
	assert.equal((await plan(c.owner)).launch?.targetDate, "2027-03-07", "the newer plan stays");

	const requestKey = randomUUID();
	const revision = (await plan(c.owner)).revision;
	const first = ok(await setGoal(c.owner, 30, requestKey, revision));
	const again = ok(await setGoal(c.owner, 30, requestKey, revision));
	assert.deepEqual([first.outcome, again.outcome], ["changed", "changed"]);
	assert.equal((await goalAudits(c.w)).length, 1, "saved once");
	assert.equal((await goalRow(c.w)).revision, String(BigInt(revision) + 1n));
	refused(await setGoal(c.owner, 31, requestKey, revision), "idempotency_conflict");
});

test("AC:CASE-LCH-012 a goal write touches only the launch row and its audit row; the count follows People moving in and out of Launch team", async () => {
	const c = await church();
	ok(
		await writer.schedule(f.db, c.owner.actor, {
			requestKey: randomUUID(),
			expectedRevision: (await plan(c.owner)).revision,
			input: { date: "2027-03-07", reason: null },
		}),
	);
	const before = await footprint(c.w);
	const revision = (await goalRow(c.w)).revision;
	ok(await setGoal(c.owner, 30));
	const afterSet = await footprint(c.w);
	assert.deepEqual(
		{ ...afterSet, audits: null },
		{ ...before, audits: null },
		"no person, stage, task, milestone, phase or launch field changed",
	);
	assert.equal(afterSet.audits, Number(before.audits) + 1, "one audit row");
	assert.equal((await goalRow(c.w)).revision, String(BigInt(revision) + 1n));
	assert.equal(
		(
			await one<{ n: number }>(
				sql`SELECT count(*)::int n FROM person WHERE tenant_id=${c.w.id} AND stage='launch_team' AND state='live'`,
			)
		).n,
		14,
	);

	await f.admin.execute(sql`UPDATE person SET stage='launch_team' WHERE id=${c.core[0]!}`);
	assert.deepEqual((await plan(c.owner)).launchTeam, { count: 15, goal: 30 });
	await f.admin.execute(
		sql`UPDATE person SET stage='core_group' WHERE id=ANY(${sql.param(c.team.slice(0, 2))}::uuid[])`,
	);
	assert.deepEqual((await plan(c.owner)).launchTeam, { count: 13, goal: 30 });
});
