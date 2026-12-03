import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { coldStartGuidance } from "../../../packages/contracts/src/intelligence/cold-start.ts";
import type { PlantFacts } from "../../../packages/contracts/src/intelligence/facts.ts";
import { facts as base } from "./views-fixture.mjs";

const someone = { id: "00000000-0000-4000-8000-000000000002", name: "Jordan" };
const facts = {
	...base,
	committedAdults: { status: "unknown", known: 0, exact: null, needsClassifying: [someone], evidence: [], children: 0 },
	vision: { ...base.vision, status: "unknown" },
} as unknown as PlantFacts;

const PHASE_1 = [
	{
		title: "Record adult or child for 1 person with a commitment",
		detail: "Committed adults stay Unknown until everyone with a commitment is classified.",
		href: "/people",
	},
	{
		title: "Record commitments as people join",
		detail: "0 committed adults known so far. The Phase 1 criterion is 30.",
		href: "/people",
	},
	{
		title: "Record your Vision meetings and who came",
		detail: "Vision rhythm is measured from held meetings with their attendance.",
		href: "/meetings",
	},
	{
		title: "Track follow-ups after meetings",
		detail: "Follow-ups are measured once one is due and recorded.",
		href: "/tasks/follow-ups",
	},
	{ title: "Fill the ministry responsibilities", detail: "2 of 8 have someone assigned.", href: "/ministries" },
	{
		title: "Answer 6 attestations",
		detail: "Prayer, generosity and readiness rest on your answers until Everyfield can count them.",
		href: "/intelligence/attestations",
	},
];

test("a Phase 1 church plant with no assessment reads the same cold-start guidance as before", () => {
	assert.deepEqual(coldStartGuidance(null, facts, 1), {
		title: "Your first assessment hasn't been prepared yet",
		body: "Everyfield prepares one in the background when your records change, and at least once a week.",
		results: "Until then there are no results to show, so nothing here is met or unmet.",
		steps: PHASE_1,
		noSteps: "Your records show no gap to act on yet.",
	});
});

test("a church plant past Phase 1 is never pointed back to 30 committed adults or Vision meetings", () => {
	const stillFit = PHASE_1.filter((s) => s.href !== "/meetings" && s.title !== "Record commitments as people join");
	for (const phase of [2, 3, 4, 5, 6] as const) {
		const { steps } = coldStartGuidance(null, facts, phase);
		assert.deepEqual(steps, stillFit, `Phase ${phase}`);
		const text = JSON.stringify(steps);
		assert.doesNotMatch(text, /Phase 1|criterion|\b30\b|Vision/i, `Phase ${phase}`);
	}
});
