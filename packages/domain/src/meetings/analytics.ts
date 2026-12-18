import * as c from "@everyfield/contracts/meetings";
import { sql, type SQL, type SqlLiteral } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { attendee, evaluationColumns, evaluationOf, guestRow, parseEvaluationFacts } from "./attendance.ts";
import type { MeetingsReply } from "@everyfield/contracts/meetings";
import { deny, one, parse, read, type Reader } from "./core.ts";
import { eligibleOwner } from "../tasks/owner.ts";
import { displayTitle, heldMeeting } from "./rows.ts";

const date = z.coerce.date();

function gated<S extends z.ZodType, T>(
	db: Reader,
	authority: RequestActor,
	admin: boolean,
	schema: S,
	raw: unknown,
	query: (plant: SQL, input: z.output<S>) => SQL,
	body: (row: Record<string, unknown>, input: z.output<S>, viewer: { admin: boolean }) => T,
): Promise<MeetingsReply<T>> {
	return read(authority, async (v) => {
		const input = parse(schema, raw);
		const { row, admin: live } = await one(db, v, query(sql`${v.plantId}::uuid`, input), admin);
		if (!row) deny("unavailable");
		return body(row, input, { admin: live });
	});
}
const meeting = (plant: SQL, meetingId: string) =>
	sql`m.plant_id = ${plant} AND m.id = ${meetingId}::uuid AND m.retired_at IS NULL`;
const here = sql`coalesce(m.actual_occurrence_at, m.starts_at)`;
const counted = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql.raw(`${alias}.retired_at IS NULL AND ${alias}.occurrence_voided_at IS NULL AND ${alias}.status <> 'cancelled'`);
const at = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql.raw(`coalesce(${alias}.actual_occurrence_at, ${alias}.starts_at)`);
const tally = sql`(SELECT json_build_object('attended', count(DISTINCT g.person_id),
	'first_time', count(DISTINCT g.person_id) FILTER (WHERE g.classification = 'first_time'),
	'returning', count(DISTINCT g.person_id) FILTER (WHERE g.classification = 'returning'),
	'core_group', count(DISTINCT g.person_id) FILTER (WHERE g.classification = 'core_group'))
	FROM participation g WHERE g.meeting_id = m.id AND g.presence = 'attended' AND g.removed_at IS NULL)`;
const tallyRow = z.object({
	attended: z.number().int(),
	first_time: z.number().int(),
	returning: z.number().int(),
	core_group: z.number().int(),
});
const counts = (t: z.infer<typeof tallyRow>) => ({
	first_time: t.first_time,
	returning: t.returning,
	core_group: t.core_group,
});
const baselineSql = sql`(SELECT coalesce(json_agg(e.evaluation_scores), '[]') FROM (SELECT o.evaluation_scores
	FROM meeting o WHERE o.plant_id = m.plant_id AND o.type = m.type AND o.evaluation_scores IS NOT NULL
	AND ${counted("o")} AND o.id <> m.id AND ${at("o")} < ${here}
	ORDER BY ${at("o")} DESC, o.id DESC LIMIT 50) e)`;
const previousSql = sql`(SELECT (SELECT count(DISTINCT g.person_id) FROM participation g WHERE g.meeting_id = o.id
	AND g.presence = 'attended' AND g.removed_at IS NULL)::int FROM meeting o WHERE o.plant_id = m.plant_id
	AND o.type = m.type AND o.finalized_at IS NOT NULL AND ${counted("o")}
	AND o.id <> m.id AND (${at("o")}, o.id) < (${here}, m.id) ORDER BY ${at("o")} DESC, o.id DESC LIMIT 1)`;
const progressSql = sql`(SELECT json_build_object(
	'total', count(*) FILTER (WHERE b.kind = 'follow_up'),
	'complete', count(*) FILTER (WHERE b.kind = 'follow_up' AND t.status = 'complete'),
	'closed', count(*) FILTER (WHERE b.kind = 'follow_up' AND (t.status = 'no_longer_needed' OR t.id IS NULL)),
	'open', count(*) FILTER (WHERE b.kind = 'follow_up' AND t.status NOT IN ('complete', 'no_longer_needed')),
	'needs_owner', count(*) FILTER (WHERE b.kind = 'follow_up' AND t.status NOT IN ('complete', 'no_longer_needed')
		AND NOT EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id = t.id AND ${eligibleOwner(sql`ta.account_id`, sql`t.plant_id`)})),
	'evaluation', (SELECT json_build_object('task_id', et.id, 'status', coalesce(et.status, 'deleted'),
		'needs_owner', NOT EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id = et.id)) FROM obligation eb LEFT JOIN task et ON et.obligation_id = eb.id
		AND et.deleted_at IS NULL WHERE eb.meeting_id = m.id AND eb.kind = 'evaluation' LIMIT 1))
	FROM obligation b LEFT JOIN task t ON t.obligation_id = b.id AND t.deleted_at IS NULL
	WHERE b.meeting_id = m.id AND b.superseded_at IS NULL)`;
const progressRow = z.object({
	total: z.number().int(),
	complete: z.number().int(),
	closed: z.number().int(),
	open: z.number().int(),
	needs_owner: z.number().int(),
	evaluation: z.object({ task_id: z.uuid().nullable(), status: z.string(), needs_owner: z.boolean() }).nullable(),
});
const progress = (meetingId: string, p: z.infer<typeof progressRow>) =>
	c.taskProgress.parse({
		meetingId,
		followUps: { total: p.total, open: p.open, complete: p.complete, closed: p.closed, needsOwner: p.needs_owner },
		evaluation: p.evaluation
			? { taskId: p.evaluation.task_id, status: p.evaluation.status, needsOwner: p.evaluation.needs_owner }
			: null,
	});

const tenths = (scores: readonly number[]) => Math.round((scores.reduce((a, b) => a + b, 0) * 10) / scores.length);
function compare(meetingId: string, current: number[] | null, earlier: number[][], corrected: boolean) {
	const now = current ? tenths(current) : null;
	const base = earlier.length ? Math.round(earlier.map(tenths).reduce((a, b) => a + b, 0) / earlier.length) : null;
	return c.evaluationComparison.parse({
		meetingId,
		current: now === null ? { status: "unknown" } : { status: "known", value: now / 10 },
		baseline: base === null ? { status: "unknown" } : { status: "known", value: base / 10, count: earlier.length },
		delta: now === null || base === null ? { status: "unknown" } : { status: "known", value: (now - base) / 10 },
		corrected,
	});
}
function growthOf(attended: number, previous: number | null) {
	if (previous === null) return { status: "unknown" as const };
	if (previous === 0) return { status: "unavailable" as const, difference: attended };
	return {
		status: "known" as const,
		difference: attended - previous,
		percent: Math.round(((attended - previous) * 1000) / previous) / 10,
	};
}
const window = (i: z.infer<typeof c.reportRequest>) =>
	sql`m.type = ANY(${sql.param([...new Set(i.types)])}::text[]) AND (${i.from}::date IS NULL OR m.local_date >= ${i.from}::date)
		AND (${i.to}::date IS NULL OR m.local_date <= ${i.to}::date)`;
const windowOf = (i: z.infer<typeof c.reportRequest>) => ({ types: [...new Set(i.types)], from: i.from, to: i.to });
const pointRow = z.object({
	id: z.uuid(),
	type: c.meetingType,
	title: z.string().nullable(),
	vision_number: z.number().int().nullable(),
	occurred_at: date,
	local_date: z.string(),
});
const point = (p: z.infer<typeof pointRow>) => ({
	meetingId: p.id,
	type: p.type,
	displayTitle: displayTitle(p),
	occurredAt: p.occurred_at.toISOString(),
	localDate: p.local_date,
});
const pointColumns = sql`m.id, m.type, m.title, m.vision_number, ${here} AS occurred_at, m.local_date::text AS local_date`;

export const leadsLiveTeam = (accountId: string, team: SQL) =>
	sql`EXISTS (SELECT FROM team t JOIN person lp ON lp.id = t.leader_person_id
		WHERE ${team} AND t.archived_at IS NULL AND lp.state = 'live' AND lp.linked_account_id = ${accountId}::uuid)`;
export const attendanceColumns = (i: z.infer<typeof c.attendanceListRequest>, accountId: string) =>
	sql`m.attendance_revision::text AS attendance_revision, m.finalized_at,
				(m.type = 'team_meeting' AND ${leadsLiveTeam(accountId, sql`t.id = m.team_id AND t.plant_id = m.plant_id`)}) AS leads,
				m.finalized_revision::text AS finalized_revision,
				(SELECT count(*)::int FROM participation g WHERE g.meeting_id = m.id AND g.removed_at IS NULL) AS matched,
				(SELECT coalesce(json_agg(x ORDER BY x.n), '[]') FROM (SELECT g.id, g.revision::text AS revision, g.person_id,
					g.presence, coalesce(g.rsvp, 'pending') AS rsvp, g.card_response IS NOT NULL AS has_card, g.removed_at,
					g.classification, g.classification_stage,
					g.classification_person_revision::text AS classification_person_revision, g.classification_as_of,
					g.prior_vision_id, g.actual_occurrence_at, p.display_name, p.state AS person_state,
					row_number() OVER (ORDER BY p.display_name, g.id) AS n
					FROM participation g JOIN person p ON p.id = g.person_id WHERE g.meeting_id = m.id AND g.removed_at IS NULL
					ORDER BY p.display_name, g.id LIMIT ${i.limit} OFFSET ${(i.page - 1) * i.limit}) x) AS items`;
export function attendanceValue(
	row: Record<string, unknown>,
	i: z.infer<typeof c.attendanceListRequest>,
	viewer: { admin: boolean },
) {
	const f = z
		.object({
			attendance_revision: z.string(),
			leads: z.boolean(),
			finalized_at: date.nullable(),
			finalized_revision: z.string().nullable(),
			matched: z.number().int(),
			items: z.array(guestRow),
		})
		.parse(row);
	return c.attendanceList.parse({
		meetingId: i.meetingId,
		attendanceRevision: f.attendance_revision,
		finalized: f.finalized_at ? { at: f.finalized_at.toISOString(), revision: f.finalized_revision } : null,
		items: f.items.map(attendee),
		matched: f.matched,
		returned: f.items.length,
		page: i.page,
		next: i.page * i.limit < f.matched ? i.page + 1 : null,
		completeness: "complete",
		viewerCanMarkAttendance: viewer.admin || f.leads,
	});
}

export const attendanceReader = {
	async listAttendance(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			false,
			c.attendanceListRequest,
			raw,
			(plant, i) =>
				sql`SELECT ${attendanceColumns(i, authority.actor.accountId)} FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i, viewer) => attendanceValue(row, i, viewer),
		);
	},
	async attendanceSummary(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT m.attendance_revision::text AS attendance_revision, m.finalized_at,
				m.finalized_revision::text AS finalized_revision, ${tally} AS tally,
				(SELECT json_build_object('guests', count(*), 'absent', count(*) FILTER (WHERE g.presence = 'absent'),
					'excused', count(*) FILTER (WHERE g.presence = 'excused'))
					FROM participation g WHERE g.meeting_id = m.id AND g.removed_at IS NULL) AS presence
				FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i) => {
				const f = z
					.object({
						attendance_revision: z.string(),
						finalized_at: date.nullable(),
						finalized_revision: z.string().nullable(),
						tally: tallyRow,
						presence: z.object({ guests: z.number().int(), absent: z.number().int(), excused: z.number().int() }),
					})
					.parse(row);
				return c.attendanceSummary.parse({
					meetingId: i.meetingId,
					attendanceRevision: f.attendance_revision,
					finalized: f.finalized_at ? { at: f.finalized_at.toISOString(), revision: f.finalized_revision } : null,
					guests: f.presence.guests,
					attended: f.tally.attended,
					absent: f.presence.absent,
					excused: f.presence.excused,
					classifications: counts(f.tally),
				});
			},
		);
	},
	async getEvaluation(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			false,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT ${evaluationColumns} FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i, v) => {
				const e = evaluationOf(parseEvaluationFacts(row), v.admin);
				return c.evaluationResult.parse(
					e ? { status: "available", evaluation: e } : { status: "none", meetingId: i.meetingId },
				);
			},
		);
	},
	async evaluationHistory(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT (SELECT coalesce(json_agg(json_build_object('event', a.metadata->>'event',
					'at', a.occurred_at, 'actor', a.actor_id, 'before', a.before_value, 'after', a.after_value,
					'actor_name', (SELECT nullif(btrim(s.display_name), '') FROM seat_identity(a.actor_id) s),
					'reason', a.reason, 'notes_changed', coalesce((a.metadata->>'notesChanged')::boolean, false))
					ORDER BY a.occurred_at, a.id), '[]') FROM audit_event a WHERE a.tenant_id = m.plant_id
					AND a.subject_id = m.id AND a.kind <> 'noop'
					AND a.metadata->>'event' IN ('evaluation_recorded', 'evaluation_corrected')) AS entries,
				m.evaluation_notes AS notes
				FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i, v) => {
				const entries = z
					.array(
						z.object({
							event: z.enum(["evaluation_recorded", "evaluation_corrected"]),
							at: date,
							actor: z.uuid().nullable(),
							actor_name: z.string().nullable(),
							before: z.looseObject({ average: z.number().optional() }).nullable(),
							after: z.looseObject({
								average: z.number().optional(),
								notes: z.boolean().optional(),
								revision: z.string(),
							}),
							reason: z.string().nullable(),
							notes_changed: z.boolean(),
						}),
					)
					.parse(row.entries);
				const factors = (x: Record<string, unknown> | null) =>
					x ? Object.fromEntries(c.evaluationFactors.filter((k) => k in x).map((k) => [k, x[k]])) : null;
				return c.evaluationHistory.parse({
					meetingId: i.meetingId,
					notes: v.admin ? z.string().nullable().parse(row.notes) : null,
					entries: entries.map((e) => ({
						kind: e.event === "evaluation_recorded" ? "recorded" : "corrected",
						at: e.at.toISOString(),
						actor: e.actor
							? { kind: "current_account", accountId: e.actor, name: e.actor_name }
							: { kind: "former_account" },
						before: factors(e.before),
						after: factors(e.after),
						average:
							e.after.average === undefined ? null : { before: e.before?.average ?? null, after: e.after.average },
						notesChanged: e.event === "evaluation_recorded" ? e.after.notes === true : e.notes_changed,
						reason: e.reason,
						revision: e.after.revision,
					})),
				});
			},
		);
	},
	async evaluationTrend(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.reportRequest,
			raw,
			(plant, i) => sql`SELECT (SELECT coalesce(json_agg(x ORDER BY x.occurred_at, x.id), '[]') FROM
				(SELECT ${pointColumns}, m.evaluation_scores AS scores, m.evaluation_corrected_at IS NOT NULL AS corrected
				FROM meeting m WHERE m.plant_id = ${plant} AND ${window(i)} AND m.evaluation_scores IS NOT NULL
				AND ${counted("m")} ORDER BY ${here} DESC, m.id DESC LIMIT ${i.limit}) x) AS points`,
			(row, i) =>
				c.evaluationTrend.parse({
					window: windowOf(i),
					points: z
						.array(pointRow.extend({ scores: z.array(z.number().int()), corrected: z.boolean() }))
						.parse(row.points)
						.map((p) => ({ ...point(p), average: tenths(p.scores) / 10, corrected: p.corrected })),
				}),
		);
	},
	async compareEvaluation(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT m.evaluation_scores AS scores,
				m.evaluation_corrected_at IS NOT NULL AS corrected, ${baselineSql} AS earlier
				FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i) => {
				const f = z
					.object({
						scores: z.array(z.number().int()).nullable(),
						corrected: z.boolean(),
						earlier: z.array(z.array(z.number().int())),
					})
					.parse(row);
				return compare(i.meetingId, f.scores, f.earlier, f.corrected);
			},
		);
	},
	async attendanceTrend(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.reportRequest,
			raw,
			(plant, i) => sql`SELECT (SELECT coalesce(json_agg(x ORDER BY x.occurred_at, x.id), '[]') FROM
				(SELECT ${pointColumns}, ${tally} AS tally, ${previousSql} AS previous FROM meeting m
				WHERE m.plant_id = ${plant} AND ${window(i)} AND m.finalized_at IS NOT NULL AND ${heldMeeting()}
				ORDER BY ${here} DESC, m.id DESC LIMIT ${i.limit}) x) AS points`,
			(row, i) =>
				c.attendanceTrend.parse({
					window: windowOf(i),
					points: z
						.array(pointRow.extend({ tally: tallyRow, previous: z.number().int().nullable() }))
						.parse(row.points)
						.map((p) => ({
							...point(p),
							attended: p.tally.attended,
							classifications: counts(p.tally),
							growth: growthOf(p.tally.attended, p.previous),
						})),
				}),
		);
	},
	async summaryStats(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.reportRequest,
			raw,
			(plant, i) => sql`WITH w AS (SELECT m.* FROM meeting m WHERE m.plant_id = ${plant} AND ${window(i)}
					AND ${counted("m")} AND ${here} <= clock_timestamp()),
				a AS (SELECT g.person_id, g.classification FROM w m JOIN participation g ON g.meeting_id = m.id
					WHERE m.finalized_at IS NOT NULL AND g.presence = 'attended' AND g.removed_at IS NULL)
				SELECT (SELECT count(*)::int FROM w m WHERE ${heldMeeting()}) AS held,
				(SELECT count(*)::int FROM w WHERE finalized_at IS NOT NULL) AS finalized,
				(SELECT count(*)::int FROM a) AS attendances, (SELECT count(DISTINCT person_id)::int FROM a) AS unique_attendees,
				(SELECT count(*)::int FROM a WHERE classification = 'first_time') AS first_time,
				(SELECT count(*)::int FROM a WHERE classification = 'returning') AS returning,
				(SELECT coalesce(json_agg(evaluation_scores), '[]') FROM w WHERE evaluation_scores IS NOT NULL) AS evaluations`,
			(row, i) => {
				const f = z
					.object({
						held: z.number().int(),
						finalized: z.number().int(),
						attendances: z.number().int(),
						unique_attendees: z.number().int(),
						first_time: z.number().int(),
						returning: z.number().int(),
						evaluations: z.array(z.array(z.number().int())),
					})
					.parse(row);
				const evaluated = f.evaluations.map(tenths);
				return {
					window: windowOf(i),
					held: f.held,
					finalized: f.finalized,
					attendances: f.attendances,
					uniqueAttendees: f.unique_attendees,
					averageAttendance: f.finalized
						? { status: "known", value: Math.round((f.attendances * 10) / f.finalized) / 10 }
						: { status: "unknown" },
					firstTime: f.first_time,
					returning: f.returning,
					averageEvaluation: evaluated.length
						? {
								status: "known",
								value: Math.round(evaluated.reduce((a, b) => a + b, 0) / evaluated.length) / 10,
							}
						: { status: "unknown" },
				} satisfies z.output<typeof c.summaryStats>;
			},
		);
	},
	async linkedTaskProgress(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT ${progressSql} AS progress FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i) => progress(i.meetingId, progressRow.parse(row.progress)),
		);
	},
	async readAnalytics(db: Reader, authority: RequestActor, raw: unknown) {
		return gated(
			db,
			authority,
			true,
			c.meetingRequest,
			raw,
			(plant, i) => sql`SELECT m.type, m.finalized_at IS NOT NULL AS finalized, ${tally} AS tally,
				${previousSql} AS previous, m.evaluation_scores AS scores, m.evaluation_corrected_at IS NOT NULL AS corrected,
				${baselineSql} AS earlier, ${progressSql} AS progress
				FROM meeting m WHERE ${meeting(plant, i.meetingId)}`,
			(row, i) => {
				const f = z
					.object({
						type: c.meetingType,
						finalized: z.boolean(),
						tally: tallyRow,
						previous: z.number().int().nullable(),
						scores: z.array(z.number().int()).nullable(),
						corrected: z.boolean(),
						earlier: z.array(z.array(z.number().int())),
						progress: progressRow,
					})
					.parse(row);
				return c.meetingAnalytics.parse({
					meetingId: i.meetingId,
					type: f.type,
					attended: f.finalized ? { status: "known", value: f.tally.attended } : { status: "unknown" },
					classifications: f.finalized ? counts(f.tally) : null,
					growth: f.finalized ? growthOf(f.tally.attended, f.previous) : { status: "unknown" },
					evaluation: f.type === "vision_meeting" ? compare(i.meetingId, f.scores, f.earlier, f.corrected) : null,
					tasks: progress(i.meetingId, f.progress),
				});
			},
		);
	},
};
