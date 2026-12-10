import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	INVITATION_CODE_ALPHABET,
	invitationCode,
	joinLink,
	joinPath,
} from "../../../packages/contracts/src/identity/index.ts";
import { mintInvitationCode } from "../../../packages/domain/src/identity/codes.ts";

test("the code alphabet is capital letters and digits with no look-alikes", () => {
	assert.equal(INVITATION_CODE_ALPHABET.length, 31);
	assert.match(INVITATION_CODE_ALPHABET, /^[A-Z2-9]+$/);
	for (const lookAlike of ["O", "0", "I", "1", "L"])
		assert.equal(INVITATION_CODE_ALPHABET.includes(lookAlike), false, lookAlike);
	assert.equal(new Set(INVITATION_CODE_ALPHABET).size, INVITATION_CODE_ALPHABET.length);
});

test("minted codes are six characters from the alphabet and parse unchanged", () => {
	const seen = new Set<string>();
	for (let n = 0; n < 2000; n++) {
		const code = mintInvitationCode();
		assert.match(code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
		assert.equal(invitationCode.parse(code), code);
		for (const c of code) seen.add(c);
	}
	assert.equal(seen.size, INVITATION_CODE_ALPHABET.length);
});

test("a typed code works in any case and with spaces or dashes", () => {
	for (const typed of ["K7M2QX", "k7m2qx", "k7m 2qx", " K7M-2QX ", "k 7 m 2 q x", "K7m\t2Qx"])
		assert.equal(invitationCode.parse(typed), "K7M2QX", typed);
});

test("anything else is not a code", () => {
	for (const typed of [
		"",
		"K7M2Q",
		"K7M2QXA",
		"K7M2QO",
		"K7M2Q0",
		"K7M2QI",
		"K7M2Q1",
		"K7M2QL",
		"K7M2Q!",
		"K7M2QX".repeat(20),
	])
		assert.equal(invitationCode.safeParse(typed).success, false, typed);
});

test("the join link carries the code in its path", () => {
	const code = invitationCode.parse("k7m 2qx");
	assert.equal(joinPath(code), "/join/K7M2QX");
	assert.equal(joinLink("https://everyfield.app", code), "https://everyfield.app/join/K7M2QX");
});
