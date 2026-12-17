import { instant } from "@everyfield/contracts/common";
import { LENSES, lensKey, type LensKey } from "@everyfield/contracts/intelligence";
import { type CriterionStatus, PHASE_NAME, type PhaseNumber } from "@everyfield/contracts/phases";
import * as c from "@everyfield/contracts/tasks";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, seatHeld, type RequestActor } from "../access/session.ts";
import { actorToken } from "../operations/canonical.ts";
import { readCatalog } from "../phases/catalog.ts";
import { WEAK_RANK, weakLensesSql } from "../intelligence/views.ts";
import { readinessOf } from "../phases/readiness.ts";
import { corpusCtes } from "../wiki/corpus.ts";
import { CATALOG } from "./catalog.ts";
import {
	administers,
	auditRow,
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
import { STEPS, type StepRelease } from "./steps.ts";
import type { CorpusAccess } from "../wiki/corpus.ts";
import { plantAccess, stepTasks } from "./templates.ts";
import { assigneeFacts, auditCreated, checkAssignees, insertTasks } from "./writes.ts";

type Signs = Partial<Record<string, CriterionStatus>>;

const PHASE_OF: ReadonlyMap<string, number> = new Map(
	CATALOG.checklists.flatMap((k) => k.items.map((i) => [i.key, k.phase] as const)),
);
const ORDERED = [...STEPS.byKey.values()];
const WAITED_ON: ReadonlySet<string> = new Set(
	ORDERED.flatMap((s) => (s.release?.on === "step" ? [s.release.step] : [])),
);
export const stepsOfPhase = (phase: number) => ORDERED.filter((s) => PHASE_OF.get(s.key) === phase);
export const PLAN = JSON.stringify(
	ORDERED.flatMap((s, ord) => {
		const phase = PHASE_OF.get(s.key);
		const r = s.release;
		return phase === undefined
			? []
			: [
					{
						key: s.key,
						ord,
						phase,
						cause: r?.on ?? "phase",
						dep: r?.on === "step" ? r.step : null,
						sign: r?.on === "sign" ? r.sign : null,
						article: s.articleId,
						lenses: s.lenses ?? [],
					},
				];
	}),
);
const ARTICLES = JSON.stringify(ORDERED.map((s) => ({ key: s.key, article: s.articleId })));
const BEST = sql`best AS (SELECT DISTINCT ON (c.article_id) c.article_id,c.slug,c.title,c.source_kind,c.source_id,c.revision_id,c.phase
		FROM candidates c WHERE NOT c.hidden AND c.state='published' ORDER BY c.article_id,c.rank,c.accepted_at,c.source_id)`;
const sourcesJson = (
	articles: SQL,
) => sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('article_id',b.article_id,'slug',b.slug,
		'title',b.title,'source_kind',b.source_kind,'source_id',b.source_id,'org_name',o.name)),'[]')
		FROM best b LEFT JOIN organization o ON o.id=b.source_id WHERE EXISTS(SELECT FROM me) AND b.article_id IN (${articles}))`;
export const articleSources = (keys: SQL) => ({
	best: BEST,
	json: sourcesJson(sql`SELECT s.article FROM jsonb_to_recordset(${ARTICLES}::jsonb) s(key text,article uuid)
		JOIN ${keys} v ON v.step_key=s.key`),
});
function effectiveCtes(access: CorpusAccess): SQL {
	return sql`${corpusCtes(access, { kind: "current" })},
	plan AS (SELECT * FROM jsonb_to_recordset(${PLAN}::jsonb) s(key text,ord int,phase int,cause text,dep text,sign text,article uuid,
		lenses jsonb)),
	${BEST},
	lists AS (SELECT b.article_id,b.source_id,b.phase,r.steps FROM best b JOIN article_revision r ON r.id=b.revision_id
		AND r.tenant_id=b.source_id WHERE b.source_kind<>'global' AND r.steps IS NOT NULL),
	eff AS (SELECT DISTINCT ON (x.key) x.* FROM (
		SELECT s.key,s.ord::numeric AS ord,s.phase,s.cause,s.dep,s.sign,s.article,l.source_id AS org,
			(SELECT e FROM jsonb_array_elements(l.steps) e WHERE e->>'key'=s.key LIMIT 1) AS step,s.lenses
		FROM plan s LEFT JOIN lists l ON l.article_id=s.article
		WHERE l.article_id IS NULL OR l.steps @> jsonb_build_array(jsonb_build_object('key',s.key))
		UNION ALL
		SELECT e->>'key',coalesce((SELECT max(p.ord) FROM plan p WHERE p.article=l.article_id),1000000)+n/1000.0,
			coalesce((SELECT min(p.phase) FROM plan p WHERE p.article=l.article_id),l.phase),'phase',NULL,NULL,
			l.article_id,l.source_id,e,'[]'::jsonb
		FROM lists l CROSS JOIN LATERAL jsonb_array_elements(l.steps) WITH ORDINALITY x(e,n)
		WHERE NOT EXISTS(SELECT FROM plan p WHERE p.key=e->>'key')) x
		ORDER BY x.key,x.ord)`;
}

export const earlierPhases = (plant: SQL) => sql`(SELECT coalesce(array_agg(DISTINCT g.n ORDER BY g.n),'{}')
	FROM phase_transition t
	CROSS JOIN LATERAL generate_series(CASE t.kind WHEN 'initial_declaration' THEN 0 ELSE t.from_phase+1 END,t.to_phase-1) g(n)
	WHERE t.plant_id=${plant} AND t.kind IN ('initial_declaration','movement')
	AND NOT EXISTS(SELECT FROM phase_transition e WHERE e.plant_id=${plant} AND e.kind IN ('initial_declaration','movement')
		AND (e.to_phase=g.n OR (e.kind='movement' AND e.from_phase=g.n))))`;
export const openCatchUp = (plant: SQL, phases: SQL) => sql`SELECT s.key,s.ord,s.phase
	FROM jsonb_to_recordset(${PLAN}::jsonb) s(key text,ord int,phase int) WHERE s.phase=ANY(${phases}::int[])
	AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=${plant} AND t.step_key=s.key)
	AND NOT EXISTS(SELECT FROM up_next_step u WHERE u.plant_id=${plant} AND u.step_key=s.key)
	AND NOT EXISTS(SELECT FROM catch_up_step c WHERE c.plant_id=${plant} AND c.step_key=s.key)`;
const NOTICE_BODY = "A few suggested steps are ready in Up next. Add what fits.";
const NOTICES = JSON.stringify({
	many: { title: "New steps for {plant}", body: NOTICE_BODY },
	phase: { title: "New steps for {phase}", body: NOTICE_BODY },
	launch_sunday: { title: "New steps now that Launch Sunday is set", body: NOTICE_BODY },
	first_vision_meeting: { title: "New steps after your first Vision Meeting", body: NOTICE_BODY },
	step: { title: "New steps are ready", body: "Something you finished opened up a few new steps in Up next." },
	sign: { title: "New steps are ready", body: NOTICE_BODY },
} satisfies Record<StepRelease["on"] | "phase" | "many", { title: string; body: string }>);

const VISIBLE = sql`(u.phase<=pl.phase AND (u.answer IS NULL OR (u.answer='later'
	AND (u.answered_at<=clock_timestamp()-make_interval(days=>${c.LATER_DAYS}) OR u.answered_phase<>pl.phase))))`;
export const LAUNCH_WEEK_DAYS = 7;
export const LAUNCH_WEEK_STEPS: readonly string[] = [
	"final-reminder",
	"rest",
	...CATALOG.checklists.filter((k) => k.phase === 5).flatMap((k) => k.items.map((i) => i.key)),
];
const launchWeekDue = (
	plant: SQL,
) => sql`EXISTS(SELECT FROM launch l JOIN plant p ON p.id=l.plant_id WHERE l.plant_id=${plant}
	AND l.target_date IS NOT NULL AND l.target_date-(clock_timestamp() AT TIME ZONE p.timezone)::date<=${LAUNCH_WEEK_DAYS})`;
const releaseRow = z.object({ phase: z.number().int(), released: z.array(z.string()) });

export async function releaseUpNext(
	tx: Pick<Database, "execute">,
	plantId: string,
	trigger: { moved?: boolean; met?: readonly string[] } = {},
): Promise<{ phase: number; released: readonly string[] } | null> {
	const r = await tx.execute(sql`WITH pl AS MATERIALIZED (SELECT p.id,p.name,p.phase FROM plant p
		WHERE p.id=${plantId}::uuid FOR UPDATE),
	${effectiveCtes(plantAccess(plantId))},
	weak AS (SELECT w.* FROM pl, LATERAL ${weakLensesSql(sql`pl.id`, sql`pl.phase`)} w),
	known AS (SELECT u.step_key AS key,u.answer FROM up_next_step u WHERE u.plant_id=${plantId}::uuid),
	cand AS (SELECT s.key,s.ord,s.cause,(SELECT min(w.rank) FROM weak w WHERE s.lenses ? w.lens) AS rank FROM eff s JOIN pl ON s.phase=pl.phase
		WHERE NOT EXISTS(SELECT FROM known k WHERE k.key=s.key)
		AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=s.key)
		AND NOT EXISTS(SELECT FROM catch_up_step c WHERE c.plant_id=pl.id AND c.step_key=s.key)
		AND (s.key<>ALL(${sql.param([...LAUNCH_WEEK_STEPS])}::text[]) OR ${launchWeekDue(sql`pl.id`)})
		AND CASE s.cause WHEN 'phase' THEN true
			WHEN 'launch_sunday' THEN EXISTS(SELECT FROM launch l WHERE l.plant_id=pl.id AND l.target_date IS NOT NULL)
			WHEN 'first_vision_meeting' THEN EXISTS(SELECT FROM meeting m WHERE m.plant_id=pl.id AND m.type='vision_meeting'
				AND m.finalized_at IS NOT NULL AND m.retired_at IS NULL)
			WHEN 'step' THEN EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=s.dep AND t.deleted_at IS NULL
				AND t.status='complete') OR EXISTS(SELECT FROM known k WHERE k.key=s.dep AND k.answer='declined')
			WHEN 'sign' THEN coalesce(s.sign=ANY(${trigger.met ? sql.param([...trigger.met]) : null}::text[]),false)
			ELSE false END),
	room AS (SELECT greatest(0,${c.UP_NEXT_WEEKLY}-CASE WHEN ${trigger.moved ?? false}
		THEN (SELECT count(*) FROM up_next_step u, pl WHERE u.plant_id=pl.id AND u.phase=pl.phase AND ${VISIBLE}
			AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key))
		ELSE (SELECT count(*) FROM up_next_step u WHERE u.plant_id=${plantId}::uuid
			AND u.released_at>clock_timestamp()-interval '7 days') END)::int AS n),
	take AS (SELECT * FROM cand ORDER BY rank NULLS LAST,ord LIMIT (SELECT n FROM room)),
	num AS (INSERT INTO up_next_plant(plant_id,releases) SELECT ${plantId}::uuid,1 WHERE EXISTS(SELECT FROM take)
		ON CONFLICT (plant_id) DO UPDATE SET releases=up_next_plant.releases+1 RETURNING releases),
	ins AS (INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at)
		SELECT pl.id,t.key,pl.phase,t.cause,num.releases,${trigger.moved ?? false},clock_timestamp() FROM take t,pl,num
		RETURNING step_key)
	SELECT pl.phase,coalesce((SELECT jsonb_agg(step_key) FROM ins),'[]') AS released
	FROM pl`);
	return r.rows[0] ? releaseRow.parse(r.rows[0]) : null;
}

export async function notifyUpNext(db: Pick<Database, "execute">, limit = 50): Promise<number> {
	const names = JSON.stringify({ ...PHASE_NAME });
	const r = await db.execute(sql`WITH due AS MATERIALIZED (SELECT u.plant_id,u.notified,u.releases FROM up_next_plant u
		WHERE u.releases>u.notified ORDER BY u.plant_id LIMIT ${limit} FOR UPDATE SKIP LOCKED),
	rel AS (SELECT s.plant_id,s.release_number AS num,min(s.phase) AS phase,
		CASE WHEN count(DISTINCT s.cause)>1 THEN 'many' ELSE min(s.cause) END AS k
		FROM due d JOIN up_next_step s ON s.plant_id=d.plant_id AND s.release_number>d.notified
		AND s.release_number<=d.releases GROUP BY s.plant_id,s.release_number),
	told AS (INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,
		title,safe_body,eligible_at,created_at)
		SELECT gen_random_uuid(),pl.id,s.account_id,'task','up_next',pl.id||'/up_next/'||pl.id||'/'||r.num||'/release',
		pl.id,r.num,replace(replace(${NOTICES}::jsonb->r.k->>'title','{plant}',pl.name),'{phase}',
			coalesce(${names}::jsonb->>r.phase::text,'Phase '||r.phase)),
		${NOTICES}::jsonb->r.k->>'body',clock_timestamp(),clock_timestamp()
		FROM rel r JOIN plant pl ON pl.id=r.plant_id
		JOIN (SELECT DISTINCT s.plant_id,s.account_id FROM seat s WHERE s.role IN ('owner','admin') AND ${seatHeld("s")}) s
			ON s.plant_id=r.plant_id
		WHERE coalesce((SELECT np.enabled FROM notification_preference np WHERE np.account_id=s.account_id
			AND np.category='up_next' AND np.channel='in_app'),true)
		ON CONFLICT (recipient_id,logical_key) DO NOTHING RETURNING id),
	done AS (UPDATE up_next_plant u SET notified=d.releases FROM due d WHERE u.plant_id=d.plant_id)
	SELECT (SELECT count(*) FROM told)::int AS told`);
	return z.object({ told: z.number().int() }).parse(r.rows[0]).told;
}

export function releaseAfter(
	tx: Pick<Database, "execute">,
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

async function sweepPlant(tx: Pick<Database, "execute">, plantId: string) {
	const { captureFacts } = await import("../intelligence/facts.ts");
	const signs: Signs = (await captureFacts(tx, plantId, null))?.criteria ?? {};
	const met = Object.entries(signs).flatMap(([key, status]) => (status === "met" ? [key] : []));
	const done = await releaseUpNext(tx, plantId, { met });
	if (!done) return;
	const current = (await readCatalog()).phases[done.phase];
	const changed = current !== undefined && readinessOf(current, signs).verdict !== "ready";
	await tx.execute(sql`INSERT INTO up_next_plant(plant_id,releases,swept_at) VALUES (${plantId}::uuid,0,clock_timestamp())
	ON CONFLICT (plant_id) DO UPDATE SET swept_at=excluded.swept_at,
	dismissed_phase=CASE WHEN ${changed} AND up_next_plant.dismissed_phase=${done.phase} THEN NULL
		ELSE up_next_plant.dismissed_phase END,
	dismissed_at=CASE WHEN ${changed} AND up_next_plant.dismissed_phase=${done.phase} THEN NULL
		ELSE up_next_plant.dismissed_at END`);
}

export async function sweepUpNext(db: Database, limit = 25): Promise<number> {
	const due = await db.execute(sql`SELECT p.id FROM plant p LEFT JOIN up_next_plant u ON u.plant_id=p.id
	WHERE p.onboarding_completed_at IS NOT NULL AND (u.swept_at IS NULL OR u.swept_at<=clock_timestamp()-interval '1 day')
	ORDER BY u.swept_at NULLS FIRST, p.id LIMIT ${limit}`);
	const ids = z.array(z.object({ id: z.uuid() })).parse(due.rows);
	for (const { id } of ids) await db.transaction((tx) => sweepPlant(tx, id));
	return ids.length;
}

const readRow = z.object({
	live: z.boolean(),
	name: z.string().nullable(),
	phase: z.number().int().nullable(),
	visible: z
		.array(
			z.object({
				key: z.string(),
				article: z.uuid(),
				phase: z.number().int(),
				lenses: z.array(lensKey),
				step: c.listedStep.nullable(),
			}),
		)
		.nullable(),
	weak: z.partialRecord(lensKey, z.literal([WEAK_RANK.attention, WEAK_RANK.watch])).nullable(),
	saved: z.array(z.object({ key: z.string(), article: z.uuid(), step: c.listedStep.nullable() })).nullable(),
	recent: z.number().int().nullable(),
	moved: z.boolean().nullable(),
	dismissed: z.number().int().nullable(),
	articles: z.array(z.unknown()),
	earlier: z.array(z.number().int()).nullable(),
	catch_up_open: z.boolean().nullable(),
	catch_up_dismissed: z.boolean().nullable(),
});
export const sourceRow = z.object({
	article_id: z.uuid(),
	slug: z.string(),
	title: z.string(),
	source_kind: z.string(),
	source_id: z.uuid(),
	org_name: z.string().nullable(),
});

type CriteriaReader = (db: Pick<Database, "execute">, authority: RequestActor) => Promise<Signs | null>;

export function createUpNextReader(config: { criteria: CriteriaReader }) {
	return {
		async readUpNext(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return readReply(async () => {
				const viewer = readerOf(authority);
				if (!administers(viewer)) deny("unavailable");
				parse(c.readUpNextRequest, raw);
				const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
				const r = await db.execute(sql`WITH ${effectiveCtes({ authority, owner: viewer.owner })},
	g AS (SELECT ${live} AS live),
	pl AS (SELECT p.id,p.name,p.phase FROM plant p,g WHERE g.live AND p.id=${viewer.plantId}::uuid),
	weak AS (SELECT w.* FROM pl, LATERAL ${weakLensesSql(sql`pl.id`, sql`pl.phase`)} w),
	vis AS (SELECT e.key,e.ord,e.article,e.phase,e.lenses,e.step FROM up_next_step u JOIN pl ON u.plant_id=pl.id
		JOIN eff e ON e.key=u.step_key WHERE ${VISIBLE}
		AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key)),
	saved AS (SELECT e.key,e.ord,e.article,e.step FROM up_next_step u JOIN pl ON u.plant_id=pl.id
		JOIN eff e ON e.key=u.step_key WHERE u.answer='later' AND u.phase<=pl.phase AND NOT ${VISIBLE}
		AND NOT EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key)),
	ear AS (SELECT ${earlierPhases(sql`pl.id`)} AS phases FROM pl)
	SELECT g.live, pl.name, pl.phase,
	(SELECT jsonb_agg(jsonb_build_object('key',v.key,'article',v.article,'phase',v.phase,'lenses',v.lenses,'step',v.step)
		ORDER BY v.ord) FROM vis v) AS visible,
	(SELECT jsonb_object_agg(w.lens,w.rank) FROM weak w) AS weak,
	(SELECT jsonb_agg(jsonb_build_object('key',v.key,'article',v.article,'step',v.step) ORDER BY v.ord) FROM saved v) AS saved,
	(SELECT count(*)::int FROM up_next_step u WHERE u.plant_id=pl.id
		AND u.released_at>clock_timestamp()-interval '7 days') AS recent,
	(SELECT bool_and(u.after_move AND u.phase=pl.phase) OR
		(SELECT max(t.recorded_at) FROM phase_transition t WHERE t.plant_id=pl.id
			AND t.kind='movement' AND t.to_phase=pl.phase) > max(u.released_at)
		FROM up_next_step u WHERE u.plant_id=pl.id
		AND u.release_number=up.releases) AS moved,
	up.dismissed_phase AS dismissed,
	${sourcesJson(sql`SELECT v.article FROM vis v UNION SELECT v.article FROM saved v`)} AS articles,
	ear.phases AS earlier,
	EXISTS(${openCatchUp(sql`pl.id`, sql`ear.phases`)}) AS catch_up_open,
	up.catch_up_dismissed_at IS NOT NULL AS catch_up_dismissed
	FROM g LEFT JOIN pl ON true LEFT JOIN ear ON true LEFT JOIN up_next_plant up ON up.plant_id=pl.id`);
				const row = readRow.parse(r.rows[0]);
				if (!row.live || row.phase === null || row.name === null) deny("unavailable");
				const phase = row.phase;
				const listed = <T extends { key: string; article: string; step: c.ListedStep | null }>(v: T) => {
					const s = v.step ?? STEPS.byKey.get(v.key);
					return s ? [{ ...v, title: s.title, reason: s.reason, articleId: v.article }] : [];
				};
				const open = (row.visible ?? []).flatMap(listed);
				const weak = row.weak ?? {};
				const findingOf = (lenses: readonly LensKey[] = []): c.UpNextFinding | null => {
					const lens = lenses.filter((l) => l in weak).sort((a, b) => (weak[a] ?? 0) - (weak[b] ?? 0))[0];
					if (!lens) return null;
					const label = LENSES.find((l) => l.key === lens)?.label ?? lens;
					return { lens, label, standing: weak[lens] === WEAK_RANK.attention ? "attention" : "watch" };
				};
				const inPhase = open.filter((s) => s.phase === phase).map((s) => ({ s, finding: findingOf(s.lenses) }));
				const steps = [
					...inPhase.filter((x) => x.finding?.standing === "attention"),
					...inPhase.filter((x) => x.finding?.standing === "watch"),
					...inPhase.filter((x) => !x.finding),
					...open.filter((s) => s.phase !== phase).map((s) => ({ s, finding: null })),
				];
				const articles = sourcesOf(z.array(sourceRow).parse(row.articles));
				const saved = (row.saved ?? []).flatMap(listed);
				const stepOut = (
					s: { key: string; title: string; reason: string; articleId: string },
					finding: c.UpNextFinding | null,
				) => ({
					key: s.key,
					title: s.title,
					reason: s.reason,
					article: articles.get(s.articleId) ?? null,
					finding,
				});
				const catalog = await readCatalog();
				const current = catalog.phases[phase] ?? deny("unavailable");
				const next = catalog.phases[phase + 1];
				const criteria = await config.criteria(db, authority);
				const isReady =
					next !== undefined &&
					row.dismissed !== phase &&
					criteria !== null &&
					readinessOf(current, criteria).verdict === "ready";
				return c.upNext.parse({
					plantName: row.name,
					phase: { phase, name: current.name },
					steps: steps.map(({ s, finding }) => stepOut(s, finding)),
					later: saved.length,
					saved: saved.map((s) => stepOut(s, null)),
					handled: steps.length === 0 && (row.recent ?? 0) > 0,
					moved: Boolean(row.moved) && steps.length > 0,
					ready: isReady && next ? { next: { phase: next.phase, name: next.name } } : null,
					catchUp: row.earlier?.length ? { intro: !row.catch_up_dismissed && Boolean(row.catch_up_open) } : null,
				});
			});
		},
	};
}

export const phaseRefOf = (catalog: Awaited<ReturnType<typeof readCatalog>>, phase: number) => {
	const found = catalog.phases[phase] ?? deny("unavailable");
	return { phase: found.phase, name: found.name };
};

export function sourcesOf(found: z.infer<typeof sourceRow>[]) {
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
	saved: z.boolean(),
	in_tasks: z.boolean(),
	phase: z.number().int(),
	assignee: z.unknown(),
	listed: z.object({ org: z.uuid().nullable(), step: c.listedStep.nullable() }).nullable(),
});

export function upNextWriter() {
	return {
		async answerUpNext(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.answerUpNextRequest, raw);
				return command(tx, context, "tasks.answerUpNext", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const { stepKey, answer } = input.input;
					const added = answer === "restore" ? await lockAdded(tx, cmd.actor.plantId, stepKey) : [];
					const taken = added.length ? (untouched(added) ?? deny("conflict")) : null;
					const r = await tx.execute(sql`WITH ${effectiveCtes(plantAccess(cmd.actor.plantId))}
	SELECT u.answer, ${VISIBLE} AS visible, (u.answer IS NOT DISTINCT FROM 'later' AND u.phase<=pl.phase) AS saved, pl.phase,
	EXISTS(SELECT FROM task t WHERE t.plant_id=pl.id AND t.step_key=u.step_key) AS in_tasks,
	${assigneeFacts(cmd.actor.plantId, [cmd.actor.accountId])} AS assignee,
	(SELECT jsonb_build_object('org',e.org,'step',e.step) FROM eff e WHERE e.key=u.step_key) AS listed
	FROM up_next_step u JOIN plant pl ON pl.id=u.plant_id
	WHERE u.plant_id=${cmd.actor.plantId}::uuid AND u.step_key=${stepKey}`);
					const row = r.rows[0] ? answerRow.parse(r.rows[0]) : deny("conflict");
					const done = (task: unknown) => c.upNextAnswered.parse({ receiptId: cmd.id, stepKey, answer, task });
					if (taken) {
						const [task] = taken;
						const at = new Date();
						cmd.writes.push(sql`UPDATE task SET deleted_at=${at.toISOString()}::timestamptz,revision=revision+1,
						step_key=NULL,step_organization_id=NULL WHERE plant_id=${cmd.actor.plantId}::uuid
						AND (id=${task.id}::uuid OR parent_id=${task.id}::uuid)`);
						auditAnswer(cmd, stepKey, { answer: "add", taskId: task.id }, { answer: row.answer });
						for (const k of taken)
							auditRow(cmd, {
								taskId: k.id,
								action: "tasks.changed",
								kind: "remove",
								before: { deleted_at: null },
								after: { deleted_at: at.toISOString() },
								beforeRevision: "1",
								afterRevision: "2",
							});
						return { value: done(null) };
					}
					if (row.in_tasks) deny("conflict");
					if (answer === "restore") {
						if (row.answer === null) deny("conflict");
						cmd.writes.push(sql`UPDATE up_next_step SET answer=NULL,answered_at=NULL,answered_phase=NULL
						WHERE plant_id=${cmd.actor.plantId}::uuid AND step_key=${stepKey}`);
						auditAnswer(cmd, stepKey, { answer: row.answer }, { answer: null });
						return { value: done(null) };
					}
					if (!row.listed || !(row.visible || (answer === "add" && row.saved))) deny("conflict");
					if (answer === "add") {
						const step = row.listed.step ?? STEPS.byKey.get(stepKey) ?? deny("conflict");
						const [assignee] = checkAssignees(row.assignee, false);
						if (!assignee) deny("unavailable");
						const rows = stepTasks(cmd.actor.zone, step, {
							category: "general",
							priority: "medium",
							assignees: [assignee],
						});
						cmd.writes.push(
							...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows, {
								stepOrganizationId: row.listed.org,
							}),
						);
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

const addedRow = z.object({
	id: z.uuid(),
	parent_id: z.uuid().nullable(),
	revision: z.coerce.string(),
	status: z.string(),
	deleted_at: z.unknown(),
	created_at: z.coerce.date(),
	waited_on: z.boolean(),
});
type AddedRow = z.infer<typeof addedRow>;

async function lockAdded(tx: Tx, plantId: string, stepKey: string) {
	const r = await tx.execute(sql`SELECT t.id,t.parent_id,t.revision,t.status,t.deleted_at,t.created_at,
	EXISTS(SELECT FROM task o WHERE o.plant_id=t.plant_id AND t.id=ANY(o.prerequisite_ids) AND o.deleted_at IS NULL) AS waited_on
	FROM task t WHERE t.plant_id=${plantId}::uuid AND (t.step_key=${stepKey} OR t.parent_id IN
		(SELECT s.id FROM task s WHERE s.plant_id=${plantId}::uuid AND s.step_key=${stepKey}))
	ORDER BY t.parent_id NULLS FIRST,t.created_at FOR UPDATE OF t`);
	return z.array(addedRow).parse(r.rows);
}

const ADD_SPAN_MS = 1000;
function untouched(rows: readonly AddedRow[]): readonly [AddedRow, ...AddedRow[]] | null {
	const [task, ...rest] = rows;
	if (!task || task.parent_id !== null || rest.some((k) => k.parent_id !== task.id)) return null;
	const fresh = (k: AddedRow) =>
		k.revision === "1" && k.status === "not_started" && k.deleted_at === null && !k.waited_on;
	const madeByAdd = (k: AddedRow) => k.created_at.getTime() - task.created_at.getTime() <= ADD_SPAN_MS;
	return rows.every(fresh) && rest.every(madeByAdd) ? [task, ...rest] : null;
}

function auditAnswer(cmd: Command, stepKey: string, before: Record<string, unknown>, after: Record<string, unknown>) {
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
