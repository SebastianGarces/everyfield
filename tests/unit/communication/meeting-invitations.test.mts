import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const render = (items: unknown[]): string =>
	renderToStaticMarkup(
		createElement(AppRouterContext.Provider, { value: router }, createElement(InvitationList, { meetingId, items })),
	);
const { InvitationList } = await import("../../../apps/web/src/features/communication/MeetingInvitations.tsx");

const meetingId = "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const item = {
	id: "0b5c1e2a-1111-4a6b-8c7d-9e0f1a2b3c4d",
	subject: "Join us for vision night",
	state: "sent",
	channel: "email",
	meetingId,
	createdAt: "2026-12-01T15:00:00.000Z",
	countsAsSent: true,
	rate: null,
	reachable: 12,
	delivered: 0,
	scheduledAt: null,
	sentAt: "2026-12-01T15:05:00.000Z",
	senderName: "Pat Owner",
};
const text = (html: string) => html.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

test("BUG-20e7130: the meeting page lists an invitation sent for it with its send time and recipient count", () => {
	const html = render([item]);
	assert.match(html, new RegExp(`href="/communication\\?message=${item.id}&amp;meeting=${meetingId}"`));
	assert.equal(text(html), "|Join us for vision night|Sent Tue Dec 1 · 3:05 PM UTC · 12 recipients|");
	assert.equal(
		text(render([])),
		"|No email has been sent for this meeting yet.|",
	);
});
