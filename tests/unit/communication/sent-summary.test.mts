import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
import type { DeliveryTotals } from "../../../apps/web/src/features/communication/model.ts";
const { deliveryName, Totals } = await import("../../../apps/web/src/features/communication/SentTotals.tsx");
const { noRecipientReason, refusedAllText, scheduleText } =
	await import("../../../apps/web/src/features/communication/model.ts");

const zero: DeliveryTotals = {
	communicationId: "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
	state: "sending",
	selected: 0,
	reachable: 0,
	attempted: 0,
	accepted: 0,
	sent: 0,
	delivered: 0,
	opened: 0,
	clicked: 0,
	bounced: 0,
	failed: 0,
	suppressed: 0,
	unsubscribed: 0,
	child: 0,
	guardian: 0,
	unknown: 0,
	cancelled: 0,
	cancelOpen: 0,
	asOf: "2026-11-12T10:00:00.000Z",
	rate: null,
	outcomes: [],
	sentForAll: false,
};
const anaSkipped: DeliveryTotals = {
	...zero,
	selected: 3,
	reachable: 2,
	attempted: 2,
	accepted: 2,
	unsubscribed: 1,
	rate: 0,
	outcomes: ["accepted"],
};

const text = (html: string) =>
	html
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();

function summary(totals: DeliveryTotals) {
	const html = renderToStaticMarkup(createElement(Totals, { totals }));
	const tiles: Record<string, number> = {};
	for (const [, value, label] of html.matchAll(/<span[^>]*>(\d+)<\/span><span[^>]*>([^<]+)<\/span>/g))
		tiles[label] = Number(value);
	const groups: Record<string, Record<string, number>> = {};
	for (const [, title, body] of html.matchAll(/<h3[^>]*>([^<]+)<\/h3><dl[^>]*>(.*?)<\/dl>/g)) {
		groups[title] = {};
		for (const [, label, value] of body.matchAll(/<dt[^>]*>([^<]+)<\/dt><dd[^>]*>(\d+)<\/dd>/g))
			groups[title][label] = Number(value);
	}
	const words = /Provider words: ([^.]*)\./.exec(text(html))?.[1] ?? null;
	return { tiles, groups, words };
}

test("AC:CASE-NTF-016: after the send, Not delivered leaves Ana out and a Skipped count of her own reads 1", () => {
	const { tiles, groups, words } = summary(anaSkipped);
	assert.deepEqual(tiles, { Reachable: 2, Delivered: 0, Opened: 0, "Not delivered": 0 });
	assert.deepEqual(groups["Not delivered"], { Bounced: 0, Failed: 0, Suppressed: 0, Unknown: 0 });
	assert.deepEqual(groups.Skipped, { Unsubscribed: 1, "Marked as a child": 0 });
	assert.deepEqual(Object.keys(groups), [
		"Delivery",
		"Engagement",
		"Not delivered",
		"Skipped",
		"Sent to a parent or guardian instead",
	]);
	assert.equal(deliveryName("unsubscribed"), "Skipped: unsubscribed");
	assert.equal(words, "Accepted");
});

test("AC:CASE-NTF-016: a send with a bounce and a failure and no unsubscribes counts both as Not delivered and shows Skipped 0", () => {
	const { tiles, groups } = summary({
		...anaSkipped,
		selected: 4,
		reachable: 4,
		attempted: 4,
		accepted: 3,
		delivered: 2,
		bounced: 1,
		failed: 1,
		suppressed: 1,
		unknown: 1,
		unsubscribed: 0,
		outcomes: ["accepted", "rejected"],
	});
	assert.equal(tiles["Not delivered"], 4);
	assert.deepEqual(groups["Not delivered"], { Bounced: 1, Failed: 1, Suppressed: 1, Unknown: 1 });
	assert.deepEqual(groups.Skipped, { Unsubscribed: 0, "Marked as a child": 0 });
});

test("AC:CASE-NTF-016-CHILD: a person left out as a child is counted under Skipped apart from Unsubscribed, refused and blocked", () => {
	const { tiles, groups } = summary({ ...anaSkipped, selected: 4, unsubscribed: 1, child: 1 });
	assert.deepEqual(groups.Skipped, { Unsubscribed: 1, "Marked as a child": 1 });
	assert.deepEqual(groups["Not delivered"], { Bounced: 0, Failed: 0, Suppressed: 0, Unknown: 0 });
	assert.equal(tiles["Not delivered"], 0);
	assert.equal(deliveryName("child"), "Skipped: marked as a child");
	assert.equal(deliveryName("child", false), "Marked as a child, won't receive this");
});

test("AC:CASE-NTF-016-CHILD: the send texts name the child marking, and an audience of only children says why nothing can go", () => {
	const report = {
		status: "accepted" as const,
		acceptedCount: 2,
		rejectedCount: 0,
		unknownCount: 0,
		unsubscribedCount: 0,
	};
	assert.equal(
		scheduleText({ ...report, childCount: 1, guardianCount: 0 }, "Sunday"),
		"Scheduled for Sunday. It goes to 2 people then. Marked as a child 1.",
	);
	assert.equal(
		refusedAllText(0, 0, 2),
		"Every recipient is marked as a child. Messages are not sent to people marked as a child.",
	);
	const kid = { id: "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", displayName: "Kid" };
	const only = {
		resolvedDistinctPeople: 1,
		eligibleRecipients: 0,
		missingEmailExclusions: [],
		duplicateAddressesRemoved: 0,
		recipients: [],
		complete: true,
		unsubscribedExclusions: [],
		childExclusions: [kid],
		blockedExclusions: [],
		guardianRoutes: [],
	};
	assert.equal(
		noRecipientReason(only, "fallback"),
		"Kid is marked as a child. Messages are not sent to people marked as a child.",
	);
	assert.equal(
		noRecipientReason(
			{ ...only, resolvedDistinctPeople: 2, childExclusions: [kid, { ...kid, displayName: "Tia" }] },
			"fallback",
		),
		"No one here can get this email. Messages are not sent to people marked as a child.",
	);
	assert.equal(noRecipientReason({ ...only, childExclusions: [] }, "fallback"), "fallback");
});

test("AC:CASE-NTF-016-GUARDIAN: a child's email sent to a parent or guardian is counted apart from the left-out counts", () => {
	const { tiles, groups } = summary({ ...anaSkipped, selected: 5, reachable: 3, child: 1, guardian: 2 });
	assert.deepEqual(groups["Sent to a parent or guardian instead"], { Children: 2 });
	assert.deepEqual(groups.Skipped, { Unsubscribed: 1, "Marked as a child": 1 });
	assert.equal(tiles["Not delivered"], 0);
	assert.equal(deliveryName("guardian"), "Sent to a parent or guardian instead");
	assert.equal(deliveryName("guardian", false), "Goes to a parent or guardian instead");
	const report = {
		status: "accepted" as const,
		acceptedCount: 3,
		rejectedCount: 0,
		unknownCount: 0,
		unsubscribedCount: 0,
		childCount: 1,
		guardianCount: 2,
	};
	assert.equal(
		scheduleText(report, "Sunday"),
		"Scheduled for Sunday. It goes to 3 people then. Marked as a child 1. Sent to a parent or guardian instead 2.",
	);
});

test("the review preview of a copy sent only as a parent or guardian names the child and has no RSVP link", async () => {
	const { renderPreview } = await import("../../../apps/web/src/features/communication/preview.ts");
	const input = {
		bodyHtml: "<p>Hi {{name}},</p><p>{{rsvp_link}}</p>",
		name: "Joao Santos",
		hasMeeting: true,
		origin: "https://app.example.test",
		churchName: "Grace",
		mailingAddress: "1 Main St, Austin, United States",
	};
	const html = (extra: { guardianOf?: string[] }) => {
		const result = renderPreview({ ...input, ...extra });
		assert.ok("html" in result);
		return result.html;
	};
	const guardian = html({ guardianOf: ["Lucia Santos"] });
	assert.ok(guardian.includes("We are sending you this email as the parent or guardian of Lucia Santos."));
	assert.ok(guardian.includes("Hi Joao Santos,"));
	assert.equal(guardian.includes("/rsvp/preview"), false);
	const own = html({ guardianOf: [] });
	assert.equal(own.includes("parent or guardian"), false);
	assert.ok(own.includes("/rsvp/preview"));
});
