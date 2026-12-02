import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import {
	CATALOG,
	createTaskWriter,
	createTemplateReader,
	everyfieldRows,
	type TaskContext,
	type TaskReply,
	type TaskWriter,
	taskReader,
	withTaskWrite,
} from "../../../packages/domain/src/tasks/index.ts";
import { STEPS } from "../../../packages/domain/src/tasks/steps.ts";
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
const GLOBAL = "00000000-0000-0000-0000-000000000000";
let f: Awaited<ReturnType<typeof fixture>>;
let writer: TaskWriter;
const templates = createTemplateReader();
const rows = async <R extends Record<string, unknown>>(q: SQL) => (await f.admin.execute<R>(q)).rows;
const write = <K extends keyof Writes>(who: Who, op: K, input: object) =>
	withTaskWrite(f.db, who.actor, (tx, ctx) => (writer as unknown as Writes)[op](tx, ctx, input));
const adding = (who: Who, stepKeys: string[], assigneeId: string = who.id, requestKey: string = randomUUID()) =>
	write(who, "addSteps", { requestKey, input: { stepKeys, assigneeId } });
const states = (who: Who, articleId: string) =>
	gatedTransaction(f.db, (tx) =>
		templates.readStepStates(tx, who.actor, { stepKeys: everyfieldRows(articleId).map((s) => s.key) }),
	);
const live = (w: Workspace) =>
	rows<{ id: string; title: string; step_key: string | null; parent_id: string | null; due_kind: string }>(
		sql`SELECT id, title, step_key, parent_id, due_kind FROM task WHERE plant_id=${w.id} AND deleted_at IS NULL
		ORDER BY created_at, id`,
	);
const assigned = async (taskId: string) =>
	(await rows<{ a: string }>(sql`SELECT account_id::text a FROM task_assignee WHERE task_id=${taskId}`)).map(
		(r) => r.a,
	);

async function seated(w: Workspace, role: "owner" | "admin" | "member") {
	const a = await f.account();
	const seatId = await f.seat(a, w, role);
	return { ...a, seatId, actor: await f.actor(a.session) };
}
async function church() {
	const w = await f.workspace();
	return { w, owner: await seated(w, "owner"), admin: await seated(w, "admin"), member: await seated(w, "member") };
}

const budget = STEPS.byKey.get("first-year-budget")!;
const article = budget.articleId;
const onArticle = everyfieldRows(article).map((s) => s.key);

before(async () => {
	f = await fixture();
	writer = createTaskWriter({ reminders: async () => {} });
});
after(() => f.close());

test("AC:TARGET-TSK-009 every checklist item is a suggested step on an Everyfield article of its own phase, and the checklists hold only step references", () => {
	const seed: { articles: { id: string; slug: string; phase: number }[] } = JSON.parse(
		readFileSync(new URL("../../../docs/reference/wiki/seed.json", import.meta.url), "utf8"),
	);
	const published = new Map(seed.articles.map((a) => [a.id, a]));
	const items = CATALOG.checklists.flatMap((k) => k.items.map((i) => ({ k, i })));
	assert.equal(items.length, 139);
	assert.equal(STEPS.byKey.size, 139);
	for (const { k, i } of items) {
		const step = STEPS.byKey.get(i.key);
		assert.ok(step, i.key);
		assert.deepEqual([i.title, i.description, i.subtasks], [step.title, step.description, step.subtasks]);
		assert.doesNotMatch(`${step.title} ${step.reason} ${(step.subtasks ?? []).join(" ")}`, /required/i, i.key);
		assert.ok(step.reason.length <= 120 && !step.reason.includes("\n"), i.key);
		const page = published.get(step.articleId);
		assert.deepEqual([page?.slug, page?.phase], [step.slug, k.phase], i.key);
	}
	assert.deepEqual(onArticle, ["first-year-budget"]);
	assert.deepEqual(everyfieldRows(randomUUID()), []);
});

test("AC:TARGET-TSK-009 INV-idempotency an Owner or Admin adds one step: an undated task for themselves with its subtasks underneath, and a retry, a second click or two clicks at once add nothing more", async () => {
	const c = await church();
	const key = randomUUID();
	const first = ok(await adding(c.admin, ["first-year-budget"], c.admin.id, key));
	assert.deepEqual(first.skipped, []);
	assert.equal(first.added.length, 1);
	const task = first.added[0]!.task;
	assert.deepEqual(
		[first.added[0]!.stepKey, task.title, task.due, task.parentId, task.checklist],
		["first-year-budget", budget.title, { kind: "undated" }, null, { total: 4, complete: 0 }],
	);
	assert.deepEqual(first.assignee.accountId, c.admin.id);
	const stored = await live(c.w);
	assert.deepEqual(
		stored.map((r) => [r.title, r.step_key, r.parent_id, r.due_kind]),
		[
			[budget.title, "first-year-budget", null, "undated"],
			...budget.subtasks!.map((t) => [t, null, task.id, "undated"]),
		],
	);
	for (const r of stored) assert.deepEqual(await assigned(r.id), [c.admin.id]);
	assert.deepEqual(ok(await adding(c.admin, ["first-year-budget"], c.admin.id, key)), first);
	const again = ok(await adding(c.owner, ["first-year-budget"]));
	assert.deepEqual([again.added, again.skipped], [[], ["first-year-budget"]]);
	assert.equal((await live(c.w)).length, 5);
	const racing = await Promise.all([adding(c.admin, ["meet-a-coach"]), adding(c.owner, ["meet-a-coach"])]);
	assert.deepEqual(racing.map((r) => ok(r).added.length).sort(), [0, 1], "two clicks at once add one task");
	assert.equal((await live(c.w)).filter((r) => r.step_key === "meet-a-coach").length, 1);
	assert.deepEqual(ok(await states(c.owner, article)).states, [
		{ key: "first-year-budget", taskId: task.id, done: false },
	]);
});

test("AC:TARGET-TSK-009 several steps are added together, one task per step, each with its own subtasks", async () => {
	const c = await church();
	const keys = ["print-materials", "promotion-budget", "welcome-pack"];
	const done = ok(await adding(c.owner, keys));
	assert.deepEqual(
		done.added.map((a) => [a.stepKey, a.task.checklist.total]),
		keys.map((k) => [k, STEPS.byKey.get(k)!.subtasks!.length]),
	);
	const stored = await live(c.w);
	assert.equal(stored.filter((r) => r.parent_id === null).length, 3);
	for (const a of done.added)
		assert.deepEqual(
			stored.filter((r) => r.parent_id === a.task.id).map((r) => r.title),
			STEPS.byKey.get(a.stepKey)!.subtasks,
		);
});

test("AC:TARGET-TSK-009 INV-tenancy the assignee is a current member of the church plant; anyone else is refused with nothing added", async () => {
	const c = await church();
	const done = ok(await adding(c.admin, ["walk-the-ground"], c.member.id));
	assert.deepEqual(done.assignee.accountId, c.member.id);
	assert.deepEqual(await assigned(done.added[0]!.task.id), [c.member.id]);
	const other = await church();
	const stranger = await f.account();
	const removed = await seated(c.w, "member");
	await f.admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE id=${removed.seatId}`);
	for (const who of [other.member.id, stranger.id, removed.id])
		refused(await adding(c.admin, ["meet-a-coach"], who), "invalid_subject");
	assert.equal((await live(c.w)).length, 1);
});

test("AC:TARGET-TSK-009 INV-tenancy a Member sees no states and cannot add a step; an unknown step adds nothing", async () => {
	const c = await church();
	refused(await adding(c.member, ["first-year-budget"]), "unavailable");
	refused(await states(c.member, article), "unavailable");
	refused(await adding(c.owner, ["not-a-step"]), "invalid_input");
	assert.deepEqual(await live(c.w), []);
});

test("AC:TARGET-TSK-009 a done step reads Done, a deleted one can be added again, and a checklist import skips steps added from the article", async () => {
	const c = await church();
	const task = ok(await adding(c.owner, ["first-year-budget", "vision-summary"])).added[0]!.task;
	const completed = ok(
		await write(c.owner, "complete", {
			requestKey: randomUUID(),
			expectedRevision: task.revision,
			input: { taskId: task.id },
		}),
	);
	assert.deepEqual(ok(await states(c.owner, article)).states, [
		{ key: "first-year-budget", taskId: task.id, done: true },
	]);
	ok(
		await write(c.owner, "delete", {
			requestKey: randomUUID(),
			expectedRevision: completed.task.revision,
			input: { taskId: task.id },
		}),
	);
	assert.deepEqual(ok(await states(c.owner, article)).states, []);
	const readded = ok(await adding(c.owner, ["first-year-budget"])).added[0]!.task;
	assert.notEqual(readded.id, task.id);
	const checklist = CATALOG.checklists.find((k) => k.key === "discernment-and-preparation")!;
	const preview = ok(
		await gatedTransaction(f.db, (tx) => templates.previewTemplate(tx, c.owner.actor, { checklistKey: checklist.key })),
	);
	assert.deepEqual(
		preview.checklist.tasks.filter((t) => t.inTasks).map((t) => t.key),
		["vision-summary", "first-year-budget"],
	);
	const imported = ok(
		await write(c.owner, "importTemplate", {
			requestKey: randomUUID(),
			input: {
				catalogVersion: CATALOG.version,
				checklistKey: checklist.key,
				itemKeys: checklist.items.map((i) => i.key),
			},
		}),
	);
	assert.deepEqual([imported.tasks.length, imported.skipped], [4, 2]);
	const top = (await live(c.w)).filter((r) => r.parent_id === null);
	assert.deepEqual(top.map((r) => r.step_key).sort(), checklist.items.map((i) => i.key).sort());
	const fromChecklist = imported.tasks[0]!;
	const onIts = STEPS.byKey.get(checklist.items.find((i) => i.title === fromChecklist.title)!.key)!;
	assert.ok(
		ok(await states(c.owner, onIts.articleId)).states.some((s) => s.taskId === fromChecklist.id && !s.done),
		"a checklist task shows in tasks on its article",
	);
});

test("AC:TARGET-TSK-009 a task added from a step is an ordinary task: edit, reassign, date, complete, reopen and subtasks work, and subtasks stay one level and undated", async () => {
	const c = await church();
	const task = ok(await adding(c.owner, ["first-year-budget"])).added[0]!.task;
	const edited = ok(
		await write(c.owner, "edit", {
			requestKey: randomUUID(),
			expectedRevision: task.revision,
			input: {
				taskId: task.id,
				patch: {
					title: "Our first budget",
					description: "Rough numbers first",
					assigneeIds: [c.member.id],
					due: { kind: "local_date", date: "2027-01-15" },
				},
			},
		}),
	).task;
	assert.deepEqual(
		[edited.title, edited.description, edited.assignees.map((a) => a.accountId), edited.due, edited.stepKey],
		[
			"Our first budget",
			"Rough numbers first",
			[c.member.id],
			{ kind: "local_date", date: "2027-01-15" },
			"first-year-budget",
		],
	);
	const done = ok(
		await write(c.member, "complete", {
			requestKey: randomUUID(),
			expectedRevision: edited.revision,
			input: { taskId: task.id },
		}),
	).task;
	const reopened = ok(
		await write(c.member, "reopen", {
			requestKey: randomUUID(),
			expectedRevision: done.revision,
			input: { taskId: task.id },
		}),
	).task;
	assert.equal(reopened.status, "not_started");
	const child = reopened.checklistItems[0]!;
	const ticked = ok(
		await write(c.owner, "setSubtaskCompletion", {
			requestKey: randomUUID(),
			expectedRevision: child.revision,
			input: { taskId: child.id, parentId: task.id, complete: true },
		}),
	).task;
	ok(
		await write(c.owner, "setSubtaskCompletion", {
			requestKey: randomUUID(),
			expectedRevision: ticked.revision,
			input: { taskId: child.id, parentId: task.id, complete: false },
		}),
	);
	const parent = ok(await gatedTransaction(f.db, (tx) => taskReader.get(tx, c.owner.actor, { taskId: task.id })));
	assert.equal(parent.status, "available");
	const extra = ok(
		await write(c.owner, "createSubtask", {
			requestKey: randomUUID(),
			expectedRevision: parent.status === "available" ? parent.task.revision : "0",
			input: { parentId: task.id, title: "Ask the treasurer" },
		}),
	).task;
	refused(
		await write(c.owner, "createSubtask", {
			requestKey: randomUUID(),
			expectedRevision: extra.revision,
			input: { parentId: extra.id, title: "A subtask of a subtask" },
		}),
		"invalid_subject",
	);
	refused(
		await write(c.owner, "edit", {
			requestKey: randomUUID(),
			expectedRevision: extra.revision,
			input: { taskId: extra.id, patch: { due: { kind: "local_date", date: "2027-01-15" } } },
		}),
		"invalid_input",
	);
	assert.equal((await live(c.w)).filter((r) => r.parent_id === task.id).length, 5);
});

test("AC:TARGET-TSK-009 a task added from a step names its Everyfield article", async () => {
	const c = await church();
	const release = randomUUID(),
		section = randomUUID();
	const hash = () => randomBytes(32).toString("hex");
	await f.admin.execute(
		sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${section},'section','steps-section',${GLOBAL}),
		(${article},'article',${budget.slug},${GLOBAL}) ON CONFLICT DO NOTHING`,
	);
	await f.admin
		.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,complete_at,validated_at,approval_locator,approval_hash,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
		VALUES(${release},${`steps-${release}`},'memory://synthetic',${hash()},'validated',clock_timestamp(),clock_timestamp(),'memory://approval',${hash()},'v','profile',1,${GLOBAL},0)`);
	await f.admin
		.execute(sql`INSERT INTO reference_activation(id,release_id,activation_number,activated_at,actor_tombstone,reason,expected_prior_number)
		SELECT gen_random_uuid(),${release},coalesce(max(activation_number),0)+1,clock_timestamp(),'synthetic','steps',coalesce(max(activation_number),0)
		FROM reference_activation`);
	await f.admin
		.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,parent_article_id,related_slugs)
		VALUES(${randomUUID()},${article},${GLOBAL},${release},1,'First-Year Budget Planning',${budget.slug},'Budget','Plan the first year.','safe_mdx',0,1,${hash()},clock_timestamp(),true,1,${section},null,'{}')`);
	const task = ok(await adding(c.owner, ["first-year-budget"])).added[0]!.task;
	const detail = ok(await gatedTransaction(f.db, (tx) => taskReader.get(tx, c.owner.actor, { taskId: task.id })));
	assert.equal(detail.status === "available" && detail.task.stepKey, "first-year-budget");
	assert.deepEqual(
		ok(
			await gatedTransaction(f.db, (tx) =>
				templates.readStepOrigin(tx, c.member.actor, { taskId: task.id }),
			),
		),
		{ slug: budget.slug, title: "First-Year Budget Planning", source: { kind: "global" } },
	);
});
