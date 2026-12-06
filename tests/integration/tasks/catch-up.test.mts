import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import {
	catchUpReader,
	createTaskWriter,
	createUpNextReader,
	releaseUpNext,
	sweepUpNext,
	type TaskContext,
	type TaskReply,
	type TaskWriter,
	withTaskWrite,
} from "../../../packages/domain/src/tasks/index.ts";
import { stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import { createPhaseWriter, readCatalog } from "../../../packages/domain/src/phases/index.ts";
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

let f: Awaited<ReturnType<typeof fixture>>;
let writer: TaskWriter;
const reader = createUpNextReader({ criteria: async () => ({}) });
const phases = createPhaseWriter({ notices: async () => {} });
const rows = async <R extends Record<string, unknown>>(q: SQL) => (await f.admin.execute<R>(q)).rows;
const write = <K extends keyof Writes>(who: Who, op: K, input: object) =>
	withTaskWrite(f.db, who.actor, (tx, ctx) => (writer as unknown as Writes)[op](tx, ctx, input));
const answer = (who: Who, stepKeys: readonly string[], choice: string, requestKey: string = randomUUID()) =>
	write(who, "answerCatchUp", { requestKey, input: { stepKeys, answer: choice } });
const dismiss = (who: Who, requestKey: string = randomUUID()) =>
	write(who, "dismissCatchUp", { requestKey, input: {} });
const upNext = async (who: Who) => ok(await gatedTransaction(f.db, (tx) => reader.readUpNext(tx, who.actor)));
const catchUp = (who: Who) => gatedTransaction(f.db, (tx) => catchUpReader.readCatchUp(tx, who.actor));
const listed = async (who: Who) =>
	ok(await catchUp(who)).groups.map((g) => [g.phase.phase, g.steps.map((s) => s.key)] as const);
const keysOf = (phase: number) => stepsOfPhase(phase).map((s) => s.key);
const release = (w: Workspace) => f.db.transaction((tx) => releaseUpNext(tx, w.id));
const tasksOf = (w: Workspace) =>
	rows<{ step_key: string | null; due_kind: string | null; parent_id: string | null }>(
		sql`SELECT step_key, due_kind, parent_id::text FROM task WHERE plant_id=${w.id} AND deleted_at IS NULL ORDER BY created_at`,
	);
const answers = (w: Workspace) =>
	rows<{ step_key: string; answer: string }>(
		sql`SELECT step_key, answer FROM catch_up_step WHERE plant_id=${w.id} ORDER BY step_key`,
	);
const phaseOf = async (w: Workspace) =>
	(await rows<{ phase: number }>(sql`SELECT phase FROM plant WHERE id=${w.id}`))[0]!.phase;

async function seated(w: Workspace, role: "owner" | "admin" | "member") {
	const a = await f.account();
	const seatId = await f.seat(a, w, role);
	return { ...a, seatId, actor: await f.actor(a.session) };
}
async function church() {
	const w = await f.workspace();
	await f.admin.execute(sql`UPDATE plant SET phase=1,onboarding_completed_at=clock_timestamp() WHERE id=${w.id}`);
	return { w, owner: await seated(w, "owner"), admin: await seated(w, "admin"), member: await seated(w, "member") };
}
const revisionOf = async (w: Workspace) =>
	(await rows<{ revision: string }>(sql`SELECT revision::text FROM plant WHERE id=${w.id}`))[0]!.revision;
async function declare(who: Who, w: Workspace, phase: number) {
	const r = await phases.declare(f.db, who.actor, {
		requestKey: randomUUID(),
		expectedRevision: await revisionOf(w),
		input: { phase },
	});
	assert.equal(r.status, "ok");
}
async function move(who: Who, w: Workspace, toPhase: number) {
	const r = await phases.transition(f.db, who.actor, {
		requestKey: randomUUID(),
		expectedRevision: await revisionOf(w),
		input: { toPhase, reason: "Ready for the next phase." },
	});
	assert.equal(r.status, "ok");
}
async function declaredAt3() {
	const c = await church();
	await declare(c.owner, c.w, 3);
	await release(c.w);
	return c;
}

before(async () => {
	f = await fixture();
	writer = createTaskWriter({ reminders: async () => {} });
});
after(() => f.close());

test("AC:TARGET-TSK-010 a plant declared at Phase 3 gets no Phase 0-2 steps in Up next or Tasks, and Catch up lists them by phase", async () => {
	const c = await declaredAt3();
	await sweepUpNext(f.db, 1000);
	const view = await upNext(c.owner);
	assert.ok(view.steps.length > 0);
	assert.ok(
		view.steps.every((s) => keysOf(3).includes(s.key)),
		"only Phase 3 steps",
	);
	assert.deepEqual(await tasksOf(c.w), []);
	const names = (await readCatalog()).phases;
	assert.deepEqual([view.phase.phase, view.catchUp], [3, { intro: true }]);
	assert.deepEqual(await listed(c.admin), [
		[0, keysOf(0)],
		[1, keysOf(1)],
		[2, keysOf(2)],
	]);
	const read = ok(await catchUp(c.owner));
	assert.equal(read.groups[0]!.phase.name, names[0]!.name);
	assert.doesNotMatch(JSON.stringify(read), /\b(due|overdue|late|behind)\b/i);
});

test("AC:TARGET-TSK-010 a plant set up as Launch Sunday that moves back to Pre-launch and forward again keeps its Catch up intro on the current phase", async () => {
	const c = await church();
	await declare(c.owner, c.w, 5);
	await release(c.w);
	const first = await upNext(c.owner);
	assert.deepEqual([first.phase.phase, first.catchUp], [5, { intro: true }]);
	await move(c.owner, c.w, 4);
	const back = await upNext(c.owner);
	assert.deepEqual([back.phase.phase, back.catchUp], [4, { intro: true }]);
	assert.deepEqual(
		(await listed(c.admin)).map(([p]) => p),
		[0, 1, 2, 3],
		"Catch up offers only the phases before Pre-launch",
	);
	await move(c.owner, c.w, 5);
	const ahead = await upNext(c.admin);
	assert.deepEqual([ahead.phase.phase, ahead.catchUp], [5, { intro: true }]);
});

test("AC:TARGET-TSK-010 a forward move past phases keeps the skipped phases' steps out of Up next through every later release", async () => {
	const c = await church();
	await move(c.owner, c.w, 4);
	await sweepUpNext(f.db, 1000);
	for (let n = 0; n < 6; n += 1) {
		await f.admin.execute(
			sql`UPDATE up_next_step SET released_at=released_at-interval '7 days' WHERE plant_id=${c.w.id}`,
		);
		await f.db.transaction((tx) => releaseUpNext(tx, c.w.id, { met: ["committed_adults", "all_team_leaders"] }));
	}
	const released = await rows<{ step_key: string }>(sql`SELECT step_key FROM up_next_step WHERE plant_id=${c.w.id}`);
	assert.ok(released.length > 0);
	assert.ok(
		released.every((r) => keysOf(4).includes(r.step_key)),
		"only Phase 4 steps were released",
	);
	assert.deepEqual(await tasksOf(c.w), []);
	const view = await upNext(c.owner);
	assert.deepEqual([view.phase.phase, view.catchUp], [4, { intro: true }]);
	assert.deepEqual(
		(await listed(c.owner)).map(([phase]) => phase),
		[2, 3],
	);
});

test("AC:TARGET-TSK-010 a plant that started at its first phase and moved one phase at a time has no Catch up", async () => {
	const c = await church();
	await move(c.owner, c.w, 2);
	await move(c.owner, c.w, 3);
	assert.equal((await upNext(c.owner)).catchUp, null);
	refused(await catchUp(c.owner), "unavailable");
	const declared0 = await church();
	await declare(declared0.owner, declared0.w, 0);
	await move(declared0.owner, declared0.w, 1);
	assert.equal((await upNext(declared0.owner)).catchUp, null);
});

test("AC:TARGET-TSK-010 Already done marks several steps in one go, creates no task, keeps the phase, and Undo brings them back", async () => {
	const c = await declaredAt3();
	const picked = keysOf(1).slice(0, 3);
	const key = randomUUID();
	const done = ok(await answer(c.owner, picked, "done", key));
	assert.deepEqual([done.answer, done.stepKeys, done.tasks], ["done", picked, []]);
	assert.deepEqual(ok(await answer(c.owner, picked, "done", key)), done, "a replay returns the same receipt");
	assert.deepEqual(await tasksOf(c.w), []);
	assert.equal(await phaseOf(c.w), 3);
	assert.deepEqual(
		await answers(c.w),
		[...picked].sort().map((k) => ({ step_key: k, answer: "done" })),
	);
	const left = (await listed(c.owner)).find(([phase]) => phase === 1)![1];
	assert.deepEqual(
		left,
		keysOf(1).filter((k) => !picked.includes(k)),
	);
	refused(await answer(c.owner, picked, "done"), "conflict");
	const [audit] = await rows<{ subject_type: string; after_value: unknown }>(
		sql`SELECT subject_type, after_value FROM audit_event WHERE id=${done.receiptId}`,
	);
	assert.deepEqual(audit, { subject_type: "catch_up_step", after_value: { stepKeys: picked, answer: "done" } });
	ok(await answer(c.owner, picked, "restore"));
	assert.deepEqual(await answers(c.w), []);
	assert.deepEqual(await listed(c.owner), [
		[0, keysOf(0)],
		[1, keysOf(1)],
		[2, keysOf(2)],
	]);
	refused(await answer(c.owner, picked, "restore"), "conflict");
});

test("AC:TARGET-TSK-010 steps answered in Catch up never reach Up next, even if the plant later moves into their phase", async () => {
	const c = await declaredAt3();
	const doneKeys = keysOf(2).slice(0, 2);
	const declinedKeys = keysOf(2).slice(2, 4);
	ok(await answer(c.owner, doneKeys, "done"));
	ok(await answer(c.admin, declinedKeys, "decline"));
	await move(c.owner, c.w, 2);
	for (let n = 0; n < 8; n += 1) {
		await f.admin.execute(
			sql`UPDATE up_next_step SET released_at=released_at-interval '7 days' WHERE plant_id=${c.w.id}`,
		);
		await release(c.w);
	}
	const released = (
		await rows<{ step_key: string }>(sql`SELECT step_key FROM up_next_step WHERE plant_id=${c.w.id}`)
	).map((r) => r.step_key);
	assert.ok(
		released.some((k) => keysOf(2).includes(k)),
		"Phase 2 is now worked in Everyfield",
	);
	for (const k of [...doneKeys, ...declinedKeys]) assert.ok(!released.includes(k), k);
	assert.deepEqual(
		(await listed(c.owner)).map(([phase]) => phase),
		[0, 1],
		"Phase 2 left Catch up once the plant worked in it",
	);
});

test("AC:TARGET-TSK-010 Not for us sets steps aside, Undo restores them, and a set-aside step can still be added from its article", async () => {
	const c = await declaredAt3();
	const picked = keysOf(0).slice(0, 2);
	ok(await answer(c.admin, picked, "decline"));
	assert.deepEqual(
		await answers(c.w),
		[...picked].sort().map((k) => ({ step_key: k, answer: "declined" })),
	);
	ok(await answer(c.admin, picked, "restore"));
	assert.deepEqual((await listed(c.owner))[0]![1], keysOf(0));
	ok(await answer(c.admin, picked, "decline"));
	const added = ok(
		await write(c.owner, "addSteps", {
			requestKey: randomUUID(),
			input: { stepKeys: [picked[0]], assigneeId: c.owner.id },
		}),
	);
	assert.equal(added.added.length, 1);
	assert.ok((await tasksOf(c.w)).some((t) => t.step_key === picked[0]));
});

test("AC:TARGET-TSK-010 Add makes ordinary undated tasks with the step's subtasks, one or several at a time, and they leave Catch up for good", async () => {
	const c = await declaredAt3();
	const withSubtasks = stepsOfPhase(1).find((s) => s.subtasks?.length)!.key;
	const [one, ...more] = [withSubtasks, ...keysOf(1).filter((k) => k !== withSubtasks)];
	const single = ok(await answer(c.owner, [one!], "add"));
	assert.equal(single.tasks.length, 1);
	assert.deepEqual([single.tasks[0]!.due, single.tasks[0]!.overdue], [{ kind: "undated" }, null]);
	const bulk = ok(await answer(c.admin, more.slice(0, 3), "add"));
	assert.equal(bulk.tasks.length, 3);
	const tasks = await tasksOf(c.w);
	assert.deepEqual(
		tasks.filter((t) => t.parent_id === null).map((t) => t.step_key),
		[one, ...more.slice(0, 3)],
	);
	assert.ok(
		tasks.some((t) => t.parent_id !== null),
		"subtasks came along",
	);
	assert.ok(
		tasks.every((t) => t.due_kind === "undated"),
		"no task has a due date",
	);
	assert.ok(!(await listed(c.owner)).find(([p]) => p === 1)![1].includes(one!));
	refused(await answer(c.owner, [one!], "add"), "conflict");
	refused(await answer(c.owner, [one!], "done"), "conflict");
	await move(c.owner, c.w, 1);
	await release(c.w);
	const released = (
		await rows<{ step_key: string }>(sql`SELECT step_key FROM up_next_step WHERE plant_id=${c.w.id}`)
	).map((r) => r.step_key);
	assert.ok(!released.includes(one!));
});

test("AC:TARGET-TSK-010 Not now hides the intro for every Owner and Admin, writes no task or answer, and Catch up stays reachable", async () => {
	const c = await declaredAt3();
	ok(await dismiss(c.owner));
	assert.deepEqual((await upNext(c.admin)).catchUp?.intro, false);
	assert.deepEqual((await upNext(c.owner)).catchUp, { intro: false });
	ok(await dismiss(c.admin));
	assert.deepEqual([await tasksOf(c.w), await answers(c.w)], [[], []]);
	assert.equal((await listed(c.owner)).length, 3);
});

test("AC:TARGET-TSK-010 marking or adding one step in Catch up hides the Starting partway intro for good, and the Catch up link stays", async () => {
	const marked = await declaredAt3();
	assert.deepEqual((await upNext(marked.owner)).catchUp, { intro: true }, "never opened, so the intro still shows");
	ok(await answer(marked.owner, keysOf(0).slice(0, 1), "done"));
	assert.deepEqual((await upNext(marked.owner)).catchUp, { intro: false });
	assert.deepEqual((await upNext(marked.admin)).catchUp, { intro: false }, "a fresh read by anyone else agrees");
	const added = await declaredAt3();
	ok(await answer(added.owner, keysOf(1).slice(0, 1), "add"));
	assert.deepEqual((await upNext(added.owner)).catchUp, { intro: false });
	assert.ok((await listed(added.owner)).length > 0, "Catch up still has open steps to reach from the link");
});

test("AC:TARGET-TSK-010 Catch up hides an emptied phase group and is all caught up once every step is answered", async () => {
	const c = await declaredAt3();
	ok(await answer(c.owner, keysOf(0), "done"));
	assert.deepEqual(
		(await listed(c.owner)).map(([phase]) => phase),
		[1, 2],
	);
	ok(await answer(c.owner, keysOf(1), "decline"));
	ok(await answer(c.owner, keysOf(2), "add"));
	assert.deepEqual(ok(await catchUp(c.owner)).groups, []);
	const view = await upNext(c.owner);
	assert.deepEqual(view.catchUp?.intro, false, "nothing left, so no intro card");
});

test("AC:TARGET-TSK-010 a Member cannot read Catch up and every Catch up command refuses them with nothing changed", async () => {
	const c = await declaredAt3();
	refused(await catchUp(c.member), "unavailable");
	refused(await answer(c.member, keysOf(0).slice(0, 1), "done"), "unavailable");
	refused(await answer(c.member, keysOf(0).slice(0, 1), "add"), "unavailable");
	refused(await answer(c.member, keysOf(0).slice(0, 1), "decline"), "unavailable");
	refused(await dismiss(c.member), "unavailable");
	assert.deepEqual([await tasksOf(c.w), await answers(c.w)], [[], []]);
	const [plant] = await rows<{ dismissed: boolean }>(
		sql`SELECT coalesce((SELECT catch_up_dismissed_at IS NOT NULL FROM up_next_plant WHERE plant_id=${c.w.id}),false) AS dismissed`,
	);
	assert.equal(plant!.dismissed, false);
	ok(await answer(c.owner, keysOf(0).slice(0, 1), "done"));
	refused(await answer(c.member, keysOf(0).slice(0, 1), "restore"), "unavailable");
	assert.equal((await answers(c.w)).length, 1);
});
