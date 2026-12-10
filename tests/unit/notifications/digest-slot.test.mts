import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { timeZone } from "../../../packages/contracts/src/common/index.ts";
import { nextDigestInstant, OVERSIGHT_SLOT } from "../../../packages/domain/src/notifications/digest.ts";

const CHICAGO = timeZone.parse("America/Chicago");
const AUCKLAND = timeZone.parse("Pacific/Auckland");
const next = (
	zone: typeof CHICAGO,
	cadence: "daily" | "weekly",
	now: string,
	slot?: { weekday: number; hour: number },
) => nextDigestInstant(zone, cadence, new Date(now), slot);

for (const tz of ["Asia/Tokyo", "Pacific/Auckland", "UTC", "America/Los_Angeles"]) {
	test(`the next digest slot is the church's local hour with the process clock in ${tz}`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.equal(next(CHICAGO, "weekly", "2026-03-07T23:00:00.000Z"), "2026-03-08T21:00:00.000Z");
			assert.equal(next(CHICAGO, "weekly", "2026-03-07T12:00:00.000Z", OVERSIGHT_SLOT), "2026-03-09T12:00:00.000Z");
			assert.equal(next(CHICAGO, "weekly", "2026-03-02T12:30:00.000Z", OVERSIGHT_SLOT), "2026-03-02T13:00:00.000Z");
			assert.equal(next(CHICAGO, "weekly", "2026-03-02T13:30:00.000Z", OVERSIGHT_SLOT), "2026-03-09T12:00:00.000Z");
			assert.equal(
				next(CHICAGO, "daily", "2026-03-08T04:00:00.000Z", { weekday: 0, hour: 1 }),
				"2026-03-08T07:00:00.000Z",
			);
			assert.equal(
				next(CHICAGO, "daily", "2026-10-31T23:00:00.000Z", { weekday: 0, hour: 7 }),
				"2026-11-01T13:00:00.000Z",
			);
			assert.equal(next(AUCKLAND, "daily", "2026-12-15T10:00:00.000Z"), "2026-12-16T03:00:00.000Z");
			assert.equal(next(AUCKLAND, "weekly", "2026-12-15T10:00:00.000Z", OVERSIGHT_SLOT), "2026-12-20T18:00:00.000Z");
			assert.equal(next(AUCKLAND, "weekly", "2026-12-13T17:00:00.000Z", OVERSIGHT_SLOT), "2026-12-13T18:00:00.000Z");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
