import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	adultsDetail,
	adultsValue,
	adultsVerdict,
	contactDetail,
	contactLine,
	contactValue,
	coverageValue,
	followUpsDetail,
	followUpsValue,
	GROWTH_LABEL,
	ownershipDetail,
	ownershipValue,
	sourceRows,
	sourcesDetail,
	sourcesValue,
	trainingValue,
	trainingVerdict,
	VISION_LABEL,
	visionDetail,
} from "../../../apps/web/src/features/intelligence/facts-model.ts";

const person = { id: "00000000-0000-4000-8000-000000000001", name: "Sam" };

test("AC:CA004 an unresolved count reads Unknown with at least 29 and who needs classifying, never 29 or Not met", () => {
	const a = { status: "unknown", known: 29, exact: null, needsClassifying: [person], evidence: [], children: 0 };
	assert.equal(adultsValue(a), "Unknown");
	assert.deepEqual(adultsVerdict(a), { status: "unknown", label: "Unknown" });
	assert.match(adultsDetail(a), /^At least 29 committed adults\. 1 person needs an adult or child classification/);
	const met = { ...a, status: "met", known: 30, exact: 30, needsClassifying: [] };
	assert.deepEqual([adultsValue(met), adultsVerdict(met).label], ["30", "Met"]);
});

test("AC:CA017 AC:PI-CASE-003 growth and Vision labels use the approved words", () => {
	assert.equal(GROWTH_LABEL.slowed.label, "Momentum has slowed");
	assert.equal(GROWTH_LABEL.stalled.label, "Growth has stalled");
	assert.equal(VISION_LABEL.watch.label, "Past the 21-day mark");
	const v = {
		status: "watch",
		reason: null,
		lastHeldOn: "2026-10-23",
		daysSince: 22,
		lastAttendance: [18, 21],
		nextScheduledOn: "2026-11-17",
	};
	assert.equal(
		visionDetail(v),
		"Since the last completed Vision meeting on Oct 23, 2026. 21 then 18 attended. Next scheduled Nov 17, 2026; it counts once it is held.",
	);
	assert.match(visionDetail({ ...v, status: "unknown", reason: "no_attendance" }), /No attendance is recorded yet/);
});

test("AC:PI-TASK-CONTACT-001 AC:B01-002 AC:B01-020 follow-ups, coverage and training read as counts", () => {
	const f = {
		status: "measured",
		onTime: 2,
		measured: 3,
		noLongerNeeded: 1,
		pending: 0,
		unmeasured: 0,
		contacted: 1,
		total: 4,
	};
	assert.equal(followUpsValue(f), "2 of 3 on time");
	assert.equal(
		followUpsDetail(f),
		"Completed within 48 hours of the meeting. 1 left out because it was no longer needed.",
	);
	assert.equal(contactLine(f), "Recorded contact: 1 follow-up. A ticked task is not contact.");
	assert.equal(coverageValue({ filled: 6, slots: 8, people: 4 }), "6 of 8 filled, 4 people");
	const t = { status: "not_met", complete: 9, total: 10, programs: [] };
	assert.deepEqual([trainingValue(t), trainingVerdict(t).label], ["9 of 10", "Not complete"]);
});

test("AC:PI-CASE-002 the source reading lists each recorded source with its count, Unknown apart, and the total", () => {
	const s = {
		cohort: "live_people",
		total: 7,
		counts: { partner_church: 2, personal_referral: 1, other: 1, unknown: 3 },
	};
	assert.deepEqual(
		sourceRows(s).map((r) => [r.label, r.count]),
		[
			["Personal referral", 1],
			["Partner church", 2],
			["Other", 1],
		],
	);
	assert.equal(sourcesValue(s), "7 people");
	assert.match(sourcesDetail(s), /^Unknown: 3\./);
	assert.match(sourcesDetail({ ...s, total: 4, counts: { website: 4 } }), /^Unknown: 0\./);
	const none = { cohort: "live_people", total: 0, counts: {} };
	assert.deepEqual([sourceRows(none), sourcesValue(none)], [[], "0 people"]);
	assert.match(sourcesDetail(none), /No one is on your people list yet/);
});

const at = (recent, lastContactedAt = "2026-11-01T12:00:00.000Z") => ({
	person,
	lastContactedAt,
	recent,
});
test("AC:PI-CASE-008 AC:PI-CASE-010 contact freshness counts recent, longer ago and none on record over the stated window", () => {
	const c = { recentDays: 14, people: [at(true), at(true), at(false), at(null, null), at(null, null), at(null)] };
	assert.equal(contactValue(c), "2 of 6");
	assert.deepEqual(contactDetail(c), [
		"Of 6 committed people: 2 contacted in the last 14 days, 1 longer ago, 2 with no contact on record.",
		"1 with a contact dated later than this reading is not counted.",
	]);
	const empty = { recentDays: 14, people: [] };
	assert.equal(contactValue(empty), "No one yet");
	assert.match(contactDetail(empty)[0], /No one has an active commitment yet/);
});

test("AC:PI-CASE-009 follow-up ownership counts owners, owned, unowned and people with overdue unowned follow-ups", () => {
	const ids = (n) => Array.from({ length: n }, (_, i) => `00000000-0000-4000-8000-00000000001${i}`);
	const o = { owners: 1, owned: ids(2), unowned: ids(1), staleUnownedPeople: 1 };
	assert.equal(ownershipValue(o), "2 of 3 owned");
	assert.deepEqual(ownershipDetail(o), [
		"2 owned, 1 with no owner. 1 person owns at least one.",
		"1 person has an overdue follow-up with no owner.",
	]);
	assert.deepEqual(ownershipDetail({ owners: 0, owned: [], unowned: ids(3), staleUnownedPeople: 2 }), [
		"0 owned, 3 with no owner. 0 people own at least one.",
		"2 people have an overdue follow-up with no owner.",
	]);
	const none = { owners: 0, owned: [], unowned: [], staleUnownedPeople: 0 };
	assert.deepEqual([ownershipValue(none), ownershipDetail(none)], ["None open", ["No follow-up is open right now."]]);
});
