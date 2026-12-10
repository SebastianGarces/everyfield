import {
	MEETING_TYPE_TITLE,
	churchClock,
	churchTime,
	dateText,
	meetingPlaceText,
	meetingTitle,
	type ZoneLabel,
} from "@everyfield/contracts/common";
import type { MeetingRead } from "./meeting-read.ts";

export const ATTENDEE_CAP = 150;
export type AgendaKind = "vision" | "board";
export const AGENDA_TEMPLATE: Record<AgendaKind, string> = {
	vision: "vision-meeting-agenda",
	board: "board-meeting-agenda",
};
export const SIGN_IN_TEMPLATE = "guest-sign-in-sheet";
const PRINTED_ZONE: ZoneLabel = "specific";

export type AgendaMeeting = {
	title: string;
	kind: string;
	date: string;
	time: string;
	when: string;
	number: string | null;
	place: string | null;
	sections: { title: string; minutes: number; start: string }[];
	totalMinutes: number;
	attendees: { name: string; role: string | null }[];
	hiddenAttendees: number;
};

export function agendaKindOf(m: Pick<MeetingRead, "type" | "leadership">): AgendaKind | null {
	if (m.type === "vision_meeting") return "vision";
	if (m.type === "team_meeting" && m.leadership) return "board";
	return null;
}

export function meetingKindsFor(templateId: string): AgendaKind[] {
	if (templateId === SIGN_IN_TEMPLATE) return ["vision", "board"];
	return (Object.entries(AGENDA_TEMPLATE) as [AgendaKind, string][]).flatMap(([kind, id]) =>
		id === templateId ? [kind] : [],
	);
}

export function meetingWhen(m: Pick<MeetingRead, "startsAt" | "zone">, thisYear: number): string {
	return churchTime(m.startsAt, m.zone, thisYear, PRINTED_ZONE);
}

export function agendaMeetingOf(m: MeetingRead, thisYear: number): AgendaMeeting {
	const startsAt = Date.parse(m.startsAt);
	const clockAfter = (minutes: number) => churchClock(new Date(startsAt + minutes * 60_000), m.zone, PRINTED_ZONE);
	let totalMinutes = 0;
	const sections = m.agenda.map(({ title, minutes }) => {
		const start = clockAfter(totalMinutes);
		totalMinutes += minutes;
		return { title, minutes, start };
	});
	return {
		title: meetingTitle(m),
		kind: MEETING_TYPE_TITLE[m.type],
		date: dateText(m.localDate, thisYear),
		time: clockAfter(0),
		when: meetingWhen(m, thisYear),
		number: m.visionNumber === null ? null : String(m.visionNumber),
		place: m.venueName === null ? null : meetingPlaceText({ name: m.venueName, address: m.venueAddress ?? "" }),
		sections,
		totalMinutes,
		attendees: m.attendees,
		hiddenAttendees: m.attendeeTotal - m.attendees.length,
	};
}
