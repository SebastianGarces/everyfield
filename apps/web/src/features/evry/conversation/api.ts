import { refusedWith, type Outcome, lost } from "@everyfield/contracts/common";
import type { z } from "zod";
import {
	cancelReply,
	conversation,
	conversationPage,
	errorReply,
	openReply,
	readConversation as readPage,
	stagedAttachment,
	submitted,
	type Attachment,
	type ConversationPage,
	type ProjectedError,
	type Reference,
	type Submitted,
} from "./model.ts";

export type Reply<T> = Outcome<T, ProjectedError["code"], { error: ProjectedError }>;

export async function call<S extends z.ZodType>(
	schema: S,
	path: string,
	init?: { method: "POST"; body: unknown },
): Promise<Reply<z.output<S>>> {
	try {
		const r = await fetch(`/api/evry/${path}`, {
			cache: "no-store",
			...(init
				? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) }
				: {}),
		});
		const json: unknown = await r.json().catch(() => null);
		if (!r.ok) return refusedOrLost(json);
		const parsed = schema.safeParse(json);
		return parsed.success ? { status: "ok", value: parsed.data } : lost;
	} catch {
		return lost;
	}
}

export function refusedOrLost(json: unknown): Exclude<Reply<never>, { status: "ok" }> {
	const failure = errorReply.safeParse(json);
	return failure.success && failure.data.error.outcome === "refused" ? refusedWith(failure.data.error) : lost;
}

export const openLatest = () => call(openReply, "open");
export const readConversation = (id: string, after = 0) => call(readPage, `conversations/${id}?after=${after}`);
export const listConversations = (search: string, page: number): Promise<Reply<ConversationPage>> =>
	call(
		conversationPage,
		`conversations?${new URLSearchParams({ page: String(page), ...(search ? { q: search } : {}) })}`,
	);
export const createConversation = (requestKey: string) =>
	call(conversation, "conversations", { method: "POST", body: { requestKey } });
export const submitTurn = (
	id: string,
	requestKey: string,
	text: string,
	references: Reference[],
	attachments: Attachment[],
): Promise<Reply<Submitted>> =>
	call(submitted, `conversations/${id}/turns`, {
		method: "POST",
		body: { requestKey, text, references, attachments },
	});
export const stageAttachment = (id: string, name: string, byteLength: number) =>
	call(stagedAttachment, `conversations/${id}/attachments`, { method: "POST", body: { name, byteLength } });
export const retryTurn = (id: string, requestKey: string): Promise<Reply<Submitted>> =>
	call(submitted, `conversations/${id}/retry`, { method: "POST", body: { requestKey } });
export const cancelTurn = (id: string) => call(cancelReply, `conversations/${id}/cancel`, { method: "POST", body: {} });

export const streamUrl = (id: string, after: number) => `/api/evry/conversations/${id}/stream?after=${after}`;
