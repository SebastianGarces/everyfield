import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { test, type TestContext } from "node:test";
import { mount, propsOf } from "./fake-dom.mts";

registerHooks({
	resolve: (specifier, context, next) => {
		if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
		if (/\/EvryBot(\.tsx)?$/.test(specifier))
			return { url: "data:text/javascript,export const EvryBot = () => null", shortCircuit: true };
		return next(specifier, context);
	},
});
const { createElement } = createRequire(new URL("../../../apps/web/package.json", import.meta.url))("react");
const { Panel } = await import("../../../apps/web/src/features/evry/conversation/panel.tsx");
const { TurnView } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.tsx");
const { createEvryPanelStore } = await import("../../../apps/web/src/features/evry/conversation/EvryPanel.store.ts");
const { turnsOf } = await import("../../../apps/web/src/features/evry/conversation/model.ts");

const NOW = "2026-12-10T12:00:00Z";
const NOTE = "11111111-1111-4111-8111-111111111111";
const TASK = "22222222-2222-4222-8222-222222222222";
const SAID = {
	[NOTE]: "Done. I added the note to Maria Santos.",
	[TASK]: "Done. I marked Order launch banners complete.",
};
const BEFORE = "Maria Santos is an attendee.";
const OLD = "I prepared a review. Nothing changes until you approve it.";
const CANCELED = "Canceled. Nothing changed.";

type Review = Record<string, unknown> & { id: string };
const card = (id: string, over: Record<string, unknown> = {}): Review => ({
	id,
	conversationId: "c",
	operation: id === NOTE ? "people.addNote" : "tasks.complete",
	revision: 1,
	digest: "d",
	expiresAt: "2026-12-10T12:10:00Z",
	approvedAt: null,
	status: "pending",
	review:
		id === NOTE
			? {
					target: { kind: "person", id, label: "Maria Santos" },
					changes: [{ field: "note", before: null, after: "Wants to help with the kids team" }],
				}
			: {
					target: { kind: "task", id, label: "Order launch banners" },
					changes: [{ field: "status", before: "not_started", after: "complete" }],
				},
	outcome: null,
	executing: false,
	receipt: null,
	stale: null,
	now: NOW,
	...over,
});
const approved = { status: "approved", approvedAt: NOW };
const saved = { ...approved, outcome: "completed", receipt: { receiptId: NOTE, revision: "1" } };
const cancelled = { status: "cancelled" };
const withheld = { review: { target: null, changes: [], withheld: true } };

type Event = { sequence: number; turnId: string; kind: string; body: unknown; createdAt: string };
const found = {
	operation: "people.listPeople",
	status: "available",
	rows: [{ kind: "person", id: NOTE, label: "Luis Reyes", fields: {} }],
	total: 1,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: [],
};
const text = (said: string) => ({ kind: "assistant_text", body: { text: said } });
const asks = (id: string) => ({
	kind: "tool_result",
	body: {
		operation: "people.addNote",
		input: {},
		result: { ...found, rows: [], total: 0, proposalId: id },
	},
});
const source = { kind: "tool_result", body: { operation: "people.listPeople", input: {}, result: found } };
const turn = (...parts: { kind: string; body: unknown }[]) => {
	const events: Event[] = [
		{ kind: "user_message", body: { text: "Add a note" } },
		...parts,
		{ kind: "status", body: { state: "completed", reason: "done" } },
	].map((e, n) => ({ ...e, sequence: n + 1, turnId: "t", createdAt: NOW }));
	return turnsOf(events as never)[0]!;
};

type Server = Record<string, Review | null>;
async function panel(t: TestContext, shown: ReturnType<typeof turn>, seeds: Server) {
	const server = { ...seeds };
	globalThis.fetch = (async (url: string, init?: { method?: string }) => {
		const id = Object.keys(server).find((key) => String(url).includes(key));
		const now = id ? server[id] : null;
		if (!id || !now) return Response.json({}, { status: 404 });
		if (init?.method !== "POST") return Response.json({ proposal: now });
		server[id] = card(id, String(url).endsWith("/cancel") ? cancelled : saved);
		return Response.json({ proposal: server[id], replayed: false, cancelled: true });
	}) as typeof fetch;
	const store = createEvryPanelStore({ context: "plant:a", port: { heldDraft: () => null } as never });
	const View = (props: { reviews: Server }) =>
		createElement(
			Panel.Provider,
			{ value: store },
			createElement(TurnView, {
				turn: shown,
				active: false,
				stopping: false,
				canRetry: false,
				retrying: false,
				reviews: props.reviews,
				shares: {},
				signupCodes: {},
				photos: {},
				onRetry() {},
			}),
		);
	const at = await mount(View, { reviews: seeds });
	t.after(() => at.unmount());
	const cardNode = (id: string) => at.all().find((n) => n.getAttribute("data-proposal") === id)!;
	return {
		...at,
		store,
		reseed: (reviews: Server) => at.update({ reviews }),
		state: (id: string) => cardNode(id).getAttribute("data-state"),
		press: (id: string, label: string) =>
			at.run(() => {
				const button = cardNode(id)
					.all()
					.find((n) => n.tagName === "BUTTON" && n.textContent.trim() === label);
				assert.ok(button, `${label} on ${id}: ${at.text()}`);
				return propsOf(button).onClick?.({ preventDefault() {}, defaultPrevented: false });
			}),
		done: () => at.all().flatMap((n) => (n.getAttribute("data-done") ? [n.textContent] : [])),
		under: (id: string) => {
			const siblings = cardNode(id).parentNode!.childNodes;
			return siblings[siblings.indexOf(cardNode(id)) + 1]?.textContent ?? null;
		},
		heard: (id: string) =>
			cardNode(id)
				.all()
				.filter((n) => n.getAttribute("role") === "status")
				.map((n) => n.textContent),
	};
}

test("INV-done-line: approving a card replaces the old line with what was done, keeps what came before the card, and says it once to a screen reader", async (t) => {
	const at = await panel(t, turn(text(BEFORE), source, asks(NOTE), text(OLD)), { [NOTE]: card(NOTE) });
	assert.ok(at.text().includes(OLD) && at.text().includes(BEFORE), at.text());
	assert.ok(at.text().includes("Nothing changes until you approve"));
	assert.ok(!at.text().includes("Done."), at.text());
	assert.equal(at.under(NOTE), OLD);
	at.store.setState({ announcement: `Evry answered: ${OLD}` });

	await at.press(NOTE, "Approve");
	assert.equal(at.store.getState().announcement, "", "the old line is not left for a screen reader");
	assert.equal(at.state(NOTE), "completed");
	assert.equal(at.under(NOTE), SAID[NOTE]);
	assert.deepEqual(at.done(), [SAID[NOTE]]);
	assert.ok(!at.text().includes(OLD), at.text());
	assert.ok(
		at.text().includes(BEFORE) && at.text().includes("Luis Reyes"),
		"the text and the result before the card stay",
	);
	assert.deepEqual(at.heard(NOTE), [SAID[NOTE]]);
	const live = at.all().filter((n) => n.getAttribute("data-done"));
	assert.ok(
		live.every((n) => !n.getAttribute("role") && !n.getAttribute("aria-live")),
		"the visible line is not announced again",
	);
});

test("INV-done-line: a card saved earlier shows its line when the conversation opens and opens again, with or without text after it", async (t) => {
	for (const after of [[text(OLD)], []]) {
		const seeds = { [NOTE]: card(NOTE, saved) };
		const at = await panel(t, turn(asks(NOTE), ...after), seeds);
		for (const reviews of [seeds, {}, seeds]) {
			await at.reseed(reviews);
			assert.equal(at.under(NOTE), SAID[NOTE]);
			assert.ok(!at.text().includes(OLD), at.text());
		}
		assert.deepEqual(at.heard(NOTE), [""], "an old result is not announced");
	}
});

test("INV-done-line: a card that is approved but not saved loses the old line and never says Done", async (t) => {
	for (const [state, over] of [
		["running", { ...approved, executing: true }],
		["refused", { ...approved, outcome: "refused" }],
		["unconfirmed", { ...approved, outcome: "unknown" }],
		["unconfirmed", { ...approved, outcome: "failed" }],
	] as const) {
		const at = await panel(t, turn(asks(NOTE), text(OLD)), { [NOTE]: card(NOTE, over) });
		assert.equal(at.state(NOTE), state);
		assert.ok(!at.text().includes(OLD), `${state}: ${at.text()}`);
		assert.ok(!at.text().includes("Done."), `${state}: ${at.text()}`);
	}
});

test("INV-done-line: a card that was never approved or canceled keeps the old line and gets no other", async (t) => {
	for (const [state, over] of [
		["pending", {}],
		["expired", { status: "expired" }],
		["closed", { closed: true }],
	] as const) {
		const at = await panel(t, turn(asks(NOTE), text(OLD)), { [NOTE]: card(NOTE, over) });
		assert.equal(at.state(NOTE), state);
		assert.equal(at.under(NOTE), OLD, state);
		assert.deepEqual(at.done(), [], state);
	}
});

test("INV-done-line: with two cards each saved one has its own line, and the old line goes once neither waits and one was approved", async (t) => {
	const two = turn(asks(NOTE), text("And the task."), asks(TASK), text(OLD));
	const both = () => panel(t, two, { [NOTE]: card(NOTE), [TASK]: card(TASK) });

	const at = await both();
	assert.ok(at.text().includes(OLD));
	assert.deepEqual(at.done(), []);
	await at.press(NOTE, "Approve");
	assert.equal(at.under(NOTE), SAID[NOTE]);
	assert.equal(at.under(TASK), OLD, "the task still waits");
	await at.press(TASK, "Approve");
	assert.deepEqual([at.under(NOTE), at.under(TASK)], [SAID[NOTE], SAID[TASK]]);
	assert.ok(!at.text().includes(OLD), at.text());
	assert.ok(at.text().includes("And the task."), "text between the cards stays");

	const mixed = await both();
	await mixed.press(TASK, "Cancel");
	assert.ok(mixed.text().includes(OLD), "the note still waits");
	await mixed.press(NOTE, "Approve");
	assert.deepEqual(mixed.done(), [SAID[NOTE], CANCELED]);
	assert.equal(mixed.state(TASK), "cancelled");
	assert.ok(!mixed.text().includes(OLD), mixed.text());

	const canceled = await both();
	await canceled.press(TASK, "Cancel");
	assert.equal(canceled.under(TASK), CANCELED);
	assert.ok(canceled.text().includes(OLD), "the note still waits");
	await canceled.press(NOTE, "Cancel");
	assert.deepEqual(canceled.done(), [CANCELED, CANCELED]);
	assert.ok(!canceled.text().includes(OLD), canceled.text());
	assert.ok(canceled.text().includes("And the task."), "text between the cards stays");

	const expired = await panel(t, two, { [NOTE]: card(NOTE), [TASK]: card(TASK, { status: "expired" }) });
	await expired.press(NOTE, "Cancel");
	assert.deepEqual(expired.done(), [CANCELED]);
	assert.ok(!expired.text().includes(OLD), "no card waits and one was canceled");
});

const KINDS: [string, Record<string, unknown>, string][] = [
	["people.addNote", {}, "Cancel"],
	["tasks.complete", {}, "Cancel"],
	[
		"meetings.schedule",
		{ review: { target: null, changes: [{ field: "title", before: null, after: "Vision Night" }] } },
		"Cancel",
	],
	["teams.create", { review: { target: null, changes: [{ field: "name", before: null, after: "Kids" }] } }, "Cancel"],
	[
		"tasks.answerUpNext",
		{ review: { target: null, changes: [{ field: "Order launch banners", before: null, after: "add" }] } },
		"Cancel",
	],
	[
		"communication.saveDraft",
		{ review: { target: null, changes: [{ field: "subject", before: null, after: "Easter plans" }] } },
		"Close review",
	],
];

test("INV-cancel-line: canceling a card of any kind replaces the old line with Canceled. Nothing changed., keeps what came before, and says it once", async (t) => {
	for (const [operation, over, label] of KINDS) {
		const seed = card(NOTE, { operation, ...over });
		const at = await panel(t, turn(text(BEFORE), source, asks(NOTE), text(OLD)), { [NOTE]: seed });
		assert.equal(at.under(NOTE), OLD, operation);
		at.store.setState({ announcement: `Evry answered: ${OLD}` });

		await at.press(NOTE, label);
		assert.equal(at.state(NOTE), "cancelled", operation);
		assert.equal(at.under(NOTE), CANCELED, operation);
		assert.deepEqual(at.done(), [CANCELED], operation);
		assert.ok(!at.text().includes(OLD), `${operation}: ${at.text()}`);
		assert.ok(!at.text().includes("Nothing changes until you approve"), `${operation}: ${at.text()}`);
		assert.ok(!/Cancelled/.test(at.text()), `${operation}: ${at.text()}`);
		assert.ok(at.text().includes(BEFORE) && at.text().includes("Luis Reyes"), operation);
		assert.equal(at.store.getState().announcement, "", `${operation}: the old line is not left for a screen reader`);
		const [heard] = at.heard(NOTE);
		assert.ok(heard?.startsWith(CANCELED), `${operation}: ${heard}`);
		assert.equal(heard?.split(CANCELED).length, 2, `${operation}: heard once`);
		const seen = at.text().replace(heard ?? "", "");
		assert.equal(seen.match(/nothing (?:was )?changed/gi)?.length, 1, `${operation}: shown once: ${seen}`);
	}
});

test("INV-cancel-line: a card canceled earlier shows Canceled on its head and its line when the conversation opens and opens again", async (t) => {
	const seeds = { [NOTE]: card(NOTE, cancelled) };
	const at = await panel(t, turn(asks(NOTE), text(OLD)), seeds);
	for (const reviews of [seeds, {}, seeds]) {
		await at.reseed(reviews);
		assert.equal(at.state(NOTE), "cancelled");
		assert.ok(at.text().includes("Canceled") && !at.text().includes("Cancelled"), at.text());
		assert.equal(at.under(NOTE), CANCELED);
		assert.ok(!at.text().includes(OLD), at.text());
	}
	assert.deepEqual(at.heard(NOTE), [""], "an old result is not announced");
});

test("INV-done-line: a card whose record the viewer can no longer see has no line and no name", async (t) => {
	for (const seed of [card(NOTE, { ...saved, ...withheld }), null]) {
		const at = await panel(t, turn(asks(NOTE)), { [NOTE]: seed });
		assert.deepEqual(at.done(), []);
		assert.ok(!at.text().includes("Maria") && !at.text().includes("Done."), at.text());
	}
});
