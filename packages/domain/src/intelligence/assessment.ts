import { instant, type Clock } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/intelligence";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL, type SqlLiteral } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { Catalog } from "@everyfield/contracts/phases";
import { liveRead, type RequestActor } from "../access/session.ts";
import { plantViewer } from "../documents/access.ts";
import { queueJobsFor } from "../jobs/queue.ts";
import { readCatalog } from "../phases/catalog.ts";
import { checkDraft } from "./checks.ts";
import { sectionsOf, textHash } from "./retrieval.ts";
import {
	concernOf,
	concernsSql,
	criteriaOf,
	lensesOf,
	storedConcern,
	focusOf,
	followUpsCell,
	ratesOf,
	trendCells,
	trendCellsSql,
	trendOf,
} from "./views.ts";
import { defineRefusals, type Deny } from "../operations/refusals.ts";

export type DraftCall = { input: c.ModelInput; feedback: c.Violation[]; ordinal: number; maxOutputTokens: number };
export type DraftReply = { output: unknown; usage: { inputTokens: number; outputTokens: number } };
export interface Drafter {
	readonly id: string;
	draft(call: DraftCall, signal: AbortSignal): Promise<DraftReply>;
}
export class ProviderBusy extends Error {
	readonly status: number;
	readonly retryAfterMs: number | null;
	constructor(status: number, retryAfterMs: number | null = null) {
		super(`provider_busy_${status}`);
		this.status = status;
		this.retryAfterMs = retryAfterMs;
	}
}

export class ModelUnavailable extends Error {
	constructor() {
		super("model_unavailable");
	}
}

const refusals = defineRefusals(c.assessmentError);
const deny: Deny<typeof c.assessmentError> = refusals.deny;
const { settle } = refusals;
function scopeOf(authority: RequestActor) {
	const viewer = plantViewer(authority);
	if (!viewer || viewer.access.role === "member") deny("access_denied");
	return { me: viewer.accountId, plant: viewer.plantId, ok: liveRead(viewer.access, true) };
}
export const iso = <VName extends string>(v: SqlLiteral<VName>) =>
	sql`to_char(${sql.raw(v)} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

const inputBound = (call: Omit<DraftCall, "maxOutputTokens">) =>
	Buffer.byteLength(JSON.stringify({ input: call.input, feedback: call.feedback })) + 512;
const OUTPUT_PER_CALL = 3000;

export type StoredDraft = { ordinal: number; attempts: number; output: unknown; violations: c.Violation[] };
export type Usage = { attempts: number; inputTokens: number; outputTokens: number };
export type DraftProgress = { drafts: StoredDraft[]; usage: Usage; pendingAttempts: number };
export const NO_PROGRESS: DraftProgress = {
	drafts: [],
	usage: { attempts: 0, inputTokens: 0, outputTokens: 0 },
	pendingAttempts: 0,
};
export type Drafted = { progress: DraftProgress; retryAfterMs: number | null } & (
	| { published: c.DraftOutput; reason: null }
	| {
			published: null;
			reason: "invalid_drafts" | "attempts" | "budget" | "busy" | "model_unavailable" | "deadline" | "lost_claim";
	  }
);

export async function draftWithin(
	drafter: Drafter,
	input: c.ModelInput,
	from: DraftProgress = NO_PROGRESS,
	reserve: (progress: DraftProgress) => Promise<boolean> = async () => true,
	leftMs: () => number = () => c.ASSESSMENT_BUDGET.callMs,
): Promise<Drafted> {
	const B = c.ASSESSMENT_BUDGET;
	let p: DraftProgress = { ...from, usage: { ...from.usage }, drafts: [...from.drafts] };
	const stop = (reason: NonNullable<Drafted["reason"]>, retryAfterMs: number | null = null): Drafted => ({
		progress: p,
		published: null,
		reason,
		retryAfterMs,
	});
	while (p.drafts.length < B.drafts) {
		const ordinal = p.drafts.length + 1;
		const feedback = p.drafts.at(-1)?.violations ?? [];
		let reply: DraftReply | null = null;
		while (!reply) {
			if (p.pendingAttempts >= B.attemptsPerDraft) return stop("attempts");
			if (leftMs() <= 0) return stop("deadline");
			const bound = inputBound({ input, feedback, ordinal });
			const outputLeft = B.outputTokens - p.usage.outputTokens;
			if (p.usage.inputTokens + bound > B.inputTokens || outputLeft <= 0) return stop("budget");
			const allowance = Math.min(OUTPUT_PER_CALL, outputLeft);
			const unsent = p;
			const before = p.usage;
			p = {
				...p,
				pendingAttempts: p.pendingAttempts + 1,
				usage: {
					attempts: before.attempts + 1,
					inputTokens: before.inputTokens + bound,
					outputTokens: before.outputTokens + allowance,
				},
			};
			if (!(await reserve(p))) return stop("lost_claim");
			const left = leftMs();
			if (left <= 0) {
				p = unsent;
				return stop("deadline");
			}
			try {
				reply = await drafter.draft(
					{ input, feedback, ordinal, maxOutputTokens: allowance },
					AbortSignal.timeout(Math.min(left, B.callMs)),
				);
				p = {
					...p,
					usage: {
						attempts: p.usage.attempts,
						inputTokens: before.inputTokens + Math.max(0, Math.round(reply.usage.inputTokens)),
						outputTokens: before.outputTokens + Math.max(0, Math.round(reply.usage.outputTokens)),
					},
				};
			} catch (error) {
				if (error instanceof ProviderBusy) return stop("busy", error.retryAfterMs);
				if (error instanceof ModelUnavailable) return stop("model_unavailable");
			}
		}
		const violations = checkDraft(reply.output, input);
		p = {
			...p,
			pendingAttempts: 0,
			drafts: [...p.drafts, { ordinal, attempts: p.pendingAttempts, output: reply.output, violations }],
		};
		if (!violations.length)
			return { progress: p, published: c.draftOutput.parse(reply.output), reason: null, retryAfterMs: null };
	}
	return stop("invalid_drafts");
}

export function publication(draft: c.DraftOutput, input: c.ModelInput) {
	const facts = new Map(input.facts.map((f) => [f.key, f]));
	const passages = new Map(input.passages.map((p) => [p.key, p]));
	const keys = new Set([draft.focus, ...draft.supporting, ...draft.positives].flatMap((p) => p.citations));
	const citations = Object.fromEntries(
		[...keys].map((k) => {
			const p = passages.get(k);
			if (p) return [k, { kind: "passage", ...p }];
			const f = facts.get(k);
			if (!f) throw new Error(`the draft cites an unknown fact: ${k}`);
			return [k, { kind: "fact", key: k, label: f.label, value: f.value }];
		}),
	);
	return { draft, citations };
}
export function insightsOf(draft: c.DraftOutput) {
	const points = [
		{ role: "focus" as const, p: draft.focus },
		...draft.supporting.map((p) => ({ role: "supporting" as const, p })),
		...draft.positives.map((p) => ({ role: "positive" as const, p })),
	];
	return points.map(({ role, p }, ordinal) => ({ ordinal, role, severity: c.SEVERITY[p.urgency], title: p.title }));
}

export const heldSql = (plant: SQL) => sql`(SELECT count(*)=${c.HELD_AFTER_FAILURES}::int
	AND coalesce(bool_and(x.outcome IN ('failed','degraded') AND x.demand<>'manual'),false) AS held
	FROM (SELECT r.outcome,r.demand FROM assessment_run r WHERE r.plant_id=${plant}
		AND r.outcome NOT IN ('superseded','pending','deferred') ORDER BY r.captured_at DESC,r.id DESC
		LIMIT ${c.HELD_AFTER_FAILURES}::int) x)`;
export const plantHidden = (plant: SQL) => sql`EXISTS(SELECT FROM lifecycle_witness w WHERE w.opaque_subject_id=${plant}
	AND w.kind='plant' AND w.state <> 'cancelled')`;
const openJob = (plant: SQL) => sql`EXISTS(SELECT FROM job j WHERE j.kind='assessment' AND j.subject_record_id=${plant}
	AND j.state IN ('ready','claimed','retry_wait'))`;

function newestOf(r: z.infer<typeof readRow>): c.NewestRun | null {
	const n = r.newest && r.newest.newer ? r.newest : null;
	if (r.open)
		return {
			state: n?.outcome === "deferred" ? "deferred" : "preparing",
			retryAt: n?.outcome === "deferred" ? n.retryAt : null,
			grounding: n?.grounding ?? null,
			cause: null,
		};
	if (n && (n.outcome === "failed" || n.outcome === "degraded"))
		return {
			state: r.held ? "needs_review" : "failed",
			retryAt: null,
			grounding: n.grounding,
			cause: c.OWNER_FAILURE[causeOrGuidance(n.reason)],
		};
	return null;
}

export function createAssessments(config: { clock?: Clock } = {}) {
	const now = () =>
		config.clock ? sql`${new Date(config.clock.now()).toISOString()}::timestamptz` : sql`clock_timestamp()`;
	const publishedJson = () => sql`json_build_object('runId',cur.id,'asOf',${iso("cur.as_of")},'phase',cur.phase,
		'rubricVersion',cur.rubric_version,'release',cur.reference_release,'activation',cur.reference_activation,
		'result',cur.result,'delta',cur.delta||jsonb_build_object('previousMeasuredOn',
			((cur.delta->>'previousAsOf')::timestamptz AT TIME ZONE x.timezone)::date::text),
		'measuredOn',coalesce(cur.facts->>'today',(cur.as_of AT TIME ZONE x.timezone)::date::text),'daysToLaunch',cur.facts->'launch'->'daysToLaunch',
		'ageDays',((${now()} AT TIME ZONE x.timezone)::date-(cur.as_of AT TIME ZONE x.timezone)::date),
		'insights',(SELECT coalesce(json_agg(json_build_object('role',i.role,'title',i.title,'severity',i.severity)
			ORDER BY array_position(ARRAY['high','medium','low','info'],i.severity),i.ordinal),'[]'::json)
			FROM assessment_insight i WHERE i.run_id=cur.id),
		'facts',cur.facts,'concerns',${concernsSql("cur")})`;
	return {
		async requestRefresh(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.requestRefreshRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const s = scopeOf(authority);
				const id = q.data.requestId;
				const { rows } =
					await db.execute(sql`WITH gate AS (SELECT ${s.ok} AND NOT ${plantHidden(sql`${s.plant}::uuid`)} AS ok),
j AS (${queueJobsFor(sql`WHERE (SELECT ok FROM gate)`, {
						kind: "assessment",
						tenant: sql`${s.plant}::uuid`,
						subject: sql`${s.plant}::uuid`,
						key: sql`${"manual/" + id}::text`,
						eligibleAt: now(),
						maxAttempts: 10,
						conflict: "skip",
						returning: true,
					})}),
a AS (INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,event_key,request_key,metadata)
	SELECT ${s.plant}::uuid,${s.me}::uuid,'intelligence.refresh_requested','create','plant',${s.plant}::uuid,
		${"assessment-refresh:" + id},${id},jsonb_build_object('requestId',${id}::text) FROM j RETURNING 1)
SELECT (SELECT ok FROM gate) AS ok`);
				if (!z.object({ ok: z.boolean() }).parse(rows[0]).ok) deny("access_denied");
				return { requestId: id, state: "preparing" } satisfies z.output<typeof c.refreshReceipt>;
			});
		},

		async readAssessment(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return settle(async () => {
				if (!c.readAssessmentRequest.safeParse(raw).success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
x AS (SELECT pl.id,pl.timezone,pl.phase FROM plant pl WHERE pl.id=${s.plant}::uuid AND (SELECT ok FROM gate)),
cur AS (SELECT r.* FROM assessment_run r JOIN x ON x.id=r.plant_id WHERE r.outcome='published'
	ORDER BY r.available_at DESC,r.id DESC LIMIT 1),
nw AS (SELECT r.* FROM assessment_run r JOIN x ON x.id=r.plant_id WHERE r.outcome<>'superseded'
	ORDER BY r.captured_at DESC,r.id DESC LIMIT 1)
SELECT (SELECT ok FROM gate) AS ok,
	(SELECT ${publishedJson()} FROM cur,x) AS current,
	(SELECT x.phase FROM x) AS current_phase,
	EXISTS(SELECT FROM assessment_seen v JOIN cur ON cur.id=v.run_id WHERE v.account_id=${s.me}::uuid) AS seen,
	(SELECT coalesce(json_agg(json_build_object('ordinal',f.ordinal,'rating',f.rating,'comment',f.comment,
		'recordedAt',${iso("f.recorded_at")}) ORDER BY f.ordinal),'[]'::json)
		FROM assessment_feedback f JOIN cur ON cur.id=f.run_id WHERE f.account_id=${s.me}::uuid) AS feedback,
	(SELECT json_build_object('outcome',nw.outcome,'reason',nw.reason,'grounding',nw.grounding,'retryAt',${iso("nw.retry_at")},
		'newer',NOT EXISTS(SELECT FROM cur WHERE cur.captured_at>=nw.captured_at)) FROM nw) AS newest,
	(SELECT ${openJob(sql`x.id`)} FROM x) AS open,
	(SELECT h.held FROM x, LATERAL ${heldSql(sql`x.id`)} h) AS held`);
				const r = readRow.parse(rows[0]);
				if (!r.ok || r.current_phase === null) deny("access_denied");
				const current = r.current ? present(r.current, await readCatalog()) : null;
				return {
					current,
					newest: newestOf(r),
					currentPhase: r.current_phase,
					seen: r.seen,
					feedback: r.feedback,
				} satisfies z.output<typeof c.assessmentView>;
			});
		},

		async readRun(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.readAssessmentRunRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
x AS (SELECT pl.id,pl.timezone FROM plant pl WHERE pl.id=${s.plant}::uuid AND (SELECT ok FROM gate)),
cur AS (SELECT r.* FROM assessment_run r JOIN x ON x.id=r.plant_id WHERE r.outcome='published' AND r.id=${q.data.runId}::uuid)
SELECT (SELECT ok FROM gate) AS ok,(SELECT ${publishedJson()} FROM cur,x) AS run`);
				const r = z.object({ ok: z.boolean(), run: storedCurrent.nullable() }).parse(rows[0]);
				if (!r.ok) deny("access_denied");
				if (!r.run) deny("not_found");
				return present(r.run, await readCatalog());
			});
		},

		async readOwnFeedback(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return settle(async () => {
				if (!c.readOwnFeedbackRequest.safeParse(raw).success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
f AS (SELECT f.*,i.title,r.available_at,coalesce(r.facts->>'today',(r.as_of AT TIME ZONE pl.timezone)::date::text) AS measured_on
	FROM assessment_feedback f JOIN assessment_run r ON r.id=f.run_id AND r.plant_id=f.plant_id AND r.outcome='published'
	JOIN assessment_insight i ON i.run_id=f.run_id AND i.ordinal=f.ordinal JOIN plant pl ON pl.id=r.plant_id
	WHERE f.plant_id=${s.plant}::uuid AND f.account_id=${s.me}::uuid AND (SELECT ok FROM gate)
	ORDER BY r.available_at DESC,r.id DESC,f.ordinal LIMIT ${c.OWN_FEEDBACK_MAX}::int)
SELECT (SELECT ok FROM gate) AS ok,(SELECT coalesce(json_agg(json_build_object('runId',f.run_id,'measuredOn',f.measured_on,
	'title',f.title,'ordinal',f.ordinal,'rating',f.rating,'comment',f.comment,'recordedAt',${iso("f.recorded_at")})
	ORDER BY f.available_at DESC,f.run_id DESC,f.ordinal),'[]'::json) FROM f) AS feedback,
	(SELECT timezone FROM plant WHERE id=${s.plant}::uuid AND (SELECT ok FROM gate)) AS timezone`);
				const r = z
					.object({ ok: z.boolean(), feedback: z.array(z.unknown()), timezone: z.string().nullable() })
					.parse(rows[0]);
				if (!r.ok) deny("access_denied");
				return c.ratedFindings.parse({ timeZone: r.timezone, findings: r.feedback });
			});
		},

		async markAssessmentSeen(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.markSeenRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } =
					await db.execute(sql`WITH gate AS (SELECT ${s.ok} AND NOT ${plantHidden(sql`${s.plant}::uuid`)} AS ok),
r AS (SELECT r.id FROM assessment_run r WHERE r.id=${q.data.runId}::uuid AND r.plant_id=${s.plant}::uuid
	AND r.outcome='published' AND (SELECT ok FROM gate)),
v AS (INSERT INTO assessment_seen(run_id,account_id,plant_id,seen_at) SELECT r.id,${s.me}::uuid,${s.plant}::uuid,${now()}
	FROM r ON CONFLICT DO NOTHING RETURNING run_id),
x AS (INSERT INTO assessment_release(run_id,plant_id,released_at,cause) SELECT v.run_id,${s.plant}::uuid,${now()},'opened'
	FROM v ON CONFLICT DO NOTHING RETURNING run_id),
a AS (INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,event_key,metadata)
	SELECT ${s.plant}::uuid,${s.me}::uuid,'intelligence.assessment_opened','create','plant',${s.plant}::uuid,
		'assessment-opened:'||v.run_id||':'||${s.me}::text,jsonb_build_object('runId',v.run_id) FROM v RETURNING 1)
SELECT (SELECT ok FROM gate) AS ok,EXISTS(SELECT FROM r) AS found,EXISTS(SELECT FROM v) AS recorded`);
				const r = z.object({ ok: z.boolean(), found: z.boolean(), recorded: z.boolean() }).parse(rows[0]);
				if (!r.ok) deny("access_denied");
				if (!r.found) deny("not_found");
				return { outcome: r.recorded ? "recorded" : "already_seen" } satisfies z.output<typeof c.seenReceipt>;
			});
		},

		async submitFeedback(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.submitFeedbackRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const s = scopeOf(authority);
				const { runId, ordinal, rating } = q.data;
				const comment = q.data.comment.trim() || null;
				const me = sql`${s.me}::uuid`;
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
i AS (SELECT i.run_id,i.ordinal,r.rubric_version FROM assessment_insight i JOIN assessment_run r ON r.id=i.run_id
	AND r.plant_id=i.plant_id WHERE i.run_id=${runId}::uuid AND i.ordinal=${ordinal}::int AND r.plant_id=${s.plant}::uuid
	AND r.outcome='published' AND (SELECT ok FROM gate)),
old AS (SELECT f.ordinal,f.rating,f.comment,f.recorded_at FROM assessment_feedback f JOIN i ON i.run_id=f.run_id
	AND i.ordinal=f.ordinal WHERE f.account_id=${me}),
f AS (INSERT INTO assessment_feedback(run_id,ordinal,plant_id,account_id,rubric_version,rating,comment,recorded_at)
	SELECT i.run_id,i.ordinal,${s.plant}::uuid,${me},i.rubric_version,${rating},${comment}::text,${now()} FROM i
	ON CONFLICT (run_id,ordinal,account_id) DO UPDATE SET rating=excluded.rating,comment=excluded.comment,
		rubric_version=excluded.rubric_version,recorded_at=excluded.recorded_at
	WHERE (assessment_feedback.rating,assessment_feedback.comment) IS DISTINCT FROM (excluded.rating,excluded.comment)
	RETURNING ordinal,rating,comment,recorded_at),
a AS (INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
	SELECT ${s.plant}::uuid,${me},'intelligence.feedback_saved',CASE WHEN EXISTS(SELECT FROM old) THEN 'edit' ELSE 'create' END,
		'plant',${s.plant}::uuid,jsonb_build_object('runId',${runId}::text,'ordinal',${ordinal}::int,
		'rubricVersion',(SELECT rubric_version FROM i),'fields',to_jsonb(array_remove(ARRAY[
			CASE WHEN (SELECT rating FROM old) IS DISTINCT FROM ${rating}::text THEN 'rating' END,
			CASE WHEN (SELECT comment FROM old) IS DISTINCT FROM ${comment}::text THEN 'comment' END],NULL)))
	FROM f RETURNING 1)
SELECT (SELECT ok FROM gate) AS ok,EXISTS(SELECT FROM i) AS found,
	(SELECT json_build_object('ordinal',x.ordinal,'rating',x.rating,'comment',x.comment,'recordedAt',${iso("x.recorded_at")})
		FROM f x) AS saved,
	(SELECT json_build_object('ordinal',x.ordinal,'rating',x.rating,'comment',x.comment,'recordedAt',${iso("x.recorded_at")})
		FROM old x) AS kept`);
				const r = z
					.object({
						ok: z.boolean(),
						found: z.boolean(),
						saved: c.ownFeedback.nullable(),
						kept: c.ownFeedback.nullable(),
					})
					.parse(rows[0]);
				if (!r.ok) deny("access_denied");
				if (!r.found) deny("not_found");
				return c.feedbackReceipt.parse({
					outcome: r.saved ? "saved" : "unchanged",
					feedback: r.saved ?? r.kept,
				});
			});
		},

		async readHistory(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return settle(async () => {
				if (!c.readAssessmentHistoryRequest.safeParse(raw).success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
x AS (SELECT pl.id,pl.timezone FROM plant pl WHERE pl.id=${s.plant}::uuid AND (SELECT ok FROM gate)),
r AS (SELECT r.*,x.timezone FROM assessment_run r JOIN x ON x.id=r.plant_id WHERE r.outcome='published'
	ORDER BY r.available_at DESC,r.id DESC LIMIT ${c.TREND_RUNS}::int)
SELECT (SELECT ok FROM gate) AS ok,(SELECT coalesce(json_agg(json_build_object('runId',r.id,'asOf',${iso("r.as_of")},
	'measuredOn',coalesce(r.facts->>'today',(r.as_of AT TIME ZONE r.timezone)::date::text),'phase',r.phase,
	'formulaVersion',r.formula_version,'followUps',CASE WHEN jsonb_typeof(r.facts->'followUps')='object'
		THEN r.facts->'followUps' END,'cells',${trendCellsSql("r")},'alerts',r.alerts) ORDER BY r.available_at DESC,r.id DESC),'[]'::json) FROM r) AS runs`);
				const r = z
					.object({
						ok: z.boolean(),
						runs: z.array(
							z.object({
								runId: z.string(),
								asOf: z.string(),
								measuredOn: z.string(),
								phase: z.int(),
								formulaVersion: z.string(),
								followUps: followUpsCell,
								cells: trendCells,
								alerts: z.array(c.trendAlert).nullable(),
							}),
						),
					})
					.parse(rows[0]);
				if (!r.ok) deny("access_denied");
				return c.assessmentHistory.parse({
					runs: r.runs.map(({ cells, followUps, alerts, ...run }) => ({
						...run,
						values: trendOf(cells),
						rates: ratesOf(followUps),
						alerts: alerts ? { state: "recorded", alerts } : { state: "not_recorded" },
					})),
				});
			});
		},

		async readFocus(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return settle(async () => {
				if (!c.readFocusRequest.safeParse(raw).success) deny("invalid_input");
				const s = scopeOf(authority);
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
cur AS (SELECT r.id,r.phase,r.facts,r.result->'draft' AS draft FROM assessment_run r WHERE r.plant_id=${s.plant}::uuid
	AND r.outcome='published' AND (SELECT ok FROM gate) ORDER BY r.available_at DESC,r.id DESC LIMIT 1)
SELECT (SELECT ok FROM gate) AS ok,(SELECT row_to_json(cur) FROM cur) AS cur`);
				const r = z
					.object({
						ok: z.boolean(),
						cur: z.object({ id: z.string(), phase: z.int(), facts: z.unknown(), draft: c.draftOutput }).nullable(),
					})
					.parse(rows[0]);
				if (!r.ok) deny("access_denied");
				return c.focusReply.parse({ focus: r.cur ? focusOf(r.cur.id, r.cur.phase, r.cur.facts, r.cur.draft) : null });
			});
		},

		async resolveCitation(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.resolveCitationRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const { runId, key } = q.data;
				const s = scopeOf(authority);
				const cite = sql`r.result->'citations'->${key}::text`;
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${s.ok} AS ok),
r AS (SELECT r.* FROM assessment_run r WHERE r.id=${runId}::uuid AND r.plant_id=${s.plant}::uuid
	AND r.outcome='published' AND (SELECT ok FROM gate)),
c AS (SELECT ${cite} AS cite,r.facts,r.phase FROM r),
pr AS (SELECT DISTINCT x->>'id' AS id FROM c CROSS JOIN LATERAL jsonb_array_elements(${countedPeople(key)}) x),
ppl AS (SELECT coalesce(json_agg(json_build_object('personId',pe.id,'name',pe.display_name) ORDER BY pe.display_name,pe.id)
	FILTER (WHERE pe.id IS NOT NULL),'[]'::json) AS shown,(count(*) FILTER (WHERE pe.id IS NULL))::int AS hidden
	FROM pr LEFT JOIN person pe ON pe.id::text=pr.id AND pe.plant_id=${s.plant}::uuid AND (pe.state='live'
		OR EXISTS(SELECT FROM person su WHERE su.id=pe.merged_into_person_id AND su.tenant_id=pe.tenant_id AND su.state='live'))),
src AS (SELECT v.body,v.content_type FROM c JOIN article_revision v ON v.id=(c.cite->>'revisionId')::uuid
	AND v.tenant_id=(c.cite->>'sourceId')::uuid
	WHERE c.cite->>'kind'='passage' AND (c.cite->>'sourceKind'='global' OR EXISTS(SELECT FROM affiliation f
		WHERE f.plant_id=${s.plant}::uuid AND f.organization_id=v.tenant_id AND f.ended_at IS NULL AND f.share_wiki)))
SELECT (SELECT ok FROM gate) AS ok,(SELECT cite FROM c) AS cite,(SELECT facts FROM c) AS facts,(SELECT phase FROM c) AS phase,
	(SELECT row_to_json(src) FROM src) AS source,(SELECT row_to_json(ppl) FROM ppl) AS people,
	(SELECT r2.release_key FROM reference_activation a JOIN reference_release r2 ON r2.id=a.release_id
		ORDER BY a.activation_number DESC LIMIT 1) AS current_release`);
				const r = citationRow.parse(rows[0]);
				if (!r.ok) deny("access_denied");
				const view = checkCitation(key, r);
				if (!view) deny("not_found");
				return c.citationView.parse(view);
			});
		},

		async listRunsForReview(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return settle(async () => {
				if (!c.listRunsForReviewRequest.safeParse(raw).success) deny("invalid_input");
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${operator(authority)} AS ok),
h AS (SELECT p.id,p.name FROM plant p CROSS JOIN LATERAL ${heldSql(sql`p.id`)} hh WHERE (SELECT ok FROM gate) AND hh.held),
r AS (SELECT DISTINCT ON (r.plant_id) r.*,h.name AS plant_name FROM assessment_run r JOIN h ON h.id=r.plant_id
	WHERE r.outcome IN ('failed','degraded') ORDER BY r.plant_id,r.captured_at DESC,r.id DESC)
SELECT (SELECT ok FROM gate) AS ok,
	coalesce((SELECT json_agg(${reviewJson} ORDER BY r.settled_at DESC,r.id) FROM r),'[]'::json) AS runs`);
				const row = z.object({ ok: z.boolean(), runs: z.array(storedReview) }).parse(rows[0]);
				if (!row.ok) deny("access_denied");
				return row.runs.map(presentReview);
			});
		},

		async describeRunFailure(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = c.describeRunFailureRequest.safeParse(raw);
				if (!q.success) deny("invalid_input");
				const { rows } = await db.execute(sql`WITH gate AS (SELECT ${operator(authority)} AS ok),
r AS (SELECT r.*,p.name AS plant_name FROM assessment_run r JOIN plant p ON p.id=r.plant_id
	WHERE r.id=${q.data.runId}::uuid AND r.outcome IN ('failed','degraded') AND (SELECT ok FROM gate))
SELECT (SELECT ok FROM gate) AS ok,(SELECT ${reviewJson} FROM r) AS run`);
				const row = z.object({ ok: z.boolean(), run: storedReview.nullable() }).parse(rows[0]);
				if (!row.ok) deny("access_denied");
				if (!row.run) deny("not_found");
				return presentReview(row.run);
			});
		},
	};
}
export type Assessments = ReturnType<typeof createAssessments>;

const operator = (authority: RequestActor): SQL =>
	sql`(${liveRead({ session: authority.session, owner: { kind: "account", id: authority.actor.accountId } })}
	AND EXISTS(SELECT FROM platform_grant g WHERE g.account_id=${authority.actor.accountId}::uuid
	AND g.capability='assessment_operator' AND g.revoked_at IS NULL AND (g.expires_at IS NULL OR g.expires_at>clock_timestamp())))`;
const reviewJson = sql`json_build_object('runId',r.id,'plantName',r.plant_name,'demand',r.demand,'asOf',${iso("r.as_of")},
	'settledAt',${iso("r.settled_at")},'outcome',r.outcome,'reason',r.reason,
	'violations',(SELECT coalesce(json_agg(json_build_object('rule',v->>'rule','where',v->>'where')),'[]'::json)
		FROM jsonb_array_elements(coalesce(r.drafts->-1->'violations','[]'::jsonb)) v),
	'drafts',jsonb_array_length(r.drafts),'attempts',r.attempts,'inputTokens',r.input_tokens,'outputTokens',r.output_tokens,
	'streak',(SELECT json_agg(json_build_object('runId',s.id,'settledAt',${iso("s.settled_at")},'reason',s.reason)
		ORDER BY s.captured_at DESC,s.id DESC) FROM (SELECT s.* FROM assessment_run s WHERE s.plant_id=r.plant_id
		AND s.outcome NOT IN ('superseded','pending','deferred') ORDER BY s.captured_at DESC,s.id DESC
		LIMIT ${c.HELD_AFTER_FAILURES}::int) s WHERE s.outcome IN ('failed','degraded')))`;
const storedReview = z.object({
	runId: z.string(),
	plantName: z.string(),
	demand: c.demandKind,
	asOf: z.string(),
	settledAt: z.string(),
	outcome: c.runOutcome,
	reason: c.runReason.nullable(),
	violations: z.array(z.object({ rule: c.draftRule, where: z.string() })),
	drafts: z.int(),
	attempts: z.int(),
	inputTokens: z.int(),
	outputTokens: z.int(),
	streak: z.array(z.object({ runId: z.string(), settledAt: z.string(), reason: c.runReason.nullable() })).nullable(),
});
const CAUSE: Partial<Record<c.RunReason, c.FailureCause>> = {
	invalid_drafts: "output_check",
	attempts: "provider",
	busy: "provider",
	budget: "budget",
	model_unavailable: "provider",
	deadline: "deadline",
	persistence: "persistence",
};
const causeOrGuidance = (reason: c.RunReason | null) => (reason && CAUSE[reason]) ?? "guidance";
function presentReview(r: z.infer<typeof storedReview>): c.ReviewRun {
	return c.reviewRun.parse({
		runId: r.runId,
		plantName: r.plantName,
		demand: r.demand,
		asOf: r.asOf,
		settledAt: r.settledAt,
		outcome: r.outcome,
		cause: causeOrGuidance(r.reason),
		violations: r.reason === "invalid_drafts" ? r.violations : [],
		drafts: r.drafts,
		usage: { attempts: r.attempts, inputTokens: r.inputTokens, outputTokens: r.outputTokens },
		streak: (r.streak ?? []).map((s) => ({ runId: s.runId, settledAt: s.settledAt, cause: causeOrGuidance(s.reason) })),
	});
}

const readRow = z.object({
	ok: z.boolean(),
	current: z.lazy(() => storedCurrent).nullable(),
	newest: z
		.object({
			outcome: c.runOutcome,
			reason: c.runReason.nullable(),
			grounding: z.enum(["grounded", "degraded"]),
			retryAt: instant.nullable(),
			newer: z.boolean(),
		})
		.nullable(),
	open: z.boolean().nullable(),
	held: z.boolean().nullable(),
	current_phase: z.int().nullable(),
	seen: z.boolean(),
	feedback: z.array(c.ownFeedback),
});

const storedCurrent = z.object({
	runId: z.string(),
	asOf: z.string(),
	phase: z.int(),
	rubricVersion: z.string(),
	release: z.string(),
	activation: z.coerce.number().int(),
	result: z.object({
		draft: c.draftOutput,
		citations: z.record(
			z.string(),
			z.discriminatedUnion("kind", [
				z.object({ kind: z.literal("fact"), label: z.string() }).loose(),
				z.object({ kind: z.literal("passage"), title: z.string(), section: z.string().nullable().optional() }).loose(),
			]),
		),
	}),
	delta: c.assessmentDelta.nullable(),
	measuredOn: z.string(),
	daysToLaunch: z.int().nullable(),
	ageDays: z.int(),
	insights: c.assessment.shape.insights,
	facts: z.unknown(),
	concerns: z.array(storedConcern),
});
function present(row: z.infer<typeof storedCurrent>, catalog: Catalog): c.Assessment {
	const draft = row.result.draft;
	const snapshot = c.plantFacts.safeParse(row.facts);
	const named = new Map(
		snapshot.success
			? [...c.factCatalog(snapshot.data, row.phase), ...c.readinessCatalog(snapshot.data)].map((f) => [f.key, f.label])
			: [],
	);
	const label = (k: string) => {
		const cite = row.result.citations[k];
		if (!cite) throw new Error(`the assessment cites an unknown key: ${k}`);
		return {
			key: k,
			kind: cite.kind,
			label:
				cite.kind === "fact"
					? (named.get(k) ?? cite.label)
					: cite.section
						? `${cite.title} — ${cite.section}`
						: cite.title,
		};
	};
	const point = (p: c.DraftPoint) => ({
		title: p.title,
		body: p.body,
		severity: c.SEVERITY[p.urgency],
		citations: p.citations.map(label),
	});
	return c.assessment.parse({
		runId: row.runId,
		asOf: row.asOf,
		ageDays: Math.max(0, row.ageDays),
		measuredOn: row.measuredOn,
		daysToLaunch: row.daysToLaunch,
		phase: row.phase,
		rubricVersion: row.rubricVersion,
		reference: { release: row.release, activation: row.activation },
		summary: draft.summary,
		focus: point(draft.focus),
		supporting: draft.supporting.map(point),
		positives: draft.positives.map(point),
		insights: row.insights,
		delta: row.delta,
		lenses: lensesOf(row.phase, row.facts, draft),
		criteria: criteriaOf(catalog, row.phase, row.facts),
		concerns: row.concerns.map((x) => concernOf(row.runId, x)),
	});
}

const citationRow = z.object({
	ok: z.boolean(),
	cite: z.record(z.string(), z.unknown()).nullable(),
	facts: z.unknown().nullable(),
	phase: z.int().nullable(),
	source: z.object({ body: z.string(), content_type: z.string() }).nullable(),
	people: c.citationView.options[0].shape.people.nullable(),
	current_release: z.string().nullable(),
});
function countedPeople(key: string): SQL {
	const f = sql`c.facts`;
	if (["committedAdults.status", "committedAdults.count", "committedAdults.atLeast"].includes(key))
		return sql`(SELECT coalesce(jsonb_agg(e->'person'),'[]'::jsonb) FROM jsonb_array_elements(${f}->'committedAdults'->'evidence') e)`;
	if (key === "committedAdults.needsClassifying") return sql`${f}->'committedAdults'->'needsClassifying'`;
	if (key === "cohesion.disengaged") return sql`${f}->'cohesion'->'disengaged'`;
	if (key === "coverage.prayerLeader") return sql`${f}->'coverage'->'prayerLeader'`;
	if (key === "coverage.people")
		return sql`(SELECT coalesce(jsonb_agg(p),'[]'::jsonb) FROM jsonb_array_elements(${f}->'coverage'->'responsibilities') x
			CROSS JOIN LATERAL jsonb_array_elements(x->'people') p)`;
	return sql`'[]'::jsonb`;
}
const storedPassage = c.passage.extend({ kind: z.literal("passage") });
const storedFact = z.object({
	kind: z.literal("fact"),
	key: z.string(),
	label: z.string(),
	value: c.factEntry.shape.value,
});

const factOf = (facts: c.PlantFacts, phase: number, key: string, published: boolean) =>
	c.factCatalog(facts, phase).find((f) => f.key === key) ??
	(published ? c.factCatalog(facts, 1).find((f) => f.key === key) : undefined);
function checkCitation(key: string, r: z.infer<typeof citationRow>): c.CitationView | null {
	if (!r.cite || r.cite.kind === "fact") {
		const snapshot = c.plantFacts.safeParse(r.facts);
		const fact =
			snapshot.success && r.phase !== null ? factOf(snapshot.data, r.phase, key, r.cite !== null) : undefined;
		if (!snapshot.success || !fact) return r.cite ? { status: "unverifiable", key } : null;
		if (r.cite) {
			const cite = storedFact.safeParse(r.cite);
			const saved = cite.success ? c.readableFactValue(key, cite.data.value) : undefined;
			if (!cite.success || JSON.stringify(fact.value) !== JSON.stringify(saved)) return { status: "unverifiable", key };
		}
		return {
			status: "verified",
			kind: "fact",
			key,
			label: fact.label,
			value: fact.value,
			people: r.people ?? { shown: [], hidden: 0 },
			asOf: snapshot.data.asOf,
			measuredOn: snapshot.data.today,
		};
	}
	const cite = storedPassage.safeParse(r.cite);
	if (!cite.success) return { status: "unverifiable", key };
	const p = cite.data;
	if (!r.source) return p.sourceKind === "global" ? { status: "unverifiable", key } : { status: "unavailable", key };
	const section = sectionsOf(r.source.content_type, r.source.body).find((s) => s.section === p.section);
	if (!section || textHash(section.text) !== p.textHash || section.text !== p.text)
		return { status: "unverifiable", key };
	return {
		status: "verified",
		kind: "passage",
		key,
		title: p.title,
		slug: p.slug,
		section: p.section,
		phase: p.phase,
		sourceKind: p.sourceKind,
		text: section.text,
		version: p.version,
		currentVersion: p.sourceKind !== "global" || p.version.release === r.current_release,
	};
}
