import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { VersionHistory } = await import("../../../apps/web/src/features/documents/church/VersionHistory.tsx");
const { ChurchZoneContext } = await import("../../../apps/web/src/components/church-zone.ts");

const revisions = [
	{ number: 2, recordedAt: "2026-12-04T21:30:00.000Z", savedBy: "Ada Brown", formats: ["pdf" as const] },
	{ number: 1, recordedAt: "2026-12-04T09:05:00.000Z", savedBy: null, formats: ["pdf" as const] },
];

const savedTimes = (churchZone: string) =>
	[
		...renderToStaticMarkup(
			createElement(
				ChurchZoneContext,
				{ value: churchZone },
				createElement(VersionHistory, {
					revisions,
					title: "Prayer Letter",
					current: "2",
					file: (format: string, revision: string) => `/file?format=${format}&revision=${revision}`,
					page: { width: 612, height: 792 },
				}),
			),
		).matchAll(/<span class="text-sm text-text-2 tabular-nums">([^<]+)<\/span>/g),
	].map((m) => m[1]);

for (const tz of ["UTC", "America/Los_Angeles"]) {
	test(`each saved revision shows its time in the church's zone, whatever the process zone (${tz})`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.deepEqual(savedTimes("Pacific/Auckland"), ["Sat Dec 5 · 10:30 AM GMT+13", "Fri Dec 4 · 10:05 PM GMT+13"]);
			assert.deepEqual(savedTimes("America/Chicago"), ["Fri Dec 4 · 3:30 PM CT", "Fri Dec 4 · 3:05 AM CT"]);
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
