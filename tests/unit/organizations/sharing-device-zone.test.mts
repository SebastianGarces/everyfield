import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

process.env.TZ = "America/New_York";

const { mount } = await import("../evry/fake-dom.mts");
const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { renderToStaticMarkup } = web("react-dom/server");
const { Connections } = await import("../../../apps/web/src/features/organizations/Connections.tsx");
const { ServedClockContext } = await import("../../../packages/ui/src/foundations/browser.ts");

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const church = { kind: "organization", id: id(2), organizationKind: "sending_church" };
const pair = { kind: "discovery", accountId: id(1), organization: church };
const NAMES: Record<string, string> = { [id(1)]: "Jo Rivera", [id(2)]: "Grace Church (QA)" };
const nameOf = (endpoint: { kind: string; id: string }) =>
	NAMES[endpoint.id] ?? (endpoint.kind === "account" ? "another account" : "an organization");
const LATE_EVENING_EASTERN = "2026-12-08T04:16:00Z";
const data = {
	history: {
		status: "available",
		scope: { account: { kind: "account", accountId: id(1) } },
		activeRelationships: [{ id: id(10), pair, revision: "1", acceptedAt: LATE_EVENING_EASTERN, endedAt: null }],
		items: [
			{
				id: id(11),
				pair,
				event: "approved",
				reason: { status: "available", value: null },
				occurredAt: LATE_EVENING_EASTERN,
				recordedAt: LATE_EVENING_EASTERN,
				actor: { kind: "account", accountId: id(30) },
				by: "organization",
				sourceInvitationId: null,
			},
		],
		next: null,
		completeness: "complete",
	},
	pending: [
		{
			status: "pending",
			invitationId: id(20),
			pair: { kind: "discovery", accountId: id(1), organization: { ...church, id: id(3) } },
			revision: "1",
			expiresAt: "2027-01-07T04:30:00Z",
			inviterDescription: "Jo Rivera",
		},
	],
	received: [],
	sharing: {},
	discovery: {},
	foundations: {},
	withdrawn: [],
};
const props = (zone: string | null) => ({
	side: "subject",
	load: async () => data,
	initial: data,
	readMore: async () => assert.fail("no more history"),
	canManage: true,
	nameOf,
	zone,
	run: async () => assert.fail("nothing runs"),
	send: async () => assert.fail("nothing is sent"),
	end: async () => null,
	invite: { targets: [], readDisclosure: async () => null, expectedRevision: "1" },
});
const served = (cookieZone: string | null, zone: string | null) =>
	(
		renderToStaticMarkup(
			createElement(
				ServedClockContext,
				{ value: { zone: cookieZone, now: null } },
				createElement(Connections, props(zone)),
			),
		) as string
	)
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ");

test("a Discovery viewer with no saved zone and no zone cookie never gets the UTC day in the first server-rendered page", () => {
	const html = served(null, null);
	assert.doesNotMatch(html, /Dec 8|Jan 7/);
	assert.doesNotMatch(html, /Dec 7|Jan 6/, "no day shows until the device zone is known");
	assert.doesNotMatch(html, /Connected with/);
});

test("once the browser is running, a Discovery viewer with no saved zone reads a late-evening connection on their own day", async () => {
	const page = await mount(Connections, props(null));
	const shown = page.text();
	assert.match(shown, /Sending church · connected Dec 7, 2026/);
	assert.match(shown, /Connected with Grace Church \(QA\)Dec 7, 2026 · by Grace Church \(QA\)/);
	assert.match(shown, /Pending, expires Jan 6, 2027/);
	assert.doesNotMatch(shown, /Dec 8|Jan 7/);
	await page.unmount();
});

test("after a reload with the zone cookie, the server-rendered page shows the same device day", () => {
	const html = served("America/New_York", null);
	assert.match(html, /connected Dec 7, 2026/);
	assert.doesNotMatch(html, /Dec 8/);
});

test("a saved zone wins over the browser's zone on first load and after a reload", async () => {
	assert.match(served(null, "UTC"), /connected Dec 8, 2026/);
	const page = await mount(Connections, props("UTC"));
	assert.match(page.text(), /Sending church · connected Dec 8, 2026/);
	assert.doesNotMatch(page.text(), /Dec 7/);
	await page.unmount();
});
