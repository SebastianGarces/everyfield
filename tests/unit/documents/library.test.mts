import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	choose,
	filterTemplates,
	libraryOrder,
	parseQuery,
	type Template,
} from "../../../apps/web/src/features/documents/model.ts";

function template(id: string, category: Template["category"], name: string): Template {
	return {
		id,
		category,
		name,
		description: name,
		phase: 1,
		formats: ["pdf"],
		pageCount: 1,
		wikiSlug: null,
		mergeFields: [],
		documentClass: "operational",
		pageSize: { width: 612, height: 792 },
		fillable: true,
		outline: [name],
	};
}

test("Documents opens the first vision template and respects links and filters in library order", () => {
	const commitment = template("commitment-card", "commitment", "Core Group Commitment Card");
	const response = template("response-card", "vision_meeting", "Response Card");
	const sheet = template("guest-sign-in-sheet", "vision_meeting", "Guest Sign-in Sheet");
	const templates = libraryOrder([commitment, response, sheet]);
	const result = (search: string) => {
		const query = parseQuery(new URLSearchParams(search));
		const matches = filterTemplates(templates, query);
		return { matches, selected: choose(matches, query.template) };
	};
	assert.deepEqual(result(""), { matches: [response, sheet, commitment], selected: response });
	assert.equal(result("template=commitment-card").selected, commitment);
	assert.deepEqual(result("category=commitment&template=response-card"), {
		matches: [commitment],
		selected: commitment,
	});
	assert.deepEqual(result("q=Guest"), { matches: [sheet], selected: sheet });
	assert.deepEqual(result("category=commitment&q=Guest"), { matches: [], selected: null });
});
