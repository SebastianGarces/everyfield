import { accountId, nextRevision, type Owner } from "@everyfield/contracts/common";
import { allows, deletionMachine, fromStates, holds } from "@everyfield/contracts/machines";
import * as q from "@everyfield/contracts/settings";
import * as n from "@everyfield/contracts/settings/native";
import type { DeletionProducer, SettingsContext } from "@everyfield/contracts/settings/server";
import type { Database } from "@everyfield/db/client";
import { alias, and, eq, getTableColumns, inArray, isNull, sql, type SQL, type SQLWrapper } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import { lock as lockSeats } from "../identity/invitation-core.ts";
import { deletionProofDigest, MintedProof } from "../proofs.ts";
import { executeWrites, gatedTransaction } from "../operations/writes.ts";
import {
	actor,
	appendEvent,
	begin,
	deny,
	finish,
	hash,
	now,
	parse,
	plantAdmin,
	reply,
	revision,
	sameOwner,
	self,
	type Tx,
} from "./core.ts";
const requestRecord = z.object({ deletion: n.deletionStatus });
const mintRow = z.object({
	account: z.uuid().nullable(),
	witness: z
		.object({
			id: z.uuid(),
			request_id: z.uuid().nullable(),
			request_revision: z.coerce.string(),
			requester_opaque_id: z.uuid().nullable(),
		})
		.nullable(),
	at: z.coerce.date(),
});
const currentWitness = z.object({
	rooted: z.boolean(),
	blocked: z.boolean(),
	witness: z
		.object({
			id: z.uuid(),
			state: z.enum(deletionMachine.states),
			request_revision: z.coerce.string(),
			witness_checkpoint: z.coerce.string(),
		})
		.nullable(),
});
export type DeletionSubject = z.infer<typeof n.deletionSubject>;
export type DeletionRequest = { subject: DeletionSubject; requestId: string; revision: string };
export type WorkspaceDeletionNotice = {
	kind: "requested" | "cancelled";
	workspace: "plant" | "organization";
	plant: { name: string; timeZone: string };
	requestId: string;
	requester: { accountId: string; name: string };
	cancelUntil: string;
	recipients: { accountId: string; address: string; timeZone: string | null }[];
};
export interface DeletionEffects {
	queue(tx: Tx, input: DeletionRequest & { witnessId: string; eligibleAt: string }): SQLWrapper;
	workspaceNotice(tx: Tx, input: WorkspaceDeletionNotice, writes: SQLWrapper[]): Promise<void>;
}
const audience = z.object({
	account_id: z.uuid(),
	email: z.string(),
	personal_timezone: z.string().nullable(),
	plant_name: z.string(),
	plant_timezone: z.string(),
	requester_name: z.string().nullable(),
});
async function seated(
	tx: Tx,
	kind: WorkspaceDeletionNotice["kind"],
	w: {
		kind: DeletionSubject["kind"];
		opaque_subject_id: string;
		request_id: string | null;
		requester_id: string | null;
		cancel_until: Date | null;
	},
): Promise<WorkspaceDeletionNotice> {
	if (w.kind === "account") deny("unavailable");
	const root = w.kind === "plant" ? sql`plant` : sql`organization`;
	const held = w.kind === "plant" ? sql`s.plant_id` : sql`s.organization_id`;
	const read = await tx.execute(
		sql`SELECT DISTINCT ON (s.account_id) s.account_id, c.email, a.personal_timezone, p.name AS plant_name, p.timezone AS plant_timezone,
 (SELECT i.display_name FROM seat_identity(${w.requester_id}::uuid) i) AS requester_name
 FROM seat s JOIN account a ON a.id=s.account_id JOIN ${root} p ON p.id=${held} CROSS JOIN LATERAL access_account_contact(s.account_id) c
 WHERE ${held}=${w.opaque_subject_id}::uuid AND s.ended_at IS NULL ORDER BY s.account_id`,
	);
	const rows = read.rows.map((r) => audience.parse(r));
	const first = rows[0];
	if (!first || !w.request_id || !w.requester_id || !w.cancel_until) deny("unavailable");
	return {
		kind,
		workspace: w.kind,
		plant: { name: first.plant_name, timeZone: first.plant_timezone },
		requestId: w.request_id,
		requester: { accountId: w.requester_id, name: first.requester_name ?? "The Owner" },
		cancelUntil: w.cancel_until.toISOString(),
		recipients: rows.map((r) => ({ accountId: r.account_id, address: r.email, timeZone: r.personal_timezone })),
	};
}
function status(w: typeof t.lifecycle_witness.$inferSelect): n.DeletionStatus {
	return n.deletionStatus.parse({
		status: w.state,
		subject: { kind: w.kind, id: w.opaque_subject_id },
		requestId: w.request_id,
		revision: w.request_revision,
		requestedAt: w.requested_at?.toISOString(),
		cancelUntil: w.cancel_until?.toISOString(),
		...(w.state === "cancelled" ? { cancelledAt: w.cancelled_at?.toISOString() } : {}),
		...(w.state === "purged"
			? { livePurgedAt: w.live_purged_at?.toISOString(), copyExpiresAt: w.copy_expires_at?.toISOString() }
			: {}),
	});
}
async function lockedWitness(tx: Tx, subject: DeletionSubject) {
	const table = subject.kind === "account" ? t.account : subject.kind === "plant" ? t.plant : t.organization;
	const root = tx
		.$with("purge_root")
		.as(tx.select({ id: table.id }).from(table).where(eq(table.id, subject.id)).for("update"));
	const witness = tx.$with("purge_witness").as(
		tx
			.select(getTableColumns(t.lifecycle_witness))
			.from(t.lifecycle_witness)
			.where(
				and(
					eq(t.lifecycle_witness.kind, subject.kind),
					eq(t.lifecycle_witness.opaque_subject_id, subject.id),
					sql`EXISTS(SELECT FROM ${root})`,
				),
			)
			.for("update"),
	);
	const w = alias(t.lifecycle_witness, "purge_witness");
	const [row] = await tx
		.with(root, witness)
		.select({ witness: w })
		.from(root)
		.leftJoin(witness, sql`true`);
	if (!row) deny("unavailable");
	return row.witness ?? undefined;
}
async function proven(tx: Tx, handle: string, subject: DeletionSubject) {
	const proof = tx.$with("restricted_proof").as(
		tx
			.select(getTableColumns(t.identity_proof))
			.from(t.identity_proof)
			.where(and(eq(t.identity_proof.token_hash, hash(handle)), eq(t.identity_proof.purpose, "deletion_cancel")))
			.for("share"),
	);
	const account = tx
		.$with("restricted_account")
		.as(
			tx
				.select({ id: t.account.id })
				.from(t.account)
				.innerJoin(proof, eq(t.account.id, proof.account_id))
				.for("update", { of: t.account }),
		);
	const table = subject.kind === "organization" ? t.organization : t.plant;
	const root = tx.$with("restricted_root").as(
		tx
			.select({ id: table.id })
			.from(table)
			.where(and(sql`${subject.kind}<>'account'`, eq(table.id, subject.id), sql`EXISTS(SELECT FROM ${account})`))
			.for("update"),
	);
	const witness = tx.$with("restricted_witness").as(
		tx
			.select(getTableColumns(t.lifecycle_witness))
			.from(t.lifecycle_witness)
			.where(
				and(
					eq(t.lifecycle_witness.kind, subject.kind),
					eq(t.lifecycle_witness.opaque_subject_id, subject.id),
					sql`EXISTS(SELECT FROM ${account}) AND (${subject.kind}='account' OR EXISTS(SELECT FROM ${root}))`,
				),
			)
			.for("update"),
	);
	const p = alias(t.identity_proof, "restricted_proof"),
		w = alias(t.lifecycle_witness, "restricted_witness");
	const seat = tx.$with("restricted_seat").as(
		tx
			.select({ id: t.seat.id })
			.from(t.seat)
			.where(
				and(
					sql`${subject.kind}<>'account'`,
					subject.kind === "organization" ? eq(t.seat.organization_id, subject.id) : eq(t.seat.plant_id, subject.id),
					eq(t.seat.role, "owner"),
					isNull(t.seat.ended_at),
					sql`${t.seat.account_id}=(SELECT ${p.account_id} FROM ${proof} JOIN ${witness} ON ${w.requester_opaque_id}=${p.account_id})`,
				),
			)
			.for("share"),
	);
	const [row] = await tx
		.with(proof, account, root, witness, seat)
		.select({ proof: p, witness: w, seat: { id: seat.id }, at: now })
		.from(proof)
		.leftJoin(witness, sql`true`)
		.leftJoin(seat, sql`true`);
	return row;
}
async function restricted(tx: Tx, ctx: n.RestrictedDeletionContext, subject: DeletionSubject, requestId: string) {
	if (ctx.kind !== "restricted_deletion") deny("unavailable");
	if (subject.kind !== "account") await lockSeats(tx, "workspace-seats/" + subject.id);
	const row = await proven(tx, ctx.handle, subject);
	if (!row) deny("proof_invalid");
	const { proof, witness: w, seat, at: clock } = row;
	if (
		!w ||
		w.request_id !== requestId ||
		proof.deletion_subject_id !== w.id ||
		String(proof.request_revision) !== w.request_revision ||
		proof.expires_at <= clock ||
		proof.superseded_at ||
		proof.consumed_at
	)
		deny("proof_invalid");
	if (subject.kind === "account") {
		if (proof.account_id !== subject.id) deny("unavailable");
	} else {
		if (w.requester_opaque_id !== proof.account_id || !seat) deny("unavailable");
	}
	return { w, clock };
}
export function deletionOperations(effects: DeletionEffects): DeletionProducer<Tx> {
	async function request(
		tx: Tx,
		ctx: SettingsContext,
		raw: unknown,
		kind: "account" | "plant" | "organization" | "signup",
	) {
		const plantRequest = kind === "plant" ? parse(q.requestWorkspaceDeletion, raw) : null;
		const organizationRequest = kind === "organization" ? parse(q.requestOrganizationDeletion, raw) : null;
		const v = plantRequest ?? organizationRequest ?? parse(q.requestAccountDeletion, raw);
		const workspace = plantRequest?.input.plant ?? organizationRequest?.input.organization ?? null;
		const a =
			workspace?.kind === "plant"
				? await plantAdmin(tx, ctx, workspace, "command")
				: workspace
					? await organizationOwner(tx, ctx, workspace)
					: kind === "signup"
						? await signup(tx, ctx)
						: await self(tx, ctx);
		const subject: DeletionSubject =
			workspace?.kind === "organization"
				? { kind: "organization", id: workspace.id }
				: (workspace ?? { kind: "account", id: accountId.parse(a.account.id) });
		if (subject.kind !== "account" && (a.identity.context.kind !== "seat" || a.identity.context.role !== "owner"))
			deny("unavailable");
		const event = EVENTS[subject.kind].request;
		const c = await begin(tx, ctx, a.account.id, event, v);
		if (c.kind === "replay") return requestRecord.parse(c.value).deletion;
		const blocked =
			subject.kind === "account"
				? sql`EXISTS(SELECT FROM seat s WHERE s.account_id=${a.account.id}::uuid AND s.role='owner' AND s.ended_at IS NULL AND NOT EXISTS(SELECT FROM lifecycle_witness h WHERE h.kind IN ('plant','organization') AND h.opaque_subject_id=coalesce(s.plant_id,s.organization_id) AND h.state IN ('pending_deletion','purging','purged')))`
				: sql`false`;
		const plant =
			subject.kind === "account"
				? sql``
				: sql`WITH r AS (SELECT id FROM ${subject.kind === "plant" ? sql`plant` : sql`organization`} WHERE id=${subject.id}::uuid FOR UPDATE) `;
		const rooted = subject.kind === "account" ? sql`true` : sql`EXISTS(SELECT FROM r)`;
		const read = await tx.execute(
			sql`${plant}SELECT ${rooted} AS rooted, ${blocked} AS blocked, (SELECT to_jsonb(w) FROM (SELECT id,state,request_revision,witness_checkpoint FROM lifecycle_witness WHERE kind=${subject.kind} AND opaque_subject_id=${subject.id}::uuid AND ${rooted} FOR UPDATE) w) AS witness`,
		);
		const found = currentWitness.parse(read.rows[0]);
		if (!found.rooted) deny("unavailable");
		if (found.blocked) deny("manual_owner_exception_required");
		const current =
			subject.kind === "account"
				? a.account.revision
				: subject.kind === "plant"
					? a.plant?.revision
					: a.organization?.revision;
		if (current === undefined) deny("unavailable");
		revision(v.expectedRevision, current);
		const old = found.witness;
		if (old && !allows(deletionMachine, event, old.state, "pending_deletion", { kind: subject.kind })) deny("conflict");
		const requestedAt = new Date(),
			cancelUntil = new Date(requestedAt.getTime() + 30 * 86400_000),
			requestId = randomUUID(),
			next = old ? nextRevision(old.request_revision) : "1";
		const values = {
			kind: subject.kind,
			opaque_subject_id: subject.id,
			account_id: subject.kind === "account" ? subject.id : null,
			plant_id: subject.kind === "plant" ? subject.id : null,
			organization_id: subject.kind === "organization" ? subject.id : null,
			request_id: requestId,
			requester_id: a.account.id,
			requester_opaque_id: a.account.id,
			request_revision: next,
			requested_at: requestedAt,
			cancel_until: cancelUntil,
			cancelled_at: null,
			cleanup_state: "not_started" as const,
			witness_checkpoint: old ? nextRevision(old.witness_checkpoint) : "1",
		};
		const [w] = old
			? await tx
					.update(t.lifecycle_witness)
					.set({ ...values, state: "pending_deletion" })
					.where(
						and(
							eq(t.lifecycle_witness.id, old.id),
							inArray(
								t.lifecycle_witness.state,
								fromStates(deletionMachine, event, "pending_deletion", { kind: subject.kind }),
							),
						),
					)
					.returning()
			: await tx
					.insert(t.lifecycle_witness)
					.values({ ...values, state: "pending_deletion" })
					.returning();
		if (!w) deny("conflict");
		await tx.execute(sql`SELECT settings_suspend_subject(${w.id}::uuid,${requestId}::uuid)`);
		if (subject.kind !== "account") await effects.workspaceNotice(tx, await seated(tx, "requested", w), c.writes);
		c.writes.push(
			effects.queue(tx, {
				subject,
				requestId,
				revision: next,
				witnessId: w.id,
				eligibleAt: cancelUntil.toISOString(),
			}),
		);
		await appendEvent(tx, c, subject.id, "hide", EVENTS[subject.kind].audit, v.expectedRevision, v.expectedRevision);
		const result = await finish(tx, c, requestRecord, () => ({ deletion: status(w) }));
		return result.deletion;
	}
	async function cancel(tx: Tx, ctx: n.RestrictedDeletionContext, raw: unknown, kind: DeletionSubject["kind"]) {
		const v =
			kind === "account"
				? parse(n.cancelAccountDeletionRequest, raw)
				: kind === "plant"
					? parse(n.cancelWorkspaceDeletionRequest, raw)
					: parse(n.cancelOrganizationDeletionRequest, raw);
		const { w, clock } = await restricted(tx, ctx, v.input.subject, v.input.requestId);
		revision(v.expectedRevision, w.request_revision);
		const event = EVENTS[kind].cancel;
		const witnessed = { kind, beforeDeadline: w.cancel_until !== null && clock < w.cancel_until };
		if (holds(deletionMachine, event, w.state, witnessed)) return status(w);
		if (!allows(deletionMachine, event, w.state, "cancelled", witnessed)) deny("deadline_passed");
		const writes: SQLWrapper[] = [];
		if (kind !== "account") await effects.workspaceNotice(tx, await seated(tx, "cancelled", w), writes);
		await executeWrites(tx, [
			tx
				.update(t.lifecycle_witness)
				.set({
					state: "cancelled",
					cancelled_at: clock,
					witness_checkpoint: sql`${t.lifecycle_witness.witness_checkpoint}+1`,
				})
				.where(
					and(
						eq(t.lifecycle_witness.id, w.id),
						inArray(t.lifecycle_witness.state, fromStates(deletionMachine, event, "cancelled", witnessed)),
					),
				),
			tx
				.insert(t.audit_event)
				.values({
					tenant_id: v.input.subject.id,
					subject_id: w.id,
					actor_id: w.requester_id,
					system_cause: w.requester_id ? null : "deletion_cancellation",
					kind: "restore",
					action: "deletion.cancelled",
					occurred_at: clock,
					recorded_at: clock,
					event_key: w.request_id + "/cancelled",
				})
				.onConflictDoNothing({ target: [t.audit_event.subject_id, t.audit_event.event_key] }),
			...writes,
		]);
		return status({ ...w, state: "cancelled", cancelled_at: clock });
	}
	return {
		requestAccountDeletion: (tx, ctx, v) => reply(tx, (s) => request(s, ctx, v, "account")),
		requestSignupDeletion: (tx, ctx, v) => reply(tx, (s) => request(s, ctx, v, "signup")),
		requestWorkspaceDeletion: (tx, ctx, v) => reply(tx, (s) => request(s, ctx, v, "plant")),
		getAccountDeletionStatus: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(n.getAccountDeletionStatusRequest, raw);
				return status((await restricted(s, ctx, v.subject, v.requestId)).w);
			}),
		getWorkspaceDeletionStatus: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(n.getWorkspaceDeletionStatusRequest, raw);
				return status((await restricted(s, ctx, v.subject, v.requestId)).w);
			}),
		cancelAccountDeletion: (tx, ctx, v) => reply(tx, (s) => cancel(s, ctx, v, "account")),
		cancelWorkspaceDeletion: (tx, ctx, v) => reply(tx, (s) => cancel(s, ctx, v, "plant")),
		requestOrganizationDeletion: (tx, ctx, v) => reply(tx, (s) => request(s, ctx, v, "organization")),
		getOrganizationDeletionStatus: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(n.getOrganizationDeletionStatusRequest, raw);
				return status((await restricted(s, ctx, v.subject, v.requestId)).w);
			}),
		cancelOrganizationDeletion: (tx, ctx, v) => reply(tx, (s) => cancel(s, ctx, v, "organization")),
	};
}
const EVENTS = {
	account: {
		request: "account.requestDeletion",
		cancel: "account.cancelDeletion",
		audit: "account.deletion_requested",
	},
	plant: {
		request: "churches.requestWorkspaceDeletion",
		cancel: "churches.cancelWorkspaceDeletion",
		audit: "plant.deletion_requested",
	},
	organization: {
		request: "organizations.requestDeletion",
		cancel: "organizations.cancelDeletion",
		audit: "organization.deletion_requested",
	},
} as const;
async function organizationOwner(tx: Tx, ctx: SettingsContext, organization: Owner) {
	const a = await actor(tx, ctx, "command");
	if (!sameOwner(ctx.selected, organization) || ctx.selected.kind !== "organization") deny("unavailable");
	if (a.organization) return { ...a, organization: a.organization };
	const [row] = await tx.select().from(t.organization).where(eq(t.organization.id, organization.id));
	if (!row) deny("unavailable");
	return { ...a, organization: row };
}
async function signup(tx: Tx, ctx: SettingsContext) {
	if (ctx.selected.kind !== "account") deny("unavailable");
	const [account] = await tx
		.select()
		.from(t.account)
		.where(
			and(
				eq(t.account.id, ctx.selected.id),
				sql`${t.account.id}=(SELECT i.account_id FROM access_session(${ctx.session}::uuid) i WHERE i.registration_state='pending_domain')`,
			),
		)
		.for("update");
	if (!account) deny("unavailable");
	return { account, identity: { context: { kind: "account" as const } }, plant: null, organization: null };
}
async function mintable(tx: Tx, account: SQL, subject: { kind: DeletionSubject["kind"]; id: SQL }) {
	const read = await tx.execute(
		sql`WITH a AS (SELECT id FROM account WHERE ${account} FOR UPDATE),
 r AS (SELECT id FROM ${subject.kind === "organization" ? sql`organization` : sql`plant`} WHERE ${subject.kind}<>'account' AND id=${subject.id} AND EXISTS(SELECT FROM a) FOR UPDATE),
 w AS (SELECT id,request_id,request_revision,requester_opaque_id FROM lifecycle_witness WHERE kind=${subject.kind} AND opaque_subject_id=${subject.id} AND EXISTS(SELECT FROM a) AND (${subject.kind}='account' OR EXISTS(SELECT FROM r)) FOR UPDATE)
 SELECT (SELECT id FROM a) AS account, (SELECT to_jsonb(w) FROM w) AS witness, clock_timestamp() AS at`,
	);
	return mintRow.parse(read.rows[0]);
}
async function mint(tx: Tx, id: string, w: NonNullable<z.infer<typeof mintRow>["witness"]>, at: Date, provenAt: Date) {
	if (provenAt > at || at.getTime() - provenAt.getTime() > 5 * 60_000) deny("proof_invalid");
	const handle = new MintedProof("deletion");
	await tx
		.update(t.identity_proof)
		.set({ superseded_at: at })
		.where(
			and(
				eq(t.identity_proof.account_id, id),
				eq(t.identity_proof.purpose, "deletion_cancel"),
				isNull(t.identity_proof.superseded_at),
				isNull(t.identity_proof.consumed_at),
			),
		);
	await tx.insert(t.identity_proof).values({
		account_id: id,
		purpose: "deletion_cancel",
		token_hash: deletionProofDigest(handle),
		deletion_subject_id: w.id,
		request_revision: Number(w.request_revision),
		expires_at: new Date(at.getTime() + 10 * 60_000),
	});
	return { kind: "restricted_deletion" as const, handle };
}
export async function issueRestrictedDeletionSession(
	tx: Tx,
	input: { subject: DeletionSubject; requestId: string },
	prove: () => Promise<{ accountId: string; provenAt: Date }>,
) {
	const proof = await prove();
	if (input.subject.kind !== "account") await lockSeats(tx, "workspace-seats/" + input.subject.id);
	const id = accountId.parse(proof.accountId),
		subject = input.subject;
	const { witness: w, at } = await mintable(tx, sql`id=${id}::uuid`, {
		kind: subject.kind,
		id: sql`${subject.id}::uuid`,
	});
	if (
		!w ||
		w.request_id !== input.requestId ||
		(subject.kind === "account" ? id !== subject.id : w.requester_opaque_id !== id)
	)
		deny("proof_invalid");
	return mint(tx, id, w, at, proof.provenAt);
}
export async function issueAccountDeletionSession(tx: Tx, authUserId: string, provenAt: Date) {
	const row = await mintable(tx, sql`auth_user_id=${authUserId}::uuid`, {
		kind: "account",
		id: sql`(SELECT id FROM a)`,
	});
	const w = row.witness;
	if (!row.account || !w?.request_id) deny("proof_invalid");
	const subject = n.deletionSubject.parse({ kind: "account", id: row.account });
	return { session: await mint(tx, row.account, w, row.at, provenAt), subject, requestId: w.request_id };
}
export function createLifecycleCleanup(
	db: Database,
	config: {
		authorize(tx: Tx, input: DeletionRequest): Promise<boolean>;
		removeOwnedResources(input: DeletionRequest): Promise<boolean>;
	},
) {
	return async (input: DeletionRequest) => {
		const claimed = await gatedTransaction(db, async (tx) => {
			if (!(await config.authorize(tx, input))) deny("unavailable");
			const w = await lockedWitness(tx, input.subject);
			if (!w || w.request_id !== input.requestId || w.request_revision !== input.revision) deny("conflict");
			if (holds(deletionMachine, "lifecycle.purge", w.state, { kind: input.subject.kind }))
				return { complete: true as const, value: status(w) };
			const clock = new Date(
				z.coerce.date().parse((await tx.execute(sql`SELECT clock_timestamp() AS at`)).rows[0]?.at),
			);
			const witnessed = {
				kind: input.subject.kind,
				beforeDeadline: w.cancel_until !== null && clock < w.cancel_until,
			};
			if (!allows(deletionMachine, "lifecycle.purge", w.state, "purging", witnessed)) deny("deadline_passed");
			await tx
				.update(t.lifecycle_witness)
				.set({
					state: "purging",
					cleanup_state: "in_progress",
					witness_checkpoint: sql`${t.lifecycle_witness.witness_checkpoint}+1`,
				})
				.where(
					and(
						eq(t.lifecycle_witness.id, w.id),
						inArray(t.lifecycle_witness.state, fromStates(deletionMachine, "lifecycle.purge", "purging", witnessed)),
					),
				);
			return { complete: false as const };
		});
		if (claimed.complete) return claimed.value;
		await gatedTransaction(db, async (tx) => {
			if (!(await config.authorize(tx, input))) deny("unavailable");
			const w = await lockedWitness(tx, input.subject);
			if (!w || w.request_id !== input.requestId || w.request_revision !== input.revision || w.state !== "purging")
				deny("conflict");
			await tx.execute(
				sql`SELECT settings_purge_content(${w.id}::uuid,${input.requestId}::uuid,${input.revision}::bigint)`,
			);
		});
		if (!(await config.removeOwnedResources(input))) return { status: "purging" as const };
		return gatedTransaction(db, async (tx) => {
			if (!(await config.authorize(tx, input))) deny("unavailable");
			const w = await lockedWitness(tx, input.subject);
			if (
				!w ||
				w.request_id !== input.requestId ||
				w.request_revision !== input.revision ||
				!allows(deletionMachine, "lifecycle.purge", w.state, "purged", { kind: input.subject.kind, cleaned: true })
			)
				deny("conflict");
			await tx.execute(
				sql`SELECT settings_purge_subject(${w.id}::uuid,${input.requestId}::uuid,${input.revision}::bigint)`,
			);
			const [done] = await tx.select().from(t.lifecycle_witness).where(eq(t.lifecycle_witness.id, w.id));
			if (!done) throw Error(`The purged lifecycle witness ${w.id} is gone`);
			return status(done);
		});
	};
}
