import { appPage } from "@everyfield/contracts/wiki";
import { z } from "zod";
import { plainText } from "../../../components/markdown.ts";
import type { Review } from "../review/model.ts";

type ContextKind = "account" | "plant" | "sending_church" | "sending_network";

export type Conversation = {
	id: string;
	title: string;
	context: ContextKind;
	lastSequence: number;
	activeTurnId: string | null;
	updatedAt: string;
	discovery: boolean;
};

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
	"offer_answered",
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

export type Reference =
	| { kind: "person" | "photo" | "meeting"; id: string }
	| { kind: "article"; slug: string }
	| { kind: "page"; route: string };
export type SourceRow = {
	kind:
		| "person"
		| "retired_person"
		| "household"
		| "tag"
		| "skill"
		| "activity"
		| "file"
		| "import"
		| "message"
		| "record"
		| "merge"
		| "correction"
		| "notice"
		| "setting"
		| "digest"
		| "team"
		| "role"
		| "training"
		| "meeting"
		| "responsibility"
		| "template"
		| "task"
		| "tally"
		| "history"
		| "follow_up"
		| "contact"
		| "account"
		| "phase"
		| "criterion"
		| "signal"
		| "venue"
		| "item"
		| "seat"
		| "invitation"
		| "connection"
		| "step"
		| "relationship"
		| "stage"
		| "milestone"
		| "date"
		| "article"
		| "document";
	id: string;
	label: string;
	fields: Record<string, unknown>;
};
export type SourceResult = {
	operation: string;
	status: "available" | "not_found";
	rows: SourceRow[];
	total: number | null;
	page: number;
	next: number | null;
	completeness: "complete" | "partial";
	exclusions: string[];
	facts?: Record<string, unknown>;
	withheldRows?: number;
	proposalId?: string;
};

type StopReason =
	| "completed"
	| "policy_boundary"
	| "tool_budget"
	| "input_budget"
	| "output_budget"
	| "wall_time"
	| "cancelled"
	| "failed";

type Saved<K extends string, B> = { sequence: number; turnId: string | null; kind: K; body: B; createdAt: string };
export type ConversationEvent =
	| Saved<"user_message", { text: string; references?: Reference[]; attachments?: Attachment[]; retryOf?: number }>
	| Saved<"assistant_text", { text: string; withheld?: boolean }>
	| Saved<"tool_result", { operation: string; result: SourceResult; originalTotal?: number | null }>
	| Saved<
			"status",
			{ state: "completed" | "stopped" | "failed"; reason: StopReason; error?: ProjectedError; withheld?: boolean }
	  >;

export type Attachment = { id: string; name: string };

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
};

export const EMPTY: State = {
	conversation: null,
	events: [],
	activeTurnId: null,
	stopping: false,
	sends: [],
	live: {},
	reviews: {},
};

export const UNSHOWN = new Set(["evry.readDraft", "evry.updateDraft", "evry.readReview"]);

export function mergeLive(state: State, turnId: string, offset: number, text: string): State {
	const have = state.live[turnId] ?? "";
	if (offset > have.length || offset + text.length <= have.length) return state;
	return { ...state, live: { ...state.live, [turnId]: have + text.slice(have.length - offset) } };
}

export type ReadConversation = {
	conversation: Conversation;
	run: { turnId: string; state: "running" | "lost" } | null;
	events: ConversationEvent[];
	reviews: Record<string, Review | null>;
	more: boolean;
};

export function opened(read: ReadConversation): State {
	return {
		...merge({ ...EMPTY, conversation: read.conversation }, read.events),
		activeTurnId: read.run?.turnId ?? null,
		reviews: read.reviews,
	};
}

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
	| { kind: "result"; sequence: number; operation: string; result: SourceResult; originalTotal: number | null }
	| { kind: "review"; sequence: number; proposalId: string; target: string | null };

export type TurnEnd = { state: "completed" | "stopped" | "failed"; reason: StopReason; error: ProjectedError | null };

export type Turn = {
	id: string;
	ask: { sequence: number; text: string; retried: boolean; attachments: Attachment[] } | null;
	blocks: Block[];
	end: TurnEnd | null;
};

export function turnsOf(events: readonly ConversationEvent[], live: Readonly<Record<string, string>> = {}): Turn[] {
	const turns = new Map<string, Turn>();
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
				if (e.body.result.proposalId)
					turn.blocks.push({
						kind: "review",
						sequence: e.sequence,
						proposalId: e.body.result.proposalId,
						target: e.body.result.rows[0]?.label ?? null,
					});
				else
					turn.blocks.push({
						kind: "result",
						sequence: e.sequence,
						operation: e.body.operation,
						result: e.body.result,
						originalTotal: e.body.originalTotal ?? null,
					});
				break;
			case "status":
				turn.end = { state: e.body.state, reason: e.body.reason, error: e.body.error ?? null };
				break;
		}
	}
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
	for (const turn of turns.values())
		for (const block of turn.blocks) if (block.kind === "text" && block.withheld) block.text = "";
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
