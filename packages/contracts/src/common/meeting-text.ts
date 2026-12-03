const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MEETING_TYPE_TITLE = {
	vision_meeting: "Vision Meeting",
	orientation: "Orientation",
	team_meeting: "Team Meeting",
	prelaunch_practice: "Pre-launch Practice",
} as const;

export const defaultTitle = (m: { type: keyof typeof MEETING_TYPE_TITLE; visionNumber: number | null }) =>
	MEETING_TYPE_TITLE[m.type] + (m.visionNumber ? ` #${m.visionNumber}` : "");
export const meetingTitle = (m: Parameters<typeof defaultTitle>[0] & { title: string | null }) =>
	m.title?.trim() || defaultTitle(m);

export function timeText(localTime: string): string {
	const [h, min] = localTime.split(":").map(Number) as [number, number];
	const suffix = h < 12 ? "am" : "pm";
	const hour = h % 12 === 0 ? 12 : h % 12;
	return `${hour}:${String(min).padStart(2, "0")} ${suffix}`;
}

export function dateText(localDate: string, thisYear?: number): string {
	const [y, m, d] = localDate.split("-").map(Number) as [number, number, number];
	const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
	return `${DAYS[weekday]} ${MONTHS[m - 1]} ${d}${thisYear !== undefined && y !== thisYear ? `, ${y}` : ""}`;
}

export function addMinutes(localTime: string, minutes: number): string {
	const [h, m] = localTime.split(":").map(Number) as [number, number];
	const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
	return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function durationText(minutes: number): string {
	if (minutes < 60) return `${minutes} min`;
	const h = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function sectionStarts(localTime: string, sections: readonly { minutes: number }[]): string[] {
	let at = localTime;
	return sections.map((section) => {
		const start = at;
		at = addMinutes(at, section.minutes);
		return start;
	});
}

export function longDateText(localDate: string): string {
	const [y, m, d] = localDate.split("-").map(Number) as [number, number, number];
	const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
	return `${LONG_DAYS[weekday]}, ${MONTHS[m - 1]} ${d}`;
}

export function zoneText(startsAt: string, zone: string): string {
	const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" }).formatToParts(
		new Date(startsAt),
	);
	return parts.find((part) => part.type === "timeZoneName")?.value ?? zone;
}

export type MeetingWhen = { startsAt: string; localDate: string; localTime: string; zone: string; minutes: number };

export function meetingWhenText(m: MeetingWhen): string {
	const end = m.minutes > 0 ? ` to ${timeText(addMinutes(m.localTime, m.minutes))}` : "";
	return `${longDateText(m.localDate)}, ${timeText(m.localTime)}${end} ${zoneText(m.startsAt, m.zone)}`;
}

export function meetingPlaceText(venue: { name: string; address: string } | null): string | null {
	if (!venue) return null;
	const address = venue.address.trim();
	return address ? `${venue.name}, ${address}` : venue.name;
}
