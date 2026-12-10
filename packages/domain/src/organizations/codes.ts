import type { Owner, sessionId } from "@everyfield/contracts/common";
import {
	createOrganizationCodeRequest,
	organizationCode,
	organizationCodeList,
	revokeOrganizationCodeRequest,
	signupCode,
	type InvitationCode,
	type OrganizationCode,
	type SignupCode,
} from "@everyfield/contracts/identity";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql, type SQL, type SQLWrapper } from "@everyfield/db/query";
import { z } from "zod";
import type { WriteTx } from "../access/session.ts";
import { transaction } from "../identity/budget.ts";
import { freshInvitationCode } from "../identity/codes.ts";
import { auditSavepoint } from "../operations/writes.ts";
import {
	administrator,
	beginCommand,
	currentActor,
	finishCommand,
	refuse,
	sameOwner,
	writeActor,
	type Actor,
	type Reader,
} from "./core.ts";
import { associationNotices, organizationNotices, queueMilestoneJob } from "./notifications.ts";

type Session = z.infer<typeof sessionId>;

const row = z.object({
	id: z.uuid(),
	code: z.string(),
	max_uses: z.number().int(),
	created_at: z.coerce.date(),
	expires_at: z.coerce.date(),
	revoked_at: z.coerce.date().nullable(),
	now: z.coerce.date(),
	used: z.number().int(),
	zone: z.string(),
	uses: z.array(
		z.object({ display_name: z.string().nullable(), email: z.string().nullable(), used_at: z.coerce.date() }),
	),
});

const organizationLive = (organization: SQL) => sql`NOT EXISTS(SELECT FROM lifecycle_witness w
 WHERE w.kind='organization' AND w.opaque_subject_id=${organization} AND w.state <> 'cancelled')`;
export const usable = (i: SQL) => sql`${i}.revoked_at IS NULL AND ${i}.expires_at>clock_timestamp()
 AND (SELECT count(*) FROM organization_code_use u WHERE u.code_id=${i}.id)<${i}.max_uses
 AND ${organizationLive(sql`${i}.organization_id`)}`;

const shown = (r: z.infer<typeof row>): z.input<typeof organizationCode> => ({
	codeId: r.id,
	code: r.code,
	maxUses: r.max_uses,
	uses: r.uses.map((u) => ({ displayName: u.display_name, email: u.email, at: u.used_at.toISOString() })),
	createdAt: r.created_at.toISOString(),
	expiresAt: r.expires_at.toISOString(),
	revokedAt: r.revoked_at?.toISOString() ?? null,
	state: r.revoked_at ? "revoked" : r.used >= r.max_uses ? "used" : r.expires_at <= r.now ? "expired" : "open",
});
const view = (r: z.infer<typeof row>): OrganizationCode => organizationCode.parse(shown(r));
export const signupCodeRow = row.transform((r): SignupCode =>
	signupCode.parse({ ...shown(r), used: r.used, zone: r.zone }),
);

export const selectCodes = (
	where: SQL,
	latest: number | null = null,
) => sql`SELECT i.id, i.code, i.max_uses, i.created_at, i.expires_at, i.revoked_at,
 clock_timestamp() AS now, (SELECT count(*)::int FROM organization_code_use u WHERE u.code_id=i.id) AS used,
 (SELECT o.timezone FROM organization o WHERE o.id=i.organization_id) AS zone, coalesce((SELECT jsonb_agg(jsonb_build_object('display_name', n.display_name,
 'email', c.email, 'used_at', u.used_at) ORDER BY u.used_at) FROM (SELECT l.account_id, l.used_at
 FROM organization_code_use l WHERE l.code_id=i.id ORDER BY l.used_at DESC, l.id LIMIT ${latest}::int) u
 LEFT JOIN LATERAL seat_identity(u.account_id) n ON u.account_id IS NOT NULL
 LEFT JOIN LATERAL access_account_contact(u.account_id) c ON u.account_id IS NOT NULL
), '[]'::jsonb) AS uses
 FROM organization_code i WHERE ${where}`;

async function readCode(tx: Reader, organization: string, id: string) {
	const found = await tx.execute(selectCodes(sql`i.id=${id}::uuid AND i.organization_id=${organization}::uuid`));
	return found.rows[0] ? view(row.parse(found.rows[0])) : refuse();
}

const manages = (actor: Actor, selected: Owner) =>
	selected.kind === "organization" && sameOwner(actor.context.owner, selected) && administrator(actor);

async function manager(tx: WriteTx, session: Session, selected: Owner) {
	const actor = await writeActor(tx, session, selected);
	if (actor.status !== "active" || !manages(actor, selected)) refuse();
	return actor;
}

const written = z.object({ codeId: z.uuid() });

export async function createOrganizationCode(tx: WriteTx, session: Session, selected: Owner, raw: unknown) {
	return auditSavepoint(tx, async () => {
		const q = createOrganizationCodeRequest.parse(raw);
		const actor = await manager(tx, session, selected);
		const c = await beginCommand(tx, actor, selected, "associations.createCode", q);
		if (c.kind === "replay") return readCode(tx, selected.id, written.parse(c.result).codeId);
		const code = await freshInvitationCode(tx);
		const inserted =
			await tx.execute(sql`INSERT INTO organization_code(organization_id,code,max_uses,created_by,expires_at)
 VALUES (${selected.id}::uuid,${code},${q.input.maxUses},${actor.accountId}::uuid,
 clock_timestamp()+make_interval(days=>${q.input.days}::int)) RETURNING id`);
		const codeId = z.object({ id: z.uuid() }).parse(inserted.rows[0]).id;
		await finishCommand(tx, c, () => ({ status: "created", codeId }));
		return readCode(tx, selected.id, codeId);
	});
}

export async function revokeOrganizationCode(tx: WriteTx, session: Session, selected: Owner, raw: unknown) {
	return auditSavepoint(tx, async () => {
		const q = revokeOrganizationCodeRequest.parse(raw);
		const actor = await manager(tx, session, selected);
		const c = await beginCommand(tx, actor, selected, "associations.revokeCode", q);
		if (c.kind === "replay") return readCode(tx, selected.id, written.parse(c.result).codeId);
		const found = await tx.execute(sql`UPDATE organization_code SET revoked_at=coalesce(revoked_at,clock_timestamp())
 WHERE id=${q.input.codeId}::uuid AND organization_id=${selected.id}::uuid RETURNING id`);
		if (!found.rows[0]) refuse();
		await finishCommand(tx, c, () => ({ status: "revoked", codeId: q.input.codeId }));
		return readCode(tx, selected.id, q.input.codeId);
	});
}

export async function readOrganizationCodes(tx: WriteTx, session: Session, selected: Owner) {
	const actor = await currentActor(tx, session, selected);
	if (actor.status !== "active" || !manages(actor, selected)) return null;
	const found = await tx.execute(
		sql`${selectCodes(sql`i.organization_id=${selected.id}::uuid`)} ORDER BY i.created_at DESC, i.id LIMIT 200`,
	);
	const zone = await tx.execute(sql`SELECT timezone AS zone FROM organization WHERE id=${selected.id}::uuid`);
	return organizationCodeList.parse({
		items: row.array().parse(found.rows).map(view),
		zone: z.object({ zone: z.string() }).parse(zone.rows[0]).zone,
	});
}

export async function readSignupCodes(
	tx: WriteTx,
	session: Session,
	selected: Owner,
	{ page, size, latest }: { page: number; size: number; latest: number },
) {
	const actor = await currentActor(tx, session, selected);
	if (actor.status !== "active" || !manages(actor, selected)) return null;
	const mine = sql`i.organization_id=${selected.id}::uuid`;
	const found = await tx.execute(
		sql`${selectCodes(mine, latest)} ORDER BY i.created_at DESC, i.id LIMIT ${size} OFFSET ${(page - 1) * size}`,
	);
	const totals = await tx.execute(sql`SELECT count(*)::int AS codes, (SELECT count(*)::int FROM organization_code_use u
 JOIN organization_code c ON c.id=u.code_id WHERE c.organization_id=${selected.id}::uuid) AS joined FROM organization_code i WHERE ${mine}`);
	return {
		items: signupCodeRow.array().parse(found.rows),
		...z.object({ codes: z.number(), joined: z.number() }).parse(totals.rows[0]),
	};
}

export async function describeOrganizationCode(db: Database, code: InvitationCode) {
	const found =
		await db.execute(sql`SELECT o.name FROM organization_code i JOIN organization o ON o.id=i.organization_id
 WHERE i.code=${code} AND ${usable(sql`i`)}`);
	return z.object({ name: z.string() }).optional().parse(found.rows[0])?.name ?? null;
}

export async function claimOrganizationCode(db: Database, code: InvitationCode) {
	return transaction(db, async (tx) => {
		await tx.execute(sql`SELECT id FROM organization_code WHERE code=${code} FOR UPDATE`);
		const claimed = await tx.execute(sql`INSERT INTO organization_code_use(code_id)
 SELECT i.id FROM organization_code i WHERE i.code=${code} AND ${usable(sql`i`)} RETURNING id`);
		return z.object({ id: z.uuid() }).optional().parse(claimed.rows[0])?.id ?? null;
	});
}

export async function attachOrganizationCode(db: Database, claim: string, account: string) {
	await db.execute(
		sql`UPDATE organization_code_use SET account_id=${account}::uuid WHERE id=${claim}::uuid AND account_id IS NULL`,
	);
}

export async function releaseOrganizationCode(db: Database, claim: string) {
	await db.execute(sql`DELETE FROM organization_code_use WHERE id=${claim}::uuid AND account_id IS NULL`);
}

const pending = z.object({
	use_id: z.uuid(),
	organization_id: z.uuid(),
	organization_kind: z.enum(["sending_church", "sending_network"]),
	organization_name: z.string(),
});
export type CodeLink = {
	useId: string;
	organization: { kind: "organization"; id: string; organizationKind: "sending_church" | "sending_network" };
	organizationName: string;
};

const pendingQuery = (accountId: string, lock: boolean) => sql`SELECT u.id AS use_id, o.id AS organization_id,
 o.kind AS organization_kind, o.name AS organization_name FROM organization_code_use u JOIN organization_code c ON c.id=u.code_id
 JOIN organization o ON o.id=c.organization_id WHERE u.account_id=${accountId}::uuid AND u.affiliation_id IS NULL
 AND ${organizationLive(sql`o.id`)}${lock ? sql` FOR UPDATE OF u` : sql``}`;

export const codeLinkColumns = sql`link.use_id, link.organization_id, link.organization_kind, link.organization_name`;

export const withCodeLink = (accountId: string) =>
	sql`FROM (VALUES (1)) one LEFT JOIN LATERAL (${pendingQuery(accountId, true)}) link ON true`;

export function codeLinkOf(row: unknown): CodeLink | null {
	if ((row as { use_id?: unknown } | undefined)?.use_id == null) return null;
	const r = pending.parse(row);
	return {
		useId: r.use_id,
		organization: { kind: "organization", id: r.organization_id, organizationKind: r.organization_kind },
		organizationName: r.organization_name,
	};
}

export async function pendingCodeLink(tx: Pick<Transaction, "execute">, accountId: string): Promise<CodeLink | null> {
	return codeLinkOf((await tx.execute(pendingQuery(accountId, false))).rows[0]);
}

export function codeLinkWrites(
	link: CodeLink,
	subject: { kind: "plant"; id: string; name: string } | { kind: "discovery"; accountId: string; name: string },
	affiliationId: string,
	operationId: string,
): SQLWrapper[] {
	const organizationId = link.organization.id;
	const notices =
		subject.kind === "plant"
			? [
					queueMilestoneJob({ plantId: subject.id, affiliationId, occurrence: "approved", revision: "1" }),
					organizationNotices({
						organizationId,
						key: `${organizationId}/relationship_milestone/${affiliationId}/1/approved`,
						sourceId: affiliationId,
						revision: "1",
						title: `Connected: ${subject.name.slice(0, 150)}`,
						text: `The church plant ${subject.name.slice(0, 150)} signed up with your code and is now connected with ${link.organizationName.slice(0, 150)}. Either side can end the connection at any time.`,
					}),
				]
			: [
					associationNotices({
						occurrence: "approved",
						organizationId,
						organizationName: link.organizationName,
						discoveryAccountId: subject.accountId,
						discoveryName: subject.name,
						sourceId: affiliationId,
						revision: "1",
						operationId,
					}),
				];
	return [
		sql`UPDATE organization_code_use SET affiliation_id=${affiliationId}::uuid WHERE id=${link.useId}::uuid`,
		sql`UPDATE organization SET material_revision=material_revision+1 WHERE id=${organizationId}::uuid`,
		...notices,
	];
}
