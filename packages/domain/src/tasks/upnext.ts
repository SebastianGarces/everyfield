import { instant, type Owner } from "@everyfield/contracts/common";
import { type CriterionStatus, type PhaseNumber } from "@everyfield/contracts/phases";
import * as c from "@everyfield/contracts/tasks";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, seatHeld, type RequestActor } from "../access/session.ts";
import { actorToken } from "../operations/canonical.ts";
import { readCatalog } from "../phases/catalog.ts";
import { readinessOf } from "../phases/readiness.ts";
import { corpusCtes } from "../wiki/corpus.ts";
import { CATALOG } from "./catalog.ts";
import {
	administers,
	command,
	deny,
	parse,
	readerOf,
	readReply,
	reply,
	type Command,
	type TaskContext,
	type Tx,
} from "./core.ts";
import { itemOf } from "./queries.ts";
import { STEPS, type SuggestedStep } from "./steps.ts";
import { stepTasks } from "./templates.ts";
import { assigneeFacts, auditCreated, checkAssignees, insertTasks } from "./writes.ts";

type Cause = c.ReleaseCause;
type Signs = Partial<Record<string, CriterionStatus>>;

const PHASE_OF: ReadonlyMap<string, number> = new Map(
	CATALOG.checklists.flatMap((k) => k.items.map((i) => [i.key, k.phase] as const)),
);
const ORDERED = [...STEPS.byKey.values()].sort((a, b) => a.order - b.order);
const causeOf = (s: SuggestedStep): Cause => s.release?.on ?? "phase";
export const WAITED_ON: ReadonlySet<string> = new Set(
	ORDERED.flatMap((s) => (s.release?.on === "step" ? [s.release.step] : [])),
);
export const stepsOfPhase = (phase: number) => ORDERED.filter((s) => PHASE_OF.get(s.key) === phase);

type Facts = {
	launchSet: boolean;
	vision: boolean;
	done: ReadonlySet<string>;
	declined: ReadonlySet<string>;
	signs: Signs | null;
};
function ready(s: SuggestedStep, f: Facts): boolean {
	const r = s.release;
	if (!r) return true;
	switch (r.on) {
		case "launch_sunday":
			return f.launchSet;
		case "first_vision_meeting":
			return f.vision;
		case "step":
			return f.done.has(r.step) || f.declined.has(r.step);
		case "sign":
			return f.signs?.[r.sign] === "met";
	}
}
export function releasable(
	phase: number,
	known: ReadonlySet<string>,
	recent: number,
	facts: Facts,
): readonly SuggestedStep[] {
	const room = Math.max(0, c.UP_NEXT_WEEKLY - recent);
	return stepsOfPhase(phase)
		.filter((s) => !known.has(s.key) && ready(s, facts))
		.slice(0, room);
}

const NOTICE_BODY = "A few suggested steps are ready in Up next. Add what fits.";
export function releaseNotice(causes: ReadonlySet<Cause>, plantName: string, phaseName: string) {
	const [only, ...more] = [...causes];
	if (!only || more.length) return { title: `New steps for ${plantName}`, text: NOTICE_BODY };
	switch (only) {
		case "phase":
			return { title: `New steps for ${phaseName}`, text: NOTICE_BODY };
		case "launch_sunday":
			return { title: "New steps now that Launch Sunday is set", text: NOTICE_BODY };
		case "first_vision_meeting":
			return { title: "New steps after your first Vision Meeting", text: NOTICE_BODY };
		case "step":
			return {
				title: "New steps are ready",
				text: "Something you finished opened up a few new steps in Up next.",
			};
		case "sign":
			return { title: "New steps are ready", text: NOTICE_BODY };
	}
}

const keys = z.array(z.string()).transform((k) => new Set(k));
const releaseRow = z.object({
	name: z.string(),
	phase: z.number().int(),
	launch_set: z.boolean(),
	vision: z.boolean(),
	ever: keys,
	done: keys,
	released: z.array(z.object({ key: z.string(), answer: z.enum(["later", "declined"]).nullable() })),
	recent: z.number().int(),
	releases: z.number().int(),
	recipients: z.array(z.uuid()),
	dismissed: z.number().int().nullable(),
});

async function signsOf(tx: Pick<Database, "execute">, plantId: string): Promise<Signs | null> {
	const { captureFacts } = await import("../intelligence/facts.ts");
	return (await captureFacts(tx, plantId, null))?.criteria ?? null;
}

export async function releaseUpNext(
	tx: Transaction,
	plantId: string,
	trigger: { moved?: boolean; sweep?: boolean } = {},
): Promise<{ released: readonly string[] }> {
	const r = await tx.execute(sql`SELECT pl.name, pl.phase,
	coalesce(l.target_date IS NOT NULL,false) AS launch_set,
	EXISTS(SELECT FROM meeting m WHERE m.plant_id=pl.id AND m.type='vision_meeting' AND m.finalized_at IS NOT NULL
		AND m.retired_at IS NULL) AS vision,
	(SELECT coalesce(jsonb_agg(DISTINCT t.step_key),'[]') FROM task t WHERE t.plant_id=pl.id AND t.step_key IS NOT NULL) AS ever,
	(SELECT coalesce(jsonb_agg(DISTINCT t.step_key),'[]') FROM task t WHERE t.plant_id=pl.id AND t.step_key IS NOT NULL
		AND t.deleted_at IS NULL AND t.status='complete') AS done,
	(SELECT coalesce(jsonb_agg(jsonb_build_object('key',u.step_key,'answer',u.answer)),'[]') FROM up_next_step u
		WHERE u.plant_id=pl.id) AS released,
	(SELECT count(*)::int FROM up_next_step u WHERE u.plant_id=pl.id
		AND u.released_at>clock_timestamp()-interval '7 days') AS recent,
	coalesce(up.releases,0) AS releases, up.dismissed_phase AS dismissed,
	(SELECT coalesce(jsonb_agg(DISTINCT s.account_id),'[]') FROM seat s WHERE s.plant_id=pl.id
		AND s.role IN ('owner','admin') AND ${seatHeld("s")}) AS recipients
	FROM plant pl LEFT JOIN launch l ON l.plant_id=pl.id LEFT JOIN up_next_plant up ON up.plant_id=pl.id
	WHERE pl.id=${plantId}::uuid FOR UPDATE OF pl`);
	if (!r.rows[0]) return { released: [] };
	const row = releaseRow.parse(r.rows[0]);
	const known = new Set([...row.ever, ...row.released.map((x) => x.key)]);
	const waiting = stepsOfPhase(row.phase).filter((s) => !known.has(s.key));
	const needSigns = trigger.sweep || waiting.some((s) => s.release?.on === "sign");
	const signs = needSigns ? await signsOf(tx, plantId) : null;
	const facts: Facts = {
		launchSet: row.launch_set,
		vision: row.vision,
		done: row.done,
		declined: new Set(row.released.filter((x) => x.answer === "declined").map((x) => x.key)),
		signs,
	};
	const take = releasable(row.phase, known, row.recent, facts);
	const catalog = await readCatalog();
	const current = catalog.phases[row.phase];
	const signChanged =
		row.dismissed === row.phase && signs !== null && current !== undefined && readinessOf(current, signs).verdict !== "ready";
	if (trigger.sweep || signChanged)
		await tx.execute(sql`INSERT INTO up_next_plant(plant_id,releases,swept_at) VALUES (${plantId}::uuid,0,clock_timestamp())
		ON CONFLICT (plant_id) DO UPDATE SET
		swept_at=CASE WHEN ${trigger.sweep ?? false} THEN excluded.swept_at ELSE up_next_plant.swept_at END,
		dismissed_phase=CASE WHEN ${signChanged} THEN NULL ELSE up_next_plant.dismissed_phase END,
		dismissed_at=CASE WHEN ${signChanged} THEN NULL ELSE up_next_plant.dismissed_at END`);
	if (!take.length) return { released: [] };
	const number = row.releases + 1;
	const steps = take.map((s) => ({ key: s.key, cause: causeOf(s) }));
	await tx.execute(sql`WITH n AS (INSERT INTO up_next_plant(plant_id,releases) VALUES (${plantId}::uuid,${number})
		ON CONFLICT (plant_id) DO UPDATE SET releases=excluded.releases RETURNING releases)
	INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at)
	SELECT ${plantId}::uuid,s.key,${row.phase},s.cause,(SELECT releases FROM n),${trigger.moved ?? false},clock_timestamp()
	FROM jsonb_to_recordset(${JSON.stringify(steps)}::jsonb) s(key text,cause text) ON CONFLICT DO NOTHING`);
	if (row.recipients.length) {
		const phaseName = current?.name ?? `Phase ${row.phase}`;
		const notice = releaseNotice(new Set(steps.map((s) => s.cause)), row.name, phaseName);
		const { upNextNotices } = await import("../jobs/notifications.ts");
		await upNextNotices(tx, {
			plantId,
			release: number,
			recipients: row.recipients,
			eligibleAt: new Date().toISOString(),
			...notice,
		});
	}
	return { released: take.map((s) => s.key) };
}

export function releaseAfter(
	tx: Transaction,
	plantId: string,
	rows: readonly { step_key: string | null; status: string }[],
	after?: () => Promise<unknown>,
) {
	if (!rows.some((r) => r.status === "complete" && r.step_key && WAITED_ON.has(r.step_key))) return after;
	return async () => {
		await after?.();
		await releaseUpNext(tx, plantId);
	};
}

export async function sweepUpNext(db: Database, limit = 25): Promise<number> {
	const due = await db.execute(sql`SELECT p.id FROM plant p LEFT JOIN up_next_plant u ON u.plant_id=p.id
	WHERE u.swept_at IS NULL OR u.swept_at<=clock_timestamp()-interval '1 day'
	ORDER BY u.swept_at NULLS FIRST, p.id LIMIT ${limit}`);
	const ids = z.array(z.object({ id: z.uuid() })).parse(due.rows);
	for (const { id } of ids) await db.transaction((tx) => releaseUpNext(tx, id, { sweep: true }));
	return ids.length;
}

const VISIBLE = sql`(u.answer IS NULL OR (u.answer='later' AND (u.answered_at<=clock_timestamp()-make_interval(days=>${c.LATER_DAYS})
	OR u.answered_phase<>pl.phase)))`;
const readRow = z.object({
	live: z.boolean(),
	name: z.string().nullable(),
	phase: z.number().int().nullable(),
	visible: z.array(z.string()).nullable(),
	later: z.number().int().nullable(),
	recent: z.number().int().nullable(),
	moved: z.boolean().nullable(),
	dismissed: z.number().int().nullable(),
});
const sourceRow = z.object({
	article_id: z.uuid(),
	slug: z.string(),
	title: z.string(),
	source_kind: z.string(),
	source_id: z.uuid(),
	org_name: z.string().nullable(),
});

type CriteriaReader = (
	db: Pick<Database, "execute">,
	authority: RequestActor,
) => Promise<Signs | null>;

export function createUpNextReader(config: { criteria: CriteriaReader }) {
	return {
		async readUpNext(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return readReply(async () => {
				const viewer = readerOf(authority);
				if (!administers(viewer)) deny("unavailable");
				parse(c.readUpNextRequest, raw);
				const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
				const r = await db.execute(sql`SELECT g.live, pl.name, pl.phase,
	(SELECT jsonb_agg(u.step_key) FROM up_next_step u WHERE u.plant_id=pl.id AND ${VISIBLE}
		AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key)) AS visible,
	(SELECT count(*)::int FROM up_next_step u WHERE u.plant_id=pl.id AND u.answer='later' AND NOT ${VISIBLE}
		AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key)) AS later,
	(SELECT count(*)::int FROM up_next_step u WHERE u.plant_id=pl.id
		AND u.released_at>clock_timestamp()-interval '7 days') AS recent,
	(SELECT bool_and(u.after_move AND u.phase=pl.phase) FROM up_next_step u WHERE u.plant_id=pl.id
		AND u.release_number=up.releases) AS moved,
	up.dismissed_phase AS dismissed
	FROM (SELECT ${live} AS live) g LEFT JOIN plant pl ON g.live AND pl.id=${viewer.plantId}::uuid
	LEFT JOIN up_next_plant up ON up.plant_id=pl.id`);
				const row = readRow.parse(r.rows[0]);
				if (!row.live || row.phase === null || row.name === null) deny("unavailable");
				const phase = row.phase;
				const shown = new Set(row.visible ?? []);
				const steps = ORDERED.filter((s) => shown.has(s.key));
				const articles = steps.length ? await articleSources(db, authority, viewer.owner, steps) : new Map();
				const catalog = await readCatalog();
				const current = catalog.phases[phase] ?? deny("unavailable");
				const next = catalog.phases[phase + 1];
				const criteria = next && row.dismissed !== phase ? await config.criteria(db, authority) : null;
				const isReady = criteria !== null && readinessOf(current, criteria).verdict === "ready";
				return c.upNext.parse({
					plantName: row.name,
					phase: { phase, name: current.name },
					steps: steps.map((s) => ({
						key: s.key,
						title: s.title,
						reason: s.reason,
						subtasks: [...(s.subtasks ?? [])],
						article: articles.get(s.articleId) ?? null,
					})),
					later: row.later ?? 0,
					handled: steps.length === 0 && (row.recent ?? 0) > 0,
					moved: Boolean(row.moved) && steps.length > 0,
					ready: isReady && next ? { next: { phase: next.phase, name: next.name } } : null,
				});
			});
		},
	};
}

async function articleSources(
	db: Pick<Database, "execute">,
	authority: RequestActor,
	owner: Owner,
	steps: readonly SuggestedStep[],
) {
	const ids = [...new Set(steps.map((s) => s.articleId))];
	const r = await db.execute(sql`WITH ${corpusCtes({ authority, owner }, { kind: "current" })},
	best AS (SELECT DISTINCT ON (c.article_id) c.article_id,c.slug,c.title,c.source_kind,c.source_id FROM candidates c
		WHERE c.article_id=ANY(${sql.param(ids)}::uuid[]) AND NOT c.hidden AND c.state='published'
		ORDER BY c.article_id,c.rank,c.accepted_at,c.source_id)
	SELECT b.*, o.name AS org_name FROM best b LEFT JOIN organization o ON o.id=b.source_id
	WHERE EXISTS(SELECT FROM me)`);
	const found = z.array(sourceRow).parse(r.rows);
	return new Map(
		found.map((a) => [
			a.article_id,
			{
				slug: a.slug,
				title: a.title,
				source:
					a.source_kind === "global" || a.org_name === null
						? { kind: "global" as const, name: "Everyfield" }
						: { kind: "organization" as const, organizationId: a.source_id, name: a.org_name },
			},
		]),
	);
}

const answerRow = z.object({
	answer: z.enum(["later", "declined"]).nullable(),
	visible: z.boolean(),
	in_tasks: z.boolean(),
	phase: z.number().int(),
	assignee: z.unknown(),
});

export function upNextWriter() {
	return {
		async answerUpNext(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.answerUpNextRequest, raw);
				return command(tx, context, "tasks.answerUpNext", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const { stepKey, answer } = input.input;
					const step = STEPS.byKey.get(stepKey) ?? deny("invalid_input");
					const r = await tx.execute(sql`SELECT u.answer, ${VISIBLE} AS visible, pl.phase,
	EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key) AS in_tasks,
	${assigneeFacts(cmd.actor.plantId, [cmd.actor.accountId])} AS assignee
	FROM up_next_step u JOIN plant pl ON pl.id=u.plant_id
	WHERE u.plant_id=${cmd.actor.plantId}::uuid AND u.step_key=${stepKey}`);
					const row = r.rows[0] ? answerRow.parse(r.rows[0]) : deny("conflict");
					if (row.in_tasks) deny("conflict");
					const done = (task: unknown) =>
						c.upNextAnswered.parse({ receiptId: cmd.id, stepKey, answer, task });
					if (answer === "restore") {
						if (row.answer === null) deny("conflict");
						cmd.writes.push(sql`UPDATE up_next_step SET answer=NULL,answered_at=NULL,answered_phase=NULL
						WHERE plant_id=${cmd.actor.plantId}::uuid AND step_key=${stepKey}`);
						auditAnswer(cmd, stepKey, { answer: row.answer }, { answer: null });
						return { value: done(null) };
					}
					if (!row.visible) deny("conflict");
					if (answer === "add") {
						const [assignee] = checkAssignees(row.assignee, false);
						if (!assignee) deny("unavailable");
						const rows = stepTasks(cmd.actor.zone, step, {
							category: "general",
							priority: "medium",
							assignees: [assignee],
						});
						cmd.writes.push(...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows));
						auditCreated(cmd, rows);
						const [task] = rows;
						return { value: done(task ? itemOf(task, instant.parse(new Date().toISOString())) : null) };
					}
					const stored = answer === "later" ? "later" : "declined";
					cmd.writes.push(sql`UPDATE up_next_step SET answer=${stored},answered_at=clock_timestamp(),
					answered_phase=${row.phase} WHERE plant_id=${cmd.actor.plantId}::uuid AND step_key=${stepKey}`);
					auditAnswer(cmd, stepKey, { answer: row.answer }, { answer: stored });
					return {
						value: done(null),
						after: stored === "declined" ? () => releaseUpNext(tx, cmd.actor.plantId) : undefined,
					};
				});
			});
		},
		async dismissPhaseReady(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.dismissPhaseReadyRequest, raw);
				return command(tx, context, "tasks.dismissPhaseReady", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const phase: PhaseNumber = input.input.phase;
					cmd.writes.push(sql`INSERT INTO up_next_plant(plant_id,releases,dismissed_phase,dismissed_at)
					SELECT pl.id,0,pl.phase,clock_timestamp() FROM plant pl WHERE pl.id=${cmd.actor.plantId}::uuid AND pl.phase=${phase}
					ON CONFLICT (plant_id) DO UPDATE SET dismissed_phase=excluded.dismissed_phase,dismissed_at=excluded.dismissed_at`);
					cmd.events.unshift({
						id: cmd.id,
						tenant_id: cmd.actor.plantId,
						actor_id: cmd.actor.accountId,
						actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
						action: "tasks.changed",
						kind: "edit",
						subject_type: "up_next_plant",
						subject_id: cmd.actor.plantId,
						before_value: null,
						after_value: { dismissedPhase: phase },
						metadata: { source: "person" },
					});
					return { value: c.phaseReadyDismissed.parse({ receiptId: cmd.id, phase }) };
				});
			});
		},
	};
}

function auditAnswer(
	cmd: Command,
	stepKey: string,
	before: Record<string, unknown>,
	after: Record<string, unknown>,
) {
	cmd.events.unshift({
		id: cmd.id,
		tenant_id: cmd.actor.plantId,
		actor_id: cmd.actor.accountId,
		actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
		action: "tasks.changed",
		kind: "edit",
		subject_type: "up_next_step",
		subject_id: cmd.actor.plantId,
		before_value: { stepKey, ...before },
		after_value: { stepKey, ...after },
		metadata: { source: "person" },
	});
}
