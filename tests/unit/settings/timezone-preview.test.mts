import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { createFixturePort } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");

const BEFORE_CHICAGO_DST = Date.parse("2026-03-07T02:00:00.000Z");

for (const tz of ["Asia/Tokyo", "UTC", "America/Los_Angeles"]) {
	test(`a time zone preview shifts each slot by the two zones' offsets with the process clock in ${tz}`, async () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			const { port } = createFixturePort("admin", { now: () => BEFORE_CHICAGO_DST });
			const reply = await port.previewPlantTimezone({
				plant: { kind: "plant", id: "00000002-0000-4000-8000-000000000001" },
				timeZone: "Asia/Tokyo",
			});
			assert.ok(reply.status === "ok");
			assert.deepEqual(
				reply.value.reminders.map((s) => [s.before, s.after]),
				[
					["2026-03-08T02:00:00.000Z", "2026-03-07T11:00:00.000Z"],
					["2026-03-15T02:00:00.000Z", "2026-03-14T12:00:00.000Z"],
				],
			);
			assert.deepEqual(
				reply.value.digests.map((s) => [s.before, s.after]),
				[
					["2026-03-11T02:00:00.000Z", "2026-03-10T12:00:00.000Z"],
					["2026-03-18T02:00:00.000Z", "2026-03-17T12:00:00.000Z"],
				],
			);
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
