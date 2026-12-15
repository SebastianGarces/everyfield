import {
	MEETING_TYPE_TITLE,
	addCivilDays,
	churchDay,
	calendarContext,
	counted,
	dayText,
	frozenClock,
	instant,
	localDate,
	localDateTime,
	resolveCalendar,
	timeZone,
	weekdayOf,
	type Instant,
	type TimeZone,
} from "@everyfield/contracts/common";
import {
	oversightDigestResult,
	planterDigestResult,
	readOversightDigestRequest,
	readPlanterDigestRequest,
} from "@everyfield/contracts/notifications";
import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { churchDigestCadence, defaultDigestCadence } from "@everyfield/contracts/settings";
import { z } from "zod";
import { confirmedCount, meetingLocalTime } from "../meetings/index.ts";
import { committedStagesSql } from "../people/index.ts";
import { dueGroup } from "../tasks/index.ts";
import { PHASE_NAME } from "@everyfield/contracts/phases";
import { RequestActor, deny, jsonValue, parse, readReply, seatAccess } from "./core.ts";

function automatic(wall: string, zone: TimeZone): Instant {
	const resolved = resolveCalendar(localDateTime.parse(wall), zone, "automatic");
	if (resolved.kind !== "resolved") throw Error("calendar_unresolved");
	return resolved.occurrence.instant;
}
export function owedPeriod(
	config: { zone: string; cadence: "daily" | "weekly"; weekday: number; hour: number; completedDaysOnly?: boolean },
	asOf: string,
	coveredThrough: string | null,
) {
	const now = instant.parse(asOf),
		zone = timeZone.parse(config.zone);
	const slot = (date: string) => automatic(`${date}T${String(config.hour).padStart(2, "0")}:00:00`, zone);
	const today = calendarContext(zone, frozenClock(now)).localDate;
	let end = today;
	if (slot(end) > now) end = addCivilDays(end, -1);
	if (config.cadence === "weekly") {
		const weekday = weekdayOf(end);
		end = addCivilDays(end, -((weekday - config.weekday + 7) % 7));
	}
	if (config.completedDaysOnly) end = addCivilDays(end, -1);
	const start = coveredThrough
		? addCivilDays(localDate.parse(coveredThrough), 1)
		: addCivilDays(end, config.cadence === "weekly" ? -6 : 0);
	if (start > end) return null;
	const released = { after: slot(addCivilDays(start, -1)), through: slot(end) };
	return { start, end, next: addCivilDays(end, config.cadence === "weekly" ? 7 : 1), zone, today, released };
}

const oversightRow = z.object({
	allowed: z.boolean(),
	timezone: z.string().nullable(),
	lines: z.array(z.object({ plant: z.uuid(), date: z.string(), count: z.number().int().positive() })),
});
const planterRow = z.object({
	timezone: z.string().nullable(),
	church_cadence: z.enum(["off", "daily", "weekly"]).nullable(),
	in_app: z.boolean().nullable(),
	cadence: z.enum(["daily", "weekly"]).nullable(),
	weekday: z.number().int().nullable(),
	hour: z.number().int().nullable(),
	allowed: z.boolean(),
});
const actions =
	"'tasks.changed','tasks.completed','meetings.changed','meetings.finalized','people.updated','people.created','plant.profile_changed'";

export const OVERSIGHT_SLOT = { weekday: 1, hour: 7 } as const;

export function nextDigestInstant(
	zone: TimeZone,
	cadence: "daily" | "weekly",
	now: Date,
	slot: { weekday: number; hour: number } = { weekday: 0, hour: 16 },
): Instant {
	const hour = String(slot.hour).padStart(2, "0");
	for (let day = 0; day < 14; day++) {
		const date = localDate.parse(churchDay(now.getTime() + day * 86_400_000, zone));
		if (cadence === "weekly" && weekdayOf(date) !== slot.weekday) continue;
		const resolved = resolveCalendar(localDateTime.parse(`${date}T${hour}:00:00`), zone, "automatic");
		if (resolved.kind !== "resolved") continue;
		if (Date.parse(resolved.occurrence.instant) > now.getTime()) return resolved.occurrence.instant;
	}
	throw new RangeError("digest slot");
}

export async function readOversightDigest(db: Database, authority: RequestActor, raw: unknown) {
	return readReply(async () => {
		const input = parse(readOversightDigestRequest, raw);
		const result = await db.execute(sql`WITH allowed AS (
				SELECT o.timezone FROM organization o
				WHERE o.id = ${input.organizationId}::uuid AND o.kind = ${input.organizationKind}
					AND ${seatAccess({ session: authority.session, account: authority.actor.accountId, tenant: input.organizationId, admin: true })}
			),
			bounds AS (
				SELECT timezone,
					(date_trunc('day', clock_timestamp() AT TIME ZONE timezone) AT TIME ZONE timezone) AS start_at,
					((date_trunc('day', clock_timestamp() AT TIME ZONE timezone) + interval '1 day') AT TIME ZONE timezone) AS end_at
				FROM allowed
			)
			SELECT EXISTS(SELECT FROM allowed) AS allowed, (SELECT timezone FROM allowed) AS timezone,
				COALESCE((SELECT json_agg(json_build_object('plant', plant_id, 'date', day, 'count', n) ORDER BY plant_id, day)
					FROM (
						SELECT a.plant_id, (e.occurred_at AT TIME ZONE b.timezone)::date AS day, count(*)::int AS n
						FROM bounds b
						JOIN affiliation a ON a.organization_id = ${input.organizationId}::uuid
							AND a.plant_id IS NOT NULL AND a.ended_at IS NULL AND a.share_activity
							AND NOT EXISTS (SELECT FROM lifecycle_witness w WHERE w.kind = 'plant' AND w.opaque_subject_id = a.plant_id
								AND w.state <> 'cancelled')
						JOIN audit_event e ON e.tenant_id = a.plant_id
							AND e.action IN (${sql.raw(actions)})
							AND e.occurred_at >= CASE WHEN ${input.period} = 'owed_catchup' THEN b.start_at - interval '7 days' ELSE b.start_at END
							AND e.occurred_at < b.end_at
						GROUP BY a.plant_id, day
					) counted), '[]'::json) AS lines`);
		const row = oversightRow.parse({ ...result.rows[0], lines: jsonValue(result.rows[0]?.lines) });
		if (!row.allowed || !row.timezone) deny("access_denied");
		const zone = timeZone.parse(row.timezone);
		const plants = [...new Set(row.lines.map((line) => line.plant))];
		return {
			timezone: zone,
			period: input.period,
			lines: row.lines.map((line) => ({ date: line.date, count: line.count })),
			plants,
		} satisfies z.output<typeof oversightDigestResult>;
	});
}

export async function readPlanterDigest(db: Database, authority: RequestActor, raw: unknown, now: () => Date) {
	return readReply(async () => {
		const input = parse(readPlanterDigestRequest, raw);
		const result = await db.execute(sql`SELECT p.timezone, p.digest_cadence AS church_cadence,
				COALESCE((SELECT enabled FROM notification_preference
					WHERE account_id = ${authority.actor.accountId}::uuid AND category = 'planter_digest' AND channel = 'in_app'), false) AS in_app,
				(SELECT cadence FROM notification_preference
					WHERE account_id = ${authority.actor.accountId}::uuid AND category = 'planter_digest' AND cadence IS NOT NULL
					LIMIT 1) AS cadence,
				COALESCE((SELECT hour FROM notification_preference
					WHERE account_id = ${authority.actor.accountId}::uuid AND category = 'planter_digest' AND hour IS NOT NULL
					LIMIT 1), p.digest_hour)::int AS hour,
				COALESCE((SELECT weekday FROM notification_preference
					WHERE account_id = ${authority.actor.accountId}::uuid AND category = 'planter_digest' AND weekday IS NOT NULL
					LIMIT 1), p.digest_weekday)::int AS weekday,
				${seatAccess({ session: authority.session, account: authority.actor.accountId, tenant: input.plantId, admin: true })} AS allowed
			FROM plant p WHERE p.id = ${input.plantId}::uuid`);
		const row = planterRow.parse(
			result.rows[0] ?? {
				timezone: null,
				church_cadence: null,
				in_app: null,
				cadence: null,
				weekday: null,
				hour: null,
				allowed: false,
			},
		);
		if (!row.allowed || !row.timezone || row.in_app === null || row.weekday === null || row.hour === null)
			deny("access_denied");
		const zone = input.zone ?? timeZone.parse(row.timezone);
		let sendAt: Instant;
		if (input.wall) {
			const resolved = resolveCalendar(input.wall, zone, "automatic");
			if (resolved.kind !== "resolved") deny("invalid_input");
			sendAt = resolved.occurrence.instant;
		} else
			sendAt = nextDigestInstant(zone, row.cadence ?? churchDigestCadence(row.church_cadence ?? "weekly"), now(), {
				weekday: row.weekday,
				hour: row.hour,
			});
		return { sendAt, inAppDigest: row.in_app } satisfies z.output<typeof planterDigestResult>;
	});
}

type Execute = { execute: Database["execute"] };
const DIGEST_LINES = 100;

const liveRecipient = (tenant: string, recipient: string) => seatAccess({ account: recipient, tenant, admin: true });

export async function digestRecipientLive(db: Execute, tenant: string, recipient: string) {
	const r = await db.execute(sql`SELECT ${liveRecipient(tenant, recipient)} AS ok`);
	return z.object({ ok: z.boolean() }).parse(r.rows[0]).ok;
}

const planterItem = z.object({ kind: z.enum(["task", "meeting"]), date: localDate, title: z.string().min(1) });
const oversightLine = z.object({ plant: z.string().min(1), date: localDate, count: z.number().int().positive() });
type PlanterDigestItem = z.infer<typeof planterItem>;
type OversightDigestLine = z.infer<typeof oversightLine>;
const compiled = <T extends z.ZodType>(line: T) =>
	z.object({ live: z.boolean(), total: z.number().int().nonnegative(), lines: z.array(line).max(DIGEST_LINES) });

const meetingTitleSql = sql`coalesce(nullif(btrim(m.title), ''),
	(${JSON.stringify(MEETING_TYPE_TITLE)}::jsonb ->> m.type) || coalesce(' #' || nullif(m.vision_number, 0), ''))`;

export async function compilePlanterDigest(
	db: Execute,
	input: {
		plant: string;
		recipient: string;
		asOf: string;
		through: string;
		released?: { after: string; through: string };
	},
) {
	const r = await db.execute(sql`WITH upcoming AS (
			SELECT m.id,m.local_date,m.starts_at,${meetingTitleSql} AS title,${meetingLocalTime} AS local_time
			FROM meeting m
			WHERE m.plant_id = ${input.plant}::uuid AND m.retired_at IS NULL AND m.status NOT IN ('cancelled','completed')
			AND m.starts_at > ${input.asOf}::timestamptz AND m.local_date <= ${input.through}::date
		), items AS (
			SELECT 'task' AS kind, coalesce(t.due_date, (t.due_at AT TIME ZONE p.timezone)::date) AS date, t.title, NULL::text AS local_time
			FROM task t JOIN plant p ON p.id = t.plant_id
			WHERE t.plant_id = ${input.plant}::uuid AND t.deleted_at IS NULL AND t.due_kind <> 'undated'
				AND t.status NOT IN ('complete','no_longer_needed')
				AND EXISTS (SELECT FROM task_assignee ta WHERE ta.task_id = t.id AND ta.account_id = ${input.recipient}::uuid)
				AND coalesce(t.due_date, (t.due_at AT TIME ZONE p.timezone)::date) <= ${input.through}::date
			UNION ALL
			SELECT 'meeting', local_date, title, local_time FROM upcoming
		), live AS (SELECT ${liveRecipient(input.plant, input.recipient)} AS ok)
		SELECT (SELECT ok FROM live) AS live,
			CASE WHEN (SELECT ok FROM live) THEN (SELECT count(*) FROM items) ELSE 0 END::int AS total,
			CASE WHEN (SELECT ok FROM live) THEN coalesce((SELECT json_agg(json_build_object('kind', kind, 'date', date, 'title', title, 'time', local_time))
				FROM (SELECT * FROM items ORDER BY date, kind DESC, title, local_time LIMIT ${DIGEST_LINES}) shown), '[]'::json) ELSE '[]'::json END AS lines,
			CASE WHEN (SELECT ok FROM live) AND ${input.released?.after ?? null}::timestamptz IS NOT NULL THEN (SELECT count(*)::int
				FROM up_next_step u JOIN plant p ON p.id = u.plant_id WHERE u.plant_id = ${input.plant}::uuid AND u.phase = p.phase
				AND u.released_at > ${input.released?.after ?? null}::timestamptz
				AND u.released_at <= ${input.released?.through ?? null}::timestamptz) END AS up_next,
			(SELECT phase FROM plant WHERE id = ${input.plant}::uuid AND (SELECT ok FROM live)) AS phase,
			CASE WHEN (SELECT ok FROM live) THEN (SELECT count(*)::int FROM person WHERE plant_id=${input.plant}::uuid
			AND state='live' AND stage=ANY(${committedStagesSql()})) END AS core,
			CASE WHEN (SELECT ok FROM live) THEN (SELECT ${confirmedCount} FROM upcoming m
			WHERE extract(dow FROM m.local_date)=0 ORDER BY m.starts_at,m.id LIMIT 1) END AS sunday,
			CASE WHEN (SELECT ok FROM live) THEN (SELECT count(*)::int FROM task t JOIN plant pl ON pl.id=t.plant_id
			WHERE t.plant_id=${input.plant}::uuid AND t.parent_id IS NULL AND t.deleted_at IS NULL
			AND t.category='follow_up' AND ${dueGroup(input.asOf)}='overdue') END AS overdue`);
	const row = compiled(planterItem.extend({ time: z.string().nullable() }))
		.extend({
			up_next: z.number().int().nullable(),
			phase: z.number().int().nullable(),
			core: z.number().nullable(),
			sunday: z.number().nullable(),
			overdue: z.number().nullable(),
		})
		.parse({ ...r.rows[0], lines: jsonValue(r.rows[0]?.lines) });
	const phaseName = row.up_next && row.phase !== null ? PHASE_NAME[row.phase] : undefined;
	return {
		live: row.live,
		total: row.total,
		lines: row.lines.map(({ kind, date, title }) => ({ kind, date, title })),
		email:
			row.phase === null
				? null
				: {
						phase: row.phase,
						core: row.core,
						sunday: row.sunday,
						overdue: row.overdue,
						items: row.lines.map(({ date, time }) => ({ date, time })),
					},
		upNext: row.up_next && phaseName ? { count: row.up_next, phaseName } : null,
	};
}

export async function compileOversightDigest(
	db: Execute,
	input: { organization: string; recipient: string; start: string; end: string } & (
		{ zone: TimeZone } | { notice: { id: string; logicalKey: string } }
	),
) {
	const stored =
		"notice" in input
			? sql`SELECT timezone, safe_body FROM notice WHERE id = ${input.notice.id}::uuid
				AND tenant_id = ${input.organization}::uuid AND logical_key = ${input.notice.logicalKey} AND cancelled_at IS NULL`
			: sql`SELECT ${input.zone}::text AS timezone, NULL::text AS safe_body`;
	const zone = sql`(SELECT timezone FROM stored)`;
	const r = await db.execute(sql`WITH stored AS (${stored}),
		live AS (SELECT ${liveRecipient(input.organization, input.recipient)} AS ok),
		links AS MATERIALIZED (
			SELECT a.plant_id FROM affiliation a
			WHERE a.organization_id = ${input.organization}::uuid AND a.plant_id IS NOT NULL AND a.ended_at IS NULL
				AND a.share_activity AND (SELECT ok FROM live)
				AND NOT EXISTS (SELECT FROM lifecycle_witness w WHERE w.kind = 'plant' AND w.opaque_subject_id = a.plant_id
					AND w.state <> 'cancelled')
			ORDER BY a.id FOR SHARE OF a
		), counted AS (
			SELECT p.name AS plant, p.id, (e.occurred_at AT TIME ZONE ${zone})::date AS date, count(*)::int AS count
			FROM links l JOIN plant p ON p.id = l.plant_id
			JOIN audit_event e ON e.tenant_id = l.plant_id AND e.action IN (${sql.raw(actions)})
				AND e.occurred_at >= (${input.start}::date::timestamp AT TIME ZONE ${zone})
				AND e.occurred_at < ((${input.end}::date + 1)::timestamp AT TIME ZONE ${zone})
			GROUP BY p.name, p.id, 3
		)
		SELECT (SELECT ok FROM live) AS live, coalesce((SELECT sum(count) FROM counted), 0)::int AS total,
			coalesce((SELECT json_agg(json_build_object('plant', plant, 'date', date, 'count', count))
				FROM (SELECT * FROM counted ORDER BY plant, id, date LIMIT ${DIGEST_LINES}) shown), '[]'::json) AS lines,
			(SELECT safe_body FROM stored) AS stored`);
	return compiled(oversightLine)
		.extend({ stored: z.string().nullable() })
		.parse({ ...r.rows[0], lines: jsonValue(r.rows[0]?.lines) });
}

export const digestRange = (start: string, end: string) =>
	start === end ? dayText(start) : `${dayText(start)} to ${dayText(end)}`;

export function renderPlanterDigest(input: {
	start: string;
	end: string;
	today: string;
	total: number;
	lines: readonly PlanterDigestItem[];
	upNext?: { count: number; phaseName: string } | null;
}) {
	const up = input.upNext;
	const heading = [
		...(input.total > 0 || !up ? [counted(input.total, "open item")] : []),
		...(up ? [counted(up.count, "new suggested step")] : []),
	].join(" and ");
	return {
		title: `Church digest: ${heading}, ${digestRange(input.start, input.end)}`,
		lines: [
			...(up ? [`Up next: ${counted(up.count, "new suggested step")} for ${up.phaseName}.`] : []),
			...input.lines.map((l) =>
				l.kind === "meeting"
					? `Meeting on ${dayText(l.date)}: ${l.title}.`
					: l.date < input.today
						? `Overdue task, due ${dayText(l.date)}: ${l.title}.`
						: `Task due ${dayText(l.date)}: ${l.title}.`,
			),
			...(input.total > input.lines.length ? [`${input.total - input.lines.length} more in Everyfield.`] : []),
		],
	};
}

export function renderOversightDigest(input: {
	start: string;
	end: string;
	total: number;
	lines: readonly OversightDigestLine[];
}) {
	const shown = input.lines.reduce((sum, l) => sum + l.count, 0);
	return {
		title: `Oversight digest: ${counted(input.total, "activity", "activities")}, ${digestRange(input.start, input.end)}`,
		lines: [
			...input.lines.map((l) => `${l.plant}: ${counted(l.count, "activity", "activities")} on ${dayText(l.date)}.`),
			...(input.total > shown
				? [`${counted(input.total - shown, "more activity", "more activities")} in Everyfield.`]
				: []),
		],
	};
}

const previewRequest = z.strictObject({ plantId: z.uuid() });
const previewRow = z.object({
	allowed: z.boolean(),
	timezone: z.string(),
	church_cadence: z.enum(["off", "daily", "weekly"]),
	weekday: z.number().int(),
	hour: z.number().int(),
	cadence: z.enum(["daily", "weekly"]).nullable(),
	covered_through: z.string().nullable(),
});

export async function previewPlanterDigest(db: Execute, authority: RequestActor, raw: unknown, now: () => Date) {
	return readReply(async () => {
		const input = parse(previewRequest, raw);
		const me = authority.actor.accountId;
		const r = await db.execute(sql`SELECT p.timezone, p.digest_cadence AS church_cadence,
				p.digest_weekday::int AS weekday, p.digest_hour::int AS hour,
				(SELECT cadence FROM notification_preference WHERE account_id = ${me}::uuid AND category = 'planter_digest'
					AND cadence IS NOT NULL LIMIT 1) AS cadence,
				(SELECT covered_through::text FROM digest_coverage WHERE tenant_id = p.id AND recipient_id = ${me}::uuid
					AND purpose = 'planter') AS covered_through,
				${seatAccess({ session: authority.session, account: me, tenant: input.plantId, admin: true })} AS allowed
			FROM plant p WHERE p.id = ${input.plantId}::uuid`);
		const row = r.rows[0] ? previewRow.parse(r.rows[0]) : null;
		if (!row?.allowed) deny("access_denied");
		const zone = timeZone.parse(row.timezone);
		const cadence = row.cadence ?? churchDigestCadence(row.church_cadence);
		if (row.church_cadence === "off") return { zone, cadence, next: null };
		const slot = { weekday: row.weekday, hour: row.hour };
		const sendAt = nextDigestInstant(zone, cadence, now(), slot);
		const period = owedPeriod({ zone, cadence, ...slot }, sendAt, row.covered_through);
		if (!period) return { zone, cadence, next: null };
		const digest = await compilePlanterDigest(db, {
			plant: input.plantId,
			recipient: me,
			asOf: sendAt,
			through: period.next,
			released: period.released,
		});
		if (!digest.live) deny("access_denied");
		const text = renderPlanterDigest({ ...period, ...digest });
		return {
			zone,
			cadence,
			next: { sendAt, start: period.start, end: period.end, total: digest.total, items: digest.lines, ...text },
		};
	});
}

const oversightPreviewRequest = z.strictObject({ organizationId: z.uuid() });
const oversightPreviewRow = z.object({
	allowed: z.boolean(),
	timezone: z.string(),
	cadence: z.enum(["daily", "weekly"]).nullable(),
	covered_through: z.string().nullable(),
});

export async function previewOversightDigest(db: Execute, authority: RequestActor, raw: unknown, now: () => Date) {
	return readReply(async () => {
		const input = parse(oversightPreviewRequest, raw);
		const me = authority.actor.accountId;
		const r = await db.execute(sql`SELECT o.timezone,
				(SELECT cadence FROM notification_preference WHERE account_id = ${me}::uuid AND category = 'oversight_digest'
					AND cadence IS NOT NULL LIMIT 1) AS cadence,
				(SELECT covered_through::text FROM digest_coverage WHERE tenant_id = o.id AND recipient_id = ${me}::uuid
					AND purpose = 'oversight') AS covered_through,
				${seatAccess({ session: authority.session, account: me, tenant: input.organizationId, admin: true })} AS allowed
			FROM organization o WHERE o.id = ${input.organizationId}::uuid`);
		const row = r.rows[0] ? oversightPreviewRow.parse(r.rows[0]) : null;
		if (!row?.allowed) deny("access_denied");
		const zone = timeZone.parse(row.timezone);
		const cadence = row.cadence ?? defaultDigestCadence.oversight_digest;
		const sendAt = nextDigestInstant(zone, cadence, now(), OVERSIGHT_SLOT);
		const period = owedPeriod(
			{ zone, cadence, ...OVERSIGHT_SLOT, completedDaysOnly: true },
			sendAt,
			row.covered_through,
		);
		if (!period) return { zone, cadence, next: null };
		const digest = await compileOversightDigest(db, {
			organization: input.organizationId,
			recipient: me,
			start: period.start,
			end: period.end,
			zone,
		});
		if (!digest.live) deny("access_denied");
		const text = renderOversightDigest({ ...period, ...digest });
		return {
			zone,
			cadence,
			next: { sendAt, start: period.start, end: period.end, total: digest.total, items: digest.lines, ...text },
		};
	});
}
