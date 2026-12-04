import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { dueText } from "../../../apps/web/src/features/tasks/model.ts";

const at = (local, zone, instant, offsetSeconds) => ({
	kind: "resolved_instant",
	local,
	zone,
	instant,
	offsetSeconds,
});

test("a due at a time names the church plant's zone, not the viewer's", () => {
	assert.equal(
		dueText(at("2026-12-09T19:00:00", "America/Chicago", "2026-12-10T01:00:00.000Z", -21_600), 2026),
		"Wed Dec 9 · 7:00 PM CT",
	);
});

test("a due in another zone gives that zone's own abbreviation", () => {
	assert.equal(
		dueText(at("2026-12-09T09:30:00", "America/Denver", "2026-12-09T16:30:00.000Z", -25_200), 2026),
		"Wed Dec 9 · 9:30 AM MT",
	);
	assert.equal(
		dueText(at("2026-07-01T08:05:00", "America/Los_Angeles", "2026-07-01T15:05:00.000Z", -25_200), 2026),
		"Wed Jul 1 · 8:05 AM PT",
	);
});

test("a due on a day shows only the date and an undated task shows nothing", () => {
	assert.equal(dueText({ kind: "local_date", date: "2026-12-09" }, 2026), "Wed Dec 9");
	assert.equal(dueText({ kind: "undated" }, 2026), null);
});
