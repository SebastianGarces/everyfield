import { accountId, requestIdentity, sameOwner, sessionId, type Owner } from "@everyfield/contracts/common";
import { pendingEmailChange, settingsError, type PendingEmailChange } from "@everyfield/contracts/settings";
import type { SettingsContext, SettingsReply } from "@everyfield/contracts/settings/server";
import type { Database } from "@everyfield/db/client";
import { eq, sql, type SQL } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import "server-only";
import { z } from "zod";
import { boundWrite, currentActor, currentWriteAllowed, RequestActor, type WriteTx } from "../access/session.ts";
import {
	auditSavepoint,
	auditTransaction,
	declareWrite,
	finishAudit,
	lockedWrite,
	nativeWrite,
	prepareWrite,
} from "../operations/writes.ts";
import { defineRefusals, type Deny } from "../operations/refusals.ts";
import { canonical, hash } from "../operations/canonical.ts";
import { appendEvent } from "../organizations/core.ts";
export { appendEvent, canonical, sameOwner };
export type Tx = WriteTx;
export type Context = SettingsContext;
export type WriteContext = SettingsContext;
export const now = sql<Date>`clock_timestamp()`.mapWith((v: string) => new Date(v));
export { hash };
export const pendingEmailColumn = (accountId: SQL) =>
	sql<unknown>`(SELECT json_build_object('requestId',p.id,'email',p.proposed_email) FROM identity_proof p WHERE p.account_id=${accountId} AND p.purpose='email_change' AND p.superseded_at IS NULL AND p.consumed_at IS NULL AND p.expires_at>clock_timestamp())`;
export const pendingEmailOf = (row: unknown): PendingEmailChange | null => pendingEmailChange.nullable().parse(row);
const refusals = defineRefusals(settingsError, { writeUnavailable: "unavailable" });
export const { Refusal } = refusals;
export const deny: Deny<typeof settingsError> = refusals.deny;
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
	const r = schema.safeParse(input);
	if (!r.success) deny("invalid_input");
	return r.data;
}
export function revision(expected: string, actual: string) {
	if (expected !== actual) deny("conflict");
}
export async function reply<T>(tx: Tx, body: (tx: Tx) => Promise<T>): Promise<SettingsReply<T>> {
	if (boundWrite(tx)) return { status: "ok", value: await body(tx) };
	return recover(async () => ({ status: "ok", value: await auditSavepoint(tx, body) }));
}
export async function recover<T>(body: () => Promise<SettingsReply<T>>): Promise<SettingsReply<T>> {
	try {
		return await body();
	} catch (error) {
		return refusals.refusalOf(error);
	}
}
export async function principalOf(tx: Pick<Tx, "execute">, session: string) {
	const raw = await tx.execute(sql`SELECT * FROM invitation_identity(${sessionId.parse(session)})`);
	const p = z
		.object({ account_id: accountId, display_name: z.string(), email: z.string(), verified: z.boolean() })
		.safeParse(raw.rows[0]);
	if (!p.success || !p.data.verified) deny("unavailable");
	return p.data;
}
export async function actor(tx: Tx, ctx: Context, use: "read" | "command" | "preview" = "read") {
	const bound = await lockedWrite(tx);
	if (
		bound &&
		bound.authority.session === ctx.session &&
		bound.selected.id === ctx.selected.id &&
		bound.selected.kind === ctx.selected.kind
	) {
		if (use !== "command" && !(await currentWriteAllowed(tx, bound.actor.accountId, ctx.selected))) deny("unavailable");
		return {
			identity: bound.actor,
			account: bound.account,
			principal: bound.principal,
			plant: bound.plant,
			organization: bound.organization,
			setup: bound.setup,
		};
	}

	if (use !== "read") {
		const locked = await RequestActor.claimWrite(tx, ctx.session, ctx.selected);
		if (!locked) deny("unavailable");
		if (use === "preview" && !(await currentWriteAllowed(tx, locked.actor.accountId, ctx.selected)))
			deny("unavailable");
		return { ...locked, identity: locked.actor };
	}

	const p = await principalOf(tx, ctx.session);

	const a = await currentActor(tx, ctx.session, ctx.selected);
	if (a.status !== "active") deny("unavailable");
	const [account] = await tx.select().from(t.account).where(eq(t.account.id, a.accountId));
	if (!account) deny("unavailable");
	return { identity: a, account, principal: p, plant: null, organization: null, setup: null };
}
export async function self(tx: Tx, ctx: Context, use: "read" | "command" | "preview" = "command") {
	const a = await actor(tx, ctx, use);
	if (ctx.selected.kind !== "account" || ctx.selected.id !== a.account.id) deny("unavailable");
	return a;
}

export async function plantAdmin(tx: Tx, ctx: Context, plant: Owner, use: "read" | "command" | "preview" = "read") {
	const a = await actor(tx, ctx, use);
	if (
		!sameOwner(ctx.selected, plant) ||
		ctx.selected.kind !== "plant" ||
		a.identity.context.kind !== "seat" ||
		a.identity.context.role === "member"
	)
		deny("unavailable");
	if (a.plant) return { ...a, plant: a.plant };
	const [row] = await tx.select().from(t.plant).where(eq(t.plant.id, plant.id));
	if (!row) deny("unavailable");
	return { ...a, plant: row };
}
export type Command = { requestKey: string; expectedRevision: string; input: unknown };
export type SettingsWrite =
	| "account.finalizeAvatar"
	| "account.removeAvatar"
	| "account.requestDeletion"
	| "account.setPersonalTimezone"
	| "churches.requestWorkspaceDeletion"
	| "organizations.requestDeletion"
	| "plant.setDigestSchedule"
	| "plant.setTimezone"
	| "plant.updateProfile"
	| "settings.saveChurch"
	| "settings.setLeadPlanter"
	| "settings.saveSection";
export async function begin(tx: Tx, ctx: WriteContext, actorId: string, name: SettingsWrite, q: Command) {
	const identity = requestIdentity.parse({
		owner: ctx.selected,
		actorId,
		operation: name,
		requestKey: q.requestKey,
		digest: hash(q),
	});
	const claim = await prepareWrite(tx, identity);
	if (claim.kind === "unavailable") deny("unavailable");
	if (claim.kind === "conflict") deny("conflict");

	if (claim.kind === "replay") {
		return { kind: "replay" as const, value: claim.value };
	}
	return { kind: "new" as const, id: claim.id, identity, writes: claim.writes, events: claim.events };
}
export type NewCommand = Extract<Awaited<ReturnType<typeof begin>>, { kind: "new" }>;
export async function finish<T>(tx: Tx, c: NewCommand, schema: z.ZodType<T>, body: () => unknown) {
	const value = schema.parse(body());
	await finishAudit(tx, c, c.identity, value);
	return value;
}
export function auditChange(
	c: NewCommand,
	id: string,
	section: string,
	before: Record<string, unknown>,
	after: Record<string, unknown>,
) {
	const entry = c.events.find((e) => e.id === id);
	if (!entry) throw Error("missing_audit_entry");
	const changed = Object.keys(after).filter((k) => canonical(before[k] ?? null) !== canonical(after[k] ?? null));
	entry.metadata = { section, diff: Object.fromEntries(changed.map((k) => [k, true])) };
}
export const preference = (a: typeof t.account.$inferSelect) =>
	a.personal_timezone === null
		? { status: "unconfirmed" as const }
		: { status: "confirmed" as const, timeZone: a.personal_timezone, revision: a.personal_timezone_revision };
export const calendarSeat = (account: SQL) =>
	sql<boolean>`coalesce((SELECT e.kind='plant' AND NOT EXISTS(SELECT FROM (SELECT 1 FROM lifecycle_witness h WHERE h.kind='plant' AND h.opaque_subject_id=e.id AND h.state<>'cancelled' LIMIT 1 FOR SHARE) x)
 FROM (SELECT p.id, n.kind FROM seat s JOIN plant p ON p.id=s.plant_id JOIN tenant n ON n.id=p.id WHERE s.account_id=${account} AND s.ended_at IS NULL AND s.role IN ('owner','admin') LIMIT 1 FOR SHARE OF p) e), false)`;
export async function calendarEligible(tx: Tx, id: string) {
	const read = await tx.execute(sql`SELECT ${calendarSeat(sql`${id}::uuid`)} AS eligible`);
	return z.object({ eligible: z.boolean() }).parse(read.rows[0]).eligible;
}

export async function withSettingsWrite<T>(
	db: Database,
	authority: RequestActor | undefined,
	context: WriteContext,
	body: (tx: Tx) => Promise<SettingsReply<T>>,
): Promise<SettingsReply<T>> {
	const run = async (tx: Tx) => {
		await declareWrite(tx, "established");
		const result = await body(tx);
		if (result.status === "refused") throw new Refusal(result.error.code);
		return result;
	};
	return recover(() => (authority ? nativeWrite(db, authority, context.selected, run) : auditTransaction(db, run)));
}
