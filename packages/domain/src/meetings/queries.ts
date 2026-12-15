import { guestHistoryColumns, guestHistory } from "./page.ts";
import { type Clock, MEETING_TYPE_TITLE } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/meetings";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, liveRows, type RequestActor } from "../access/session.ts";
import { deny, one, parse, read, type Reader } from "./core.ts";
import { attendanceColumns, attendanceValue } from "./analytics.ts";
import { card, guest, guestColumns, guestRow } from "./guests.ts";
import { kitColumns, kitItem, kitRow } from "./meetings.ts";
import { personAliasPhoto } from "../people/photos.ts";
import { currentPersonJoin } from "../people/lineage.ts";
import {
	agendaOf,
	detail,
	displayTitle,
	heldMeeting,
	meetingColumns,
	meetingRow,
	plantMeeting,
	summary,
} from "./rows.ts";

const current = (plantId: string, meetingId: string) =>
	sql`${plantMeeting(plantId, meetingId)} AND m.retired_at IS NULL`;
const guests = (where: SQL) =>
	sql`(SELECT coalesce(json_agg(x ORDER BY x.person_name, x.id), '[]') FROM (SELECT ${guestColumns}
		WHERE g.meeting_id = m.id AND g.removed_at IS NULL AND ${where}) x)`;

const guestPhotos = sql`(SELECT coalesce(json_agg(json_build_object('personId', x.person_id, 'photo', x.photo)
		ORDER BY x.person_id), '[]') FROM (SELECT p.id AS person_id, ${personAliasPhoto} AS photo
		FROM participation g JOIN person p ON p.id = g.person_id WHERE g.meeting_id = m.id AND g.removed_at IS NULL) x
	WHERE x.photo IS NOT NULL)`;

const emailOpens = sql`(SELECT coalesce(json_agg(json_build_object(
		'personId', o.person_id, 'openedAt', to_char(o.opened_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
	) ORDER BY o.person_id), '[]') FROM (
		SELECT p.id AS person_id, min(ml.opened_at) AS opened_at
		FROM communication cm
		JOIN mail ml ON ml.tenant_id = cm.plant_id AND ml.communication_id = cm.id
		${currentPersonJoin(sql`ml.recipient_person_id`, sql`ml.tenant_id`)}
		WHERE cm.plant_id = m.plant_id AND cm.meeting_id = m.id
			AND ml.opened_at IS NOT NULL
		GROUP BY p.id
	) o)`;

const reminderRow = meetingRow
	.pick({ id: true, type: true, title: true, vision_number: true, local_date: true })
	.extend({ pending: z.int().positive() });

export async function readVisionReminders(db: Reader, authority: RequestActor, clock?: Clock) {
	return read(authority, async (v) => {
		const now = clock ? sql`${clock.now()}::timestamptz` : sql`statement_timestamp()`;
		const rows = await liveRows(
			db,
			liveRead({ ...v.access, role: "owner" }),
			sql`SELECT m.id, m.type, m.title, m.vision_number, m.local_date::text AS local_date, count(*)::int AS pending
				FROM meeting m JOIN participation g ON g.meeting_id = m.id AND g.plant_id = m.plant_id
				WHERE m.plant_id = ${v.plantId}::uuid AND m.type = 'vision_meeting' AND m.retired_at IS NULL
					AND m.status IN ('planning', 'ready') AND m.starts_at > ${now}
					AND ((m.local_date - 1 + m.local_time) AT TIME ZONE m.timezone) <= ${now}
					AND g.removed_at IS NULL AND coalesce(g.rsvp, 'pending') = 'pending'
				GROUP BY m.id ORDER BY m.starts_at, m.id`,
		);
		if (!rows) deny("unavailable");
		return reminderRow
			.array()
			.parse(rows)
			.map((m) => ({ id: m.id, title: displayTitle(m), date: m.local_date, pending: m.pending }));
	});
}

async function list(db: Reader, authority: RequestActor, raw: unknown, clamp: boolean) {
	return read(authority, async (v) => {
		const i = parse(c.listMeetingsRequest, raw);
		const types = [...new Set(i.types)],
			statuses = [...new Set(i.statuses)];
		const search = i.search ? "%" + i.search.replace(/[\\%_]/g, (ch) => "\\" + ch) + "%" : null;
		const title = sql`coalesce(nullif(btrim(m.title), ''), (${JSON.stringify(MEETING_TYPE_TITLE)}::jsonb ->> m.type)
				|| coalesce(' #' || nullif(m.vision_number, 0), ''))`;
		const unchecked = sql`EXISTS (SELECT FROM meeting_kit_item k WHERE k.meeting_id = m.id AND NOT k.checked)`;
		const order = i.window === "upcoming" ? sql`f.starts_at ASC, f.id ASC` : sql`f.starts_at DESC, f.id DESC`;
		const { row } = await one(
			db,
			v,
			sql`WITH f AS (SELECT m.id, m.starts_at FROM meeting m WHERE m.plant_id = ${v.plantId}::uuid AND m.retired_at IS NULL
					AND (${i.teamId ?? null}::uuid IS NULL OR m.team_id = ${i.teamId ?? null}::uuid)
					AND (${search}::text IS NULL OR ${title} ILIKE ${search})
					AND (cardinality(${sql.param(types)}::text[]) = 0 OR m.type = ANY(${sql.param(types)}::text[]))
					AND (cardinality(${sql.param(statuses)}::text[]) = 0 OR m.status = ANY(${sql.param(statuses)}::text[]))
					AND (NOT ${i.heldOnly}::boolean OR ${heldMeeting()})
					AND CASE ${i.window} WHEN 'upcoming' THEN m.starts_at >= clock_timestamp() WHEN 'past' THEN m.starts_at < clock_timestamp() ELSE true END
					AND CASE ${i.preparation} WHEN 'complete' THEN m.kit_version IS NOT NULL AND NOT ${unchecked}
						WHEN 'incomplete' THEN m.type = 'vision_meeting' AND (m.kit_version IS NULL OR ${unchecked}) ELSE true END),
				page AS (SELECT f.id, row_number() OVER (ORDER BY ${order}) AS n FROM f ORDER BY ${order}
					LIMIT ${i.limit} OFFSET ${clamp ? sql`least(${i.page - 1}::int, greatest(0, ((SELECT count(*) FROM f)-1)/${i.limit}::int))*${i.limit}::int` : sql`${(i.page - 1) * i.limit}`})
				SELECT (SELECT count(*) FROM f)::int AS total,
					(SELECT coalesce(json_agg(x ORDER BY x.n), '[]') FROM (SELECT ${meetingColumns}, page.n FROM page
						JOIN meeting m ON m.id = page.id) x) AS items`,
		);
		const page = z.object({ total: z.number().int(), items: z.array(meetingRow) }).parse(row);
		return {
			items: page.items.map(summary),
			page: clamp ? Math.min(i.page, Math.max(1, Math.ceil(page.total / i.limit))) : i.page,
			total: page.total,
			next: i.page * i.limit < page.total ? i.page + 1 : null,
		} satisfies z.output<typeof c.meetingPage>;
	});
}
export const listMeetingPage = (db: Reader, authority: RequestActor, raw: unknown) => list(db, authority, raw, true);
export const meetingsReader = {
	list: (db: Reader, authority: RequestActor, raw: unknown) => list(db, authority, raw, false),
	async get(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT ${meetingColumns} FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			return c.meetingResult.parse(
				row ? { status: "available", meeting: detail(meetingRow.parse(row)) } : { status: "unavailable" },
			);
		});
	},
	async hasHistory(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.hasHistoryRequest, raw);
			const types = [...new Set(i.types)];
			const { row } = await one(
				db,
				v,
				sql`SELECT EXISTS (SELECT FROM meeting m WHERE m.plant_id = ${v.plantId}::uuid AND m.retired_at IS NULL
					AND (cardinality(${sql.param(types)}::text[]) = 0 OR m.type = ANY(${sql.param(types)}::text[]))) AS found`,
			);
			return { hasHistory: z.boolean().parse(row?.found), types } satisfies z.output<typeof c.historyResult>;
		});
	},
	async readAgenda(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT ${meetingColumns} FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			return agendaOf(meetingRow.parse(row));
		});
	},
	async listKit(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT m.kit_version, (SELECT coalesce(json_agg(row_to_json(k) ORDER BY k.position), '[]') FROM (${kitColumns}
					WHERE k.meeting_id = m.id) k) AS items FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			const f = z.object({ kit_version: z.number().int().nullable(), items: z.array(kitRow) }).parse(row);
			const items = f.items.map(kitItem);
			return c.kitResult.parse({
				meetingId: i.meetingId,
				version: f.kit_version,
				items,
				checked: items.filter((k) => k.checked).length,
				total: items.length,
			});
		});
	},
	async listGuests(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row, admin } = await one(
				db,
				v,
				sql`SELECT ${guests(sql`true`)} AS guests, ${emailOpens} AS email_opens, ${guestPhotos} AS photos
					FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			return c.guestList.parse({
				meetingId: i.meetingId,
				guests: z.array(guestRow).parse(row.guests).map(guest),
				emailOpens: admin ? row.email_opens : [],
				photos: row.photos,
			});
		});
	},
	async meetingHistory(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT ${guestHistoryColumns} FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			return guestHistory(row);
		});
	},
	async pageGuests(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const list = parse(c.attendanceListRequest, { meetingId: i.meetingId, limit: 500 });
			const { row, admin } = await one(
				db,
				v,
				sql`SELECT ${guests(sql`true`)} AS guests, ${emailOpens} AS email_opens, ${guestPhotos} AS photos,
					${guestHistoryColumns}, ${attendanceColumns(list, v.accountId)} FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			const rows = z.array(guestRow).parse(row.guests);
			return {
				guests: c.guestList.parse({
					meetingId: i.meetingId,
					guests: rows.map(guest),
					emailOpens: admin ? row.email_opens : [],
					photos: row.photos,
				}),
				cards: c.cardList.parse({
					meetingId: i.meetingId,
					cards: rows.filter((g) => g.card_response !== null).map((g) => card(g, admin)),
				}),
				attendance: attendanceValue(row, list, { admin }),
				...guestHistory(row),
			};
		});
	},
	async listCards(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row, admin } = await one(
				db,
				v,
				sql`SELECT ${guests(sql`g.card_response IS NOT NULL`)} AS guests FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			return c.cardList.parse({
				meetingId: i.meetingId,
				cards: z
					.array(guestRow)
					.parse(row.guests)
					.map((g) => card(g, admin)),
			});
		});
	},
	async cardBreakdown(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT coalesce(json_agg(json_build_object('attended', g.presence = 'attended', 'response', g.card_response)), '[]') AS rows
					FROM meeting m LEFT JOIN participation g ON g.meeting_id = m.id AND g.removed_at IS NULL
					WHERE ${current(v.plantId, i.meetingId)} GROUP BY m.id`,
			);
			if (!row) deny("unavailable");
			const rows = z
				.array(z.object({ attended: z.boolean().nullable(), response: c.cardResponse.nullable() }))
				.parse(row.rows)
				.filter((r) => r.attended !== null);
			const tally = (list: typeof rows) =>
				Object.fromEntries(c.cardResponse.options.map((o) => [o, list.filter((r) => r.response === o).length]));
			const attended = rows.filter((r) => r.attended),
				absent = rows.filter((r) => !r.attended && r.response);
			return c.cardBreakdown.parse({
				meetingId: i.meetingId,
				attended: {
					total: attended.length,
					withCard: attended.filter((r) => r.response).length,
					unknown: attended.filter((r) => !r.response).length,
					responses: tally(attended),
				},
				absentWithCard: { total: absent.length, responses: tally(absent) },
			});
		});
	},
	async invitationAttribution(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT ${guests(sql`true`)} AS guests FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			return c.attribution.parse({
				meetingId: i.meetingId,
				guests: z
					.array(guestRow)
					.parse(row.guests)
					.map((g) => {
						const x = guest(g);
						return { guestId: x.id, person: x.person, inviter: x.inviter, rsvp: x.rsvp, rsvpSource: x.rsvpSource };
					}),
			});
		});
	},
	async communicationContext(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT ${meetingColumns}, (SELECT coalesce(json_agg(json_build_object('guestId', g.id, 'personId', p.id,
						'displayName', p.display_name, 'hasEmail', p.email IS NOT NULL, 'rsvp', coalesce(g.rsvp, 'pending'))
						ORDER BY p.display_name, g.id), '[]') FROM participation g JOIN person p ON p.id = g.person_id
						WHERE g.meeting_id = m.id AND g.removed_at IS NULL AND p.state = 'live') AS recipients
					FROM meeting m WHERE ${current(v.plantId, i.meetingId)}`,
				true,
			);
			if (!row) deny("unavailable");
			const m = meetingRow.parse(row);
			return c.communicationContext.parse({ meeting: summary(m), agenda: m.agenda, guests: row.recipients });
		});
	},
	async listCompletedPreLaunchPractices(db: Reader, authority: RequestActor) {
		return read(authority, async (v) => {
			const { row } = await one(
				db,
				v,
				sql`SELECT coalesce(array_agg(m.id ORDER BY m.actual_occurrence_at, m.id), '{}') AS ids FROM meeting m
					WHERE m.plant_id = ${v.plantId}::uuid AND m.type = 'prelaunch_practice' AND m.status = 'completed'
					AND m.actual_occurrence_at <= clock_timestamp() AND m.occurrence_voided_at IS NULL`,
			);
			const ids = z.array(z.uuid()).parse(row?.ids);
			return c.completedPractices.parse({
				meetingIds: ids,
				count: ids.length,
				criterion: ids.length >= 3 ? "met" : "not_met",
			});
		});
	},
	async getOwnRsvp(db: Reader, authority: RequestActor, raw: unknown) {
		return read(authority, async (v) => {
			const i = parse(c.meetingRequest, raw);
			const { row } = await one(
				db,
				v,
				sql`SELECT g.id, g.revision::text AS revision, coalesce(g.rsvp, 'pending') AS rsvp, m.status
					FROM meeting m JOIN participation g ON g.meeting_id = m.id AND g.removed_at IS NULL
					JOIN person p ON p.id = g.person_id AND p.linked_account_id = ${v.accountId}::uuid AND p.state = 'live'
					WHERE ${current(v.plantId, i.meetingId)}`,
			);
			if (!row) deny("unavailable");
			const g = z.object({ id: z.uuid(), revision: z.string(), rsvp: c.rsvp, status: c.meetingStatus }).parse(row);
			return c.ownRsvp.parse({
				meetingId: i.meetingId,
				guestId: g.id,
				rsvp: g.rsvp,
				responseAllowed: c.answeringStatuses.includes(g.status),
				revision: g.revision,
			});
		});
	},
};
