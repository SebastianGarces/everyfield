import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { milestones } from "../../../apps/web/src/features/people/milestones.ts";

const zone = "America/Chicago";
const added = { kind: "activity", id: "added", action: "created", occurredAt: "2026-11-02T01:00:00Z" };
test("A sparse Journey uses the church date and never turns creation into attendance", () => {
	assert.deepEqual(milestones([], null, [], zone), []);
	assert.deepEqual(milestones([added], null, [], zone), [{ id: "added", day: "2026-11-01", title: "Added to People" }]);
});
test("Journey deduplicates receipts and uses corrected event days, omitting voided cards", () => {
	const events = [
		{ ...added, id: "receipt", action: "interview_recorded", recordId: "interview" },
		{ ...added, id: "stage", kind: "stage_changed", from: "prospect", to: "interviewed" },
		added,
	];
	const interview = { id: "interview", occurredOn: "2026-10-28" };
	const card = { id: "card", occurredOn: "2026-11-02", voidedAt: null };
	const records = { interviews: { items: [interview] }, commitments: { items: [card] } };
	assert.deepEqual(
		milestones(events, records, [], zone).map((r) => r.title),
		["Interview", "Added to People", "Interviewed", "Commitment"],
	);
	assert.deepEqual(
		milestones(
			events,
			records,
			[
				{ type: "interview", record: { ...interview, occurredOn: "2026-10-26" } },
				{ type: "commitment", record: { ...card, voidedAt: added.occurredAt } },
			],
			zone,
		).map((r) => r.day),
		["2026-10-26", "2026-11-01", "2026-11-01"],
	);
});
