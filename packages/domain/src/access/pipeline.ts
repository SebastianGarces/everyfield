import {
	organizationPersonRequest,
	ownResidencyProjection,
	pipelineAccessResult,
	pipelineDuty,
} from "@everyfield/contracts/access";
import { owner, type Owner, type sessionId } from "@everyfield/contracts/common";
import { and, eq, isNull, sql, type SQL } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import "server-only";
import { z } from "zod";
import { currentActor, liveOwner, liveRead, observedActor, type WriteTx } from "./session.ts";

const responsibleFor = (organizationId: SQL, personId: SQL, seatId: string) =>
	sql<boolean>`EXISTS(SELECT FROM pipeline_person dp WHERE dp.organization_id=${organizationId}
 AND dp.person_id=${personId} AND dp.responsible_seat_id=${seatId}::uuid)`;

const directs = (organizationId: SQL, personId: SQL, seatId: string) =>
	sql<boolean>`EXISTS(SELECT FROM development_enrollment de JOIN development_program dg
 ON dg.id=de.program_id AND dg.organization_id=de.organization_id WHERE de.organization_id=${organizationId}
 AND de.person_id=${personId} AND de.status='active' AND dg.director_seat_id=${seatId}::uuid)`;

export const seesLinkedPerson = (
	actor: { context: { kind: string; role?: string; seatId?: string } },
	organizationId: SQL,
	accountId: SQL,
) => {
	if (actor.context.kind !== "seat" || !actor.context.seatId) return sql<boolean>`false`;
	if (isAdministrator(actor)) return sql<boolean>`true`;
	const seat = actor.context.seatId;
	return sql<boolean>`EXISTS(SELECT FROM person lp WHERE lp.tenant_id=${organizationId} AND lp.organization_id=${organizationId}
 AND lp.plant_id IS NULL AND lp.state='live' AND lp.linked_account_id=${accountId}
 AND (${responsibleFor(organizationId, sql`lp.id`, seat)} OR ${directs(organizationId, sql`lp.id`, seat)}))`;
};

export async function readPipelinePerson(
	tx: WriteTx,
	session: z.infer<typeof sessionId>,
	selected: Owner,
	raw: unknown,
) {
	const input = organizationPersonRequest.safeParse(raw);
	const unavailable = () => ({ status: "unavailable" }) satisfies z.output<typeof pipelineAccessResult>;
	if (!input.success || selected.kind !== "organization") return unavailable();
	const actor = await currentActor(tx, session, selected, false);
	if (actor.status !== "active" || actor.context.kind !== "seat") return unavailable();
	const person = await tx
		.select({ id: tables.person.id })
		.from(tables.person)
		.where(
			and(
				and(
					and(
						and(eq(tables.person.id, input.data.personId), eq(tables.person.tenant_id, selected.id)),
						eq(tables.person.organization_id, selected.id),
					),
					isNull(tables.person.plant_id),
				),
				eq(tables.person.state, "live"),
			),
		);

	if (person.length !== 1) return unavailable();
	const duties: z.input<typeof pipelineDuty>[] = [];
	if (isAdministrator(actor)) duties.push({ kind: "organization_administration", canReadStaffNotes: true });
	const held = await tx.execute<{ responsible: boolean; director: boolean }>(
		sql`SELECT ${responsibleFor(sql`${selected.id}::uuid`, sql`${input.data.personId}::uuid`, actor.context.seatId)} AS responsible,
		${directs(sql`${selected.id}::uuid`, sql`${input.data.personId}::uuid`, actor.context.seatId)} AS director`,
	);
	const [staff, director] = [held.rows[0]?.responsible === true, held.rows[0]?.director === true];
	if (staff) duties.push({ kind: "responsible_staff", canReadStaffNotes: true });
	if (director) duties.push({ kind: "program_director", canReadStaffNotes: false });
	return duties.length
		? ({ status: "allowed", organization: selected, personId: input.data.personId, duties } satisfies z.output<
				typeof pipelineAccessResult
			>)
		: unavailable();
}

export const liveResidency = sql<boolean>`(l.ended_at IS NULL AND l.accepted_at<=clock_timestamp()
 AND EXISTS(SELECT FROM affiliation a WHERE a.id=l.affiliation_id AND a.organization_id=l.organization_id
  AND a.account_id=l.account_id AND a.ended_at IS NULL AND a.accepted_at<=clock_timestamp())
 AND EXISTS(SELECT FROM invitation i WHERE i.id=l.invitation_id AND i.tenant_id=l.organization_id
  AND i.accepted_account_id=l.account_id AND i.state='accepted' AND i.purpose='residency_link' AND i.resident_person_id=l.person_id)
 AND EXISTS(SELECT FROM person p WHERE p.id=l.person_id AND p.tenant_id=l.organization_id
  AND p.linked_account_id=l.account_id AND p.state='live'))`;

export const reviewShared = sql<boolean>`(r.withdrawn_at IS NULL
 AND EXISTS(SELECT FROM seat rs WHERE rs.id=r.reviewer_seat_id AND rs.organization_id=r.organization_id
  AND rs.ended_at IS NULL AND rs.accepted_at<=clock_timestamp())
 AND EXISTS(SELECT FROM person_note rn WHERE rn.id=r.note_id AND rn.tenant_id=r.organization_id AND rn.removed_at IS NULL)
 AND NOT EXISTS(SELECT FROM organization_person_removal rw WHERE rw.person_record_id=r.person_id
  AND rw.organization_id=r.organization_id))`;

export async function readOwnResidency(
	tx: WriteTx,
	session: z.infer<typeof sessionId>,
	organization: Owner,
	raw: unknown,
) {
	const input = organizationPersonRequest.safeParse(raw);
	if (!input.success || organization.kind !== "organization" || !(await liveOwner(tx, organization, false)))
		return null;
	const observed = observedActor(tx, session);
	const accountId = observed
		? observed.accountId
		: (await tx.execute<{ account_id: string }>(sql`SELECT account_id FROM live_session(${session})`)).rows[0]
				?.account_id;
	if (!accountId) return null;
	const live = liveRead({ session, owner: owner.parse({ kind: "account", id: accountId }) });
	const links = (
		await tx.execute<{ id: string; revision: string }>(
			sql`SELECT l.id, l.revision::text AS revision FROM residency_link l WHERE l.organization_id=${organization.id}::uuid
			AND l.person_id=${input.data.personId}::uuid AND l.account_id=${accountId}::uuid AND ${liveResidency} AND ${live}`,
		)
	).rows;

	const [link] = links;
	if (links.length !== 1 || !link) return null;
	return ownResidencyProjection.parse({
		organization,
		personId: input.data.personId,
		linkId: link.id,
		revision: link.revision,
	});
}

export const ownResidency = (
	session: z.infer<typeof sessionId>,
	account: Owner,
	link: { organizationId: SQL; personId: SQL },
) => sql<boolean>`(EXISTS(SELECT FROM organization ro JOIN tenant rt ON rt.id=ro.id WHERE ro.id=${link.organizationId}
  AND rt.kind='organization' AND NOT EXISTS(SELECT FROM lifecycle_witness w WHERE w.opaque_subject_id=ro.id
   AND w.kind='organization' AND w.state NOT IN ('active','cancelled')))
 AND (SELECT count(*) FROM residency_link l WHERE l.organization_id=${link.organizationId} AND l.person_id=${link.personId}
  AND l.account_id=${account.id}::uuid AND ${liveResidency} AND ${liveRead({ session, owner: account })})=1)`;

const isAdministrator = (actor: { context: { kind: string; role?: string } }) =>
	actor.context.kind === "seat" && actor.context.role !== "member";
