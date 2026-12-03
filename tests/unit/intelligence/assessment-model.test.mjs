import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { coldStartGuidance, coldStartTitle } from "../../../packages/contracts/src/intelligence/cold-start.ts";
import {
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
		newestText({ state: "preparing", retryAt: null, grounding: null }, true),
		/being prepared\. The assessment below is still the latest complete one\./,
	);
	assert.match(newestText({ state: "failed", retryAt: null, grounding: "grounded" }, true), /couldn't be finished/);
	assert.match(newestText({ state: "needs_review", retryAt: null, grounding: "grounded" }, true), /Everyfield team/);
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
