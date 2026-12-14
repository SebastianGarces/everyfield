import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { instant } from "../../../packages/contracts/src/common/time.ts";
import { meetingCalendar } from "../../../apps/web/src/features/meetings/calendar.ts";

test("INV-calendar: import preserves the instant across midnight, escapes text and omits missing locations", () => {
	const meeting = {
		displayTitle: "Team, planning; Q&A\nNotes",
		startsAt: instant.parse("2026-10-12T23:30:00.000Z"),
		minutes: 90,
		venue: null,
	};
	const lines = meetingCalendar(meeting).split("\r\n");
	assert.ok(lines.includes("DTSTART:20261012T233000Z"));
	assert.ok(lines.includes("DTEND:20261013T010000Z"));
	assert.ok(lines.includes("SUMMARY:Team\\, planning\\; Q&A\\nNotes"));
	assert.ok(!lines.some((line) => line.startsWith("LOCATION:")));
	const address = "É".repeat(60) + ", Austin";
	const file = meetingCalendar({ ...meeting, venue: { name: "Hall", address } });
	assert.ok(file.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
	assert.ok(file.replaceAll("\r\n ", "").includes("LOCATION:Hall\\, " + "É".repeat(60) + "\\, Austin\r\n"));
});
