import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	emptyDraft,
	keepSelection,
	outcomeInput,
	pickOutcome,
	preferredOwners,
	totalsAfter,
	coverageOf,
	windowAt,
	withOutcome,
} from "../../../apps/web/src/features/followups/model.ts";
import { ownerText } from "../../../apps/web/src/features/tasks/model.ts";
import { churchMinute } from "../../../packages/contracts/src/common/index.ts";

const now = new Date("2026-10-21T15:00:00.000Z");
const zone = "America/Chicago";

test("AC:TARGET-MTG-022 contacted needs the person to say when; the time is never assumed", () => {
	assert.deepEqual(outcomeInput(emptyDraft(), { completable: true, now, zone }), {
		ok: false,
		errors: { outcome: "Choose an outcome." },
	});
	const d = pickOutcome(emptyDraft(), "contacted");
	const missing = outcomeInput(d, { completable: true, now, zone });
	assert.equal(missing.ok, false);
	assert.deepEqual(Object.keys(missing.errors), ["when"]);
	const justNow = outcomeInput({ ...d, when: "now" }, { completable: true, now, zone });
	assert.deepEqual(justNow, {
		ok: true,
		input: { outcome: "contacted", occurredAt: now.toISOString(), channel: null, notes: null, completeTask: true },
	});
	const tried = outcomeInput(pickOutcome(emptyDraft(), "attempted_no_contact"), { completable: true, now, zone });
	assert.deepEqual(tried, {
		ok: true,
		input: { outcome: "attempted_no_contact", channel: null, notes: null, completeTask: false },
	});
});

test("AC:TARGET-MTG-022 a time in the future is refused before any request; a past time keeps its instant", () => {
	const base = { ...pickOutcome(emptyDraft(), "contacted"), when: "earlier" };
	const future = new Date(now.getTime() + 60_000);
	const local = (d) => churchMinute(d.getTime(), zone);
	const refused = outcomeInput({ ...base, at: local(future) }, { completable: true, now, zone });
	assert.equal(refused.ok, false);
	assert.deepEqual(Object.keys(refused.errors), ["at"]);
	const past = new Date("2026-09-01T23:30:00Z");
	assert.deepEqual(outcomeInput({ ...base, at: local(past) }, { completable: true, now, zone }), {
		ok: true,
		input: { outcome: "contacted", occurredAt: past.toISOString(), channel: null, notes: null, completeTask: true },
	});
});

test("AC:TARGET-TSK-004 no longer needed never completes, and a standalone contact never completes a task", () => {
	const waived = outcomeInput(
		{ ...pickOutcome(emptyDraft(), "no_longer_needed"), complete: true, channel: "phone" },
		{
			completable: true,
			now,
			zone,
		},
	);
	assert.deepEqual(waived.input, { outcome: "no_longer_needed", channel: null, notes: null, completeTask: false });
	const standalone = outcomeInput(
		{ ...pickOutcome(emptyDraft(), "administrative_completion") },
		{ completable: false, now, zone },
	);
	assert.equal(standalone.input.completeTask, false);
});

const entry = (id, occurredAt, recordedAt, state = "effective") => ({ id, occurredAt, recordedAt, state });
test("AC:TARGET-COM-011 a correction shows the new entry in its time place and keeps the replaced one", () => {
	const items = [
		entry("b", "2026-10-12T10:00:00Z", "2026-10-12T10:00:00Z"),
		entry("a", "2026-09-01T10:00:00Z", "2026-09-01T10:00:00Z"),
	];
	const record = entry("c", "2026-09-20T10:00:00Z", "2026-10-21T09:00:00Z");
	const previous = { ...items[0], state: "corrected" };
	const next = withOutcome(items, { record, previous });
	assert.deepEqual(
		next.map((i) => [i.id, i.state]),
		[
			["b", "corrected"],
			["c", "effective"],
			["a", "effective"],
		],
	);
});

test("AC:TARGET-MTG-021 the 48-hour countdown runs from the meeting start and closes at exactly 48 hours", () => {
	const origin = "2026-03-07T15:00:00.000Z";
	assert.deepEqual(windowAt(origin, Date.parse("2026-03-08T15:00:00.000Z")), { open: true, hoursLeft: 24 });
	assert.deepEqual(windowAt(origin, Date.parse("2026-03-09T15:00:00.000Z")), { open: true, hoursLeft: 0 });
	assert.deepEqual(windowAt(origin, Date.parse("2026-03-09T15:00:00.001Z")), { open: false });
});

test("AC:TARGET-TSK-013 a re-read keeps only the person's own choice", () => {
	const kept = keepSelection(new Set(["t1", "t2", "gone"]), [{ taskId: "t1" }, { taskId: "t2" }, { taskId: "new" }]);
	assert.deepEqual([...kept], ["t1", "t2"]);
});

test("AC:TARGET-TSK-012 AC:TARGET-TSK-013 owner totals follow confirmed assignments, new follow-ups and handoffs", () => {
	const ruth = { accountId: "r", displayName: "Ruth Allen" };
	const daniel = { accountId: "d", displayName: "Daniel Reyes" };
	const start = { owners: [{ ...ruth, open: 2 }], formerOwners: [], needsOwner: 1, uncovered: 5 };
	const view = (who, eligible = true, reason = null) => ({ ...who, eligible, reason });
	assert.deepEqual(totalsAfter(start, [{ before: [], after: [view(daniel)] }]), {
		owners: [
			{ ...daniel, open: 1 },
			{ ...ruth, open: 2 },
		],
		formerOwners: [],
		needsOwner: 0,
		uncovered: 5,
	});
	assert.deepEqual(totalsAfter(start, [{ before: "new", after: [], firstForContact: true }]), {
		...start,
		needsOwner: 2,
		uncovered: 4,
	});
	assert.deepEqual(
		totalsAfter(start, [
			{ before: [view(ruth)], after: [view(daniel)] },
			{ before: [view(ruth)], after: [view(daniel)] },
		]).owners,
		[{ ...daniel, open: 2 }],
	);
	assert.deepEqual(totalsAfter(start, [{ before: "new", after: [view(ruth), view(daniel)] }]).owners, [
		{ ...daniel, open: 1 },
		{ ...ruth, open: 3 },
	]);
	const mixed = totalsAfter(start, [{ before: "new", after: [view(daniel), view(ruth, false, "no_seat")] }]);
	assert.deepEqual(
		[mixed.needsOwner, mixed.formerOwners, mixed.owners.map((o) => o.open)],
		[1, [{ ...ruth, open: 1 }], [1, 2]],
	);
	const sam = { accountId: "s", displayName: "Sam Lee" };
	const left = { owners: [], formerOwners: [{ ...sam, open: 2 }], needsOwner: 2, uncovered: 0 };
	assert.deepEqual(
		totalsAfter(left, [
			{ before: [view(sam, false, "no_seat")], after: [view(daniel)] },
			{ before: [view(sam, false, "no_seat")], after: [view(daniel)] },
		]),
		{ owners: [{ ...daniel, open: 2 }], formerOwners: [], needsOwner: 0, uncovered: 0 },
	);
	assert.equal(coverageOf([]), "uncovered");
	const ready = { ...ruth, eligible: true, reason: null };
	const stuck = { ...sam, eligible: false, reason: "no_person" };
	assert.equal(coverageOf([{ owners: [ready] }, { owners: [] }]), "needs_owner");
	assert.equal(coverageOf([{ owners: [ready] }, { owners: [stuck] }]), "needs_owner");
	assert.equal(coverageOf([{ owners: [ready, stuck] }]), "owned");
	assert.equal(coverageOf([{ owners: [ready] }]), "owned");
});

test("AC:TARGET-TSK-012 AC:TARGET-MTG-022 an ineligible owner shows why, no owner reads Needs owner, and a meeting's preferred owner is its most common eligible set", () => {
	const ruth = { accountId: "r", displayName: "Ruth Allen", eligible: true, reason: null };
	const tomas = { accountId: "t", displayName: "Tomas Weaver", eligible: false, reason: "no_person" };
	assert.equal(ownerText(ruth), "Ruth Allen");
	assert.equal(ownerText(tomas), "Tomas Weaver · Can't own follow-ups: no linked Person");
	assert.equal(ownerText(null), "Needs owner");
	const open = (...owners) => ({ kind: "first_vision_follow_up", state: "open", owners });
	const dan = { accountId: "d", displayName: "Daniel Reyes", eligible: true, reason: null };
	assert.deepEqual(preferredOwners([open(ruth), open(dan), open(dan)]), ["d"]);
	assert.deepEqual(preferredOwners([open(ruth), open(dan)]), ["r"]);
	assert.deepEqual(preferredOwners([open(ruth, dan), open(ruth, dan), open(dan)]), ["d", "r"]);
	assert.deepEqual(preferredOwners([open(ruth, tomas)]), ["r"], "an ineligible co-owner is left out");
	assert.deepEqual(preferredOwners([open(tomas), open()]), []);
	assert.deepEqual(preferredOwners([]), []);
	assert.deepEqual(preferredOwners([{ ...open(ruth), state: "complete" }]), []);
	assert.deepEqual(preferredOwners([{ ...open(ruth), kind: "meeting_evaluation" }]), []);
});
