import "../runs-in/domain.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readCatalog } from "../../../packages/domain/src/phases/catalog.ts";
import { trendValue } from "../../../packages/contracts/src/intelligence/views.ts";
import { alertsOf, criteriaOf, lensesOf, trendOf } from "../../../packages/domain/src/intelligence/views.ts";
import { draft, facts } from "./views-fixture.mjs";

test("AC:PI-CASE-019 eight tiles: measured where the snapshot counted, attested where only an answer stands, Unknown otherwise, and Unknown is never a pass", () => {
	const tiles = Object.fromEntries(lensesOf(1, facts, draft as never).map((l) => [l.key, l]));
	assert.equal(Object.keys(tiles).length, 8);
	assert.deepEqual(
		Object.values(tiles).map((l) => [l.key, l.quality, l.standing]),
		[
			["vision", "measured", "strength"],
			["ownership", "unknown", "insufficient"],
			["critical_mass", "measured", "attention"],
			["cohesion", "unknown", "insufficient"],
			["prayer", "attested", "not_raised"],
			["generosity", "unknown", "insufficient"],
			["leadership", "measured", "watch"],
			["training", "unknown", "insufficient"],
		],
	);
	assert.deepEqual(tiles.vision!.points, [3, 1], "strongest first: the strength, then the note");
	assert.deepEqual(
		tiles.prayer!.attestations.map((a) => [a.key, a.answered, a.asOf, a.needsRenewing]),
		[
			["prayer_rhythm_established", true, "2026-09-18", true],
			["prayer_in_gatherings", false, null, false],
		],
	);
	assert.deepEqual(tiles.leadership!.evidence, [
		{ key: "coverage.filled", label: "Ministry responsibilities filled", value: 2 },
		{ key: "coverage.people", label: "Distinct people across the responsibilities", value: 2 },
		{ key: "coverage.prayerLeader", label: "Prayer leaders", value: 0 },
	]);
});

test("a snapshot from another formula reads nothing measured, never a made-up result", () => {
	const tiles = lensesOf(1, { formulaVersion: "plant-facts/0" }, draft as never);
	assert.ok(tiles.every((l) => l.quality === "unknown" && l.evidence.length === 0));
	assert.ok(tiles.every((l) => l.standing !== "strength"));
	assert.equal(tiles.find((l) => l.key === "critical_mass")!.standing, "attention", "a concern stays raised");
});

test("INV-lens-standing: a tile with nothing measured or attested never takes Strength from a going-well point that cites it", () => {
	const positive = { title: "People keep coming", body: "Worth noticing.", urgency: "positive" };
	const cite = { ...draft, positives: [{ ...positive, citations: ["cohesion.status"] }] };
	const cohesion = (d: unknown, f: unknown = facts) => lensesOf(1, f, d as never).find((l) => l.key === "cohesion")!;
	const { quality, standing, points } = cohesion(cite);
	assert.deepEqual([quality, standing, points], ["unknown", "insufficient", [3]]);
	const measured = { ...facts, cohesion: { status: "steady", reason: null, disengaged: [], committed: 30 } };
	assert.deepEqual([cohesion(cite, measured).quality, cohesion(cite, measured).standing], ["measured", "strength"]);
});

test("INV-trends: a fact an older snapshot lacks is Not measured and an Unknown fact is Unknown, with no number", () => {
	assert.deepEqual(
		trendOf([
			{ status: "not_met", value: 0 },
			null,
			{ status: "unknown", value: null },
			{ status: "unknown", value: 0 },
			{ status: "not_met", value: 0 },
			{ status: "unknown", value: 0 },
		]),
		[
			{ state: "measured", value: 0 },
			{ state: "not_measured" },
			{ state: "unknown" },
			{ state: "unknown" },
			{ state: "measured", value: 0 },
			{ state: "unknown" },
		],
	);
	for (const state of ["unknown", "not_measured"])
		assert.equal(trendValue.safeParse({ state, value: 0 }).success, false, state);
});

test("AC:PI-CASE-020 INV-alerts: each of the six families raises its own severity from the snapshot, Unknown raises nothing, and a clean snapshot raises an empty list", () => {
	const raised = (patch: Record<string, unknown>) =>
		alertsOf(1, { ...facts, ...patch })!.map((a) => [a.family, a.severity, a.evidence.map((e) => e.value)]);
	const met = { coverage: { ...facts.coverage, status: "met", filled: 8 } };
	const person = { id: "00000000-0000-4000-8000-000000000002", name: "Ana" };
	const measured = (onTime: number, n: number) => ({
		followUps: { ...facts.followUps, status: "measured", onTime, measured: n, total: n },
	});
	const cases: [string, Record<string, unknown>, unknown[]][] = [
		["clean", met, []],
		["coverage not met", {}, [["leadership", "medium", [2, 8]]]],
		[
			"growth stalled",
			{ ...met, growth: { ...facts.growth, status: "stalled", daysSince: 64 } },
			[["critical_mass", "high", [64]]],
		],
		[
			"growth slowed",
			{ ...met, growth: { ...facts.growth, status: "slowed", daysSince: 40 } },
			[["critical_mass", "medium", [40]]],
		],
		["growth unknown", { ...met, growth: { ...facts.growth, status: "unknown", daysSince: null } }, []],
		[
			"vision direct",
			{ ...met, vision: { ...facts.vision, status: "direct", daysSince: 61 } },
			[["vision", "high", [61]]],
		],
		[
			"vision watch",
			{ ...met, vision: { ...facts.vision, status: "watch", daysSince: 35 } },
			[["vision", "medium", [35]]],
		],
		[
			"vision over target",
			{ ...met, vision: { ...facts.vision, status: "over_target", daysSince: 20 } },
			[["vision", "medium", [20]]],
		],
		["vision unknown", { ...met, vision: { ...facts.vision, status: "unknown", daysSince: null } }, []],
		["follow-ups late", { ...met, ...measured(3, 5) }, [["ownership", "medium", [3, 5]]]],
		["follow-ups on time", { ...met, ...measured(5, 5) }, []],
		["follow-ups unknown", { ...met, followUps: { ...facts.followUps, onTime: 0, measured: 4 } }, []],
		[
			"cohesion flagged",
			{
				...met,
				cohesion: { ...facts.cohesion, status: "flagged", reason: null, disengaged: [person, person, person] },
			},
			[["cohesion", "high", [3, 30]]],
		],
		[
			"training not met",
			{ ...met, training: { ...facts.training, status: "not_met", complete: 1, total: 4 } },
			[["training", "medium", [1, 4]]],
		],
		["training unknown", met, []],
	];
	for (const [name, patch, expected] of cases) assert.deepEqual(raised(patch), expected, name);
	const late = {
		...facts,
		growth: { ...facts.growth, status: "stalled", daysSince: 64 },
		vision: { ...facts.vision, status: "watch", daysSince: 35 },
		...measured(3, 5),
		training: { ...facts.training, status: "not_met", complete: 1, total: 4 },
	};
	const all = alertsOf(1, late)!;
	assert.deepEqual(alertsOf(4, late), all, "a later phase raises the same alerts with the same evidence");
	assert.deepEqual(
		all.map((a) => [a.family, a.severity]),
		[
			["critical_mass", "high"],
			["vision", "medium"],
			["ownership", "medium"],
			["leadership", "medium"],
			["training", "medium"],
		],
		"Attention first, then Watch, each in lens order",
	);
	assert.deepEqual(all[2]!.evidence, [
		{ key: "followUps.onTime", label: "Follow-ups done within 48 hours", value: 3 },
		{ key: "followUps.measured", label: "Follow-ups measured", value: 5 },
	]);
	assert.equal(alertsOf(1, { formulaVersion: "plant-facts/0" }), null, "a snapshot it cannot read records no alerts");
});

test("AC:B01-005 the assessed phase's criteria as the snapshot measured them, with the facts behind each; Phase 6 has none", async () => {
	const catalog = await readCatalog();
	assert.deepEqual(
		criteriaOf(catalog, 2, facts).map((x) => [x.key, x.status, x.evidence.map((e) => `${e.key}=${e.value}`)]),
		[
			["all_team_leaders", "not_met", ["coverage.filled=2", "coverage.slots=8", "coverage.people=2"]],
			["launch_date_set", "met", ["launch.targetOn=Sun, Mar 7, 2027"]],
		],
	);
	assert.deepEqual(
		criteriaOf(catalog, 1, facts).map((x) => [x.key, x.status]),
		[
			["committed_adults", "met"],
			["growth_trajectory", "met"],
			["financial_base", "unknown"],
			["worship_leader", "unknown"],
			["geographic_area", "unknown"],
		],
	);
	assert.deepEqual(criteriaOf(catalog, 6, facts), []);
});

test("Phase 5 shows First service held with the milestone it rests on; a snapshot stored before that fact reads Unknown", async () => {
	const catalog = await readCatalog();
	const reached = {
		...facts,
		formulaVersion: "plant-facts/2",
		firstService: { path: "milestone", status: "met", milestone: "Constituted as a church", heldOn: "2026-10-11" },
		criteria: { ...facts.criteria, first_service_complete: "met" },
	};
	const row = (snapshot: unknown) => criteriaOf(catalog, 5, snapshot).find((x) => x.key === "first_service_complete")!;
	assert.deepEqual(row(reached), {
		key: "first_service_complete",
		label: "First service held",
		status: "met",
		evidence: [
			{ key: "firstService.milestone", label: "Gathering milestone", value: "Constituted as a church" },
			{ key: "firstService.heldOn", label: "Milestone reached", value: "Sun, Oct 11, 2026" },
		],
	});
	const held = {
		...reached,
		firstService: { path: "launch_sunday", status: "met", heldOn: "2026-10-04" },
	};
	assert.deepEqual(row(held).evidence, [
		{ key: "firstService.heldOn", label: "Launch Sunday held", value: "Sun, Oct 4, 2026" },
	]);
	assert.equal(facts.formulaVersion, "plant-facts/1");
	assert.deepEqual(row(facts), {
		key: "first_service_complete",
		label: "First service held",
		status: "unknown",
		evidence: [],
	});
	assert.equal(criteriaOf(catalog, 2, facts).find((x) => x.key === "launch_date_set")!.status, "met");
});
