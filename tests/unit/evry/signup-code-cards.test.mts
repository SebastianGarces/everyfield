import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { signupCodeSourceRow } from "../../../packages/evry/src/catalog/labels.ts";
import type { SignupCode } from "../../../packages/contracts/src/identity/index.ts";
import {
	review as reviewSchema,
	signupCodeShown,
	signupShare,
} from "../../../apps/web/src/features/evry/review/model.ts";
import { mount } from "./fake-dom.mts";

const { ResultCard } = await import("../../../apps/web/src/features/evry/conversation/ResultCard.tsx");

const OPEN = "11111111-1111-4111-8111-111111111111";
const USED = "22222222-2222-4222-8222-222222222222";
const code = (codeId: string, over: object = {}) =>
	signupShare.parse({
		codeId,
		code: codeId === OPEN ? "K7M2QX" : "P4ZR8N",
		link: `https://everyfield.test/join/${codeId === OPEN ? "K7M2QX" : "P4ZR8N"}`,
		maxUses: 25,
		used: 0,
		uses: [],
		createdAt: "2026-12-05T21:04:00Z",
		expiresAt: "2027-01-04T21:04:00Z",
		revokedAt: null,
		state: "open",
		zone: "America/Chicago",
		...over,
	});
const joined = {
	used: 2,
	maxUses: 2,
	state: "used",
	uses: [
		{ displayName: "Jo Planter", email: "jo@example.test", at: "2026-12-06T15:00:00Z" },
		{ displayName: null, email: null, at: "2026-12-07T15:00:00Z" },
	],
};
const CODES = { [OPEN]: code(OPEN), [USED]: code(USED, joined) };
const list = (rows: SignupCode[], over: object = {}) => ({
	operation: "associations.listCodes",
	result: {
		operation: "associations.listCodes",
		status: "available" as const,
		rows: rows.map(signupCodeSourceRow),
		total: rows.length,
		page: 1,
		next: null,
		completeness: "complete" as const,
		exclusions: [],
		facts: { joinedInAll: 2 },
		...over,
	},
	originalTotal: null,
	photos: {},
	shares: {},
});
const rowText = (card: Awaited<ReturnType<typeof mount>>, text: string) =>
	card.byTag("LI").find((li) => li.textContent.includes(text))?.textContent ?? "";

test("the Sign-up codes card shows each code's link, copy, uses, state, expiry with its zone and who joined", async () => {
	const card = await mount(ResultCard, { ...list([CODES[OPEN]!, CODES[USED]!]), signupCodes: CODES });
	const open = rowText(card, "K7M2QX");
	for (const text of [
		"Made Dec 5, 2026, 3:04 PM CST",
		"https://everyfield.test/join/K7M2QX",
		"Copy code",
		"Copy link",
		"Used 0 of 25",
		"expires Jan 4, 2027, 3:04 PM CST",
		"Open",
	])
		assert.ok(open.includes(text), `${text} in ${open}`);
	const used = rowText(card, "P4ZR8N");
	for (const text of [
		"Used up",
		"Used 2 of 2",
		"Jo Planter · jo@example.test · joined Dec 6, 2026, 9:00 AM CST",
		"Removed account · joined Dec 7, 2026, 9:00 AM CST",
	])
		assert.ok(used.includes(text), `${text} in ${used}`);
	await card.unmount();
});

test("a stored row takes its current state from the live read, and without one shows no code", async () => {
	const stored = list([CODES[OPEN]!]);
	const revoked = code(OPEN, { state: "revoked", revokedAt: "2026-12-08T15:00:00Z" });
	const card = await mount(ResultCard, { ...stored, signupCodes: { [OPEN]: revoked } });
	assert.ok(card.text().includes("Revoked"));
	assert.ok(card.text().includes("revoked Dec 8, 2026, 9:00 AM CST"));
	await card.unmount();
	const bare = await mount(ResultCard, { ...stored, signupCodes: {} });
	assert.ok(bare.text().includes("Made Dec 5, 2026"));
	assert.doesNotMatch(bare.text(), /K7M2QX|Copy|\/join\//);
	await bare.unmount();
});

test("a partial list gives the true totals, an empty one says none yet, and a Member's says who can see codes", async () => {
	const partial = await mount(ResultCard, {
		...list([code(OPEN, { ...joined, used: 25, maxUses: 40, state: "open" })], {
			total: 11,
			next: 2,
			completeness: "partial",
			facts: { joinedInAll: 25 },
		}),
		signupCodes: {},
	});
	assert.ok(partial.text().includes("This list is partial. In all: 11 codes and 25 people joined."), partial.text());
	assert.ok(partial.text().includes("Latest 2 of 25 people"));
	await partial.unmount();
	const empty = await mount(ResultCard, { ...list([], { facts: { joinedInAll: 0 } }), signupCodes: {} });
	assert.ok(empty.text().includes("No sign-up codes yet."), empty.text());
	await empty.unmount();
	const refused = "Only an Owner or Admin can see, create or revoke your organization's sign-up codes.";
	const member = await mount(ResultCard, {
		...list([], { status: "not_found", facts: { refused } }),
		signupCodes: {},
	});
	assert.ok(member.text().includes(refused), member.text());
	await member.unmount();
});

const proposal = (operation: string, signupCode?: object) =>
	reviewSchema.parse({
		id: "p",
		conversationId: "c",
		operation,
		revision: 1,
		digest: "d",
		expiresAt: "2026-12-05T12:15:00Z",
		approvedAt: null,
		status: "approved",
		review: { target: { kind: "organization", id: OPEN, label: "Harvest Network" }, changes: [] },
		outcome: "completed",
		executing: false,
		receipt: null,
		stale: null,
		now: "2026-12-05T12:02:00Z",
		...(signupCode && { signupCode }),
	});

test("a created card shows its open code with copy, and no code once the server sends none", () => {
	const made = signupCodeShown(proposal("associations.createCode", CODES[OPEN]), true);
	assert.equal(made?.share?.link, "https://everyfield.test/join/K7M2QX");
	assert.equal(made?.text, "Used 0 of 25 · expires Jan 4, 2027, 3:04 PM CST");
	const gone = signupCodeShown(proposal("associations.createCode"), true);
	assert.equal(gone?.share, undefined);
	assert.match(gone!.text, /Sharing and privacy lists your organization's sign-up codes\./);
	assert.equal(signupCodeShown(proposal("associations.createCode"), false), null);
});

test("a revoke card names the code itself, when it was made and its uses", () => {
	const shown = signupCodeShown(proposal("associations.revokeCode", CODES[USED]), false);
	assert.deepEqual([shown?.code, shown?.text], ["P4ZR8N", "Made Dec 5, 2026, 3:04 PM CST · Used 2 of 2"]);
});
