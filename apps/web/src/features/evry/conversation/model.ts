import { guestCoverageQuestion, guestCoverageSummary } from "@everyfield/contracts/followups";
import { appPage } from "@everyfield/contracts/wiki";
import { z } from "zod";
import { plainText } from "../../../components/markdown.ts";
import {
	review,
	shareCode,
	signupShare,
	standingOf,
	type InvitationShare,
	type Review,
	type SignupShare,
	type Standing,
} from "../review/model.ts";

export const conversation = z.object({
	id: z.string(),
	title: z.string(),
	context: z.enum(["account", "plant", "sending_church", "sending_network"]),
	lastSequence: z.number(),
	activeTurnId: z.string().nullable(),
	updatedAt: z.string(),
	discovery: z.boolean(),
});
export type Conversation = z.infer<typeof conversation>;

const errorCode = z.enum([
	"not_found",
	"access_denied",
	"church_changed",
	"discovery_read_only",
	"invalid_input",
	"run_active",
	"model_unavailable",
	"model_paused",
	"evry_unavailable",
	"mail_paused",
	"source_unavailable",
	"interrupted",
	"review_changed",
	"review_expired",
	"review_closed",
	"photo_unavailable",
	"attachment_elsewhere",
	"attachment_gone",
	"file_changed",
	"review_limit",
	"already_applied",
	"not_assigned",
	"assignee_ineligible",
	"owner_ineligible",
	"invalid_subject",
	"dependency_cycle",
	"protected_owner",
	"question_limit",
	"unknown",
]);
type ErrorCode = z.infer<typeof errorCode>;

export const projectedError = z.object({
	code: errorCode,
	correlationId: z.string().min(1),
	retry: z.enum(["never", "same_request", "new_turn"]),
	outcome: z.enum(["unknown", "refused"]),
});
export type ProjectedError = z.infer<typeof projectedError>;
export const errorReply = z.object({ error: projectedError });

const reference = z.discriminatedUnion("kind", [
	z.object({ kind: z.enum(["person", "photo", "meeting"]), id: z.string() }),
	z.object({ kind: z.literal("article"), slug: z.string() }),
	z.object({ kind: z.literal("page"), route: z.string() }),
]);
export type Reference = z.infer<typeof reference>;

export const REVIEW_ONLY_KINDS = ["church", "plant", "organization", "program"] as const;
const sourceRow = z.object({
	kind: z.enum([
		"person",
		"retired_person",
		"household",
		"tag",
		"skill",
		"activity",
		"file",
		"import",
		"message",
		"record",
		"merge",
		"correction",
		"notice",
		"setting",
		"digest",
		"team",
		"role",
		"training",
		"meeting",
		"responsibility",
		"template",
		"task",
		"tally",
		"history",
		"follow_up",
		"contact",
		"account",
		"phase",
		"criterion",
		"signal",
		"venue",
		"item",
		"seat",
		"invitation",
		"signup_code",
		"connection",
		"step",
		"relationship",
		"stage",
		"milestone",
		"date",
		"article",
		"document",
		...REVIEW_ONLY_KINDS,
	]),
	id: z.string(),
	label: z.string(),
	fields: z.record(z.string(), z.unknown()),
});
export type SourceRow = z.infer<typeof sourceRow>;
const sourceResult = z.object({
	operation: z.string(),
	status: z.enum(["available", "not_found"]),
	rows: z.array(sourceRow),
	total: z.number().nullable(),
	page: z.number(),
	next: z.number().nullable(),
	completeness: z.enum(["complete", "partial"]),
	exclusions: z.array(z.string()),
	facts: z.record(z.string(), z.unknown()).optional(),
	withheldRows: z.number().optional(),
	proposalId: z.string().optional(),
});
export type SourceResult = z.infer<typeof sourceResult>;

const stopReason = z.enum([
	"completed",
	"policy_boundary",
	"tool_budget",
	"input_budget",
	"output_budget",
	"wall_time",
	"cancelled",
	"failed",
]);
type StopReason = z.infer<typeof stopReason>;

const attachment = z.object({ id: z.string(), name: z.string() });
export type Attachment = z.infer<typeof attachment>;

const saved = <K extends string, B extends z.ZodType>(kind: K, body: B) =>
	z.object({
		sequence: z.number(),
		turnId: z.string().nullable(),
		kind: z.literal(kind),
		body,
		createdAt: z.string(),
	});
export const conversationEvent = z.discriminatedUnion("kind", [
	saved(
		"user_message",
		z.object({
			text: z.string(),
			references: z.array(reference).optional(),
			attachments: z.array(attachment).optional(),
			retryOf: z.number().optional(),
		}),
	),
	saved("assistant_text", z.object({ text: z.string(), withheld: z.boolean().optional() })),
	saved(
		"tool_result",
		z.object({
			operation: z.string(),
			input: z.unknown().optional(),
			result: sourceResult,
			originalTotal: z.number().nullable().optional(),
		}),
	),
	saved(
		"status",
		z.object({
			state: z.enum(["completed", "stopped", "failed"]),
			reason: stopReason,
			text: z.string().optional(),
			usage: z.unknown().optional(),
			error: projectedError.optional(),
			withheld: z.boolean().optional(),
		}),
	),
]);
export type ConversationEvent = z.infer<typeof conversationEvent>;

export const liveText = z.object({ turnId: z.string(), offset: z.number(), text: z.string() });

export const readConversation = z.object({
	conversation,
	run: z.object({ turnId: z.string(), state: z.enum(["running", "lost"]) }).nullable(),
	events: z.array(conversationEvent),
	reviews: z.record(
		z.string(),
		z.lazy(() => review.nullable()),
	),
	invitationShares: z.record(
		z.string(),
		z.lazy(() => shareCode),
	),
	signupCodes: z.record(
		z.string(),
		z.lazy(() => signupShare),
	),
	more: z.boolean(),
});
export type ReadConversation = z.infer<typeof readConversation>;

const opening = { pipeline: z.boolean(), churchName: z.string().nullable() };
export const openReply = z.union([readConversation.extend(opening), z.object({ conversation: z.null(), ...opening })]);

export const conversationPage = z.object({
	items: z.array(conversation),
	total: z.number(),
	page: z.number(),
	next: z.number().nullable(),
});
export type ConversationPage = z.infer<typeof conversationPage>;

export const submitted = z.object({ turnId: z.string(), sequence: z.number(), replayed: z.boolean() });
export type Submitted = z.infer<typeof submitted>;

export const stagedAttachment = z.object({
	attachment,
	upload: z.object({ url: z.string(), headers: z.record(z.string(), z.string()), expiresAt: z.string() }),
});

export const cancelReply = z.object({ cancelled: z.boolean(), turnId: z.string().nullable() });

export type Send = {
	key: string;
	text: string;
	references: Reference[];
	attachments: Attachment[];
	state: "sending" | "unconfirmed" | "refused" | "unstarted";
	error: ProjectedError | null;
	sequence: number | null;
};

export type State = {
	conversation: Conversation | null;
	events: readonly ConversationEvent[];
	activeTurnId: string | null;
	stopping: boolean;
	sends: readonly Send[];
	live: Readonly<Record<string, string>>;
	reviews: Readonly<Record<string, Review | null>>;
	invitationShares: Readonly<Record<string, InvitationShare>>;
	signupCodes: Readonly<Record<string, SignupShare>>;
};

export const EMPTY: State = {
	conversation: null,
	events: [],
	activeTurnId: null,
	stopping: false,
	sends: [],
	live: {},
	reviews: {},
	invitationShares: {},
	signupCodes: {},
};

export const UNSHOWN = new Set(["evry.readDraft", "evry.updateDraft", "evry.readReview"]);

export function mergeLive(state: State, turnId: string, offset: number, text: string): State {
	const have = state.live[turnId] ?? "";
	if (offset > have.length || offset + text.length <= have.length) return state;
	return { ...state, live: { ...state.live, [turnId]: have + text.slice(have.length - offset) } };
}

export function opened(read: ReadConversation): State {
	return {
		...merge({ ...EMPTY, conversation: read.conversation }, read.events),
		activeTurnId: read.run?.turnId ?? null,
		reviews: read.reviews,
		invitationShares: read.invitationShares,
		signupCodes: read.signupCodes,
	};
}

export const shared = (state: State, read: Pick<ReadConversation, "invitationShares" | "signupCodes">): State => ({
	...state,
	invitationShares: { ...state.invitationShares, ...read.invitationShares },
	signupCodes: { ...state.signupCodes, ...read.signupCodes },
});

export const cursor = (state: State) => state.events.at(-1)?.sequence ?? 0;

export function merge(state: State, incoming: readonly ConversationEvent[]): State {
	if (!incoming.length) return state;
	const known = new Set(state.events.map((e) => e.sequence));
	const fresh = incoming.filter((e) => !known.has(e.sequence));
	if (!fresh.length) return state;
	const events = [...state.events, ...fresh].sort((a, b) => a.sequence - b.sequence);
	let { activeTurnId, stopping } = state;
	let live = state.live;
	for (const e of fresh) {
		if (e.kind === "status" && e.turnId && e.turnId in live)
			live = Object.fromEntries(Object.entries(live).filter(([id]) => id !== e.turnId));
		if (e.kind === "user_message" && e.turnId && !events.some((s) => s.kind === "status" && s.turnId === e.turnId))
			activeTurnId = e.turnId;
		if (e.kind === "status" && e.turnId === activeTurnId) {
			activeTurnId = null;
			stopping = false;
		}
	}
	const saved = new Set(events.map((e) => e.sequence));
	const sends = state.sends.filter((s) => s.sequence === null || !saved.has(s.sequence));
	return { ...state, events, activeTurnId, stopping, sends, live };
}

type Block =
	| { kind: "text"; sequence: number; text: string; withheld: boolean }
	| {
			kind: "result";
			sequence: number;
			operation: string;
			input: unknown;
			result: SourceResult;
			originalTotal: number | null;
	  }
	| { kind: "review"; sequence: number; proposalId: string; target: string | null };

export type TurnEnd = { state: "completed" | "stopped" | "failed"; reason: StopReason; error: ProjectedError | null };

export type Turn = {
	id: string;
	ask: { sequence: number; text: string; retried: boolean; attachments: Attachment[] } | null;
	blocks: Block[];
	end: TurnEnd | null;
};

const strings = (value: unknown): string[] =>
	typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

const CONTEXT_READS = new Set(["calendar.getContext", "calendar.resolve", "communication.templates.list"]);

function guestCoverage(turn: Turn): Block[] {
	if (!guestCoverageQuestion(turn.ask?.text ?? "")) return turn.blocks;
	const cards = turn.blocks.filter((b) => b.kind === "result").filter((b) => b.operation === "tasks.followUpCoverage");
	const last = cards.at(-1);
	const reply = turn.blocks.find((b) => b.kind === "text");
	if (!last || !reply || turn.blocks.some((b) => b.kind === "text" && b.withheld)) return turn.blocks;
	const complete =
		last.result.next === null && cards.every((b) => b.result.completeness === "complete" && !b.result.withheldRows);
	const text = guestCoverageSummary(
		cards.flatMap((b) => b.result.rows),
		complete ? last.result.total : null,
	);
	return [...cards, { ...reply, text }];
}

function firstTimeFollowUps(turn: Turn): Block[] {
	if (!/\bfirst[ -]time\b.*\bneeds? (?:a )?follow[ -]?up\b/i.test(turn.ask?.text ?? "")) return turn.blocks;
	const meetingOf = (block: Block) => {
		if (block.kind !== "result") return null;
		const { input, operation } = block;
		if (!input || typeof input !== "object" || !("meetingId" in input) || typeof input.meetingId !== "string")
			return null;
		if (operation === "meetings.listAttendance") return input.meetingId;
		if (operation === "followups.readObligations" && "state" in input && input.state === "open") return input.meetingId;
		return null;
	};
	const guests = new Map<string, Set<string>>();
	const open = new Set<string>();
	for (const block of turn.blocks) {
		const meeting = meetingOf(block);
		if (!meeting || block.kind !== "result") continue;
		if (block.operation === "followups.readObligations") {
			open.add(meeting);
			continue;
		}
		const first = guests.get(meeting) ?? new Set<string>();
		for (const row of block.result.rows)
			if (row.kind === "person" && row.fields.presence === "attended" && row.fields.visit === "first time")
				first.add(row.id);
		guests.set(meeting, first);
	}
	return turn.blocks.flatMap<Block>((block) => {
		const meeting = meetingOf(block);
		if (!meeting || block.kind !== "result" || !open.has(meeting)) return block;
		if (block.operation === "meetings.listAttendance") return [];
		const first = guests.get(meeting);
		if (!first) return block;
		const { result } = block;
		const rows = result.rows.filter((r) => first.has(String(r.fields.personId)));
		return { ...block, result: { ...result, rows, total: result.next ? null : rows.length } };
	});
}

function answering(blocks: Block[], inputs: ReadonlyMap<number, unknown>): Block[] {
	const reads = blocks.filter((b) => b.kind === "result");
	const hasGuests = reads.some(
		(b) => b.operation === "meetings.listGuests" && b.result.rows.some((r) => r.kind === "person"),
	);
	const rowKey = (r: SourceRow) => `${r.kind}:${r.id}`;
	const asked = (b: (typeof reads)[number]) => JSON.stringify(inputs.get(b.sequence) ?? null);
	const reached = (b: (typeof reads)[number]) =>
		b.result.rows.filter((r) => !(b.operation === "communication.preview" && r.kind === "meeting"));
	const hidden = new Set(
		reads.filter((b) => {
			if (hasGuests && b.operation === "meetings.list" && b.result.total === 0) {
				const input = b.input;
				if (b.result.facts?.noTitleMatch || (input && typeof input === "object" && "search" in input && input.search))
					return true;
			}
			const later = reads.filter((l) => l.sequence > b.sequence);
			const ids = new Set(b.result.rows.map((r) => r.id));
			const keys = reached(b).map(rowKey);
			const again = (l: (typeof reads)[number]) => {
				const same = l.operation === b.operation;
				if (same && (l.result.status !== b.result.status || l.result.total !== b.result.total)) return false;
				if (!keys.length) return same && !reached(l).length && asked(l) === asked(b);
				const shown = new Set(l.result.rows.map(rowKey));
				return keys.every((k) => shown.has(k));
			};
			return (
				(CONTEXT_READS.has(b.operation) && blocks.some((l) => l.kind !== "text" && l.sequence > b.sequence)) ||
				later.some((l) => strings(inputs.get(l.sequence)).some((s) => ids.has(s))) ||
				later.some(again)
			);
		}),
	);
	return blocks.filter((b) => b.kind !== "result" || !hidden.has(b));
}

export function withoutOldLine(blocks: Block[], standing: (proposalId: string) => Standing): Block[] {
	const cards = blocks.flatMap((b) => (b.kind === "review" ? [standing(b.proposalId)] : []));
	if (cards.includes("waiting") || !cards.some((s) => s === "approved" || s === "canceled")) return blocks;
	const last = blocks.findLastIndex((b) => b.kind === "review");
	return blocks.filter((b, n) => n < last || b.kind !== "text");
}

export const standingIn = (
	standings: Readonly<Record<string, Standing>>,
	reviews: State["reviews"],
	proposalId: string,
): Standing => {
	const review = reviews[proposalId];
	return standings[proposalId] ?? (review === null ? "closed" : review ? standingOf(review) : "waiting");
};

export function turnsOf(events: readonly ConversationEvent[], live: Readonly<Record<string, string>> = {}): Turn[] {
	const turns = new Map<string, Turn>();
	const inputs = new Map<number, unknown>();
	for (const e of events) {
		const id = e.turnId ?? `event-${e.sequence}`;
		let turn = turns.get(id);
		if (!turn) turns.set(id, (turn = { id, ask: null, blocks: [], end: null }));
		switch (e.kind) {
			case "user_message":
				turn.ask = {
					sequence: e.sequence,
					text: e.body.text,
					retried: e.body.retryOf !== undefined,
					attachments: e.body.attachments ?? [],
				};
				break;
			case "assistant_text": {
				const last = turn.blocks.at(-1);
				const withheld = e.body.withheld === true;
				if (last?.kind === "text" && last.withheld === withheld) last.text += e.body.text;
				else turn.blocks.push({ kind: "text", sequence: e.sequence, text: e.body.text, withheld });
				break;
			}
			case "tool_result":
				if (UNSHOWN.has(e.body.operation)) break;
				if (e.body.operation === "tasks.followUpCoverage" && e.body.result.facts?.guestGaps === 0) break;
				if (e.body.result.proposalId)
					turn.blocks.push({
						kind: "review",
						sequence: e.sequence,
						proposalId: e.body.result.proposalId,
						target: e.body.result.rows[0]?.label ?? null,
					});
				else {
					inputs.set(e.sequence, e.body.input);
					turn.blocks.push({
						kind: "result",
						sequence: e.sequence,
						operation: e.body.operation,
						input: e.body.input,
						result: e.body.result,
						originalTotal: e.body.originalTotal ?? null,
					});
				}
				break;
			case "status":
				turn.end = { state: e.body.state, reason: e.body.reason, error: e.body.error ?? null };
				break;
		}
	}
	for (const turn of turns.values()) turn.blocks = answering(firstTimeFollowUps(turn), inputs);
	for (const turn of turns.values()) {
		const streamed = live[turn.id];
		if (!streamed || turn.end) continue;
		if (turn.blocks.some((b) => b.kind === "text" && b.withheld)) continue;
		let saved = 0;
		for (const e of events) if (e.turnId === turn.id && e.kind === "assistant_text") saved += e.body.text.length;
		const tail = streamed.slice(saved);
		if (!tail) continue;
		const last = turn.blocks.at(-1);
		if (last?.kind === "text" && !last.withheld) last.text += tail;
		else
			turn.blocks.push({ kind: "text", sequence: (events.at(-1)?.sequence ?? 0) + 0.5, text: tail, withheld: false });
	}
	for (const turn of turns.values()) {
		turn.blocks = guestCoverage(turn);
		for (const block of turn.blocks) if (block.kind === "text" && block.withheld) block.text = "";
	}
	return [...turns.values()];
}

export const answerText = (turn: Turn) =>
	plainText(
		turn.blocks
			.filter((b) => b.kind === "text" && !b.withheld)
			.map((b) => (b as { text: string }).text)
			.join(""),
	).trim();

export function retryable(state: State, turns: readonly Turn[]) {
	const last = turns.at(-1);
	if (!last?.end || state.activeTurnId || last.end.state === "completed") return false;
	return last.end.error?.retry !== "never";
}

export const NOT_AVAILABLE = "Evry isn't available yet";
export type Notice = { tone: "neutral" | "error"; title: string; text: string };

export function endNotice(end: TurnEnd | null): Notice | null {
	if (!end || end.state === "completed") return null;
	if (end.state === "stopped")
		switch (end.reason) {
			case "cancelled":
				return {
					tone: "neutral",
					title: "You stopped this answer",
					text: "What Evry read before you stopped stays here.",
				};
			case "tool_budget":
				return {
					tone: "neutral",
					title: "Evry reached its read limit",
					text: "One answer can use up to 24 reads. Ask a narrower question, or try again.",
				};
			case "wall_time":
				return {
					tone: "neutral",
					title: "This answer took too long",
					text: "Evry stops an answer after 3 minutes. Try again, or ask a narrower question.",
				};
			default:
				return {
					tone: "neutral",
					title: "This answer reached its length limit",
					text: "Ask a narrower question, or try again.",
				};
		}
	switch (end.error?.code) {
		case "model_unavailable":
			return {
				tone: "neutral",
				title: "Evry can't answer yet",
				text: "Evry's AI model is not turned on yet. Your message is saved, so you can try again later.",
			};
		case "evry_unavailable":
			return {
				tone: "neutral",
				title: NOT_AVAILABLE,
				text: "Nothing was read or changed. Your message is saved.",
			};
		case "model_paused":
			return {
				tone: "neutral",
				title: "Evry is paused",
				text: "Evry stopped before it read or changed anything. Your message is saved, so you can try again later.",
			};
		case "source_unavailable":
			return {
				tone: "error",
				title: "Evry could not read a record",
				text: "A record Evry needed was not available. Nothing was changed. Try again.",
			};
		case "not_assigned":
		case "owner_ineligible":
		case "assignee_ineligible":
			return {
				tone: "error",
				title: "Evry can't prepare this change",
				text: `${TASK_REFUSAL[end.error.code]} Nothing was changed.`,
			};
		case "access_denied":
		case "not_found":
			return {
				tone: "error",
				title: "Your access changed",
				text: "Evry stopped because your seat no longer allows this. Nothing was changed.",
			};
		default:
			return {
				tone: "error",
				title: "Evry stopped before it finished",
				text: "Nothing was changed. Try again.",
			};
	}
}

export const TASK_REFUSAL = {
	not_assigned: "You can only change tasks assigned to you.",
	owner_ineligible: "That person can't own follow-ups.",
	assignee_ineligible: "That person has no seat that can hold tasks.",
} as const satisfies Partial<Record<ErrorCode, string>>;

function startNotice(code: ErrorCode | undefined, churchName: string | null): string {
	switch (code) {
		case "access_denied":
			return `You don't have access to Evry for ${churchName?.trim() || "this church"} yet. Ask whoever manages your church's Everyfield account to add you.`;
		case "invalid_input":
			return "Evry couldn't start a new conversation. Please try again.";
		case "evry_unavailable":
			return `${NOT_AVAILABLE}, so nothing was saved. Your message is still here.`;
		case "model_paused":
			return "Evry is paused for now, so no conversation was started and nothing was saved. Your message is still here. Send it again later.";
		case "question_limit":
			return QUESTION_LIMIT;
		default:
			return "Evry can't start a new conversation right now. Please try again in a moment.";
	}
}

export function sendNotice(send: Send, churchName: string | null = null): string | null {
	if (send.state === "sending") return null;
	if (send.state === "unconfirmed") return "Not confirmed. Check your connection, then send it again.";
	if (send.state === "unstarted") return startNotice(send.error?.code, churchName);
	switch (send.error?.code) {
		case "run_active":
			return "Not sent. Evry is still answering your last message. Stop it or wait, then send again.";
		case "invalid_input":
			return "Not sent. A message can have up to 8,000 characters.";
		case "evry_unavailable":
			return `Not sent. ${NOT_AVAILABLE}, so nothing was saved. Your message is still here.`;
		case "model_paused":
			return "Not sent. Evry is paused for now, so nothing was saved. Your message is still here. Send it again later.";
		case "access_denied":
		case "not_found":
			return "Not sent. You no longer have access to this conversation.";
		case "discovery_read_only":
			return `Not sent. ${DISCOVERY_READ_ONLY}`;
		case "question_limit":
			return QUESTION_LIMIT;
		default:
			return "Not sent. Send it again.";
	}
}

export const QUESTION_LIMIT =
	"You've reached today's Evry questions. They'll be back tomorrow. Everything else in Discovery stays open.";
export const DISCOVERY_READ_ONLY = "This chat stays in Discovery, so it is read-only. Start a new chat to ask Evry.";
export const DISCOVERY_STAYS = {
	title: "This chat stays in Discovery",
	text: "It's read-only, and you can still read it in History. Start a new chat to ask Evry about your church.",
};

export const churchChanged = (send: Send) => send.state === "refused" && send.error?.code === "church_changed";

export const resendable = (send: Send) =>
	send.state === "unconfirmed" ||
	(send.state === "unstarted" && send.error?.code !== "question_limit") ||
	(send.state === "refused" && send.error?.retry !== "never");

const PERSON_PAGE = /^\/people\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;
const MEETING_PAGE = /^\/meetings\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;
const ARTICLE_PAGE = /^\/wiki\/(.+?)\/?$/;

export function pageReferences(pathname: string | null, inPlant: boolean): Reference[] {
	if (pathname && /^\/network\/plants\/[\da-f-]{36}\/?$/i.test(pathname)) return [{ kind: "page", route: pathname }];
	const route = pathname && inPlant ? appPage(pathname)?.route : undefined;
	const page: Reference[] = route ? [{ kind: "page", route }] : [];
	const id = pathname ? PERSON_PAGE.exec(pathname)?.[1] : undefined;
	if (id) return [{ kind: "person", id: id.toLowerCase() }, ...page];
	const meeting = route ? MEETING_PAGE.exec(pathname ?? "")?.[1] : undefined;
	if (meeting) return [...page, { kind: "meeting", id: meeting.toLowerCase() }];
	const path = pathname ? ARTICLE_PAGE.exec(pathname)?.[1] : undefined;
	if (!path || path.endsWith("/edit")) return page;
	try {
		const slug = path.split("/").map(decodeURIComponent).join("/");
		return slug.length <= 300 ? [{ kind: "article", slug }] : [];
	} catch (error) {
		if (error instanceof URIError) return [];
		throw error;
	}
}

export const MAX_MESSAGE = 8_000;
