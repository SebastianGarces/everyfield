import test, { before } from "node:test";
import assert from "node:assert/strict";
import type { JobRow, Recovery } from "../../../ops/maintenance/jobs.mts";
import { KINDS, runLoad, TEST_SHAPE, type LoadResult } from "./load/harness.mts";
import { summarize, type Summary } from "./load/summary.mts";

let result: LoadResult;
let summary: Summary;
before(async () => {
	result = await runLoad(TEST_SHAPE);
	summary = summarize(result);
});

const CHURCHES = ["A", "B", "C"];
const NAMES: Record<string, string> = { A: "Backlog Church", B: "Burst Church", C: "Steady Church" };
const lostEffect = () => result.interruptions.find((i) => i.kind === "evry_effect")!.church;
const PER_CHURCH = KINDS.filter((k) => k !== "lifecycle_purge" && k !== "wiki_embedding");

test("INV-load: with one church's backlog and another's burst, every church's work of every kind finishes, and the steady church never waits more than a tick", () => {
	for (const church of CHURCHES)
		for (const kind of PER_CHURCH)
			assert.ok(
				summary.rows.some((r) => r.church === church && r.kind === kind && r.succeeded > 0),
				`${church} ran ${kind}`,
			);
	for (const kind of ["lifecycle_purge", "wiki_embedding"])
		assert.ok(summary.rows.filter((r) => r.kind === kind && r.succeeded > 0).length >= 2, `two tenants ran ${kind}`);
	assert.deepEqual(
		summary.rows.filter((r) => r.open > 0),
		[],
		"nothing due is left open",
	);
	for (const r of summary.rows.filter((x) => x.church === "C"))
		assert.ok((r.lagMax ?? 0) <= 1, `C waited ${r.lagMax} ticks for ${r.kind}`);
	assert.deepEqual(
		summary.failures.map((f) => [f.church, f.kind, f.state, f.code]).sort(),
		[
			["B", "assistant_turn", "failed", "interrupted"],
			[lostEffect(), "evry_effect", "failed", "lost"],
		].sort(),
		"only the bursting church's turns beyond the tick's four and the effect whose worker died end failed",
	);
});

test("INV-load: a job whose worker died after its claim, or after the provider accepted the call, runs again with its effect once, and the late worker publishes nothing", () => {
	assert.deepEqual(summary.recovered.map((r) => r.kind).sort(), [
		"evry_effect",
		"feedback_publication",
		"mail",
		"notification",
		"object_cleanup",
		"people_import",
		"wiki_embedding",
	]);
	for (const r of summary.recovered) assert.equal(r.state, "succeeded", `${r.kind} finished after recovery`);
	for (const [name, e] of Object.entries(summary.effects)) assert.equal(e.actual, e.expected, name);
	assert.ok(summary.effects.mail_deliveries!.actual > 0 && summary.effects.feedback_issues!.actual > 0);
	assert.deepEqual(
		Object.entries(summary.stale).filter(([, refused]) => !refused),
		[],
		"no stale worker published",
	);
});

test("INV-load: the operator command lists interrupted and failed jobs with church, kind, state and code, and recovers each", () => {
	const lists = result.operator.filter((o) => o.command === "jobs.mts list").map((o) => o.output as JobRow[]);
	const recoveries = result.operator
		.filter((o) => o.command.startsWith("jobs.mts recover"))
		.map((o) => o.output[0] as Recovery);
	const interrupted = lists[0]!.find((j) => j.kind === "notification" && j.state === "interrupted");
	assert.equal(interrupted?.church, "Backlog Church");
	assert.ok(
		recoveries.some((r) => "recovered" in r && r.recovered === interrupted!.id && r.to === "retry_wait"),
		"the interrupted job went back to its retry path",
	);
	const lost = lists[0]!.find((j) => j.kind === "evry_effect");
	assert.deepEqual([lost?.church, lost?.state, lost?.code], [NAMES[lostEffect()], "failed", "lost"]);
	assert.ok(recoveries.some((r) => "refused" in r && r.refused === "retry_in_evry" && r.job === lost!.id));
	const failed = lists[1]!.filter((j) => j.kind === "mail" && j.state === "failed");
	assert.deepEqual(failed.map((j) => [j.church, j.code, j.attempts, j.max_attempts]).sort(), [
		["Burst Church", "provider_refused", 4, 4],
		["Steady Church", "provider_refused", 1, 4],
	]);
	for (const j of failed) {
		assert.ok(recoveries.some((r) => "recovered" in r && r.recovered === j.id && r.to === "ready"));
		assert.equal(result.jobs.find((x) => x.id === j.id)?.state, "succeeded");
	}
});
