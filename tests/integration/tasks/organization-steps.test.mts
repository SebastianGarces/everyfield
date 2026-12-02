import "../platform/setup.mts";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { organizationStepKey, type ListedStep } from "../../../packages/contracts/src/tasks/index.ts";
import {
	createTaskWriter,
	createTemplateReader,
	createUpNextReader,
	everyfieldRows,
	releaseUpNext,
	withTaskWrite,
} from "../../../packages/domain/src/tasks/index.ts";
import { stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import { STEPS, type SuggestedStep } from "../../../packages/domain/src/tasks/steps.ts";
import type { Actor } from "../../support/fixture.mts";
import { ok } from "../../support/fixture.mts";
import { wikiWorld } from "../wiki/case-world.mts";

type World = Awaited<ReturnType<typeof wikiWorld>>;
type Org = World["S1"];
let w: World;
const templates = createTemplateReader();
const writer = createTaskWriter({ reminders: async () => {} });

const budget = STEPS.byKey.get("first-year-budget")!;
const ARTICLE = budget.articleId;
const everyfield = everyfieldRows(ARTICLE);
const shown = (rows: readonly ListedStep[]) =>
	rows.map((r) => ({ key: r.key, title: r.title, reason: r.reason, subtasks: r.subtasks }));
const own = (org: { id: string }, suffix: string, title = "Book a planning call with your coach"): ListedStep => ({
	key: organizationStepKey(org.id, suffix),
	title,
	description: "",
	reason: "Your coach has seen many first budgets",
	subtasks: ["Pick two dates that work"],
});
const reworded = (row: ListedStep): ListedStep => ({
	...row,
	title: "Draft a first-year budget with your sending church",
	reason: "We match the first gifts to a written budget",
});

before(async () => {
	w = await wikiWorld("orgsteps");
	await w.article({ id: ARTICLE, slug: budget.slug, title: "First-Year Budget Planning", phase: 0 });
});
after(() => w?.close());

const revisions = async (org: { id: string }) =>
	(await w.one(sql`SELECT count(*)::int AS n FROM article_revision WHERE tenant_id=${org.id}`)).n;
async function editorOf(org: Org) {
	return w.actor(org.editor);
}
async function write(
	org: Org,
	mode: "publish" | "edit" | "add",
	steps: unknown,
	expected: string,
	who?: Actor,
	articleId = ARTICLE,
) {
	const run =
		mode === "publish"
			? w.api.publishOrganizationArticle
			: mode === "edit"
				? w.api.editOrganizationArticle
				: w.api.addOrganizationArticle;
	return run(
		w.db,
		await w.actor(who ?? org.editor),
		w.cmd({ articleId, organizationId: org.id, body: "Our version of this article.", steps }, expected),
	);
}
async function published(org: Org, steps: unknown, expected: string) {
	const value = ok(await write(org, "publish", steps, expected));
	assert.equal(value.errorCode, null);
}
async function listFor(who: Actor, source: { kind: "global" } | { kind: "organization"; organizationId: string }) {
	return ok(await templates.readArticleSteps(w.db, await w.actor(who), { articleId: ARTICLE, source }));
}
async function add(who: Actor, stepKeys: string[], from?: { id: string }) {
	const actor = await w.actor(who);
	return withTaskWrite(w.db, actor, (tx, ctx) =>
		writer.addSteps(tx, ctx, {
			requestKey: randomUUID(),
			input: {
				stepKeys,
				assigneeId: who.id,
				...(from ? { from: { organizationId: from.id, articleId: ARTICLE } } : {}),
			},
		}),
	);
}
async function statesOf(who: Actor, keys: string[]) {
	return ok(await templates.readStepStates(w.db, await w.actor(who), { stepKeys: keys })).states;
}
async function originOf(who: Actor, taskId: string) {
	return ok(await templates.readStepOrigin(w.db, await w.actor(who), { taskId }));
}
type TaskLine = {
	id: string;
	title: string;
	description: string;
	status: string;
	parent_id: string | null;
	step_key: string | null;
	step_organization_id: string | null;
	assignees: string[] | null;
};
const tasks = (plantId: string) =>
	w.rows<TaskLine>(sql`SELECT t.id, t.title, t.description, t.status, t.parent_id, t.step_key, t.step_organization_id,
		(SELECT array_agg(a.account_id::text ORDER BY a.account_id) FROM task_assignee a WHERE a.task_id=t.id) AS assignees
		FROM task t WHERE t.plant_id=${plantId} AND t.deleted_at IS NULL ORDER BY t.created_at, t.id`);
async function organization(kind: "sending_church" | "sending_network", name: string) {
	const o = await w.f.organization(kind, { name, timezone: "America/Chicago" });
	return { ...o, editor: await w.f.actor(o, "admin") };
}
async function plant(orgs: readonly { id: string }[]) {
	const c = await w.church(orgs);
	return { ...c, member: await w.f.actor(c.P, "member") };
}

const upNextReader = createUpNextReader({ criteria: async () => ({}) });
const BUDGET_PHASE = [0, 1, 2, 3, 4, 5, 6].find((n) => stepsOfPhase(n).some((s) => s.key === budget.key))!;
async function upNextOf(c: Awaited<ReturnType<typeof plant>>) {
	await w.admin.execute(sql`UPDATE plant SET phase=${BUDGET_PHASE} WHERE id=${c.P.id}`);
	await w.admin
		.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,
		answer,answered_at,answered_phase)
		SELECT ${c.P.id}::uuid,k,${BUDGET_PHASE},'phase',0,false,clock_timestamp()-interval '30 days','declined',
		clock_timestamp()-interval '30 days',${BUDGET_PHASE}
		FROM unnest(${sql.param(stepsOfPhase(BUDGET_PHASE).flatMap((s) => (s.key === budget.key ? [] : [s.key])))}::text[]) k
		ON CONFLICT DO NOTHING`);
	await w.db.transaction((tx) => releaseUpNext(tx, c.P.id));
	return read(c);
}
const read = async (c: { A: Actor }) =>
	ok(await upNextReader.readUpNext(w.db, await w.actor(c.A))).steps.map((s) => ({
		key: s.key,
		title: s.title,
		source: s.article?.source.kind === "organization" ? s.article.source.name : (s.article?.source.name ?? null),
	}));

test("AC:TARGET-TSK-009 an organization publishes a reworded, trimmed and extended step list with its article, a draft list changes nothing plants see, and Everyfield's later change leaves it as published", async () => {
	const org = await organization("sending_network", "Harvest Network");
	const p = await plant([org]);
	assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), {
		source: { kind: "global" },
		steps: shown(everyfield),
	});

	const first = [reworded(everyfield[0]!), ...everyfield.slice(1), own(org, "a1b2c3d4")];
	await published(org, first, "0");
	const orgList = {
		source: { kind: "organization", organizationId: org.id, name: "Harvest Network" },
		steps: shown(first),
	};
	assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), orgList);
	assert.deepEqual(await listFor(p.member, { kind: "organization", organizationId: org.id }), orgList);
	assert.deepEqual(await listFor(p.A, { kind: "global" }), { source: { kind: "global" }, steps: shown(everyfield) });
	assert.deepEqual(await listFor(org.editor, { kind: "organization", organizationId: org.id }), orgList);

	const draft = [own(org, "a1b2c3d4")];
	assert.equal(ok(await write(org, "edit", draft, "1")).errorCode, null);
	assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), orgList);

	const saved = STEPS.byArticle.get(ARTICLE)!;
	const changed: SuggestedStep[] = [
		{ ...saved[0]!, title: "Everyfield rewords its step", reason: "A new reason" },
		{ ...saved[0]!, key: "everyfield-added-later", title: "A step Everyfield adds later" },
	];
	STEPS.byArticle.set(ARTICLE, changed);
	try {
		assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), orgList);
		const unchangedRow = { ...everyfield[0]!, key: everyfield[0]!.key };
		const kept = [unchangedRow, own(org, "a1b2c3d4")];
		await published(org, kept, "2");
		STEPS.byArticle.set(ARTICLE, []);
		assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), {
			...orgList,
			steps: shown(kept),
		});
	} finally {
		STEPS.byArticle.set(ARTICLE, saved);
	}

	await published(org, draft, "3");
	assert.deepEqual((await listFor(p.A, { kind: "organization", organizationId: org.id }))?.steps, shown(draft));
	await published(org, [], "4");
	assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), { ...orgList, steps: [] });

	const evry = ok(
		await w.api.publishOrganizationArticle(
			w.db,
			await editorOf(org),
			w.cmd({ articleId: ARTICLE, organizationId: org.id, body: "Evry's edit keeps the list." }, "5"),
		),
	);
	assert.equal(evry.errorCode, null);
	assert.deepEqual(await listFor(p.A, { kind: "organization", organizationId: org.id }), { ...orgList, steps: [] });
});

test("AC:TARGET-TSK-009 the list write refuses an empty task, a reason past one line, another organization's key, an organization Member, a church plant seat and another organization's Admin, and stores nothing", async () => {
	const org = await organization("sending_church", "Grace Church");
	const elsewhere = await organization("sending_church", "Other Church");
	const p = await plant([org]);
	const good = own(org, "c0ffee01");
	for (const steps of [
		[{ ...good, title: "  " }],
		[{ ...good, reason: "First line\nSecond line" }],
		[{ ...good, reason: "x".repeat(121) }],
		[{ ...good, key: organizationStepKey(elsewhere.id, "c0ffee01") }],
		[good, good],
	])
		assert.equal((await write(org, "publish", steps, "0")).status, "refused", JSON.stringify(steps));
	const member = await w.f.actor(org, "member");
	for (const who of [member, p.A, elsewhere.editor])
		assert.equal(ok(await write(org, "publish", [good], "0", who)).errorCode, "editorial_access_denied");
	assert.equal(await revisions(org), 0);
	assert.equal(
		(await w.one(sql`SELECT count(*)::int AS n FROM article_editor_state WHERE organization_id=${org.id}`)).n,
		0,
	);
});

test("AC:TARGET-TSK-009 a step row keeps a key of its own article: another article's Everyfield step, or an organization key its other article holds, is refused and stores nothing", async () => {
	const org = await organization("sending_network", "Keyed Network");
	const other = { id: randomUUID(), slug: `keyed-${randomUUID().slice(0, 8)}` };
	await w.article({ ...other, title: "Another Article", phase: 0 });
	const mine = own(org, "f00d0001");
	await published(org, [mine], "0");
	const before = await revisions(org);
	const elsewhere = [...STEPS.byKey.values()].find((s) => s.articleId !== ARTICLE)!;
	const borrowed = { ...everyfield[0]!, key: elsewhere.key };
	const second = (steps: unknown) => write(org, "publish", steps, "0", undefined, other.id);
	assert.equal((await second([mine])).status, "refused");
	assert.equal((await write(org, "publish", [borrowed], "1")).status, "refused");
	assert.equal(await revisions(org), before);
	assert.equal(ok(await second([own(org, "f00d0002")])).errorCode, null);
});

test("AC:TARGET-TSK-009 a sharing church plant adds from the organization's list once per step across both lists, the task names the organization's version, and an unconnected or non-sharing plant never sees or adds it", async () => {
	const org = await organization("sending_network", "Sent Network");
	await published(org, [reworded(everyfield[0]!), own(org, "beef0001")], "0");
	const [EF, OWN] = [everyfield[0]!.key, organizationStepKey(org.id, "beef0001")];

	const p = await plant([org]);
	const fromEveryfield = ok(await add(p.A, [EF])).added[0]!.task;
	assert.deepEqual(await statesOf(p.A, [EF, OWN]), [{ key: EF, taskId: fromEveryfield.id, done: false }]);
	const second = ok(await add(p.A, [EF, OWN], org));
	assert.deepEqual(second.skipped, [EF]);
	assert.deepEqual(
		second.added.map((a) => [a.stepKey, a.task.title]),
		[[OWN, "Book a planning call with your coach"]],
	);
	const rows = await tasks(p.P.id);
	assert.deepEqual(
		rows.map((r) => [r.title, r.step_key, r.step_organization_id, r.parent_id === null]),
		[
			[everyfield[0]!.title, EF, null, true],
			...everyfield[0]!.subtasks.map((t) => [t, null, null, false]),
			[own(org, "x").title, OWN, org.id, true],
			["Pick two dates that work", null, null, false],
		],
	);
	assert.deepEqual(await originOf(p.A, second.added[0]!.task.id), {
		slug: budget.slug,
		title: "First-Year Budget Planning",
		source: { kind: "organization", organizationId: org.id, name: "Sent Network" },
	});
	assert.deepEqual((await originOf(p.member, fromEveryfield.id))?.source, { kind: "global" });

	const q = await plant([org]);
	const rewordedFirst = ok(await add(q.A, [EF], org)).added[0]!.task;
	assert.equal(rewordedFirst.title, "Draft a first-year budget with your sending church");
	assert.deepEqual(ok(await add(q.A, [EF])).skipped, [EF]);
	assert.deepEqual(await statesOf(q.A, [EF]), [{ key: EF, taskId: rewordedFirst.id, done: false }]);

	const unconnected = await plant([]);
	const quiet = await plant([org]);
	await w.admin.execute(sql`UPDATE affiliation SET share_wiki=false WHERE plant_id=${quiet.P.id}`);
	for (const c of [unconnected, quiet]) {
		assert.deepEqual(await listFor(c.A, { kind: "organization", organizationId: org.id }), null);
		assert.equal((await add(c.A, [OWN], org)).status, "refused");
		assert.equal((await add(c.A, [OWN])).status, "refused");
		assert.equal((await add(c.A, [EF], org)).status, "refused");
		assert.deepEqual(await tasks(c.P.id), []);
		assert.deepEqual(await upNextOf(c), [{ key: EF, title: everyfield[0]!.title, source: "Everyfield" }]);
	}
});

test("AC:TARGET-TSK-009 a step the organization drops, a hidden copy, leaving the organization or turning Wiki sharing off removes the list from the plant and keeps every task it added unchanged", async () => {
	const exits: [string, (org: Org, c: Awaited<ReturnType<typeof plant>>) => Promise<unknown>][] = [
		["drops the step", (org) => published(org, [reworded(everyfield[0]!)], "1")],
		[
			"hides its copy",
			async (org) =>
				assert.equal(
					ok(
						await w.api.hideOrganizationArticle(
							w.db,
							await editorOf(org),
							w.cmd({ articleId: ARTICLE, organizationId: org.id }, "1"),
						),
					).state,
					"hide",
				),
		],
		["plant leaves", (org, c) => c.leave(org)],
		[
			"sharing off",
			(org, c) =>
				w.admin.execute(
					sql`UPDATE affiliation SET share_wiki=false WHERE plant_id=${c.P.id} AND organization_id=${org.id}`,
				),
		],
	];
	for (const [name, exit] of exits) {
		const org = await organization("sending_church", `Exit ${name}`);
		await published(org, [reworded(everyfield[0]!), own(org, "dead0001")], "0");
		const OWN = organizationStepKey(org.id, "dead0001");
		const c = await plant([org]);
		const added = ok(await add(c.A, [OWN], org)).added[0]!.task;
		await w.admin.execute(sql`UPDATE task SET status='in_progress' WHERE id=${added.id}`);
		const before = await tasks(c.P.id);
		assert.ok(await originOf(c.A, added.id), name);

		await exit(org, c);
		const list = await listFor(c.A, { kind: "organization", organizationId: org.id });
		assert.ok(!list?.steps.some((s) => s.key === OWN), name);
		assert.equal((await add(c.A, [OWN], org)).status, "refused", name);
		assert.deepEqual(await tasks(c.P.id), before, name);
		assert.equal(await originOf(c.A, added.id), null, name);
		const left = name === "drops the step" ? `Exit ${name}` : "Everyfield";
		assert.deepEqual(
			(await upNextOf(c)).map((s) => [s.key, s.source]),
			[[everyfield[0]!.key, left]],
			name,
		);
	}
});

test("AC:TARGET-TSK-009 Up next offers the plant-level source's list: its wording and own steps at the article's phase, falling through the order, never a personal default, never a step already added from either list, and Add records the organization", async () => {
	const empty = await organization("sending_network", "Quiet Network");
	const org = await organization("sending_network", "Up Next Network");
	const EF = everyfield[0]!.key;
	const OWN = organizationStepKey(org.id, "abba0001");
	await published(org, [reworded(everyfield[0]!), own(org, "abba0001")], "0");
	const orgSteps = [
		{ key: EF, title: "Draft a first-year budget with your sending church", source: "Up Next Network" },
		{ key: OWN, title: "Book a planning call with your coach", source: "Up Next Network" },
	];

	const c = await plant([empty, org]);
	assert.equal(
		ok(await w.api.setSourceOrder(w.db, await w.actor(c.A), w.cmd({ churches: [], networks: [empty.id, org.id] }, "0")))
			.errorCode,
		null,
	);
	assert.equal(
		ok(
			await w.api.setDefaultSource(w.db, await w.actor(c.A), {
				requestKey: randomUUID(),
				input: { source: { kind: "global" } },
			}),
		).errorCode,
		null,
	);
	assert.deepEqual(await upNextOf(c), orgSteps);

	const unconnected = await plant([]);
	assert.deepEqual(await upNextOf(unconnected), [{ key: EF, title: everyfield[0]!.title, source: "Everyfield" }]);

	const q = await plant([org]);
	ok(await add(q.A, [EF]));
	assert.deepEqual(await upNextOf(q), [orgSteps[1]]);
	const added = ok(
		await withTaskWrite(w.db, await w.actor(q.A), (tx, ctx) =>
			writer.answerUpNext(tx, ctx, { requestKey: randomUUID(), input: { stepKey: OWN, answer: "add" } }),
		),
	);
	assert.equal(added.task?.title, "Book a planning call with your coach");
	assert.deepEqual(
		(await tasks(q.P.id)).filter((t) => t.step_key).map((t) => [t.step_key, t.step_organization_id]),
		[
			[EF, null],
			[OWN, org.id],
		],
	);
	assert.deepEqual(await read(q), []);

	await published(org, [reworded(everyfield[0]!)], "1");
	assert.deepEqual(await read(c), [orgSteps[0]]);
	const refused = await withTaskWrite(w.db, await w.actor(c.A), (tx, ctx) =>
		writer.answerUpNext(tx, ctx, { requestKey: randomUUID(), input: { stepKey: OWN, answer: "add" } }),
	);
	assert.equal(refused.status, "refused");
	await c.leave(org);
	assert.deepEqual(await read(c), [{ key: EF, title: everyfield[0]!.title, source: "Everyfield" }]);
});

test("AC:TARGET-TSK-010 Up next never offers an organization's steps on an article of a phase the plant has passed", async () => {
	const org = await organization("sending_network", "Earlier Phase Network");
	const OWN = organizationStepKey(org.id, "abba0002");
	await published(org, [reworded(everyfield[0]!), own(org, "abba0002")], "0");
	const c = await plant([org]);
	const phase = BUDGET_PHASE + 1;
	const others = [BUDGET_PHASE, phase].flatMap((n) =>
		stepsOfPhase(n).flatMap((s) => (s.key === everyfield[0]!.key ? [] : [s.key])),
	);
	await w.admin.execute(sql`UPDATE plant SET phase=${phase} WHERE id=${c.P.id}`);
	await w.admin
		.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,
		answer,answered_at,answered_phase)
		SELECT ${c.P.id}::uuid,k,${phase},'phase',0,false,clock_timestamp()-interval '30 days','declined',
		clock_timestamp()-interval '30 days',${phase}
		FROM unnest(${sql.param(others)}::text[]) k`);
	await w.db.transaction((tx) => releaseUpNext(tx, c.P.id));
	assert.deepEqual(await read(c), []);
	await w.admin.execute(sql`UPDATE plant SET phase=${BUDGET_PHASE} WHERE id=${c.P.id}`);
	await w.db.transaction((tx) => releaseUpNext(tx, c.P.id));
	assert.deepEqual(
		(await read(c)).map((s) => s.key),
		[everyfield[0]!.key, OWN],
	);
});
