import type { SourceResult } from "../../../packages/evry/src/catalog/types.ts";
import { EvryRefusal, projectError } from "../../../packages/evry/src/context/errors.ts";
import type {
	cancelTurn,
	Conversation,
	listConversations,
	readConversation,
	Submitted,
} from "../../../packages/evry/src/conversations/store.ts";
import type { stageAttachment } from "../../../packages/evry/src/attachments/store.ts";
import type { ShownProposal } from "../../../packages/evry/src/proposals/mail-delay.ts";

export const wire = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

export const CONVERSATION_ID = "11111111-1111-4111-8111-111111111111";
export const TURN_ID = "22222222-2222-4222-8222-222222222222";
const PERSON_ID = "33333333-3333-4333-8333-333333333333";
const ATTACHMENT_ID = "44444444-4444-4444-8444-444444444444";
const PROPOSAL = {
	update: "55555555-5555-4555-8555-555555555555",
	import: "66666666-6666-4666-8666-666666666666",
	mail: "77777777-7777-4777-8777-777777777777",
	invite: "88888888-8888-4888-8888-888888888888",
	withheld: "99999999-9999-4999-8999-999999999999",
};
const AT = new Date("2026-11-30T15:00:00.000Z");
const LATER = new Date("2026-11-30T15:15:00.000Z");

export const conversation: Conversation = {
	id: CONVERSATION_ID,
	title: "Who is new this week?",
	context: "plant",
	lastSequence: 6,
	activeTurnId: null,
	updatedAt: AT,
	discovery: false,
};

const asked = {
	text: "Change Maria's city to Dallas",
	references: [
		{ kind: "person", id: PERSON_ID },
		{ kind: "article", slug: "welcome-guests" },
		{ kind: "page", route: "/people" },
	],
	attachments: [{ id: ATTACHMENT_ID, name: "roster.csv" }],
};
const retried = { text: "Try again", references: [], attachments: [], retryOf: 1 };
const found: SourceResult & { withheldRows?: number } = {
	operation: "people.listPeople",
	status: "available",
	rows: [
		{ kind: "person", id: PERSON_ID, label: "Maria Lopez", fields: { city: "Austin", stage: "guest", active: true } },
		{ kind: "household", id: ATTACHMENT_ID, label: "Lopez household", fields: { members: 3, head: null } },
	],
	total: null,
	page: 1,
	next: 2,
	completeness: "partial",
	exclusions: ["retired people"],
	facts: { matched: 4 },
	withheldRows: 1,
};
const proposed = {
	operation: "evry.prepareProposal",
	status: "available",
	rows: [{ kind: "plant", id: CONVERSATION_ID, label: "Grace Austin", fields: {} }],
	total: 1,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: [],
	proposalId: PROPOSAL.update,
};

export const events = [
	{ sequence: 1, turnId: TURN_ID, kind: "user_message", body: asked, createdAt: AT },
	{ sequence: 2, turnId: TURN_ID, kind: "assistant_text", body: { text: "Maria lives in Austin." }, createdAt: AT },
	{
		sequence: 3,
		turnId: TURN_ID,
		kind: "tool_result",
		body: { operation: "people.listPeople", input: { query: "Maria" }, result: found },
		createdAt: AT,
	},
	{
		sequence: 4,
		turnId: TURN_ID,
		kind: "tool_result",
		body: {
			operation: "evry.prepareProposal",
			input: { operation: "people.updatePerson" },
			result: proposed,
			originalTotal: 12,
		},
		createdAt: AT,
	},
	{
		sequence: 5,
		turnId: TURN_ID,
		kind: "status",
		body: {
			state: "completed",
			reason: "completed",
			text: "Maria lives in Austin.",
			usage: { inputTokens: 1200, outputTokens: 80, toolCalls: 2 },
		},
		createdAt: AT,
	},
	{ sequence: 6, turnId: TURN_ID, kind: "user_message", body: retried, createdAt: LATER },
	{ sequence: 7, turnId: TURN_ID, kind: "assistant_text", body: { text: "", withheld: true }, createdAt: LATER },
	{
		sequence: 8,
		turnId: TURN_ID,
		kind: "status",
		body: {
			state: "failed",
			reason: "failed",
			text: "",
			error: projectError(new EvryRefusal("interrupted")),
			withheld: true,
		},
		createdAt: LATER,
	},
] satisfies Awaited<ReturnType<typeof readConversation>>["events"];

const base = {
	id: PROPOSAL.update,
	conversationId: CONVERSATION_ID,
	operation: "people.updatePerson",
	revision: 2,
	digest: "d1",
	expiresAt: LATER,
	approvedAt: null,
	status: "pending",
	review: {
		target: { kind: "person", id: PERSON_ID, label: "Maria Lopez", href: `/people/${PERSON_ID}` },
		changes: [{ field: "city", before: "Austin", after: "Dallas" }],
		people: [
			{ id: PERSON_ID, label: "Maria Lopez", changes: [{ field: "city", before: "Austin", after: "Dallas" }] },
			{ id: ATTACHMENT_ID, label: "Ana Lopez", changes: [], unchanged: "Already lives in Dallas" },
		],
		earlier: [{ field: "city", before: "Austin", after: "Houston" }],
		notes: ["Maria's household moves with her."],
	},
	outcome: null,
	executing: false,
	stale: null,
	receipt: null,
	now: AT,
} satisfies ShownProposal;
const pending = { ...base, closed: true } satisfies ShownProposal;
const imported = {
	...base,
	id: PROPOSAL.import,
	operation: "people.executeBulkImport",
	approvedAt: AT,
	status: "approved",
	review: {
		target: null,
		changes: [],
		rows: [
			{ row: 2, outcome: "create", label: "Ana Lopez", reason: null },
			{ row: 3, outcome: "skip", label: null, reason: "Duplicate email" },
		],
		private: true,
	},
	outcome: "completed",
	receipt: {
		receiptId: ATTACHMENT_ID,
		revision: "1",
		import: {
			status: "partial",
			counts: { created: 1, skipped: 1, failed: 1, remaining: 0 },
			failed: [{ row: 4, reason: "Missing name" }],
		},
		people: [
			{ id: PERSON_ID, label: "Maria Lopez", outcome: "changed" },
			{ id: ATTACHMENT_ID, label: "Ana Lopez", outcome: "unchanged", reason: "Already current" },
		],
		current: [{ id: PERSON_ID, label: "Maria Lopez", value: "Dallas" }],
	},
} satisfies ShownProposal;
const mailed = {
	...base,
	id: PROPOSAL.mail,
	operation: "communication.sendReviewed",
	approvedAt: AT,
	status: "approved",
	review: {
		target: { kind: "message", id: ATTACHMENT_ID, label: "Welcome" },
		changes: [],
		refusal: "Two people have no email address.",
	},
	outcome: "completed",
	receipt: {
		receiptId: ATTACHMENT_ID,
		revision: "3",
		code: "sent",
		report: { kind: "send", confirmation: "not_confirmed", accepted: 3, refused: 0, unknown: 1, leftOut: 2 },
		reached: true,
	},
} satisfies ShownProposal;
const invited = {
	...base,
	id: PROPOSAL.invite,
	operation: "seats.invite",
	approvedAt: AT,
	status: "approved",
	review: { target: { kind: "invitation", id: ATTACHMENT_ID, label: "ana@example.test" }, changes: [] },
	outcome: "completed",
	receipt: { receiptId: ATTACHMENT_ID, revision: "1", own: true },
	mailDelayed: true,
} satisfies ShownProposal;
const withheld = {
	...base,
	id: PROPOSAL.withheld,
	operation: "tasks.complete",
	review: { target: null, changes: [], withheld: true },
	status: "expired",
	stale: "message",
} satisfies ShownProposal;
export const reviews = { pending, imported, mailed, invited, withheld };

export const readPage = {
	conversation,
	run: null,
	events,
	reviews: {
		[PROPOSAL.update]: reviews.pending,
		[PROPOSAL.import]: reviews.imported,
		[PROPOSAL.withheld]: null,
	},
	more: false,
} satisfies Awaited<ReturnType<typeof readConversation>>;
export const runningPage = {
	...readPage,
	conversation: { ...conversation, activeTurnId: TURN_ID },
	run: { turnId: TURN_ID, state: "running" as const },
	more: true,
};
export const opened = { ...readPage, pipeline: true, churchName: "Grace Austin" };
export const openedEmpty = { conversation: null, pipeline: false, churchName: null };

export const conversations = {
	items: [conversation, { ...conversation, id: PERSON_ID, title: "Discovery", context: "account", discovery: true }],
	total: 30,
	page: 1,
	next: 2,
} satisfies Awaited<ReturnType<typeof listConversations>>;

export const submitted: Submitted = { turnId: TURN_ID, sequence: 9, replayed: false };
export const staged = {
	attachment: { id: ATTACHMENT_ID, name: "roster.csv" },
	upload: {
		url: "https://storage.example.test/upload?signature=abc",
		headers: { "content-type": "text/csv", "if-none-match": "*", "cache-control": "private, no-store" },
		expiresAt: LATER.toISOString(),
	},
} satisfies Awaited<ReturnType<typeof stageAttachment>>;
export const cancelled = { cancelled: true, turnId: TURN_ID } satisfies Awaited<ReturnType<typeof cancelTurn>>;
