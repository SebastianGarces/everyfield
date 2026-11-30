import { lost, type Outcome } from "@everyfield/contracts/common";
import { importPreview, importReceipt, importUpload } from "@everyfield/contracts/people";
import { z } from "zod";
import type { choicesPayload } from "./model.ts";

export type Answer<T> = Outcome<T, string, { line?: number }>;

const refused = z.object({ status: z.literal("refused"), code: z.string(), line: z.number().optional() });
const answerOf = <T>(value: z.ZodType<T>) =>
	z.discriminatedUnion("status", [z.object({ status: z.literal("ok"), value }), refused]);

export async function call<T>(value: z.ZodType<T>, input: string, init?: RequestInit): Promise<Answer<T>> {
	try {
		const res = await fetch(input, { ...init, cache: "no-store" });
		const parsed = answerOf(value).safeParse(await res.json().catch(() => null));
		return parsed.success ? parsed.data : lost;
	} catch {
		return lost;
	}
}
const post = (body: unknown): RequestInit => ({
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

export async function stage(file: File): Promise<Answer<string>> {
	const signed = await call(importUpload, "/api/people/import/upload", post({ byteLength: file.size }));
	if (signed.status !== "ok") return signed;
	try {
		const res = await fetch(signed.value.url, { method: "PUT", headers: signed.value.headers, body: file });
		return res.ok ? { status: "ok", value: signed.value.uploadId } : lost;
	} catch {
		return lost;
	}
}
export const previewUpload = (uploadId: string) =>
	call(importPreview, "/api/people/import/preview", post({ uploadId }));
export const startImport = (request: {
	requestKey: string;
	uploadId: string;
	fileDigest: string;
	reviewDigest: string;
	choices: ReturnType<typeof choicesPayload>;
}) => call(importReceipt, "/api/people/import", post(request));
export const retryImport = (requestKey: string, uploadId: string | undefined) =>
	call(importReceipt, "/api/people/import/retry", post({ requestKey, uploadId }));
export const readReceipt = (key: string) => call(importReceipt, `/api/people/import?key=${encodeURIComponent(key)}`);
