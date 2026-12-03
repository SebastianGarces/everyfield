import { addMinutes, dateText } from "./meeting-text.ts";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const zoneName = (zone: string, at: Date, style: "shortGeneric" | "short") =>
	new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: style })
		.formatToParts(at)
		.find((p) => p.type === "timeZoneName")?.value ?? "";

export function zoneAbbr(zone: string, at: Date | string): string {
	const when = new Date(at);
	const generic = zoneName(zone, when, "shortGeneric");
	if (generic && !generic.includes(" ") && !generic.startsWith("GMT")) return generic;
	const short = zoneName(zone, when, "short");
	return short === "GMT+0" ? "GMT" : short || zone;
}

function civil(at: Date, zone: string) {
	const p = Object.fromEntries(
		new Intl.DateTimeFormat("en-US", {
			timeZone: zone,
			calendar: "iso8601",
			numberingSystem: "latn",
			year: "numeric",
			month: "numeric",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
			hourCycle: "h23",
		})
			.formatToParts(at)
			.map((x) => [x.type, x.value]),
	);
	const y = Number(p.year),
		m = Number(p.month),
		d = Number(p.day);
	return { y, m, d, h: Number(p.hour), min: Number(p.minute), weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

const clock = (h: number, min: number) =>
	`${h % 12 === 0 ? 12 : h % 12}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;

const localClock = (localTime: string) => {
	const [h, min] = localTime.split(":").map(Number) as [number, number];
	return clock(h, min);
};

export function churchDay(at: Date | string, zone: string): string {
	const { y, m, d } = civil(new Date(at), zone);
	return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function churchDate(at: Date | string, zone: string, thisYear?: number): string {
	const { y, m, d, weekday } = civil(new Date(at), zone);
	return `${DAYS[weekday]} ${MONTHS[m - 1]} ${d}${thisYear !== undefined && y !== thisYear ? `, ${y}` : ""}`;
}

export function churchClock(at: Date | string, zone: string): string {
	const when = new Date(at);
	const { h, min } = civil(when, zone);
	return `${clock(h, min)} ${zoneAbbr(zone, when)}`;
}

export function churchTime(at: Date | string, zone: string, thisYear?: number): string {
	return `${churchDate(at, zone, thisYear)} · ${churchClock(at, zone)}`;
}

export function localChurchTime(localDate: string, localTime: string, zone: string, thisYear?: number): string {
	return `${dateText(localDate, thisYear)} · ${localClock(localTime)} ${zoneAbbr(zone, `${localDate}T${localTime}:00Z`)}`;
}

type MeetingWhen = { startsAt: string; localDate: string; localTime: string; zone: string; minutes: number };

export function meetingWhenText(m: MeetingWhen): string {
	const end = m.minutes > 0 ? ` to ${localClock(addMinutes(m.localTime, m.minutes))}` : "";
	return `${dateText(m.localDate)} · ${localClock(m.localTime)}${end} ${zoneAbbr(m.zone, m.startsAt)}`;
}
