import { refusedWith, type Outcome, lost } from "@everyfield/contracts/common";
import {
	errorReply,
	type Attachment,
	type Conversation,
	type ProjectedError,
	type ReadConversation,
	type Reference,
} from "./model.ts";

export type Reply<T> = Outcome<T, ProjectedError["code"], { error: ProjectedError }>;

export async function call<T>(path: string, init?: { method: "POST"; body: unknown }): Promise<Reply<T>> {
	try {
		const r = await fetch(`/api/evry/${path}`, {
			cache: "no-store",
			...(init
				? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(init.body) }
				: {}),
		});
		const json: unknown = await r.json().catch(() => null);
		if (r.ok && json) return { status: "ok", value: json as T };
		return refusedOrLost(json);
	} catch {
		return lost;
	}
}

export function refusedOrLost(json: unknown): Exclude<Reply<never>, { status: "ok" }> {
	const failure = errorReply.safeParse(json);
	return failure.success && failure.data.error.outcome === "refused" ? refusedWith(failure.data.error) : lost;
}

export type Submitted = { turnId: string; sequence: number; replayed: boolean };
export type ConversationPage = { items: Conversation[]; total: number; page: number; next: number | null };

export const openLatest = () =>
	call<(ReadConversation | { conversation: null }) & { pipeline?: boolean; churchName?: string | null }>("open");
export const readConversation = (id: string, after = 0) => call<ReadConversation>(`conversations/${id}?after=${after}`);
export const listConversations = (search: string, page: number) =>
	call<ConversationPage>(
		`conversations?${new URLSearchParams({ page: String(page), ...(search ? { q: search } : {}) })}`,
	);
export const createConversation = (requestKey: string) =>
	call<Conversation>("conversations", { method: "POST", body: { requestKey } });
export const submitTurn = (
	id: string,
	requestKey: string,
	text: string,
	references: Reference[],
	attachments: Attachment[],
) =>
	call<Submitted>(`conversations/${id}/turns`, { method: "POST", body: { requestKey, text, references, attachments } });
export const stageAttachment = (id: string, name: string, byteLength: number) =>
	call<{ attachment: Attachment; upload: { url: string; headers: Record<string, string> } }>(
		`conversations/${id}/attachments`,
		{ method: "POST", body: { name, byteLength } },
	);
export const retryTurn = (id: string, requestKey: string) =>
	call<Submitted>(`conversations/${id}/retry`, { method: "POST", body: { requestKey } });
export const cancelTurn = (id: string) =>
	call<{ cancelled: boolean; turnId: string | null }>(`conversations/${id}/cancel`, { method: "POST", body: {} });

export const streamUrl = (id: string, after: number) => `/api/evry/conversations/${id}/stream?after=${after}`;
