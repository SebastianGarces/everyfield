import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	answerText,
	EMPTY,
	endNotice,
	merge,
	opened,
	pageReferences,
	resendable,
	retryable,
	sendNotice,
	turnsOf,
} from "../../../apps/web/src/features/evry/conversation/model.ts";
import {
	actionNotice,
	documentRefusalText,
	mailRefusalText,
} from "../../../apps/web/src/features/evry/review/model.ts";
import { cardView } from "../../../apps/web/src/features/evry/conversation/resultView.ts";

const T = "11111111-1111-4111-8111-111111111111";
const at = "2026-10-21T00:00:00Z";
const ask = (sequence, text = "Find Alex", turnId = T) => ({
	sequence,
	turnId,
	kind: "user_message",
	body: { text, references: [] },
	createdAt: at,
});
const say = (sequence, text, extra = {}) => ({
	sequence,
	turnId: T,
	kind: "assistant_text",
	body: { text, ...extra },
	createdAt: at,
});
const card = (sequence) => ({
	sequence,
	turnId: T,
	kind: "tool_result",
	body: {
		operation: "people.listPeople",
		result: {
			operation: "people.listPeople",
			status: "available",
			rows: [{ kind: "person", id: "p1", label: "Alex Doe", fields: {} }],
			total: 1,
			page: 1,
			next: null,
			completeness: "complete",
			exclusions: [],
		},
	},
	createdAt: at,
});
const end = (sequence, body) => ({ sequence, turnId: T, kind: "status", body, createdAt: at });
const conversation = { id: "c", title: "t", context: "plant", lastSequence: 0, activeTurnId: null, updatedAt: at };

test("AC:EVRY-RETRY-CANCEL INV-merge: overlapping reads show each event once, and the final status ends the run", () => {
	let s = opened({ conversation, run: { turnId: T, state: "running" }, events: [ask(1), say(2, "Look")], more: false });
	assert.equal(s.activeTurnId, T);
	s = merge(s, [say(2, "Look"), card(3), say(4, "ing.")]);
	s = merge(s, [card(3), end(5, { state: "completed", reason: "completed" })]);
	assert.deepEqual(
		s.events.map((e) => e.sequence),
		[1, 2, 3, 4, 5],
	);
	assert.equal(s.activeTurnId, null);
	assert.equal(
		opened({ conversation, run: { turnId: T, state: "lost" }, events: [ask(1)], more: false }).activeTurnId,
		T,
	);
	assert.equal(
		opened({ conversation, run: null, events: [ask(1), end(2, { state: "completed" })], more: false }).activeTurnId,
		null,
	);
});

test("INV-optimistic: a sent message falls away when its saved event arrives, before or after the confirmation", () => {
	const send = { key: "k", text: "Find Alex", references: [], state: "sending", error: null, sequence: null };
	const pending = { ...EMPTY, conversation, sends: [send] };
	assert.equal(merge(pending, [ask(1)]).sends.length, 1);
	const confirmed = { ...pending, sends: [{ ...send, sequence: 1 }] };
	const after = merge(confirmed, [ask(1)]);
	assert.equal(after.sends.length, 0);
	assert.equal(after.activeTurnId, T);
});

test("AC:GAP-EVR-405 INV-turns: text and cards keep their saved order and a withheld text shows no words", () => {
	const [turn] = turnsOf([
		ask(1),
		say(2, "Here "),
		say(3, "they are."),
		card(4),
		say(5, "secret", { withheld: true }),
		say(6, "more", { withheld: true }),
	]);
	assert.deepEqual(
		turn.blocks.map((b) => [b.kind, b.kind === "text" ? b.text : b.result.rows.length]),
		[
			["text", "Here they are."],
			["result", 1],
			["text", ""],
		],
	);
	assert.equal(turn.blocks[2].withheld, true);
});

const read = (sequence, operation, rows, input = {}, total = rows.length) => ({
	sequence,
	turnId: T,
	kind: "tool_result",
	body: {
		operation,
		input,
		result: {
			operation,
			status: rows.length ? "available" : "not_found",
			rows,
			total,
			page: 1,
			next: null,
			completeness: "complete",
			exclusions: [],
		},
	},
	createdAt: at,
});
const casey = { kind: "person", id: "p1", label: "Casey Brooks", fields: { leftOut: null } };
const sam = { kind: "person", id: "p2", label: "Sam Lee", fields: { leftOut: "no_address" } };
const cardsOf = (events) =>
	turnsOf(events)[0]
		.blocks.filter((b) => b.kind === "result")
		.map((b) => b.sequence);

test("An empty meeting title search gives way to the RSVP list in the same answer", () => {
	const miss = read(2, "meetings.list", [], { search: "Thursday" });
	const guests = read(3, "meetings.listGuests", [casey, sam], { meetingId: "m1" });
	assert.deepEqual(cardsOf([ask(1), miss, guests]), [3]);
	assert.deepEqual(cardsOf([ask(1), miss]), [2]);
	assert.deepEqual(cardsOf([ask(1), read(2, "meetings.list", [], { window: "past" }), guests]), [2, 3]);
});

test("INV-answer-cards: a repeated identical read shows one card, the latest, in the same answer", () => {
	const preview = (sequence, subject) =>
		read(sequence, "communication.preview", [casey, sam], { subject, audience: { groups: ["prospects"] } });
	assert.deepEqual(cardsOf([ask(1), preview(2, "Vision Night"), preview(3, "You're invited: Vision Night")]), [3]);
	assert.deepEqual(cardsOf([ask(1), read(2, "people.getPerson", [casey]), read(3, "people.getPerson", [sam])]), [2, 3]);
	const vision = { kind: "meeting", id: "m1", label: "Vision Night", fields: {} };
	assert.deepEqual(
		cardsOf([
			ask(1),
			read(2, "communication.preview", [casey, sam], { audience: { groups: ["prospects"] } }),
			read(3, "communication.preview", [vision, casey, sam], { meetingWords: "vision night" }, 2),
		]),
		[3],
		"a second audience read that adds the meeting shows the same people again",
	);
	assert.deepEqual(
		cardsOf([
			ask(1),
			read(2, "meetings.list", [vision], { window: "upcoming" }),
			read(3, "communication.preview", [vision, casey, sam], { meetingWords: "vision night" }, 2),
		]),
		[3],
		"the audience card shows the meeting the list found",
	);
	assert.deepEqual(
		cardsOf([
			ask(1, "how many people do we have and how many are core group?"),
			read(4, "people.listPeople", [casey], { stages: ["core_group"] }),
			{ ...read(5, "people.listPeople", [casey, sam]) },
		]),
		[4, 5],
		"a narrower count and the whole count each answer",
	);
	assert.deepEqual(
		cardsOf([
			ask(1),
			read(2, "people.listPeople", [], { stage: "prospect" }),
			read(3, "people.listPeople", [], { stage: "guest" }),
		]),
		[2, 3],
		"two empty reads that asked different things both answer",
	);
});

test("INV-answer-cards: COM-01 with every prospect left out shows one audience card that still names each one and why", () => {
	const vision = {
		kind: "meeting",
		id: "m1",
		label: "Vision Night",
		fields: { startsAt: null, type: "vision_meeting" },
	};
	const blocked = { kind: "person", id: "p1", label: "Casey Brooks", fields: { leftOut: "blocked" } };
	const noAddress = { kind: "person", id: "p2", label: "Alex Rivera", fields: { leftOut: "no_address" } };
	const preview = (sequence, subject) =>
		read(
			sequence,
			"communication.preview",
			[vision, blocked, noAddress],
			{ subject, audience: { groups: ["prospects"] }, meetingWords: "vision night" },
			2,
		);
	const templates = read(2, "communication.templates.list", [
		{ kind: "template", id: "t1", label: "Welcome", fields: {} },
	]);
	const events = [ask(1), templates, preview(3, "Vision Night"), preview(4, "You're invited: Vision Night")];
	const cards = turnsOf(events)[0].blocks.filter((b) => b.kind === "result");
	assert.deepEqual(
		cards.map((b) => b.sequence),
		[4],
	);
	const view = cardView(cards[0].operation, cards[0].result, cards[0].originalTotal);
	assert.equal(view.title, "Who it reaches");
	assert.equal(view.summary, "0 people get it");
	assert.deepEqual(
		view.rows.filter((r) => r.name !== "Vision Night").map((r) => [r.name, r.line]),
		[
			["Casey Brooks", "Left out: Blocked after a bounce"],
			["Alex Rivera", "Left out: No email address"],
		],
	);
});

test("INV-answer-cards: COM-01 asked live shows one audience card when Evry checks the draft twice and the meetings it matched change", () => {
	const meeting = (id, label, startsAt, type = "vision_meeting") => ({
		kind: "meeting",
		id,
		label,
		fields: { startsAt, type, place: "Coffee shop" },
	});
	const visionFour = meeting("m4", "Vision Meeting #4", "Mon 2026-12-07 19:00 CT");
	const orientation = meeting("m5", "Launch team orientation", "Thu 2026-12-10 16:00 CT");
	const visionThree = meeting("m3", "Vision Meeting #3", "Thu 2026-12-03 18:00 CT");
	const training = meeting("m6", "Worship team training", "Sat 2026-12-12 18:30 CT", "team_meeting");
	const alex = { kind: "person", id: "p3", label: "Alex Rivera", fields: { leftOut: "no_address" } };
	const people = [alex, casey, sam];
	const audience = { groups: ["prospects"] };
	const events = [
		ask(1, "draft an email inviting all our prospects to vision night"),
		read(2, "communication.preview", [visionFour, orientation, visionThree, ...people], {
			subject: "Vision Night",
			body: "Hi {{name}}",
			audience,
			meetingWords: "vision night",
		}),
		read(3, "communication.preview", [visionFour, orientation, training, ...people], {
			subject: "You're invited to Vision Night on December 7",
			body: "Hi {{name}}, you're invited to Vision Night on Monday, December 7 at 7:00 PM CT.",
			audience,
			meetingWords: "vision night meeting",
		}),
		say(4, "Here's a draft for Vision Night on Monday, December 7. It would reach 1 person: Casey Brooks."),
	];
	const cards = turnsOf(events)[0].blocks.filter((b) => b.kind === "result");
	assert.deepEqual(
		cards.map((b) => b.sequence),
		[3],
	);
	const view = cardView(cards[0].operation, cards[0].result, cards[0].originalTotal);
	assert.equal(view.title, "Who it reaches");
	assert.equal(view.summary, "1 person gets it");
	assert.deepEqual(
		[view.lead, ...view.rows].map((r) => r.name),
		["Vision Meeting #4", "Alex Rivera", "Casey Brooks", "Sam Lee"],
	);
});

test("INV-answer-cards: today's date, a date check and the template list show a card only when the answer ends with them", () => {
	const templates = read(2, "communication.templates.list", [
		{ kind: "template", id: "t1", label: "Welcome", fields: {} },
	]);
	assert.deepEqual(cardsOf([ask(1, "what templates do we have?"), templates]), [2]);
	assert.deepEqual(cardsOf([ask(1), templates, read(3, "communication.preview", [casey], { subject: "Hi" })]), [3]);
	const today = read(2, "calendar.getContext", [{ kind: "date", id: "2026-12-03", label: "Today", fields: {} }]);
	const review = {
		sequence: 3,
		turnId: T,
		kind: "tool_result",
		body: {
			operation: "evry.prepareProposal",
			input: { operation: "communication.saveDraft" },
			result: {
				...read(0, "evry.prepareProposal", []).body.result,
				proposalId: "11111111-2222-4333-8444-555555555555",
			},
		},
		createdAt: at,
	};
	assert.deepEqual(
		turnsOf([ask(1), today, review])[0].blocks.map((b) => b.kind),
		["review"],
	);
});

test("INV-answer-cards: a read made only to look up ids for a later read shows no card", () => {
	const events = [
		ask(1, "What has Casey done lately?"),
		read(2, "people.searchPeople", [casey], { query: "Casey" }),
		read(3, "people.getActivities", [], { personId: "p1" }),
	];
	assert.deepEqual(cardsOf(events), [3]);
	assert.deepEqual(
		cardsOf([
			ask(1),
			read(2, "people.listPeople", [casey, sam]),
			read(3, "communication.preview", [casey], { audience: { personIds: ["p1"] } }),
		]),
		[3],
	);
	assert.deepEqual(
		cardsOf([ask(1), read(2, "people.listPeople", [casey, sam]), read(3, "meetings.list", [], { window: "upcoming" })]),
		[2, 3],
		"an unrelated later read keeps the earlier card",
	);
});

test("INV-retry: only the last turn that did not complete, with no run active and no final refusal", () => {
	const failed = (code, retry) =>
		end(2, { state: "failed", reason: "failed", error: { code, correlationId: "x", retry, outcome: "refused" } });
	const check = (events, active = null) => retryable({ ...EMPTY, events, activeTurnId: active }, turnsOf(events));
	assert.equal(check([ask(1), failed("model_unavailable", "new_turn")]), true);
	assert.equal(check([ask(1), failed("access_denied", "never")]), false);
	assert.equal(check([ask(1), end(2, { state: "stopped", reason: "cancelled" })]), true);
	assert.equal(check([ask(1), end(2, { state: "completed", reason: "completed" })]), false);
	assert.equal(check([ask(1)], T), false);
	assert.equal(check([ask(1), failed("model_unavailable", "new_turn")], T), false);
	assert.equal(endNotice({ state: "failed", reason: "failed", error: { code: "model_unavailable" } }).tone, "neutral");
});

test("AC:UI45-006 INV-page: a page offers its record and its known route, and only a church offers a route", () => {
	const id = "0E0B6B0C-1A2B-4C3D-8E4F-5A6B7C8D9E0F";
	assert.deepEqual(pageReferences(`/people/${id}`, true), [
		{ kind: "person", id: id.toLowerCase() },
		{ kind: "page", route: "/people/[personId]" },
	]);
	assert.deepEqual(pageReferences(`/people/${id}`, false), [{ kind: "person", id: id.toLowerCase() }]);
	assert.deepEqual(pageReferences("/people", true), [{ kind: "page", route: "/people" }]);
	assert.deepEqual(pageReferences("/people", false), []);
	assert.deepEqual(pageReferences("/wiki/a/b", true), [{ kind: "article", slug: "a/b" }]);
	assert.deepEqual(pageReferences(`/people/${id}/edit`, true), []);
	assert.deepEqual(pageReferences(null, true), []);
});

test("INV-page-meeting: an open meeting's page offers the page and that meeting, and only in a church", () => {
	const id = "5B6D1F0E-0000-4000-8000-000000000A28";
	assert.deepEqual(pageReferences(`/meetings/${id}`, true), [
		{ kind: "page", route: "/meetings/[meetingId]" },
		{ kind: "meeting", id: id.toLowerCase() },
	]);
	assert.deepEqual(pageReferences(`/meetings/${id}`, false), []);
	assert.deepEqual(pageReferences("/meetings", true), [{ kind: "page", route: "/meetings" }]);
	assert.deepEqual(pageReferences(`/meetings/${id}/edit`, true), []);
});

test("INV-turns: live text of a turn with a withheld text is never shown", () => {
	const withheld = [ask(1), say(2, "Saved. "), say(3, "x", { withheld: true })];
	const ended = end(4, { state: "completed", reason: "completed" });
	for (const events of [withheld, [...withheld, ended]]) {
		const [turn] = turnsOf(events, { [T]: "Saved. secret words so far" });
		assert.deepEqual(
			turn.blocks.map((b) => [b.kind, b.text]),
			[
				["text", "Saved. "],
				["text", ""],
			],
		);
		assert.equal(answerText(turn), "Saved.");
	}
});

test("a paused Evry or paused email says what stopped, that nothing changed and what to do, and names no switch, flag or code", () => {
	const paused = (code, retry) => ({ code, correlationId: "x", retry, outcome: "refused" });
	const send = {
		key: "k",
		text: "Who joined?",
		references: [],
		state: "refused",
		error: paused("model_paused", "new_turn"),
		sequence: null,
	};
	const turn = endNotice({ state: "failed", reason: "failed", error: paused("model_paused", "new_turn") });
	const texts = [
		sendNotice(send),
		sendNotice({ ...send, state: "unstarted" }),
		documentRefusalText("exports_paused"),
		`${turn.title}: ${turn.text}`,
		actionNotice(paused("mail_paused", "same_request"), true),
		mailRefusalText("mail_paused"),
	];
	for (const text of texts) {
		assert.match(text, /paused/i);
		assert.doesNotMatch(text, /kill|switch|flag|_paused|model_|error/i);
	}
	assert.equal(turn.tone, "neutral");
	for (const state of ["refused", "unstarted"])
		assert.match(
			sendNotice({ ...send, state }),
			/nothing was saved\. Your message is still here\. Send it again later/,
		);
	assert.equal(resendable(send), true, "the typed message can be sent again");
	const failed = end(2, { state: "failed", reason: "failed", error: paused("model_paused", "new_turn") });
	assert.equal(retryable({ ...EMPTY, events: [ask(1), failed], activeTurnId: null }, turnsOf([ask(1), failed])), true);
});

test("INV-announce: the spoken answer has no markdown symbols", () => {
	const [turn] = turnsOf([
		ask(1),
		say(2, "There are **19 prospects**, *3 new*. Run `pnpm test` or see [people](/people).\n\n- **Alex**\n- Sam\n"),
		say(3, "5 * 3 = 15", { withheld: true }),
		end(4, { state: "completed", reason: "completed" }),
	]);
	assert.equal(answerText(turn), "There are 19 prospects, 3 new. Run pnpm test or see people.\n\nAlex\nSam");
});
