import * as f from "@everyfield/contracts/people";
import { nextRevision } from "@everyfield/contracts/common";
import { and, eq, inArray, ne, sql, type SQL } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import {
	deny,
	mutation,
	parse,
	authorizeRead,
	readReply,
	reply,
	type Context,
	type Tx,
	type WriteContext,
} from "../core.ts";
import {
	address,
	addressOf,
	addressView,
	expectRevision,
	hasAddress,
	livePerson,
	personFacts,
	plantId,
	type Address,
	type PersonFacts,
} from "../fields/shared.ts";
import { adultOfSql, guardianLinksSql } from "./guardians.ts";

type Role = z.infer<typeof f.householdRole>;
const roleOrder = f.householdRole.options;
const memberRow = z.object({
	id: z.uuid(),
	display_name: z.string(),
	household_role: f.householdRole,
	revision: z.coerce.string(),
	adult: f.adultClassification,
	...address,
});
const linkRow = z.object({ child: z.uuid(), guardian: z.uuid() });
const householdRow = z.object({
	id: z.uuid(),
	name: z.string(),
	revision: z.coerce.string(),
	...address,
	members: z.array(memberRow),
	guardians: z.array(linkRow),
});
type Link = z.infer<typeof linkRow>;
type Household = z.infer<typeof householdRow>;
type Member = z.infer<typeof memberRow>;

const householdJson = (plant: string, id: SQL) =>
	sql`(SELECT jsonb_build_object('id',h.id,'name',h.name,'revision',h.revision::text,'street',h.street,'city',h.city,
 'state_province',h.state_province,'postal_code',h.postal_code,'country',h.country,'members',
 coalesce((SELECT jsonb_agg(jsonb_build_object('id',m.id,'display_name',m.display_name,'household_role',m.household_role,
   'revision',m.revision::text,'street',m.street,'city',m.city,'state_province',m.state_province,'postal_code',m.postal_code,
   'country',m.country,'adult',${adultOfSql("m")})) FROM person m WHERE m.household_id=h.id AND m.tenant_id=h.plant_id AND m.state='live'),'[]'),
 'guardians',coalesce((SELECT jsonb_agg(jsonb_build_object('child',gcx.child_person_id,'guardian',gcx.guardian_person_id))
   FROM ${guardianLinksSql(sql`gcx.plant_id=h.plant_id AND gcx.household_id=h.id`)}),'[]'))
 FROM household h WHERE h.id=${id} AND h.plant_id=${plant}::uuid)`;
function household(raw: unknown): Household {
	if (!raw) deny("unavailable");
	return householdRow.parse(raw);
}
async function readHousehold(tx: Tx, plant: string, id: string, visible: SQL = sql`true`): Promise<Household> {
	const result = await tx.execute(sql`SELECT ${householdJson(plant, sql`${id}::uuid`)} AS h WHERE ${visible}`);
	return household(result.rows[0]?.h);
}
const memberOrder = (a: Member, b: Member) =>
	roleOrder.indexOf(a.household_role) - roleOrder.indexOf(b.household_role) ||
	a.display_name.localeCompare(b.display_name) ||
	a.id.localeCompare(b.id);
function view(h: Household) {
	const members = [...h.members].sort(memberOrder);
	return f.householdResult.parse({
		status: "available",
		household: { id: h.id, name: h.name, ...addressView(h), revision: h.revision, memberCount: members.length },
		members: members.map((m) => ({
			personId: m.id,
			displayName: m.display_name,
			role: m.household_role,
			revision: m.revision,
			adult: m.adult,
			...addressView(m),
		})),
		guardians: [...h.guardians]
			.sort((a, b) => a.child.localeCompare(b.child) || a.guardian.localeCompare(b.guardian))
			.map((link) => ({ childPersonId: link.child, guardianPersonId: link.guardian })),
	});
}
const without = (links: Link[], personId: string) =>
	links.filter((link) => link.child !== personId && link.guardian !== personId);
export const personHouseholdJson = (plant: string) => householdJson(plant, sql`person.household_id`);
export const personHousehold = (householdId: string | null, raw: unknown) =>
	householdId ? view(household(raw)) : f.householdResult.parse({ status: "none" });
function joined(p: PersonFacts, h: Address, role: Role): Member {
	return {
		id: p.id,
		display_name: p.display_name,
		household_role: role,
		revision: nextRevision(p.revision),
		adult: p.adult,
		...(hasAddress(p) || !hasAddress(h) ? addressOf(p) : addressOf(h)),
	};
}
function personUpdate(tx: Tx, plant: string, p: PersonFacts, set: Partial<typeof tables.person.$inferInsert>) {
	return tx
		.update(tables.person)
		.set({ ...set, revision: sql`${tables.person.revision}+1` })
		.where(and(eq(tables.person.id, p.id), eq(tables.person.tenant_id, plant), eq(tables.person.revision, p.revision)));
}
function householdTouched(tx: Tx, plant: string, id: string) {
	return tx
		.update(tables.household)
		.set({ revision: sql`${tables.household.revision}+1` })
		.where(and(eq(tables.household.id, id), eq(tables.household.plant_id, plant)));
}
const membership = (household: { id: string; name: string } | null, role: Role | null) => ({
	membership: household && role ? { householdId: household.id, name: household.name, role } : null,
});
const householdFacts = (h: Household) => ({ revision: h.revision, name: h.name, ...addressOf(h) });
type HouseholdValue = z.input<typeof f.householdMutationResult>;

export const households = {
	async listHouseholds(tx: Tx, ctx: Context, raw: unknown) {
		return readReply(async () => {
			const plant = plantId(ctx);
			const input = parse(f.listHouseholdsRequest, raw);
			const { gate } = await authorizeRead(tx, ctx);
			const term = input.search?.toLowerCase() ?? "";
			const result = await tx.execute(sql`SELECT g.allowed,x.* FROM (SELECT ${gate} AS allowed) g
 LEFT JOIN LATERAL (SELECT h.id,h.name,h.revision::text AS revision,h.street,h.city,h.state_province,
 h.postal_code,h.country,(SELECT count(*) FROM person p WHERE p.household_id=h.id AND p.tenant_id=h.plant_id AND p.state='live')::int AS members,
 count(*) OVER ()::int AS total
 FROM household h WHERE g.allowed AND h.plant_id=${plant}::uuid AND strpos(lower(h.name),${term})>0
 ORDER BY lower(h.name),h.id LIMIT ${input.limit} OFFSET ${(input.page - 1) * input.limit}) x ON true`);
			if (result.rows[0]?.allowed !== true) deny("unavailable");
			const rows = z
				.array(householdRow.omit({ members: true, guardians: true }).extend({ members: z.number(), total: z.number() }))
				.parse(result.rows.filter((row) => row.id !== null));
			const total = rows[0]?.total ?? 0;
			return f.householdsPage.parse({
				items: rows.map((h) => ({
					id: h.id,
					name: h.name,
					...addressView(h),
					revision: h.revision,
					memberCount: h.members,
				})),
				next: input.page * input.limit < total ? input.page + 1 : null,
				total,
			});
		});
	},
	async getHousehold(tx: Tx, ctx: Context, raw: unknown) {
		return readReply(async () => {
			const plant = plantId(ctx);
			const input = parse(f.householdRequest, raw);
			const { gate } = await authorizeRead(tx, ctx);
			if ("householdId" in input) return view(await readHousehold(tx, plant, input.householdId, gate));
			const p = await personFacts(tx, plant, input.personId, personHouseholdJson(plant), gate);
			return personHousehold(p.household_id, p.extra);
		});
	},
	async getHouseholdMembers(tx: Tx, ctx: Context, raw: unknown) {
		return households.getHousehold(tx, ctx, raw);
	},
	async createHouseholdWithHead(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.createHouseholdWithHeadRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.createHouseholdWithHead", input, async (_actor, receiptId, audit) => {
					const { headPersonId, name, ...fields } = input.input;
					const p = await personFacts(tx, plant, headPersonId);
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					if (p.household_id) deny("invalid_subject");
					const home: Household = {
						id: randomUUID(),
						name,
						revision: "1",
						street: fields.street ?? null,
						city: fields.city ?? null,
						state_province: fields.stateProvince ?? null,
						postal_code: fields.postalCode ?? null,
						country: fields.country ?? null,
						members: [],
						guardians: [],
					};
					const head = joined(p, home, "head");
					home.members.push(head);
					audit.writes.push(
						tx.insert(tables.household).values({ id: home.id, plant_id: plant, name, ...addressOf(home) }),
						personUpdate(tx, plant, p, { household_id: home.id, household_role: "head", ...addressOf(head) }),
					);
					return {
						value: { result: view(home), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, ...membership(null, null), ...addressOf(p) },
						after: { revision: head.revision, ...membership(home, "head"), ...addressOf(head) },
					};
				}),
			);
		});
	},
	async updateHousehold(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.updateHouseholdRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.updateHousehold", input, async (_actor, receiptId, audit) => {
					const h = await readHousehold(tx, plant, input.input.householdId);
					expectRevision(h.revision, input.expectedRevision);
					const patch = input.input.patch;
					const set = Object.fromEntries(
						Object.entries({
							name: patch.name,
							street: patch.street,
							city: patch.city,
							state_province: patch.stateProvince,
							postal_code: patch.postalCode,
							country: patch.country,
						}).filter(([k, v]) => v !== undefined && v !== h[k as keyof Household]),
					);
					if (!Object.keys(set).length) {
						const value: HouseholdValue = { result: view(h), outcome: "noop", receiptId };
						return { value, subject: h.id, subjectType: "household", action: "people.updated", outcome: "noop" };
					}
					const after = { ...h, ...set, revision: nextRevision(h.revision) };
					audit.writes.push(
						tx
							.update(tables.household)
							.set({ ...set, revision: sql`${tables.household.revision}+1` })
							.where(
								and(
									eq(tables.household.id, h.id),
									eq(tables.household.plant_id, plant),
									eq(tables.household.revision, h.revision),
								),
							),
					);
					return {
						value: { result: view(after), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: h.id,
						subjectType: "household",
						action: "people.updated",
						before: householdFacts(h),
						after: householdFacts(after),
					};
				}),
			);
		});
	},
	async deleteHousehold(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.deleteHouseholdRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.deleteHousehold", input, async (_actor, receiptId, audit) => {
					const h = await readHousehold(tx, plant, input.input.householdId);
					expectRevision(h.revision, input.expectedRevision);
					if (h.members.length) deny("conflict");
					audit.writes.push(
						tx
							.update(tables.person)
							.set({ household_id: null, household_role: null, revision: sql`${tables.person.revision}+1` })
							.where(
								and(
									eq(tables.person.household_id, h.id),
									eq(tables.person.tenant_id, plant),
									ne(tables.person.state, "live"),
								),
							),
						tx.delete(tables.household).where(and(eq(tables.household.id, h.id), eq(tables.household.plant_id, plant))),
					);
					return {
						value: { result: { status: "none" }, outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: h.id,
						subjectType: "household",
						action: "people.retired",
						before: householdFacts(h),
					};
				}),
			);
		});
	},
	async addToHousehold(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.addToHouseholdRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.addToHousehold", input, async (_actor, receiptId, audit) => {
					const { householdId, personId, role } = input.input;
					const p = await personFacts(tx, plant, personId, householdJson(plant, sql`${householdId}::uuid`));
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					const h = household(p.extra);
					if (p.household_id === h.id) {
						const value: HouseholdValue = { result: view(h), outcome: "noop", receiptId };
						return { value, subject: p.id, action: "people.updated", outcome: "noop" };
					}
					if (p.household_id) deny("invalid_subject");
					const member = joined(p, h, role);
					audit.writes.push(
						personUpdate(tx, plant, p, { household_id: h.id, household_role: role, ...addressOf(member) }),
						householdTouched(tx, plant, h.id),
					);
					const after = { ...h, revision: nextRevision(h.revision), members: [...h.members, member] };
					return {
						value: { result: view(after), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, ...membership(null, null), ...addressOf(p) },
						after: { revision: member.revision, ...membership(h, role), ...addressOf(member) },
					};
				}),
			);
		});
	},
	async removeFromHousehold(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.removeFromHouseholdRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.removeFromHousehold", input, async (_actor, receiptId, audit) => {
					const p = await personFacts(tx, plant, input.input.personId, householdJson(plant, sql`person.household_id`));
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					if (!p.household_id) {
						const value: HouseholdValue = { result: { status: "none" }, outcome: "noop", receiptId };
						return { value, subject: p.id, action: "people.updated", outcome: "noop" };
					}
					const h = household(p.extra);
					audit.writes.push(
						personUpdate(tx, plant, p, { household_id: null, household_role: null }),
						householdTouched(tx, plant, h.id),
						tx
							.delete(tables.guardian_contact)
							.where(
								and(
									eq(tables.guardian_contact.plant_id, plant),
									sql`${p.id}::uuid IN (${tables.guardian_contact.child_person_id}, ${tables.guardian_contact.guardian_person_id})`,
								),
							),
					);
					const after = {
						...h,
						revision: nextRevision(h.revision),
						members: h.members.filter((m) => m.id !== p.id),
						guardians: without(h.guardians, p.id),
					};
					return {
						value: { result: view(after), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, ...membership(h, p.household_role) },
						after: { revision: nextRevision(p.revision), ...membership(null, null) },
					};
				}),
			);
		});
	},
	async setHouseholdRole(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.setHouseholdRoleRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.setHouseholdRole", input, async (_actor, receiptId, audit) => {
					const p = await personFacts(tx, plant, input.input.personId, householdJson(plant, sql`person.household_id`));
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					if (!p.household_id) deny("invalid_subject");
					const h = household(p.extra);
					if (p.household_role === input.input.role) {
						const value: HouseholdValue = { result: view(h), outcome: "noop", receiptId };
						return { value, subject: p.id, action: "people.updated", outcome: "noop" };
					}
					audit.writes.push(personUpdate(tx, plant, p, { household_role: input.input.role }));
					const after = {
						...h,
						members: h.members.map((m) =>
							m.id === p.id ? { ...m, household_role: input.input.role, revision: nextRevision(p.revision) } : m,
						),
					};
					return {
						value: { result: view(after), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, ...membership(h, p.household_role) },
						after: { revision: nextRevision(p.revision), ...membership(h, input.input.role) },
					};
				}),
			);
		});
	},
	async setGuardianContact(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.setGuardianContactRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.setGuardianContact", input, async (_actor, receiptId, audit) => {
					const { personId, guardianPersonId, contact } = input.input;
					const extra = sql`jsonb_build_object('household',${householdJson(plant, sql`person.household_id`)},
 'guardianLive',EXISTS (SELECT 1 FROM person ga WHERE ga.id=${guardianPersonId}::uuid AND ga.tenant_id=${plant}::uuid
   AND ga.plant_id=${plant}::uuid AND ga.state='live'))`;
					const child = await personFacts(tx, plant, personId, extra);
					livePerson(child);
					expectRevision(child.revision, input.expectedRevision);
					const facts = z.object({ household: z.unknown(), guardianLive: z.boolean() }).parse(child.extra);
					if (!child.household_id) deny("invalid_input", { reason: "not_in_household" });
					if (child.adult !== "child") deny("invalid_input", { reason: "not_child" });
					if (guardianPersonId === child.id) deny("invalid_subject");
					const h = household(facts.household);
					const linked = h.guardians.some((link) => link.child === child.id && link.guardian === guardianPersonId);
					const noop = () => {
						const value: HouseholdValue = { result: view(h), outcome: "noop", receiptId };
						return { value, subject: child.id, action: "people.updated" as const, outcome: "noop" as const };
					};
					if (!contact && !linked) return noop();
					const adult = h.members.find((m) => m.id === guardianPersonId);
					if (contact) {
						if (!facts.guardianLive) deny("unavailable");
						if (!adult) deny("invalid_input", { reason: "not_in_household" });
						if (adult.adult !== "adult") deny("invalid_input", { reason: "not_adult" });
						if (linked) return noop();
					}
					const named = { personId: guardianPersonId, displayName: adult?.display_name ?? "" };
					const link = and(
						eq(tables.guardian_contact.plant_id, plant),
						eq(tables.guardian_contact.child_person_id, child.id),
						eq(tables.guardian_contact.guardian_person_id, guardianPersonId),
					);
					audit.writes.push(
						personUpdate(tx, plant, child, {}),
						contact
							? tx
									.insert(tables.guardian_contact)
									.values({
										plant_id: plant,
										child_person_id: child.id,
										guardian_person_id: guardianPersonId,
										household_id: h.id,
									})
									.onConflictDoUpdate({
										target: [
											tables.guardian_contact.plant_id,
											tables.guardian_contact.child_person_id,
											tables.guardian_contact.guardian_person_id,
										],
										set: { household_id: h.id, created_at: sql`clock_timestamp()` },
									})
							: tx.delete(tables.guardian_contact).where(link),
					);
					const guardians = contact
						? [...h.guardians, { child: child.id, guardian: guardianPersonId }]
						: h.guardians.filter((l) => !(l.child === child.id && l.guardian === guardianPersonId));
					const revision = nextRevision(child.revision);
					const after = {
						...h,
						guardians,
						members: h.members.map((m) => (m.id === child.id ? { ...m, revision } : m)),
					};
					return {
						value: { result: view(after), outcome: "changed", receiptId } satisfies HouseholdValue,
						subject: child.id,
						action: "people.updated",
						before: { revision: child.revision, guardian: contact ? null : named },
						after: { revision, guardian: contact ? named : null },
					};
				}),
			);
		});
	},
	async propagateAddress(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.propagateAddressRequest, raw);
			return f.householdMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.propagateAddress", input, async (_actor, receiptId, audit) => {
					const h = await readHousehold(tx, plant, input.input.householdId);
					expectRevision(h.revision, input.expectedRevision);
					const reviewed = new Map<string, string>(input.input.members.map((m) => [m.personId, m.revision]));
					if (reviewed.size !== input.input.members.length) deny("invalid_input");
					const current = new Map(h.members.map((m) => [m.id, m.revision]));
					if ([...reviewed].some(([id, revision]) => current.get(id) !== revision)) deny("conflict");
					const chosen = [...reviewed.keys()];
					const home = addressOf(h);
					audit.writes.push(
						tx
							.update(tables.person)
							.set({ ...home, revision: sql`${tables.person.revision}+1` })
							.where(
								and(
									inArray(tables.person.id, chosen),
									eq(tables.person.household_id, h.id),
									eq(tables.person.tenant_id, plant),
									eq(tables.person.state, "live"),
								),
							),
					);
					const after = {
						...h,
						members: h.members.map((m) =>
							reviewed.has(m.id) ? { ...m, ...home, revision: nextRevision(m.revision) } : m,
						),
					};
					return {
						value: {
							result: view(after),
							outcome: "changed",
							receiptId,
							updatedPeople: chosen.length,
						} satisfies HouseholdValue,
						subject: h.id,
						subjectType: "household",
						action: "people.updated",
						before: { revision: h.revision, propagated: null },
						after: { revision: h.revision, propagated: { ...home, people: chosen.sort() } },
					};
				}),
			);
		});
	},
};
