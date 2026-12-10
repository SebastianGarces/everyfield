import {
	addDays,
	churchDay,
	localDateTime,
	resolveCalendar,
	timeZone,
	weekdayOf,
	zoneAbbr,
} from "@everyfield/contracts/common";

export const zonedFieldLabel = (label: string, zone: string, now: number | null) =>
	`${label} (${zoneAbbr(zone, new Date(now ?? 0))})`;

const zoneCache = new Map<string, string>();

export function zoneLabel(zone: string): string {
	const hit = zoneCache.get(zone);
	if (hit) return hit;
	const city = zone.slice(zone.lastIndexOf("/") + 1).replaceAll("_", " ");
	let generic = "";
	try {
		generic =
			new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longGeneric" })
				.formatToParts(new Date(Date.UTC(2026, 0, 15)))
				.find((p) => p.type === "timeZoneName")?.value ?? "";
	} catch {
		generic = "";
	}
	const label = generic && !generic.startsWith("GMT") && generic !== city ? `${city} · ${generic}` : city;
	zoneCache.set(zone, label);
	return label;
}

let zones: string[] | null = null;
export function allZones(): string[] {
	if (!zones) {
		const listed = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
		zones = ["UTC", ...listed.filter((z) => z !== "UTC")];
	}
	return zones;
}

export function formatInstant(instant: string, zone: string, withZone = false): string {
	return new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		weekday: "short",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		...(withZone ? { timeZoneName: "short" as const } : {}),
	}).format(new Date(instant));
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

export function formatMoment(instant: string, zone: string): string {
	const d = new Date(instant);
	const date = new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		month: "long",
		day: "numeric",
		year: "numeric",
	}).format(d);
	const time = new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).format(d);
	return `${date} at ${time}`;
}

export function formatLocalDate(date: string): string {
	const [y, m, d] = date.split("-").map(Number);
	if (y === undefined || m === undefined || d === undefined) throw new RangeError(`Not a local date: ${date}`);
	return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(
		new Date(Date.UTC(y, m - 1, d)),
	);
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export function hourLabel(hour: number): string {
	const h = hour % 12 === 0 ? 12 : hour % 12;
	return `${h}:00 ${hour < 12 ? "AM" : "PM"}`;
}

export function nextMonday(asOf: string, zone: string): string {
	const today = churchDay(asOf, zone);
	return addDays(today, (8 - weekdayOf(today)) % 7 || 7);
}

export function instantOfInput(value: string, zone: string): Date | null {
	const wall = localDateTime.safeParse(`${value}:00`);
	const church = timeZone.safeParse(zone);
	if (!wall.success || !church.success) return null;
	const resolved = resolveCalendar(wall.data, church.data, "automatic");
	return resolved.kind === "resolved" ? new Date(resolved.occurrence.instant) : null;
}
