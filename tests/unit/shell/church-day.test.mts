import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";

const meetings = (file: string) => new URL(`../../../apps/web/src/features/meetings/${file}`, import.meta.url).href;
mock.module(meetings("actions.ts"), { namedExports: { changeVenue: async () => {}, createVenue: async () => {} } });
mock.module(meetings("fetch.ts"), { namedExports: { getVenue: async () => {}, listVenues: async () => {} } });

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { ChurchZoneContext, frameZone } = await import("../../../apps/web/src/components/church-zone.ts");
const { refusalMessage } = await import("../../../apps/web/src/features/identity/messages.ts");
const { archivedText, updatedText } = await import("../../../apps/web/src/features/documents/church/labels.ts");
const { savedAt } = await import("../../../apps/web/src/features/intelligence/model.ts");
const { dateLabel } = await import("../../../apps/web/src/features/feedback/model.ts");
const { ChurchRevisions } = await import("../../../apps/web/src/features/documents/church/ChurchRevisions.tsx");
const { VersionHistory } = await import("../../../apps/web/src/features/documents/church/VersionHistory.tsx");
const { PlaceHistory } = await import("../../../apps/web/src/features/meetings/VenuesSheet.tsx");

const CHICAGO = "America/Chicago";
const NEW_YORK = "America/New_York";
const DEC_4_5_38_PM_CT = "2026-12-04T23:38:00.000Z";
const DEC_4_6_50_PM_CT = "2026-12-05T00:50:00.000Z";
const DEC_4_7_10_PM_ET = "2026-12-05T00:10:00.000Z";

const text = (html: string) => html.replace(/<[^>]+>/g, "");
const inChurch = (zone: string, node: unknown) =>
	text(renderToStaticMarkup(createElement(ChurchZoneContext, { value: zone }, node)));

const withTz = (tz: string, run: () => void) => {
	const before = process.env.TZ;
	process.env.TZ = tz;
	try {
		run();
	} finally {
		if (before === undefined) delete process.env.TZ;
		else process.env.TZ = before;
	}
};

test("INV-church-day: a rate-limit refusal names the retry time with the viewer's zone", () => {
	const limited = { status: "refused" as const, code: "rate_limited" as const, retryAt: "2026-12-05T03:32:00.000Z" };
	assert.equal(
		refusalMessage("register", limited, { zone: NEW_YORK, now: new Date("2026-12-05T02:40:00.000Z") }),
		"Too many sign-up attempts from this network. Try again after 10:32 PM ET.",
	);
	assert.equal(
		refusalMessage(
			"confirm",
			{ ...limited, retryAt: "2026-12-05T05:24:00.000Z" },
			{ zone: NEW_YORK, now: new Date("2026-12-05T04:30:00.000Z") },
		),
		"Too many confirmation emails for this address. Try again after Dec 5, 12:24 AM ET.",
	);
});

test("INV-church-day: document, check-in and feedback dates fall on the church's day, not the UTC day", () => {
	withTz("UTC", () => {
		assert.equal(updatedText(DEC_4_6_50_PM_CT, CHICAGO), "Updated Dec 4, 2026");
		assert.equal(archivedText(DEC_4_6_50_PM_CT, "Alex Rivera", CHICAGO), "Archived Dec 4, 2026 by Alex Rivera");
		assert.equal(savedAt(DEC_4_6_50_PM_CT, CHICAGO), "Dec 4, 6:50 PM CT");
		assert.equal(dateLabel(DEC_4_6_50_PM_CT, frameZone(true, CHICAGO, NEW_YORK)), "Dec 4, 2026");
	});
});

test("INV-church-day: an account with no church plant reads dates in its own zone, not UTC", () => {
	assert.equal(frameZone(false, "UTC", NEW_YORK), NEW_YORK);
	assert.equal(dateLabel(DEC_4_7_10_PM_ET, frameZone(false, "UTC", NEW_YORK)), "Dec 4, 2026");
	assert.equal(frameZone(false, "UTC", null), "UTC");
});

test("INV-church-day: version history and place history show church time from a computer in another zone", () => {
	withTz(NEW_YORK, () => {
		const revisions = inChurch(
			CHICAGO,
			createElement(ChurchRevisions, {
				revisions: [{ number: 2, recordedAt: DEC_4_5_38_PM_CT, savedBy: "Alex Rivera", formats: ["pdf"] }],
				truncated: false,
				current: 2,
				exporting: null,
				error: null,
				onDownload: () => {},
			}),
		);
		assert.match(revisions, /Saved Fri Dec 4 · 5:38 PM CT by Alex Rivera/);
		const panel = inChurch(
			CHICAGO,
			createElement(VersionHistory, {
				revisions: [{ number: 2, recordedAt: DEC_4_5_38_PM_CT, savedBy: "Alex Rivera", formats: ["pdf"] }],
				title: "Bylaws",
				current: "2",
				file: () => "/file.pdf",
				page: { width: 612, height: 792 },
			}),
		);
		assert.match(panel, /Fri Dec 4 · 5:38 PM CT/);
		const history = inChurch(
			CHICAGO,
			createElement(PlaceHistory, {
				history: [
					{ id: "a", kind: "archive", occurredAt: DEC_4_6_50_PM_CT, after: null, reason: null },
					{ id: "b", kind: "restore", occurredAt: DEC_4_6_50_PM_CT, after: null, reason: null },
				],
			}),
		);
		assert.equal(history, "Archived · Dec 4, 2026Restored · Dec 4, 2026");
	});
});
