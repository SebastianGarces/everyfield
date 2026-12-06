import "server-only";
import type { Database } from "@everyfield/db/client";
import { eq, sql } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { organizationNameRequest } from "@everyfield/contracts/identity";
import { transaction } from "./budget.ts";

const KIND = { sending_church: "sending_church", network: "sending_network" } as const;
const held = z.object({
	id: z.uuid(),
	state: z.enum(["pending_domain", "active"]),
	kind: z.enum(["planter", "sending_church", "network", "discovery"]),
	name: z.string().nullable(),
	verified: z.boolean(),
	seated: z.boolean(),
});
const now = sql<Date>`clock_timestamp()`.mapWith((value: string) => new Date(value));

export async function nameOrganization(db: Database, session: string, input: unknown) {
	const typed = organizationNameRequest.safeParse(input);
	if (!typed.success) return "invalid" as const;
	return provisionOrganization(db, session, typed.data.organizationName);
}

export async function provisionOrganization(db: Database, session: string, typed: string | null = null) {
	return transaction(db, async (tx) => {
		const found = held.safeParse(
			(
				await tx.execute(sql`SELECT a.id,a.registration_state AS state,a.registration_kind AS kind,
 a.registration_organization_name AS name,i.verified,EXISTS(SELECT FROM seat s WHERE s.account_id=a.id AND s.ended_at IS NULL) AS seated
 FROM invitation_identity(${session}::uuid) i JOIN account a ON a.id=i.account_id FOR UPDATE OF a`)
			).rows[0],
		);
		if (!found.success) return null;
		const a = found.data,
			name = a.name ?? typed;
		if (a.state !== "pending_domain" || !a.verified || a.seated || !name) return a.state;
		if (a.kind !== "sending_church" && a.kind !== "network") return a.state;
		const organizationId = randomUUID(),
			seatId = randomUUID(),
			eventKey = `registration/${a.id}`;
		await tx.insert(t.organization).values({
			id: organizationId,
			kind: KIND[a.kind],
			name,
			timezone: "America/Chicago",
			material_revision: "1",
		});
		await tx.insert(t.seat).values({
			id: seatId,
			account_id: a.id,
			organization_id: organizationId,
			role: "owner",
			accepted_at: now,
		});
		await tx
			.update(t.account)
			.set({
				registration_state: "active",
				registration_organization_name: null,
				revision: sql`${t.account.revision}+1`,
			})
			.where(eq(t.account.id, a.id));
		const event = { tenant_id: organizationId, actor_id: a.id, kind: "create", event_key: eventKey } as const;
		await tx.insert(t.audit_event).values([
			{ ...event, subject_id: organizationId, action: "identity.domain_accepted" },
			{ ...event, subject_id: seatId, action: "membership.created" },
		]);
		return "active" as const;
	});
}
