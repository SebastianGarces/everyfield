import { sameOwner, type Owner } from "@everyfield/contracts/common";
import { sessionResult } from "@everyfield/contracts/identity";
import * as C from "@everyfield/contracts/organizations";
import type { Database } from "@everyfield/db/client";
import { and, eq, sql } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import "server-only";
import { liveAccess, liveRead, type RequestActor } from "../access/session.ts";
import { liveResidency } from "../access/pipeline.ts";
import { discoveryOpen, witnessHides, type Reader } from "./core.ts";
import { withdrawnOf, withdrawnQuery } from "./history.ts";
import { z } from "zod";

export type Kind = "plant" | "sending_church" | "sending_network" | "discovery" | "account";
export type Viewer = {
	kind: Kind;
	session: Extract<z.infer<typeof sessionResult>, { status: "active" }>["sessionId"];
	accountId: string;
	selected: Owner;
	canManage: boolean;
	access: Parameters<typeof liveRead>[0];
};
const live = (viewer: Pick<Viewer, "access">, admin = false) => liveRead(viewer.access, admin);

export async function namesFor(
	db: Reader,
	viewer: Pick<Viewer, "accountId" | "selected" | "access">,
	ids: string[],
): Promise<Record<string, string>> {
	const unique = [...new Set(ids)];
	if (unique.length === 0) return {};
	const workspace = viewer.selected.kind === "account" ? null : viewer.selected;
	const rows = await db.execute<{ id: string; name: string | null }>(sql`
		SELECT n.* FROM (SELECT p.id, p.name FROM plant p WHERE p.id=ANY(${sql.param(unique)}::uuid[])
		UNION ALL SELECT o.id, o.name FROM organization o WHERE o.id=ANY(${sql.param(unique)}::uuid[])
		UNION ALL SELECT a.id, identity.display_name FROM account a CROSS JOIN LATERAL seat_identity(a.id) identity
		WHERE a.id=ANY(${sql.param(unique)}::uuid[]) AND (a.id=${viewer.accountId} OR ${
			workspace
				? sql`EXISTS (SELECT 1 FROM seat s WHERE s.account_id=a.id AND s.ended_at IS NULL AND (s.plant_id=${workspace.id} OR s.organization_id=${workspace.id}))`
				: sql`false`
		} OR ${
			workspace?.kind === "organization"
				? sql`(EXISTS (SELECT 1 FROM affiliation f WHERE f.account_id=a.id AND f.organization_id=${workspace.id})
					AND NOT ${witnessHides("account", sql`a.id`)})`
				: sql`false`
		})) n WHERE ${live(viewer)}`);
	return Object.fromEntries(rows.rows.flatMap((r) => (r.name ? [[r.id, r.name]] : [])));
}

export function idsIn(page: {
	items: { pair: C.RelationshipPair; actor: { kind: string; accountId?: string } }[];
	activeRelationships: { pair: C.RelationshipPair }[];
}) {
	const pairIds = (p: C.RelationshipPair) => [p.organization.id, p.kind === "discovery" ? p.accountId : p.subject.id];
	return [
		...page.activeRelationships.flatMap((r) => pairIds(r.pair)),
		...page.items.flatMap((i) => [
			...pairIds(i.pair),
			...(i.actor.kind === "account" && i.actor.accountId ? [i.actor.accountId] : []),
		]),
	];
}

const SUBJECT_COLUMN = {
	plant: "plant_id",
	sending_church: "sending_church_id",
	sending_network: null,
	discovery: "account_id",
	account: null,
} as const;

function pendingQuery(viewer: Viewer) {
	const column = SUBJECT_COLUMN[viewer.kind];
	if (!column) return null;
	const subject = viewer.kind === "discovery" ? viewer.accountId : viewer.selected.id;
	return sql`SELECT r.invitation_id, r.organization_id, o.kind AS organization_kind, i.revision::text AS revision, to_char(coalesce(i.resent_at,i.created_at) AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') AS sent_at, r.inviter_description, i.created_at
		FROM relationship_invitation r JOIN invitation i ON i.id = r.invitation_id JOIN organization o ON o.id = r.organization_id
		WHERE r.${sql.raw(column)} = ${subject} AND i.state = 'pending' AND coalesce(i.resent_at,i.created_at) > clock_timestamp() - interval '720 hours'
		AND ${live(viewer)}
		ORDER BY i.created_at DESC LIMIT 50`;
}
const pendingRow = z.object({
	invitation_id: z.string(),
	organization_id: z.string(),
	organization_kind: z.enum(["sending_church", "sending_network"]),
	revision: z.string(),
	sent_at: z.string(),
	inviter_description: z.string(),
	created_at: z.coerce.date(),
});
const pendingOf = (viewer: Viewer, raw: unknown) => {
	const r = pendingRow.parse(raw);
	return C.invitationResult.parse({
		status: "pending",
		invitationId: r.invitation_id,
		pair: pairOf(viewer, { kind: "organization", id: r.organization_id, organizationKind: r.organization_kind }),
		revision: r.revision,
		expiresAt: new Date(new Date(r.sent_at).getTime() + 30 * 86_400_000).toISOString().replace(/\.\d{3}Z$/, "Z"),
		inviterDescription: r.inviter_description,
	});
};

export async function pendingFor(db: Database, viewer: Viewer) {
	const query = pendingQuery(viewer);
	return query ? (await db.execute(query)).rows.map((r) => pendingOf(viewer, r)) : [];
}

/** The invitations a church plant, sending church, Discovery account or organization sent that wait for a reply, and those it withdrew, in one statement. */
export async function readSentInvitations(db: Database, authority: RequestActor, viewer: Viewer, scope: unknown) {
	if (!sameOwner(authority.actor.context.owner, viewer.selected)) return { pending: [], withdrawn: [] };
	const pending = pendingQuery(viewer),
		withdrawn = withdrawnQuery(authority, scope);
	if (!pending || !withdrawn)
		return {
			pending: pending ? (await db.execute(pending)).rows.map((r) => pendingOf(viewer, r)) : [],
			withdrawn: withdrawn ? (await db.execute(withdrawn)).rows.map(withdrawnOf) : [],
		};
	const rows = await db.execute<{ k: "pending" | "withdrawn"; r: unknown }>(
		sql`SELECT 'pending' AS k, to_jsonb(p) AS r FROM (${pending}) p UNION ALL SELECT 'withdrawn', to_jsonb(w) FROM (${withdrawn}) w`,
	);
	const of = (k: "pending" | "withdrawn") => rows.rows.filter((x) => x.k === k).map((x) => x.r);
	return {
		pending: of("pending")
			.map((r) => pendingRow.parse(r))
			.sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
			.map((r) => pendingOf(viewer, r)),
		withdrawn: of("withdrawn")
			.map(withdrawnOf)
			.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.id.localeCompare(a.id)),
	};
}

const linkInvitationRow = z.object({
	id: z.uuid(),
	direction: z.enum(["sent", "received"]),
	other: z.string(),
	other_kind: z.enum(["plant", "sending_church", "sending_network", "discovery"]),
	expires_at: z.coerce.date(),
});
const LINK_INVITATIONS = 50;

export async function linkInvitations(db: Reader, authority: RequestActor) {
	const owner = authority.actor.context.owner;
	const sent =
		owner.kind === "organization"
			? sql`r.sending_church_id=${owner.id}::uuid`
			: owner.kind === "plant"
				? sql`r.plant_id=${owner.id}::uuid`
				: sql`(r.account_id=${owner.id}::uuid AND ${discoveryOpen(sql`r.account_id`)})`;
	const received =
		owner.kind === "organization"
			? sql`(r.organization_id=${owner.id}::uuid
				AND (r.plant_id IS NULL OR NOT ${witnessHides("plant", sql`r.plant_id`)})
				AND (r.account_id IS NULL OR (NOT ${witnessHides("account", sql`r.account_id`)} AND ${discoveryOpen(sql`r.account_id`)})))`
			: sql`false`;
	const found = await db.execute(
		sql`SELECT i.id, CASE WHEN ${sent} THEN 'sent' ELSE 'received' END AS direction,
			CASE WHEN ${sent} THEN o.name ELSE r.inviter_description END AS other,
			CASE WHEN ${sent} THEN o.kind WHEN r.plant_id IS NOT NULL THEN 'plant' WHEN r.account_id IS NOT NULL THEN 'discovery' ELSE 'sending_church' END AS other_kind,
			coalesce(i.resent_at,i.created_at)+interval '720 hours' AS expires_at
		FROM relationship_invitation r JOIN invitation i ON i.id=r.invitation_id JOIN organization o ON o.id=r.organization_id
		WHERE (${sent} OR ${received}) AND i.state='pending' AND coalesce(i.resent_at,i.created_at)>clock_timestamp()-interval '720 hours'
			AND ${liveRead(liveAccess(authority))}
		ORDER BY i.created_at DESC, i.id LIMIT ${LINK_INVITATIONS + 1}`,
	);
	const rows = found.rows.map((raw) => linkInvitationRow.parse(raw));
	return {
		items: rows.slice(0, LINK_INVITATIONS).map((r) => ({
			invitationId: r.id,
			direction: r.direction,
			other: r.other,
			otherKind: r.other_kind,
			expiresAt: r.expires_at.toISOString(),
		})),
		completeness: rows.length > LINK_INVITATIONS ? ("partial" as const) : ("complete" as const),
	};
}

export function pairOf(
	viewer: Viewer,
	organization: { kind: "organization"; id: string; organizationKind: "sending_church" | "sending_network" },
) {
	if (viewer.kind === "discovery")
		return C.relationshipPair.parse({ kind: "discovery", accountId: viewer.accountId, organization });
	if (viewer.kind === "plant")
		return C.relationshipPair.parse({ kind: "plant", subject: viewer.selected, organization });
	return C.relationshipPair.parse({ kind: "sending_church", subject: viewer.selected, organization });
}

export async function targetsFor(db: Database, viewer: Viewer, active: Set<string>) {
	if (viewer.kind === "sending_network") return [];
	const rows = await db
		.select({ id: t.organization.id, kind: t.organization.kind, name: t.organization.name })
		.from(t.organization)
		.where(
			and(
				viewer.kind === "sending_church" ? eq(t.organization.kind, "sending_network") : undefined,
				live(viewer, true),
			),
		)
		.orderBy(t.organization.name)
		.limit(500);
	return rows
		.filter((r) => r.id !== viewer.selected.id && !active.has(r.id))
		.map((r) => ({
			pair: pairOf(viewer, { kind: "organization", id: r.id, organizationKind: r.kind }),
			name: r.name,
		}));
}

export async function workspaceZone(db: Database, owner: { kind: "plant" | "organization"; id: string }) {
	const [r] =
		owner.kind === "plant"
			? await db.select({ zone: t.plant.timezone }).from(t.plant).where(eq(t.plant.id, owner.id))
			: await db.select({ zone: t.organization.timezone }).from(t.organization).where(eq(t.organization.id, owner.id));
	return r?.zone ?? "UTC";
}

export async function subjectFacts(db: Database, viewer: Viewer, deviceZone = "UTC") {
	if (viewer.kind === "discovery" || viewer.kind === "account") {
		const [a] = await db
			.select({ revision: t.account.revision, zone: t.account.personal_timezone })
			.from(t.account)
			.where(and(eq(t.account.id, viewer.accountId), live(viewer)));
		return { revision: String(a?.revision ?? "0"), zone: a?.zone ?? deviceZone };
	}
	if (viewer.kind === "plant") {
		const [p] = await db
			.select({ revision: t.plant.revision, zone: t.plant.timezone })
			.from(t.plant)
			.where(and(eq(t.plant.id, viewer.selected.id), live(viewer)));
		return { revision: String(p?.revision ?? "0"), zone: p?.zone ?? "UTC" };
	}
	const [o] = await db
		.select({ revision: t.organization.revision, zone: t.organization.timezone })
		.from(t.organization)
		.where(and(eq(t.organization.id, viewer.selected.id), live(viewer)));
	return { revision: String(o?.revision ?? "0"), zone: o?.zone ?? "UTC" };
}

const residencyRow = z.object({
	id: z.uuid(),
	organization_id: z.uuid(),
	organization_kind: z.enum(["sending_church", "sending_network"]),
	organization_name: z.string(),
	revision: z.string(),
	consent_revision: z.string(),
	ended: z.boolean(),
	own: z.boolean(),
	share_foundations: z.boolean(),
	share_milestones: z.boolean(),
});

export async function residencyLinks(db: Reader, viewer: Viewer, linkId?: string) {
	if (linkId !== undefined && !z.uuid().safeParse(linkId).success) return [];
	const rows = await db.execute(
		sql`SELECT l.id, l.organization_id, o.kind AS organization_kind, o.name AS organization_name, l.revision::text AS revision,
		l.consent_revision::text AS consent_revision, l.ended_at IS NOT NULL AS ended, ${liveResidency} AS own, l.share_foundations, l.share_milestones
		FROM residency_link l JOIN organization o ON o.id=l.organization_id
		WHERE l.account_id=${viewer.accountId}::uuid${linkId ? sql` AND l.id=${linkId}::uuid` : sql``} AND ${live(viewer)}
		ORDER BY l.accepted_at DESC LIMIT 20`,
	);
	return rows.rows.map((raw) => {
		const r = residencyRow.parse(raw);
		const organization = { kind: "organization", id: r.organization_id, organizationKind: r.organization_kind };
		return {
			linkId: r.id,
			organizationName: r.organization_name,
			linkRevision: r.revision,
			sharing: C.residencySharingResult.parse(
				r.ended
					? { status: "ended", linkId: r.id }
					: r.own
						? {
								status: "active",
								linkId: r.id,
								organization,
								consentRevision: r.consent_revision,
								choices: { shareFoundations: r.share_foundations, shareMilestones: r.share_milestones },
							}
						: { status: "unavailable" },
			),
		};
	});
}
