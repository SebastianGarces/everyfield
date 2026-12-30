import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { residencySharingResult } from "../../../packages/contracts/src/organizations/results.ts";

mock.module(new URL("../../../apps/web/src/features/organizations/board/actions.ts", import.meta.url).href, {
	namedExports: { runLinkInvitation: async () => assert.fail("nothing is sent") },
});
mock.module(new URL("../../../apps/web/src/features/oversight/actions.ts", import.meta.url).href, {
	namedExports: {
		ratePattern: async () => assert.fail("nothing is rated"),
		refreshIntelligence: async () => assert.fail("nothing is refreshed"),
	},
});

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { renderToStaticMarkup } = web("react-dom/server");
const { HistoryList } = await import("../../../apps/web/src/features/organizations/History.tsx");
const { ReceivedList } = await import("../../../apps/web/src/features/organizations/Received.tsx");
const { InvitationWithdrawn } = await import("../../../apps/web/src/features/organizations/InvitationResponse.tsx");
const { ResidencyLink } = await import("../../../apps/web/src/features/organizations/board/ResidencyLink.tsx");

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const plant = { kind: "plant", id: id(1) };
const church = { kind: "organization", id: id(2), organizationKind: "sending_church" };
const network = { kind: "organization", id: id(3), organizationKind: "sending_network" };
const NAMES: Record<string, string> = {
	[id(1)]: "Harvest Point",
	[id(2)]: "Hill Country Church",
	[id(3)]: "Hill Country Network",
	[id(9)]: "Daniel Reyes",
};
const nameOf = (endpoint: { kind: string; id: string }) =>
	NAMES[endpoint.id] ?? (endpoint.kind === "account" ? "another account" : "an organization");
const text = (element: unknown) =>
	(renderToStaticMarkup(element) as string)
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;|&#39;/g, "'")
		.replace(/\s+/g, " ")
		.replace(/ ([.,])/g, "$1")
		.trim();
const event = (n: number, event: "approved" | "ended", at: string, actor: string, by: "subject" | "organization") => ({
	id: id(40 + n),
	pair: { kind: "plant", subject: plant, organization: church },
	event,
	reason: { status: "available", value: null },
	occurredAt: at,
	recordedAt: at,
	actor: { kind: "account", accountId: actor },
	by,
	sourceInvitationId: null,
});

test("the church plant's history shows a withdrawn network invitation under that network, names the organization when its person is not known, and reads newest first in church time", () => {
	const first = {
		status: "available",
		scope: { plant },
		activeRelationships: [],
		items: [
			event(1, "approved", "2026-12-04T15:00:00Z", id(20), "organization"),
			event(2, "ended", "2026-12-05T02:30:00Z", id(21), "organization"),
		],
		next: null,
		completeness: "complete",
	};
	const withdrawn = [
		{
			id: id(50),
			invitationId: id(51),
			pair: { kind: "plant", subject: plant, organization: network },
			occurredAt: "2026-12-04T20:00:00Z",
			actor: { kind: "account", accountId: id(9) },
		},
	];
	const shown = text(
		createElement(HistoryList, { first, withdrawn, read: async () => first, nameOf, zone: "America/Chicago" }),
	);
	assert.equal(
		shown,
		[
			"Connection with Hill Country Church ended Dec 4, 2026 · by Hill Country Church",
			"Invitation to Hill Country Network withdrawn Dec 4, 2026 · by Daniel Reyes",
			"Connected with Hill Country Church Dec 4, 2026 · by Hill Country Church",
		].join(" "),
	);
});

test("an organization's waiting request from a Discovery account names the planter, not another account", () => {
	const request = {
		status: "pending",
		invitationId: id(60),
		pair: { kind: "discovery", accountId: id(61), organization: church },
		revision: "1",
		expiresAt: "2027-01-04T01:05:00Z",
		inviterDescription: "Jo Rivera",
		sentAt: "2026-12-05T01:05:00Z",
	};
	const shown = text(
		createElement(ReceivedList, {
			requests: [request],
			nameOf,
			zone: "America/Chicago",
			answer: async () => assert.fail("nothing is answered"),
			onAnswered: () => {},
			onStale: () => {},
			stale: false,
		}),
	);
	assert.match(shown, /Jo Rivera Exploring/);
	assert.doesNotMatch(shown, /another account/);
	assert.match(shown, /on Dec 4, 2026 Expires Jan 3, 2027/);
});

test("a withdrawn invitation's link says so and offers no sign-in to answer", () => {
	const shown = text(createElement(InvitationWithdrawn, { inviterDescription: "Harvest Point" }));
	assert.match(shown, /This request was withdrawn Harvest Point withdrew this request to connect/);
	assert.doesNotMatch(shown, /Sign in/);
});

test("a pending residency invitation on the person record says the day its link stops working", () => {
	const record = {
		audience: "administrator",
		personId: id(70),
		name: "Ana Member",
		email: "ana@example.test",
		retired: false,
		residency: {
			status: "pending",
			invitationId: id(71),
			revision: "1",
			recipientEmail: "ana@example.test",
			sentOn: "2026-12-04",
			expiresOn: "2027-01-03",
		},
		organizationRevision: "4",
	};
	const shown = text(createElement(ResidencyLink, { record, onChanged: async () => {} }));
	assert.match(shown, /Sent Dec 4, 2026 to ana@example\.test\. It works until Jan 3, 2027\./);
});

const { PlantScreen } = await import("../../../apps/web/src/features/oversight/screens.tsx");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const routed = (props: object) =>
	createElement(AppRouterContext.Provider, { value: router }, createElement(PlantScreen, props));
const withheld = { status: "withheld" };
const plantView = (region: object | null) => ({
	plant: {
		plantId: id(80),
		name: "Harvest Point",
		city: "Austin",
		stateProvince: "TX",
		country: "US",
		phase: 2,
		path: { kind: "launch_sunday", date: null },
		provenance: { kind: "direct" },
		leadPlanter: "Daniel Reyes",
		region,
		health: "limited_visibility",
	},
	timeZone: "America/Chicago",
	organizationName: "Hill Country Network",
	sections: { people: withheld, tasks: withheld, meetings: withheld, ministryTeams: withheld, wiki: withheld },
	guidedSteps: null,
	launch: withheld,
	summary: null,
	assessment: withheld,
});

test("a network's Owner or Admin sees a church plant's reporting Region and where that plant corrects it", () => {
	const settingsLink = "https://everyfield.example/settings/church";
	const set = text(
		routed({
			view: plantView({ code: "12420", title: "Austin-Round Rock-San Marcos, TX", type: "metro" }),
			settingsLink,
		}),
	);
	assert.match(
		set,
		/Reporting Region Austin-Round Rock-San Marcos, TX \(metro area\) Only Harvest Point can change it\. If it looks wrong, ask their Owner or Admin to correct it in Settings › Church › Reporting Region: https:\/\/everyfield\.example\/settings\/church/,
	);
	assert.match(text(routed({ view: plantView(null), settingsLink })), /Reporting Region No Region set/);
});

test("INV-residency: only administrators see the invite control on an unlinked record", () => {
	const show = (audience: string) =>
		text(
			createElement(ResidencyLink, {
				record: {
					audience,
					personId: id(70),
					name: "Ana Member",
					email: "ana@example.test",
					retired: false,
					residency: { status: "not_linked" },
					organizationRevision: "4",
				},
				onChanged: async () => {},
			}),
		);
	assert.match(show("administrator"), /Invite to link account/);
	assert.doesNotMatch(show("responsible"), /Invite to link account/);
});

test("INV-residency: only an active link shows saved choices and Leave residency, and departure replaces them with confirmation", async () => {
	const { ResidencySharing } = await import("../../../apps/web/src/features/organizations/Residency.tsx");
	const linkId = id(51);
	const card = (sharing: unknown) =>
		createElement(ResidencySharing, {
			linkId,
			organizationName: "Grace Austin",
			initial: { sharing: residencySharingResult.parse(sharing), linkRevision: "2" },
		});
	const active = card({
		status: "active",
		linkId,
		organization: { kind: "organization", id: id(2), organizationKind: "sending_church" },
		consentRevision: "2",
		choices: { shareFoundations: true, shareMilestones: false },
	});
	const switches = (renderToStaticMarkup(active) as string).match(/<[^>]*role="switch"[^>]*>/g);
	assert.ok(switches);
	assert.equal(switches.length, 2);
	assert.match(switches[0]!, /aria-label="Share foundation progress with Grace Austin"/);
	assert.match(switches[0]!, /aria-checked="true"/);
	assert.match(switches[1]!, /aria-label="Share milestone progress with Grace Austin"/);
	assert.match(switches[1]!, /aria-checked="false"/);
	assert.match(text(active), /Leave residency/);
	const ended = card({ status: "ended", linkId });
	assert.match(text(ended), /You left this residency\. Nothing is shared with Grace Austin\./);
	for (const inactive of [ended, card({ status: "unavailable" })]) {
		assert.doesNotMatch(renderToStaticMarkup(inactive), /role="switch"|Leave residency/);
	}
});

test("INV-privacy: staff audience appears with first and restored choices and before acceptance", async () => {
	const { FirstInvitationDisclosure, SharingDisclosure } =
		await import("../../../apps/web/src/features/organizations/Disclosure.tsx");
	const { InvitationResponse } = await import("../../../apps/web/src/features/organizations/InvitationResponse.tsx");
	for (const organization of [church, network]) {
		const organizationName = nameOf(organization);
		const audience = `All staff at ${organizationName} will see`;
		const first = text(createElement(FirstInvitationDisclosure, { organizationName }));
		assert.ok(first.includes(audience));
		assert.equal(first.match(/\bShared\b/g)?.length, 7);
		const restored = text(
			createElement(SharingDisclosure, {
				organizationName,
				disclosure: {
					kind: "existing_consent",
					choices: {
						people: true,
						meetings: false,
						tasks: true,
						ministry_teams: false,
						wiki: false,
						activity: false,
						shared_findings: false,
					},
				},
			}),
		);
		assert.ok(restored.includes(audience));
		assert.match(restored, /People Shared Meetings Not shared Tasks Shared/);
		const response = text(
			createElement(InvitationResponse, {
				invitation: {
					pair: { kind: "plant", subject: plant, organization },
					inviterDescription: "Harvest Point",
					expiresAt: "2027-01-30T00:00:00Z",
				},
				nameOf,
				zone: "UTC",
				connectionsHref: "/settings/sharing",
			}),
		);
		assert.ok(response.includes(audience) && response.indexOf(audience) < response.indexOf("Accept and connect"));
	}
});
