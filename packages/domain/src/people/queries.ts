import { inArray, ne, count, and, asc, eq, gt, lte, isNull, or, sql } from "@everyfield/db/query";
import type { SQL } from "@everyfield/db/query";
import * as tables from "@everyfield/db/tables";
import { alias } from "@everyfield/db/columns";
import { z } from "zod";
import * as c from "@everyfield/contracts/people";
import type { PeopleReader } from "@everyfield/contracts/people";
import {
	authorizeRead,
	authorizeCachedRead,
	type PeopleReadContext,
	canReadPerson,
	deny,
	hash,
	parse,
	person,
	personColumns,
	personRow,
	project,
	projectWith,
	evidenceJson,
	evidenceOf,
	readReply,
	type Person,
	known,
	only,
} from "./core.ts";
import { effectiveAdultSql, plantTodaySql } from "./adult.ts";
import type { RequestActor } from "../access/session.ts";
import { meetingTitle, revision } from "@everyfield/contracts/common";
import { cardResponse, meetingType } from "@everyfield/contracts/meetings";
import type { Tx, Context } from "./core.ts";
import { columnStages, committedStagesSql, openDutiesOf } from "./pipeline.ts";
import { adminRead, recordEvents, seenEvent } from "./assessments/shared.ts";
import { listPhotoSql } from "./photos.ts";
import { directoryRow, directorySummary, rowSql, summarySql } from "./directory.ts";
import { teamLogin } from "./team-login.ts";
const task_t = alias(tables.task, "t");
const plant_p = alias(tables.plant, "p");
const obligation_o = alias(tables.obligation, "o");
const guardianValue = z.object({ personId: z.uuid(), displayName: z.string() });
const activityRow = z.object({
	id: z.uuid(),
	occurred_at: z.coerce.date(),
	recorded_at: z.coerce.date(),
	actor_id: z.uuid().nullable(),
	revision: z.string().nullable(),
	body: z.string().nullable(),
	edited_at: z.coerce.date().nullable(),
	removed_at: z.coerce.date().nullable(),
	kind: z.string(),
	action: z.string().nullable(),
	before_value: z
		.object({
			stage: c.stage.nullable().optional(),
			membership: c.householdMembership.nullable().optional(),
			guardian: guardianValue.nullable().optional(),
		})
		.nullable(),
	after_value: z
		.object({
			stage: c.stage.nullable().optional(),
			membership: c.householdMembership.nullable().optional(),
			guardian: guardianValue.nullable().optional(),
		})
		.nullable(),
	obligation_id: z.uuid().nullable(),
	outcome: z.string().nullable(),
	reason: z.string().nullable(),
	record_id: z.uuid().nullable(),
	with_person: z.object({ id: z.uuid(), displayName: z.string() }).nullable(),
	actor_exists: z.boolean(),
	author_name: z.string().nullable(),
	meeting: z
		.object({
			id: z.uuid(),
			type: meetingType,
			title: z.string().nullable(),
			visionNumber: z.number().int().nullable(),
		})
		.nullable(),
});
const warningsRow = z.object({
	review: z.string(),
	assessment_missing: z.boolean(),
	interview_missing: z.boolean(),
	commitment_missing: z.boolean(),
	duties: z.array(z.object({ id: z.uuid(), revision: z.string(), title: z.string(), followUp: z.boolean() })),
});
type PeopleFilters = Omit<z.infer<typeof c.listPeopleRequest>, "page" | "limit" | "view" | "sort">;
const listPhoto = () =>
	listPhotoSql({
		id: tables.person.id,
		state: tables.person.state,
		photo: tables.person.photo_object_id,
		account: tables.person.linked_account_id,
		plant: tables.person.plant_id,
	});
const matchedSkills = (input: PeopleFilters) =>
	sql`person_skill ps WHERE ps.plant_id=person.plant_id AND ps.person_id=person.id AND (ps.category=ANY(${sql.param(input.skillCategories ?? [])}::text[])
		OR EXISTS(SELECT FROM unnest(${sql.param(input.skillNames ?? [])}::text[]) term WHERE strpos(lower(ps.name),lower(term))>0))`;
const stageMoves = (plant: string, move: z.infer<typeof c.movedInto>) =>
	sql`(WITH RECURSIVE moved(person_id,at) AS (
		SELECT a.subject_id,(a.occurred_at AT TIME ZONE pl.timezone)::date FROM plant pl JOIN audit_event a ON a.tenant_id=pl.id
		WHERE pl.id=${plant}::uuid AND a.subject_type='person' AND a.kind<>'noop' AND a.action IN ('people.stage_changed','people.recorded')
		AND a.after_value->>'stage'=${move.stage} AND a.before_value->>'stage' IS DISTINCT FROM ${move.stage}
		AND a.occurred_at>=coalesce(${move.from ?? null}::date,date_trunc('month',clock_timestamp() AT TIME ZONE pl.timezone))::timestamp AT TIME ZONE pl.timezone
		AND (${move.through ?? null}::date IS NULL OR a.occurred_at<(${move.through ?? null}::date+1)::timestamp AT TIME ZONE pl.timezone)
		UNION SELECT m.merged_into_person_id,moved.at FROM moved JOIN person m ON m.id=moved.person_id AND m.tenant_id=${plant}::uuid
		WHERE m.merged_into_person_id IS NOT NULL)
	SELECT person_id,max(at) AS at FROM moved GROUP BY person_id)`;
function matchJson(ctx: Pick<Context, "selected">, input: PeopleFilters) {
	const parts = [
		...(input.skillCategories || input.skillNames
			? [
					sql`'skills',(SELECT json_agg(json_build_object('name',ps.name,'category',ps.category,'proficiency',ps.proficiency) ORDER BY lower(ps.name),ps.id) FROM ${matchedSkills(input)})`,
				]
			: []),
		...(input.inHousehold || input.adultClassification === "child"
			? [
					sql`'household',(SELECT json_build_object('id',h.id,'name',h.name) FROM household h WHERE h.id=person.household_id AND h.plant_id=person.plant_id)`,
				]
			: []),
		...(input.movedInto
			? [
					sql`'movedOn',(SELECT mv.at::text FROM ${stageMoves(ctx.selected.id, input.movedInto)} mv WHERE mv.person_id=person.id)`,
				]
			: []),
	];
	return parts.length ? sql<unknown>`json_build_object(${sql.join(parts, sql`,`)})` : null;
}
function filterGate(ctx: Context, input: Pick<PeopleFilters, "commitment">, seated: SQL) {
	return input.commitment === "any" ? seated : sql`(${seated} AND ${adminRead(ctx)})`;
}
export function peopleFilters(ctx: Pick<Context, "selected">, input: PeopleFilters, gate: SQL) {
	const filters = [eq(tables.person.plant_id, ctx.selected.id), gate];
	if (input.archived === "exclude") filters.push(eq(tables.person.state, "live"));
	else if (input.archived === "only") filters.push(ne(tables.person.state, "live"));
	if (input.search) {
		const term = input.search.toLowerCase();
		filters.push(
			sql`(strpos(lower(${tables.person.display_name}),${term})>0 OR strpos(lower(coalesce(${tables.person.email},'')),${term})>0 OR strpos(lower(coalesce(${tables.person.phone},'')),${term})>0)`,
		);
	}
	if (input.city) filters.push(sql`lower(trim(${tables.person.city}))=${input.city.toLowerCase()}`);
	if (input.stages.length) filters.push(inArray(tables.person.stage, input.stages));
	if (input.sources.length) filters.push(inArray(tables.person.source, input.sources));
	if (input.tags.length)
		filters.push(
			sql`NOT EXISTS(SELECT unnest(${sql.param(input.tags)}::uuid[]) EXCEPT SELECT tag_id FROM person_tag WHERE person_id=${tables.person.id} AND plant_id=${tables.person.plant_id})`,
		);
	if (input.adultClassification)
		filters.push(
			sql`${effectiveAdultSql(sql`${tables.person.birth_date}`, sql`${tables.person.adult_classification}`, plantTodaySql(sql`${tables.person.plant_id}`))}=${input.adultClassification}`,
		);
	if (input.commitment !== "any")
		filters.push(
			sql`(CASE WHEN EXISTS(SELECT FROM commitment e JOIN plant pl ON pl.id=e.plant_id WHERE e.plant_id=${tables.person.plant_id} AND e.person_id=${tables.person.id} AND e.voided_at IS NULL AND e.signed_on<=(clock_timestamp() AT TIME ZONE pl.timezone)::date) THEN ${tables.person.commitment_state} ELSE 'unknown' END)=${input.commitment}`,
		);
	if (input.skillCategories || input.skillNames) filters.push(sql`EXISTS(SELECT FROM ${matchedSkills(input)})`);
	if (input.hasPhoto !== undefined) filters.push(sql`((${listPhoto()}) IS NOT NULL)=${input.hasPhoto}`);
	if (input.teamLogin !== undefined)
		filters.push(
			sql`${teamLogin(sql`${tables.person.linked_account_id}`, sql`${tables.person.plant_id}`)}=${input.teamLogin}`,
		);
	if (input.inHousehold !== undefined)
		filters.push(sql`(${tables.person.household_id} IS NOT NULL)=${input.inHousehold}`);
	if (input.movedInto)
		filters.push(
			sql`${tables.person.id} IN (SELECT mv.person_id FROM ${stageMoves(ctx.selected.id, input.movedInto)} mv)`,
		);
	return filters;
}
const matchRow = z.object({
	skills: c.personMatch.shape.skills.nullable(),
	household: c.personMatch.shape.household.nullable(),
	movedOn: c.personMatch.shape.movedOn.nullable(),
});
export function directorySkillMatches(ctx: PeopleReadContext) {
	const input = c.listPeopleRequest.parse({ skillCategories: c.skillCategory.options, limit: 100 });
	const gate = filterGate(ctx, input, authorizeCachedRead(ctx).gate);
	return sql`SELECT coalesce(json_agg(json_build_object('personId', id, 'skills', matches->'skills') ORDER BY created_at,id),'[]'::json)
		FROM (SELECT person.id, person.created_at, ${matchJson(ctx, input)} AS matches FROM person
			WHERE ${and(...peopleFilters(ctx, input, gate))} ORDER BY person.created_at, person.id LIMIT ${input.limit}) skilled`;
}

export function missingEmailCount(ctx: PeopleReadContext) {
	const input = c.listPeopleRequest.parse({ archived: "exclude" });
	const gate = filterGate(ctx, input, authorizeCachedRead(ctx).gate);
	return sql`CASE WHEN ${gate} THEN (SELECT count(*)::int FROM person
		WHERE ${and(...peopleFilters(ctx, input, gate))} AND (email IS NULL OR email ~ '^[[:space:]]*$')) END`;
}

async function list(tx: Tx, ctx: Context, raw: unknown, directory = false) {
	if (ctx.selected.kind !== "plant") deny("unavailable");
	const input = parse(c.listPeopleRequest, raw);
	const gate = filterGate(ctx, input, (await authorizeRead(tx, ctx)).gate);
	const filters = peopleFilters(ctx, input, gate);
	const { total, allowed, summary } = only(
		await tx
			.select({
				total: count(),
				summary: directory ? summarySql(ctx, gate) : sql`null`,
				allowed: sql<boolean>`${gate}`,
			})
			.from(tables.person)
			.where(and(...filters)),
		"The people count",
	);
	if (!allowed) deny("unavailable");
	const pageNumber = directory ? Math.min(input.page, Math.max(1, Math.ceil(total / input.limit))) : input.page;
	const match = matchJson(ctx, input);
	const result = await tx
		.select({
			...personColumns,
			details: directory ? rowSql(ctx) : sql`null`,
			evidence: evidenceJson(ctx.selected.id, sql`person.id`, adminRead(ctx)),
			list_photo: listPhoto().as("list_photo"),
			...(match && { match: match.as("match") }),
		})
		.from(tables.person)
		.where(and(...filters))
		.orderBy(
			...(input.view === "pipeline" ? [asc(tables.person.pipeline_position)] : []),
			asc(tables.person.created_at),
			asc(tables.person.id),
		)
		.limit(input.limit + 1)
		.offset((pageNumber - 1) * input.limit);

	const page = result.slice(0, input.limit);
	const items = projectWith(
		ctx,
		page.map((r) => personRow.parse(r)),
		page.flatMap((r) => evidenceOf(r.evidence)),
	);
	const more = result.length > input.limit;
	const value = c.peoplePage.parse({
		owner: ctx.selected,
		items,
		photos: page.flatMap((r) => {
			const photo = c.listPhoto.nullable().parse(r.list_photo);
			return photo ? [{ personId: r.id, photo }] : [];
		}),
		...(match && {
			matches: page.map((r) => {
				const { skills, household, movedOn } = matchRow.parse(r.match);
				return {
					personId: r.id,
					...(skills && { skills }),
					...(household && { household }),
					...(movedOn && { movedOn }),
				};
			}),
		}),
		total,
		next: more ? pageNumber + 1 : null,
		completeness: more ? "partial" : "complete",
	});
	return {
		value,
		summary,
		details: directory ? page.map((r) => ({ id: r.id, ...directoryRow.parse(r.details) })) : [],
	};
}
export const peopleReader: PeopleReader<Tx> = {
	async getPerson(tx, ctx, raw) {
		return readReply(async () => {
			const input = parse(c.personRequest, raw);
			const { actor, gate } = await authorizeRead(tx, ctx);
			const p = await person(tx, ctx, input.personId, gate);
			await canReadPerson(tx, ctx, p, actor);
			return c.personResult.parse({
				status: "available",
				person: await project(tx, ctx, p, gate),
			});
		});
	},
	async listPeople(tx, ctx, raw) {
		return readReply(async () => (await list(tx, ctx, raw)).value);
	},
	async getOwnAccountPerson(tx, ctx, raw) {
		return readReply(async () => {
			parse(c.ownAccountPersonRequest, raw);
			const { actor, gate } = await authorizeRead(tx, ctx);
			const r = await tx.execute(sql`SELECT g.allowed,p.id FROM (SELECT ${gate} AS allowed) g
 LEFT JOIN person p ON g.allowed AND p.tenant_id=${ctx.selected.id}::uuid AND p.linked_account_id=${actor.accountId}::uuid
 AND p.state='live'`);
			const row = z.object({ allowed: z.boolean(), id: z.uuid().nullable() }).parse(r.rows[0]);
			if (!row.allowed) deny("unavailable");
			return c.accountLinkResult.parse(row.id ? { status: "linked", personId: row.id } : { status: "unlinked" });
		});
	},
	async getStatusWarnings(tx, ctx, raw) {
		return readReply(async () => {
			if (ctx.selected.kind !== "plant") deny("unavailable");
			const input = parse(c.personRequest, raw);
			const { actor, gate } = await authorizeRead(tx, ctx);
			const p = await person(tx, ctx, input.personId, gate);
			await canReadPerson(tx, ctx, p, actor);
			const result = await tx.execute(sql`SELECT pl.material_revision::text AS review,
      (${adminRead(ctx)} AND NOT EXISTS(SELECT FROM four_cs f WHERE f.person_id=${p.id} AND f.plant_id=${ctx.selected.id})) AS assessment_missing,
      (${adminRead(ctx)} AND NOT EXISTS(SELECT FROM interview i WHERE i.person_id=${p.id} AND i.plant_id=${ctx.selected.id})) AS interview_missing,
      (${adminRead(ctx)} AND NOT (${p.commitment_state === "active"} AND EXISTS(SELECT FROM commitment e WHERE e.plant_id=${ctx.selected.id} AND e.person_id=${p.id} AND e.voided_at IS NULL))) AS commitment_missing,
      coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'revision',t.revision::text,'title',t.title,
        'followUp',t.category='follow_up' AND t.parent_id IS NULL AND t.person_id=${p.id}::uuid) ORDER BY t.created_at, t.id) FROM task t
        WHERE t.plant_id=${ctx.selected.id} AND ${openDutiesOf(p.id, p.linked_account_id)}),'[]'::jsonb) AS duties
      FROM plant pl WHERE pl.id=${ctx.selected.id} AND ${gate}`);
			if (!result.rows[0]) deny("unavailable");
			const row = warningsRow.parse(result.rows[0]);
			return c.statusWarningsResult.parse({
				personId: p.id,
				revision: p.revision,
				reviewRevision: row.review,
				openDuties: row.duties,
				warnings: [
					...(row.assessment_missing ? ["assessment_not_recorded"] : []),
					...(row.interview_missing ? ["interview_not_recorded"] : []),
					...(row.commitment_missing ? ["commitment_not_recorded"] : []),
					...(row.duties.length ? ["open_duties"] : []),
				],
				allowedStages: c.stage.options,
				hardGate: false,
			});
		});
	},
	async getPipelineData(tx, ctx, raw) {
		return readReply(async () => (await pipeline(tx, ctx, raw)).value);
	},
	async getActivities(tx, ctx, raw) {
		return readReply(async () => {
			if (ctx.selected.kind !== "plant") deny("unavailable");
			const input = parse(c.activityRequest, raw);
			const { actor, gate } = await authorizeRead(tx, ctx);
			const p = await person(tx, ctx, input.personId, gate);
			await canReadPerson(tx, ctx, p, actor);
			return activities(tx, ctx, p, input, gate);
		});
	},
};
async function activities(tx: Tx, ctx: Context, p: Person, input: z.infer<typeof c.activityRequest>, gate: SQL) {
	const result = await tx.execute(sql`SELECT ${activitiesJson(ctx, sql`${p.id}::uuid`, input, gate)} AS rows`);
	return activityFeed(ctx, p.id, input, result.rows[0]?.rows);
}
const currentNames = (owner: string, v: SQL) =>
	sql`CASE WHEN jsonb_typeof(${v}->'membership')='object' THEN jsonb_set(${v},'{membership,name}',coalesce((SELECT to_jsonb(n.name)
 FROM household n WHERE n.id=(${v}#>>'{membership,householdId}')::uuid AND n.plant_id=${sql.param(owner)}),'"a deleted household"'))
 WHEN jsonb_typeof(${v}->'guardian')='object' THEN jsonb_set(${v},'{guardian,displayName}',coalesce((SELECT to_jsonb(n.display_name)
 FROM person n WHERE n.id=(${v}#>>'{guardian,personId}')::uuid AND n.tenant_id=${sql.param(owner)}),'"A removed person"'))
 ELSE ${v} END`;
export function activitiesJson(ctx: Context, personId: SQL, input: z.infer<typeof c.activityRequest>, gate: SQL) {
	const records = sql`(coalesce(metadata->>'event'=ANY(${sql.param([...recordEvents])}),false) AND NOT ${adminRead(ctx)})`;
	const moved = sql`(before_value->'stage' IS NOT NULL AND after_value->'stage' IS NOT NULL AND before_value->'stage'<>after_value->'stage')`;
	const feed = sql`(SELECT ${personId} UNION ALL SELECT m.id FROM person m WHERE m.merged_into_person_id=${personId} AND m.tenant_id=${sql.param(ctx.selected.id)})`;
	const meetingOf = (participation: SQL) =>
		sql`(SELECT jsonb_build_object('id',mt.id,'type',mt.type,'title',mt.title,'visionNumber',mt.vision_number) FROM participation pt JOIN meeting mt ON mt.id=pt.meeting_id AND mt.plant_id=pt.plant_id WHERE pt.id=${participation})`;
	return sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'occurred_at',a.occurred_at,'recorded_at',a.recorded_at,
 'actor_id',a.actor_id,'revision',a.revision::text,'body',a.body,'edited_at',a.edited_at,'removed_at',a.removed_at,'kind',a.kind,
 'action',a.action,'before_value',${currentNames(ctx.selected.id, sql`a.before_value`)},'after_value',${currentNames(ctx.selected.id, sql`a.after_value`)},'obligation_id',a.obligation_id,'outcome',a.outcome,
 'record_id',a.record_id,'with_person',a.with_person,'reason',a.reason,'actor_exists',EXISTS(SELECT FROM account WHERE id=a.actor_id),
 'author_name',CASE WHEN a.kind='note' THEN nullif(btrim((SELECT display_name FROM seat_identity(a.actor_id))),'') END,'meeting',a.meeting) ORDER BY a.occurred_at DESC,a.id DESC),'[]') FROM (SELECT * FROM (
      SELECT id,occurred_at,recorded_at,author_id AS actor_id,revision,body,edited_at,removed_at,'note' AS category,'note' AS kind,NULL::text AS action,NULL::jsonb AS before_value,NULL::jsonb AS after_value,NULL::uuid AS obligation_id,NULL::text AS outcome,NULL::uuid AS record_id,NULL::jsonb AS with_person,NULL::text AS reason,${meetingOf(sql`person_note.participation_id`)} AS meeting FROM person_note WHERE tenant_id=${sql.param(ctx.selected.id)} AND person_id=${personId}
      UNION ALL
      SELECT id,occurred_at,recorded_at,actor_id,after_revision AS revision,NULL,NULL,NULL,'activity',CASE WHEN ${records} THEN 'stage_changed' WHEN metadata ? 'event' THEN 'record' WHEN action='people.stage_changed' THEN 'stage_changed' WHEN coalesce(before_value ? 'membership' OR after_value ? 'membership',false) THEN 'household_changed' WHEN coalesce(before_value ? 'guardian' OR after_value ? 'guardian',false) THEN 'guardian_changed' ELSE 'activity' END,CASE WHEN ${records} THEN 'people.stage_changed' ELSE coalesce(metadata->>'event',action) END,CASE WHEN action='people.stage_changed' AND NOT coalesce(before_value ? 'stage',false) THEN jsonb_build_object('stage',(SELECT prev.after_value->'stage' FROM audit_event prev WHERE prev.subject_id=h.subject_id AND prev.tenant_id=h.tenant_id AND prev.after_revision<=h.after_revision AND prev.after_value ? 'stage' ORDER BY prev.after_revision DESC,prev.occurred_at DESC,prev.id DESC LIMIT 1)) ELSE before_value END,CASE WHEN action='people.stage_changed' AND NOT coalesce(after_value ? 'stage',false) THEN jsonb_build_object('stage',(SELECT prev.after_value->'stage' FROM audit_event prev WHERE prev.subject_id=h.subject_id AND prev.tenant_id=h.tenant_id AND prev.after_revision<=h.after_revision AND prev.after_value ? 'stage' ORDER BY prev.after_revision DESC,prev.occurred_at DESC,prev.id DESC LIMIT 1)) ELSE after_value END,NULL,NULL,CASE WHEN NOT ${records} THEN (metadata->>'recordId')::uuid END,NULL,CASE WHEN action='people.stage_changed' THEN nullif(btrim(reason),'') END,NULL FROM audit_event h WHERE metadata->>'category' IS DISTINCT FROM 'note' AND kind<>'noop' AND (NOT ${records} OR ${moved}) AND tenant_id=${sql.param(ctx.selected.id)} AND subject_id IN ${feed} AND action IN ('people.created','people.updated','people.retired','people.restored','people.stage_changed','people.recorded','people.corrected','people.merged','people.unmerged')
      UNION ALL
      SELECT h.id,h.occurred_at,h.recorded_at,h.actor_id,NULL,NULL,NULL,NULL,'activity','duplicate',h.action,NULL,NULL,NULL,NULL,NULL,jsonb_build_object('id',o.id,'displayName',o.display_name),NULL,NULL FROM audit_event h JOIN person o ON o.tenant_id=h.tenant_id AND o.id=CASE WHEN h.metadata->>'withPersonId' IN (SELECT f::text FROM ${feed} f(f)) THEN h.subject_id ELSE (h.metadata->>'withPersonId')::uuid END WHERE h.tenant_id=${sql.param(ctx.selected.id)} AND h.kind<>'noop' AND h.action IN ('people.duplicate_dismissed','people.duplicate_restored') AND (h.subject_id IN ${feed} OR h.metadata->>'withPersonId' IN (SELECT f::text FROM ${feed} f(f)))
      UNION ALL
      SELECT id,occurred_at,recorded_at,(SELECT actor_id FROM audit_event WHERE subject_id=contact_outcome.id ORDER BY recorded_at,id LIMIT 1),revision,notes,NULL,NULL,'follow_up','follow_up',contact_channel,NULL,NULL,obligation_id,outcome,NULL,NULL,NULL,NULL FROM contact_outcome WHERE plant_id=${sql.param(ctx.selected.id)} AND person_id=${personId} AND voided_at IS NULL
      UNION ALL
      SELECT g.id,coalesce(g.card_occurred_at,g.card_recorded_at),g.card_recorded_at,g.card_author_id,g.revision,NULL,NULL,NULL,'meeting','card',g.card_response,NULL,NULL,NULL,NULL,NULL,NULL,NULL,${meetingOf(sql`g.id`)} FROM participation g WHERE g.plant_id=${sql.param(ctx.selected.id)} AND g.person_id IN ${feed} AND g.card_response IS NOT NULL AND g.removed_at IS NULL AND ${adminRead(ctx)}
    ) x WHERE ${gate} AND category=ANY(${sql.param(input.kinds ?? ["note", "activity", "follow_up"])}) ORDER BY occurred_at DESC,id DESC LIMIT ${sql.param(input.limit + 1)} OFFSET ${sql.param((input.page - 1) * input.limit)}) a)`;
}
export function activityFeed(ctx: Context, personId: string, input: z.infer<typeof c.activityRequest>, raw: unknown) {
	const found = z.array(z.unknown()).parse(raw);
	const rows = found.slice(0, input.limit).map((row) => activityRow.parse(row)),
		items = [];
	const actions: Record<string, string> = {
		"people.created": "created",
		"people.updated": "updated",
		"people.retired": "retired",
		"people.restored": "restored",
		"people.recorded": "classification_recorded",
		"people.corrected": "classification_corrected",
		"people.duplicate_dismissed": "duplicate_dismissed",
		"people.duplicate_restored": "duplicate_restored",
	};
	const meeting = (m: z.infer<typeof activityRow>["meeting"]) => m && { id: m.id, title: meetingTitle(m) };
	for (const r of rows) {
		const base = {
			id: r.id,
			occurredAt: r.occurred_at.toISOString(),
			recordedAt: r.recorded_at.toISOString(),
			actor:
				r.actor_id && r.actor_exists
					? { kind: "current_account", accountId: r.actor_id }
					: { kind: "former_account", scopeLocalToken: hash([ctx.selected.id, r.id]) },
		};
		if (r.kind === "note")
			items.push({
				...base,
				kind: r.removed_at ? "note_removed" : "note",
				revision: r.revision,
				...(!r.removed_at
					? {
							body: r.body,
							editedAt: r.edited_at?.toISOString() ?? null,
							authorName: r.author_name,
							meeting: meeting(r.meeting),
						}
					: {}),
			});
		else if (r.kind === "card")
			items.push({ ...base, kind: "card", response: cardResponse.parse(r.action), meeting: meeting(r.meeting) });
		else if (r.kind === "stage_changed")
			items.push({
				...base,
				kind: "stage_changed",
				from: c.stage.parse(r.before_value?.stage),
				to: c.stage.parse(r.after_value?.stage),
				reason: r.reason,
			});
		else if (r.kind === "household_changed")
			items.push({
				...base,
				kind: "activity",
				action: actions[r.action ?? ""],
				household: { from: r.before_value?.membership ?? null, to: r.after_value?.membership ?? null },
			});
		else if (r.kind === "guardian_changed") {
			const added = r.after_value?.guardian,
				removed = r.before_value?.guardian,
				named = added ?? removed;
			if (named)
				items.push({
					...base,
					kind: "activity",
					action: actions[r.action ?? ""],
					guardian: { change: added ? "added" : "removed", ...named },
				});
		} else if (r.kind === "record") {
			const from = r.before_value?.stage,
				to = r.after_value?.stage;
			items.push({
				...base,
				kind: "activity",
				action: r.action,
				...(r.record_id ? { recordId: r.record_id } : {}),
				...(from && to && from !== to ? { stage: { from, to } } : {}),
			});
		} else if (r.kind === "duplicate" && r.with_person)
			items.push({ ...base, kind: "activity", action: actions[r.action ?? ""], withPerson: r.with_person });
		else if (r.kind === "follow_up")
			items.push({
				...base,
				kind: "follow_up",
				outcome: r.outcome,
				obligationId: r.obligation_id,
				channel: r.action ?? null,
				notes: r.body ?? null,
			});
		else items.push({ ...base, kind: "activity", action: actions[r.action ?? ""] });
	}
	const more = found.length > input.limit;
	return c.activitiesResult.parse({
		owner: ctx.selected,
		personId,
		items,
		next: more ? input.page + 1 : null,
		completeness: more ? "partial" : "complete",
	});
}

export async function getAccountLink(tx: Tx, ctx: Context, raw: unknown) {
	return readReply(async () => {
		const input = parse(c.personRequest, raw);
		const { actor, gate } = await authorizeRead(tx, ctx);
		const p = await person(tx, ctx, input.personId, gate);
		await canReadPerson(tx, ctx, p, actor);
		return c.accountLinkResult.parse(
			p.linked_account_id ? { status: "linked", personId: p.id } : { status: "unlinked" },
		);
	});
}

export function peopleViewer(authority: RequestActor, own: { id: string; name: string } | null) {
	const actor = authority.actor;
	if (actor.context.kind !== "seat" || actor.context.owner.kind !== "plant") return null;
	return {
		session: authority.session,
		accountId: actor.accountId,
		selected: actor.context.owner,
		role: actor.context.role,
		authority,
		displayName: own?.name ?? "You",
		ownPersonId: own?.id ?? null,
	};
}

export async function readColumnOrders(tx: Tx, ctx: Context, columns: readonly z.infer<typeof c.pipelineColumn>[]) {
	const result = await tx.execute(sql`SELECT u.c AS column,
		coalesce((SELECT revision::text FROM people_column WHERE plant_id=${ctx.selected.id} AND column_name=u.c), '1') AS revision,
		coalesce((SELECT json_agg(json_build_object('id', id, 'revision', revision::text) ORDER BY pipeline_position, created_at, id)
			FROM person WHERE plant_id=${ctx.selected.id} AND state='live'
			AND stage=ANY(CASE WHEN u.c='core_group' THEN ${committedStagesSql()} ELSE ARRAY[u.c] END)), '[]') AS people
		FROM unnest(${sql.param(columns)}::text[]) WITH ORDINALITY AS u(c, i) ORDER BY u.i`);
	return result.rows.map((r) => {
		const row = columnRow.parse(r);
		return {
			column: row.column,
			revision: row.revision,
			personIds: row.people.map((p) => p.id),
			personRevisions: Object.fromEntries(row.people.map((p) => [p.id, p.revision])),
		};
	});
}
const columnRow = z.object({
	column: c.pipelineColumn,
	revision: z.string(),
	people: z.array(z.object({ id: z.uuid(), revision })),
});

async function pipeline(tx: Tx, ctx: Context, raw: unknown, directory = false) {
	const input = parse(c.listPeopleRequest, raw);
	if (ctx.selected.kind !== "plant") deny("unavailable");
	const gate = filterGate(ctx, input, (await authorizeRead(tx, ctx)).gate);
	const columns: readonly z.infer<typeof c.pipelineColumn>[] = input.column ? [input.column] : c.pipelineColumn.options;
	const stages = columns.flatMap((column) =>
		input.stages.length ? input.stages.filter((s) => columnStages(column).includes(s)) : columnStages(column),
	);
	const saved =
		await tx.execute(sql`SELECT g.allowed,${directory ? summarySql(ctx, gate) : sql`null`} AS summary,p.warning_days,p.alert_days,pc.column_name AS column,pc.revision::text AS revision
 FROM (SELECT ${gate} AS allowed) g LEFT JOIN plant p ON g.allowed AND p.id=${ctx.selected.id}::uuid
 LEFT JOIN people_column pc ON g.allowed AND pc.plant_id=${ctx.selected.id}::uuid`);
	if (saved.rows[0]?.allowed !== true) deny("unavailable");
	const thresholds = z.object({ warning_days: z.int(), alert_days: z.int() }).parse(saved.rows[0]);
	const revisions = z
		.array(z.object({ column: z.string().nullable(), revision: z.string().nullable() }))
		.parse(saved.rows)
		.filter((r) => r.column !== null);
	const column = sql<string>`CASE WHEN ${tables.person.stage} = ANY(${committedStagesSql()}) THEN 'core_group' ELSE ${tables.person.stage} END`;
	const window = tx
		.select({
			...personColumns,
			evidence: evidenceJson(ctx.selected.id, sql`person.id`, adminRead(ctx)).as("evidence"),
			details: (directory ? rowSql(ctx) : sql`null`).as("details"),
			pipeline_column: column.as("pipeline_column"),
			rank: sql<number>`(row_number() OVER (PARTITION BY ${column} ORDER BY ${tables.person.pipeline_position}, ${tables.person.created_at}, ${tables.person.id}))::int`.as(
				"rank",
			),
			total: sql<number>`(count(*) OVER (PARTITION BY ${column}))::int`.as("total"),
		})
		.from(tables.person)
		.where(and(...peopleFilters(ctx, { ...input, archived: "exclude", stages }, gate)))
		.as("w");
	const offset = (input.page - 1) * input.limit,
		last = offset + input.limit;
	const rows = stages.length
		? await tx
				.select()
				.from(window)
				.where(or(eq(window.rank, 1), and(gt(window.rank, offset), lte(window.rank, last + 1))))
				.orderBy(asc(window.pipeline_column), asc(window.rank))
		: [];
	const visible = rows.filter((r) => r.rank > offset && r.rank <= last);
	const people = projectWith(
		ctx,
		visible.map((r) => personRow.parse(r)),
		visible.flatMap((r) => evidenceOf(r.evidence)),
	);
	const projected = new Map<string, (typeof people)[number]>(people.map((p) => [p.id, p]));
	const groups = c.pipelineColumn.options.map((name) => {
		const revision = revisions.find((r) => r.column === name)?.revision ?? "1";
		if (!columns.includes(name)) return { column: name, revision, cards: [], total: null, next: null };
		const own = rows.filter((r) => r.pipeline_column === name),
			page = own.filter((r) => r.rank > offset);
		return {
			column: name,
			revision,
			cards: page.slice(0, input.limit).map((r) => known(projected, r.id, "Projected card")),
			total: own[0]?.total ?? 0,
			next: page.length > input.limit ? input.page + 1 : null,
		};
	});
	const ids = groups.flatMap((g) => g.cards.map((p) => p.id));
	const duties = tx
		.select({ id: task_t.id, due_date: task_t.due_date })
		.from(task_t)
		.leftJoin(obligation_o, and(eq(obligation_o.id, task_t.obligation_id), eq(obligation_o.plant_id, task_t.plant_id)))
		.where(
			and(
				eq(task_t.plant_id, ctx.selected.id),
				eq(task_t.person_id, tables.person.id),
				isNull(task_t.parent_id),
				isNull(task_t.deleted_at),
				sql<boolean>`${task_t.status} NOT IN ('complete', 'no_longer_needed')`,
				or(isNull(task_t.obligation_id), and(isNull(obligation_o.waived_at), isNull(obligation_o.superseded_at))),
			),
		)
		.orderBy(asc(task_t.id))
		.limit(101)
		.as("duties");
	const lastActivity = sql`greatest(${tables.person.created_at},
				(SELECT max(n.occurred_at) FROM person_note n WHERE n.tenant_id=${tables.person.tenant_id} AND n.person_id=${tables.person.id}),
				(SELECT max(a.occurred_at) FROM audit_event a WHERE a.tenant_id=${tables.person.tenant_id} AND a.subject_id=${tables.person.id} AND a.kind<>'noop' AND ${seenEvent(ctx, sql`a.metadata`)}),
				(SELECT max(x.occurred_at) FROM contact_outcome x WHERE x.plant_id=${tables.person.tenant_id} AND x.person_id=${tables.person.id} AND x.voided_at IS NULL))`;
	const cards = ids.length
		? await tx
				.select({
					personId: tables.person.id,
					id: duties.id,
					due_date: duties.due_date,
					today: sql<string>`(clock_timestamp() AT TIME ZONE ${plant_p.timezone})::date`,
					lastActivity: sql<string>`to_json(${lastActivity})#>>'{}'`,
					inactivity: sql<"none" | "warning" | "alert">`CASE
								WHEN clock_timestamp()-${lastActivity} > make_interval(days => ${plant_p.alert_days}) THEN 'alert'
								WHEN clock_timestamp()-${lastActivity} > make_interval(days => ${plant_p.warning_days}) THEN 'warning'
								ELSE 'none' END`,
				})
				.from(tables.person)
				.innerJoin(plant_p, eq(plant_p.id, tables.person.plant_id))
				.leftJoinLateral(duties, sql`true`)
				.where(and(eq(tables.person.plant_id, ctx.selected.id), inArray(tables.person.id, ids), gate))
				.orderBy(asc(duties.id))
		: [];
	const activity = new Map(
		cards.map((r) => [r.personId, { lastActivityAt: new Date(r.lastActivity).toISOString(), level: r.inactivity }]),
	);
	const tasks = cards.flatMap((r) => (r.id === null ? [] : [{ ...r, id: r.id }]));
	const byPerson = new Map<string, typeof tasks>();
	for (const task of tasks) {
		const own = byPerson.get(task.personId) ?? [];
		own.push(task);
		if (own.length > 100) deny("source_unavailable");
		byPerson.set(task.personId, own);
	}
	const value = c.pipelineResult.parse({
		owner: ctx.selected,
		groups: groups.map((g) => ({
			...g,
			cards: g.cards.map((person) => {
				const tasks = byPerson.get(person.id) ?? [];
				return {
					person,
					activeParentDuties: tasks.map((t) => ({
						id: t.id,
						dueOn: t.due_date ?? null,
						warning: !t.due_date ? "missing_due_date" : t.due_date < t.today ? "overdue" : "none",
					})),
					coverage: tasks.length ? "covered" : "uncovered",
					inactivity: known(activity, person.id, "Activity of person"),
				};
			}),
		})),
		inactivity: { warningDays: thresholds.warning_days, alertDays: thresholds.alert_days },
		completeness: groups.some((g) => g.next) ? "partial" : "complete",
	});
	return {
		value,
		summary: saved.rows[0].summary,
		details: directory ? visible.map((r) => ({ id: r.id, ...directoryRow.parse(r.details) })) : [],
	};
}

export function readDirectory(tx: Tx, ctx: Context, input: z.infer<typeof c.listPeopleRequest>) {
	return readReply(async () => {
		if (input.view === "pipeline") {
			const result = await pipeline(tx, ctx, input, true);
			return {
				kind: "pipeline" as const,
				pipeline: result.value,
				details: result.details,
				summary: directorySummary(result.summary),
			};
		}
		const result = await list(tx, ctx, input, true);
		return {
			kind: "list" as const,
			page: result.value,
			details: result.details,
			summary: directorySummary(result.summary),
		};
	});
}
