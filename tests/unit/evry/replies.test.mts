import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { eventRow, userMessageBody } from "../../../packages/evry/src/conversations/store.ts";
import { proposalRow, REVIEWED_WRITES } from "../../../packages/evry/src/proposals/review.ts";
import * as conversationApi from "../../../apps/web/src/features/evry/conversation/api.ts";
import * as reviewApi from "../../../apps/web/src/features/evry/review/api.ts";
import { operation } from "../../../apps/web/src/features/evry/review/model.ts";
import {
	cancelled,
	CONVERSATION_ID,
	conversation,
	conversations,
	events,
	opened,
	openedEmpty,
	readPage,
	reviews,
	staged,
	submitted,
	wire,
} from "./replies-fixture.mts";

const ID = CONVERSATION_ID;
const sent: { url: string; method: string }[] = [];
function serve(status: number, body: string) {
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push({ url, method: init?.method ?? "GET" });
		return new Response(body, { status });
	}) as typeof fetch;
}

type Case = {
	name: string;
	run: () => Promise<unknown>;
	route: string;
	ok: unknown;
	wrong: unknown;
};
const review = reviews.pending;
const CASES: Case[] = [
	...[opened, openedEmpty].map((ok) => ({
		name: `openLatest (${ok.conversation ? "a conversation" : "none"})`,
		run: conversationApi.openLatest,
		route: "GET /api/evry/open",
		ok,
		wrong: { ...ok, pipeline: "yes" },
	})),
	{
		name: "readConversation",
		run: () => conversationApi.readConversation(ID, 3),
		route: `GET /api/evry/conversations/${ID}?after=3`,
		ok: readPage,
		wrong: { ...readPage, events: [{ ...events[1], kind: "thought" }] },
	},
	{
		name: "listConversations",
		run: () => conversationApi.listConversations("maria", 1),
		route: "GET /api/evry/conversations?page=1&q=maria",
		ok: conversations,
		wrong: { ...conversations, items: [{ ...conversation, context: "galaxy" }] },
	},
	{
		name: "createConversation",
		run: () => conversationApi.createConversation("request-key-1"),
		route: "POST /api/evry/conversations",
		ok: conversation,
		wrong: { ...conversation, lastSequence: "6" },
	},
	{
		name: "submitTurn",
		run: () => conversationApi.submitTurn(ID, "request-key-1", "Hi", [], []),
		route: `POST /api/evry/conversations/${ID}/turns`,
		ok: submitted,
		wrong: { turnId: submitted.turnId, sequence: 9 },
	},
	{
		name: "stageAttachment",
		run: () => conversationApi.stageAttachment(ID, "roster.csv", 120),
		route: `POST /api/evry/conversations/${ID}/attachments`,
		ok: staged,
		wrong: { ...staged, upload: { ...staged.upload, headers: { "content-length": 120 } } },
	},
	{
		name: "retryTurn",
		run: () => conversationApi.retryTurn(ID, "request-key-2"),
		route: `POST /api/evry/conversations/${ID}/retry`,
		ok: { ...submitted, replayed: true },
		wrong: { ...submitted, replayed: "no" },
	},
	{
		name: "cancelTurn",
		run: () => conversationApi.cancelTurn(ID),
		route: `POST /api/evry/conversations/${ID}/cancel`,
		ok: cancelled,
		wrong: { cancelled: true },
	},
	...Object.entries(reviews).map(([kind, ok]) => ({
		name: `readReview (${kind})`,
		run: () => reviewApi.readReview(ok.id),
		route: `GET /api/evry/proposals/${ok.id}`,
		ok,
		wrong: { ...ok, operation: "teapot.brew" },
	})),
	{
		name: "approve",
		run: () => reviewApi.approve({ id: review.id, revision: 2, digest: "d1" }),
		route: `POST /api/evry/proposals/${review.id}/approve`,
		ok: { proposal: reviews.mailed, replayed: false },
		wrong: { proposal: { ...reviews.mailed, receipt: { report: { kind: "send" } } }, replayed: false },
	},
	{
		name: "revise",
		run: () => reviewApi.revise(review.id, "people.updatePerson", 2, { city: "Dallas" }),
		route: `POST /api/evry/proposals/${review.id}/revise`,
		ok: review,
		wrong: { proposal: review },
	},
	{
		name: "cancel",
		run: () => reviewApi.cancel(review.id),
		route: `POST /api/evry/proposals/${review.id}/cancel`,
		ok: { proposal: { ...review, status: "cancelled" }, cancelled: true },
		wrong: { proposal: { ...review, status: "dismissed" }, cancelled: true },
	},
	{
		name: "retry",
		run: () => reviewApi.retry(review.id),
		route: `POST /api/evry/proposals/${review.id}/retry`,
		ok: { proposal: reviews.invited, retried: false },
		wrong: { proposal: { ...reviews.invited, mailDelayed: false }, retried: false },
	},
	{
		name: "check",
		run: () => reviewApi.check(review.id),
		route: `POST /api/evry/proposals/${review.id}/check`,
		ok: { proposal: reviews.imported },
		wrong: { proposal: { ...reviews.imported, review: { ...reviews.imported.review, rows: [{ row: "2" }] } } },
	},
];

test("the reply fixtures are what the server sends: its own strict schemas parse every review, event and message body", () => {
	for (const [kind, shown] of Object.entries(reviews)) {
		const { mailDelayed, ...proposal } = shown as typeof shown & { mailDelayed?: true };
		assert.deepEqual(wire(proposalRow.parse(wire(proposal))), wire(proposal), kind);
		assert.ok(mailDelayed === undefined || mailDelayed === true, kind);
	}
	for (const event of events) {
		eventRow.parse(wire(event));
		if (event.kind === "user_message") userMessageBody.parse(wire(event.body));
	}
	assert.deepEqual(
		new Set(events.map((e) => e.kind)),
		new Set(["user_message", "assistant_text", "tool_result", "status"]),
	);
});

test("every reviewed write the server registers is an operation the review card parses", () => {
	const missing = Object.keys(REVIEWED_WRITES).filter((op) => !operation.safeParse(op).success);
	assert.deepEqual(missing, []);
	assert.ok(Object.keys(REVIEWED_WRITES).length > 100);
});

for (const c of CASES) {
	test(`evry ${c.name}: the route's ok body comes back as the same value`, async () => {
		sent.length = 0;
		serve(200, JSON.stringify(c.ok));
		assert.deepEqual(await c.run(), { status: "ok", value: wire(c.ok) });
		const [method, url] = c.route.split(" ");
		assert.deepEqual(sent[0], { url, method });
	});
	test(`evry ${c.name}: an ok body of the wrong shape or not JSON is lost`, async () => {
		for (const body of [JSON.stringify(c.wrong), JSON.stringify({}), "<!doctype html><title>OK</title>", ""]) {
			serve(200, body);
			assert.deepEqual(await c.run(), { status: "lost" }, body.slice(0, 80));
		}
	});
}
