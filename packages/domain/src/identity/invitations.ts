import { sameOwner, type Owner, nextRevision } from "@everyfield/contracts/common";
import { tenantOwner } from "@everyfield/contracts/access";
import * as c from "@everyfield/contracts/identity";
import { fromStates, invitationMachine } from "@everyfield/contracts/machines";
import type { AccountPersonProducer } from "@everyfield/contracts/people";
import type { Database, Transaction } from "@everyfield/db/client";
import { and, eq, inArray, isNull, or, sql, type SQL } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import { createHmac, randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import {
	liveAccess,
	liveRead,
	liveRows,
	ownerHidden,
	hiddenLock,
	RequestActor,
	type WriteTx,
} from "../access/session.ts";
import { timedTransaction, timeouts, transaction } from "./budget.ts";
import { lastWrite } from "../operations/writes.ts";
import * as d from "./invitation-core.ts";
import { invitationLink, linkProofDigest, MintedProof } from "../proofs.ts";
import { invitationTemplate } from "../jobs/templates.ts";
import { invitationDeliveryOf, latestInvitationMail, latestInvitationMailOf } from "./invitation-mail.ts";
import { codeDigest, freshInvitationCode } from "./codes.ts";
export interface InvitationMail {
	owner: z.output<typeof tenantOwner>;
	invitationId: string;
	operationId: string;
	recipientEmail: string;
	recipientAccountId: string | null;
	purpose: "seat_invitation" | "relationship_invitation" | "relationship_receipt";
	logicalKey: string;
	subject: string;
	text: string;
	html?: string;
}
export interface InvitationConfig {
	db: Database;
	origin: string;
	budgetSecret: string;
	enqueueMail(tx: Transaction, input: InvitationMail, command: d.Command): Promise<string>;
	addressBlocked(email: string): SQL;
	people: Pick<AccountPersonProducer<Transaction>, "ensureAccountPerson">;
}
const sourceRow = z.object({
	id: z.uuid(),
	tenant_id: z.uuid(),
	purpose: z.enum(t.invitation.purpose.enumValues),
	resident_person_id: z.uuid().nullable(),
	revision: z.string(),
	state: z.string(),
});
const listRow = z.object({
	id: z.uuid(),
	purpose: z.enum(["seat", "residency_link"]),
	role: z.enum(["admin", "member"]).nullable(),
	resident_person_id: z.uuid().nullable(),
	revision: z.string(),
	inviter_description: z.string(),
	recipient_email: z.string(),
	created_at: z.coerce.date(),
	resent_at: z.coerce.date().nullable(),
	workspace_name: z.string().nullable(),
	code: z.string().nullable(),
	expired: z.boolean(),
});
const usedRow = z.object({
	id: z.uuid(),
	role: z.enum(["admin", "member"]),
	recipient_email: z.string(),
	acted_at: z.coerce.date(),
	display_name: z.string().nullable(),
	email: z.string().nullable(),
});
const listedRow = listRow.extend(latestInvitationMail.shape);
type Listed = Pick<
	d.Invitation,
	| "id"
	| "purpose"
	| "role"
	| "resident_person_id"
	| "revision"
	| "inviter_description"
	| "recipient_email"
	| "created_at"
	| "resent_at"
	| "code"
>;
const heldRow = z.object({ seats: z.number().int(), links: z.number().int() });
export function createInvitationService(config: InvitationConfig) {
	const origin = new URL(config.origin).origin;
	if (origin !== config.origin) throw Error("canonical_origin_required");
	const addressHash = (s: string) => createHmac("sha256", config.budgetSecret).update(s).digest("hex");
	async function enqueue(tx: WriteTx, cmd: d.Command, input: InvitationMail) {
		return config.enqueueMail(tx, input, cmd);
	}
	async function description(tx: WriteTx, i: d.Invitation) {
		const { selected, name } = await d.workspace(tx, i.tenant_id);
		return pendingOf(i, selected, name);
	}
	function pendingOf(i: Listed, selected: Owner, name: string | null) {
		return c.pendingInvitation.parse(sentOf(i, selected, name, "pending"));
	}
	function sentOf(i: Listed, selected: Owner, name: string | null, status: "pending" | "expired") {
		return {
			status,
			invitationId: i.id,
			subject:
				i.purpose === "seat"
					? { purpose: "seat", workspace: selected, role: i.role }
					: { purpose: "residency_link", organization: selected, personId: i.resident_person_id },
			revision: i.revision,
			inviterDescription: i.inviter_description,
			workspaceName: name,
			expiresAt: d.expires(i).toISOString(),
			recipientEmail: i.recipient_email,
			sentAt: (i.resent_at ?? i.created_at).toISOString(),
			resendAvailableAt: new Date((i.resent_at ?? i.created_at).getTime() + 60000).toISOString(),
			code: i.purpose === "seat" && status === "pending" ? i.code : null,
		};
	}
	function describedOf(i: Listed, selected: Owner, name: string | null) {
		const p = pendingOf(i, selected, name);
		return c.invitationDescriptionResult.parse({
			status: p.status,
			invitationId: p.invitationId,
			subject: p.subject,
			revision: p.revision,
			inviterDescription: p.inviterDescription,
			workspaceName: p.workspaceName,
			expiresAt: p.expiresAt,
			recipientEmail: p.recipientEmail,
		});
	}
	async function mail(tx: WriteTx, i: d.Invitation, cmd: d.Command, proof: MintedProof<"invitation"> | null) {
		const { selected, name, zone } = await d.workspace(tx, i.tenant_id);
		if (zone === null) d.deny("invitation_unavailable");
		const purpose = i.purpose === "seat" ? "seat_invitation" : "relationship_invitation";
		return enqueue(tx, cmd, {
			owner: selected,
			invitationId: i.id,
			operationId: cmd.id,
			recipientEmail: i.recipient_email,
			recipientAccountId: null,
			purpose,
			logicalKey: `invitation/${i.id}/${i.revision}`,
			...invitationTemplate({
				purpose,
				inviter: i.inviter_description,
				workspace: name ?? "Everyfield",
				role: i.role,
				...(i.code
					? { url: c.joinLink(origin, c.invitationCode.parse(i.code)), code: i.code }
					: proof
						? { url: invitationLink(origin, proof), code: null }
						: d.deny("invitation_unavailable")),
				expiresAt: d.expires(i),
				zone,
			}),
		});
	}
	function residentOf(i: { resident_person_id: string | null }) {
		if (i.resident_person_id === null) d.deny("invitation_unavailable");
		return i.resident_person_id;
	}
	async function activePerson(tx: WriteTx, organization: string, id: string) {
		const [p] = await tx
			.select()
			.from(t.person)
			.where(
				and(
					eq(t.person.id, id),
					eq(t.person.tenant_id, organization),
					eq(t.person.organization_id, organization),
					isNull(t.person.plant_id),
					eq(t.person.state, "live"),
					sql`NOT EXISTS(SELECT FROM organization_person_removal r WHERE r.organization_id=${organization}::uuid AND r.person_record_id=${t.person.id})`,
				),
			)
			.for("update");
		if (!p) d.deny("invitation_unavailable");
		return p;
	}
	async function charge(
		tx: WriteTx,
		selected: Owner & { kind: "plant" | "organization" },
		email: string,
		resident: boolean,
		resend: { invitation: d.Invitation; retry: Date } | null = null,
	) {
		const h = addressHash(email),
			kind = resident ? "relationship_invite" : "seat_invite";
		const stale = { purpose: resident ? "residency_link" : "seat", tenant: selected.kind, fresh: false } as const;
		const result = await tx.execute(sql`WITH clock AS MATERIALIZED (SELECT clock_timestamp() AS at),
 expired AS (UPDATE invitation SET state='expired',revision=revision+1 FROM clock WHERE tenant_id=${selected.id}::uuid AND recipient_email=${email} AND state = ANY(${sql.param(fromStates(invitationMachine, resident ? "residency.invite" : "seats.invite", "expired", stale))}::text[]) AND ${d.sentFromSql(sql`invitation`)}<=clock.at-interval '720 hours' RETURNING 1),
 budget AS MATERIALIZED (SELECT count(*)::int AS n,min(reserved_at)+interval '720 hours' AS retry FROM admission_attempt,clock WHERE kind=${kind} AND workspace_key=${selected.id} AND identifier_hash=${h} AND reserved_at>clock.at-interval '720 hours'),
 duplicate AS MATERIALIZED (SELECT ${resend === null && resident} AND EXISTS(SELECT FROM invitation,clock WHERE tenant_id=${selected.id}::uuid AND recipient_email=${email} AND state='pending' AND ${d.sentFromSql(sql`invitation`)}>clock.at-interval '720 hours') AS found),
 blocked AS MATERIALIZED (SELECT ${config.addressBlocked(email)} AS found),
 reserved AS (INSERT INTO admission_attempt(kind,identifier_hash,workspace_key,reserved_at,state,expires_at) SELECT ${kind},${h},${selected.id},clock.at,'counted',clock.at+interval '720 hours' FROM clock,budget,duplicate,blocked WHERE budget.n<3 AND NOT duplicate.found AND NOT blocked.found RETURNING 1)
 SELECT budget.n,budget.retry,duplicate.found,blocked.found AS blocked,(SELECT count(*)::int FROM reserved) AS reserved,
 ${resend === null ? sql`NULL::jsonb` : sql`(SELECT to_jsonb(x) FROM (SELECT coalesce(i.resent_at, i.created_at) AS queued_at, c.at AS read_at, latest.* FROM clock c CROSS JOIN invitation i ${latestInvitationMailOf(sql`i`)} WHERE i.id=${resend.invitation.id}::uuid AND i.tenant_id=${selected.id}::uuid) x)`} AS delivery
 FROM budget,duplicate,blocked`);
		const row = z
			.object({
				n: z.number().int(),
				retry: z.coerce.date().nullable(),
				found: z.boolean(),
				blocked: z.boolean(),
				reserved: z.number().int(),
				delivery: latestInvitationMail.nullable(),
			})
			.parse(result.rows[0]);
		if (resend) {
			const state = row.delivery ? invitationDeliveryOf(row.delivery).state : "sending";
			if (state !== "not_sent" && state !== "delayed")
				d.deny("invitation_cooldown", { retryAt: resend.retry.toISOString() });
		}
		if (row.blocked) d.deny("address_blocked");
		if (row.n >= 3) d.deny("invitation_rate_limited", { retryAt: z.date().parse(row.retry).toISOString() });
		if (row.found || row.reserved !== 1) d.deny("invitation_unavailable");
	}
	async function replace(tx: WriteTx, cmd: d.Command, selected: Owner, email: string) {
		const subject = {
			purpose: "seat",
			tenant: selected.kind === "plant" ? "plant" : "organization",
			fresh: true,
		} as const;
		const replaced =
			await tx.execute(sql`UPDATE invitation SET state='revoked', acted_at=clock_timestamp(), revision=revision+1
 WHERE tenant_id=${selected.id}::uuid AND recipient_email=${email} AND purpose='seat'
 AND state = ANY(${sql.param(fromStates(invitationMachine, "seats.invite", "revoked", subject))}::text[])
 RETURNING id, (revision-1)::text AS before, revision::text AS after`);
		for (const r of z.array(z.object({ id: z.uuid(), before: z.string(), after: z.string() })).parse(replaced.rows))
			await d.event(tx, cmd, r.id, "revoke", "invitation.revoked", r.before, r.after);
	}
	type Sent = z.infer<typeof c.invitationSentResult>;
	const withoutCode = (sent: Sent): Sent => ({ ...sent, invitation: { ...sent.invitation, code: null } });
	async function finishSent(tx: WriteTx, cmd: d.Command, invitation: unknown) {
		const sent = c.invitationSentResult.parse({ invitation });
		await d.finish(tx, cmd, () => withoutCode(sent));
		return sent;
	}
	async function replayedSent(tx: WriteTx, stored: unknown) {
		const sent = c.invitationSentResult.parse(stored);
		if (sent.invitation.subject.purpose !== "seat") return sent;
		const found = await tx.execute(
			sql`SELECT code FROM invitation WHERE id=${sent.invitation.invitationId}::uuid AND state='pending'`,
		);
		const code = z.object({ code: z.string().nullable() }).optional().parse(found.rows[0])?.code ?? null;
		return c.invitationSentResult.parse({ invitation: { ...sent.invitation, code } });
	}
	async function invite(session: RequestActor, raw: unknown, resident = false) {
		const v = resident ? c.inviteResidentRequest.parse(raw) : c.inviteSeatRequest.parse(raw),
			selected = "workspace" in v.input ? v.input.workspace : v.input.organization;
		return d.writeAsAdministrator(config.db, session, selected, async (tx, bound) => {
			const a = bound.actor;
			const inviter = bound.principal;
			const cmd = await d.begin(tx, selected, a.accountId, resident ? "residency.invite" : "seats.invite", v);
			if (cmd.kind === "replay") return replayedSent(tx, cmd.result);
			if (v.expectedRevision !== (bound.plant?.revision ?? bound.organization?.revision)) d.deny("conflict");
			if ("personId" in v.input && (await activePerson(tx, selected.id, v.input.personId)).linked_account_id)
				d.deny("invitation_unavailable");
			await charge(tx, selected, v.input.recipientEmail, resident);
			if (!resident) await replace(tx, cmd, selected, v.input.recipientEmail);
			const code = resident ? null : await freshInvitationCode(tx);
			const proof = code ? null : new MintedProof("invitation"),
				id = randomUUID();
			const i: d.Invitation = {
				id,
				tenant_id: selected.id,
				purpose: resident ? "residency_link" : "seat",
				recipient_email: v.input.recipientEmail,
				inviter_id: a.accountId,
				role: "role" in v.input ? v.input.role : null,
				token_hash: code ? codeDigest(code) : linkProofDigest(proof ?? d.deny("invitation_unavailable")),
				state: "pending",
				created_at: new Date(),
				resent_at: null,
				acted_at: null,
				accepted_account_id: null,
				revision: "1",
				resident_person_id: "personId" in v.input ? v.input.personId : null,
				inviter_description: inviter.display_name.slice(0, 500),
				code,
			};
			cmd.writes.push(tx.insert(t.invitation).values({ ...i, state: "pending" }));
			await mail(tx, i, cmd, proof);
			await d.event(tx, cmd, id, "create", null, "0", "1");
			const invitation = await description(tx, i);
			return finishSent(tx, cmd, invitation);
		});
	}
	async function list(authority: RequestActor, raw: unknown) {
		const v = c.listInvitationsRequest.parse(raw),
			a = authority.actor;
		if (a.context.kind !== "seat" || a.context.role === "member" || !sameOwner(a.context.owner, v.workspace))
			d.deny("invitation_unavailable");
		const usedJson = v.after
			? sql`'[]'::jsonb`
			: sql`(SELECT coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.acted_at DESC, u.id), '[]'::jsonb) FROM (
 SELECT i.id, i.role, i.recipient_email, i.acted_at, n.display_name, ct.email
 FROM invitation i LEFT JOIN LATERAL seat_identity(i.accepted_account_id) n ON true
 LEFT JOIN LATERAL access_account_contact(i.accepted_account_id) ct ON true
 WHERE i.tenant_id=${v.workspace.id}::uuid AND i.purpose='seat' AND i.state='accepted' AND i.accepted_account_id IS NOT NULL
 AND i.acted_at>clock_timestamp()-interval '720 hours' ORDER BY i.acted_at DESC, i.id LIMIT 100) u)`;
		const found = await liveRows(
			config.db,
			liveRead(liveAccess(authority), true),
			sql`SELECT used.used_invitations, x.* FROM (SELECT ${usedJson} AS used_invitations) used LEFT JOIN LATERAL (
 SELECT i.id, i.purpose, i.role, i.resident_person_id, i.revision::text AS revision, i.inviter_description,
 i.recipient_email, i.created_at, i.resent_at, i.code, coalesce(p.name, o.name) AS workspace_name,
 (i.state='expired' OR ${d.sentFromSql(sql`i`)}<=clock_timestamp()-interval '720 hours') AS expired,
 coalesce(i.resent_at, i.created_at) AS queued_at, clock_timestamp() AS read_at, latest.*
 FROM invitation i LEFT JOIN plant p ON p.id=i.tenant_id LEFT JOIN organization o ON o.id=i.tenant_id
 ${latestInvitationMailOf(sql`i`)}
 WHERE i.tenant_id=${v.workspace.id}::uuid AND i.purpose IN ('seat','residency_link') AND i.state IN ('pending','expired')
 AND ${d.sentFromSql(sql`i`)}>clock_timestamp()-interval '1440 hours'
 AND (i.state='pending' AND ${d.sentFromSql(sql`i`)}>clock_timestamp()-interval '720 hours' OR NOT EXISTS(SELECT FROM invitation n
 WHERE n.tenant_id=i.tenant_id AND n.recipient_email=i.recipient_email AND n.purpose=i.purpose AND n.created_at>i.created_at))
 ${v.after ? sql`AND i.id>${v.after}::uuid` : sql``}
 ORDER BY i.id LIMIT 101) x ON true`,
		);
		if (!found) d.deny("invitation_unavailable");
		const usedFound = z.object({ used_invitations: z.array(z.unknown()) }).parse(found[0]).used_invitations;
		const used = usedRow
			.array()
			.parse(usedFound)
			.map((u) => ({
				invitationId: u.id,
				role: u.role,
				recipientEmail: u.recipient_email,
				joined: { displayName: u.display_name, email: u.email, at: u.acted_at.toISOString() },
			}));
		const rows = listedRow
			.array()
			.parse(found.filter((row) => (row as { id: unknown }).id !== null))
			.sort((x, y) => (x.id < y.id ? -1 : 1));
		const items = rows.slice(0, 100).map(({ workspace_name, expired, ...i }) =>
			c.listedInvitation.parse({
				...sentOf(i, v.workspace, workspace_name, expired ? "expired" : "pending"),
				delivery: invitationDeliveryOf(i),
			}),
		);
		return c.invitationListResult.parse({
			workspace: v.workspace,
			items,
			used,
			next: rows.length > 100 ? (items.at(-1)?.invitationId ?? null) : null,
			completeness: rows.length > 100 ? "partial" : "complete",
		});
	}
	async function describe(raw: unknown) {
		const v = c.describeInvitationRequest.parse(raw);
		return transaction(config.db, async (tx) => {
			const proof = d.hash(v.proof);
			const {
				invitation: i,
				selected,
				tenant,
				name,
				now,
			} = await d.lockInvitation(
				tx,
				(row) => sql`${row}.token_hash=${proof} AND ${row}.purpose IN ('seat','residency_link')
 AND ${row}.state IN ('pending','expired')`,
				{ root: true },
			);
			if (i.state === "expired" || d.expires(i) <= now) {
				if (i.purpose !== "seat" || i.token_hash !== proof || (await ownerHidden(tx, selected)))
					d.deny("invitation_unavailable");
				return c.invitationDescriptionResult.parse({
					status: "expired",
					inviterDescription: i.inviter_description,
					workspaceName: name,
					ownerName: await ownerName(tx, i.tenant_id),
					expiresAt: d.expires(i).toISOString(),
				});
			}
			d.current(
				i,
				tenant,
				now,
				i.purpose === "seat" ? "seats.acceptInvitation" : "residency.respondInvitation",
				"accepted",
			);
			if (i.token_hash !== proof) d.deny("invitation_unavailable");
			if (i.purpose === "residency_link") await activePerson(tx, i.tenant_id, residentOf(i));
			if (await ownerHidden(tx, selected)) d.deny("invitation_unavailable");
			return describedOf(i, selected, name);
		}).catch((e) => {
			if (e instanceof d.invitationRefusals.Refusal)
				return c.invitationDescriptionResult.parse({ status: "unavailable" });
			throw e;
		});
	}
	async function readLiveCode(code: c.InvitationCode) {
		const found = await config.db
			.execute(sql`SELECT EXISTS(SELECT FROM invitation i WHERE i.token_hash=${codeDigest(code)}
 AND i.purpose='seat' AND i.state='pending' AND ${d.sentFromSql(sql`i`)}>clock_timestamp()-interval '720 hours') AS live`);
		return z.object({ live: z.boolean() }).parse(found.rows[0]).live;
	}
	async function describeCode(code: c.InvitationCode, options: { zone: boolean } = { zone: true }) {
		return transaction(config.db, async (tx) => {
			const proof = codeDigest(code);
			const {
				invitation: i,
				selected,
				tenant,
				name,
				now,
			} = await d.lockInvitation(
				tx,
				(row) => sql`${row}.token_hash=${proof} AND ${row}.purpose='seat'
 AND ${row}.state='pending' AND ${d.sentFromSql(row)}>clock_timestamp()-interval '720 hours'`,
				{ root: true },
			);
			d.current(i, tenant, now, "seats.acceptInvitation", "accepted");
			if (await ownerHidden(tx, selected)) d.deny("invitation_unavailable");
			if (!options.zone) return { description: describedOf(i, selected, name), zone: null };
			const { zone } = await d.workspace(tx, i.tenant_id);
			if (zone === null) d.deny("invitation_unavailable");
			return { description: describedOf(i, selected, name), zone };
		}).catch((e) => {
			if (e instanceof d.invitationRefusals.Refusal) return null;
			throw e;
		});
	}
	async function ownerName(tx: Transaction, tenant: string) {
		const found =
			await tx.execute(sql`SELECT i.display_name FROM seat s CROSS JOIN LATERAL seat_identity(s.account_id) i
 WHERE coalesce(s.plant_id, s.organization_id)=${tenant}::uuid AND s.role='owner' AND s.ended_at IS NULL
 ORDER BY s.accepted_at LIMIT 1`);
		const [owner] = z
			.object({ display_name: z.string().trim().min(1).max(200) })
			.array()
			.parse(found.rows);
		return owner?.display_name ?? null;
	}
	async function fit(session: string, raw: unknown): Promise<c.InvitationViewerFit | null> {
		const v = c.describeInvitationRequest.parse(raw);
		const handle = z.uuid().parse(session);
		return transaction(config.db, async (tx) => {
			const found = await tx.execute(sql`SELECT i.recipient_email, i.purpose, a.email,
 EXISTS(SELECT FROM seat s WHERE s.account_id=a.account_id AND s.ended_at IS NULL) AS seated,
 EXISTS(SELECT FROM affiliation f WHERE f.account_id=a.account_id AND f.ended_at IS NULL) AS linked
 FROM invitation_identity(${handle}::uuid) a JOIN invitation i ON i.token_hash=${d.hash(v.proof)}
 AND i.purpose IN ('seat','residency_link')`);
			const [row] = z
				.object({
					recipient_email: z.string(),
					purpose: z.string(),
					email: z.string(),
					seated: z.boolean(),
					linked: z.boolean(),
				})
				.array()
				.parse(found.rows);
			if (!row) return null;
			if (row.purpose !== "seat")
				return c.invitationViewerFit.parse(
					row.recipient_email === row.email
						? { fit: "recipient" }
						: { fit: "other_account", recipientEmail: row.recipient_email },
				);
			return c.invitationViewerFit.parse({ fit: row.seated ? "seated" : row.linked ? "linked" : "recipient" });
		});
	}
	async function offered(session: string) {
		const handle = z.uuid().parse(session);
		const newest = sql`(SELECT i.id FROM invitation_identity(${handle}::uuid) a
 JOIN invitation i ON i.recipient_email=a.email AND i.purpose='seat' AND i.state='pending'
 AND i.created_at>clock_timestamp()-interval '720 hours'
 WHERE a.verified AND NOT EXISTS(SELECT FROM seat s WHERE s.account_id=a.account_id AND s.ended_at IS NULL)
 ORDER BY i.created_at DESC, i.id LIMIT 1)`;
		return transaction(config.db, async (tx) => {
			const {
				invitation: i,
				selected,
				tenant,
				name,
				now,
				identity,
			} = await d.lockInvitation(tx, (row) => sql`${row}.id=${newest} AND ${row}.purpose='seat'`, {
				root: true,
				session: handle,
			});
			d.current(i, tenant, now, "seats.acceptInvitation", "accepted");
			if (!identity) d.deny("invitation_unavailable");
			const found = await tx.execute(
				sql`SELECT EXISTS(${hiddenLock(tx, selected)}) AS hidden, EXISTS(SELECT FROM affiliation l WHERE l.account_id=${identity.account_id}::uuid AND l.ended_at IS NULL) AS linked`,
			);
			const state = z.object({ hidden: z.boolean(), linked: z.boolean() }).parse(found.rows[0]);
			if (state.hidden) d.deny("invitation_unavailable");
			return { offer: describedOf(i, selected, name), linked: state.linked };
		}).catch((e) => {
			if (e instanceof d.invitationRefusals.Refusal) return null;
			throw e;
		});
	}
	async function change(session: RequestActor, raw: unknown, resend: boolean) {
		const v = (resend ? c.resendInvitationRequest : c.revokeInvitationRequest).parse(raw);
		const selected = session.actor.context.owner;
		if (selected.kind !== "plant" && selected.kind !== "organization") d.deny("invitation_unavailable");
		return d.writeAsAdministrator(config.db, session, selected, async (tx, bound) => {
			const a = bound.actor;
			const {
					invitation: i,
					tenant,
					now,
				} = await d.lockInvitation(
					tx,
					(row) => sql`${row}.id=${v.input.invitationId}::uuid AND ${row}.tenant_id=${selected.id}::uuid`,
				),
				event = resend ? "seats.resendInvitation" : "seats.revokeInvitation",
				cmd = await d.begin(tx, selected, a.accountId, event, v);
			if (cmd.kind === "replay")
				return resend ? replayedSent(tx, cmd.result) : c.invitationRevokedResult.parse(cmd.result);
			const subject = d.current(i, tenant, now, event, resend ? "pending" : "revoked", v.expectedRevision);
			if (resend && i.purpose === "residency_link") await activePerson(tx, i.tenant_id, residentOf(i));
			const after = nextRevision(i.revision);
			let updated = i;

			if (resend) {
				const retry = new Date((i.resent_at ?? i.created_at).getTime() + 60000);
				if (retry > now)
					await charge(tx, selected, i.recipient_email, i.purpose === "residency_link", { invitation: i, retry });
				const code = i.purpose === "seat" ? (i.code ?? (await freshInvitationCode(tx))) : null;
				const proof = code ? null : new MintedProof("invitation");
				const [changedInvitation] = await tx
					.update(t.invitation)
					.set({
						token_hash: code ? codeDigest(code) : linkProofDigest(proof ?? d.deny("invitation_unavailable")),
						code,
						resent_at: sql`clock_timestamp()`,
						revision: after,
					})
					.where(and(eq(t.invitation.id, i.id), sql`NOT ${config.addressBlocked(i.recipient_email)}`))
					.returning();
				if (!changedInvitation) d.deny("address_blocked");
				updated = changedInvitation;
				await mail(tx, updated, cmd, proof);
			} else
				await tx
					.update(t.invitation)
					.set({ state: "revoked", acted_at: sql`clock_timestamp()`, revision: after })
					.where(
						and(
							eq(t.invitation.id, i.id),
							inArray(t.invitation.state, fromStates(invitationMachine, "seats.revokeInvitation", "revoked", subject)),
						),
					);
			await d.event(
				tx,
				cmd,
				i.id,
				resend ? "resend" : "revoke",
				resend ? null : "invitation.revoked",
				i.revision,
				after,
			);
			const invitation = resend ? await description(tx, updated) : null;
			if (resend) return finishSent(tx, cmd, invitation);
			return d.finish(tx, cmd, () =>
				c.invitationRevokedResult.parse({ status: "revoked", invitationId: i.id, revision: after }),
			);
		});
	}
	async function accept(
		session: string,
		raw: unknown,
		resident = false,
		resume?: { proof: string; requestKey: string },
		offered = false,
	) {
		const parse = (value: unknown) =>
			resident
				? c.respondResidentInvitationRequest.parse(value)
				: offered
					? c.acceptOfferedSeatInvitationRequest.parse(value)
					: c.acceptSeatInvitationRequest.parse(value);
		const entry:
			| { kind: "resume"; resume: { proof: string; requestKey: string } }
			| { kind: "given"; given: ReturnType<typeof parse> } = resume
			? { kind: "resume", resume }
			: { kind: "given", given: parse(raw) };
		return timedTransaction(config.db, async (tx) => {
			const found = await tx.execute(sql`SELECT ${timeouts} AS timeouts, id, tenant_id, purpose, resident_person_id,
 revision::text AS revision, state, pg_advisory_xact_lock(hashtextextended(concat('workspace-seats/',tenant_id),8008))
 FROM invitation WHERE ${entry.kind === "resume" ? sql`token_hash=${d.hash(entry.resume.proof)} AND purpose='seat'` : sql`id=${entry.given.input.invitationId}::uuid`}`);
			const [source] = sourceRow.array().parse(found.rows);
			if (!source) d.deny("invitation_unavailable");
			const v =
				entry.kind === "given"
					? entry.given
					: parse({
							requestKey: entry.resume.requestKey,
							expectedRevision:
								source.state === "accepted" ? (BigInt(source.revision) - 1n).toString() : source.revision,
							input: { invitationId: source.id, proof: entry.resume.proof },
						});
			const {
				identity: a,
				invitation: i,
				selected,
				tenant,
				now,
			} = await d.lockInvitation(tx, (row) => sql`${row}.id=${v.input.invitationId}::uuid`, { session, root: true });
			if (!a) d.deny("invitation_unavailable");
			const proof = "proof" in v.input && typeof v.input.proof === "string" ? v.input.proof : null;
			if (
				i.resident_person_id !== source.resident_person_id ||
				i.purpose !== (resident ? "residency_link" : "seat") ||
				(proof === null ? !offered : i.token_hash !== d.hash(proof)) ||
				((resident || proof === null) && i.recipient_email !== a.email)
			)
				d.deny("invitation_unavailable");
			if (resident && selected.kind !== "organization") d.deny("invitation_unavailable");
			const cmd = await d.begin(
				tx,
				selected,
				a.account_id,
				resident ? "residency.respondInvitation" : "seats.acceptInvitation",
				v,
			);
			if (cmd.kind === "replay")
				return resident
					? c.residentInvitationDecisionResult.parse(cmd.result)
					: c.seatInvitationAcceptedResult.parse(cmd.result);
			if (resident && i.state === "accepted" && i.accepted_account_id === a.account_id) {
				const [live] = await tx
					.select({ id: t.residency_link.id })
					.from(t.residency_link)
					.where(
						and(
							eq(t.residency_link.organization_id, selected.id),
							eq(t.residency_link.account_id, a.account_id),
							eq(t.residency_link.person_id, residentOf(i)),
							isNull(t.residency_link.ended_at),
						),
					);
				if (live) d.deny("already_linked");
			}
			const event = resident ? "residency.respondInvitation" : "seats.acceptInvitation";
			const declined = "decision" in v.input && v.input.decision === "decline";
			const subject = d.current(i, tenant, now, event, declined ? "declined" : "accepted", v.expectedRevision);
			const events: string[] = [];

			const after = nextRevision(i.revision);
			const claim = (state: "accepted" | "declined") =>
				tx
					.update(t.invitation)
					.set({ state, acted_at: sql`clock_timestamp()`, accepted_account_id: a.account_id, revision: after })
					.where(
						and(
							eq(t.invitation.id, i.id),
							inArray(t.invitation.state, fromStates(invitationMachine, event, state, subject)),
						),
					);
			let result: () => unknown;
			if (resident) {
				const p = await activePerson(tx, selected.id, residentOf(i));
				if (p.linked_account_id !== null && p.linked_account_id !== a.account_id) d.deny("invitation_unavailable");
				const decision = c.respondResidentInvitationRequest.parse(raw).input;
				if (decision.decision === "decline") {
					cmd.writes.push(claim("declined"));
					result = () => c.residentInvitationDecisionResult.parse({ status: "declined", invitationId: i.id });
				} else {
					const competing = await tx
						.select({ id: t.residency_link.id })
						.from(t.residency_link)
						.where(
							and(
								eq(t.residency_link.organization_id, selected.id),
								or(eq(t.residency_link.account_id, a.account_id), eq(t.residency_link.person_id, p.id)),
								isNull(t.residency_link.ended_at),
							),
						);
					if (competing.length) d.deny("invitation_unavailable");
					let [affiliation] = await tx
						.select()
						.from(t.affiliation)
						.where(and(eq(t.affiliation.organization_id, selected.id), eq(t.affiliation.account_id, a.account_id)))
						.for("update", { noWait: true });
					if (affiliation?.ended_at) d.deny("invitation_unavailable");
					if (!affiliation) {
						[affiliation] = await tx
							.insert(t.affiliation)
							.values({
								account_id: a.account_id,
								organization_id: selected.id,
								accepted_at: sql`clock_timestamp()`,
								invitation_id: i.id,
								share_people: false,
								share_meetings: false,
								share_tasks: false,
								share_ministry_teams: false,
								share_wiki: false,
								share_activity: false,
								shared_findings: false,
							})
							.returning();
					}
					if (!affiliation) throw Error("affiliation_unavailable");
					const id = randomUUID(),
						choices = decision.choices;
					cmd.writes.push(
						tx.insert(t.residency_link).values({
							id,
							organization_id: selected.id,
							person_id: p.id,
							account_id: a.account_id,
							affiliation_id: affiliation.id,
							invitation_id: i.id,
							accepted_at: sql`clock_timestamp()`,
							consent_revision: "1",
							share_foundations: choices.shareFoundations,
							share_milestones: choices.shareMilestones,
							revision: "1",
						}),
					);
					const link = lastWrite(cmd);
					cmd.writes.push(
						sql`INSERT INTO discovery(id,account_id,revision) SELECT ${randomUUID()}::uuid,${a.account_id}::uuid,1
 WHERE NOT EXISTS(SELECT FROM seat WHERE account_id=${a.account_id}::uuid AND ended_at IS NULL) ON CONFLICT (account_id) DO NOTHING`,
					);
					cmd.writes.push(
						tx
							.update(t.person)
							.set({ linked_account_id: a.account_id, revision: nextRevision(p.revision) })
							.where(and(eq(t.person.id, p.id), sql`EXISTS(SELECT FROM ${link})`)),
						claim("accepted"),
					);
					events.push(await d.event(tx, cmd, p.id, "edit", "people.updated", p.revision, nextRevision(p.revision)));
					result = () =>
						c.residentInvitationDecisionResult.parse({
							status: "accepted",
							invitationId: i.id,
							linkId: id,
							organization: selected,
							personId: p.id,
							consentRevision: "1",
							choices,
						});
				}
			} else {
				if (!i.role || (selected.kind !== "plant" && selected.kind !== "organization"))
					d.deny("invitation_unavailable");
				const held =
					await tx.execute(sql`WITH s AS MATERIALIZED (SELECT id FROM seat WHERE account_id=${a.account_id}::uuid
 AND ended_at IS NULL FOR UPDATE), f AS MATERIALIZED (SELECT id FROM affiliation WHERE account_id=${a.account_id}::uuid
 AND ended_at IS NULL FOR UPDATE) SELECT (SELECT count(*) FROM s)::int AS seats, (SELECT count(*) FROM f)::int AS links`);
				const { seats, links } = heldRow.parse(held.rows[0]);
				if (seats) d.deny("already_seated");
				if (links) d.deny("invitation_unavailable");
				const id = randomUUID();
				let seat: unknown = { kind: "organization", workspace: selected, seatId: id, role: i.role };
				if (selected.kind === "plant") {
					const linked = await config.people.ensureAccountPerson(tx, {
						accountId: a.account_id,
						owner: selected,
						selection: { kind: "create", displayName: a.display_name },
					});
					if (linked.status !== "ok" || linked.value.status !== "linked") d.deny("invitation_unavailable");
					seat = { kind: "plant", workspace: selected, seatId: id, role: i.role, personId: linked.value.personId };
				}
				cmd.writes.push(
					tx.insert(t.seat).values({
						id,
						account_id: a.account_id,
						plant_id: selected.kind === "plant" ? selected.id : null,
						organization_id: selected.kind === "organization" ? selected.id : null,
						role: i.role,
						accepted_at: sql`clock_timestamp()`,
						invitation_id: i.id,
					}),
					claim("accepted"),
				);
				if (selected.kind === "plant" && i.role === "member")
					cmd.writes.push(sql`INSERT INTO task_assignee (plant_id, task_id, account_id)
 SELECT w.plant_id, w.task_id, ${a.account_id}::uuid FROM task_invitee w JOIN task k ON k.id=w.task_id AND k.plant_id=w.plant_id
 WHERE w.invitation_id=${i.id}::uuid AND w.plant_id=${selected.id}::uuid AND k.deleted_at IS NULL ON CONFLICT DO NOTHING`);
				events.push(await d.event(tx, cmd, id, "create", "membership.created", "0", "1"));
				result = () =>
					c.seatInvitationAcceptedResult.parse({
						status: "accepted",
						invitationId: i.id,
						accountId: a.account_id,
						registrationState: "active",
						seat,
					});
			}
			if (!declined) {
				cmd.writes.push(
					tx
						.update(t.account)
						.set({
							registration_state: "active",
							registration_digest: d.hash(i.id),
							revision: sql`${t.account.revision}+1`,
						})
						.where(eq(t.account.id, a.account_id)),
					tx.insert(t.audit_event).values({
						tenant_id: a.account_id,
						subject_id: a.account_id,
						actor_id: a.account_id,
						kind: "accept",
						action: "identity.domain_accepted",
						occurred_at: sql`clock_timestamp()`,
						recorded_at: sql`clock_timestamp()`,
						event_key: cmd.id,
					}),
				);
				const joined = c.accountName(selected.kind === "plant" ? "plant" : selected.organizationKind);
				await enqueue(tx, cmd, {
					owner: selected,
					invitationId: i.id,
					operationId: cmd.id,
					recipientEmail: a.email,
					recipientAccountId: a.account_id,
					purpose: "relationship_receipt",
					logicalKey: `invitation-accepted/${i.id}`,
					subject: "Your invitation was accepted",
					text: resident
						? `You accepted an invitation to link your Everyfield account. This link does not add a seat in the ${joined}. Sign in to review your sharing choices.`
						: `You accepted an invitation to join a ${joined} on Everyfield. Sign in to review your membership. If this was not you, review your account security.`,
				});
			}
			events.push(await d.event(tx, cmd, i.id, "accept", declined ? null : "invitation.claimed", i.revision, after));
			return d.finish(tx, cmd, result);
		});
	}
	async function registrationEligible(proof: string, email: string) {
		const [i] = await config.db
			.select({ id: t.invitation.id })
			.from(t.invitation)
			.where(
				and(
					eq(t.invitation.token_hash, d.hash(proof)),
					or(eq(t.invitation.purpose, "seat"), eq(t.invitation.recipient_email, c.normalizedEmail.parse(email))),
					eq(t.invitation.state, "pending"),
					sql`${d.sentFromSql(sql`invitation`)}>clock_timestamp()-interval '720 hours'`,
					or(eq(t.invitation.purpose, "seat"), eq(t.invitation.purpose, "residency_link")),
				),
			);
		return !!i;
	}
	async function resume(session: string, proof: string, requestKey: string) {
		return accept(session, undefined, false, { proof, requestKey });
	}
	return {
		registrationEligible,
		resume,
		invite: (s: RequestActor, v: unknown) => invite(s, v),
		inviteResident: (s: RequestActor, v: unknown) => invite(s, v, true),
		list,
		describe,
		describeCode,
		readLiveCode,
		fit,
		offered,
		resend: (s: RequestActor, v: unknown) => change(s, v, true),
		revoke: (s: RequestActor, v: unknown) => change(s, v, false),
		accept: (s: string, v: unknown) => accept(s, v),
		acceptOffered: (s: string, v: unknown) => accept(s, v, false, undefined, true),
		respondResident: (s: string, v: unknown) => accept(s, v, true),
	};
}
