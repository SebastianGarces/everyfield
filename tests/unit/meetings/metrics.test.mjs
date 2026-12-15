import assert from "node:assert/strict";
import { test } from "node:test";
import {
	attendanceChange,
	cadence,
	followUpRate,
	priorFollowUps,
} from "../../../apps/web/src/features/meetings/metrics.ts";

test("cadence averages all consecutive gaps independent of list order", () => {
	assert.equal(cadence(["2026-03-20", "2026-03-01", "2026-03-07", "2026-04-06"]), 12);
	assert.equal(cadence(["2026-03-01"]), null);
});
test("follow-up compares measured shares in percentage points, including zero success", () => {
	assert.deepEqual(followUpRate({ onTime: 5, measured: 7 }, 0.79), { percent: 71, change: -8 });
	assert.deepEqual(followUpRate({ onTime: 0, measured: 1 }, null), { percent: 0, change: null });
	assert.equal(followUpRate({ onTime: 0, measured: 0 }, 0.9), null);
});
test("attendance trend compares the last two finalized meetings with the preceding two", () => {
	const change = (...values) => attendanceChange(values.map((attended) => ({ attended })));
	assert.equal(change(90, 10, 20, 20, 25), 50);
	assert.equal(change(5, 6, 7), null);
	assert.equal(change(0, 0, 5, 6), null);
});
test("only the previous meeting supplies the panel denominator, open names and earliest due date", () => {
	const item = (id, date, state = "open") => ({
		meeting: { id, label: id },
		person: { label: id, id },
		origin: { at: "2026-05-" + date },
		state,
		dueDate: "2026-05-" + date,
	});
	const result = priorFollowUps(
		[
			item("future", "26"),
			item("current", "21"),
			item("previous", "19"),
			item("previous", "18"),
			item("previous", "17", "complete"),
			item("older", "11"),
		],
		"current",
		"2026-05-21",
	);
	assert.deepEqual(result, {
		prior: { id: "previous", label: "previous" },
		total: 3,
		open: 2,
		due: "2026-05-18",
		names: ["previous", "previous"],
		current: ["current"],
	});
});
