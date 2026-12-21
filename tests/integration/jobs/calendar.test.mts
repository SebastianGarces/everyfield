import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { timeZone } from "../../../packages/contracts/src/common/index.ts";
import { taskReminderTimes } from "../../../packages/domain/src/jobs/calendar.ts";
import { nextDigestInstant, owedPeriod } from "../../../packages/domain/src/notifications/digest.ts";
test("INV-calendar: reminders use civil offsets and timed overdue uses elapsed hours", () => {
	assert.deepEqual(taskReminderTimes({ kind: "date_only", date: "2026-03-08", zone: "America/Chicago" }), [
		{ slot: "due", at: "2026-03-08T14:00:00.000Z" },
		{ slot: "overdue", at: "2026-03-09T14:00:00.000Z" },
	]);
	assert.deepEqual(taskReminderTimes({ kind: "date_only", date: "2026-11-01", zone: "America/Chicago" }), [
		{ slot: "due", at: "2026-11-01T15:00:00.000Z" },
		{ slot: "overdue", at: "2026-11-02T15:00:00.000Z" },
	]);
	assert.deepEqual(taskReminderTimes({ kind: "timed", at: "2026-03-08T07:30:00Z" }), [
		{ slot: "due", at: "2026-03-08T07:30:00.000Z" },
		{ slot: "overdue", at: "2026-03-09T07:30:00.000Z" },
	]);
	assert.deepEqual(taskReminderTimes({ kind: "undated" }), []);
});
test("INV-digest: missed dates form one owed interval under the confirmed zone and default Sunday schedule", () => {
	assert.deepEqual(
		owedPeriod(
			{ zone: "America/Chicago", cadence: "weekly", weekday: 0, hour: 16 },
			"2026-10-18T22:00:00Z",
			"2026-09-27",
		),
		{
			start: "2026-09-28",
			end: "2026-10-18",
			next: "2026-10-25",
			zone: "America/Chicago",
			today: "2026-10-18",
			released: { after: "2026-09-27T21:00:00.000Z", through: "2026-10-18T21:00:00.000Z" },
		},
	);
	assert.equal(
		owedPeriod(
			{ zone: "America/Chicago", cadence: "weekly", weekday: 0, hour: 16 },
			"2026-10-18T20:00:00Z",
			"2026-10-11",
		),
		null,
	);
});

const HOUR = 3_600_000;
const CHICAGO = timeZone.parse("America/Chicago");
for (const cadence of ["weekly", "daily"] as const)
	test(`INV-digest: every Up next release lands in exactly one ${cadence} planter digest, at any hour of any day`, () => {
		const config = { zone: CHICAGO, cadence, weekday: 1, hour: 8 };
		const from = Date.parse("2026-12-06T06:01:00Z");
		for (let at = from; at < from + 14 * 24 * HOUR; at += HOUR) {
			const now = new Date(at).toISOString();
			const sendAt = nextDigestInstant(CHICAGO, cadence, new Date(at), config);
			const { released } = owedPeriod(config, sendAt, null)!;
			assert.ok(released.after < now && now <= released.through, `preview at ${now} counts a step released then`);
		}
		let covered: string | null = null;
		let last: string | null = null;
		for (let at = from; at < from + 21 * 24 * HOUR; at += HOUR) {
			const tick = new Date(at + 10 * 60_000).toISOString();
			const period = owedPeriod(config, tick, covered);
			if (!period) continue;
			if (last) assert.equal(period.released.after, last, `digest sent ${tick} starts where the last one stopped`);
			assert.ok(period.released.through <= tick, `digest sent ${tick} counts nothing after its slot`);
			last = period.released.through;
			covered = period.end;
		}
		assert.ok(last, "the sweep sent digests");
	});
