import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import * as c from "../../../packages/contracts/src/intelligence/index.ts";
import {
	createAssessmentJob,
	createAssessments,
	runAssessmentBatch,
} from "../../../packages/domain/src/intelligence/index.ts";
import { getPlant } from "../../../packages/domain/src/oversight/index.ts";
import { scriptedAssessmentDrafter } from "../../../packages/evry-scripted/src/scripted-assessment.ts";
import { ok } from "../../support/fixture.mts";
import { church, type Church, type ChurchPlant } from "./assessment-church.mts";

let c0: Church;
const clock = { now: () => new Date().toISOString() as never };
const job = createAssessmentJob({ clock });
const assessments = createAssessments({ clock });

before(async () => {
	c0 = await church("t904a");
	await c0.release("methodology-2026.11");
});
after(() => c0?.database.close());

async function publish(p: ChurchPlant) {
	const requestId = randomUUID();
	ok(await assessments.requestRefresh(c0.db, p.actor, { requestId }));
	await runAssessmentBatch(job, c0.db, scriptedAssessmentDrafter(), 20);
	return c0.one<{ id: string; outcome: string; as_of: string; source_revision: string; formula_version: string }>(
		sql`SELECT id,outcome,as_of,source_revision,formula_version FROM assessment_run
			WHERE plant_id=${p.id} AND demand_key=${"manual/" + requestId}`,
	);
}
const stored = (id: string) =>
	c0.one<{ alerts: string | null; as_of: string; source_revision: string; formula_version: string; facts: string }>(
		sql`SELECT alerts::text AS alerts,as_of::text AS as_of,source_revision,formula_version,facts::text AS facts
			FROM assessment_run WHERE id=${id}`,
	);
const history = (p: { actor: RequestActor }) => assessments.readHistory(c0.db, p.actor, {}).then(ok);
const alertsOf = (h: c.AssessmentHistory, runId: string) => h.runs.find((r) => r.runId === runId)!.alerts;
const families = (a: c.RunAlerts) =>
	a.state === "recorded" ? a.alerts.map((x) => [x.family, x.severity, x.evidence.map((e) => e.value)]) : a.state;
const refusal = (q: ReturnType<typeof sql>) =>
	c0.admin.execute(q).then(
		() => "updated",
		(e: Error & { cause?: Error }) => (e.cause ?? e).message,
	);

test("AC:PI-CASE-020 INV-alerts: a published run stores the alerts its own facts raised with its snapshot, source and formula; a correction and a new run never rewrite them, and a run without stored alerts reads not recorded", async () => {
	const p = await c0.plant("Alerts Church");
	await c0.committed(p, "Early Adult", 60);
	const r1 = await publish(p);
	assert.equal(r1.outcome, "published");
	const h1 = await history(p);
	const a1 = alertsOf(h1, r1.id);
	assert.deepEqual(families(a1), [
		["critical_mass", "high", [60]],
		["leadership", "medium", [0, 8]],
	]);
	assert.equal(a1.state, "recorded");
	if (a1.state !== "recorded") return;
	for (const a of a1.alerts)
		assert.deepEqual(
			[a.runId, a.asOf, a.sourceRevision, a.formulaVersion],
			[r1.id, new Date(r1.as_of).toISOString(), r1.source_revision, c.FACTS_FORMULA_VERSION],
		);
	assert.equal(a1.alerts[0]!.evidence[0]!.label, "Days since the newest committed adult");
	const before = await stored(r1.id);

	await c0.committed(p, "Corrected Adult", 2);
	const r2 = await publish(p);
	assert.notEqual(r2.source_revision, r1.source_revision, "the correction changed the source");
	const h2 = await history(p);
	assert.deepEqual(
		h2.runs.map((r) => r.runId),
		[r2.id, r1.id],
	);
	assert.deepEqual(
		await stored(r1.id),
		before,
		"the earlier run's alerts, snapshot, source and formula are byte-identical",
	);
	assert.deepEqual(alertsOf(h2, r1.id), a1);
	assert.deepEqual(families(alertsOf(h2, r2.id)), [["leadership", "medium", [0, 8]]], "the new run carries its own");

	assert.match(
		await refusal(sql`UPDATE assessment_run SET alerts='[]'::jsonb WHERE id=${r1.id}`),
		/immutable_source_evidence/,
	);
	const legacy = randomUUID();
	await c0.admin.execute(sql`INSERT INTO assessment_run SELECT (jsonb_populate_record(NULL::assessment_run,
		to_jsonb(r)||jsonb_build_object('id',${legacy}::uuid,'demand_key',${"case/" + legacy}::text,'alerts',NULL,
			'available_at',r.available_at-interval '1 day'))).* FROM assessment_run r WHERE r.id=${r1.id}`);
	assert.deepEqual(alertsOf(await history(p), legacy), { state: "not_recorded" }, "never alerts computed today");
	assert.match(
		await refusal(sql`UPDATE assessment_run SET alerts='[]'::jsonb WHERE id=${legacy}`),
		/immutable_source_evidence/,
		"no backfill writes a published run's alerts later",
	);
});

test("AC:PI-CASE-020 a run whose facts raise no family stores an empty list, which reads recorded with no alerts", async () => {
	const p = await c0.plant("Quiet Church");
	const adults = [];
	for (let i = 0; i < c.MINISTRY_RESPONSIBILITIES.length; i++) adults.push(await c0.committed(p, `Leader ${i + 1}`, 3));
	for (const [i, r] of c.MINISTRY_RESPONSIBILITIES.entries()) await c0.role(p, r.key, adults[i]!);
	const r = await publish(p);
	assert.equal((await stored(r.id)).alerts, "[]");
	assert.deepEqual(alertsOf(await history(p), r.id), { state: "recorded", alerts: [] });
});

test("INV-privacy: only the plant's Owners and Admins read its alerts; a Member is refused and the network's oversight read carries none", async () => {
	const net = await c0.network("Alerts Network");
	const p = await c0.plant("Shared Alerts Church", { network: net });
	await c0.admin.execute(sql`UPDATE affiliation SET share_people=true,share_meetings=true,share_tasks=true,
		share_ministry_teams=true,shared_findings=true WHERE id=${p.affiliation}`);
	await c0.committed(p, "Early Adult", 60);
	const r = await publish(p);
	const actor = async (session: unknown) => (await RequestActor.resolve(c0.db, session as never)) as RequestActor;
	const admin = await actor((await c0.database.actor(p as never, "admin")).session);
	const member = await actor((await c0.database.actor(p as never, "member")).session);
	const director = await actor(net.director.session);
	assert.equal(alertsOf(await history({ actor: admin }), r.id).state, "recorded");
	for (const reader of [member, director]) {
		const refused = await assessments.readHistory(c0.db, reader, {});
		assert.equal(refused.status === "refused" && refused.error.code, "access_denied");
	}
	await assessments.markAssessmentSeen(c0.db, p.actor, { runId: r.id }).then(ok);
	const oversight = JSON.stringify(await getPlant(c0.db, director, p.id, () => {}, clock));
	assert.ok(oversight.includes(p.id), "the director reads the plant");
	for (const leak of ['"alerts"', c.ALERT_LABEL.critical_mass.high, '"family"'])
		assert.ok(!oversight.includes(leak), leak);
});
