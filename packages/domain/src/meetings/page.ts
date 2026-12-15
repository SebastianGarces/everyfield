import { instant } from "@everyfield/contracts/common";
import { rsvp } from "@everyfield/contracts/meetings";
import { phaseNumber } from "@everyfield/contracts/phases";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { factInputs, followUpInputsSql, followUpFacts } from "../intelligence/facts.ts";
import { ratesOf, followUpsCell } from "../intelligence/views.ts";
import { one, read, type Reader } from "./core.ts";
import { meetingColumns, meetingRow, summary, displayTitle, heldMeeting } from "./rows.ts";

const vision = sql`(SELECT coalesce(json_agg(v ORDER BY v.at_,v.id),'[]') FROM (
 SELECT m.id,coalesce(m.actual_occurrence_at,m.starts_at) AS at_,
 (coalesce(m.actual_occurrence_at,m.starts_at) AT TIME ZONE m.timezone)::date::text AS day,
 CASE WHEN m.finalized_at IS NOT NULL THEN count(g.id) END AS attended,
 count(g.id) FILTER (WHERE m.finalized_at IS NOT NULL AND g.classification='first_time'
 AND m.local_date BETWEEN x.today-27 AND x.today) AS first_time
 FROM meeting m LEFT JOIN participation g ON g.meeting_id=m.id AND g.removed_at IS NULL AND g.presence='attended'
 WHERE m.plant_id=x.id AND m.type='vision_meeting' AND ${heldMeeting()} GROUP BY m.id) v)`;

const nextMeeting = sql`(SELECT row_to_json(n) FROM (SELECT ${meetingColumns},
 (SELECT coalesce(json_agg(json_build_object('name',p.display_name,'rsvp',coalesce(g.rsvp,'pending'))
 ORDER BY p.display_name,g.id),'[]') FROM participation g JOIN person p ON p.id=g.person_id
 WHERE g.meeting_id=m.id AND g.removed_at IS NULL AND NOT g.walk_in) AS responses
 FROM meeting m WHERE m.plant_id=x.id AND m.retired_at IS NULL AND m.starts_at>=clock_timestamp()
 AND m.status IN ('planning','ready','in_progress') ORDER BY m.starts_at,m.id LIMIT 1) n)`;

const previous = sql`(SELECT json_build_object('day',r.day,'follow',r.facts->'followUps') FROM
 (SELECT facts,available_at,id,coalesce(facts->>'today',(as_of AT TIME ZONE x.timezone)::date::text) AS day
 FROM assessment_run WHERE plant_id=x.id AND outcome='published') r
 WHERE r.day<x.today::text ORDER BY r.available_at DESC,r.id DESC LIMIT 1)`;

const overview = z.object({
	phase: phaseNumber,
	history: z.boolean(),
	at: z.coerce.date(),
	next: meetingRow.extend({ responses: z.array(z.object({ name: z.string(), rsvp })) }).nullable(),
	vision: z.array(z.object({ day: z.string(), attended: z.number().nullable(), first_time: z.number() })),
	previous: z.object({ day: z.string(), follow: followUpsCell }).nullable(),
});

export function meetingOverview(db: Reader, authority: RequestActor) {
	return read(authority, async (v) => {
		const { row, admin } = await one(
			db,
			v,
			sql`WITH x AS (SELECT id,phase,timezone,(statement_timestamp() AT TIME ZONE timezone)::date AS today
 FROM plant WHERE id=${v.plantId}::uuid)
 SELECT x.phase,statement_timestamp() AS at,
 EXISTS(SELECT FROM meeting WHERE plant_id=x.id AND retired_at IS NULL) AS history,
 ${vision} AS vision,${nextMeeting} AS next,
 CASE WHEN a.access_admin THEN ${followUpInputsSql(sql`x.id`)} END AS follow,
 CASE WHEN a.access_admin THEN ${previous} END AS previous FROM x`,
		);
		const data = overview.parse(row);
		const trend = data.vision.flatMap((m) => (m.attended === null ? [] : [{ attended: m.attended }]));
		return {
			phase: admin ? data.phase : null,
			history: data.history,
			dates: data.vision.map((m) => m.day),
			next: data.next ? summary(data.next) : null,
			responses: data.next?.responses ?? null,
			report: admin
				? {
						average: trend.length
							? Math.round((trend.reduce((n, m) => n + m.attended, 0) * 10) / trend.length) / 10
							: null,
						first: data.vision.reduce((n, m) => n + m.first_time, 0),
						trend: trend.slice(-4),
						follow: followUpFacts(factInputs.shape.followUps.parse(row?.follow), instant.parse(data.at.toISOString())),
						previous: ratesOf(data.previous?.follow ?? null).followUpWithin48Hours,
						compared: data.previous?.day,
					}
				: null,
		};
	});
}

export const guestHistoryColumns = sql`
 (SELECT coalesce(json_object_agg(c.person_id,c.visits),'{}') FROM (
 SELECT roster.person_id,count(h.id) AS visits FROM participation roster
 LEFT JOIN participation past ON past.person_id=roster.person_id AND past.plant_id=m.plant_id
 AND past.removed_at IS NULL AND past.presence='attended'
 LEFT JOIN meeting h ON h.id=past.meeting_id AND h.plant_id=m.plant_id AND ${heldMeeting(sql`h`)}
 WHERE roster.meeting_id=m.id AND roster.removed_at IS NULL GROUP BY roster.person_id) c) AS visits,
 (WITH candidates AS (SELECT * FROM obligation WHERE plant_id=m.plant_id AND kind='follow_up' AND superseded_at IS NULL),
 prior AS (SELECT meeting_id FROM candidates WHERE meeting_id<>m.id AND origin_at<coalesce(m.actual_occurrence_at,m.starts_at)
 ORDER BY origin_at DESC,id LIMIT 1)
 SELECT coalesce(json_agg(json_build_object('id',h.id,'title',h.title,'type',h.type,'vision_number',h.vision_number,
 'person',o.person_id,'name',p.display_name,'origin',o.origin_at,'due',o.due_date::text,
 'open',o.waived_at IS NULL AND (t.deleted_at IS NOT NULL OR t.status IS NULL OR t.status NOT IN ('complete','no_longer_needed')))
 ORDER BY o.origin_at DESC,o.id),'[]')
 FROM candidates o JOIN meeting h ON h.id=o.meeting_id AND h.plant_id=m.plant_id
 LEFT JOIN person p ON p.id=o.person_id AND p.tenant_id=m.plant_id
 LEFT JOIN LATERAL (SELECT status,deleted_at FROM task WHERE obligation_id=o.id AND plant_id=m.plant_id
 ORDER BY deleted_at NULLS FIRST,created_at DESC LIMIT 1) t ON true
 WHERE o.meeting_id=m.id OR o.meeting_id=(SELECT meeting_id FROM prior)) AS obligations`;

const obligation = meetingRow.pick({ id: true, title: true, type: true, vision_number: true }).extend({
	person: z.uuid().nullable(),
	name: z.string().nullable(),
	origin: z.string(),
	due: z.string(),
	open: z.boolean(),
});
export function guestHistory(row: Record<string, unknown>) {
	return {
		visits: z.record(z.uuid(), z.int()).parse(row.visits),
		obligations: z
			.array(obligation)
			.parse(row.obligations)
			.map((o) => ({
				meeting: { id: o.id, label: displayTitle(o) },
				person: o.person ? { id: o.person, label: o.name ?? "" } : null,
				origin: { at: o.origin },
				dueDate: o.due,
				state: o.open ? "open" : "closed",
			})),
	};
}
