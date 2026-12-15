import * as c from "@everyfield/contracts/people";
import type { PeopleReply } from "@everyfield/contracts/people";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { plantTodaySql } from "./adult.ts";
import { assessmentsJson, assessmentsOf } from "./assessments/index.ts";
import { adminRead, history } from "./assessments/shared.ts";
import { commitmentsJson, commitmentsOf } from "./commitments/index.ts";
import {
	authorizeCachedRead,
	authorizeRead,
	canReadPerson,
	deny,
	evidenceJson,
	evidenceOf,
	parse,
	PeopleReadContext,
	person,
	personRow,
	project,
	projectWith,
	readReply,
	Refusal,
	seatedAccount,
	type Context,
	type Tx,
} from "./core.ts";
import { personInviterSql } from "./directory.ts";
import { personDuplicates, personDuplicatesJson } from "./duplicates.ts";
import { personHousehold, personHouseholdJson } from "./households/index.ts";
import { interviewsJson, interviewsOf } from "./interviews/index.ts";
import { activitiesJson, activityFeed, peopleReader } from "./queries.ts";
import { personSkills, personSkillsJson, personTags, personTagsJson } from "./tags-skills/index.ts";
import { personTenures, personTenuresJson } from "../teams/reads.ts";
import { compatible } from "../teams/training/reads.ts";
import { lineageOf } from "./lineage.ts";
import { gatedTransaction } from "../operations/writes.ts";

export type PersonPageParts = { fields?: boolean; records?: number; duplicates?: boolean };

const ok = <T>(value: T): PeopleReply<T> => ({ status: "ok", value });
function part<T>(read: () => T): T | null {
	try {
		return read();
	} catch (error) {
		if (error instanceof Refusal) return null;
		throw error;
	}
}

export async function readPersonPage(
	db: Database | Tx,
	ctx: Context,
	raw: unknown,
	limit: number,
	parts: PersonPageParts = {},
) {
	return readReply(async () => {
		const { personId } = parse(c.personRequest, raw);
		const feed = parse(c.activityRequest, { personId, limit, page: 1, kinds: c.activityKinds.options });
		if (ctx instanceof PeopleReadContext && ctx.selected.kind === "plant")
			return plantPage(db, ctx, feed, parts, authorizeCachedRead(ctx).gate);
		const run = async (tx: Tx) => {
			const authority = await authorizeRead(tx, ctx);
			if (ctx.selected.kind === "plant") return plantPage(tx, ctx, feed, parts, authority.gate);
			const p = await person(tx, ctx, personId, authority.gate);
			await canReadPerson(tx, ctx, p, authority.actor);
			const found = c.personResult.parse({ status: "available", person: await project(tx, ctx, p, authority.gate) });
			const survivor =
				p.state === "merged" && p.merged_into_person_id
					? await peopleReader.getPerson(tx, ctx, c.personRequest.parse({ personId: p.merged_into_person_id }))
					: null;
			return {
				found,
				activities: null,
				link: ok(link(p)),
				survivor,
				fields: null,
				records: null,
				duplicates: null,
				ministries: null,
				training: null,
				accountOwned: false,
				inviter: null,
			};
		};
		return "rollback" in db ? run(db) : gatedTransaction(db, run);
	});
}

const currentTeams = sql`(SELECT r.team_id FROM team_tenure tn
 JOIN team_role r ON r.id=tn.role_id AND r.plant_id=tn.plant_id AND r.retired_at IS NULL
 JOIN team t ON t.id=r.team_id AND t.plant_id=r.plant_id AND t.archived_at IS NULL
 WHERE tn.person_id=a.person_id AND tn.plant_id=a.plant_id AND tn.ended_on IS NULL)`;
const assigned = sql`EXISTS(SELECT FROM training_assignment ta WHERE ta.program_id=g.id AND ta.plant_id=g.plant_id
 AND ta.person_id=a.person_id AND ta.state='active')`;
const credited = sql`EXISTS(SELECT FROM training_credit tc WHERE tc.program_id=g.id AND tc.plant_id=g.plant_id
 AND tc.person_id IN ${lineageOf(sql`a.person_id`, sql`a.plant_id`)})`;
const personTrainingJson = sql`coalesce((SELECT jsonb_agg(jsonb_build_object('programId',g.id,'name',g.name,'teamId',g.team_id,
 'status',CASE WHEN coalesce(${compatible},false) THEN 'complete' WHEN ${assigned} THEN 'due' ELSE 'not_complete' END)
 ORDER BY g.name,g.id)
 FROM (SELECT person.id AS person_id,person.tenant_id AS plant_id) a
 JOIN training_program g ON g.plant_id=a.plant_id AND g.archived_at IS NULL
 WHERE g.team_id IN ${currentTeams} OR (g.team_id IS NULL AND (${assigned} OR ${credited}))),'[]'::jsonb)`;
const personTraining = (raw: unknown) =>
	z
		.array(z.unknown())
		.parse(raw)
		.slice(0, 100)
		.map((t) => c.personTrainingStatus.parse(t));
const personJson = (alias: SQL) =>
	sql`to_jsonb(${alias})||jsonb_build_object('revision',${alias}.revision::text,'pipeline_position',${alias}.pipeline_position::text,'plant_today',${plantTodaySql(sql`${alias}.plant_id`)})`;
const pagePerson = personRow.extend({ household_id: z.uuid().nullable(), photo_object_id: z.uuid().nullable() });
const pageRow = z.object({
	person: z.unknown(),
	evidence: z.unknown(),
	survivor: z.object({ person: z.unknown(), evidence: z.unknown() }).nullable(),
	activities: z.unknown(),
	tags: z.unknown(),
	skills: z.unknown(),
	household: z.unknown(),
	records: z.object({ assessments: z.unknown(), interviews: z.unknown(), commitments: z.unknown() }).nullable(),
	duplicates: z.unknown(),
	ministries: z.unknown(),
	training: z.unknown(),
	account_owned: z.boolean(),
	inviter: z.string().nullable(),
});
const link = (p: { id: string; linked_account_id: string | null }) =>
	c.accountLinkResult.parse(p.linked_account_id ? { status: "linked", personId: p.id } : { status: "unlinked" });

async function plantPage(
	db: Database | Tx,
	ctx: Context,
	feed: z.infer<typeof c.activityRequest>,
	parts: PersonPageParts,
	gate: SQL,
) {
	const plant = ctx.selected.id;
	const records = { page: 1, limit: parts.records ?? 1 };
	const own = sql`person.plant_id=${plant}::uuid`;
	const staff = adminRead(ctx);
	const result = await db.execute(sql`SELECT ${personJson(sql`person`)} AS person,
 ${evidenceJson(plant, sql`person.id`, staff)} AS evidence,
 (SELECT jsonb_build_object('person',${personJson(sql`s`)},'evidence',${evidenceJson(plant, sql`s.id`, staff)}) FROM person s
   WHERE person.state='merged' AND s.id=person.merged_into_person_id AND s.tenant_id=${plant}::uuid
   AND NOT EXISTS(SELECT FROM organization_person_removal w WHERE w.person_record_id=s.id AND w.organization_id=s.tenant_id)) AS survivor,
 ${activitiesJson(ctx, sql`person.id`, feed, sql`true`)} AS activities,
 ${parts.fields ? sql`CASE WHEN ${own} THEN ${personTagsJson(plant)} END` : sql`NULL`} AS tags,
 ${parts.fields ? sql`CASE WHEN ${own} THEN ${personInviterSql(ctx)} END` : sql`NULL`} AS inviter,
 ${parts.fields ? sql`CASE WHEN ${own} THEN ${personSkillsJson(plant)} END` : sql`NULL`} AS skills,
 ${parts.fields ? sql`CASE WHEN ${own} THEN ${personHouseholdJson(plant)} END` : sql`NULL`} AS household,
 ${parts.fields ? sql`CASE WHEN ${own} THEN ${personTenuresJson(sql`person.id`, sql`${plant}::uuid`)} END` : sql`NULL`} AS ministries,
 ${parts.fields ? sql`CASE WHEN ${own} AND ${adminRead(ctx)} THEN ${personTrainingJson} END` : sql`NULL`} AS training,
 ${seatedAccount(sql`person.linked_account_id`, sql`${plant}::uuid`)} AS account_owned,
 ${
		parts.records
			? sql`(SELECT jsonb_build_object('assessments',${assessmentsJson(plant, records)},'interviews',${interviewsJson(plant, records)},
   'commitments',${commitmentsJson(plant, records)}) FROM person p WHERE ${staff} AND p.id=person.id AND p.plant_id=${plant}::uuid)`
			: sql`NULL`
 } AS records,
 ${parts.duplicates ? sql`CASE WHEN person.state='live' THEN ${personDuplicatesJson(plant)} END` : sql`NULL`} AS duplicates
 FROM person WHERE person.id=${feed.personId}::uuid AND person.tenant_id=${plant}::uuid AND ${gate}
 AND NOT EXISTS(SELECT FROM organization_person_removal w WHERE w.person_record_id=person.id AND w.organization_id=person.tenant_id)`);
	if (!result.rows[0]) deny("unavailable");
	const row = pageRow.parse(result.rows[0]);
	const p = pagePerson.parse(row.person);
	const found = c.personResult.parse({
		status: "available",
		person: projectWith(ctx, [p], evidenceOf(row.evidence))[0],
	});
	const survivor =
		p.state === "merged" && p.merged_into_person_id
			? await readReply(async () => {
					if (!row.survivor) deny("unavailable");
					const s = personRow.parse(row.survivor.person);
					return c.personResult.parse({
						status: "available",
						person: projectWith(ctx, [s], evidenceOf(row.survivor.evidence))[0],
					});
				})
			: null;
	const fields = parts.fields
		? {
				tags: part(() => (p.plant_id === plant ? personTags(row.tags) : deny("unavailable"))),
				skills: part(() => (p.plant_id === plant ? personSkills(row.skills) : deny("unavailable"))),
				household: part(() =>
					p.plant_id === plant ? personHousehold(p.household_id, row.household) : deny("unavailable"),
				),
				photo: c.personPhotoResult.parse(
					p.plant_id === plant && p.state === "live" && p.photo_object_id
						? { status: "available", personId: p.id, versionId: p.photo_object_id }
						: { status: "absent" },
				),
			}
		: null;
	const page = (raw: unknown) => history(plant, records, raw);
	const recordRows = row.records;
	const recordParts =
		parts.records && recordRows
			? {
					assessments: part(() => assessmentsOf(p.id, page(recordRows.assessments))),
					interviews: part(() => interviewsOf(p.id, page(recordRows.interviews))),
					commitments: part(() => commitmentsOf(p.id, page(recordRows.commitments))),
				}
			: parts.records
				? { assessments: null, interviews: null, commitments: null }
				: null;
	return {
		found,
		activities: ok(activityFeed(ctx, p.id, feed, row.activities)),
		link: ok(link(p)),
		survivor,
		fields,
		records: recordParts,
		duplicates: parts.duplicates && p.state === "live" ? part(() => personDuplicates(row.duplicates)) : null,
		ministries: parts.fields && p.plant_id === plant ? personTenures(row.ministries) : null,
		training: row.training === null ? null : personTraining(row.training),
		accountOwned: row.account_owned,
		inviter: row.inviter,
	};
}
