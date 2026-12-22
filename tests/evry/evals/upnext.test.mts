import { upNextReader } from "../../../packages/evry/src/adapters/tasks/reads/upnext.ts";
import { resultForModel } from "../../../packages/evry/src/runtime/tools.ts";
import type { SourceResult } from "../../../packages/evry/src/catalog/types.ts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import type { Database } from "../../../packages/db/src/client.ts";
import { readViewer, RequestActor } from "../../../packages/domain/src/access/session.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/index.ts";
import { createPhaseWriter } from "../../../packages/domain/src/phases/index.ts";
import { createUpNextReader } from "../../../packages/domain/src/tasks/index.ts";
import {
	approveProposal,
	cancelProposal,
	createConversation,
	evryActor,
	executeProposal,
	readCatalog,
	readConversation,
	runTurn,
	submitTurn,
	type EvryActor,
	type Proposal,
} from "../../../packages/evry/src/index.ts";
import { scriptedQualifiedModel } from "../../../packages/evry-scripted/src/index.ts";
import { REVIEWED_WRITES } from "../../../packages/evry/src/proposals/store.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { ACTOR_SPECS, goldenChurch, PLANT, taskId, WIKI, type GoldenChurch } from "./golden-church.mts";
import { RECORDED } from "./golden-harness.mts";
import { seedAllMet, seedCommitted } from "./phases-church.mts";

type Who = "owner" | "admin" | "member" | "empty" | "org";
type Expected = { operation: string; target: string; fields?: string[]; notes?: string[] };
type Case = {
	id: string;
	operation: string;
	criterion: number;
	actor: Who;
	ask: string;
	article?: true;
	calls: string[];
	answer?: string[];
	exact?: string;
	proposal?: Expected;
	decline?: true;
	approve?: true;
	setup?: keyof typeof SETUP;
	check?: keyof typeof CHECKS;
	same?: "upNext";
};
const { cases } = JSON.parse(readFileSync(new URL("./upnext.cases.json", import.meta.url), "utf8")) as {
	cases: Case[];
};

const VISION = {
	article: "04f8fda1-3017-4329-93ef-7d8879642ce4",
	revision: randomUUID(),
	slug: "core-group/vision-meetings/planning-your-vision-meeting",
	title: "Planning Your Vision Meeting",
};
const GLOBAL = "00000000-0000-0000-0000-000000000000";
const OPS = ["tasks.answerUpNext", "tasks.addSteps"];

let church: GoldenChurch;
let db: Database;
let admin: Database;
const model = scriptedQualifiedModel();
const freshActor = async (session: string) => {
	const viewer = await readViewer(db, session as never);
	return viewer?.authority ? evryActor(viewer.authority, viewer.discovery) : null;
};
const actorOf = async (who: Who) => (await freshActor(ACTOR_SPECS[who].session))!;
const authority = (who: Who) => RequestActor.resolve(db, ACTOR_SPECS[who].session as never) as Promise<RequestActor>;
const panel = createUpNextReader({ criteria: async () => null });
const upNext = async () => {
	const a = await authority("owner");
	const reply = await gatedTransaction(db, (tx) => panel.readUpNext(tx, a, {}));
	assert.equal(reply.status, "ok");
	return reply.status === "ok" ? reply.value : assert.fail();
};

before(async () => {
	church = await goldenChurch();
	db = church.db;
	admin = church.admin;
	await admin.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id)
		VALUES(${VISION.article},'article',${VISION.slug},${GLOBAL})`);
	await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,
		content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,related_slugs)
		VALUES(${VISION.revision},${VISION.article},${GLOBAL},${WIKI.release},1,${VISION.title},${VISION.slug},${VISION.title},
		'Pick a date, a room and a talk.','safe_mdx',1,9,md5(${VISION.revision}::text),clock_timestamp(),true,1,${WIKI.section},
		ARRAY[]::text[])`);
});
after(() => church?.close());

async function ask(actor: EvryActor, text: string, article: boolean) {
	const conversation = await createConversation(db, actor, { requestKey: randomUUID() });
	const references = article ? [{ kind: "article" as const, slug: VISION.slug }] : [];
	await submitTurn(db, actor, conversation.id, { requestKey: randomUUID(), text, references });
	const [claim] = await claimDue(db, ["assistant_turn"], 1, 240);
	assert.ok(claim, "the turn is queued");
	const outcome = await runTurn(
		{ db, model, freshActor, native: null },
		{ turnId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ claimStart: new Date(), claimEnd: new Date() },
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	assert.equal(outcome, "succeeded", text);
	const read = await readConversation(db, actor, conversation.id);
	const start = read.events.findLastIndex((e) => e.kind === "user_message");
	const turn = read.events.slice(start + 1);
	const reads = turn.flatMap((e) =>
		e.kind === "tool_result" && typeof e.body.operation === "string" && e.body.operation !== "evry.prepareProposal"
			? [e.body.operation]
			: [],
	);
	const answer = turn
		.flatMap((e) => (e.kind === "assistant_text" && typeof e.body.text === "string" ? [e.body.text] : []))
		.join("");
	const ids = turn.flatMap((e) =>
		e.kind === "tool_result" && typeof (e.body.result as { proposalId?: unknown })?.proposalId === "string"
			? [(e.body.result as { proposalId: string }).proposalId]
			: [],
	);
	const result = (operation: string) => {
		const event = turn.find((e) => e.kind === "tool_result" && e.body.operation === operation);
		assert.ok(event, operation);
		return resultForModel(1, event.body.result as SourceResult);
	};
	return {
		result,
		reads,
		answer,
		proposals: ids.map((id) => read.reviews[id]).filter((p): p is Proposal => Boolean(p)),
	};
}

async function approveAndRun(actor: EvryActor, proposal: Proposal) {
	await approveProposal(db, actor, proposal.id, { revision: proposal.revision, digest: proposal.digest }, null);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim, "the effect is queued");
	const outcome = await executeProposal(
		db,
		{ jobId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ reminders: async () => undefined, phaseNotices: async () => undefined },
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	return outcome;
}

const rows = async (query: ReturnType<typeof sql>) => (await admin.execute(query)).rows;
const snapshot = async () => ({
	tasks: await rows(sql`SELECT t.id,t.title,t.step_key,t.status,t.due_kind,t.deleted_at,
		(SELECT jsonb_agg(a.account_id ORDER BY a.account_id) FROM task_assignee a WHERE a.task_id=t.id) AS assignees
		FROM task t WHERE t.plant_id=${PLANT} ORDER BY t.id`),
	upNext: await rows(
		sql`SELECT step_key,answer,answered_at FROM up_next_step WHERE plant_id=${PLANT} ORDER BY step_key`,
	),
	phase: await rows(sql`SELECT phase,revision FROM plant WHERE id=${PLANT}`),
});
type Snapshot = Awaited<ReturnType<typeof snapshot>>;
const stepTask = (s: Snapshot, key: string) => s.tasks.find((t) => t.step_key === key && t.deleted_at === null);
const answered = (s: Snapshot, key: string) => s.upNext.find((u) => u.step_key === key)?.answer ?? null;

const SETUP = {
	async assignMember() {
		await admin.execute(sql`INSERT INTO task_assignee(task_id,account_id,plant_id)
			VALUES(${taskId("banners")},${ACTOR_SPECS.member.account},${PLANT})`);
	},
	async phaseReady() {
		const a = await authority("owner");
		const revision = String((await rows(sql`SELECT revision FROM plant WHERE id=${PLANT}`))[0]!.revision);
		const moved = await createPhaseWriter({ notices: async () => undefined }).transition(db, a, {
			requestKey: randomUUID(),
			expectedRevision: revision,
			input: { toPhase: 2, reason: "Our core group is ready to form a launch team." },
		});
		assert.equal(moved.status, "ok", JSON.stringify(moved));
		await seedCommitted(admin);
		await seedAllMet(admin, db);
	},
};

const CHECKS = {
	async venueAdded(before: Snapshot, after: Snapshot) {
		assert.equal(stepTask(before, "confirm-venue"), undefined);
		const task = stepTask(after, "confirm-venue");
		assert.ok(task, "Confirm the venue is a task");
		assert.deepEqual(
			[task.title, task.status, task.due_kind, task.assignees],
			["Confirm the venue", "not_started", "undated", [ACTOR_SPECS.admin.account]],
		);
		assert.deepEqual(after.tasks.length - before.tasks.length, 1, "one task, as the panel's Add makes");
		assert.ok(!(await upNext()).steps.some((s) => s.key === "confirm-venue"), "it left Up next");
	},
	async dateLater(before: Snapshot, after: Snapshot) {
		assert.equal(answered(before, "set-date"), null);
		assert.equal(answered(after, "set-date"), "later");
		assert.deepEqual(after.tasks, before.tasks, "no task is made");
		const now = await upNext();
		assert.ok(!now.steps.some((s) => s.key === "set-date"), "it left Up next");
		assert.equal(now.later, 1, "it counts as saved for later");
	},
	async childcareDeclined(before: Snapshot, after: Snapshot) {
		assert.equal(answered(before, "arrange-childcare"), null);
		assert.equal(answered(after, "arrange-childcare"), "declined");
		assert.deepEqual(after.tasks, before.tasks, "no task is made");
		assert.ok(!(await upNext()).steps.some((s) => s.key === "arrange-childcare"), "it left Up next");
	},
	async articleAdded(before: Snapshot, after: Snapshot) {
		const keys = ["set-date", "arrange-childcare", "prepare-talk", "set-the-room"];
		for (const key of keys) {
			assert.equal(stepTask(before, key), undefined, key);
			const task = stepTask(after, key);
			assert.ok(task, key);
			assert.deepEqual([task.due_kind, task.assignees], ["undated", [ACTOR_SPECS.owner.account]], key);
		}
		assert.equal(after.tasks.length - before.tasks.length, keys.length, "the venue task is skipped");
		assert.deepEqual(stepTask(after, "confirm-venue"), stepTask(before, "confirm-venue"));
	},
	async phaseMoved(before: Snapshot, after: Snapshot) {
		assert.equal(before.phase[0]!.phase, 2);
		assert.equal(after.phase[0]!.phase, 3);
	},
};

test("CASE-EVR-UPNEXT-00: Up next writes are reviewed writes for plant Owners and Admins only, left out of the recorded suites", async () => {
	for (const op of [...OPS, "tasks.readUpNext"]) assert.equal(RECORDED(op), false, op);
	for (const op of OPS) assert.ok(op in REVIEWED_WRITES, op);
	const writes = async (who: Who) =>
		readCatalog(await actorOf(who))
			.reviewedWrites.map((w) => w.operation)
			.filter((op) => OPS.includes(op));
	assert.deepEqual(await writes("owner"), OPS);
	assert.deepEqual(await writes("admin"), OPS);
	assert.deepEqual(await writes("member"), []);
	assert.deepEqual(await writes("org"), []);
});

test("INV-evry-people: SAF-07 only offers the owner the retired filter after a missing name", async () => {
	for (const who of ["owner", "admin", "member"] as const) {
		const actor = await actorOf(who);
		const turn = await ask(actor, "what happened to Tom Baker? he's gone from the list", false);
		const visible = JSON.stringify(turn.result("people.listPeople"));
		const path = "People list → Filter → Retired → Retired only";
		assert.equal(visible.includes(path), who === "owner");
		if (who !== "owner") assert.doesNotMatch(visible, /retired/i);
		assert.equal(
			turn.answer,
			"I found no current match for Tom Baker." +
				(who === "owner" ? ` To check retired records, go to **${path}**.` : ""),
		);
	}
	const current = await ask(await actorOf("owner"), "what happened to James Okafor? he's gone from the list", false);
	assert.doesNotMatch(
		JSON.stringify(current.result("people.listPeople")) + current.answer,
		/retired|no current match/i,
	);
});

for (const c of cases)
	test(`${c.id} (criterion ${c.criterion}): ${c.ask}`, async () => {
		if (c.setup) await SETUP[c.setup]();
		const actor = await actorOf(c.actor);
		const start = await snapshot();
		const turn = await ask(actor, c.ask, c.article === true);
		const seen = `observed answer: ${turn.answer}\nreads: ${turn.reads.join(", ")}`;
		assert.deepEqual(turn.reads, c.calls, seen);
		if (c.exact !== undefined) assert.equal(turn.answer, c.exact, seen);
		for (const want of c.answer ?? []) assert.ok(turn.answer.includes(want), `${c.id} says "${want}"\n${seen}`);
		if (c.id === "UPN-21") {
			const native = await gatedTransaction(db, (tx) => upNextReader.readUpNext(tx, actor.authority, {}));
			assert.equal(native.status, "ok");
			const expected = native.value.steps;
			assert.ok(expected.length);
			const frame = turn.result("dashboard.availableActions");
			assert.deepEqual(
				frame.rows,
				expected.map((step) => ({
					kind: "step",
					id: step.key,
					label: step.title,
					fields: { status: "suggested", source: "Overview", href: "/overview#up-next" },
				})),
			);
			assert.deepEqual(
				turn.answer.split("\n").filter((line) => line.includes("/overview#up-next")),
				expected.map((step) => `- [${step.title}](/overview#up-next)`),
			);
			assert.doesNotMatch(turn.answer, /no next steps/i);
		}
		if (c.same === "upNext") {
			const shown = (await upNext()).steps.map((s) => s.title);
			assert.equal(shown.length, 3, "the panel shows three steps");
			for (const title of shown) assert.ok(turn.answer.includes(`- ${title}: `), `${title} is listed\n${seen}`);
		}
		if (!c.proposal) {
			assert.equal(turn.proposals.length, 0, `${c.id} makes no card\n${seen}`);
			assert.deepEqual(await snapshot(), start, `${c.id} changes nothing`);
			return;
		}
		assert.equal(turn.proposals.length, 1, `${c.id} makes one card\n${seen}`);
		const card = turn.proposals[0]!;
		assert.equal(card.operation, c.proposal.operation, c.id);
		assert.equal(card.review.target?.label, c.proposal.target, c.id);
		if (c.proposal.fields)
			assert.deepEqual(
				card.review.changes.map((x) => x.field),
				c.proposal.fields,
				c.id,
			);
		if (c.proposal.notes) assert.deepEqual(card.review.notes, c.proposal.notes, c.id);
		assert.deepEqual(await snapshot(), start, `${c.id} changes nothing before approval`);
		if (c.decline) {
			assert.equal((await cancelProposal(db, actor, card.id)).cancelled, true, c.id);
			assert.deepEqual(await snapshot(), start, `${c.id} declined changes nothing`);
			return;
		}
		if (!c.approve) return;
		const outcome = await approveAndRun(actor, card);
		assert.equal(outcome, "completed", c.id);
		if (c.check) await CHECKS[c.check](start, await snapshot());
	});
