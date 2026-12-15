import type { rsvpTokenView } from "@everyfield/contracts/meetings";
import type { z } from "zod";

type Meeting = Extract<z.infer<typeof rsvpTokenView>, { meeting: unknown }>["meeting"];
const utc = (date: Date) =>
	date
		.toISOString()
		.replace(/[-:]/g, "")
		.replace(/\.\d+Z$/, "Z");
const escapeText = (value: string) => value.replace(/[\\;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");

function foldCalendarLine(line: string) {
	const encoder = new TextEncoder();
	let bytes = 0,
		result = "";
	for (const character of line) {
		const size = encoder.encode(character).length;
		if (bytes + size > 75) {
			result += "\r\n ";
			bytes = 1;
		}
		bytes += size;
		result += character;
	}
	return result;
}

export function meetingCalendar({
	displayTitle,
	startsAt,
	minutes,
	venue,
}: Pick<Meeting, "displayTitle" | "startsAt" | "minutes" | "venue">) {
	const start = new Date(startsAt);
	const location = [venue?.name, venue?.address].filter(Boolean).join(", ");
	return [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Everyfield//Meetings//EN",
		"BEGIN:VEVENT",
		"UID:" + crypto.randomUUID(),
		"DTSTAMP:" + utc(new Date()),
		"DTSTART:" + utc(start),
		...(minutes > 0 ? ["DTEND:" + utc(new Date(start.getTime() + minutes * 60000))] : []),
		"SUMMARY:" + escapeText(displayTitle),
		...(location ? ["LOCATION:" + escapeText(location)] : []),
		"END:VEVENT",
		"END:VCALENDAR",
		"",
	]
		.map(foldCalendarLine)
		.join("\r\n");
}
