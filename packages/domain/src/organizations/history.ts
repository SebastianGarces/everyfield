import { and, or, eq, desc, sql } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import type { Database } from "@everyfield/db/client";
import { z } from "zod";
import { owner, recordId, eventId, accountId, tenantId } from "@everyfield/contracts/common";
import * as Q from "@everyfield/contracts/organizations";
import type { OrganizationAdapter } from "@everyfield/contracts/organizations";
import { liveAccess, liveRead, type RequestActor } from "../access/session.ts";
import {
	administrator,
	currentActor,
	loadAffiliations,
	projection,
	sameOwner,
	unavailable,
	witnessHides,
	type Actor,
	type Reader,
} from "./core.ts";
import type { WriteTx } from "../access/session.ts";
import { seesLinkedPerson } from "../access/pipeline.ts";
const historyRow = z.object({
	id: eventId,
	pair: Q.relationshipPair,
	reason: z.string().nullable(),
	source_invitation_id: recordId.nullable(),
	kind: z.enum(["accept", "remove"]),
	occurred_at: z.coerce.date(),
	recorded_at: z.coerce.date(),
	actor_id: accountId.nullable(),
	actor_token: z.string().nullable(),
	tenant_id: tenantId,
});
const endpointOf = (scope: Q.RelationshipHistoryScope) =>
	"plant" in scope
		? scope.plant
		: "sendingChurch" in scope
			? scope.sendingChurch
			: "organization" in scope
				? scope.organization
				: owner.parse({ kind: "account", id: scope.discoveryAccountId });
async function historyFor(db: Reader, actor: Actor, raw: unknown) {
	const q = Q.relationshipHistoryRequest.parse(raw),
		scope = Q.relationshipHistoryScope.parse(
			"plant" in q
				? { plant: q.plant }
				: "sendingChurch" in q
					? { sendingChurch: q.sendingChurch }
					: "organization" in q
						? { organization: q.organization }
						: { discoveryAccountId: q.discoveryAccountId },
		);
	const endpoint = endpointOf(scope);
	if (!sameOwner(actor.context.owner, endpoint)) return unavailable();
	if (endpoint.kind === "account") {
		const d = await db
			.select({ id: tables.discovery.id })
			.from(tables.discovery)
			.where(eq(tables.discovery.account_id, endpoint.id));
		if (d.length !== 1) return unavailable();
	}
	const where =
		"plant" in scope
			? eq(tables.affiliation.plant_id, endpoint.id)
			: "sendingChurch" in scope
				? eq(tables.affiliation.sending_church_id, endpoint.id)
				: "discoveryAccountId" in scope
					? eq(tables.affiliation.account_id, endpoint.id)
					: or(
							eq(tables.affiliation.organization_id, endpoint.id),
							eq(tables.affiliation.sending_church_id, endpoint.id),
						);
	const visible =
		"organization" in scope
			? sql`(${tables.affiliation.account_id} IS NULL OR ${seesLinkedPerson(actor, sql`${tables.affiliation.organization_id}`, sql`${tables.affiliation.account_id}`)})`
			: sql`true`;
	const subject =
		"organization" in scope
			? sql`${tables.audit_event.subject_id}=ANY(ARRAY[${tables.affiliation.id}]||ARRAY(SELECT r.id FROM residency_link r
				WHERE r.affiliation_id=${tables.affiliation.id}))`
			: eq(tables.affiliation.id, tables.audit_event.subject_id);
	const linked =
		"organization" in scope
			? sql`(NOT EXISTS(SELECT FROM residency_link r WHERE r.affiliation_id=${tables.affiliation.id})
				OR EXISTS(SELECT FROM residency_link r WHERE r.affiliation_id=${tables.affiliation.id} AND r.ended_at IS NULL))`
			: sql`true`;
	const links = await loadAffiliations(
		db,
		sql`${where} AND ${tables.affiliation.ended_at} IS NULL AND ${visible} AND ${linked}`,
	);
	const activeRelationships = links
		.filter((a) => a.active)
		.map((a) => projection(a))
		.filter(
			(p) => Q.hasHistoryEndpoint(scope, p.pair) && (!q.pair || JSON.stringify(q.pair) === JSON.stringify(p.pair)),
		)
		.slice(0, 100);
	const rows = await db
		.select({
			id: tables.audit_event.id,
			pair: sql`coalesce(${tables.audit_event.metadata}->'pair',jsonb_build_object('kind','discovery',
				'accountId',${tables.affiliation.account_id},'organization',jsonb_build_object('kind','organization',
				'id',${tables.affiliation.organization_id},
				'organizationKind',(SELECT o.kind FROM organization o WHERE o.id=${tables.affiliation.organization_id}))))`,
			reason: tables.audit_event.reason,
			source_invitation_id: sql`${tables.audit_event.metadata}->>'sourceInvitationId'`,
			kind: tables.audit_event.kind,
			occurred_at: tables.audit_event.occurred_at,
			recorded_at: tables.audit_event.recorded_at,
			actor_id: tables.audit_event.actor_id,
			actor_token: tables.audit_event.actor_token,
			tenant_id: tables.audit_event.tenant_id,
		})
		.from(tables.audit_event)
		.innerJoin(tables.affiliation, subject)
		.where(
			and(
				where,
				visible,
				sql`CASE WHEN ${tables.audit_event.subject_id}=${tables.affiliation.id} THEN ${tables.audit_event.metadata} ? 'pair'
					ELSE ${tables.audit_event.kind}='remove' END`,
				q.after
					? sql`(${tables.audit_event.occurred_at},${tables.audit_event.id})<(SELECT x.occurred_at,x.id FROM audit_event x WHERE x.id=${q.after}::uuid)`
					: undefined,
			),
		)
		.orderBy(desc(tables.audit_event.occurred_at), desc(tables.audit_event.id))
		.limit(101);
	const items = rows
		.map((r) => historyRow.parse(r))
		.filter(
			(r) => Q.hasHistoryEndpoint(scope, r.pair) && (!q.pair || JSON.stringify(q.pair) === JSON.stringify(r.pair)),
		)
		.slice(0, 100)
		.map((r) => ({
			id: r.id,
			pair: r.pair,
			event: r.kind === "accept" ? "approved" : "ended",
			reason:
				administrator(actor) || endpoint.kind === "account"
					? { status: "available", value: r.reason }
					: { status: "withheld" },
			occurredAt: r.occurred_at.toISOString(),
			recordedAt: r.recorded_at.toISOString(),
			actor: r.actor_id
				? { kind: "account", accountId: r.actor_id }
				: { kind: "deleted_account", token: r.actor_token ?? "removed" },
			by: r.tenant_id === r.pair.organization.id ? "organization" : "subject",
			sourceInvitationId: r.source_invitation_id,
		}));
	const cursor = rows.length > 100 ? rows[99] : undefined;
	return Q.relationshipHistoryResult.parse({
		status: "available",
		scope,
		activeRelationships,
		items,
		next: cursor ? recordId.parse(cursor.id) : null,
		completeness: links.length > 100 ? "partial" : "complete",
	});
}
export const getHistory: OrganizationAdapter<WriteTx>["associations.getHistory"] = async (
	tx,
	session,
	selected,
	raw,
) => {
	const actor = await currentActor(tx, session, selected);
	if (actor.status !== "active") return unavailable();
	return historyFor(tx, actor, raw);
};
export const readHistory = (db: Database, authority: RequestActor, raw: unknown) =>
	historyFor(db, authority.actor, raw);

const withdrawnRow = z.object({
	id: eventId,
	invitation_id: recordId,
	occurred_at: z.coerce.date(),
	actor_id: accountId.nullable(),
	actor_token: z.string().nullable(),
	plant_id: recordId.nullable(),
	account_id: accountId.nullable(),
	sending_church_id: recordId.nullable(),
	organization_id: recordId,
	organization_kind: z.enum(["sending_church", "sending_network"]),
	subject_kind: z.enum(["sending_church", "sending_network"]).nullable(),
});
const WITHDRAWN = 50;

export function withdrawnQuery(authority: RequestActor, raw: unknown) {
	const scope = Q.relationshipHistoryScope.parse(raw),
		actor = authority.actor;
	const endpoint = endpointOf(scope);
	if (!sameOwner(actor.context.owner, endpoint)) return null;
	if ("organization" in scope && !administrator(actor)) return null;
	const where =
		"plant" in scope
			? sql`r.plant_id=${endpoint.id}::uuid`
			: "sendingChurch" in scope
				? sql`r.sending_church_id=${endpoint.id}::uuid`
				: "discoveryAccountId" in scope
					? sql`r.account_id=${endpoint.id}::uuid`
					: sql`r.organization_id=${endpoint.id}::uuid AND (r.plant_id IS NULL OR NOT ${witnessHides("plant", sql`r.plant_id`)})
						AND (r.account_id IS NULL OR NOT ${witnessHides("account", sql`r.account_id`)})`;
	return sql`SELECT a.id,a.subject_id AS invitation_id,a.occurred_at,a.actor_id,a.actor_token,r.plant_id,r.account_id,
		r.sending_church_id,r.organization_id,o.kind AS organization_kind,s.kind AS subject_kind
		FROM audit_event a JOIN relationship_invitation r ON r.invitation_id=a.subject_id
		JOIN organization o ON o.id=r.organization_id LEFT JOIN organization s ON s.id=r.sending_church_id
		WHERE a.kind='revoke' AND a.action='invitation.revoked' AND a.tenant_id=coalesce(r.plant_id,r.sending_church_id,r.account_id)
		AND ${where} AND ${liveRead(liveAccess(authority))}
		ORDER BY a.occurred_at DESC,a.id DESC LIMIT ${WITHDRAWN}`;
}

export async function readWithdrawnInvitations(db: Reader, authority: RequestActor, raw: unknown) {
	const query = withdrawnQuery(authority, raw);
	return query ? (await db.execute(query)).rows.map(withdrawnOf) : [];
}

export function withdrawnOf(raw: unknown) {
	const r = withdrawnRow.parse(raw);
	const organization = { kind: "organization", id: r.organization_id, organizationKind: r.organization_kind };
	return Q.withdrawnInvitation.parse({
		id: r.id,
		invitationId: r.invitation_id,
		pair: r.plant_id
			? { kind: "plant", subject: { kind: "plant", id: r.plant_id }, organization }
			: r.account_id
				? { kind: "discovery", accountId: r.account_id, organization }
				: {
						kind: "sending_church",
						subject: { kind: "organization", id: r.sending_church_id, organizationKind: r.subject_kind },
						organization,
					},
		occurredAt: r.occurred_at.toISOString(),
		actor: r.actor_id
			? { kind: "account", accountId: r.actor_id }
			: { kind: "deleted_account", token: r.actor_token ?? "removed" },
	});
}
