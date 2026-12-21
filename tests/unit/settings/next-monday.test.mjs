import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextMonday } from "../../../apps/web/src/components/time.ts";

for (const tz of ["Asia/Tokyo", "Pacific/Auckland", "UTC", "America/Los_Angeles"]) {
	test(`the next Monday counts from the zone's own day, never today, with the process clock in ${tz}`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.equal(nextMonday("2026-11-16T03:00:00.000Z", "America/Chicago"), "2026-11-16");
			assert.equal(nextMonday("2026-11-17T02:00:00.000Z", "America/Chicago"), "2026-11-23");
			assert.equal(nextMonday("2026-11-15T12:00:00.000Z", "Pacific/Auckland"), "2026-11-23");
			assert.equal(nextMonday("2026-11-15T10:59:00.000Z", "Pacific/Auckland"), "2026-11-16");
			assert.equal(nextMonday("2026-03-08T07:30:00.000Z", "America/Chicago"), "2026-03-09");
			assert.equal(nextMonday("2026-03-10T04:30:00.000Z", "America/Chicago"), "2026-03-16");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
