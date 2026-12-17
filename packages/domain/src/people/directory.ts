import { CONTACT_RECENT_DAYS } from "@everyfield/contracts/intelligence";
import { personTag, stage } from "@everyfield/contracts/people";
import { sql, type SQL } from "@everyfield/db/query";
import { z } from "zod";
import { heldMeeting } from "../meetings/rows.ts";
import { adminRead, type Context } from "./core.ts";
import { personTagsJson } from "./tags-skills/index.ts";

const count = z.int().nonnegative();
const summary = z.object({
	stages: z.partialRecord(stage, count),
	additions: count,
	overdue: count,
	noContact: count.nullable(),
	tags: z.array(personTag),
});
export function directorySummary(raw: unknown) {
	return { ...summary.parse(raw), recentDays: CONTACT_RECENT_DAYS };
}

export function summarySql(ctx: Context, gate: SQL) {
	const plant = sql`${ctx.selected.id}::uuid`;
	return sql`(SELECT jsonb_build_object(
	'stages', (SELECT coalesce(jsonb_object_agg(stage,n),'{}') FROM
		(SELECT stage,count(*) n FROM person WHERE plant_id=pl.id AND state='live' GROUP BY stage) counts),
	'additions', (SELECT count(*) FROM person WHERE plant_id=pl.id AND state='live'
		AND date_trunc('month',created_at AT TIME ZONE pl.timezone)=date_trunc('month',now() AT TIME ZONE pl.timezone)),
	'overdue', (SELECT count(*) FROM task t JOIN person p ON p.id=t.person_id AND p.plant_id=t.plant_id
		LEFT JOIN obligation o ON o.id=t.obligation_id AND o.plant_id=t.plant_id
		WHERE t.plant_id=pl.id AND p.state='live' AND t.parent_id IS NULL AND t.deleted_at IS NULL
		AND t.status NOT IN ('complete','no_longer_needed') AND o.waived_at IS NULL AND o.superseded_at IS NULL
		AND t.due_date < (now() AT TIME ZONE pl.timezone)::date),
	'noContact', CASE WHEN ${adminRead(ctx)} THEN (SELECT count(*) FROM person p
		WHERE p.plant_id=pl.id AND p.state='live' AND NOT EXISTS (SELECT FROM contact_outcome e
		WHERE e.plant_id=pl.id AND e.person_id=p.id AND e.voided_at IS NULL AND e.outcome='contacted'
		AND e.occurred_at > now() - make_interval(hours => ${CONTACT_RECENT_DAYS * 24}))) END,
	'tags', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'color',color)
		ORDER BY normalized_name,id),'[]') FROM tag WHERE plant_id=pl.id))
	FROM plant pl WHERE pl.id=${plant} AND ${gate})`;
}

export const directoryRow = z.object({
	household: z.string().nullable(),
	inviter: z.string().nullable(),
	lastContactedAt: z.string().nullable(),
	vision: count,
	teamNames: z.array(z.string()),
	tags: z.array(personTag),
});

export function personInviterSql(ctx: Context) {
	return sql`CASE WHEN ${adminRead(ctx)} AND person.state='live' AND person.email IS NULL AND person.phone IS NULL THEN
		(SELECT i.display_name FROM participation pa JOIN meeting m ON m.id=pa.meeting_id AND m.plant_id=pa.plant_id
		JOIN person i ON i.id=pa.inviter_person_id AND i.plant_id=pa.plant_id AND i.state='live'
		WHERE pa.plant_id=person.plant_id AND pa.person_id=person.id AND pa.removed_at IS NULL
		AND pa.presence='attended' AND ${heldMeeting()} ORDER BY coalesce(m.actual_occurrence_at,m.starts_at),m.id LIMIT 1) END`;
}

export function rowSql(ctx: Context) {
	return sql`jsonb_build_object(
	'household', (SELECT h.name FROM household h WHERE h.plant_id=person.plant_id AND h.id=person.household_id),
	'inviter', ${personInviterSql(ctx)},
	'lastContactedAt', CASE WHEN ${adminRead(ctx)} AND person.state='live' THEN
		(SELECT max(e.occurred_at) FROM contact_outcome e WHERE e.plant_id=person.plant_id
		AND e.person_id=person.id AND e.voided_at IS NULL AND e.outcome='contacted') END,
	'vision', (SELECT count(DISTINCT m.id) FROM participation pa JOIN meeting m
		ON m.id=pa.meeting_id AND m.plant_id=pa.plant_id
		WHERE pa.plant_id=person.plant_id AND pa.person_id=person.id AND pa.removed_at IS NULL
		AND pa.presence='attended' AND m.type='vision_meeting' AND ${heldMeeting()}),
	'teamNames', ARRAY(SELECT DISTINCT t.name FROM team_tenure tn JOIN team_role r
		ON r.id=tn.role_id AND r.plant_id=tn.plant_id JOIN team t ON t.id=r.team_id AND t.plant_id=r.plant_id
		WHERE tn.plant_id=person.plant_id AND tn.person_id=person.id AND person.state='live'
		AND tn.ended_on IS NULL AND r.retired_at IS NULL AND t.archived_at IS NULL ORDER BY t.name),
	'tags', ${personTagsJson(ctx.selected.id)})`;
}
