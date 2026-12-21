import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { compileContext, UNANSWERED } from "../../../packages/evry/src/context/compile.ts";
import type { ConversationEvent } from "../../../packages/evry/src/conversations/store.ts";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
const actor = { owner: { kind: "plant", id }, contextKind: "plant", role: "owner" } as unknown as EvryActor;
const COM_01 = "draft an email inviting all our prospects to vision night";
const PEOPLE = "how many people are on the launch team?";

let sequence = 0;
const asked = (text: string) =>
	({ kind: "user_message", sequence: ++sequence, body: { text } }) as unknown as ConversationEvent;
const ended = (state: string, text?: string) =>
	({
		kind: "status",
		sequence: ++sequence,
		body: { state, reason: state, ...(text === undefined ? {} : { text }) },
	}) as unknown as ConversationEvent;

const messages = (history: ConversationEvent[]) =>
	compileContext({
		actor,
		catalog: readCatalog(actor),
		history,
		text: PEOPLE,
		references: [],
		now: new Date("2026-12-03T15:00:00Z"),
		zone: "America/Chicago",
		state: null,
	}).messages.map((m) => [m.role, m.content]);

test("An answered earlier question reaches the model with its answer, then the newest question alone", () => {
	assert.deepEqual(messages([asked(COM_01), ended("completed", "Here is a draft.")]), [
		["user", COM_01],
		["assistant", "Here is a draft."],
		["user", PEOPLE],
	]);
});

test("An earlier question whose answer stopped, failed or is no longer shown is closed before the newest question", () => {
	for (const end of [ended("stopped"), ended("failed", ""), ended("completed", "")])
		assert.deepEqual(messages([asked(COM_01), end]), [
			["user", COM_01],
			["assistant", UNANSWERED],
			["user", PEOPLE],
		]);
	assert.deepEqual(messages([asked(COM_01), asked(COM_01), ended("completed", "Here is a draft.")]), [
		["user", COM_01],
		["assistant", UNANSWERED],
		["user", COM_01],
		["assistant", "Here is a draft."],
		["user", PEOPLE],
	]);
});
