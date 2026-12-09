import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import * as c from "../../../packages/contracts/src/intelligence/index.ts";
import { checkDraft } from "../../../packages/domain/src/intelligence/checks.ts";
import { criteriaOf, readingOf } from "../../../packages/domain/src/intelligence/views.ts";
import { readCatalog } from "../../../packages/domain/src/phases/catalog.ts";
import { facts } from "./views-fixture.mjs";

const ISO_DATE = /\b\d{4}-\d{2}-\d{2}\b/;
const SNAKE_CASE = /\b[a-z]+(?:_[a-z]+)+\b/;
const plant = c.plantFacts.parse({
	...facts,
	vision: { ...facts.vision, nextScheduledOn: "2026-12-07" },
	launch: { targetOn: "2027-01-17", daysToLaunch: 46 },
});
const catalog = c.factCatalog(plant, 1);
const entry = (key: string) => catalog.find((f) => f.key === key);

test("facts handed to the drafter carry readable dates and plain-word answers, never an ISO date or a snake_case key", () => {
	assert.equal(entry("vision.nextScheduledOn")?.value, "Mon, Dec 7, 2026");
	assert.equal(entry("launch.targetOn")?.value, "Sun, Jan 17, 2027");
	assert.deepEqual(
		[entry("attestations.prayer_rhythm_established"), entry("attestations.prayer_rhythm_established.asOf")].map((f) => [
			f?.label,
			f?.value,
		]),
		[
			["Corporate prayer rhythm established", "Yes"],
			["Corporate prayer rhythm established, answered on", "Fri, Sep 18, 2026"],
		],
	);
	assert.deepEqual(
		[entry("attestations.systems_tested"), entry("attestations.systems_tested.asOf")].map((f) => [
			f?.label,
			f?.value,
			f?.status,
		]),
		[
			["Launch systems tested", "Not answered yet", "unanswered"],
			["Launch systems tested, answered on", "Not answered yet", "unanswered"],
		],
	);
	for (const f of catalog) {
		assert.doesNotMatch(f.label, SNAKE_CASE, `${f.key} label`);
		assert.doesNotMatch(String(f.value), ISO_DATE, `${f.key} value`);
	}
});

test("a draft that copies a readable fact date passes the date check, and a date no fact holds is still caught", () => {
	const input: c.ModelInput = {
		phase: 1,
		asOf: "2026-12-02T16:00:00.000Z" as c.ModelInput["asOf"],
		today: "2026-12-02" as c.ModelInput["today"],
		rubric: "v1",
		facts: catalog,
		passages: [],
	};
	const point = (body: string) => ({
		title: "Set the next Vision meeting",
		body,
		urgency: "watch" as const,
		citations: ["vision.nextScheduledOn"],
	});
	const draft = (body: string) => ({
		summary: "This looks at your launch progress in Phase 1.",
		focus: point(body),
		supporting: [point("Your next Vision meeting is on Dec 7."), point("It is set for December 7, 2026.")],
		positives: [],
	});
	const dates = (body: string) =>
		checkDraft(draft(body), input)
			.filter((v) => v.rule === "invented_date")
			.map((v) => v.detail);
	assert.deepEqual(dates("Your next Vision meeting is recorded for Mon, Dec 7, 2026."), []);
	assert.deepEqual(dates("Your next Vision meeting is recorded for Tue, Dec 8, 2026."), ["Dec 8, 2026"]);
});

test("criteria evidence and readings show the question in plain words with Not answered yet and readable dates", async () => {
	const phases = await readCatalog();
	const assessed = (f: c.PlantFacts) => [0, 1, 2, 3, 4, 5].flatMap((phase) => criteriaOf(phases, phase, f));
	const criteria = assessed(plant);
	const tested = criteria.find((x) => x.key === "systems_tested");
	assert.deepEqual(tested?.evidence, [
		{ key: "attestations.systems_tested", label: "Launch systems tested", value: "Not answered yet" },
		{
			key: "attestations.systems_tested.asOf",
			label: "Launch systems tested, answered on",
			value: "Not answered yet",
		},
	]);
	const launch = criteria.find((x) => x.key === "launch_date_set");
	assert.equal(launch && readingOf(launch), "Launch Sunday set for Sun, Jan 17, 2027");
	const answered = c.plantFacts.parse({
		...plant,
		attestations: plant.attestations.map((a) =>
			a.key === "systems_tested"
				? {
						...a,
						state: "answered",
						value: "not_yet",
						asOf: "2026-11-30",
						ageDays: 2,
						renewal: { status: "does_not_expire" },
					}
				: a,
		),
	});
	const reread = assessed(answered).find((x) => x.key === "systems_tested");
	assert.equal(reread && readingOf(reread), "Answered not yet as of Mon, Nov 30, 2026");
});
