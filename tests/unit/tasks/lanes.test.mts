import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { BULK, createTasksStore } from "../../../apps/web/src/features/tasks/TasksScreen.store.ts";

type Answer = { status: "ok"; value: null } | { status: "refused"; code: string } | { status: "lost" };

function deferred() {
	let answer: (value: Answer) => void = () => {};
	const sent = new Promise<Answer>((resolve) => (answer = resolve));
	return { sent, answer };
}

const lanesOf = () => createTasksStore({ opened: null, report: () => {} }).getState();
const flush = () => new Promise((resolve) => setImmediate(resolve));

test("the lanes view keeps its identity until a lane changes, then shows each save's wait and notice as of that change", async () => {
	const { lanes } = lanesOf();
	const first = lanes.view();
	assert.equal(lanes.view(), first, "nothing changed, so the same view comes back");
	assert.equal(first.of("a").wait, null);
	assert.deepEqual(first.notices, []);

	const reply = deferred();
	const saving = lanes.of("a").save({ what: "“Call Sam”", send: () => reply.sent, ok: () => {} });
	const during = lanes.view();
	assert.notEqual(during, first);
	assert.equal(during.of("a").wait, "saving");
	assert.equal(first.of("a").wait, null, "an earlier view does not change under the render that holds it");

	reply.answer({ status: "lost" });
	await saving;
	const lost = lanes.view();
	assert.equal(lost.of("a").wait, "unknown");
	assert.deepEqual(
		lost.notices.map(([id, view]) => [id, view.notice?.tone, view.notice?.what]),
		[["a", "unknown", "“Call Sam”"]],
	);
});

test("rows a bulk change holds read as saving while it saves, and stop once it answers", async () => {
	const { lanes, actions } = lanesOf();
	const reply = deferred();
	let saving: Promise<void> = Promise.resolve();
	actions.startBulk(["r1", "r2"], () => {
		actions.holdBulk(["r1", "r2"]);
		saving = lanes.of(BULK).save({ what: "The change to 2 tasks", send: () => reply.sent, ok: () => {} });
	});
	const during = lanes.view();
	assert.deepEqual(
		["r1", "r2", "r3", BULK].map((id) => during.of(id).wait),
		["saving", "saving", null, "saving"],
	);
	reply.answer({ status: "refused", code: "stale" });
	await saving;
	await flush();
	const after = lanes.view();
	assert.deepEqual(
		["r1", "r2", BULK].map((id) => after.of(id).wait),
		[null, null, null],
	);
	assert.deepEqual(
		after.notices.map(([id, view]) => [id, view.notice?.tone]),
		[[BULK, "refused"]],
	);
});
