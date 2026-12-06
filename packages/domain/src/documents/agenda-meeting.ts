import {
	MEETING_TYPE_TITLE,
	dateText,
	localChurchClock,
	localChurchTime,
	meetingPlaceText,
	meetingTitle,
	sectionStarts,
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
export const PRINTED_ZONE: ZoneLabel = "specific";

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

export function printedDate(localDate: string, thisYear: number): string {
	return dateText(localDate, thisYear);
}

type MeetingWhen = Pick<MeetingRead, "localDate" | "localTime" | "zone">;

export function meetingWhen(m: MeetingWhen, thisYear: number): string {
	return localChurchTime(m.localDate, m.localTime, m.zone, thisYear, PRINTED_ZONE);
}

export function agendaMeetingOf(m: MeetingRead, thisYear: number): AgendaMeeting {
	const clock = (localTime: string) => localChurchClock(m.localDate, localTime, m.zone, PRINTED_ZONE);
	const starts = sectionStarts(m.localTime, m.agenda);
	const startOf = (i: number) => {
		const start = starts[i];
		if (start === undefined) throw new Error("an agenda section has no start time");
		return start;
	};
	return {
		title: meetingTitle(m),
		kind: MEETING_TYPE_TITLE[m.type],
		date: printedDate(m.localDate, thisYear),
		time: clock(m.localTime),
		when: meetingWhen(m, thisYear),
		number: m.visionNumber === null ? null : String(m.visionNumber),
		place: m.venueName === null ? null : meetingPlaceText({ name: m.venueName, address: m.venueAddress ?? "" }),
		sections: m.agenda.map((s, i) => ({ title: s.title, minutes: s.minutes, start: clock(startOf(i)) })),
		totalMinutes: m.agenda.reduce((n, s) => n + s.minutes, 0),
		attendees: m.attendees,
		hiddenAttendees: m.attendeeTotal - m.attendees.length,
	};
}
