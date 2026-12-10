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
import { LAUNCH_WEEK_STEPS, stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import { COMPUTED_RELEASE_SIGNS, STEPS } from "../../../packages/domain/src/tasks/steps.ts";
import { captureFacts } from "../../../packages/domain/src/intelligence/facts.ts";
import { lensesOf } from "../../../packages/domain/src/intelligence/views.ts";
import type { DraftOutput, LensKey } from "../../../packages/contracts/src/intelligence/index.ts";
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
const launchIn = (w: Workspace, days: number) =>
	f.admin.execute(sql`INSERT INTO launch(plant_id,status,target_date)
	SELECT p.id,'scheduled',(clock_timestamp() AT TIME ZONE p.timezone)::date+${days}::int FROM plant p WHERE p.id=${w.id}
	ON CONFLICT (plant_id) DO UPDATE SET status='scheduled',target_date=excluded.target_date`);
const firstOpen = (phase: number) =>
	stepsOfPhase(phase)
		.filter((s) => !s.release && !LAUNCH_WEEK_STEPS.includes(s.key))
		.slice(0, 3)
		.map((s) => s.key);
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
	await f.admin.execute(sql`UPDATE plant SET onboarding_completed_at=clock_timestamp() WHERE id=${w.id}`);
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

async function wikiRelease() {
	const GLOBAL = "00000000-0000-0000-0000-000000000000";
	const hash = () => randomBytes(32).toString("hex");
	const run = (q: SQL) => f.admin.execute(q);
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
	return { GLOBAL, run, revision };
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
		[0, 1].map(() => [
			"New steps for Core Group Development",
			"A few suggested steps are ready in Up next. Add what fits.",
		]),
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
	const { GLOBAL, run, revision } = await wikiRelease();
	await run(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,
	share_ministry_teams,share_wiki,share_activity,shared_findings)
	VALUES(gen_random_uuid(),${c.w.id},${network.id},clock_timestamp(),false,false,false,false,true,false,false)`);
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

test("AC:TARGET-TSK-010 a plant set up as Launch Sunday moves back to Pre-launch and forward again in its first week, and Up next follows each move", async () => {
	const c = await church(5);
	await launchIn(c.w, 5);
	await release(c.w);
	const [added, declined, open] = await shown(c.owner);
	assert.ok(phaseKeys(5).includes(open!));
	ok(await answer(c.owner, added!, "add"));
	ok(await answer(c.owner, declined!, "decline"));
	const manual = ok(
		await write(c.owner, "create", { requestKey: randomUUID(), input: { title: "Book the school gym" } }),
	);
	const [step] = await rows<{ id: string; revision: string }>(
		sql`SELECT id::text, revision::text FROM task WHERE plant_id=${c.w.id} AND step_key=${added!}`,
	);
	ok(
		await write(c.owner, "complete", {
			requestKey: randomUUID(),
			expectedRevision: step!.revision,
			input: { taskId: step!.id },
		}),
	);
	const tasks = () =>
		rows<{ id: string; status: string; step_key: string | null }>(
			sql`SELECT id::text, status, step_key FROM task WHERE plant_id=${c.w.id} AND deleted_at IS NULL ORDER BY id`,
		);
	const before = await tasks();
	const status = new Map(before.map((t) => [t.id, t.status]));
	assert.deepEqual([status.get(step!.id), status.get(manual.task.id)], ["complete", "not_started"]);
	const prelaunch = stepsOfPhase(4)
		.filter((s) => !s.release)
		.slice(0, 3)
		.map((s) => s.key);

	await movePhase(c.owner, c.w, 4);
	let view = ok(await upNext(c.owner));
	assert.deepEqual([view.phase.phase, view.steps.map((s) => s.key), view.moved], [4, prelaunch, true]);
	assert.deepEqual(await shown(c.admin), prelaunch, "a fresh read shows the same Pre-launch steps");
	assert.deepEqual(await tasks(), before, "moving back loses no task and changes no status");

	await movePhase(c.owner, c.w, 5);
	view = ok(await upNext(c.owner));
	const keys = view.steps.map((s) => s.key);
	assert.equal(view.phase.phase, 5);
	assert.deepEqual(
		keys.slice(0, 3).map((k) => phaseKeys(5).includes(k)),
		[true, true, true],
	);
	assert.equal(keys[0], open, "the step left open in Launch Sunday is back first");
	assert.deepEqual(keys.slice(3), prelaunch, "Pre-launch steps follow, never on top");
	assert.equal(new Set(keys).size, keys.length);
	for (const k of [added!, declined!]) assert.ok(!keys.includes(k), `${k} answered before the moves stays answered`);
	const counted = await rows<{ step_key: string; n: number; answer: string | null }>(
		sql`SELECT step_key, count(*)::int n, min(answer) answer FROM up_next_step WHERE plant_id=${c.w.id}
		AND step_key IN (${added!}, ${declined!}, ${open!}) GROUP BY step_key ORDER BY step_key`,
	);
	assert.deepEqual(Object.fromEntries(counted.map((r) => [r.step_key, [r.n, r.answer]])), {
		[added!]: [1, null],
		[declined!]: [1, "declined"],
		[open!]: [1, null],
	});
	assert.deepEqual(await tasks(), before, "moving forward again loses no task and changes no status");

	await movePhase(c.owner, c.w, 4);
	assert.deepEqual(await shown(c.owner), prelaunch, "Launch Sunday steps stay hidden after another move back");
});

test("AC:TARGET-TSK-010 a plant that started in Pre-launch and never moved keeps its 3 steps for the week", async () => {
	const c = await church(4);
	await release(c.w);
	const first = firstOpen(4);
	assert.deepEqual(await shown(c.owner), first);
	await release(c.w);
	assert.deepEqual([await shown(c.owner), (await released(c.w)).length], [first, 3]);
	const view = ok(await upNext(c.owner));
	assert.deepEqual([view.phase.phase, view.moved, view.later, view.handled], [4, false, 0, false]);
	assert.deepEqual(
		(await notices(c.w)).map((n) => n.title),
		["New steps for Pre-launch", "New steps for Pre-launch"],
		"the notice names the phase as the Overview does, with no launch window",
	);
});

test("AC:TARGET-TSK-010 launch-week steps wait until Launch Sunday is 7 days or fewer away, and never come with no Launch Sunday set", async () => {
	const week = (keys: readonly string[]) => keys.filter((k) => LAUNCH_WEEK_STEPS.includes(k));
	assert.ok(
		["final-reminder", "rest", "road-signs", "greeter-brief", "brief-team"].every((k) => LAUNCH_WEEK_STEPS.includes(k)),
	);
	assert.deepEqual(week(phaseKeys(5)), phaseKeys(5), "every Launch Sunday-day checklist step waits for launch week");

	const pre = await church(4);
	await launchIn(pre.w, 44);
	await release(pre.w);
	assert.deepEqual(await shown(pre.owner), firstOpen(4), "44 days out, Pre-launch gets its ordinary steps");
	await handled(
		pre.w,
		phaseKeys(4).filter((k) => !LAUNCH_WEEK_STEPS.includes(k) && !firstOpen(4).includes(k)),
	);
	for (const k of firstOpen(4)) ok(await answer(pre.owner, k, "decline"));
	await aWeekPasses(pre.w);
	await release(pre.w);
	assert.deepEqual(week(await released(pre.w)), [], "no launch-week step is released 44 days out");
	await launchIn(pre.w, 7);
	await release(pre.w);
	assert.deepEqual((await shown(pre.owner)).sort(), ["final-reminder", "rest"], "7 days out they are released");

	for (const days of [null, 44, 7] as const) {
		const day = await church(5);
		if (days !== null) await launchIn(day.w, days);
		await release(day.w);
		const keys = await shown(day.owner);
		if (days === 7) assert.deepEqual(keys, phaseKeys(5).slice(0, 3), "Launch Sunday week releases the day's steps");
		else assert.deepEqual(keys, [], `no Launch Sunday-day step with ${days === null ? "no date" : `${days} days out`}`);
	}
});

test("AC:TARGET-TSK-010 steps saved for later stay readable with their reason and source, and can still be added", async () => {
	const c = await church(1);
	await release(c.w);
	const [a, b, rest] = await shown(c.owner);
	const { GLOBAL, revision } = await wikiRelease();
	const slugOf = (k: string) => STEPS.byKey.get(k)!.slug;
	for (const k of new Map([a!, b!].map((k) => [slugOf(k), k])).values()) await revision(k, GLOBAL, slugOf(k));
	ok(await answer(c.owner, a!, "later"));
	ok(await answer(c.owner, b!, "later"));
	ok(await answer(c.owner, rest!, "add"));
	const view = ok(await upNext(c.owner));
	assert.deepEqual([view.steps, view.later], [[], 2], "every visible step is handled");
	assert.deepEqual(
		view.saved.map((s) => [s.key, s.title, s.reason]),
		[a!, b!].map((k) => [k, STEPS.byKey.get(k)!.title, STEPS.byKey.get(k)!.reason]),
	);
	assert.deepEqual(
		view.saved.map((s) => s.article && [s.article.title, s.article.source]),
		[a!, b!].map((k) => [slugOf(k), { kind: "global", name: "Everyfield" }]),
		"each saved step names its article and who suggested it",
	);
	const added = ok(await answer(c.owner, a!, "add"));
	assert.equal(added.task?.title, STEPS.byKey.get(a!)!.title);
	const after = ok(await upNext(c.owner));
	assert.deepEqual([after.saved.map((s) => s.key), after.later], [[b!], 1]);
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

const family = (w: Workspace, taskId: string) =>
	rows<{ id: string; deleted_at: Date | null; step_key: string | null }>(
		sql`SELECT id::text, deleted_at, step_key FROM task WHERE plant_id=${w.id} AND (id=${taskId} OR parent_id=${taskId})
		ORDER BY parent_id NULLS FIRST, created_at`,
	);
const stepTask = async (w: Workspace, stepKey: string) =>
	(
		await rows<{ id: string; revision: string }>(
			sql`SELECT id::text, revision::text FROM task WHERE plant_id=${w.id} AND step_key=${stepKey} AND parent_id IS NULL`,
		)
	)[0]!;
const releaseState = async (w: Workspace) => {
	const told = await notices(w);
	return {
		notices: told,
		steps: await rows(
			sql`SELECT step_key, release_number, released_at FROM up_next_step WHERE plant_id=${w.id} ORDER BY step_key`,
		),
		plant: await rows(sql`SELECT releases, notified FROM up_next_plant WHERE plant_id=${w.id}`),
	};
};

test("AC:TARGET-TSK-010 INV-idempotency Undo on Add removes the untouched task and its subtasks and puts the step back for every Owner and Admin, once", async () => {
	const c = await church(4);
	await release(c.w);
	const [a] = await shown(c.owner);
	assert.ok((STEPS.byKey.get(a!)!.subtasks?.length ?? 0) > 0, "the first step brings subtasks");
	const { GLOBAL, revision } = await wikiRelease();
	await revision(a!, GLOBAL, "Plan the promotion budget");
	const before = ok(await upNext(c.owner)).steps.find((s) => s.key === a);
	const releasedBefore = await releaseState(c.w);
	const added = ok(await answer(c.owner, a!, "add"));
	assert.ok(!(await shown(c.admin)).includes(a!));
	refused(await answer(c.member, a!, "restore"), "unavailable");
	assert.ok(
		(await family(c.w, added.task!.id)).every((t) => t.deleted_at === null),
		"a Member's Undo changes nothing",
	);
	const key = randomUUID();
	const undone = ok(await answer(c.owner, a!, "restore", key));
	assert.deepEqual(ok(await answer(c.owner, a!, "restore", key)), undone, "a replay returns the same answer");
	refused(await answer(c.admin, a!, "restore"), "conflict");
	const gone = await family(c.w, added.task!.id);
	assert.ok(
		gone.length > 1 && gone.every((t) => t.deleted_at !== null && t.step_key === null),
		"task and subtasks leave",
	);
	for (const who of [c.owner, c.admin])
		assert.deepEqual(
			ok(await upNext(who)).steps.filter((s) => s.key === a),
			[before],
			"the step is back with its title, reason and source",
		);
	assert.deepEqual(await releaseState(c.w), releasedBefore, "Undo uses no release slot and sends no notice");
	const audit = await rows<{ action: string; kind: string; subject_type: string; subject_id: string }>(
		sql`SELECT action, kind, subject_type, subject_id::text FROM audit_event WHERE tenant_id=${c.w.id}
		AND command_id=(SELECT command_id FROM audit_event WHERE id=${undone.receiptId})`,
	);
	assert.deepEqual(
		audit.map((e) => [e.subject_type, e.kind]).sort(),
		[["up_next_step", "edit"], ...gone.map(() => ["task", "remove"])].sort(),
		"the removal is audited per task, with one Up next answer change",
	);
	const again = ok(await answer(c.admin, a!, "add"));
	assert.notEqual(again.task!.id, added.task!.id);
	const open = await rows<{ n: number }>(
		sql`SELECT count(*)::int n FROM task WHERE plant_id=${c.w.id} AND step_key=${a!} AND deleted_at IS NULL`,
	);
	assert.equal(open[0]!.n, 1, "Add after Undo makes one fresh task");
});

test("AC:TARGET-TSK-010 an undone step can be set aside or declined again, and one added from saved for later goes back there", async () => {
	const c = await church(1);
	await release(c.w);
	const [a, b] = await shown(c.owner);
	ok(await answer(c.owner, a!, "later"));
	ok(await answer(c.owner, a!, "add"));
	assert.equal(ok(await upNext(c.owner)).later, 0);
	ok(await answer(c.owner, a!, "restore"));
	const view = ok(await upNext(c.owner));
	assert.deepEqual(
		[view.steps.map((s) => s.key).includes(a!), view.later, view.saved.map((s) => [s.key, s.reason])],
		[false, 1, [[a!, STEPS.byKey.get(a!)!.reason]]],
		"the step is saved for later again, not in the visible list",
	);
	ok(await answer(c.owner, b!, "add"));
	ok(await answer(c.owner, b!, "restore"));
	ok(await answer(c.owner, b!, "decline"));
	assert.ok(!(await shown(c.owner)).includes(b!), "Not for us works on an undone step");
});

test("AC:TARGET-TSK-010 Undo after the task changed in Tasks changes nothing: the task stays and the step stays out of Up next", async () => {
	const c = await church(4);
	await release(c.w);
	const changes: [string, (task: { id: string; revision: string }) => Promise<unknown>][] = [
		[
			"edited",
			(t) =>
				write(c.owner, "edit", {
					requestKey: randomUUID(),
					expectedRevision: t.revision,
					input: { taskId: t.id, patch: { title: "Our own title" } },
				}),
		],
		[
			"started",
			(t) =>
				write(c.owner, "changeStatus", {
					requestKey: randomUUID(),
					expectedRevision: t.revision,
					input: { taskId: t.id, status: "in_progress" },
				}),
		],
		[
			"completed",
			(t) =>
				write(c.owner, "complete", { requestKey: randomUUID(), expectedRevision: t.revision, input: { taskId: t.id } }),
		],
		[
			"waived",
			(t) =>
				write(c.owner, "waive", {
					requestKey: randomUUID(),
					expectedRevision: t.revision,
					input: { taskId: t.id, reason: null },
				}),
		],
		[
			"reassigned",
			(t) =>
				write(c.owner, "edit", {
					requestKey: randomUUID(),
					expectedRevision: t.revision,
					input: { taskId: t.id, patch: { assigneeIds: [c.admin.id] } },
				}),
		],
		[
			"deleted",
			(t) =>
				write(c.owner, "delete", { requestKey: randomUUID(), expectedRevision: t.revision, input: { taskId: t.id } }),
		],
		[
			"a subtask ticked",
			async (t) => {
				const [k] = await rows<{ id: string; revision: string }>(
					sql`SELECT id::text, revision::text FROM task WHERE parent_id=${t.id} ORDER BY created_at LIMIT 1`,
				);
				return write(c.owner, "setSubtaskCompletion", {
					requestKey: randomUUID(),
					expectedRevision: k!.revision,
					input: { parentId: t.id, taskId: k!.id, complete: true },
				});
			},
		],
	];
	const [a] = await shown(c.owner);
	ok(await answer(c.owner, a!, "add"));
	ok(await answer(c.owner, a!, "restore"));
	assert.ok((await shown(c.owner)).includes(a!), "an untouched task is undone");
	for (const [kind, change] of changes) {
		ok(await answer(c.owner, a!, "add"));
		const task = await stepTask(c.w, a!);
		ok((await change(task)) as TaskReply<unknown>);
		const changed = await rows(
			sql`SELECT * FROM task WHERE plant_id=${c.w.id} AND (id=${task.id} OR parent_id=${task.id})`,
		);
		refused(await answer(c.owner, a!, "restore"), "conflict");
		assert.deepEqual(
			await rows(sql`SELECT * FROM task WHERE plant_id=${c.w.id} AND (id=${task.id} OR parent_id=${task.id})`),
			changed,
			`${kind}: the task stays as it is`,
		);
		assert.ok(!(await shown(c.owner)).includes(a!), `${kind}: the step stays out of Up next`);
		await f.admin
			.execute(sql`UPDATE task SET step_key=NULL, step_organization_id=NULL, deleted_at=coalesce(deleted_at,clock_timestamp())
		WHERE plant_id=${c.w.id} AND (id=${task.id} OR parent_id=${task.id})`);
	}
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
	const c = await church(4);
	const since = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
	const asOf = new Date(Date.now() + 60_000).toISOString();
	const through = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
	const released = { after: new Date(Date.now() - 86_400_000).toISOString(), through: asOf };
	const before = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.owner.id, asOf, through, released });
	assert.equal(before.upNext, null);
	await release(c.w);
	const digest = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.owner.id, asOf, through, released });
	assert.deepEqual(digest.upNext, { count: 3, phaseName: "Pre-launch" });
	const text = renderPlanterDigest({ start: since, end: through, today: since, ...digest });
	assert.deepEqual(text.lines, ["Up next: 3 new suggested steps for Pre-launch."]);
	assert.match(
		text.title,
		/^Church digest: 3 new suggested steps, /,
		"an Up next only digest names its steps, not 0 open items",
	);
	const member = await compilePlanterDigest(f.admin, {
		plant: c.w.id,
		recipient: c.member.id,
		asOf,
		through,
		released,
	});
	assert.equal(member.live, false, "Members never get a planter digest");
});

test("AC:TARGET-TSK-010 a planter digest with open tasks and an Up next line counts both in its heading", async () => {
	const c = await church(4);
	const since = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
	const asOf = new Date(Date.now() + 60_000).toISOString();
	const through = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
	const released = { after: new Date(Date.now() - 86_400_000).toISOString(), through: asOf };
	for (const [title, days] of [
		["Book the venue", 1],
		["Call the landlord", 2],
	] as const) {
		const date = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
		ok(
			await write(c.owner, "create", {
				requestKey: randomUUID(),
				input: { title, due: { kind: "local_date", date }, assigneeIds: [c.owner.id] },
			}),
		);
	}
	await release(c.w);
	const digest = await compilePlanterDigest(f.admin, { plant: c.w.id, recipient: c.owner.id, asOf, through, released });
	const text = renderPlanterDigest({ start: since, end: through, today: since, ...digest });
	assert.equal(digest.lines.length, 2);
	assert.equal(text.lines.length, 3, "two task lines and one Up next line");
	assert.match(text.title, /^Church digest: 2 open items and 3 new suggested steps, /);
});

const CITES: Record<LensKey, string> = {
	vision: "vision.daysSince",
	ownership: "followUps.onTime",
	critical_mass: "committedAdults.atLeast",
	cohesion: "cohesion.disengaged",
	prayer: "attestations.prayer_rhythm_established",
	generosity: "attestations.core_group_giving",
	leadership: "coverage.filled",
	training: "training.complete",
};
type Weak = { attention?: LensKey[]; watch?: LensKey[] };
function draftOf(weak: Weak): DraftOutput {
	const point = (urgency: "urgent" | "watch" | "info", lenses: readonly LensKey[]) => ({
		title: "A point",
		body: "A point about the church plant.",
		urgency,
		citations: lenses.map((l) => CITES[l]),
	});
	return {
		summary: "A summary.",
		focus: point("urgent", weak.attention ?? []),
		supporting: [point("watch", weak.watch ?? []), point("info", [])],
		positives: [{ ...point("info", []), urgency: "positive", citations: [CITES.prayer] }],
	} as DraftOutput;
}
async function assessed(w: Workspace, phase: number, weak: Weak, outcome = "published") {
	const done = outcome !== "pending";
	const shows = outcome === "published";
	await f.admin.execute(sql`INSERT INTO assessment_run(id,plant_id,as_of,phase,source_revision,formula_version,
		rubric_version,rubric_sha256,model,outcome,grounding,facts,model_input,drafts,result,attempts,input_tokens,output_tokens,
		demand,demand_key,captured_at,deadline_at,settled_at,available_at)
		VALUES(${randomUUID()},${w.id},clock_timestamp(),${phase},${randomUUID()},'f1','v1','sha','scripted',${outcome},'grounded',
		'{}'::jsonb,'{}'::jsonb,'[]'::jsonb,${shows ? JSON.stringify({ draft: draftOf(weak), citations: {} }) : null}::jsonb,
		1,0,0,'manual',${randomUUID()},clock_timestamp(),clock_timestamp(),${done ? sql`clock_timestamp()` : null},
		${shows ? sql`clock_timestamp()` : null})`);
}
const RANK = { attention: 0, watch: 1 } as const;
function expectedOrder(keys: readonly string[], weak: Weak) {
	const rank = (key: string) =>
		Math.min(
			...(STEPS.byKey.get(key)?.lenses ?? []).map((l) =>
				weak.attention?.includes(l) ? RANK.attention : weak.watch?.includes(l) ? RANK.watch : 2,
			),
			2,
		);
	return [...keys].sort((a, b) => rank(a) - rank(b));
}
const findings = async (who: Who) =>
	ok(await upNext(who)).steps.map((s) => [s.key, s.finding ? `${s.finding.lens}:${s.finding.standing}` : null]);
const waitingPhaseSteps = (phase: number) =>
	stepsOfPhase(phase)
		.filter((s) => !s.release)
		.map((s) => s.key);

test("AC:TARGET-TSK-010 every lens a step names is one of the eight, and the Wiki step check refuses an unknown one", async () => {
	const { parseSteps } = await import("../../../packages/domain/src/tasks/steps.ts");
	const file = JSON.parse(readFileSync(new URL("../../../docs/reference/wiki/steps.json", import.meta.url), "utf8"));
	assert.ok([...STEPS.byKey.values()].some((s) => s.lenses?.length));
	file.articles[0].steps[0].lenses = ["prayer", "worship"];
	assert.throws(() => parseSteps(file), /lenses/);
});

test("AC:TARGET-TSK-010 the lens standings that order Up next are the ones the Plant Intelligence view shows", async () => {
	const c = await church(1);
	const weak: Weak = { attention: ["prayer", "cohesion"], watch: ["cohesion", "training", "vision"] };
	await assessed(c.w, 1, weak);
	await release(c.w);
	const tiles = lensesOf(1, {}, draftOf(weak));
	const standing = Object.fromEntries(tiles.map((t) => [t.key, t.standing]));
	assert.deepEqual(
		[standing.prayer, standing.cohesion, standing.training, standing.vision],
		["attention", "attention", "watch", "watch"],
	);
	assert.ok(!["attention", "watch"].includes(standing.ownership!), "a lens no point cites is not weak");
	for (const [key, finding] of await findings(c.owner)) {
		const lens = finding?.split(":")[0] as LensKey | undefined;
		if (lens) assert.equal(finding, `${lens}:${standing[lens]}`, key!);
	}
});

test("AC:UPNEXT-FIND-004 an Attention lens releases its steps first, then Watch, then article order, still 3 in 7 days", async () => {
	const c = await church(1);
	const weak: Weak = { attention: ["prayer"], watch: ["cohesion"] };
	const waiting = waitingPhaseSteps(1);
	assert.ok(waiting.length > 3);
	await assessed(c.w, 1, weak);
	await release(c.w);
	const first = expectedOrder(waiting, weak).slice(0, 3);
	assert.deepEqual(await shown(c.owner), first);
	assert.deepEqual(
		(await findings(c.owner)).map((x) => x[1]?.split(":")[1]),
		["attention", "watch", "watch"],
	);
	await release(c.w);
	assert.equal((await released(c.w)).length, 3, "no fourth step inside the same 7 days");
	await aWeekPasses(c.w);
	await release(c.w);
	assert.deepEqual(
		await shown(c.owner),
		[...first, ...expectedOrder(waiting, weak).slice(3, 6)],
		"the rest follow in article order",
	);
});

test("AC:UPNEXT-FIND-004 a step that names several weak lenses ranks by its weakest one", async () => {
	const c = await church(1);
	const weak: Weak = { attention: ["ownership"], watch: ["cohesion"] };
	const both = waitingPhaseSteps(1).find((k) => {
		const l = STEPS.byKey.get(k)?.lenses ?? [];
		return l.includes("ownership") && l.includes("cohesion");
	})!;
	assert.ok(both, "a phase 1 step names both lenses");
	await assessed(c.w, 1, weak);
	await release(c.w);
	const view = ok(await upNext(c.owner)).steps.find((s) => s.key === both);
	assert.deepEqual(view?.finding, { lens: "ownership", label: "Shared Ownership", standing: "attention" });
	assert.deepEqual(await shown(c.owner), expectedOrder(waitingPhaseSteps(1), weak).slice(0, 3));
});

test("AC:UPNEXT-FIND-005 Up next lists Attention steps first, then Watch, then the rest as released", async () => {
	const c = await church(1);
	await release(c.w);
	const before = await shown(c.owner);
	assert.deepEqual(before, waitingPhaseSteps(1).slice(0, 3), "no result: article order");
	assert.ok((await findings(c.owner)).every(([, x]) => x === null));
	const named = before.find((k) => STEPS.byKey.get(k)?.lenses?.length)!;
	const watched = STEPS.byKey.get(named)!.lenses![0]!;
	await assessed(c.w, 1, { attention: ["prayer"], watch: [watched] });
	await aWeekPasses(c.w);
	await release(c.w);
	const after = await shown(c.owner);
	assert.equal(after[0], "pray-for-launch-team");
	assert.deepEqual((await findings(c.owner)).map(([, x]) => x?.split(":")[1] ?? null).slice(0, 2), [
		"attention",
		"watch",
	]);
	assert.deepEqual(after.slice(0, 2), ["pray-for-launch-team", named]);
	assert.deepEqual(
		after.filter((k) => before.includes(k) && k !== named),
		before.filter((k) => k !== named),
		"the rest keep their order",
	);
});

test("AC:UPNEXT-FIND-006 a brought-forward row names its lens and standing; article-order rows carry no finding", async () => {
	const c = await church(1);
	await assessed(c.w, 1, { attention: ["prayer"] });
	await release(c.w);
	const view = ok(await upNext(c.owner));
	assert.deepEqual(view.steps[0]!.finding, { lens: "prayer", label: "Prayer", standing: "attention" });
	assert.ok(view.steps.slice(1).every((s) => s.finding === null));
	assert.doesNotMatch(
		JSON.stringify(view.steps.map((s) => s.finding)),
		/\b(score|grade|behind|required|missing|\d+)\b/i,
	);
});

test("AC:UPNEXT-FIND-007 a result for another phase, a pending or a failed newer run never reorders; the latest complete one for the phase does", async () => {
	const c = await church(1);
	await assessed(c.w, 1, { attention: ["prayer"] });
	await assessed(c.w, 1, {}, "pending");
	await assessed(c.w, 1, {}, "failed");
	await release(c.w);
	assert.equal((await shown(c.owner))[0], "pray-for-launch-team", "the complete result still orders");

	const moved = await church(1);
	await assessed(moved.w, 1, { attention: ["leadership", "training", "ownership"] });
	await inPhase(moved.w, 2);
	await release(moved.w);
	assert.deepEqual(await shown(moved.owner), waitingPhaseSteps(2).slice(0, 3), "phase 1 result: article order");
	assert.ok((await findings(moved.owner)).every(([, x]) => x === null));

	const fresh = await church(2);
	await assessed(fresh.w, 2, { attention: ["generosity"] });
	await assessed(fresh.w, 1, { attention: ["leadership"] });
	await release(fresh.w);
	assert.equal(
		STEPS.byKey.get((await shown(fresh.owner))[0]!)?.lenses?.includes("generosity"),
		true,
		"a newer result for another phase is ignored",
	);
});

test("AC:UPNEXT-FIND-008 a new result changes the next release and the list, and releases nothing early", async () => {
	const c = await church(1);
	const keep = new Set([
		"pray-for-launch-team",
		"weekly-gathering",
		"share-vision-doc",
		"covenant",
		"giving-conversation",
		"set-date",
		"confirm-venue",
		"arrange-childcare",
	]);
	await handled(
		c.w,
		phaseKeys(1).filter((k) => !keep.has(k)),
	);
	await assessed(c.w, 1, { attention: ["prayer"] });
	await release(c.w);
	assert.equal((await shown(c.owner))[0], "pray-for-launch-team");
	ok(await answer(c.owner, (await shown(c.owner))[1]!, "later"));
	await assessed(c.w, 1, { attention: ["ownership", "generosity", "critical_mass"], watch: ["cohesion"] });
	await aWeekPasses(c.w);
	await release(c.w);
	const now = await shown(c.owner);
	for (const waiting of ["covenant", "giving-conversation"])
		assert.ok(!now.includes(waiting), `${waiting} still waits on its own release`);
	assert.equal(STEPS.byKey.get(now[0]!)?.lenses?.includes("ownership"), true, "the new result orders the list");
	const [week] = await rows<{ n: number }>(sql`SELECT count(*)::int n FROM up_next_step WHERE plant_id=${c.w.id}
		AND released_at>clock_timestamp()-interval '7 days'`);
	assert.equal(week!.n, 3, "the weekly limit holds");
	assert.equal(
		(await findings(c.owner)).find(([k]) => k === "pray-for-launch-team")?.[1] ?? null,
		null,
		"prayer is no longer weak",
	);
});

test("AC:UPNEXT-FIND-009 a brought-forward step can be added, set aside or declined, and nothing else becomes a task", async () => {
	const c = await church(1);
	await assessed(c.w, 1, { attention: ["prayer"], watch: ["cohesion"] });
	await release(c.w);
	const [a, b, d] = await shown(c.owner);
	ok(await answer(c.owner, a!, "add"));
	ok(await answer(c.owner, b!, "later"));
	ok(await answer(c.owner, d!, "decline"));
	const tasks = await rows<{ step_key: string; due_kind: string; status: string }>(
		sql`SELECT step_key, due_kind, status FROM task WHERE plant_id=${c.w.id}`,
	);
	assert.deepEqual(
		tasks.map((t) => [t.step_key, t.due_kind]),
		[[a, "undated"]],
	);
	assert.notEqual(tasks[0]!.status, "complete");
	const answers = await rows<{ step_key: string; answer: string | null }>(
		sql`SELECT step_key, answer FROM up_next_step WHERE plant_id=${c.w.id} ORDER BY step_key`,
	);
	assert.deepEqual(Object.fromEntries(answers.map((r) => [r.step_key, r.answer])), {
		[a!]: null,
		[b!]: "later",
		[d!]: "declined",
	});
});

test("AC:UPNEXT-FIND-010 notices for a brought-forward release keep their wording, and a Member still sees no Up next", async () => {
	const c = await church(1);
	await assessed(c.w, 1, { attention: ["prayer"] });
	await release(c.w);
	const told = await notices(c.w);
	assert.deepEqual(
		told.map((n) => [n.title, n.safe_body]),
		[0, 1].map(() => [
			"New steps for Core Group Development",
			"A few suggested steps are ready in Up next. Add what fits.",
		]),
	);
	assert.doesNotMatch(JSON.stringify(told), /prayer|intelligence|attention|watch/i);
	assert.equal(refused(await upNext(c.member)).code, "unavailable");
});
