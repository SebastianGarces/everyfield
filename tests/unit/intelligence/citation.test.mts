import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { citationView } from "../../../packages/contracts/src/intelligence/assessment.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { CitationBody } = await import("../../../apps/web/src/features/intelligence/CitationBody.tsx");

const fact = (key: string, label: string, value: number) =>
	citationView.parse({
		status: "verified",
		kind: "fact",
		key,
		label,
		value,
		people: { shown: [], hidden: 0 },
		asOf: "2026-12-04T18:00:00.000Z",
		measuredOn: "2026-12-04",
	});
const text = (view: unknown) =>
	renderToStaticMarkup(createElement(CitationBody, { view }))
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();

test("INV-readable: a fact citation names where it was counted and when, never a formula version", () => {
	const seen = text(fact("vision.daysSince", "Days since the last Vision meeting", 6));
	assert.equal(seen, "6 Days since the last Vision meeting. Counted from your Meetings records as of Dec 4, 2026.");
	assert.match(
		text(fact("cohesion.disengaged", "Committed people with no recent attendance", 0)),
		/Counted from your People and Meetings records as of Dec 4, 2026\./,
	);
	assert.doesNotMatch(seen, /plant-facts|formula|Measured with/);
});
