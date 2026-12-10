import "server-only";
import {
	createEarlyAccessInvitationRequest,
	earlyAccessInvitation,
	earlyAccessInvitationList,
	invitationCode,
	revokeEarlyAccessInvitationRequest,
	type EarlyAccessInvitation,
	type InvitationCode,
} from "@everyfield/contracts/identity";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import { z } from "zod";
import { transaction } from "./budget.ts";
import { freshInvitationCode } from "./codes.ts";

declare const staffBrand: unique symbol;
export type Staff = { readonly accountId: string; readonly [staffBrand]: true };

export function staffList(setting: string | undefined): ReadonlySet<string> {
	return new Set((setting ?? "").toLowerCase().split(/[\s,]+/));
}

export function staffOf(
	account: { accountId: string | null; email: string | null; verified: boolean },
	staff: ReadonlySet<string>,
): Staff | null {
	if (!account.accountId || !account.email || !account.verified) return null;
	return staff.has(account.email.toLowerCase()) ? ({ accountId: account.accountId } as Staff) : null;
}

const row = z.object({
	id: z.uuid(),
	code: z.string(),
	max_uses: z.number().int(),
	created_at: z.coerce.date(),
	expires_at: z.coerce.date(),
	revoked_at: z.coerce.date().nullable(),
	now: z.coerce.date(),
	uses: z.array(
		z.object({ display_name: z.string().nullable(), email: z.string().nullable(), used_at: z.coerce.date() }),
	),
});

const usable = (i: SQL) => sql`${i}.revoked_at IS NULL AND ${i}.expires_at>clock_timestamp()
 AND (SELECT count(*) FROM early_access_invitation_use u WHERE u.invitation_id=${i}.id)<${i}.max_uses`;

function view(r: z.infer<typeof row>): EarlyAccessInvitation {
	return earlyAccessInvitation.parse({
		invitationId: r.id,
		code: r.code,
		maxUses: r.max_uses,
		uses: r.uses
			.map((u) => ({ displayName: u.display_name, email: u.email, at: u.used_at.toISOString() }))
			.sort((a, b) => (a.at < b.at ? -1 : 1)),
		createdAt: r.created_at.toISOString(),
		expiresAt: r.expires_at.toISOString(),
		revokedAt: r.revoked_at?.toISOString() ?? null,
		state: r.revoked_at ? "revoked" : r.uses.length >= r.max_uses ? "used" : r.expires_at <= r.now ? "expired" : "open",
	});
}

const select = (where: SQL) => sql`SELECT i.id, i.code, i.max_uses, i.created_at, i.expires_at, i.revoked_at,
 clock_timestamp() AS now, coalesce((SELECT jsonb_agg(jsonb_build_object('display_name', n.display_name,
 'email', c.email, 'used_at', u.used_at) ORDER BY u.used_at) FROM early_access_invitation_use u
 LEFT JOIN LATERAL seat_identity(u.account_id) n ON u.account_id IS NOT NULL
 LEFT JOIN LATERAL access_account_contact(u.account_id) c ON u.account_id IS NOT NULL
 WHERE u.invitation_id=i.id), '[]'::jsonb) AS uses
 FROM early_access_invitation i WHERE ${where}`;

export function createEarlyAccess(db: Database) {
	async function create(staff: Staff, raw: unknown) {
		const v = createEarlyAccessInvitationRequest.parse(raw);
		return transaction(db, async (tx) => {
			const code = await freshInvitationCode(tx);
			const inserted = await tx.execute(sql`INSERT INTO early_access_invitation(code,max_uses,created_by,expires_at)
 VALUES (${code},${v.maxUses},${staff.accountId}::uuid,clock_timestamp()+make_interval(days=>${v.days}::int)) RETURNING id`);
			const id = z.object({ id: z.uuid() }).parse(inserted.rows[0]).id;
			const found = await tx.execute(select(sql`i.id=${id}::uuid`));
			return view(row.parse(found.rows[0]));
		});
	}
	async function list(staff: Staff) {
		const found = await db.execute(sql`${select(sql`true`)} ORDER BY i.created_at DESC, i.id LIMIT 200`);
		const zone = await db.execute(
			sql`SELECT coalesce(personal_timezone,'UTC') AS zone FROM account WHERE id=${staff.accountId}::uuid`,
		);
		return earlyAccessInvitationList.parse({
			items: row.array().parse(found.rows).map(view),
			zone: z.object({ zone: z.string() }).optional().parse(zone.rows[0])?.zone ?? "UTC",
		});
	}
	async function revoke(_staff: Staff, raw: unknown) {
		const v = revokeEarlyAccessInvitationRequest.parse(raw);
		return transaction(db, async (tx) => {
			await tx.execute(
				sql`UPDATE early_access_invitation SET revoked_at=clock_timestamp() WHERE id=${v.invitationId}::uuid AND revoked_at IS NULL`,
			);
			const found = await tx.execute(select(sql`i.id=${v.invitationId}::uuid`));
			return found.rows[0] ? view(row.parse(found.rows[0])) : null;
		});
	}
	async function usableCode(code: InvitationCode) {
		const found = await db.execute(
			sql`SELECT EXISTS(SELECT FROM early_access_invitation i WHERE i.code=${code} AND ${usable(sql`i`)}) AS usable`,
		);
		return z.object({ usable: z.boolean() }).parse(found.rows[0]).usable;
	}
	async function claim(code: InvitationCode) {
		return transaction(db, async (tx) => {
			await tx.execute(sql`SELECT id FROM early_access_invitation WHERE code=${code} FOR UPDATE`);
			const claimed = await tx.execute(sql`INSERT INTO early_access_invitation_use(invitation_id)
 SELECT i.id FROM early_access_invitation i WHERE i.code=${code} AND ${usable(sql`i`)} RETURNING id`);
			return z.object({ id: z.uuid() }).optional().parse(claimed.rows[0])?.id ?? null;
		});
	}
	async function attach(claim: string, account: string) {
		await db.execute(
			sql`UPDATE early_access_invitation_use SET account_id=${account}::uuid WHERE id=${claim}::uuid AND account_id IS NULL`,
		);
	}
	async function release(claim: string) {
		await db.execute(sql`DELETE FROM early_access_invitation_use WHERE id=${claim}::uuid AND account_id IS NULL`);
	}
	async function releaseAccount(account: string) {
		const freed =
			await db.execute(sql`WITH early AS (DELETE FROM early_access_invitation_use u USING early_access_invitation i
 WHERE u.account_id=${account}::uuid AND i.id=u.invitation_id RETURNING i.code),
 organization AS (DELETE FROM organization_code_use u USING organization_code c
 WHERE u.account_id=${account}::uuid AND u.affiliation_id IS NULL AND c.id=u.code_id RETURNING c.code)
 SELECT code FROM early UNION ALL SELECT code FROM organization LIMIT 1`);
		return z.object({ code: invitationCode }).optional().parse(freed.rows[0])?.code ?? null;
	}
	return { create, list, revoke, usableCode, claim, attach, release, releaseAccount };
}
