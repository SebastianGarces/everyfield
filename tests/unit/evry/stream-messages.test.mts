import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	createEvryPanelStore,
	type EvryPort,
} from "../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts";
import { EvryRefusal, projectError } from "../../../packages/evry/src/context/errors.ts";
import { conversation, CONVERSATION_ID, TURN_ID, wire } from "./replies-fixture.mts";

const settled = () => new Promise((resolve) => setImmediate(resolve));

class FakeSource extends EventTarget {
	static made: FakeSource[] = [];
	static CLOSED = 2;
	readyState = 1;
	closed = false;
	onopen: (() => void) | null = null;
	readonly url: string;
	constructor(url: string) {
		super();
		this.url = url;
		FakeSource.made.push(this);
	}
	close() {
		this.closed = true;
		this.readyState = FakeSource.CLOSED;
	}
	send(kind: string, data: string) {
		this.dispatchEvent(new MessageEvent(kind, { data }));
	}
}
Object.assign(globalThis, { EventSource: FakeSource });

const asked = {
	sequence: 1,
	turnId: TURN_ID,
	kind: "user_message",
	body: { text: "Who is new?", references: [], attachments: [] },
	createdAt: "2026-11-30T15:00:00.000Z",
};
const running = wire({
	conversation: { ...conversation, activeTurnId: TURN_ID },
	run: { turnId: TURN_ID, state: "running" },
	events: [asked],
	reviews: {},
	more: false,
});
const answered = {
	sequence: 2,
	turnId: TURN_ID,
	kind: "assistant_text",
	body: { text: "Two people are new." },
	createdAt: "2026-11-30T15:00:01.000Z",
};
const finished = {
	sequence: 3,
	turnId: TURN_ID,
	kind: "status",
	body: { state: "completed", reason: "completed", text: "Two people are new.", usage: { toolCalls: 0 } },
	createdAt: "2026-11-30T15:00:02.000Z",
};

async function following() {
	const reads: number[] = [];
	const frames: (() => void)[] = [];
	const port = {
		scheduleLive: (publish: () => void) => frames.push(publish),
		openLatest: async () => ({ status: "ok", value: { ...(running as object), pipeline: false, churchName: null } }),
		readConversation: async (_id: string, after = 0) => (
			reads.push(after),
			{
				status: "ok",
				value: { ...(running as object), conversation, run: null, events: [answered, finished], more: false },
			}
		),
		streamUrl: (id: string, after: number) => `/stream/${id}?after=${after}`,
		heldDraft: () => null,
		holdDraft: () => {},
		reloadPage: () => {},
	} as unknown as EvryPort;
	const store = createEvryPanelStore({ context: "plant:p", port });
	store.getState().actions.show(true);
	await settled();
	const off = store.getState().actions.followStream(() => {});
	await settled();
	const source = FakeSource.made.at(-1)!;
	assert.equal(source.url, `/stream/${CONVERSATION_ID}?after=1`);
	assert.equal(store.getState().chat.activeTurnId, TURN_ID);
	return { store, source, reads, off, paint: () => frames.splice(0).forEach((publish) => publish()) };
}

test("a valid streamed event and live text merge into the turn", async () => {
	const { store, source, off } = await following();
	source.send("live", JSON.stringify({ turnId: TURN_ID, offset: 0, text: "Two people" }));
	assert.deepEqual(store.getState().chat.live, { [TURN_ID]: "Two people" });
	source.send("assistant_text", JSON.stringify(answered));
	source.send("status", JSON.stringify(finished));
	const chat = store.getState().chat;
	assert.deepEqual(
		chat.events.map((e) => e.sequence),
		[1, 2, 3],
	);
	assert.deepEqual(chat.events[1], answered);
	off();
});

test("BUG-0cd82f695: live words appear immediately, then in ordered batches that cannot overwrite the saved answer", async () => {
	const { store, source, paint, off } = await following();
	const send = (offset: number, text: string) => source.send("live", JSON.stringify({ turnId: TURN_ID, offset, text }));
	const shown: string[] = [];
	store.subscribe(({ chat }) => {
		const text = chat.live[TURN_ID];
		if (text) shown.push(text);
	});
	send(0, "Two");
	send(3, " people");
	send(4, "people are");
	paint();
	assert.deepEqual(shown, ["Two", "Two people are"]);

	send(14, " new.");
	source.send("assistant_text", JSON.stringify(answered));
	source.send("status", JSON.stringify(finished));
	paint();
	assert.deepEqual(store.getState().chat.live, {});
	assert.deepEqual(store.getState().chat.events, [asked, answered, finished]);
	off();
});

test("a malformed streamed event or live message leaves the panel state unchanged", async () => {
	const { store, source, off } = await following();
	const before = store.getState();
	for (const [kind, data] of [
		["assistant_text", "not json"],
		["assistant_text", JSON.stringify({ ...answered, body: { text: 2 } })],
		["tool_result", JSON.stringify({ ...answered, kind: "tool_result" })],
		["status", JSON.stringify({ ...finished, body: { state: "paused", reason: "completed" } })],
		["user_message", JSON.stringify({ sequence: "2" })],
		["live", "{"],
		["live", JSON.stringify({ turnId: TURN_ID, offset: "0", text: "Two" })],
		["live", JSON.stringify({ turnId: TURN_ID, text: "Two" })],
	]) {
		source.send(kind!, data!);
		assert.equal(store.getState(), before, `${kind} ${data}`);
	}
	assert.equal(source.closed, false);
	off();
});

test("a valid stream error stops the turn as on main: a refusal says why, an unknown outcome loses the stream", async () => {
	const refused = await following();
	refused.source.send("error", JSON.stringify(projectError(new EvryRefusal("access_denied"))));
	await settled();
	assert.equal(refused.source.closed, true);
	assert.equal(refused.store.getState().chat.activeTurnId, null);
	assert.equal(refused.store.getState().stream, "idle");
	assert.equal(refused.store.getState().problem, "Your access changed, so Evry stopped. Nothing was changed.");
	assert.deepEqual(refused.reads, []);
	refused.off();

	const unknown = await following();
	unknown.source.send("error", JSON.stringify(projectError(new Error("boom"))));
	await settled();
	assert.equal(unknown.source.closed, true);
	assert.equal(unknown.store.getState().stream, "lost");
	assert.equal(unknown.store.getState().chat.activeTurnId, TURN_ID);
	assert.deepEqual(unknown.reads, []);
	unknown.off();
});

test("a malformed stream error is handled as a closed stream: the panel settles from a fresh read", async () => {
	for (const data of ["<html>", JSON.stringify({ code: "teapot", outcome: "refused" }), JSON.stringify({})]) {
		const { store, source, reads, off } = await following();
		source.send("error", data);
		await settled();
		assert.equal(source.closed, true, data);
		assert.deepEqual(reads, [1], data);
		const state = store.getState();
		assert.equal(state.chat.activeTurnId, null, data);
		assert.equal(state.problem, null, data);
		assert.deepEqual(
			state.chat.events.map((e) => e.sequence),
			[1, 2, 3],
			data,
		);
		off();
	}
});

test("a streamed Invitations card reads its codes from the server beside the page, and no other card asks for them", async () => {
	const INVITATION = "55555555-5555-4555-8555-555555555555";
	const share = { code: "K7M2QX", link: "https://everyfield.test/join/K7M2QX" };
	const listed = (sequence: number, operation: string) => ({
		sequence,
		turnId: TURN_ID,
		kind: "tool_result",
		body: {
			operation,
			result: {
				operation,
				status: "available",
				rows: [{ kind: "invitation", id: INVITATION, label: "ana@example.test", fields: { role: "Admin" } }],
				total: 1,
				page: 1,
				next: null,
				completeness: "complete",
				exclusions: [],
			},
		},
		createdAt: "2026-11-30T15:00:01.000Z",
	});
	const reads: number[] = [];
	const port = {
		openLatest: async () => ({
			status: "ok",
			value: { ...(running as object), invitationShares: {}, pipeline: false, churchName: null },
		}),
		readConversation: async (_id: string, after = 0) => (
			reads.push(after),
			{
				status: "ok",
				value: {
					...(running as object),
					events: [listed(after + 1, "seats.listInvitations")],
					invitationShares: { [INVITATION]: share },
				},
			}
		),
		streamUrl: (id: string, after: number) => `/stream/${id}?after=${after}`,
		heldDraft: () => null,
		holdDraft: () => {},
		reloadPage: () => {},
	} as unknown as EvryPort;
	const store = createEvryPanelStore({ context: "plant:p", port });
	store.getState().actions.show(true);
	await settled();
	const off = store.getState().actions.followStream(() => {});
	await settled();
	const source = FakeSource.made.at(-1)!;

	source.send("tool_result", JSON.stringify(listed(2, "associations.listInvitations")));
	await settled();
	assert.deepEqual(reads, []);
	assert.deepEqual(store.getState().chat.invitationShares, {});

	source.send("tool_result", JSON.stringify(listed(3, "seats.listInvitations")));
	await settled();
	assert.deepEqual(reads, [2]);
	assert.deepEqual(store.getState().chat.invitationShares, { [INVITATION]: share });
	assert.deepEqual(
		store.getState().chat.events.map((e) => e.sequence),
		[1, 2, 3],
	);
	off();
});
