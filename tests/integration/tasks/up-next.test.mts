import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import {
	createTaskWriter,
	createUpNextReader,
	notifyUpNext,
	releaseUpNext,
	sweepUpNext,
	type TaskContext,
	type TaskReply,
	type TaskWriter,
	withTaskWrite,
} from "../../../packages/domain/src/tasks/index.ts";
import { stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import { COMPUTED_RELEASE_SIGNS, STEPS } from "../../../packages/domain/src/tasks/steps.ts";
import { captureFacts } from "../../../packages/domain/src/intelligence/facts.ts";
import { createPhaseWriter, readCatalog } from "../../../packages/domain/src/phases/index.ts";
import { createLaunchWriter } from "../../../packages/domain/src/launch/index.ts";
import { compilePlanterDigest, renderPlanterDigest } from "../../../packages/domain/src/notifications/index.ts";
import type { RequestActor, WriteTx } from "../../../packages/domain/src/access/session.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { type Workspace, ok, refused } from "../../support/fixture.mts";

type Who = { id: string; actor: RequestActor };
type Value<F> = F extends (...args: never[]) => Promise<TaskReply<infer V>> ? V : never;
type Writes = {
	[K in keyof TaskWriter]: (
		tx: WriteTx,
		context: TaskContext,
		raw: unknown,
	) => Promise<TaskReply<Value<TaskWriter[K]>>>;
};
type Signs = Record<string, "met" | "not_met" | "unknown">;

let f: Awaited<ReturnType<typeof fixture>>;
let writer: TaskWriter;
let signs: Signs = {};
const reader = createUpNextReader({ criteria: async () => signs });
const phases = createPhaseWriter({ notices: async () => {} });
const launch = createLaunchWriter({ notices: async () => {} });
const rows = async <R extends Record<string, unknown>>(q: SQL) => (await f.admin.execute<R>(q)).rows;
const write = <K extends keyof Writes>(who: Who, op: K, input: object) =>
	withTaskWrite(f.db, who.actor, (tx, ctx) => (writer as unknown as Writes)[op](tx, ctx, input));
const answer = (who: Who, stepKey: string, choice: string, requestKey: string = randomUUID()) =>
	write(who, "answerUpNext", { requestKey, input: { stepKey, answer: choice } });
const upNext = (who: Who) => gatedTransaction(f.db, (tx) => reader.readUpNext(tx, who.actor));
const shown = async (who: Who) => ok(await upNext(who)).steps.map((s) => s.key);
const release = (w: Workspace) => f.db.transaction((tx) => releaseUpNext(tx, w.id));
const released = async (w: Workspace) =>
	(
		await rows<{ step_key: string }>(
			sql`SELECT step_key FROM up_next_step WHERE plant_id=${w.id} ORDER BY release_number, step_key`,
		)
	).map((r) => r.step_key);
const aWeekPasses = (w: Workspace) =>
	f.admin.execute(sql`UPDATE up_next_step SET released_at=released_at-interval '7 days',
	answered_at=answered_at-interval '7 days' WHERE plant_id=${w.id}`);
const inPhase = (w: Workspace, phase: number) => f.admin.execute(sql`UPDATE plant SET phase=${phase} WHERE id=${w.id}`);
const handled = (w: Workspace, keys: readonly string[]) =>
	f.admin.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,
	answer,answered_at,answered_phase)
	SELECT ${w.id}::uuid,k,0,'phase',0,false,clock_timestamp()-interval '30 days','declined',clock_timestamp()-interval '30 days',0
	FROM unnest(${sql.param([...keys])}::text[]) k`);
const notices = async (w: Workspace) => {
	await notifyUpNext(f.db, 1000);
	return rows<{ recipient_id: string; title: string; safe_body: string }>(
		sql`SELECT recipient_id::text, title, safe_body FROM notice WHERE tenant_id=${w.id} AND purpose='up_next'
		ORDER BY created_at, recipient_id`,
	);
};
const phaseKeys = (phase: number) => stepsOfPhase(phase).map((s) => s.key);
const waitingOn = (on: string) => (s: typeof STEPS.byKey extends Map<string, infer V> ? V : never) =>
	s.release?.on === on;

async function seated(w: Workspace, role: "owner" | "admin" | "member") {
	const a = await f.account();
	const seatId = await f.seat(a, w, role);
	return { ...a, seatId, actor: await f.actor(a.session) };
}
async function church(phase = 1) {
	const w = await f.workspace();
	await inPhase(w, phase);
	return { w, owner: await seated(w, "owner"), admin: await seated(w, "admin"), member: await seated(w, "member") };
}
async function movePhase(who: Who, w: Workspace, toPhase: number) {
	const [p] = await rows<{ revision: string }>(sql`SELECT revision::text FROM plant WHERE id=${w.id}`);
	const r = await phases.transition(f.db, who.actor, {
		requestKey: randomUUID(),
		expectedRevision: p!.revision,
		input: { toPhase, reason: "Ready for the next phase." },
	});
	assert.equal(r.status, "ok");
}

before(async () => {
	f = await fixture();
	writer = createTaskWriter({ reminders: async () => {} });
});
after(() => f.close());

test("AC:TARGET-TSK-010 every Everyfield step says what releases it, and each cause is used", () => {
	const raw: { articles: { steps: { key: string; release?: { on: string } }[] }[] } = JSON.parse(
		readFileSync(new URL("../../../docs/reference/wiki/steps.json", import.meta.url), "utf8"),
	);
	const causes = new Set(raw.articles.flatMap((a) => a.steps.map((s) => s.release?.on ?? "phase")));
	assert.deepEqual([...causes].sort(), ["first_vision_meeting", "launch_sunday", "phase", "sign", "step"]);
	const artifacts: { catalogs: { criteria: { phase: number; key: string }[] } } = JSON.parse(
		readFileSync(new URL("../../../packages/reference/src/artifacts.json", import.meta.url), "utf8"),
	);
	const signPhase = new Map(artifacts.catalogs.criteria.map((c) => [c.key, c.phase]));
	for (let phase = 0; phase <= 6; phase += 1)
		for (const s of stepsOfPhase(phase)) {
			if (s.release?.on === "sign") assert.equal(signPhase.get(s.release.sign), phase, s.key);
			if (s.release?.on === "step") assert.ok(phaseKeys(phase).includes(s.release.step), s.key);
		}
});

test("AC:TARGET-TSK-010 every sign a step waits on is one the facts sweep computes, so no step is unreleasable", async () => {
	const waited = new Set([...STEPS.byKey.values()].flatMap((s) => (s.release?.on === "sign" ? [s.release.sign] : [])));
	assert.deepEqual([...waited].sort(), [...COMPUTED_RELEASE_SIGNS].sort());
	const c = await church(1);
	const facts = await captureFacts(f.admin, c.w.id, null);
	for (const sign of COMPUTED_RELEASE_SIGNS) assert.ok(facts?.criteria[sign], sign);
});

test("AC:TARGET-TSK-010 a plant in a phase gets that phase's steps in article order, never more than 3 new in 7 days, and each Owner and Admin one notice per release", async () => {
	const c = await church(1);
	const open = stepsOfPhase(1).filter((s) => !s.release);
	await release(c.w);
	assert.deepEqual(
		await released(c.w),
		open
			.slice(0, 3)
			.map((s) => s.key)
			.sort(),
	);
	assert.deepEqual(
		await shown(c.owner),
		open.slice(0, 3).map((s) => s.key),
	);
	await release(c.w);
	assert.equal((await released(c.w)).length, 3, "no fourth step inside the same 7 days");
	const name = (await readCatalog()).phases[1]!.name;
	const first = await notices(c.w);
	assert.deepEqual(first.map((n) => n.recipient_id).sort(), [c.owner.id, c.admin.id].sort());
	assert.deepEqual(
		first.map((n) => [n.title, n.safe_body]),
		[0, 1].map(() => [`New steps for ${name}`, "A few suggested steps are ready in Up next. Add what fits."]),
	);
	await aWeekPasses(c.w);
	await release(c.w);
	assert.deepEqual((await released(c.w)).length, 6);
	assert.deepEqual(
		await shown(c.admin),
		open.slice(0, 6).map((s) => s.key),
	);
	assert.equal((await notices(c.w)).length, 4, "one more notice each for the second release");
	const view = ok(await upNext(c.owner));
	assert.deepEqual([view.phase, view.later, view.handled, view.ready], [{ phase: 1, name }, 0, false, null]);
	assert.doesNotMatch(JSON.stringify(view), /\b(due|overdue|late|behind)\b/i);
});

test("AC:TARGET-TSK-010 each step links its article on the plant's preferred source that has a copy, else the next source, and one person's default changes nothing", async () => {
	const c = await church(0);
	const network = await f.workspace("sending_network");
	const GLOBAL = "00000000-0000-0000-0000-000000000000";
	const hash = () => randomBytes(32).toString("hex");
	const run = (q: SQL) => f.admin.execute(q);
	await run(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,
	share_ministry_teams,share_wiki,share_activity,shared_findings)
	VALUES(gen_random_uuid(),${c.w.id},${network.id},clock_timestamp(),false,false,false,false,true,false,false)`);
	const wiki = randomUUID(),
		section = randomUUID();
	await run(
		sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${section},'section',${section},${GLOBAL})`,
	);
	await run(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,complete_at,validated_at,
	approval_locator,approval_hash,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
	VALUES(${wiki},${wiki},'memory://up-next',${hash()},'validated',clock_timestamp(),clock_timestamp(),'memory://approval',
	${hash()},'v','profile',1,${GLOBAL},0)`);
	await run(sql`INSERT INTO reference_activation(id,release_id,activation_number,activated_at,actor_tombstone,reason,expected_prior_number)
	SELECT gen_random_uuid(),${wiki},coalesce(max(activation_number),0)+1,clock_timestamp(),'synthetic','up-next',
	coalesce(max(activation_number),0) FROM reference_activation`);
	const revision = async (step: string, tenant: string, title: string) => {
		const s = STEPS.byKey.get(step)!;
		const id = randomUUID();
		await run(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${s.articleId},'article',${s.slug},${GLOBAL})
		ON CONFLICT DO NOTHING`);
		await run(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,
		content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,related_slugs)
		VALUES(${id},${s.articleId},${tenant},${tenant === GLOBAL ? wiki : null},1,${title},${s.slug},${title},${title},
		${tenant === GLOBAL ? "safe_mdx" : "safe_nodes"},0,1,${hash()},clock_timestamp(),true,1,${section},ARRAY[]::text[])`);
		return id;
	};
	const upstream = await revision("vision-summary", GLOBAL, "Defining Your Church Values");
	await revision("intercessors", GLOBAL, "Is Church Planting Your Calling?");
	const copy = await revision("vision-summary", network.id, "Our values, network edition");
	await run(sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,current_revision_id,draft_revision_id,
	based_on_upstream_id,revision) VALUES(gen_random_uuid(),${network.id},${STEPS.byKey.get("vision-summary")!.articleId},
	'published',${copy},NULL,${upstream},1)`);
	await release(c.w);
	const view = ok(await upNext(c.owner));
	const links = Object.fromEntries(view.steps.map((s) => [s.key, s.article && [s.article.title, s.article.source]]));
	assert.deepEqual(links["vision-summary"], [
		"Our values, network edition",
		{ kind: "organization", organizationId: network.id, name: "Synthetic organization" },
	]);
	assert.deepEqual(links["intercessors"], ["Is Church Planting Your Calling?", { kind: "global", name: "Everyfield" }]);
	await run(sql`INSERT INTO wiki_default_source(account_id,plant_id,organization_id,updated_at)
	VALUES(${c.owner.id},${c.w.id},NULL,clock_timestamp())`);
	assert.deepEqual(ok(await upNext(c.owner)), view, "a personal default leaves Up next as it was");
});

test("AC:TARGET-TSK-010 a phase move releases that phase's first steps at once and marks them as after the move", async () => {
	const c = await church(1);
	await movePhase(c.owner, c.w, 3);
	const firstThree = stepsOfPhase(3)
		.filter((s) => !s.release)
		.slice(0, 3)
		.map((s) => s.key);
	const view = ok(await upNext(c.owner));
	assert.deepEqual([view.steps.map((s) => s.key), view.moved], [firstThree, true]);
	assert.equal(view.phase.phase, 3);
});

test("AC:TARGET-TSK-010 after a move the new phase's steps lead Up next, and earlier phases' open steps follow them", async () => {
	const c = await church(1);
	await release(c.w);
	const earlier = await shown(c.owner);
	assert.ok(earlier.length > 0);
	await aWeekPasses(c.w);
	await movePhase(c.owner, c.w, 3);
	const view = ok(await upNext(c.owner));
	const keys = view.steps.map((s) => s.key);
	const current = new Set(phaseKeys(3));
	const lead = keys.filter((k) => current.has(k));
	assert.ok(lead.length > 0);
	assert.deepEqual(keys, [...lead, ...earlier], "Phase 3 steps first, then the unanswered Phase 1 steps");
	assert.equal(view.moved, true);
});

test("AC:TARGET-TSK-010 Launch Sunday set the first time releases the steps that wait on it, and a later date change releases nothing", async () => {
	const c = await church(2);
	const gated = stepsOfPhase(2)
		.filter(waitingOn("launch_sunday"))
		.map((s) => s.key);
	await handled(
		c.w,
		phaseKeys(2).filter((k) => !gated.includes(k)),
	);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), []);
	const date = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
	const set = await launch.schedule(f.db, c.owner.actor, {
		requestKey: randomUUID(),
		expectedRevision: "1",
		input: { date: date(120), reason: null },
	});
	assert.equal(set.status, "ok");
	assert.deepEqual((await shown(c.owner)).sort(), [...gated].sort());
	const [l] = await rows<{ revision: string }>(sql`SELECT revision::text FROM launch WHERE plant_id=${c.w.id}`);
	await launch.schedule(f.db, c.owner.actor, {
		requestKey: randomUUID(),
		expectedRevision: l!.revision,
		input: { date: date(140), reason: "The venue moved us." },
	});
	assert.equal((await released(c.w)).length, phaseKeys(2).length);
	const titles = (await notices(c.w)).map((n) => n.title);
	assert.deepEqual(titles, ["New steps now that Launch Sunday is set", "New steps now that Launch Sunday is set"]);
});

test("AC:TARGET-TSK-010 the first finalized Vision Meeting releases the steps that wait on it", async () => {
	const c = await church(1);
	const gated = stepsOfPhase(1)
		.filter(waitingOn("first_vision_meeting"))
		.map((s) => s.key);
	await handled(
		c.w,
		phaseKeys(1).filter((k) => !gated.includes(k)),
	);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), []);
	const meeting = (n: number) =>
		f.admin
			.execute(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,
		status,attendance_revision,vision_number,finalized_at) VALUES(gen_random_uuid(),${c.w.id},'vision_meeting',${`Vision Meeting ${n}`},
		'2026-11-10','18:00','America/Chicago','2026-11-10T23:00:00Z','1','completed',1,${n},clock_timestamp())`);
	await meeting(1);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), gated.slice(0, 3));
	await meeting(2);
	await release(c.w);
	assert.equal(
		(await released(c.w)).length,
		phaseKeys(1).length - gated.length + 3,
		"a second meeting releases nothing",
	);
});

test("AC:TARGET-TSK-010 a step that waits on another is released only once that step's task is completed or marked Not for us", async () => {
	const c = await church(1);
	const keep = ["prepare-talk", "set-the-room", "invite-list", "send-invitations"];
	await handled(
		c.w,
		phaseKeys(1).filter((k) => !keep.includes(k)),
	);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), ["prepare-talk", "invite-list"]);
	const added = ok(await answer(c.admin, "prepare-talk", "add"));
	assert.ok(added.task);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), ["invite-list"], "set-the-room waits until prepare-talk is done");
	const [t] = await rows<{ revision: string }>(sql`SELECT revision::text FROM task WHERE id=${added.task!.id}`);
	ok(
		await write(c.admin, "complete", {
			requestKey: randomUUID(),
			expectedRevision: t!.revision,
			input: { taskId: added.task!.id },
		}),
	);
	assert.deepEqual(await shown(c.owner), ["set-the-room", "invite-list"]);
	await aWeekPasses(c.w);
	ok(await answer(c.owner, "invite-list", "decline"));
	assert.deepEqual(await shown(c.owner), ["set-the-room", "send-invitations"]);
	const titles = (await notices(c.w)).map((n) => n.title);
	assert.deepEqual(titles.slice(-2), ["New steps are ready", "New steps are ready"]);
});

test("AC:TARGET-TSK-010 a step that waits on a phase sign is released once the sign shows Met", async () => {
	const c = await church(1);
	const gated = stepsOfPhase(1).find(waitingOn("sign"))!;
	assert.equal(gated.release?.on === "sign" && gated.release.sign, "committed_adults");
	await handled(
		c.w,
		phaseKeys(1).filter((k) => k !== gated.key),
	);
	const withSigns = (met: string[]) => f.db.transaction((tx) => releaseUpNext(tx, c.w.id, { met }));
	await withSigns(["growth_trajectory"]);
	await release(c.w);
	assert.deepEqual(await shown(c.owner), []);
	await withSigns(["committed_adults"]);
	assert.deepEqual(await shown(c.owner), [gated.key]);
	assert.deepEqual(
		(await notices(c.w)).map((n) => n.title),
		["New steps are ready", "New steps are ready"],
	);
});

test("AC:TARGET-TSK-010 INV-idempotency Add makes one undated task for whoever clicked, and Add, Not for us or a deleted task keep a step out of Up next for good", async () => {
	const c = await church(1);
	await release(c.w);
	const [a, b, d] = await shown(c.owner);
	const key = randomUUID();
	const first = ok(await answer(c.admin, a!, "add", key));
	assert.deepEqual(ok(await answer(c.admin, a!, "add", key)), first, "a retry returns the same answer");
	refused(await answer(c.owner, a!, "add"), "conflict");
	const tasks = await rows<{ id: string; due_kind: string; a: string }>(
		sql`SELECT t.id, t.due_kind, ta.account_id::text a FROM task t JOIN task_assignee ta ON ta.task_id=t.id
		WHERE t.plant_id=${c.w.id} AND t.step_key=${a!}`,
	);
	assert.deepEqual(
		tasks.map((t) => [t.due_kind, t.a]),
		[["undated", c.admin.id]],
	);
	ok(await answer(c.owner, b!, "decline"));
	ok(await answer(c.owner, d!, "add"));
	const [gone] = await rows<{ id: string; revision: string }>(
		sql`SELECT id, revision::text FROM task WHERE plant_id=${c.w.id} AND step_key=${d!}`,
	);
	ok(
		await write(c.owner, "delete", {
			requestKey: randomUUID(),
			expectedRevision: gone!.revision,
			input: { taskId: gone!.id },
		}),
	);
	const fromArticle = stepsOfPhase(2).filter((s) => !s.release)[0]!.key;
	ok(
		await write(c.owner, "addSteps", {
			requestKey: randomUUID(),
			input: { stepKeys: [fromArticle], assigneeId: c.owner.id },
		}),
	);
	await movePhase(c.owner, c.w, 2);
	await aWeekPasses(c.w);
	await release(c.w);
	await movePhase(c.owner, c.w, 1);
	await release(c.w);
	const all = [...(await shown(c.owner)), ...(await shown(c.admin))];
	for (const k of [a, b, d, fromArticle]) assert.ok(!all.includes(k!), `${k} never shows again`);
	assert.ok(!(await released(c.w)).includes(fromArticle), "a step already in the tasks is never released");
});

test("AC:TARGET-TSK-010 Later hides a step until 14 days pass or the next phase move, and Undo brings it back", async () => {
	const c = await church(1);
	await release(c.w);
	const [a, b] = await shown(c.owner);
	ok(await answer(c.owner, a!, "later"));
	ok(await answer(c.owner, b!, "later"));
	let view = ok(await upNext(c.admin));
	assert.deepEqual([view.steps.map((s) => s.key).includes(a!), view.later], [false, 2]);
	ok(await answer(c.owner, b!, "restore"));
	assert.ok((await shown(c.owner)).includes(b!));
	ok(await answer(c.owner, b!, "later"));
	await f.admin.execute(sql`UPDATE up_next_step SET answered_at=answered_at-interval '14 days'
	WHERE plant_id=${c.w.id} AND step_key=${a!}`);
	view = ok(await upNext(c.owner));
	assert.deepEqual(
		[view.steps.map((s) => s.key).includes(a!), view.steps.map((s) => s.key).includes(b!), view.later],
		[true, false, 1],
	);
	await movePhase(c.owner, c.w, 2);
	assert.ok((await shown(c.owner)).includes(b!), "the next phase move brings it back");
	const counted = await rows<{ n: number }>(
		sql`SELECT count(*)::int n FROM up_next_step WHERE plant_id=${c.w.id} AND step_key IN (${a!}, ${b!})`,
	);
	assert.equal(counted[0]!.n, 2, "a returning step is not released again");
});

test("AC:TARGET-TSK-010 every sign Met shows one phase-ready card until it is dismissed, and it returns after a sign changes", async () => {
	const c = await church(1);
	const catalog = await readCatalog();
	const all = (status: "met" | "not_met"): Signs =>
		Object.fromEntries(catalog.phases[1]!.criteria.map((k) => [k.key, status]));
	signs = all("met");
	try {
		const view = ok(await upNext(c.owner));
		assert.deepEqual(view.ready, { next: { phase: 2, name: catalog.phases[2]!.name } });
		ok(await write(c.admin, "dismissPhaseReady", { requestKey: randomUUID(), input: { phase: 1 } }));
		assert.equal(ok(await upNext(c.owner)).ready, null);
		await sweepUpNext(f.db, 1000);
		assert.deepEqual(ok(await upNext(c.owner)).ready, view.ready, "the sweep saw a sign not Met");
		const [p] = await rows<{ phase: number }>(sql`SELECT phase FROM plant WHERE id=${c.w.id}`);
		assert.equal(p!.phase, 1, "nothing moves the phase");
	} finally {
		signs = {};
	}
});

test("AC:TARGET-TSK-010 a Member sees no Up next and every Up next command refuses them with nothing changed", async () => {
	const c = await church(1);
	await release(c.w);
	const [a] = await shown(c.owner);
	assert.equal(refused(await upNext(c.member)).code, "unavailable");
	for (const choice of ["add", "later", "decline", "restore"])
		assert.equal(refused(await answer(c.member, a!, choice)).code, "unavailable");
	assert.equal(
		refused(await write(c.member, "dismissPhaseReady", { requestKey: randomUUID(), input: { phase: 1 } })).code,
		"unavailable",
	);
	assert.deepEqual(await shown(c.owner), (await released(c.w)).length ? await shown(c.admin) : []);
	const changed = await rows<{ n: number }>(
		sql`SELECT count(*)::int n FROM up_next_step WHERE plant_id=${c.w.id} AND answer IS NOT NULL`,
	);
	assert.equal(changed[0]!.n, 0);
	assert.equal((await notices(c.w)).filter((n) => n.recipient_id === c.member.id).length, 0);
});

test("AC:TARGET-TSK-010 the planter digest carries one Up next line for steps released in its period", async () => {
	const c = await church(1);
	const since = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
	const asOf = new Date(Date.now() + 60_000).toISOString();
	const through = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
	const before = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.owner.id, asOf, through, since });
	assert.equal(before.upNext, null);
	await release(c.w);
	const digest = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.owner.id, asOf, through, since });
	const name = (await readCatalog()).phases[1]!.name;
	assert.deepEqual(digest.upNext, { count: 3, phaseName: name });
	const text = renderPlanterDigest({ start: since, end: through, today: since, ...digest });
	assert.deepEqual(text.lines, [`Up next: 3 new suggested steps for ${name}.`]);
	const member = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.member.id, asOf, through, since });
	assert.equal(member.live, false, "Members never get a planter digest");
});
