import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { launchDistanceText } from "../../../apps/web/src/features/intelligence/assessment-model.ts";
import { phaseText } from "../../../apps/web/src/features/phases/model.ts";

test("Plant Intelligence names Phase 4 the way Overview does, with no weeks qualifier", () => {
	assert.equal(phaseText(4), "Phase 4 · Pre-launch");
});

test("the assessment's day count reads as plain words", () => {
	assert.equal(launchDistanceText(46), "46 days before the launch date");
	assert.equal(launchDistanceText(1), "1 day before the launch date");
	assert.equal(launchDistanceText(0), "on the launch date");
	assert.equal(launchDistanceText(-3), "3 days after the launch date");
});
