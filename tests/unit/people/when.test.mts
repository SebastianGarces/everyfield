import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { When } = await import("../../../apps/web/src/features/people/parts.tsx");
const { ChurchZoneContext } = await import("../../../apps/web/src/components/church-zone.ts");
const { ServedClockContext } = await import("../../../packages/ui/src/foundations/browser.ts");

const SIX_47_AM_CENTRAL = "2026-12-03T12:47:00.000Z";
const LATE_EVENING_CENTRAL = "2026-12-04T03:30:00.000Z";
const NOW = Date.parse("2026-12-03T18:00:00.000Z");

const shown = (at: string, withTime: boolean, churchZone: string, viewerZone: string) =>
	renderToStaticMarkup(
		createElement(
			ServedClockContext,
			{ value: { zone: viewerZone, now: NOW } },
			createElement(ChurchZoneContext, { value: churchZone }, createElement(When, { at, withTime })),
		),
	).replace(/<[^>]+>/g, "");

for (const tz of ["UTC", "Asia/Tokyo"]) {
	test(`a time reads in the church's zone with its label, whatever the viewer's or process zone (${tz})`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			for (const viewer of ["America/Los_Angeles", "America/New_York"]) {
				assert.equal(shown(SIX_47_AM_CENTRAL, true, "America/Chicago", viewer), "Thu Dec 3 · 6:47 AM CT");
				assert.equal(shown(LATE_EVENING_CENTRAL, false, "America/Chicago", viewer), "Dec 3, 2026");
			}
			assert.equal(shown("2025-06-01T15:00:00.000Z", true, "America/Chicago", "UTC"), "Sun Jun 1, 2025 · 10:00 AM CT");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
