import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { draftOf, outcomeInput, recentAfter } from "../../../apps/web/src/features/followups/model.ts";

process.env.TZ = "Asia/Kolkata";
const zone = "America/Chicago";
const now = new Date("2026-10-21T15:00:00.000Z");
const item = {
	id: "o1",
	outcome: "contacted",
	occurredAt: "2026-10-12T14:07:45.318Z",
	recordedAt: "2026-10-12T14:08:00.000Z",
	channel: "phone",
	notes: "Talked after church",
	completedTask: false,
	state: "effective",
};

test("BUG-58bc5acb8: an untouched time keeps the stored instant, seconds and all", () => {
	const draft = draftOf(item, zone);
	assert.equal(draft.at, "2026-10-12T09:07", "the field shows the church's local minute");
	const r = outcomeInput(draft, { completable: false, now, zone });
	assert.equal(r.ok, true);
	assert.equal(r.input.occurredAt, "2026-10-12T14:07:45.318Z");
});

test("a changed time is read from the field in the church's zone, not the computer's", () => {
	const r = outcomeInput({ ...draftOf(item, zone), at: "2026-10-12T09:10" }, { completable: false, now, zone });
	assert.equal(r.input.occurredAt, "2026-10-12T14:10:00.000Z");
	const back = outcomeInput({ ...draftOf(item, zone), at: "2026-10-12T09:07" }, { completable: false, now, zone });
	assert.equal(back.input.occurredAt, "2026-10-12T14:07:45.318Z");
});

test("BUG-58bc5acb8: the call screen's Recent list keeps the contact log's order for out-of-order input", () => {
	const e = (id, occurredAt, recordedAt) => ({ ...item, id, occurredAt, recordedAt });
	const shown = [
		e("old", "2026-09-01T10:00:00Z", "2026-09-01T10:00:00Z"),
		e("latest", "2026-10-15T10:00:00Z", "2026-10-15T10:00:00Z"),
	];
	const record = e("late", "2026-10-10T10:00:00Z", "2026-10-21T09:00:00Z");
	assert.deepEqual(
		recentAfter(shown, { record, previous: null }).map((x) => x.id),
		["latest", "late", "old"],
	);
	const more = [...shown, e("older", "2026-08-01T10:00:00Z", "2026-08-01T10:00:00Z")];
	assert.deepEqual(
		recentAfter(more, { record, previous: null }).map((x) => x.id),
		["latest", "late", "old"],
		"at most three, latest first",
	);
});
