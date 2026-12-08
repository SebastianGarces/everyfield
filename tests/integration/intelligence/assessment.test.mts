import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import {
	createAssessmentJob,
	createAssessments,
	createFacts,
	runAssessmentBatch,
} from "../../../packages/domain/src/intelligence/index.ts";
import {
	factCatalog,
	type Assessment,
	type AssessmentReply,
	type CitationView,
} from "../../../packages/contracts/src/intelligence/index.ts";
import { dayText } from "../../../packages/contracts/src/common/index.ts";
import { scriptedAssessmentDrafter } from "../../../packages/evry-scripted/src/scripted-assessment.ts";
import { ok } from "../../support/fixture.mts";
import { CANARY, church, type Church, type ChurchPlant, type StoredRun } from "./assessment-church.mts";

let c: Church;
let N: Awaited<ReturnType<Church["network"]>>;
let H: ChurchPlant;
let T: ChurchPlant;
let R2: Awaited<ReturnType<Church["release"]>>;
const assessments = createAssessments();
const job = createAssessmentJob();
const facts = createFacts();
let firstRun: string;

before(async () => {
	c = await church("t298a");
	N = await c.network();
	H = await c.harvest("Harvest Point", { network: N });
	T = await c.phaseThree();
});
after(() => c?.database.close());

async function run(p: ChurchPlant, drafter = scriptedAssessmentDrafter(), requestId: string = randomUUID()) {
	ok(await assessments.requestRefresh(c.db, p.actor, { requestId }));
	await runAssessmentBatch(job, c.db, drafter, 20);
	const row = await c.one<StoredRun>(
		sql`SELECT * FROM assessment_run WHERE plant_id=${p.id} AND demand_key=${"manual/" + requestId}`,
	);
	const result = {
		runId: row.id,
		outcome: row.outcome,
		grounding: row.grounding,
		reason: row.reason,
		drafts: row.drafts.map((d) => ({ ordinal: d.ordinal, violations: d.violations })),
	};
	return { runId: row.id, drafter, result };
}
const view = async (p: ChurchPlant) => ok(await assessments.readAssessment(c.db, p.actor, {}));
const cite = async (p: ChurchPlant, runId: string, key: string) =>
	ok(await assessments.resolveCitation(c.db, p.actor, { runId, key }));
const passageOf = (opened: CitationView) => {
	assert.ok(opened.status === "verified" && opened.kind === "passage", JSON.stringify(opened));
	return opened;
};
const stored = (runId: string) => c.one<StoredRun>(sql`SELECT * FROM assessment_run WHERE id=${runId}`);
const SPARSE_WORDS = /commit|grow|momentum|vision|cohesion|attend|engag|follow|guest|ministr|leader|responsib|train/i;
const citedKeys = (a: Assessment) =>
	[a.focus, ...a.supporting, ...a.positives].flatMap((p) => p.citations.map((x) => x.key));

test("with no activated methodology reference a run publishes nothing and says guidance couldn't be checked", async () => {
	const { runId, result, drafter } = await run(H);
	assert.deepEqual(
		[result.outcome, result.grounding, result.reason, result.drafts],
		["degraded", "degraded", "reference_missing", []],
	);
	assert.equal(drafter.calls.length, 0, "no model call without grounding");
	const v = await view(H);
	assert.equal(v.current, null);
	assert.deepEqual(v.newest, { state: "failed", retryAt: null, grounding: "degraded", cause: "model_service" });
	assert.equal(ok(await facts.readFacts(c.db, H.actor, {})).committedAdults.exact, 30);
	const row = await stored(runId);
	assert.deepEqual([row.result, row.model_input, row.reference_release], [null, null, null]);
});

test("AC:PI-CASE-018 every citation of a Phase 1 assessment opens the exact fact and date or the exact article, section and version", async () => {
	await c.release("methodology-2026.10");
	const counts = async () =>
		c.one<{ jobs: number }>(sql`SELECT (SELECT count(*) FROM task WHERE plant_id=${H.id})::int AS tasks,
			(SELECT count(*) FROM phase_transition WHERE plant_id=${H.id})::int AS phases,
			(SELECT count(*) FROM communication WHERE plant_id=${H.id})::int AS messages,
			(SELECT count(*) FROM job)::int AS jobs,(SELECT count(*) FROM notice WHERE tenant_id=${H.id})::int AS notices,(SELECT phase FROM plant WHERE id=${H.id}) AS phase`);
	const before = await counts();
	const { runId, result } = await run(H);
	firstRun = runId;
	assert.deepEqual([result.outcome, result.grounding, result.reason], ["published", "grounded", null]);
	assert.deepEqual(
		await counts(),
		{ ...before, jobs: before.jobs + 1 },
		"a run writes no task, phase, message or notice; its one job is the request's",
	);

	const a = (await view(H)).current!;
	assert.deepEqual(
		[a.runId, a.phase, a.rubricVersion, a.reference, a.ageDays],
		[runId, 1, "v1", { release: "methodology-2026.10", activation: 1 }, 0],
	);
	const keys = citedKeys(a);
	assert.ok(keys.some((k) => !k.startsWith("passage:")));
	assert.ok(keys.some((k) => k.startsWith("passage:")));
	const today = c.today;
	for (const key of keys) {
		const opened = await cite(H, runId, key);
		assert.equal(opened.status, "verified", key);
		if (opened.kind === "fact") {
			assert.equal(opened.measuredOn, today);
			assert.equal(opened.asOf, a.asOf);
		} else {
			assert.equal(opened.version.release, "methodology-2026.10");
			assert.equal(opened.currentVersion, true);
			const cited = (await stored(runId)).result!.citations[key];
			assert.ok(cited?.kind === "passage");
			assert.deepEqual(
				[opened.slug, opened.section, opened.text, opened.phase],
				[cited.slug, cited.section, cited.text, cited.phase],
			);
		}
	}
	const holders = await c.rows(sql`SELECT id AS "personId",display_name AS name FROM person WHERE plant_id=${H.id}
		AND display_name IN ('Adult 04','Adult 05') ORDER BY display_name`);
	assert.deepEqual(await cite(H, runId, "coverage.people"), {
		status: "verified",
		kind: "fact",
		key: "coverage.people",
		label: "Distinct people across the responsibilities",
		value: 2,
		people: { shown: holders, hidden: 0 },
		asOf: a.asOf,
		measuredOn: today,
	});
	const missing = await assessments.resolveCitation(c.db, H.actor, { runId, key: "nothing.here" });
	assert.equal(missing.status === "refused" && missing.error.code, "not_found");
});

test("INV-counts: every fact citation that lists people shows as many as its number, counting those no longer in the records", async () => {
	const P = await c.harvest("Counted Fellowship", { network: N });
	const [holder, gone] = await c.rows<{ id: string }>(sql`SELECT id FROM person WHERE plant_id=${P.id}
		AND display_name IN ('Adult 04','Adult 09') ORDER BY display_name`);
	await c.role(P, "assimilation", holder!);
	await c.role(P, "prayer", holder!);
	await c.committed(P, "Unsure Age", 60, {});
	const { runId } = await run(P);
	await c.database.admin.execute(sql`UPDATE person SET state='retired' WHERE id=${gone!.id}`);
	const snapshot = await stored(runId);
	const listed: string[] = [];
	for (const fact of factCatalog(snapshot.facts, snapshot.model_input!.phase)) {
		const opened = await cite(P, runId, fact.key);
		assert.ok(opened.status === "verified" && opened.kind === "fact", fact.key);
		if (!opened.people.shown.length && !opened.people.hidden) continue;
		listed.push(fact.key);
		if (typeof opened.value === "number")
			assert.equal(opened.people.shown.length + opened.people.hidden, opened.value, fact.key);
	}
	assert.deepEqual(listed.sort(), [
		"committedAdults.atLeast",
		"committedAdults.count",
		"committedAdults.needsClassifying",
		"committedAdults.status",
		"coverage.people",
		"coverage.prayerLeader",
	]);
	const adults = await cite(P, runId, "committedAdults.atLeast");
	assert.ok(adults.status === "verified" && adults.kind === "fact");
	assert.deepEqual([adults.value, adults.people.shown.length, adults.people.hidden], [30, 29, 1]);
});

test("AC:PI-PURPOSE-001 the model input and the draft hold counts and dates of interviews, never notes, scores or check-ins", async () => {
	const { runId, drafter } = await run(H);
	const row = await stored(runId);
	for (const text of [JSON.stringify(row.model_input), JSON.stringify(drafter.calls), JSON.stringify(row.result)]) {
		assert.doesNotMatch(text, new RegExp(CANARY));
		assert.doesNotMatch(text, /not_qualified|struggling|maturity|Adult 0\d/i);
	}
	const interviews = row.model_input!.facts.filter((f) => f.key.startsWith("humanRecords."));
	assert.deepEqual(
		interviews.map((f) => [f.key, f.value]),
		[
			["humanRecords.interviews", 2],
			["humanRecords.interviewsLatestOn", dayText(c.day(-10), { weekday: "short" })],
			["humanRecords.fourCs", 2],
			["humanRecords.fourCsLatestOn", dayText(c.day(-10), { weekday: "short" })],
		],
	);
	const positives = (await view(H)).current!.positives.map((p) => p.body);
	assert.ok(
		positives.includes(`2 interviews recorded, latest ${dayText(c.day(-10), { weekday: "short" })}.`),
		positives.join(" | "),
	);
});

test("after a new reference activation last month's assessment still cites its own version; a new one cites the new", async () => {
	R2 = await c.release("methodology-2026.11", (body) => body.replace("Every", "Each"));
	const old = (await stored(firstRun)).result!;
	for (const [key, value] of Object.entries(old.citations)) {
		if (value.kind !== "passage" || value.sourceKind !== "global") continue;
		const opened = passageOf(await cite(H, firstRun, key));
		assert.deepEqual(
			[opened.status, opened.version.release, opened.currentVersion],
			["verified", "methodology-2026.10", false],
		);
	}
	const { runId } = await run(H);
	const a = (await view(H)).current!;
	assert.deepEqual([a.runId, a.reference], [runId, { release: "methodology-2026.11", activation: 2 }]);
	const passages = (await stored(runId)).model_input!.passages.filter((p) => p.sourceKind === "global");
	assert.ok(passages.length > 0);
	assert.ok(
		passages.every(
			(p) => p.version.release === "methodology-2026.11" && Object.values(R2.revisions).includes(p.revisionId),
		),
	);
});

test("AC:PI-CASE-018 a citation whose stored passage or fact no longer matches reads can't be verified, with no text", async () => {
	const old = (await stored(firstRun)).result!;
	const passage = Object.values(old.citations).find((v) => v.kind === "passage" && v.sourceKind === "global");
	assert.ok(passage?.kind === "passage");
	const { key } = passage;
	await c.admin.transaction(async (tx) => {
		await tx.execute(sql`SET LOCAL session_replication_role = replica`);
		await tx.execute(sql`UPDATE article_revision SET body=body||' Edited later.' WHERE id=${passage.revisionId}`);
	});
	assert.deepEqual(await cite(H, firstRun, key), { status: "unverifiable", key });
	await c.admin.transaction(async (tx) => {
		await tx.execute(sql`SET LOCAL session_replication_role = replica`);
		await tx.execute(
			sql`UPDATE assessment_run SET facts=jsonb_set(facts,'{coverage,filled}','7') WHERE id=${firstRun}`,
		);
	});
	assert.deepEqual(await cite(H, firstRun, "coverage.filled"), { status: "unverifiable", key: "coverage.filled" });
});

test("AC:PI-CASE-011 a Phase 3 plant's assessment reads Phase 3 and general guidance, and other-phase passages only as keyword matches from the sparse leg", async () => {
	const { runId, result } = await run(T);
	assert.equal(result.outcome, "published");
	const input = (await stored(runId)).model_input!;
	assert.equal(input.phase, 3);
	const slugs = input.passages.map((p) => p.slug);
	assert.ok(slugs.includes("training-and-preparation"), "the Phase 3 training passage is read");
	assert.ok(
		slugs.includes("core-group-commitment"),
		"a strong Phase 1 keyword match reaches the plant through the sparse leg",
	);
	for (const p of input.passages.filter((x) => x.phase !== 3 && x.phase !== null))
		assert.match(p.text, SPARSE_WORDS, `${p.slug} is another phase's passage, so it must be a keyword match`);
	const keys = citedKeys((await view(T)).current!).filter((k) => k.startsWith("passage:"));
	assert.ok(keys.length > 0);
	for (const key of keys) {
		const opened = passageOf(await cite(T, runId, key));
		if (opened.phase !== 3 && opened.phase !== null) assert.match(opened.text, SPARSE_WORDS, key);
	}
});

test("a new Pre-launch plant's first reading cites only Phase 4 facts: no Phase 1 target and no other phase in any label", async () => {
	const fresh = await c.plant("New Pre-launch Church", { phase: 4 });
	const { runId, result, drafter } = await run(fresh);
	assert.deepEqual(
		[result.outcome, result.reason, result.drafts],
		["published", null, [{ ordinal: 1, violations: [] }]],
	);
	const otherPhase = /\bPhase [0-35-9]\b/;
	const input = drafter.calls[0]!.input;
	assert.equal(input.phase, 4);
	assert.equal(
		input.facts.some((f) => f.key === "committedAdults.target"),
		false,
	);
	assert.deepEqual(
		input.facts.filter((f) => otherPhase.test(f.label)).map((f) => f.label),
		[],
	);
	const a = (await view(fresh)).current!;
	assert.equal(a.phase, 4);
	assert.ok(
		citedKeys(a).some((k) => k.startsWith("committedAdults.")),
		"the committed-adult count is still cited",
	);
	const focus = ok(await assessments.readFocus(c.db, fresh.actor, {})).focus!;
	const opened = await Promise.all(citedKeys(a).map((key) => cite(fresh, runId, key)));
	const labels = [
		...[a.focus, ...a.supporting, ...a.positives].flatMap((p) => p.citations.map((x) => x.label)),
		...[...a.lenses, ...a.criteria, ...a.concerns, ...focus.drilldown].flatMap((x) => x.evidence.map((e) => e.label)),
		...opened.flatMap((x) => (x.status === "verified" && x.kind === "fact" ? [x.label] : [])),
	];
	assert.ok(labels.length > 0);
	assert.deepEqual(
		labels.filter((l) => otherPhase.test(l)),
		[],
	);

	await c.admin.transaction(async (tx) => {
		await tx.execute(sql`SET LOCAL session_replication_role = replica`);
		await tx.execute(sql`UPDATE assessment_run SET result=jsonb_set(result,'{citations,committedAdults.target}',
			${JSON.stringify({ kind: "fact", key: "committedAdults.target", label: "Phase 1 committed-adult target", value: 30 })}::jsonb)
			WHERE id=${runId}`);
	});
	const earlier = await cite(fresh, runId, "committedAdults.target");
	assert.ok(
		earlier.status === "verified" && earlier.kind === "fact",
		"a reading published before still opens its target",
	);
	assert.deepEqual([earlier.label, earlier.value], ["Phase 1 committed-adult target", 30]);
});

test("when the methodology can't be read the facts stay, the previous assessment stays current with its age, and nothing new is published", async () => {
	const previous = (await view(H)).current;
	const result = await c.admin.transaction(async (tx) => {
		await tx.execute(sql`LOCK TABLE article_revision IN ACCESS EXCLUSIVE MODE`);
		return (await run(H)).result;
	});
	assert.deepEqual([result.outcome, result.grounding, result.reason], ["degraded", "degraded", "guidance_unavailable"]);
	const v = await view(H);
	assert.deepEqual(v.current, previous);
	assert.equal(v.current!.ageDays, 0);
	assert.deepEqual(v.newest, { state: "failed", retryAt: null, grounding: "degraded", cause: "model_service" });
	assert.equal((await stored(result.runId)).outcome, "degraded");
	assert.equal(ok(await facts.readFacts(c.db, H.actor, {})).committedAdults.exact, 30);
});

test("AC:PI-CASE-011 a network article cited before the plant left the network reads no longer available, with none of its text", async () => {
	const { runId } = await run(H);
	const cited = Object.entries((await stored(runId)).result!.citations).find(
		([, v]) => v.kind === "passage" && v.sourceKind === "network",
	);
	assert.ok(cited, "the network's own follow-up article is cited");
	const [key] = cited;
	const opened = passageOf(await cite(H, runId, key));
	assert.deepEqual([opened.status, opened.sourceKind], ["verified", "network"]);
	assert.match(opened.text, /network coach/);
	await c.admin.execute(sql`UPDATE affiliation SET ended_at=clock_timestamp() WHERE id=${H.affiliation}`);
	const gone = await cite(H, runId, key);
	assert.deepEqual(gone, { status: "unavailable", key });
	assert.doesNotMatch(JSON.stringify(gone), /coach|follow up/i);
	const after = (await stored((await run(H)).runId)).model_input!.passages;
	assert.ok(!after.some((p) => p.sourceKind === "network"));
});

test("a network director cannot open a plant's assessment or its citations; a Member cannot either", async () => {
	const director = (await RequestActor.resolve(c.db, N.director.session)) as RequestActor;
	const refusedCode = <T,>(r: AssessmentReply<T>) => (r.status === "refused" ? r.error.code : r.status);
	assert.equal(refusedCode(await assessments.readAssessment(c.db, director, {})), "access_denied");
	assert.equal(
		refusedCode(await assessments.resolveCitation(c.db, director, { runId: firstRun, key: "coverage.filled" })),
		"access_denied",
	);
	assert.equal(
		refusedCode(await assessments.requestRefresh(c.db, director, { requestId: randomUUID() })),
		"access_denied",
	);
	const member = await c.database.actor(H, "member");
	const asMember = (await RequestActor.resolve(c.db, member.session as never)) as RequestActor;
	assert.equal(refusedCode(await assessments.readAssessment(c.db, asMember, {})), "access_denied");
	assert.equal(
		refusedCode(await assessments.resolveCitation(c.db, T.actor, { runId: firstRun, key: "coverage.filled" })),
		"not_found",
	);
});

test("a repeated request id records one run, one request audit row attributed to the Owner and one run audit row", async () => {
	const requestId = randomUUID();
	const { runId } = await run(H, scriptedAssessmentDrafter(), requestId);
	await run(H, scriptedAssessmentDrafter(), requestId);
	const r = await c.one(sql`SELECT
		(SELECT count(*) FROM assessment_run WHERE demand_key=${"manual/" + requestId})::int AS runs,
		(SELECT count(*) FROM audit_event WHERE action='intelligence.assessed' AND event_key=${"assessment:" + runId})::int AS audits,
		(SELECT actor_id FROM audit_event WHERE action='intelligence.refresh_requested'
			AND event_key=${"assessment-refresh:" + requestId}) AS actor,
		(SELECT requested_by FROM assessment_run WHERE id=${runId}) AS requester,
		(SELECT model FROM assessment_run WHERE id=${runId}) AS model`);
	assert.deepEqual(r, { runs: 1, audits: 1, actor: H.owner.id, requester: H.owner.id, model: "assessment-scripted" });
});
