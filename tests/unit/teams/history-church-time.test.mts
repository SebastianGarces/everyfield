import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { TrainingChanges, HistoryList } = await import("../../../apps/web/src/features/teams/History.tsx");
const { ChurchZoneContext } = await import("../../../apps/web/src/components/church-zone.ts");
const { ServedClockContext } = await import("../../../packages/ui/src/foundations/browser.ts");

const AT = "2026-12-09T12:44:00.000Z";
const NOW = Date.parse("2026-12-09T18:00:00.000Z");

const shown = (card: unknown) =>
	renderToStaticMarkup(
		createElement(
			ServedClockContext,
			{ value: { zone: "America/New_York", now: NOW } },
			createElement(ChurchZoneContext, { value: "America/Chicago" }, card),
		),
	) as string;

const change = {
	id: "00000000-0000-4000-8000-000000000001",
	kind: "program_added",
	programName: "Worship basics",
	occurredAt: AT,
	actorName: "Nate Ellis",
	reason: null,
};
const entry = {
	id: "00000000-0000-4000-8000-000000000002",
	subject: "role",
	kind: "create",
	occurredAt: AT,
	actorName: "Nate Ellis",
	before: null,
	after: null,
	about: null,
	reason: null,
};

const rowTime = (html: string) => html.match(/<time dateTime="([^"]+)"[^>]*>([^<]+)<\/time>([^<]*)/);

for (const tz of ["America/New_York", "UTC"]) {
	test(`ministry History cards show church time with its zone, not the viewer's clock (process TZ ${tz})`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			for (const card of [
				createElement(TrainingChanges, { changes: [change] }),
				createElement(HistoryList, {
					state: { status: "ok", value: { entries: [entry], assignments: [], changes: [] } },
				}),
			]) {
				const row = rowTime(shown(card));
				assert.ok(row, "the row has a <time>");
				assert.equal(row[1], AT);
				assert.equal(row[2], "Wed Dec 9 · 6:44 AM CT");
				assert.equal(row[3], " · Nate Ellis");
			}
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
