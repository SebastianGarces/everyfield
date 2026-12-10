import { addDays, churchDay, churchMinute, weekdayOf, zoneAbbr } from "@everyfield/contracts/common";
import { SCHEDULE_WINDOW_MS } from "@everyfield/contracts/communication";
import { instantOfInput } from "../../components/time.ts";

export const windowBounds = (now: number, zone: string) => ({
	min: churchMinute(now, zone),
	max: churchMinute(now + SCHEDULE_WINDOW_MS, zone),
});

export const insideWindow = (at: Date, now = Date.now()) =>
	!Number.isNaN(at.getTime()) && at.getTime() >= now - 60_000 && at.getTime() <= now + SCHEDULE_WINDOW_MS;

export function presets(now: number, zone: string): { label: string; at: Date }[] {
	const today = churchDay(new Date(now), zone);
	const at = (day: string, time: string) => instantOfInput(`${day}T${time}`, zone) ?? new Date(Number.NaN);
	const toSunday = (7 - weekdayOf(today)) % 7 || 7;
	const abbr = zoneAbbr(zone, new Date(now));
	return [
		{ label: `Tomorrow, 9:00 AM ${abbr}`, at: at(addDays(today, 1), "09:00") },
		{ label: `Sunday, 8:00 AM ${abbr}`, at: at(addDays(today, toSunday), "08:00") },
	];
}
