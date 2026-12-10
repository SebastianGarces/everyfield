import { addMinutes, dateText } from "./meeting-text.ts";

const zoneName = (zone: string, at: Date, style: "shortGeneric" | "short") =>
	new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: style })
		.formatToParts(at)
		.find((p) => p.type === "timeZoneName")?.value ?? "";

export type ZoneLabel = "generic" | "specific";

export function zoneAbbr(zone: string, at: Date | string, label: ZoneLabel = "generic"): string {
	const when = new Date(at);
	const generic = label === "generic" ? zoneName(zone, when, "shortGeneric") : "";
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
	return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour), min: Number(p.minute) };
}

const clock = (h: number, min: number) =>
	`${h % 12 === 0 ? 12 : h % 12}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;

const localClock = (localTime: string) => {
	const [h, min] = localTime.split(":").map(Number) as [number, number];
	return clock(h, min);
};

const pad = (n: number) => String(n).padStart(2, "0");

export function churchDay(at: Date | string | number, zone: string): string {
	const { y, m, d } = civil(new Date(at), zone);
	return `${y}-${pad(m)}-${pad(d)}`;
}

export function churchMinute(at: Date | string | number, zone: string): string {
	const { y, m, d, h, min } = civil(new Date(at), zone);
	return `${y}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}`;
}

export function churchClock(at: Date | string, zone: string, label: ZoneLabel = "generic"): string {
	const when = new Date(at);
	const { h, min } = civil(when, zone);
	return `${clock(h, min)} ${zoneAbbr(zone, when, label)}`;
}

export function churchTime(at: Date | string, zone: string, thisYear?: number, label: ZoneLabel = "generic"): string {
	return `${dateText(churchDay(at, zone), thisYear)} · ${churchClock(at, zone, label)}`;
}

export function localChurchClock(localDate: string, localTime: string, zone: string): string {
	return `${localClock(localTime)} ${zoneAbbr(zone, `${localDate}T${localTime}:00Z`)}`;
}

export function localChurchTime(localDate: string, localTime: string, zone: string, thisYear?: number): string {
	return `${dateText(localDate, thisYear)} · ${localChurchClock(localDate, localTime, zone)}`;
}

export function formatStamp(instant: string, zone: string): string {
	return new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).format(new Date(instant));
}

type MeetingWhen = { startsAt: string; localDate: string; localTime: string; zone: string; minutes: number };

export function meetingWhenText(m: MeetingWhen): string {
	const end = m.minutes > 0 ? ` to ${localClock(addMinutes(m.localTime, m.minutes))}` : "";
	return `${dateText(m.localDate)} · ${localClock(m.localTime)}${end} ${zoneAbbr(m.zone, m.startsAt)}`;
}
