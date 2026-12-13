import type { Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { liveRead } from "@everyfield/domain/access";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import type { ReadAdapter, SourceResult } from "../../../catalog/types.ts";
import { calendarContext, resolveLocal } from "../../../calendar/resolve.ts";

const inPlant = (actor: EvryActor) => actor.owner.kind === "plant" && actor.role !== null;

async function churchZone(tx: Transaction, actor: EvryActor) {
	const r = await tx.execute(sql`SELECT pl.timezone FROM plant pl WHERE pl.id=${actor.owner.id}::uuid
		AND ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })}`);
	return z
		.string()
		.nullable()
		.parse(r.rows[0]?.timezone ?? null);
}
const answer = (operation: string, id: string, label: string, fields: SourceResult["rows"][number]["fields"]) =>
	({
		operation,
		status: "available",
		rows: [{ kind: "date", id, label, fields }],
		total: 1,
		page: 1,
		next: null,
		completeness: "complete",
		exclusions: [],
	}) satisfies SourceResult;
const unavailable = (operation: string): SourceResult => ({
	operation,
	status: "not_found",
	rows: [],
	total: 0,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: [],
});

export const getContext: ReadAdapter<Record<string, never>> = {
	operation: "calendar.getContext",
	description:
		"Today's date, weekday, local time and time zone in this church, to read words like today, Friday, next week or the 5th against.",
	input: z.strictObject({}),
	allowed: inPlant,
	async invoke(tx, actor, _input, _native, _loaded, _mail, now = new Date()) {
		const zone = await churchZone(tx, actor);
		if (!zone) return unavailable("calendar.getContext");
		const { time, ...today } = calendarContext(zone, now);
		return answer("calendar.getContext", today.today, "Today", actor.meetingPlanning ? { ...today, time } : today);
	},
};

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const offset = z
	.string()
	.regex(/^[+-]\d{2}:\d{2}$/)
	.optional();
const resolveInput = z.strictObject({ date, time, offset: offset.describe("Only the user's chosen offset") });
export const resolve: ReadAdapter<z.infer<typeof resolveInput>> = {
	operation: "calendar.resolve",
	description:
		"Check a church-local date and 24-hour time. For ambiguous ask which occurrence. For nonexistent offer before and after, the nearest real times.",
	general: {
		description:
			"Check one local date and time in this church's time zone before using it: exact (with its zone), ambiguous (the time happens twice that day as the clocks fall back: ask which one), nonexistent (the clocks skip it that day: ask for another time) or invalid_date.",
		input: z.strictObject({
			date: date.describe("The church's local date, like 2026-11-01"),
			time: time.describe("The church's local time on a 24-hour clock, like 01:30"),
			offset: offset.describe(
				"Only after the user chose one of the two times of an ambiguous answer: that option's offset",
			),
		}),
	},
	input: resolveInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const zone = await churchZone(tx, actor);
		if (!zone) return unavailable("calendar.resolve");
		const r = resolveLocal(zone, input.date, input.time, input.offset);
		const fields: Record<string, string | null> = {
			status: r.status,
			local: r.local,
			...(r.status !== "exact" && { zone: r.zone }),
		};
		if (r.status === "exact") Object.assign(fields, { instant: r.at.instant, offset: r.at.offset, shows: r.at.label });
		if (r.status === "ambiguous")
			r.options.forEach((o, n) =>
				Object.assign(fields, { [`option${n + 1}`]: o.label, [`option${n + 1}Offset`]: o.offset }),
			);
		if (r.status === "nonexistent") {
			fields.clocksSkipMinutes = String(r.skippedMinutes);
			if (actor.meetingPlanning) Object.assign(fields, { before: r.before, after: r.after });
		}
		return answer("calendar.resolve", r.local, r.local, fields);
	},
};

export const CALENDAR_READS = [getContext, resolve] as const;
