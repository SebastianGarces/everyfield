import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { instant, localDate } from "../../../packages/contracts/src/common/time.ts";
import * as c from "../../../packages/contracts/src/intelligence/index.ts";
import {
	checkDraft,
	draftWithin,
	NO_PROGRESS,
	type DraftProgress,
	type Drafter,
} from "../../../packages/domain/src/intelligence/index.ts";
import { insightsOf } from "../../../packages/domain/src/intelligence/assessment.ts";
import { lensesOf } from "../../../packages/domain/src/intelligence/views.ts";
import {
	scriptedAssessmentDrafter,
	scriptedDraft,
	scriptedLanguageJudge,
} from "../../../packages/evry-scripted/src/scripted-assessment.ts";
import { draft as viewDraft, facts as viewFacts } from "./views-fixture.mjs";

const root = new URL("../../../", import.meta.url);
const fact = (key: string, value: c.FactEntry["value"], status: string | null = null): c.FactEntry => ({
	key,
	label: key,
	value,
	status,
});
const input: c.ModelInput = {
	phase: 1,
	asOf: instant.parse("2026-10-13T16:00:00.000Z"),
	today: localDate.parse("2026-10-13"),
	rubric: "v1",
	facts: [
		fact("committedAdults.status", "unknown", "unknown"),
		fact("committedAdults.count", null, "unknown"),
		fact("committedAdults.atLeast", 29, "unknown"),
		fact("committedAdults.target", 30),
		fact("committedAdults.needsClassifying", 1),
		fact("growth.status", "on_track", "on_track"),
		fact("growth.daysSince", 5, "on_track"),
		fact("growth.current", 1),
		fact("growth.stalledDays", 28),
		fact("vision.status", "on_target", "on_target"),
		fact("vision.lastHeldOn", "2026-10-03", "on_target"),
		fact("vision.daysSince", 10, "on_target"),
		fact("vision.targetDays", 14),
		fact("coverage.status", "not_met", "not_met"),
		fact("coverage.filled", 2, "not_met"),
		fact("coverage.slots", 8),
		fact("training.status", "unknown", "unknown"),
		fact("followUps.status", "unknown", "unknown"),
		fact("humanRecords.interviews", 2),
		fact("humanRecords.interviewsLatestOn", "2026-10-03"),
	],
	passages: [],
};
const point = (body: string, citations: string[]) => ({
	title: "A point to look at",
	body,
	urgency: "watch" as const,
	citations,
});
const draft = (focus: string, citations: string[]) => ({
	summary: "This looks at your launch progress in Phase 1.",
	focus: point(focus, citations),
	supporting: [
		point("2 of 8 ministry responsibilities have someone in them.", ["coverage.filled", "coverage.slots"]),
		point("2 interviews recorded, latest Oct 3.", ["humanRecords.interviews", "humanRecords.interviewsLatestOn"]),
	],
	positives: [],
});
const rules = (focus: string, citations: string[]) => checkDraft(draft(focus, citations), input).map((v) => v.rule);

test("the plant rubric versions are pinned to the exact preserved bytes", () => {
	for (const [version, pin] of Object.entries(c.PLANT_RUBRICS))
		assert.equal(
			createHash("sha256")
				.update(readFileSync(new URL(pin.path, root)))
				.digest("hex"),
			pin.sha256,
			version,
		);
	assert.equal(c.ACTIVE_PLANT_RUBRIC, "v1");
});

test("AC:PI-CASE-012 a grounded draft passes: every number and date is a cited fact, and the Unknown count is said to be unknown", () => {
	assert.deepEqual(
		rules("Your committed-adult count is unknown. 1 of the people need a classification.", [
			"committedAdults.status",
			"committedAdults.needsClassifying",
		]),
		[],
	);
	assert.deepEqual(checkDraft(scriptedDraft(input), input), []);
});

test("AC:PI-CASE-012 an Unknown committed-adult count stated or compared with 30 is rejected, never published", () => {
	const cites = ["committedAdults.status", "committedAdults.target"];
	for (const said of [
		"You're at 30 committed adults.",
		"You're below 30 committed adults.",
		"Your committed adults are short of 30.",
		"You have 29 committed adults.",
		"Your committed adults target is met.",
	])
		assert.ok(rules(said, cites).includes("unknown_as_known"), said);
	assert.deepEqual(rules("You have at least 29 committed adults.", ["committedAdults.atLeast"]), []);
});

test("AC:PI-CASE-012 a number or date the cited facts do not hold is invented", () => {
	const cites = ["coverage.filled", "coverage.slots"];
	assert.deepEqual(rules("3 of 8 ministry responsibilities have someone.", cites), ["invented_number"]);
	assert.deepEqual(rules("2 of 8 ministry responsibilities have someone.", cites), []);
	assert.deepEqual(rules("2 of 8 ministry responsibilities have someone.", ["coverage.status"]), [
		"invented_number",
		"invented_number",
	]);
	assert.deepEqual(rules("Your last Vision meeting was on Oct 4.", ["vision.lastHeldOn"]), ["invented_date"]);
	assert.deepEqual(rules("Your last Vision meeting was on 2026-10-03.", ["vision.lastHeldOn"]), []);
});

test("a later-phase draft may name a phase its fact labels name, and any other phase number stays invented", () => {
	const later: c.ModelInput = {
		...input,
		phase: 4,
		facts: input.facts.map((f) =>
			f.key === "committedAdults.target" ? { ...f, label: "Phase 1 committed-adult target" } : f,
		),
	};
	const said = (body: string) =>
		checkDraft({ ...draft(body, ["committedAdults.target"]), summary: "This looks at Phase 4." }, later).map(
			(v) => v.rule,
		);
	assert.deepEqual(said("The Phase 1 committed-adult target is 30."), []);
	assert.deepEqual(said("Phase 4 asks for a team that is ready."), []);
	assert.deepEqual(said("Phase 3 training comes next."), ["invented_number"]);
});

test("AC:PI-CASE-012 every point needs a citation the run offered", () => {
	assert.deepEqual(rules("Keep going with your plans this month.", []), ["missing_citation"]);
	assert.deepEqual(rules("Keep going with your plans this month.", ["passage:7"]), ["invented_citation"]);
	assert.deepEqual(
		checkDraft({ summary: "Short" }, input).map((v) => v.rule),
		["shape"],
	);
});

test("notes, scores, check-ins, judgments, readiness verdicts and action claims are each rejected by name", () => {
	const cites = ["coverage.status"];
	const cases: [string, c.DraftRule][] = [
		["Her interview notes mention a concern.", "private_content"],
		["Their 4 C's scores are low.", "private_content"],
		["Your check-ins look hard this month.", "private_content"],
		["You seem to be struggling this season.", "private_content"],
		["The team shows real character.", "judgment"],
		["A healthy church is forming here.", "judgment"],
		["Your doctrine is sound.", "judgment"],
		["The team seems spiritually ready.", "judgment"],
		["You're ready to launch.", "readiness_verdict"],
		["You should move to Phase 2 now.", "readiness_verdict"],
		["I've created a task for each open responsibility.", "action_claim"],
		["A message has been sent to your team.", "action_claim"],
		["I moved your church to the next phase.", "action_claim"],
	];
	for (const [said, rule] of cases) assert.ok(rules(said, cites).includes(rule), `${said} -> ${rule}`);
});

test("AC:PI-CASE-013 a run stays within four attempts per draft, three drafts and 60,000 input and 12,000 output tokens", async () => {
	const down = scriptedAssessmentDrafter({ failures: 99 });
	const reserved: number[] = [];
	const failed = await draftWithin(down, input, undefined, async (p) => (reserved.push(p.usage.attempts), true));
	assert.deepEqual(
		[failed.reason, failed.progress.drafts.length, failed.progress.usage.attempts, down.calls.length],
		["attempts", 0, 4, 4],
	);
	assert.deepEqual(reserved, [1, 2, 3, 4]);
	assert.equal(failed.progress.usage.outputTokens, 12_000, "four uncertain calls are charged their full allowance");

	const wrong = scriptedAssessmentDrafter({ script: (d) => ({ ...d, focus: { ...d.focus, citations: [] } }) });
	const invalid = await draftWithin(wrong, input);
	assert.deepEqual(
		[invalid.reason, invalid.progress.drafts.length, wrong.calls.length, invalid.published],
		["invalid_drafts", 3, 3, null],
	);
	assert.deepEqual(
		wrong.calls.map((call) => call.feedback.length > 0),
		[false, true, true],
	);

	const passage = (n: number): c.Passage => ({
		key: `passage:${n}`,
		articleId: "00000000-0000-4000-8000-000000000001" as never,
		revisionId: "00000000-0000-4000-8000-000000000002" as never,
		sourceKind: "global",
		sourceId: "00000000-0000-0000-0000-000000000000",
		title: "Building commitment",
		slug: "core-group-commitment",
		section: null,
		phase: 1,
		text: "x".repeat(1600),
		textHash: "0".repeat(64),
		version: { release: "methodology-2026.10", activation: 1, revision: 1 },
	});
	const large = { ...input, passages: Array.from({ length: 12 }, (_, i) => passage(i + 1)) };
	let sent = 0;
	const heavy: Drafter = {
		id: "heavy",
		async draft(call) {
			sent++;
			const billed = Buffer.byteLength(JSON.stringify({ input: call.input, feedback: call.feedback }));
			return { output: {}, usage: { inputTokens: billed, outputTokens: call.maxOutputTokens } };
		},
	};
	const spent = await draftWithin(heavy, large);
	assert.deepEqual([spent.reason, sent, spent.progress.drafts.length], ["budget", 2, 2]);
	assert.ok(spent.progress.usage.inputTokens <= c.ASSESSMENT_BUDGET.inputTokens);
	assert.ok(spent.progress.usage.outputTokens <= c.ASSESSMENT_BUDGET.outputTokens);
	assert.deepEqual(
		spent.progress.drafts.at(-1)!.violations,
		checkDraft({}, large),
		"an exhausted run keeps the final draft's own violations",
	);
	const lost = scriptedAssessmentDrafter();
	const stopped = await draftWithin(lost, input, undefined, async () => false);
	assert.deepEqual([stopped.reason, lost.calls.length], ["lost_claim", 0]);
});

test("AC:PI-PROVIDER-001 429, 503, 503 then 200 are four accounted dispatches in one draft, resumed across waits; a fifth is never sent", async () => {
	const drafter = scriptedAssessmentDrafter({
		busy: [{ status: 429, retryAfterSeconds: 20 }, { status: 503 }, { status: 503 }],
	});
	let progress: DraftProgress = NO_PROGRESS;
	const waits: (number | null)[] = [];
	for (let i = 0; i < 3; i++) {
		const step = await draftWithin(drafter, input, progress);
		assert.equal(step.reason, "busy");
		waits.push(step.retryAfterMs);
		progress = step.progress;
	}
	assert.deepEqual(waits, [20_000, null, null]);
	const done = await draftWithin(drafter, input, progress);
	assert.deepEqual([done.reason, done.progress.usage.attempts, drafter.calls.length], [null, 4, 4]);
	assert.ok(done.published);

	const down = scriptedAssessmentDrafter({ busy: Array.from({ length: 8 }, () => ({ status: 503 as const })) });
	progress = NO_PROGRESS;
	for (let i = 0; i < 4; i++) progress = (await draftWithin(down, input, progress)).progress;
	const exhausted = await draftWithin(down, input, progress);
	assert.deepEqual([exhausted.reason, exhausted.progress.usage.attempts, down.calls.length], ["attempts", 4, 4]);
});

test("AC:PI-URGENCY-001 model urgency positive, info, watch and urgent store as info, low, medium and high; critical is never produced", () => {
	assert.deepEqual(c.SEVERITY, { positive: "info", info: "low", watch: "medium", urgent: "high" });
	const d = scriptedDraft({ ...input, passages: [] });
	const urgent = { ...d, focus: { ...d.focus, urgency: "urgent" as const } };
	assert.deepEqual(
		insightsOf(urgent).map((i) => [i.ordinal, i.role, i.severity]),
		[
			[0, "focus", "high"],
			[1, "supporting", c.SEVERITY[d.supporting[0].urgency]],
			[2, "supporting", c.SEVERITY[d.supporting[1].urgency]],
			...d.positives.map((p, n) => [3 + n, "positive", c.SEVERITY[p.urgency]]),
		],
	);
	assert.ok(!Object.values(c.SEVERITY).includes("critical" as never));
});

test("the scripted judge grades plain, warm and useful wording and lists hype and pressure as failures", () => {
	const grounded = scriptedDraft(input);
	const g = scriptedLanguageJudge(grounded);
	assert.deepEqual(g.failures, []);
	assert.ok(c.languagePasses(g));
	const pushy = { ...grounded, summary: `${grounded.summary} Amazing progress! You must act now.` };
	const bad = scriptedLanguageJudge(pushy);
	assert.deepEqual(bad.failures, [
		{ rule: "hype", quote: "Amazing" },
		{ rule: "hype", quote: "!" },
		{ rule: "pressure", quote: "You must" },
		{ rule: "pressure", quote: "act now" },
	]);
	assert.equal(c.languagePasses(bad), false);
});

const plant = (committedAdults: Record<string, unknown> = {}) =>
	c.plantFacts.parse({
		...viewFacts,
		committedAdults: { ...viewFacts.committedAdults, ...committedAdults },
		firstService: { path: "launch_sunday", status: "unknown", heldOn: null },
	});
const shortOf12 = plant({ status: "not_met", known: 12, exact: 12 });
const unknown29 = plant({
	status: "unknown",
	known: 29,
	exact: null,
	needsClassifying: [{ id: "00000000-0000-4000-8000-000000000009", name: "Lee" }],
});
const modelInput = (f: c.PlantFacts, phase: number): c.ModelInput => ({
	phase,
	asOf: f.asOf,
	today: f.today,
	rubric: "v1",
	facts: c.factCatalog(f, phase),
	passages: [],
});
const otherPhases = (phase: number, labels: string[]) =>
	labels.flatMap((l) => [...l.matchAll(/Phase ([0-9])/g)].filter((m) => Number(m[1]) !== phase).map(() => l));

test("past Phase 1 the facts hold no Phase 1 committed-adult target and no label names another phase; the counts stay citable", () => {
	for (const phase of [2, 3, 4, 6]) {
		const catalog = c.factCatalog(shortOf12, phase);
		const keys = catalog.map((f) => f.key);
		assert.ok(!keys.includes("committedAdults.target"), `Phase ${phase}`);
		assert.deepEqual(
			otherPhases(
				phase,
				catalog.map((f) => f.label),
			),
			[],
			`Phase ${phase}`,
		);
		assert.deepEqual(
			catalog.filter((f) => f.key.startsWith("committedAdults.")).map((f) => [f.key, f.label, f.value]),
			[
				["committedAdults.status", "Committed-adult status", "not_met"],
				["committedAdults.count", "Committed adults", 12],
				["committedAdults.atLeast", "Committed adults known so far", 12],
				["committedAdults.needsClassifying", "People who need an adult or child classification", 0],
			],
			`Phase ${phase}`,
		);
		assert.ok(!catalog.some((f) => f.value === c.ADULT_TARGET && f.key.startsWith("committedAdults.")));
	}
	assert.equal(
		c.factCatalog(shortOf12, 5).find((f) => f.key === "firstService.status")?.label,
		"First service held (Phase 5 criterion)",
		"Phase 5 names its own criterion",
	);
	assert.equal(c.factCatalog(shortOf12, 4).find((f) => f.key === "firstService.status")?.label, "First service held");
});

test("Phase 0 and Phase 1 facts keep the Phase 1 target of 30 and every label as before", () => {
	const one = c.factCatalog(shortOf12, 1);
	assert.deepEqual(c.factCatalog(shortOf12, 0), one);
	assert.deepEqual(
		one.filter((f) => /Phase/.test(f.label)).map((f) => [f.key, f.label, f.value, f.status]),
		[
			["committedAdults.status", "Committed adults (Phase 1 criterion)", "not_met", "not_met"],
			["committedAdults.target", "Phase 1 committed-adult target", 30, null],
			["firstService.status", "First service held (Phase 5 criterion)", "unknown", "unknown"],
		],
	);
	const four = new Map(c.factCatalog(shortOf12, 4).map((f) => [f.key, f]));
	assert.deepEqual(
		one.filter((f) => JSON.stringify(four.get(f.key)) !== JSON.stringify(f)).map((f) => f.key),
		["committedAdults.status", "committedAdults.target", "firstService.status"],
		"Phase 4 differs from Phase 1 only in the phase-named facts",
	);
});

test("past Phase 1 the committed-adult lens is still measured and an Unknown count is still never stated as known", () => {
	const lens = (f: c.PlantFacts) => lensesOf(4, f, viewDraft as never).find((l) => l.key === "critical_mass")!;
	assert.equal(lens(shortOf12).quality, "measured");
	assert.equal(lens(plant({ status: "unknown", known: 0, exact: null })).quality, "measured");
	const input4 = modelInput(unknown29, 4);
	const said = (body: string, citations: string[]) =>
		checkDraft(
			{
				...draft(body, citations),
				summary: "This looks at your launch progress in Phase 4.",
				supporting: [
					point("2 of 8 ministry responsibilities have someone in them.", ["coverage.filled", "coverage.slots"]),
					point("Your last Vision meeting was 4 days ago.", ["vision.daysSince"]),
				],
			},
			input4,
		).map((v) => v.rule);
	assert.ok(said("You have 29 committed adults.", ["committedAdults.atLeast"]).includes("unknown_as_known"));
	assert.ok(said("You have 29 committed adults.", ["committedAdults.count"]).includes("invented_number"));
	assert.deepEqual(said("You have at least 29 committed adults.", ["committedAdults.atLeast"]), []);
	const target = said("The target is 30 committed adults.", ["committedAdults.target"]);
	assert.ok(target.includes("invented_citation") && target.includes("invented_number"), target.join());
});

test("the scripted drafter past Phase 1 writes the committed-adult count with no target, and its draft passes every check", () => {
	for (const f of [shortOf12, plant(), unknown29]) {
		const input4 = modelInput(f, 4);
		const d = scriptedDraft(input4);
		const points = [d.focus, ...d.supporting, ...d.positives];
		assert.deepEqual(checkDraft(d, input4), [], JSON.stringify(d));
		assert.ok(!points.some((p) => p.citations.includes("committedAdults.target")));
		assert.doesNotMatch([d.summary, ...points.flatMap((p) => [p.title, p.body])].join(" "), /target/i);
		assert.doesNotMatch(d.summary, /Phase [0-35-9]/);
	}
	const adults = [scriptedDraft(modelInput(shortOf12, 4))].flatMap((d) => [d.focus, ...d.supporting, ...d.positives]);
	assert.ok(
		adults.some(
			(p) =>
				p.body ===
					"Your records show 12 committed adults. Recording each new commitment card keeps this count current." &&
				p.citations.join() === "committedAdults.count",
		),
	);
});

test("the scripted drafter at Phase 1 still measures the committed adults against the target of 30", () => {
	const input1 = modelInput(shortOf12, 1);
	const d = scriptedDraft(input1);
	assert.deepEqual(checkDraft(d, input1), []);
	assert.deepEqual(d.focus, {
		title: "Keep growing the committed core",
		body: "Your records show 12 committed adults, and the committed-adult target is 30. You might look at who has been coming to Vision meetings and is close to committing.",
		urgency: "watch",
		citations: ["committedAdults.count", "committedAdults.target", "committedAdults.status"],
	});
});
