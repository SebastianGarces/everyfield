import type { DraftPreview } from "./draft.ts";
import type { z } from "zod";
import type { EvryActor } from "../context/actor.ts";
import type { MailPort, NativePorts } from "../proposals/types.ts";
import type { WriteTx } from "@everyfield/domain/access";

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
		| "signup_code"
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
	fields: Record<string, string | number | boolean | null>;
};

export type OverviewStep = {
	kind: "step";
	id: string;
	label: string;
	fields: { source: "Overview" } & (
		{ status: "suggested"; href: "/overview#up-next" } | { status: "open"; action: string; href: string }
	);
};

export type RetiredHint = { retiredPath: string; note: string };
export type OverviewActions = { role: "member"; rows: [] } | { role: "admin" | "owner"; rows: OverviewStep[] };

export type SourceResult = {
	retiredHint?: RetiredHint;
	operation: string;
	status: "available" | "not_found";
	rows: SourceRow[];
	total: number | null;
	page: number;
	next: number | null;
	completeness: "complete" | "partial";
	exclusions: string[];
	state?: DraftPreview["state"];
	facts?: Record<string, string | number | boolean | null>;
};

type ToolWording<I> = { description: string; input?: z.ZodType<I> };

export function worded<
	I,
	T extends { description: string; input: z.ZodType<I>; account?: ToolWording<I>; general?: ToolWording<I> },
>(actor: EvryActor, tool: T): T {
	const wording = actor.owner.kind === "account" ? tool.account : !actor.meetingPlanning ? tool.general : undefined;
	return wording ? { ...tool, description: wording.description, input: wording.input ?? tool.input } : tool;
}

export type ReadAdapter<I> = {
	operation: string;
	description: string;
	account?: ToolWording<I>;
	general?: ToolWording<I>;
	input: z.ZodType<I>;
	allowed(actor: EvryActor): boolean;
	load?(input: I, files: ConversationFiles): Promise<unknown>;
	invoke(
		tx: WriteTx,
		actor: EvryActor,
		input: I,
		native: NativePorts | null,
		loaded?: unknown,
		mail?: MailPort | null,
		now?: Date,
	): Promise<SourceResult>;
};

export type ConversationFiles = { read(attachmentId: string): Promise<Uint8Array> };
