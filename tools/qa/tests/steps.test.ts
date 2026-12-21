import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import test from "node:test";
import { runSteps } from "../steps.mjs";
import { timeline } from "../timeline.mjs";

test("INV-qa: retries and a hung response share one deadline, even when the step is marked again", async (t) => {
	t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
	const index = timeline(Date.now);
	const recording = runSteps(index, async ({ step }: { step: (text: string) => void }) => {
		step("Open form");
		t.mock.timers.tick(8000);
		step("Submit");
		t.mock.timers.tick(9000);
		step("Submit");
		await new Promise(() => {});
	});
	t.mock.timers.tick(5999);
	assert.equal(
		index.finish(22999, 22.999).some((mark) => mark.kind === "problem"),
		false,
	);
	t.mock.timers.tick(1);
	await recording;
	const marks = index.finish(23000, 23);
	assert.deepEqual(
		marks.map((mark) => [mark.kind, mark.at_s]),
		[
			["step", 0],
			["step", 8],
			["problem", 23],
		],
	);
	assert.match(marks.at(-1)!.text, /Submit/);
});
