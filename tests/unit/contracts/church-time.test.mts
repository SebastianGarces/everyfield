import assert from "node:assert/strict";
import { test } from "node:test";
import {
	churchClock,
	churchDay,
	churchTime,
	localChurchClock,
	localChurchTime,
	zoneAbbr,
} from "../../../packages/contracts/src/common/index.ts";

const CHICAGO = "America/Chicago";
const SEVEN_PM_CENTRAL = "2026-12-15T01:00:00.000Z";
const NINE_THIRTY_PM_CENTRAL = "2026-12-15T03:30:00.000Z";

for (const tz of ["UTC", "Asia/Tokyo", "America/Los_Angeles"]) {
	test(`a church time reads the same with the process clock in ${tz}`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.equal(churchTime(SEVEN_PM_CENTRAL, CHICAGO), "Mon Dec 14 · 7:00 PM CT");
			assert.equal(churchTime(NINE_THIRTY_PM_CENTRAL, CHICAGO), "Mon Dec 14 · 9:30 PM CT");
			assert.equal(churchDay(NINE_THIRTY_PM_CENTRAL, CHICAGO), "2026-12-14");
			assert.equal(churchClock("2026-12-02T00:04:00.000Z", CHICAGO), "6:04 PM CT");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}

test("a church time names the year only when it is not this year", () => {
	assert.equal(churchTime(SEVEN_PM_CENTRAL, CHICAGO, 2026), "Mon Dec 14 · 7:00 PM CT");
	assert.equal(churchTime(SEVEN_PM_CENTRAL, CHICAGO, 2027), "Mon Dec 14, 2026 · 7:00 PM CT");
});

test("the zone label is short, never an IANA name", () => {
	const at = new Date(SEVEN_PM_CENTRAL);
	assert.deepEqual(
		["America/Chicago", "America/New_York", "America/Denver", "America/Los_Angeles", "UTC", "Europe/Berlin"].map((z) =>
			zoneAbbr(z, at),
		),
		["CT", "ET", "MT", "PT", "UTC", "GMT+1"],
	);
});

test("midnight and noon read as 12 AM and 12 PM", () => {
	assert.equal(churchClock("2026-12-14T06:00:00.000Z", CHICAGO), "12:00 AM CT");
	assert.equal(churchClock("2026-12-14T18:00:00.000Z", CHICAGO), "12:00 PM CT");
});

test("a meeting kept as a local date and time reads the same as its instant in church time", () => {
	assert.equal(localChurchTime("2026-12-14", "19:00", CHICAGO), churchTime(SEVEN_PM_CENTRAL, CHICAGO));
	assert.equal(localChurchTime("2027-01-04", "09:30", CHICAGO, 2026), "Mon Jan 4, 2027 · 9:30 AM CT");
});

test("a meeting-local clock time carries the church's zone, standard or daylight", () => {
	assert.equal(localChurchClock("2026-12-14", "19:00", CHICAGO), "7:00 PM CT");
	assert.equal(localChurchClock("2026-07-05", "09:05", "America/New_York"), "9:05 AM ET");
	assert.equal(localChurchClock("2026-07-05", "00:30", "America/Los_Angeles"), "12:30 AM PT");
});
