import {
	accountId,
	owner,
	revision as revisionId,
	tenantId,
	timeZone,
	nextRevision,
	type TimeZone,
} from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/onboarding";
import { organizationOwner, plantOwner, sharingChoices } from "@everyfield/contracts/organizations";
import { and, eq, isNull, sql } from "@everyfield/db/query";
import { canonicalTimeZone } from "@everyfield/db/schema";
import * as t from "@everyfield/db/tables";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { currentActor, liveOwner } from "../access/session.ts";
import { setAuditDetails, type AuditWrite } from "../operations/writes.ts";
import {
	affiliationJson,
	choices,
	loadAffiliations,
	lockingAffiliations,
	pairOf,
	type RelationshipNotice,
} from "../organizations/core.ts";
import { codeLinkColumns, codeLinkOf, codeLinkWrites, withCodeLink, type CodeLink } from "../organizations/codes.ts";
import { accountPersonProducer } from "../people/index.ts";
import { creationEntry } from "../phases/creation-entry/index.ts";
import { normalizeDescription } from "@everyfield/contracts/tasks";
import { carryTasks } from "../tasks/writes.ts";
import {
	actor,
	begin,
	deny,
	event,
	finish,
	now,
	parse,
	reply,
	revision,
	seatless,
	type NewCommand,
	type Tx,
	type WriteContext,
} from "./core.ts";
import { ownReading } from "./reading.ts";
import { doneSteps, starter } from "./steps.ts";

export interface OnboardingEffects {
	relationships(tx: Tx, inputs: readonly RelationshipNotice[]): Promise<void>;
	enqueue(
		tx: Tx,
		input: {
			accountId: string;
			address: string;
			operationId: string;
			kind: "plant_created" | "discovery_created";
			plantId: string | null;
		},
		command: AuditWrite,
	): Promise<void>;
}

const off = {
	people: false,
	meetings: false,
	tasks: false,
	ministry_teams: false,
	wiki: false,
	activity: false,
	shared_findings: false,
} satisfies z.output<typeof sharingChoices>;
export const pending = { status: "pending" } as const;
const startRow = z.object({ seats: z.number().int(), setup: z.boolean(), discovery: z.boolean() });
const conversionStart = z.object({
	seats: z.number().int(),
	discovery: z.object({ id: z.uuid(), revision: revisionId, converted: z.boolean(), steps: z.unknown() }).nullable(),
	links: z.array(affiliationJson),
	coded: z.array(z.uuid()),
});
function liveAffiliationsOf(accountId: string) {
	const where = and(eq(t.affiliation.account_id, accountId), isNull(t.affiliation.ended_at));
	if (!where) throw Error("An affiliation filter has no condition");
	return where;
}
export async function profile(tx: Tx, accountId: string, d: typeof t.discovery.$inferSelect) {
	const links = (await loadAffiliations(tx, liveAffiliationsOf(accountId))).filter((a) => a.active);
	const coded = new Set(
		links.length
			? (
					await tx
						.select({ id: t.organization_code_use.affiliation_id })
						.from(t.organization_code_use)
						.where(eq(t.organization_code_use.account_id, accountId))
				).map((u) => u.id)
			: [],
	);
	const relationships = links.map(
		(a) =>
			({
				relationshipId: a.id,
				organization: organizationOwner.parse(pairOf(a).organization),
				revision: a.revision,
				consentRevision: a.consent_revision,
				choices: choices(a),
				fromCode: coded.has(a.id),
			}) satisfies z.output<typeof c.discoveryRelationship>,
	);
	return {
		discoveryId: d.id,
		revision: d.revision,
		relationships,
		reading: await ownReading(tx, accountId),
		documentProposals: [],
	};
}
function supportedZone(input: TimeZone): TimeZone {
	try {
		return timeZone.parse(canonicalTimeZone(input));
	} catch {
		return deny("invalid_input");
	}
}
async function eligible(tx: Tx, ctx: WriteContext, kind: "planter" | "discovery") {
	if (ctx.selected.kind !== "account") deny("unavailable");
	const a = await actor(tx, ctx, true, true);
	if (a.account.registration_state === "pending_domain" && a.account.registration_kind !== kind) deny("unavailable");
	if (!a.principal?.verified) deny("unavailable");
	return { ...a, principal: a.principal };
}
function leadRole(cx: NewCommand, plantId: string, personId: string) {
	const lead = { teamId: randomUUID(), roleId: randomUUID(), personId };
	cx.writes.push(
		sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source,leader_role_id)
 VALUES (${lead.teamId}::uuid,${plantId}::uuid,'Leadership','forming',0,${personId}::uuid,'role_derived',${lead.roleId}::uuid)`,
		sql`INSERT INTO team_role(id,plant_id,team_id,name,leadership,sort_order)
 VALUES (${lead.roleId}::uuid,${plantId}::uuid,${lead.teamId}::uuid,'Lead pastor',true,0)`,
		sql`INSERT INTO team_tenure(plant_id,role_id,person_id,started_on) SELECT ${plantId}::uuid,${lead.roleId}::uuid,
 ${personId}::uuid,(clock_timestamp() AT TIME ZONE timezone)::date FROM plant WHERE id=${plantId}::uuid`,
	);
	return lead;
}
async function provision(
	tx: Tx,
	cx: NewCommand,
	account: typeof t.account.$inferSelect,
	input: z.infer<typeof c.plantBasics>,
	zone: TimeZone,
	displayName: string,
	leads: boolean,
) {
	const plantId = randomUUID(),
		seatId = randomUUID(),
		entry = creationEntry(tx, cx, plantId);
	const placed = await tx.execute(sql`WITH p AS (${tx
		.insert(t.plant)
		.values({
			id: plantId,
			name: input.name,
			timezone: zone,
			warning_days: 7,
			alert_days: 14,
			digest_weekday: 0,
			digest_hour: 16,
			phase: 1,
			material_revision: "1",
			city: input.locality?.city ?? null,
			state_province: input.locality?.stateProvince ?? null,
			country: input.locality?.country ?? null,
			lead_answer: leads ? "yes" : null,
		})
		.getSQL()} RETURNING id),
 s AS (INSERT INTO seat(id,account_id,plant_id,role,accepted_at) SELECT ${seatId}::uuid, ${account.id}::uuid, p.id, 'owner', clock_timestamp() FROM p RETURNING id),
 e AS (${entry.insert(sql`p`)})
 SELECT (SELECT count(*) FROM s)::int AS seats, (extract(epoch FROM (SELECT recorded_at FROM e))*1000)::float8 AS recorded`);
	const row = z.object({ seats: z.literal(1), recorded: z.number() }).parse(placed.rows[0]);
	const linked = await accountPersonProducer.ensureAccountPerson(tx, {
		accountId: accountId.parse(account.id),
		owner: { kind: "plant", id: tenantId.parse(plantId) },
		selection: { kind: "first", displayName },
	});
	if (linked.status !== "ok" || linked.value.status !== "linked") deny("unavailable");
	const creation = await entry.recorded(new Date(row.recorded));
	const assignment = leads ? leadRole(cx, plantId, linked.value.personId) : null;
	cx.writes.push(
		tx.insert(t.onboarding_setup).values({
			plant_id: plantId,
			account_id: account.id,
			creation_operation_id: cx.id,
			lead: assignment
				? { answer: "yes", assignment, savedAt: new Date(row.recorded).toISOString() }
				: { answer: "pending" },
			journey: pending,
			launch: pending,
			people_step: "pending",
		}),
		tx
			.update(t.account)
			.set({ registration_state: "active", revision: sql`${t.account.revision}+1` })
			.where(eq(t.account.id, account.id)),
	);
	await event(tx, cx, plantId, "plant.created", "create");
	await event(tx, cx, seatId, "membership.created", "create");
	if (assignment) await event(tx, cx, plantId, "roles.changed", "assign", tenantId.parse(plantId));
	return {
		plant: plantOwner.parse({ kind: "plant", id: plantId }),
		revision: "1",
		materialRevision: "2",
		currentPhase: 1,
		ownerSeat: { seatId, role: "owner", personId: linked.value.personId },
		creation,
	};
}
async function connectByCode(
	tx: Tx,
	cx: NewCommand,
	link: CodeLink,
	subject: { kind: "plant"; id: string; name: string } | { kind: "discovery"; accountId: string; name: string },
) {
	const id = randomUUID(),
		plant = subject.kind === "plant";
	await tx.insert(t.affiliation).values({
		id,
		plant_id: plant ? subject.id : null,
		account_id: plant ? null : subject.accountId,
		organization_id: link.organization.id,
		accepted_at: now,
		recognition_operation_id: cx.id,
		share_people: plant,
		share_meetings: plant,
		share_tasks: plant,
		share_ministry_teams: plant,
		share_wiki: plant,
		share_activity: plant,
		shared_findings: plant,
	});
	const pair = plant
		? { kind: "plant", subject: { kind: "plant", id: subject.id }, organization: link.organization }
		: { kind: "discovery", accountId: subject.accountId, organization: link.organization };
	const approved = await event(
		tx,
		cx,
		id,
		"affiliation.approved",
		"accept",
		tenantId.parse(plant ? subject.id : subject.accountId),
	);
	setAuditDetails(cx, approved, { pair, sourceInvitationId: null }, null);
	cx.writes.push(...codeLinkWrites(link, subject, id, cx.id));
	return id;
}
async function currentCreation<
	T extends { plant: { id: string }; currentPhase: number; revision: string; materialRevision: string },
>(tx: Tx, ctx: WriteContext, value: T) {
	if (!(await liveOwner(tx, owner.parse({ kind: "plant", id: value.plant.id })))) deny("unavailable");
	const [plant] = await tx.select().from(t.plant).where(eq(t.plant.id, value.plant.id));
	if (!plant) deny("unavailable");
	const current = await currentActor(tx, ctx.session, { kind: "plant", id: tenantId.parse(plant.id) });
	if (current.status !== "active" || current.context.kind !== "seat" || current.context.role !== "owner")
		deny("unavailable");
	return {
		...value,
		status: "existing",
		currentPhase: plant.phase,
		revision: plant.revision,
		materialRevision: plant.material_revision,
	};
}
export function creation(effects: OnboardingEffects) {
	return {
		async createPlant(tx: Tx, ctx: WriteContext, raw: unknown) {
			return reply(tx, async () => {
				const q = parse(c.createPlantRequest, raw),
					zone = supportedZone(q.input.timeZone),
					a = await eligible(tx, ctx, "planter");
				const cx = await begin(tx, ctx, a.account.id, "onboarding.createPlant", q);
				if (cx.kind === "replay")
					return c.createPlantResult.parse(await currentCreation(tx, ctx, c.createPlantResult.parse(cx.value)));
				const started = (
					await tx.execute(sql`SELECT (SELECT count(*) FROM (SELECT id FROM seat WHERE account_id=${a.account.id}::uuid
 AND ended_at IS NULL FOR UPDATE) s)::int AS seats, EXISTS(SELECT FROM onboarding_setup WHERE account_id=${a.account.id}::uuid) AS setup,
 EXISTS(SELECT FROM discovery WHERE account_id=${a.account.id}::uuid) AS discovery, ${codeLinkColumns} ${withCodeLink(a.account.id)}`)
				).rows[0];
				const state = startRow.parse(started);
				if (state.seats || state.setup) deny("active_seat_conflict");
				if (state.discovery) deny("association_resolution_required");
				revision(q.expectedRevision, a.account.revision);
				const result = await provision(tx, cx, a.account, q.input, zone, a.principal.display_name, false);
				const link = codeLinkOf(started);
				if (link) await connectByCode(tx, cx, link, { kind: "plant", id: result.plant.id, name: q.input.name });
				await effects.enqueue(
					tx,
					{
						accountId: a.account.id,
						address: a.principal.email,
						operationId: cx.id,
						kind: "plant_created",
						plantId: result.plant.id,
					},
					cx,
				);
				const facts = result;
				return finish(tx, cx, c.createPlantResult, () => ({
					status: "created",
					...facts,
					initialSharing: off,
				}));
			});
		},
		async createDiscovery(tx: Tx, ctx: WriteContext, raw: unknown) {
			return reply(tx, async () => {
				const q = parse(c.createDiscoveryRequest, raw),
					a = await eligible(tx, ctx, "discovery");
				const cx = await begin(tx, ctx, a.account.id, "discovery.create", q);
				if (cx.kind === "replay") {
					const [current] = await tx.select().from(t.discovery).where(eq(t.discovery.account_id, a.account.id));
					if (!current || current.converted_at) deny("unavailable");
					await seatless(tx, a.account.id);
					return c.createDiscoveryResult.parse(cx.value);
				}
				const state = await tx.execute(
					sql`SELECT EXISTS(SELECT FROM seat WHERE account_id=${a.account.id}::uuid AND ended_at IS NULL) AS seated,EXISTS(SELECT FROM discovery WHERE account_id=${a.account.id}::uuid) AS discovery, ${codeLinkColumns} ${withCodeLink(a.account.id)}`,
				);
				if (z.boolean().parse(state.rows[0]?.seated)) deny("active_seat_conflict");
				if (z.boolean().parse(state.rows[0]?.discovery)) deny("conflict");
				revision(q.expectedRevision, a.account.revision);
				const d: typeof t.discovery.$inferSelect = {
					id: randomUUID(),
					account_id: a.account.id,
					revision: "1",
					lead_answer: null,
					journey_answer: null,
					launch_answer: null,
					converted_at: null,
					converted_plant_id: null,
					conversion_operation_id: null,
					steps: [],
					steps_revision: "1",
				};
				cx.writes.push(
					tx.insert(t.discovery).values(d),
					tx
						.update(t.account)
						.set({ registration_state: "active", revision: sql`${t.account.revision}+1` })
						.where(eq(t.account.id, a.account.id)),
				);
				await event(tx, cx, d.id, "identity.domain_accepted", "create");
				const link = codeLinkOf(state.rows[0]);
				const linked = link
					? await connectByCode(tx, cx, link, {
							kind: "discovery",
							accountId: a.account.id,
							name: a.principal.display_name,
						})
					: null;
				await effects.enqueue(
					tx,
					{
						accountId: a.account.id,
						address: a.principal.email,
						operationId: cx.id,
						kind: "discovery_created",
						plantId: null,
					},
					cx,
				);
				const savedProfile = {
					discoveryId: d.id,
					revision: d.revision,
					relationships:
						link && linked
							? [
									{
										relationshipId: linked,
										organization: organizationOwner.parse(link.organization),
										revision: "1",
										consentRevision: "1",
										choices: off,
										fromCode: true,
									} satisfies z.input<typeof c.discoveryRelationship>,
								]
							: [],
					reading: await ownReading(tx, a.account.id),
					documentProposals: [],
				};
				return finish(tx, cx, c.createDiscoveryResult, () => ({
					status: "active",
					profile: savedProfile,
				}));
			});
		},
		async convertDiscovery(tx: Tx, ctx: WriteContext, raw: unknown) {
			return reply(tx, async () => {
				const q = parse(c.convertDiscoveryRequest, raw),
					zone = supportedZone(q.input.timeZone),
					a = await eligible(tx, ctx, "discovery");
				const cx = await begin(tx, ctx, a.account.id, "discovery.convertToPlant", q);
				if (cx.kind === "replay")
					return c.convertDiscoveryResult.parse(
						await currentCreation(tx, ctx, c.convertDiscoveryResult.parse(cx.value)),
					);
				const linked = sql`SELECT organization_id FROM affiliation WHERE account_id=${a.account.id}::uuid AND ended_at IS NULL`;
				const organizationsLocked = sql`(SELECT count(*) FROM (WITH owners AS MATERIALIZED (SELECT o.id FROM account o WHERE o.id IN (SELECT account_id FROM seat WHERE organization_id IN (${linked}) AND role='owner' AND ended_at IS NULL) ORDER BY o.id FOR SHARE)
	SELECT o.id FROM organization o WHERE o.id IN (${linked}) AND (SELECT count(*) FROM owners)>=0 ORDER BY o.id FOR NO KEY UPDATE) locked)>=0`;
				const held = conversionStart.parse(
					(
						await tx.execute(sql`WITH held_seats AS MATERIALIZED (SELECT id FROM seat WHERE account_id=${a.account.id}::uuid
 AND ended_at IS NULL FOR UPDATE),
 held_discovery AS MATERIALIZED (SELECT x.id, x.revision::text AS revision, x.converted_at IS NOT NULL AS converted,
  x.steps FROM discovery x WHERE x.id=${q.input.discoveryId}::uuid AND x.account_id=${a.account.id}::uuid
  AND CASE WHEN EXISTS(SELECT FROM held_seats) THEN false ELSE ${organizationsLocked} END FOR UPDATE),
 held_links AS MATERIALIZED (${lockingAffiliations(sql`l.account_id=${a.account.id}::uuid AND l.ended_at IS NULL
  AND EXISTS(SELECT FROM held_discovery WHERE NOT converted AND revision=${q.expectedRevision})`)})
 SELECT (SELECT count(*) FROM held_seats)::int AS seats, (SELECT row_to_json(held_discovery) FROM held_discovery) AS discovery,
  (SELECT coalesce(json_agg(held_links ORDER BY held_links.id),'[]') FROM held_links) AS links,
  (SELECT coalesce(json_agg(u.affiliation_id),'[]') FROM organization_code_use u
   WHERE u.account_id=${a.account.id}::uuid AND u.affiliation_id IN (SELECT id FROM held_links)) AS coded`)
					).rows[0],
				);
				if (held.seats) deny("active_seat_conflict");
				const d = held.discovery;
				if (!d || d.converted) deny("unavailable");
				revision(q.expectedRevision, d.revision);
				const links = held.links;
				const selected = [];
				const matched = (selection: { relationshipId: string; organization: z.output<typeof organizationOwner> }) => {
					const old = links.find((link) => link.id === selection.relationshipId);
					if (
						!old ||
						!old.active ||
						old.organization_id !== selection.organization.id ||
						old.organization_kind !== selection.organization.organizationKind
					)
						deny("unavailable");
					return old;
				};
				for (const selection of [...q.input.relationships].sort((a, b) =>
					a.relationshipId.localeCompare(b.relationshipId),
				)) {
					const old = matched(selection);
					revision(selection.expectedRelationshipRevision, old.revision);
					revision(selection.expectedConsentRevision, old.consent_revision);
					const allowed = c.carriedChoices({ fromCode: held.coded.includes(old.id), choices: choices(old) });
					if (Object.entries(selection.choices).some(([k, on]) => on && !allowed[k as keyof typeof allowed]))
						deny("unavailable");
					selected.push({ old, selection });
				}
				for (const ending of q.input.ended) revision(ending.expectedRelationshipRevision, matched(ending).revision);
				const decided = new Set([...q.input.relationships, ...q.input.ended].map((r) => r.relationshipId));
				if (links.some((link) => link.active && !decided.has(link.id))) deny("conflict");
				const result = await provision(tx, cx, a.account, q.input, zone, a.principal.display_name, true);
				const done = doneSteps(d.steps);
				carryTasks(
					{ ...cx, actor: { accountId: a.account.id, plantId: result.plant.id } },
					zone,
					{ accountId: accountId.parse(a.account.id), displayName: a.principal.display_name, seated: true },
					starter.items.map((i) => ({
						title: i.title,
						description: normalizeDescription(i.description),
						category: starter.category,
						priority: i.priority,
						step_key: i.key,
						doneAt: done.get(i.key) ?? null,
					})),
				);
				const relationships: z.infer<typeof c.conversionRelationship>[] = [];

				const notices: RelationshipNotice[] = [];
				const newLinks = selected.length
					? await tx
							.insert(t.affiliation)
							.values(
								selected.map(({ old, selection }) => ({
									plant_id: result.plant.id,
									organization_id: old.organization_id,
									accepted_at: now,
									recognition_operation_id: cx.id,
									share_people: selection.choices.people,
									share_meetings: selection.choices.meetings,
									share_tasks: selection.choices.tasks,
									share_ministry_teams: selection.choices.ministry_teams,
									share_wiki: selection.choices.wiki,
									share_activity: selection.choices.activity,
									shared_findings: selection.choices.shared_findings,
								})),
							)
							.returning()
					: [];
				for (const { old, selection } of selected) {
					const link = newLinks.find((link) => link.organization_id === old.organization_id);
					if (!link) throw Error(`Conversion wrote no relationship for organization ${old.organization_id}`);
					const id = await event(tx, cx, link.id, "affiliation.approved", "accept", tenantId.parse(result.plant.id));

					setAuditDetails(
						cx,
						id,
						{
							pair: { kind: "plant", subject: result.plant, organization: selection.organization },
							sourceInvitationId: null,
						},
						null,
					);
					notices.push({
						eventId: id,
						actorId: a.account.id,
						relationshipId: link.id,
						pair: { kind: "plant", subject: result.plant, organization: selection.organization },
						kind: "relationship_approved",
						revision: link.revision,
						operationId: cx.id,
					});
					relationships.push(
						c.conversionRelationship.parse({
							relationshipId: link.id,
							organization: selection.organization,
							revision: link.revision,
							consentRevision: link.consent_revision,
							choices: selection.choices,
						}),
					);
				}
				if (links.length)
					cx.writes.push(
						tx
							.update(t.affiliation)
							.set({
								ended_at: now,
								share_foundations: false,
								revision: sql`${t.affiliation.revision}+1`,
								consent_revision: sql`${t.affiliation.consent_revision}+1`,
							})
							.where(sql`${t.affiliation.id}=ANY(${sql.param(links.map((l) => l.id))}::uuid[])`),
					);
				for (const old of links) {
					const id = await event(tx, cx, old.id, "affiliation.ended", "remove");

					const original = { ...old, revision: nextRevision(old.revision) };
					setAuditDetails(cx, id, { pair: pairOf(original), sourceInvitationId: null }, null);
					notices.push({
						eventId: id,
						actorId: a.account.id,
						relationshipId: old.id,
						pair: pairOf(original),
						kind: "relationship_ended",
						revision: original.revision,
						operationId: cx.id,
					});
				}
				if (notices.length) {
					cx.writes.push(
						tx
							.update(t.organization)
							.set({ material_revision: sql`${t.organization.material_revision}+1` })
							.where(
								sql`${t.organization.id}=ANY(${sql.param([...new Set(notices.map((n) => n.pair.organization.id))])}::uuid[])`,
							),
					);
					await effects.relationships(tx, notices);
				}
				const [converted] = await tx
					.update(t.discovery)
					.set({
						converted_at: now,
						converted_plant_id: result.plant.id,
						conversion_operation_id: cx.id,
						revision: sql`${t.discovery.revision}+1`,
					})
					.where(eq(t.discovery.id, d.id))
					.returning();
				const convertedAt = converted?.converted_at;
				if (!convertedAt) throw Error(`Discovery ${d.id} was converted without a conversion time`);
				await event(tx, cx, d.id, "identity.domain_accepted", "retire");
				await effects.enqueue(
					tx,
					{
						accountId: a.account.id,
						address: a.principal.email,
						operationId: cx.id,
						kind: "plant_created",
						plantId: result.plant.id,
					},
					cx,
				);
				const facts = result;

				return finish(tx, cx, c.convertDiscoveryResult, () => ({
					status: "converted",
					...facts,
					discoveryId: d.id,
					convertedAt: convertedAt.toISOString(),
					relationships,
					documentProposals: [],
				}));
			});
		},
	};
}
