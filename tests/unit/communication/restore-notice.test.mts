import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreText, type SuppressionReport } from "../../../apps/web/src/features/communication/model.ts";

test("BUG-c501e8f58: a restore receipt cannot announce delivery while the refreshed address is paused or unavailable", () => {
	const clear: SuppressionReport = {
		address: "owner@church.test",
		active: false,
		reason: null,
		optedOutAt: null,
		restores: [],
	};
	const receipt = { suppressionClears: 0, optOutsLifted: 1 };
	assert.equal(restoreText(receipt, undefined), null);
	assert.equal(restoreText(receipt, clear), "Church email reaches this address again. No new email was sent.");
	assert.equal(restoreText(receipt, { ...clear, active: true, reason: "hard_bounce" }), null);
	assert.equal(
		restoreText({ suppressionClears: 0, optOutsLifted: 0 }, { ...clear, optedOutAt: "2026-09-30T12:00:00Z" }),
		null,
	);
});
