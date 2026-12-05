import "server-only";
import { z } from "zod";
import { mailRecipientAllowed, type MailEnv } from "@everyfield/domain/mail-recipients";
import type { Database } from "@everyfield/db/client";
import {
	capture,
	captured,
	copySent,
	isCaptureId,
	type MailTransport,
	type TransportOutcome,
} from "@everyfield/domain/jobs";
import { serverEnv } from "../config.ts";
import { logFailure } from "@everyfield/domain/log";
const accepted = z.object({ id: z.string().min(1).max(128) });
export function createResendTransport(
	apiKey: string,
	outbox: Database,
	request: typeof fetch = fetch,
	env: MailEnv = serverEnv(),
): MailTransport {
	if (!apiKey.trim()) throw Error("mail_provider_unconfigured");
	async function call(path: string, init: RequestInit): Promise<Response> {
		return request(`https://api.resend.com${path}`, {
			...init,
			redirect: "error",
			headers: { ...init.headers, Authorization: `Bearer ${apiKey}` },
		});
	}
	return {
		async send(payload, key, signal): Promise<TransportOutcome> {
			try {
				if (!mailRecipientAllowed(env, payload.to))
					return { kind: "accepted", id: (await capture(outbox, payload, null, key)).id };
				const response = await call("/emails", {
					method: "POST",
					signal,
					headers: { "Content-Type": "application/json", "Idempotency-Key": key },
					body: JSON.stringify(payload),
				});
				if (response.ok) {
					const result = accepted.safeParse(await response.json());
					if (!result.success) return { kind: "unknown" };
					await copySent(outbox, env, [{ id: result.data.id, message: payload }], null);
					return { kind: "accepted", id: result.data.id };
				}
				if (response.status === 429) {
					const value = response.headers.get("retry-after");
					const seconds = value
						? /^\d+$/.test(value)
							? Number(value)
							: Math.max(0, (Date.parse(value) - Date.now()) / 1000)
						: NaN;
					return {
						kind: "refused",
						retryable: true,
						retryAfterSeconds: Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined,
					};
				}
				if ([400, 401, 403, 422].includes(response.status)) return { kind: "refused", retryable: false };
				return { kind: "unknown" };
			} catch (error) {
				logFailure({ component: "resend", outcome: "send_failed" }, error);
				return { kind: "unknown" };
			}
		},
		async lookup(id, signal) {
			if (isCaptureId(id)) return (await captured(outbox, id)) ? { kind: "accepted", id } : { kind: "unknown" };
			try {
				const response = await call(`/emails/${encodeURIComponent(id)}`, { method: "GET", signal });
				if (!response.ok) return { kind: "unknown" };
				const parsed = accepted.safeParse(await response.json());
				return parsed.success && parsed.data.id === id ? { kind: "accepted", id } : { kind: "unknown" };
			} catch (error) {
				logFailure({ component: "resend", outcome: "lookup_failed" }, error);
				return { kind: "unknown" };
			}
		},
	};
}
