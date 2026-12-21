import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	churchClock,
	churchDay,
	churchMinute,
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

test("a church minute is the wall date and 24-hour time of an instant in the church's zone", () => {
	assert.equal(churchMinute(NINE_THIRTY_PM_CENTRAL, CHICAGO), "2026-12-14T21:30");
	assert.equal(churchMinute(new Date(SEVEN_PM_CENTRAL), CHICAGO), "2026-12-14T19:00");
	assert.equal(churchMinute(Date.parse("2026-12-14T15:04:59.999Z"), CHICAGO), "2026-12-14T09:04");
});

test("east of UTC the church day and minute run ahead of the UTC day", () => {
	assert.equal(churchMinute("2026-12-14T16:30:00.000Z", "Asia/Tokyo"), "2026-12-15T01:30");
	assert.equal(churchDay("2026-12-14T16:30:00.000Z", "Asia/Tokyo"), "2026-12-15");
	assert.equal(churchMinute("2026-12-14T10:59:00.000Z", "Pacific/Auckland"), "2026-12-14T23:59");
	assert.equal(churchDay("2026-12-14T10:59:00.000Z", "Pacific/Auckland"), "2026-12-14");
	assert.equal(churchDay("2026-12-14T11:00:00.000Z", "Pacific/Auckland"), "2026-12-15");
});

test("midnight is 00:00 of the new day, never 24:00", () => {
	assert.equal(churchMinute("2026-12-14T06:00:00.000Z", CHICAGO), "2026-12-14T00:00");
	assert.equal(churchMinute("2026-12-14T11:00:00.000Z", "Pacific/Auckland"), "2026-12-15T00:00");
	assert.equal(churchMinute("2026-12-14T00:00:00.000Z", "UTC"), "2026-12-14T00:00");
});

test("the church minute skips the spring-forward hour and repeats the fall-back hour", () => {
	assert.equal(churchMinute("2026-03-08T07:59:00.000Z", CHICAGO), "2026-03-08T01:59");
	assert.equal(churchMinute("2026-03-08T08:00:00.000Z", CHICAGO), "2026-03-08T03:00");
	assert.equal(churchMinute("2026-11-01T06:30:00.000Z", CHICAGO), "2026-11-01T01:30");
	assert.equal(churchMinute("2026-11-01T07:30:00.000Z", CHICAGO), "2026-11-01T01:30");
	assert.equal(churchMinute("2026-04-04T13:59:00.000Z", "Pacific/Auckland"), "2026-04-05T02:59");
	assert.equal(churchMinute("2026-04-04T14:00:00.000Z", "Pacific/Auckland"), "2026-04-05T02:00");
});

test("the church day turns at local midnight on both sides of a daylight saving change", () => {
	assert.equal(churchDay("2026-03-08T05:59:00.000Z", CHICAGO), "2026-03-07");
	assert.equal(churchDay("2026-03-08T06:00:00.000Z", CHICAGO), "2026-03-08");
	assert.equal(churchDay("2026-03-09T04:59:00.000Z", CHICAGO), "2026-03-08");
	assert.equal(churchDay("2026-03-09T05:00:00.000Z", CHICAGO), "2026-03-09");
	assert.equal(churchDay("2026-11-02T05:59:00.000Z", CHICAGO), "2026-11-01");
	assert.equal(churchDay("2026-11-02T06:00:00.000Z", CHICAGO), "2026-11-02");
});
