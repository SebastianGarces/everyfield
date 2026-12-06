import type { Clock } from "@everyfield/contracts/common";
import {
	addCivilDays,
	calendarContext,
	frozenClock,
	instant,
	localDate,
	localDateTime,
	resolveCalendar,
	timeZone,
	weekdayOf,
	nextRevision,
} from "@everyfield/contracts/common";
import * as q from "@everyfield/contracts/settings";
import * as n from "@everyfield/contracts/settings/native";
import type {
	NativeAccountProducer,
	PersonalTimezoneCalendar,
	SettingsProducer,
} from "@everyfield/contracts/settings/server";
import { alias, and, asc, eq, getTableColumns, isNull, sql, type SQL } from "@everyfield/db/query";
import { canonicalTimeZone } from "@everyfield/db/schema";
import * as t from "@everyfield/db/tables";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import {
	appendEvent,
	auditChange,
	begin,
	calendarEligible,
	calendarSeat,
	deny,
	finish,
	hash,
	now,
	parse,
	plantAdmin,
	preference,
	reply,
	revision,
	self,
	type Tx,
} from "./core.ts";
import type { SettingsEffects } from "./sections.ts";
const personalRecord = z.object({ revision: n.personalTimezoneResult.shape.preference.shape.revision });
const personalReply = (timeZone: string, revision: string) =>
	n.personalTimezoneResult.parse({ preference: { status: "confirmed", timeZone, revision } });
export type PersonalCalendar = PersonalTimezoneCalendar<Tx>;
function automatic(date: string, hour: number, zone: string) {
	const resolved = resolveCalendar(
		localDateTime.parse(`${date}T${String(hour).padStart(2, "0")}:00:00`),
		timeZone.parse(zone),
		"automatic",
	);
	if (resolved.kind !== "resolved") throw Error("automatic_calendar_unresolved");
	return resolved;
}
const datedTasks = (tx: Tx, plant: string, gate: SQL = sql`true`) =>
	tx
		.select({ id: t.task.id, date: t.task.due_date, revision: t.task.revision })
		.from(t.task)
		.where(
			and(
				eq(t.task.plant_id, plant),
				eq(t.task.due_kind, "date_only"),
				isNull(t.task.deleted_at),
				sql`${t.task.status} NOT IN ('complete','no_longer_needed')`,
				gate,
			),
		)
		.orderBy(asc(t.task.id))
		.for("share");
const datedTask = z.object({ id: z.string(), date: z.string().nullable(), revision: z.string() });
const utc = (column: SQL) => sql`to_char(${column} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const keptList = (rows: SQL) => sql`(SELECT coalesce(jsonb_agg(to_jsonb(k) ORDER BY k.at,k.id),'[]') FROM (${rows}) k)`;
const openTimed = (plant: string) =>
	sql`t.plant_id=${plant}::uuid AND t.due_kind='timed' AND t.deleted_at IS NULL AND t.status NOT IN ('complete','no_longer_needed')`;
const liveSeries = sql`EXISTS(SELECT FROM recurrence r WHERE r.id=t.series_id AND r.plant_id=t.plant_id AND r.stopped_at IS NULL)`;
const keptSources = (plant: string, asOf: SQL, gate: SQL = sql`true`) =>
	sql`jsonb_build_object(
		'meetings',${keptList(sql`SELECT m.id,${utc(sql`m.starts_at`)} AS at,m.revision::text AS revision FROM meeting m
			WHERE m.plant_id=${plant}::uuid AND m.retired_at IS NULL AND m.status<>'completed' AND m.starts_at>${asOf} AND ${gate} FOR SHARE`)},
		'tasks',${keptList(sql`SELECT t.id,${utc(sql`t.due_at`)} AS at,t.revision::text AS revision FROM task t
			WHERE ${openTimed(plant)} AND NOT ${liveSeries} AND ${gate} FOR SHARE`)},
		'slots',${keptList(sql`SELECT t.id,${utc(sql`t.due_at`)} AS at,t.due_date::text AS date,t.due_time::text AS time,
			t.revision::text AS revision FROM task t WHERE ${openTimed(plant)} AND ${liveSeries} AND ${gate} FOR SHARE`)},
		'messages',${keptList(sql`SELECT m.communication_id AS id,${utc(sql`min(m.scheduled_at)`)} AS at FROM mail m
			WHERE m.tenant_id=${plant}::uuid AND m.purpose='communication' AND m.state='scheduled' AND m.communication_id IS NOT NULL
				AND m.scheduled_at>${asOf} AND ${gate} GROUP BY m.communication_id`)})`;
const keptRow = z.object({ id: z.string(), at: z.string(), revision: z.string() });
const keptSet = z.object({
	meetings: z.array(keptRow),
	tasks: z.array(keptRow),
	messages: z.array(keptRow.omit({ revision: true })),
	slots: z.array(keptRow.extend({ date: z.string(), time: z.string() })),
});
type Kept = z.infer<typeof keptSet>;
const reminderDays = (due: string) =>
	[
		["due", due],
		["overdue", addCivilDays(localDate.parse(due), 1)],
	] as const;
function movedSlots(zone: string, held: Kept) {
	return held.slots.map((row) => {
		const r = resolveCalendar(
			localDateTime.parse(`${row.date}T${row.time.slice(0, 8)}`),
			timeZone.parse(zone),
			"automatic",
		);
		if (r.kind !== "resolved") throw Error("automatic_calendar_unresolved");
		const after = new Date(r.occurrence.instant).toISOString();
		const wall = new Date(Date.parse(after) + r.occurrence.offsetSeconds * 1000).toISOString();
		return { id: row.id, before: row.at, after, date: wall.slice(0, 10), time: wall.slice(11, 19), resolved: r };
	});
}
function schedule(
	plant: typeof t.plant.$inferSelect,
	zone: string,
	asOf: string,
	tasks: z.infer<typeof datedTask>[],
	held: Kept,
) {
	const reminders = [];
	const preservedTaskDates = [];
	const warnings = new Set<"dst_fold_earlier" | "dst_gap_shifted" | "more_results">();
	const disclose = (r: ReturnType<typeof automatic>) => {
		if (r.adjustmentSeconds > 0) warnings.add("dst_gap_shifted");
		if (resolveCalendar(r.entered, r.zone, "entered").kind === "fold") warnings.add("dst_fold_earlier");
	};
	for (const row of tasks) {
		if (row.date === null) throw Error("date_only_task_missing_date");
		if (preservedTaskDates.length < 100) preservedTaskDates.push({ id: row.id, date: row.date });
		for (const [, day] of reminderDays(row.date)) {
			const before = automatic(day, 9, plant.timezone),
				after = automatic(day, 9, zone);
			if (before.occurrence.instant <= asOf) continue;
			disclose(after);
			if (before.occurrence.instant !== after.occurrence.instant && reminders.length < 100)
				reminders.push({ id: row.id, before: before.occurrence.instant, after: after.occurrence.instant });
		}
	}
	const digests = [];
	if (plant.digest_cadence !== "off") {
		const today = calendarContext(timeZone.parse(plant.timezone), frozenClock(instant.parse(asOf))).localDate;
		for (let i = 0; i < 14; i++) {
			const day = addCivilDays(today, i);
			if (plant.digest_cadence === "weekly" && weekdayOf(day) !== plant.digest_weekday) continue;
			const before = automatic(day, plant.digest_hour, plant.timezone),
				after = automatic(day, plant.digest_hour, zone);
			if (before.occurrence.instant > asOf && before.occurrence.instant !== after.occurrence.instant) {
				disclose(after);
				digests.push({ id: plant.id, before: before.occurrence.instant, after: after.occurrence.instant });
			}
		}
	}
	const slots = [];
	for (const move of movedSlots(zone, held)) {
		if (move.before === move.after) continue;
		disclose(move.resolved);
		if (slots.length < 100) slots.push({ id: move.id, before: move.before, after: move.after });
	}
	const kept = (
		[
			["meeting", held.meetings],
			["task", held.tasks],
			["message", held.messages],
		] as const
	).flatMap(([kind, rows]) => rows.slice(0, 100).map((r) => ({ id: r.id, kind, at: r.at })));
	const many = [held.meetings, held.tasks, held.messages, held.slots].some((rows) => rows.length > 100);
	const bounded = (tasks.length > 50 || many || plant.digest_cadence !== "off") && zone !== plant.timezone;
	if (bounded) warnings.add("more_results");
	return {
		sources: hash({
			tasks,
			meetings: held.meetings,
			timed: held.tasks,
			slots: held.slots,
			plant: {
				revision: plant.revision,
				timeZone: plant.timezone,
				digest: plant.digest_cadence,
				weekday: plant.digest_weekday,
				hour: plant.digest_hour,
			},
		}),
		meetings: [],
		tasks: zone === plant.timezone ? [] : slots,
		reminders,
		digests,
		kept: zone === plant.timezone ? [] : kept,
		preservedTaskDates,
		completeness: bounded ? ("bounded" as const) : ("complete" as const),
		warnings: [...warnings],
	};
}
function movedReminders(plant: string, zone: string, at: string, tasks: z.infer<typeof datedTask>[]): SQL[] {
	const slots = tasks.flatMap(({ id, date }) => {
		if (date === null) throw Error("date_only_task_missing_date");
		return reminderDays(date).map(([slot, day]) => ({
			task: id,
			slot,
			at: automatic(day, 9, zone).occurrence.instant,
		}));
	});
	if (!slots.length) return [];
	const waiting = sql`FROM jsonb_to_recordset(${JSON.stringify(slots)}::jsonb) s(task uuid,slot text,at timestamptz)`;
	const undelivered = sql`n.tenant_id=${plant}::uuid AND n.source_record_id=s.task AND n.purpose='task_due'
		AND split_part(n.logical_key,'/',2)='task_'||s.slot AND n.cancelled_at IS NULL AND n.eligible_at>${at}::timestamptz
		AND NOT EXISTS(SELECT FROM mail d WHERE d.notice_id=n.id AND d.state IN ('dispatched','unknown','accepted','scheduled','sent'))`;
	return [
		sql`UPDATE notice n SET eligible_at=s.at,timezone=${zone},revision=n.revision+1 ${waiting} WHERE ${undelivered}`,
		sql`UPDATE job j SET eligible_at=s.at,revision=j.revision+1 ${waiting} JOIN notice n ON ${undelivered}
			JOIN mail m ON m.notice_id=n.id WHERE j.id=m.job_id AND j.state='ready'`,
	];
}
function relabeled(plant: string, zone: string, asOf: string, held: Kept): SQL[] {
	const at = (column: string) => sql`(${sql.identifier(column)} AT TIME ZONE ${zone})`;
	const move = (name: "meeting" | "task", rows: { id: string }[], wall: SQL): SQL[] =>
		rows.length
			? [
					sql`UPDATE ${sql.identifier(name)} SET timezone=${zone},${wall}
						WHERE plant_id=${plant}::uuid AND id=ANY(${sql.param(rows.map((r) => r.id))}::uuid[])`,
				]
			: [];
	return [
		...move("meeting", held.meetings, sql`local_date=${at("starts_at")}::date,local_time=${at("starts_at")}::time`),
		...move("task", held.tasks, sql`due_date=${at("due_at")}::date,due_time=${at("due_at")}::time`),
		...movedSlotRows(plant, zone, asOf, held),
	];
}
function movedSlotRows(plant: string, zone: string, asOf: string, held: Kept): SQL[] {
	const moves = movedSlots(zone, held).map(({ id, before, after, date, time }) => ({ id, before, after, date, time }));
	if (!moves.length) return [];
	const rows = sql`FROM jsonb_to_recordset(${JSON.stringify(moves)}::jsonb) s(id uuid,before timestamptz,after timestamptz,date date,time time)`;
	const pending = sql`n.tenant_id=${plant}::uuid AND n.source_record_id=s.id AND n.purpose='task_due'
		AND n.cancelled_at IS NULL AND n.eligible_at>${asOf}::timestamptz
		AND NOT EXISTS(SELECT FROM mail d WHERE d.notice_id=n.id AND d.state IN ('dispatched','unknown','accepted','scheduled','sent'))`;
	return [
		sql`UPDATE task t SET timezone=${zone},due_date=s.date,due_time=s.time,due_at=s.after ${rows}
			WHERE t.plant_id=${plant}::uuid AND t.id=s.id`,
		sql`UPDATE job j SET eligible_at=n.eligible_at+(s.after-s.before),revision=j.revision+1 ${rows} JOIN notice n ON ${pending}
			JOIN mail m ON m.notice_id=n.id WHERE j.id=m.job_id AND j.state='ready'`,
		sql`UPDATE notice n SET eligible_at=n.eligible_at+(s.after-s.before),timezone=${zone},revision=n.revision+1 ${rows}
			WHERE ${pending}`,
	];
}
async function readClock(tx: Tx, id: string, clock?: Clock) {
	if (clock) return { at: new Date(clock.now()) };
	const [row] = await tx.select({ at: now }).from(t.account).where(eq(t.account.id, id));
	if (!row) throw Error(`No account ${id} to read the clock against`);
	return row;
}
export function timezoneOperations(
	effects: SettingsEffects,
	calendar?: PersonalCalendar,
	injectedClock?: Clock,
): Pick<SettingsProducer<Tx>, "previewPlantTimezone" | "setPlantTimezone"> &
	Pick<NativeAccountProducer<Tx>, "previewPersonalTimezone" | "setPersonalTimezone"> {
	return {
		previewPlantTimezone: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(q.previewPlantTimezoneRequest, raw);
				const a = await plantAdmin(s, ctx, v.plant, "preview");
				const newZone = canonicalTimeZone(v.timeZone);
				const clock = await readClock(s, a.account.id, injectedClock);
				const asOf = clock.at.toISOString(),
					expiresAt = new Date(clock.at.getTime() + 15 * 60_000).toISOString(),
					previewId = randomUUID();
				const tasks = s.$with("timezone_tasks").as(datedTasks(s, a.plant.id));
				const [sources] = await s
					.with(tasks)
					.select({
						tasks: sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('id',${tasks.id},'date',${tasks.date},'revision',${tasks.revision}::text) ORDER BY ${tasks.id}),'[]') FROM ${tasks})`,
						kept: keptSources(a.plant.id, sql`${asOf}::timestamptz`),
					})
					.from(t.plant)
					.where(eq(t.plant.id, a.plant.id));
				const plan = schedule(
					a.plant,
					newZone,
					asOf,
					z.array(datedTask).parse(sources?.tasks),
					keptSet.parse(sources?.kept),
				);
				const value = q.plantTimezonePreview.parse({
					previewId,
					plant: v.plant,
					expectedRevision: a.plant.revision,
					asOf,
					expiresAt,
					oldZone: a.plant.timezone,
					newZone,
					meetings: plan.meetings,
					tasks: plan.tasks,
					reminders: plan.reminders,
					digests: plan.digests,
					kept: plan.kept,
					preservedTaskDates: plan.preservedTaskDates,
					completeness: plan.completeness,
					warnings: plan.warnings,
				});
				await s.insert(t.settings_preview).values({
					id: previewId,
					account_id: a.account.id,
					tenant_id: v.plant.id,
					kind: "plant_timezone",
					expected_revision: a.plant.revision,
					value: { preview: value, sources: plan.sources },
					expires_at: new Date(expiresAt),
				});
				return value;
			}),
		setPlantTimezone: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(q.setPlantTimezoneRequest, raw);
				const a = await plantAdmin(s, ctx, v.input.plant, "command");
				const zone = canonicalTimeZone(v.input.timeZone);
				const c = await begin(s, ctx, a.account.id, "plant.setTimezone", v);
				if (c.kind === "replay") return q.plantTimezoneResult.parse(c.value);
				revision(v.expectedRevision, a.plant.revision);
				const preview = s.$with("timezone_preview").as(
					s
						.select(getTableColumns(t.settings_preview))
						.from(t.settings_preview)
						.where(
							and(
								eq(t.settings_preview.id, v.input.previewId),
								eq(t.settings_preview.account_id, a.account.id),
								eq(t.settings_preview.tenant_id, a.plant.id),
								eq(t.settings_preview.kind, "plant_timezone"),
							),
						)
						.for("update"),
				);
				const tasks = s.$with("timezone_tasks").as(datedTasks(s, a.plant.id, sql`EXISTS(SELECT FROM ${preview})`));
				const [found] = await s
					.with(preview, tasks)
					.select({
						saved: alias(t.settings_preview, "timezone_preview"),
						at: now,
						tasks: sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('id',${tasks.id},'date',${tasks.date},'revision',${tasks.revision}::text) ORDER BY ${tasks.id}),'[]') FROM ${tasks})`,
						kept: keptSources(
							a.plant.id,
							sql`(SELECT (value#>>'{preview,asOf}')::timestamptz FROM timezone_preview)`,
							sql`EXISTS(SELECT FROM timezone_preview)`,
						),
					})
					.from(preview);
				const at = injectedClock ? new Date(injectedClock.now()) : found?.at;
				if (!found || !at || found.saved.expires_at <= at) deny("stale_preview");
				const saved = found.saved;
				const plan = parse(z.object({ preview: q.plantTimezonePreview, sources: z.string() }), saved.value);
				if (plan.preview.newZone !== zone || saved.expected_revision !== a.plant.revision) deny("stale_preview");
				const dated = z.array(datedTask).parse(found.tasks);
				const held = keptSet.parse(found.kept);
				const current = schedule(a.plant, zone, plan.preview.asOf, dated, held);
				if (current.sources !== plan.sources) deny("stale_preview");
				const changed = a.plant.timezone !== zone;
				const next = changed ? nextRevision(a.plant.revision) : a.plant.revision;
				const events: string[] = [];
				let replanIntentId: string | undefined;
				if (changed) {
					c.writes.push(
						s
							.update(t.plant)
							.set({ timezone: zone, revision: next, material_revision: sql`${t.plant.material_revision}+1` })
							.where(eq(t.plant.id, a.plant.id)),
						...movedReminders(a.plant.id, zone, at.toISOString(), dated),
						...relabeled(a.plant.id, zone, at.toISOString(), held),
					);
					replanIntentId = await effects.replan(s, {
						owner: v.input.plant,
						revision: next,
						operationId: c.id,
						kind: "plant_timezone",
					});
					const event = await appendEvent(
						s,
						c,
						a.plant.id,
						"preference",
						"plant.profile_changed",
						a.plant.revision,
						next,
					);
					auditChange(c, event, "plant", { timeZone: a.plant.timezone }, { timeZone: zone });
					events.push(event);
				}
				return finish(s, c, q.plantTimezoneResult, () =>
					changed
						? { status: "changed", plant: v.input.plant, timeZone: zone, revision: next, replanIntentId }
						: { status: "noop", plant: v.input.plant, timeZone: zone, revision: next },
				);
			}),
		previewPersonalTimezone: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(n.previewPersonalTimezoneRequest, raw);
				const a = await self(s, ctx);
				const zone = canonicalTimeZone(v.timeZone);
				const at = injectedClock ? new Date(injectedClock.now()) : new Date();
				const previewId = randomUUID(),
					expiresAt = new Date(at.getTime() + 15 * 60_000).toISOString();
				if (calendar && (await calendarEligible(s, a.account.id)))
					await calendar.preview(s, { account: a.account.id, previewId });
				const value = n.personalTimezonePreview.parse({
					previewId,
					preference: preference(a.account),
					expectedRevision: a.account.personal_timezone_revision,
					newZone: zone,
					asOf: at.toISOString(),
					expiresAt,
				});
				await s.insert(t.settings_preview).values({
					id: previewId,
					account_id: a.account.id,
					tenant_id: a.account.id,
					kind: "personal_timezone",
					expected_revision: a.account.personal_timezone_revision,
					value,
					expires_at: new Date(expiresAt),
				});
				return value;
			}),
		setPersonalTimezone: (tx, ctx, raw) =>
			reply(tx, async (s) => {
				const v = parse(n.setPersonalTimezoneRequest, raw);
				const a = await self(s, ctx);
				const zone = canonicalTimeZone(v.input.timeZone);
				const c = await begin(s, { ...ctx }, a.account.id, "account.setPersonalTimezone", v);
				if (c.kind === "replay") return personalReply(zone, personalRecord.parse(c.value).revision);
				revision(v.expectedRevision, a.account.personal_timezone_revision);
				const preview = s.$with("personal_preview").as(
					s
						.select(getTableColumns(t.settings_preview))
						.from(t.settings_preview)
						.where(
							and(
								eq(t.settings_preview.id, v.input.previewId),
								eq(t.settings_preview.account_id, a.account.id),
								eq(t.settings_preview.tenant_id, a.account.id),
								eq(t.settings_preview.kind, "personal_timezone"),
							),
						)
						.for("update"),
				);
				const saving = alias(t.settings_preview, "personal_preview");
				const [found] = await s
					.with(preview)
					.select({
						saved: saving,
						at: now,
						eligible:
							calendar && a.account.personal_timezone !== zone
								? calendarSeat(sql`${saving.account_id}`)
								: sql<boolean>`false`,
					})
					.from(preview);
				const at = injectedClock ? new Date(injectedClock.now()) : found?.at;
				if (!found || !at || found.saved.expires_at <= at) deny("stale_preview");
				const saved = found.saved;
				const plan = parse(n.personalTimezonePreview, saved.value);
				if (plan.newZone !== zone || plan.expectedRevision !== a.account.personal_timezone_revision)
					deny("stale_preview");
				if (a.account.personal_timezone !== zone) {
					if (
						calendar &&
						found.eligible &&
						!(await calendar.apply(s, { account: a.account.id, previewId: saved.id, zone, at: at.toISOString() }))
					)
						deny("conflict");
					const next = nextRevision(a.account.personal_timezone_revision);
					c.writes.push(
						s
							.update(t.account)
							.set({
								personal_timezone: zone,
								personal_timezone_revision: next,
								revision: sql`${t.account.revision}+1`,
							})
							.where(eq(t.account.id, a.account.id)),
					);
					await effects.replan(s, {
						owner: ctx.selected,
						revision: next,
						operationId: c.id,
						kind: "personal_timezone",
					});
					const event = await appendEvent(
						s,
						c,
						a.account.id,
						"preference",
						"settings.changed",
						a.account.revision,
						nextRevision(a.account.revision),
					);
					auditChange(
						c,
						event,
						"account",
						{ personalTimezone: a.account.personal_timezone },
						{ personalTimezone: zone },
					);
					await finish(s, c, personalRecord, () => ({ revision: next }));
					return personalReply(zone, next);
				}
				await finish(s, c, personalRecord, () => ({ revision: a.account.personal_timezone_revision }));
				return personalReply(zone, a.account.personal_timezone_revision);
			}),
	};
}
