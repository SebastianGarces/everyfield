import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { missingFacts } from "../../../apps/web/src/features/onboarding/model.ts";

const resume = (patch) => ({
	status: "available",
	basics: "created",
	plant: { kind: "plant", id: "6b1f1a43-6a8a-4a57-9a35-5f0e7c3d2a10" },
	revision: "2",
	materialRevision: "2",
	currentPhase: 1,
	lead: { answer: "pending" },
	journey: { status: "pending" },
	launch: { status: "pending" },
	scheduledLaunchDate: null,
	scheduleRevision: "1",
	peopleStep: "pending",
	completion: { status: "unfinished" },
	reading: { status: "incomplete" },
	values: "missing",
	practiceService: "missing",
	promotionPlan: "missing",
	...patch,
});
const labels = (patch) => missingFacts(resume(patch), 6).map((m) => m.label);

const ALWAYS = [
	"Phase not declared. You are in the phase the church started in.",
	"No launch date yet.",
	"No lead role assigned.",
	"No people added yet.",
];
const READING = "The 6 foundation articles are not all read yet.";
const VALUES = "Core values not written yet.";
const PRACTICE = "No pre-launch practice service planned yet.";
const PROMOTION = "No promotion plan chosen yet.";

const GROUPS = [
	{ phases: [0, 1], extra: [READING, VALUES] },
	{ phases: [2], extra: [] },
	{ phases: [3], extra: [PRACTICE] },
	{ phases: [4], extra: [PRACTICE, PROMOTION] },
	{ phases: [5, 6], extra: [] },
];
for (const { phases, extra } of GROUPS)
	for (const phase of phases)
		test(`Still to do for a Phase ${phase} church lists the unchanged facts plus its own phase's items`, () => {
			assert.deepEqual(labels({ currentPhase: phase }), [...ALWAYS, ...extra]);
		});

test("a Pre-launch church's practice service and promotion items leave Still to do once each is done", () => {
	assert.deepEqual(labels({ currentPhase: 4, practiceService: "planned" }), [...ALWAYS, PROMOTION]);
	assert.deepEqual(labels({ currentPhase: 4, promotionPlan: "chosen" }), [...ALWAYS, PRACTICE]);
	assert.deepEqual(labels({ currentPhase: 4, practiceService: "planned", promotionPlan: "chosen" }), ALWAYS);
});

test("Still to do follows the church's current phase, not the phase declared at setup", () => {
	const declared = { status: "saved", value: { answer: "existing", phase: 1 }, savedAt: "2026-12-05T00:00:00.000Z" };
	const atSetup = labels({ currentPhase: 1, journey: declared });
	assert.ok(atSetup.includes(READING) && atSetup.includes(VALUES) && !atSetup.includes(PRACTICE));
	const moved = labels({ currentPhase: 4, journey: declared });
	assert.deepEqual(moved, [...ALWAYS.slice(1), PRACTICE, PROMOTION]);
});
