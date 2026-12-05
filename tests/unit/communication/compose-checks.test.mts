import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { blankForm, chipLabel, writeReason } from "../../../apps/web/src/features/communication/composeModel.ts";

const form = (subject: string, text: string) => ({ ...blankForm(), subject, text });

test("BUG-20e7130: a blank or spaces-only subject or message is marked at its own field and blocks the save", () => {
	assert.deepEqual(writeReason(form("   ", "Hello there"), false), {
		reason: "Enter a subject.",
		subject: "Enter a subject.",
		body: null,
	});
	assert.deepEqual(writeReason(form("Sunday", "  \n  "), false), {
		reason: "Write the message.",
		subject: null,
		body: "Write the message.",
	});
	assert.deepEqual(writeReason(form("", ""), false), {
		reason: "Enter a subject.",
		subject: "Enter a subject.",
		body: "Write the message.",
	});
	assert.equal(writeReason(form("Sunday", "Hello there"), false), null);
});

test("BUG-20e7130: an over-limit subject or message names its limit at that field", () => {
	const long = writeReason(form("a".repeat(501), "Hello"), false);
	assert.deepEqual(long, {
		reason: "The subject can be up to 500 characters. It has 501.",
		subject: "The subject can be up to 500 characters. It has 501.",
		body: null,
	});
	assert.equal(writeReason(form("a".repeat(500), "Hello"), false), null);
	const body = writeReason(form("Sunday", "b".repeat(100_001)), false);
	assert.equal(body?.subject, null);
	assert.match(
		body?.body ?? "",
		/^The message, with its formatting, can be up to 100,000 characters\. It has 100,0\d\d\.$/,
	);
});

test("BUG-20e7130: a group chip shows the group's size and how many can get email as two labeled numbers", () => {
	assert.equal(
		chipLabel("Prospects", { resolvedDistinctPeople: 78, eligibleRecipients: 40 }),
		"Prospects · 78 people · 40 can get email",
	);
	assert.equal(
		chipLabel("Leaders", { resolvedDistinctPeople: 1, eligibleRecipients: 1 }),
		"Leaders · 1 person · 1 can get email",
	);
});
