import "server-only";
import { createHash } from "node:crypto";
import type { Database } from "@everyfield/db/client";
import { isProduction } from "@everyfield/db/deployment";
import { and, desc, eq, gt } from "@everyfield/db/query";
import { dev_outbox } from "@everyfield/db/tables";
import { logFailure } from "../log.ts";
import type { MailEnv } from "../mail-recipients.ts";
import type { MailPayload } from "./mail.ts";

export type OutboxEntry = {
	id: string;
	at: string;
	to: string;
	subject: string;
	headers: Readonly<Record<string, string>>;
};

export const isCaptureId = (id: string): boolean => id.startsWith("capture-");

const captureId = /^capture-[0-9a-f-]{36}$/;

function keyedId(key: string): string {
	const h = createHash("sha256").update(key).digest("hex");
	return `capture-${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

async function record(db: Database, id: string, message: MailPayload, scheduledAt: string | null): Promise<boolean> {
	const inserted = await db
		.insert(dev_outbox)
		.values({
			message_id: id,
			sender: message.from,
			recipient: message.to,
			subject: message.subject,
			html: message.html,
			body_text: message.text,
			headers: message.headers ?? null,
			scheduled_at: scheduledAt === null ? null : new Date(scheduledAt),
		})
		.onConflictDoNothing({ target: dev_outbox.message_id })
		.returning({ id: dev_outbox.message_id });
	return inserted.length > 0;
}

export async function capture(
	db: Database,
	message: MailPayload,
	scheduledAt: string | null,
	key: string,
): Promise<{ id: string; fresh: boolean }> {
	const id = keyedId(key);
	return { id, fresh: await record(db, id, message, scheduledAt) };
}

export async function copySent(
	db: Database,
	env: MailEnv,
	sent: readonly { id: string | null; message: MailPayload }[],
	scheduledAt: string | null,
): Promise<void> {
	if (isProduction(env)) return;
	try {
		for (const { id, message } of sent) if (id !== null) await record(db, id, message, scheduledAt);
	} catch (error) {
		logFailure({ component: "mail", outcome: "outbox_copy_failed" }, error);
	}
}

export async function captured(db: Database, id: string): Promise<boolean> {
	if (!captureId.test(id)) return false;
	const found = await db.select({ id: dev_outbox.id }).from(dev_outbox).where(eq(dev_outbox.message_id, id));
	return found.length > 0;
}

export async function changeCaptured(
	db: Database,
	id: string,
	movedTo: string | null,
): Promise<"done" | "sent" | "unknown"> {
	if (!captureId.test(id)) return "unknown";
	const now = new Date();
	const changed = await db
		.update(dev_outbox)
		.set(movedTo === null ? { cancelled: true } : { scheduled_at: new Date(movedTo) })
		.where(and(eq(dev_outbox.message_id, id), eq(dev_outbox.cancelled, false), gt(dev_outbox.scheduled_at, now)))
		.returning({ id: dev_outbox.id });
	if (changed.length > 0) return "done";
	const [entry] = await db
		.select({ scheduledAt: dev_outbox.scheduled_at, cancelled: dev_outbox.cancelled })
		.from(dev_outbox)
		.where(eq(dev_outbox.message_id, id));
	if (!entry) return "unknown";
	const held = entry.scheduledAt?.getTime() ?? null;
	if (movedTo === null ? entry.cancelled : !entry.cancelled && held === Date.parse(movedTo)) return "done";
	if (entry.cancelled) return "unknown";
	return "sent";
}

export async function listOutbox(db: Database): Promise<OutboxEntry[]> {
	const rows = await db
		.select({
			id: dev_outbox.message_id,
			at: dev_outbox.recorded_at,
			to: dev_outbox.recipient,
			subject: dev_outbox.subject,
			headers: dev_outbox.headers,
		})
		.from(dev_outbox)
		.orderBy(desc(dev_outbox.recorded_at), desc(dev_outbox.message_id));
	return rows.map((row) => ({ ...row, at: row.at.toISOString(), headers: row.headers ?? {} }));
}

export async function outboxHtml(db: Database, id: string): Promise<string | null> {
	const [row] = await db.select({ html: dev_outbox.html }).from(dev_outbox).where(eq(dev_outbox.message_id, id));
	return row?.html ?? null;
}
