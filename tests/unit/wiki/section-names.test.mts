import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
	findGroup,
	treeGroups,
	treeModel,
	wikiSectionName,
	type WikiArticle,
} from "../../../packages/contracts/src/wiki/index.ts";
import { listed } from "../../../apps/web/src/features/wiki/model.ts";

const payload = JSON.parse(
	readFileSync(new URL("../../../docs/reference/wiki/seed.json", import.meta.url), "utf8"),
) as {
	sections: { id: string; name: string }[];
};
const ID_LIKE = /[0-9a-f]{8}-|\/|_|\b[a-z]+-[a-z]+\b/;

test("every installed Wiki section reads as the name the approved source gives it, never its id", () => {
	assert.equal(payload.sections.length, 21);
	for (const section of payload.sections) {
		assert.equal(wikiSectionName(section.id), section.name);
		assert.doesNotMatch(section.name, ID_LIKE);
	}
	assert.equal(wikiSectionName("framework/start"), "Framework · Start");
	assert.equal(wikiSectionName("00000000-0000-4000-8000-000000000000"), null, "an unknown id is never shown");
});

test("an org article listed in Wiki shows its section name and summary, not the section id", () => {
	const training = payload.sections.find((s) => s.name === "Training")!;
	const card = listed({
		articleId: "6f1d0c52-4a52-4a3c-9a7c-0d0a3cfb6b11",
		title: "Planting with a coach",
		slug: "planting-with-a-coach-6f1d0c52",
		excerpt: "How a coach walks with you.",
		observedFraction: "0",
		completed: false,
		updatedLabel: false,
		originalBy: "Cornerstone Network",
		sectionKey: training.id,
	} as WikiArticle);
	assert.equal(card.section, "Training");
	assert.equal(card.excerpt, "How a coach walks with you.");
	assert.doesNotMatch(JSON.stringify([card.section, card.slug]), new RegExp(training.id));
});

test("the Wiki groups Phase 4 articles under Pre-launch, spelled as the Overview spells it", () => {
	const article = {
		articleId: "a4",
		title: "Pre-Launch Services",
		slug: "pre-launch-services",
		phase: 4,
		hidden: false,
	};
	const groups = treeGroups(treeModel([{ name: "Journey 4", articles: [article] }], new Set()));
	assert.deepEqual(
		groups.map((g) => g.label),
		["Phase 4 · Pre-launch"],
	);
	assert.equal(findGroup(groups, "Pre-launch")?.phase, 4);
	assert.equal(groups[0]!.items[0]!.title, "Pre-Launch Services", "an article title keeps its own words");
});
