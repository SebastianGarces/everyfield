import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead } from "../access/session.ts";
import { ATTENDEE_CAP, agendaKindOf, type AgendaKind } from "./agenda-meeting.ts";
import type { PlantViewer, Reader } from "./access.ts";

const meetingRead = z.object({
	type: z.enum(["vision_meeting", "orientation", "team_meeting", "prelaunch_practice"]),
	title: z.string().nullable(),
	visionNumber: z.number().int().nullable(),
	localDate: z.string(),
	localTime: z.string(),
	zone: z.string(),
	venueName: z.string().nullable(),
	venueAddress: z.string().nullable(),
	agenda: z.array(z.object({ title: z.string(), minutes: z.number().int() })),
	leadership: z.boolean(),
	attendees: z.array(z.object({ name: z.string(), role: z.string().nullable() })),
	attendeeTotal: z.number().int(),
});
export type MeetingRead = z.infer<typeof meetingRead>;

const liveMeeting = (plantId: string, meetingId: string) =>
	sql`FROM meeting m LEFT JOIN team t ON t.id=m.team_id AND t.plant_id=m.plant_id AND t.archived_at IS NULL
		WHERE m.id=${meetingId}::uuid AND m.plant_id=${plantId}::uuid AND m.retired_at IS NULL`;

const listed = (plantId: string) =>
	sql`FROM participation g JOIN person pe ON pe.id=g.person_id AND pe.tenant_id=${plantId}::uuid AND pe.state='live'
		WHERE g.meeting_id=m.id AND g.plant_id=${plantId}::uuid AND g.removed_at IS NULL AND coalesce(g.rsvp,'pending')<>'declined'`;

export function meetingFactsSql(plantId: string, meetingId: string): SQL {
	return sql`SELECT jsonb_build_object(
		'type', m.type, 'title', m.title, 'visionNumber', m.vision_number,
		'localDate', m.local_date::text, 'localTime', to_char(m.local_time, 'HH24:MI'), 'zone', m.timezone,
		'venueName', m.venue_name, 'venueAddress', m.venue_address, 'agenda', m.agenda,
		'leadership', coalesce(t.template_key='leadership', false),
		'attendeeTotal', (SELECT count(*) ${listed(plantId)}),
		'attendees', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', x.name, 'role', x.role) ORDER BY x.name, x.id), '[]'::jsonb)
			FROM (SELECT pe.display_name AS name, pe.id,
				CASE WHEN t.template_key='leadership' THEN (SELECT string_agg(tr.name, ', ' ORDER BY tr.sort_order, tr.name)
					FROM team_tenure tt JOIN team_role tr ON tr.id=tt.role_id AND tr.plant_id=${plantId}::uuid
						AND tr.team_id=m.team_id AND tr.retired_at IS NULL
					WHERE tt.person_id=pe.id AND tt.plant_id=${plantId}::uuid AND tt.ended_on IS NULL) END AS role
				${listed(plantId)} ORDER BY pe.display_name, pe.id LIMIT ${ATTENDEE_CAP}::int) x)
	) AS facts ${liveMeeting(plantId, meetingId)}`;
}

export const MEETING_CHOICES_MAX = 60;
const meetingChoice = meetingRead
	.pick({ type: true, title: true, visionNumber: true, localDate: true, localTime: true, zone: true, leadership: true })
	.extend({ id: z.string(), upcoming: z.boolean() });
export type MeetingChoice = z.infer<typeof meetingChoice>;

export async function readMeetingChoices(db: Reader, viewer: PlantViewer): Promise<MeetingChoice[] | null> {
	const found = await db.execute(sql`SELECT a.access_live, k.choices
		FROM (SELECT ${liveRead(viewer.access, false)} AND EXISTS(SELECT FROM live_session(${viewer.access.session}::uuid) s
			WHERE s.registration_state='active' AND s.account_id=${viewer.accountId}::uuid) AS access_live) a
		LEFT JOIN LATERAL (SELECT coalesce(jsonb_agg(jsonb_build_object(
				'id', x.id, 'type', x.type, 'title', x.title, 'visionNumber', x.vision_number,
				'localDate', x.local_date::text, 'localTime', to_char(x.local_time, 'HH24:MI'), 'zone', x.timezone,
				'leadership', x.leadership, 'upcoming', x.upcoming)
				ORDER BY x.upcoming DESC, CASE WHEN x.upcoming THEN x.starts_at END, x.starts_at DESC, x.id), '[]'::jsonb) AS choices
			FROM (SELECT m.id, m.type, m.title, m.vision_number, m.local_date, m.local_time, m.timezone, m.starts_at,
					coalesce(t.template_key='leadership', false) AS leadership, m.starts_at >= now() AS upcoming
				FROM meeting m LEFT JOIN team t ON t.id=m.team_id AND t.plant_id=m.plant_id AND t.archived_at IS NULL
				WHERE m.plant_id=${viewer.plantId}::uuid AND m.retired_at IS NULL AND m.status<>'cancelled'
					AND (m.type='vision_meeting' OR (m.type='team_meeting' AND t.template_key='leadership'))
				ORDER BY m.starts_at >= now() DESC, CASE WHEN m.starts_at >= now() THEN m.starts_at END, m.starts_at DESC, m.id
				LIMIT ${MEETING_CHOICES_MAX}::int) x) k ON a.access_live`);
	const row = found.rows[0] as { access_live?: unknown; choices?: unknown } | undefined;
	if (!row || row.access_live !== true) return null;
	return z.array(meetingChoice).parse(row.choices);
}

export function parseMeeting(value: unknown): MeetingRead | null {
	if (value === null || value === undefined) return null;
	return meetingRead.parse(value);
}

export async function readAgendaKind(
	db: Reader,
	viewer: PlantViewer,
	meetingId: string,
): Promise<{ open: false } | { open: true; kind: AgendaKind | null }> {
	const found = await db.execute(sql`SELECT a.access_live, k.type, k.leadership
		FROM (SELECT ${liveRead(viewer.access, false)} AND EXISTS(SELECT FROM live_session(${viewer.access.session}::uuid) s
			WHERE s.registration_state='active' AND s.account_id=${viewer.accountId}::uuid) AS access_live) a
		LEFT JOIN LATERAL (SELECT m.type, coalesce(t.template_key='leadership', false) AS leadership
			${liveMeeting(viewer.plantId, meetingId)}) k ON a.access_live`);
	const row = found.rows[0] as { access_live?: unknown; type?: unknown; leadership?: unknown } | undefined;
	if (!row || row.access_live !== true) return { open: false };
	const parsed = meetingRead.pick({ type: true, leadership: true }).safeParse(row);
	return { open: true, kind: parsed.success ? agendaKindOf(parsed.data) : null };
}
