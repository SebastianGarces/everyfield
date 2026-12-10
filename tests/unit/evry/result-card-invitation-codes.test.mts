import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount } from "./fake-dom.mts";

const { ResultCard } = await import("../../../apps/web/src/features/evry/conversation/ResultCard.tsx");

const ANA = "11111111-1111-4111-8111-111111111111";
const BEN = "22222222-2222-4222-8222-222222222222";
const CAL = "33333333-3333-4333-8333-333333333333";
const SHARES = {
	[ANA]: { code: "K7M2QX", link: "https://everyfield.test/join/K7M2QX" },
	[BEN]: { code: "P4ZR8N", link: "https://everyfield.test/join/P4ZR8N" },
};
const invitations = {
	operation: "seats.listInvitations",
	status: "available",
	rows: [
		{ kind: "invitation", id: ANA, label: "ana@example.test", fields: { role: "Admin" } },
		{ kind: "invitation", id: BEN, label: "ben@example.test", fields: { role: "Member" } },
		{ kind: "invitation", id: CAL, label: "cal@example.test", fields: { role: "Member" } },
	],
	total: 3,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: [],
};
const rowText = (card: Awaited<ReturnType<typeof mount>>, email: string) =>
	card.byTag("LI").find((li) => li.textContent.includes(email))?.textContent ?? "";
function clipboard(writeText: (text: string) => Promise<void>) {
	Object.defineProperty(globalThis, "navigator", { value: { clipboard: { writeText } }, configurable: true });
}

test("the Invitations card shows each pending invitation's own code and link with copy, and a row the server gave no code shows none", async () => {
	const card = await mount(ResultCard, {
		operation: "seats.listInvitations",
		result: invitations,
		originalTotal: null,
		photos: {},
		shares: SHARES,
		signupCodes: {},
	});
	for (const [email, id] of [
		["ana@example.test", ANA],
		["ben@example.test", BEN],
	] as const) {
		const text = rowText(card, email);
		assert.ok(text.includes(SHARES[id].code), email);
		assert.ok(text.includes(SHARES[id].link), email);
		assert.ok(text.includes("Copy code") && text.includes("Copy link"), email);
	}
	assert.ok(!rowText(card, "ben@example.test").includes(SHARES[ANA].code));
	const cal = rowText(card, "cal@example.test");
	assert.ok(cal.includes("Member"));
	assert.doesNotMatch(cal, /Code|Copy|\/join\//);
	await card.unmount();
});

test("Copy code and Copy link put exactly the code and the link on the clipboard and say Copied; a failed copy says to select the text", async () => {
	const written: string[] = [];
	clipboard(async (text) => void written.push(text));
	const card = await mount(ResultCard, {
		operation: "seats.listInvitations",
		result: { ...invitations, rows: invitations.rows.slice(0, 1), total: 1 },
		originalTotal: null,
		photos: {},
		shares: SHARES,
		signupCodes: {},
	});
	await card.click("Copy code");
	assert.deepEqual(written, ["K7M2QX"]);
	assert.ok(card.lines().includes("Copied."));
	await card.click("Copy link");
	assert.deepEqual(written, ["K7M2QX", "https://everyfield.test/join/K7M2QX"]);
	assert.equal(card.byTag("BUTTON").filter((b) => b.textContent.trim() === "Copied").length, 2);
	await card.unmount();

	clipboard(async () => {
		throw new Error("NotAllowedError");
	});
	const failing = await mount(ResultCard, {
		operation: "seats.listInvitations",
		result: { ...invitations, rows: invitations.rows.slice(0, 1), total: 1 },
		originalTotal: null,
		photos: {},
		shares: SHARES,
		signupCodes: {},
	});
	await failing.click("Copy code");
	assert.ok(failing.lines().includes("Couldn't copy. Select the text to copy it."));
	await failing.unmount();
});

test("a sharing-invitation card with the same row id never shows a seat code", async () => {
	const card = await mount(ResultCard, {
		operation: "associations.listInvitations",
		result: {
			...invitations,
			operation: "associations.listInvitations",
			rows: [{ kind: "invitation", id: ANA, label: "Grace Network", fields: { direction: "sent" } }],
			total: 1,
		},
		originalTotal: null,
		photos: {},
		shares: SHARES,
		signupCodes: {},
	});
	assert.doesNotMatch(card.text(), /K7M2QX|Copy/);
	await card.unmount();
});
