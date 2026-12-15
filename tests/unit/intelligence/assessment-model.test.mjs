import "../runs-in/react-server.mjs";
import { citesVisionInterval, focusDays } from "../../../apps/web/src/features/intelligence/focus-days.ts";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { coldStartGuidance, coldStartTitle } from "../../../packages/contracts/src/intelligence/cold-start.ts";
import {
	deltaText,
	factText,
	newestText,
	refreshProblem,
	trendText,
} from "../../../apps/web/src/features/intelligence/assessment-model.ts";
import { facts } from "./views-fixture.mjs";

const nextSteps = (measured) => coldStartGuidance(null, measured, 1).steps;

test("AC:PI-CASE-025 cold start says not prepared, on its way or couldn't be prepared, never a result", () => {
	assert.equal(coldStartTitle(null).title, "Your first assessment hasn't been prepared yet");
	assert.equal(
		coldStartTitle({ state: "preparing", retryAt: null, grounding: null }).title,
		"Your first assessment is on its way",
	);
	assert.equal(
		coldStartTitle({ state: "deferred", retryAt: "2026-11-02T18:00:00.000Z", grounding: "grounded" }).title,
		"Your first assessment is on its way",
	);
	assert.equal(
		coldStartTitle({ state: "failed", retryAt: null, grounding: "grounded" }).title,
		"Your first assessment couldn't be prepared yet",
	);
});

test("AC:ASMT-005 a newer run that is pending or failed is its own line, and the complete result stays", () => {
	assert.equal(newestText(null, true), null);
	assert.match(
		newestText({ state: "preparing", retryAt: null, grounding: null, cause: null }, true),
		/being prepared\. The assessment below is still the latest complete one\./,
	);
	assert.match(
		newestText({ state: "failed", retryAt: null, grounding: "grounded", cause: "saving" }, true),
		/couldn't be finished/,
	);
	assert.match(
		newestText({ state: "needs_review", retryAt: null, grounding: "grounded", cause: "saving" }, true),
		/Everyfield team/,
	);
});

test("INV-freshness: a refresh that failed says so plainly and never claims a new assessment was requested", () => {
	assert.equal(refreshProblem({ status: "ok", value: null }), null);
	assert.match(refreshProblem({ status: "lost" }), /couldn't request .*unchanged\. Try again/);
	assert.match(refreshProblem({ status: "signed_out" }), /nothing was requested/);
	assert.match(
		refreshProblem({ status: "refused", code: "access_denied", error: { code: "access_denied" } }),
		/You can't request a new assessment/,
	);
});

test("next steps name only gaps the measured facts show", () => {
	assert.deepEqual(
		nextSteps(facts).map((s) => s.href),
		["/tasks/follow-ups", "/ministries", "/intelligence/attestations"],
	);
	assert.match(nextSteps(facts)[1].detail, /^2 of 8 have someone assigned\.$/);
	assert.match(nextSteps(facts)[2].title, /^Answer 6 attestations$/);
});

const appDir = fileURLToPath(new URL("../../../apps/web/src/app/", import.meta.url));
const staticPages = new Set(
	readdirSync(appDir, { recursive: true })
		.filter((f) => f.endsWith("page.tsx") && !f.includes("["))
		.map(
			(f) =>
				`/${f
					.split("/")
					.slice(0, -1)
					.filter((s) => !s.startsWith("("))
					.join("/")}`,
		),
);

test("every next step opens a page that exists, and follow-ups open the follow-ups list", () => {
	const all = nextSteps({
		...facts,
		committedAdults: { ...facts.committedAdults, status: "not_met", needsClassifying: [{ id: "p", name: "P" }] },
		vision: { ...facts.vision, status: "unknown" },
	});
	assert.equal(all.length, 6);
	for (const s of all) assert.ok(staticPages.has(s.href), `${s.title} links to ${s.href}, which has no page`);
	assert.equal(all.find((s) => s.title === "Track follow-ups after meetings")?.href, "/tasks/follow-ups");
});

test("fact values and trend cells read as words, Unknown and Not measured never as zero", () => {
	assert.equal(factText(null), "Unknown");
	assert.equal(factText(0), "0");
	assert.equal(factText("2026-11-02"), "Mon, Nov 2, 2026");
	assert.equal(factText("not_met"), "Not met");
	assert.equal(factText([18, 16]), "18, 16");
	assert.equal(trendText({ state: "not_measured" }), "Not measured");
	assert.equal(trendText({ state: "unknown" }), "Unknown");
	assert.equal(trendText({ state: "measured", value: 0 }), "0");
});

test("AC:ASMT-010 AC:PI-CASE-028 a failed newest run names its kind of problem, says Everyfield retries and keeps the complete result", () => {
	const failed = (cause) => newestText({ state: "failed", retryAt: null, grounding: "grounded", cause }, true);
	assert.equal(
		failed("model_service"),
		"The newest assessment couldn't be finished. It stopped because the model service it relies on was unavailable. Everyfield will try again. The assessment below is still the latest complete one.",
	);
	assert.match(failed("output_check"), /It stopped because its draft did not pass Everyfield's output checks\./);
	assert.match(failed("saving"), /It stopped because it could not be saved\./);
	assert.match(failed("time_limit"), /It stopped because it ran past its time limit\./);
	assert.match(
		newestText({ state: "needs_review", retryAt: null, grounding: "grounded", cause: "time_limit" }, true),
		/Everyfield team is looking at them\. It stopped because it ran past its time limit\./,
	);
});

test("AC:ASMT-002 what changed names the previous assessment's date, or says it is the first or that nothing changed", () => {
	const delta = {
		previousRunId: "00000000-0000-4000-8000-000000000001",
		previousAsOf: "2026-11-02T04:00:00.000Z",
		previousMeasuredOn: "2026-11-01",
		changed: [{ key: "committedAdults.count", label: "Committed adults", before: 12, after: 14 }],
	};
	assert.equal(deltaText(delta), "1 measured fact changed since the assessment of Nov 1, 2026.");
	assert.equal(deltaText({ ...delta, changed: [] }), "No measured fact changed since the assessment of Nov 1, 2026.");
	assert.match(deltaText(null), /first complete assessment/);
});

test("INV-intelligence: only a cited Vision interval on this assessment supplies the focus metric", () => {
	const key = "vision.daysSince";
	const label = "Days since the last Vision meeting";
	const fact = { status: "verified", kind: "fact", key, label };
	assert.equal(citesVisionInterval({ citations: [fact] }), true);
	for (const value of [0, 17, 40]) {
		assert.deepEqual(focusDays({ ...fact, value }), { days: value, label });
	}
	for (const other of [
		{ ...fact, kind: "passage" },
		{ ...fact, key: "growth.daysSince" },
	]) {
		assert.equal(citesVisionInterval({ citations: [other] }), false);
		assert.equal(focusDays({ ...other, value: 40 }), null);
	}
	assert.equal(focusDays(undefined), null);
	assert.equal(focusDays({ ...fact, value: null }), null);
	assert.equal(focusDays({ status: "unverifiable", key }), null);
});
