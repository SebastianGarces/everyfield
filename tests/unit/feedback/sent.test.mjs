import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { feedbackSent, sentFeedback } from "../../../apps/web/src/features/feedback/sent.ts";

test("Sent feedback shows each successful send once, newest first, only in the current list", () => {
	const list = sentFeedback();
	let visible = [];
	const leave = list.subscribe(() => {
		visible = list.snapshot();
	});
	const receipt = { id: "a", submittedAt: "2026-12-17T10:00:00Z", category: "suggestion" };
	feedbackSent(receipt, "First idea");
	assert.equal(visible[0].description, "First idea");
	feedbackSent(receipt, "First idea");
	feedbackSent({ ...receipt, id: "b" }, "Another idea");
	assert.deepEqual(
		visible.map((row) => row.description),
		["Another idea", "First idea"],
	);
	leave();
	feedbackSent({ ...receipt, id: "c" }, "Sent elsewhere");
	assert.equal(visible.length, 2);
	assert.deepEqual(sentFeedback().snapshot(), []);
});
