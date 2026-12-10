import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { successorOf } from "../../../packages/domain/src/tasks/recurrence.ts";

const undated = (zone: string, frequency: string, localTime: string | null = null) =>
	({
		id: "00000000-0000-4000-8000-000000000001",
		title: "Pray for the launch",
		category: "general",
		priority: "normal",
		assignees: [],
		checklist: [],
		parent_id: null,
		has_successor: false,
		relation_live: true,
		occurrence_key: "1",
		due_kind: "undated",
		due_date: null,
		due_time: null,
		plant_zone: zone,
		rule: { frequency, until: null, local_time: localTime, stopped: false },
	}) as never;

const nextDue = (zone: string, frequency: string, at: string, localTime: string | null = null) => {
	const [next] = successorOf(undated(zone, frequency, localTime), new Date(at)) ?? [];
	assert.ok(next);
	return [next.due_kind, next.due_date, next.due_time, next.due_at?.toISOString() ?? null];
};

for (const tz of ["Asia/Tokyo", "Pacific/Auckland", "UTC", "America/Los_Angeles"]) {
	test(`an undated repeating task's next due day counts from the church's day with the process clock in ${tz}`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.deepEqual(nextDue("America/Chicago", "daily", "2026-03-08T05:30:00.000Z"), [
				"date_only",
				"2026-03-08",
				null,
				null,
			]);
			assert.deepEqual(nextDue("America/Chicago", "weekly", "2026-03-08T06:30:00.000Z", "09:00"), [
				"timed",
				"2026-03-15",
				"09:00:00",
				"2026-03-15T14:00:00.000Z",
			]);
			assert.deepEqual(nextDue("America/Chicago", "daily", "2026-03-08T05:30:00.000Z", "09:00"), [
				"timed",
				"2026-03-08",
				"09:00:00",
				"2026-03-08T14:00:00.000Z",
			]);
			assert.deepEqual(nextDue("Pacific/Auckland", "daily", "2026-12-14T11:30:00.000Z"), [
				"date_only",
				"2026-12-16",
				null,
				null,
			]);
			assert.deepEqual(nextDue("Asia/Tokyo", "weekly", "2026-12-14T16:00:00.000Z"), [
				"date_only",
				"2026-12-22",
				null,
				null,
			]);
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
