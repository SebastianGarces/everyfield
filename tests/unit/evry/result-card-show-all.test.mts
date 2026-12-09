import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseQuery } from "../../../apps/web/src/features/people/model.ts";
import { cardView } from "../../../apps/web/src/features/evry/conversation/resultView.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const { ResultCard } = await import("../../../apps/web/src/features/evry/conversation/ResultCard.tsx");

const id = (n: number) => `77777777-7777-4777-8777-${String(n).padStart(12, "0")}`;
const prospects = (count: number) =>
	Array.from({ length: count }, (_, n) => ({
		kind: "person",
		id: id(n),
		label: `Prospect ${n + 1}`,
		fields: { city: null, stage: "prospect" },
	}));
const result = (operation: string, rows: unknown[], total = rows.length) => ({
	operation,
	status: "available",
	rows,
	total,
	page: 1,
	next: rows.length < total ? 2 : null,
	completeness: rows.length < total ? "partial" : "complete",
	exclusions: [],
});
const render = (operation: string, saved: ReturnType<typeof result>, input?: unknown) =>
	renderToStaticMarkup(
		createElement(
			AppRouterContext.Provider,
			{ value: router },
			createElement(ResultCard, { operation, input, result: saved, originalTotal: null, photos: {} }),
		),
	).replaceAll("<!-- -->", "");
const showAlls = (html: string) => [...html.matchAll(/Show all ([\d,]+)/g)].map((m) => Number(m[1]!.replace(",", "")));
const anchors = (html: string) =>
	[...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => [m[1]!.replaceAll("&amp;", "&"), m[2]]);

test("INV-counts: a 24-row page of 43 prospects reads 24 of 43 and offers Show all 43, linking to the People list for prospects", () => {
	const saved = result("people.listPeople", prospects(24), 43);
	const html = render("people.listPeople", saved, { stages: ["prospect"], limit: 24 });
	assert.match(html, />24 of 43</);
	assert.deepEqual(showAlls(html), [43]);
	assert.match(html, /<button[^>]*>Show these 24<\/button>/);
	assert.deepEqual(
		anchors(html).filter(([, label]) => label!.startsWith("Show")),
		[["/people?stage=prospect", "Show all 43"]],
	);
	assert.match(html, /More people match\. Ask Evry for page 2\./);
});

test("INV-counts: the Show-all link carries search, stages and adult as q, stage and adult, and parses back to the same filters", () => {
	const input = {
		search: "Ana Lee",
		stages: ["prospect", "core_group"],
		adultClassification: "child",
		page: 2,
		limit: 24,
	};
	const view = cardView("people.listPeople", result("people.listPeople", prospects(24), 43) as never, null, input);
	assert.ok(view.showAll);
	const url = new URL(view.showAll.href, "https://everyfield.test");
	assert.equal(url.pathname, "/people");
	const query = parseQuery(url.searchParams);
	assert.deepEqual(
		[query.search, query.stages, query.classification, query.view, query.page, query.archived],
		["Ana Lee", ["prospect", "core_group"], "child", "list", 1, "exclude"],
	);
	assert.deepEqual([query.sources, query.tags, query.commitment, query.withoutLogins], [[], [], "any", false]);
	const none = cardView("people.listPeople", result("people.listPeople", prospects(24), 43) as never, null, {});
	assert.equal(none.showAll?.href, "/people");
});

test("INV-counts: a partial people read under a filter the People page has no URL for offers no Show-all link and shows these 24", () => {
	for (const input of [
		{ city: "Countville" },
		{ stages: ["prospect"], skillCategories: ["tech"] },
		{ skillNames: ["sound"] },
		{ hasPhoto: false },
		{ inHousehold: true },
		{ movedInto: { stage: "core_group" } },
		undefined,
	]) {
		const html = render("people.listPeople", result("people.listPeople", prospects(24), 43), input);
		assert.deepEqual(showAlls(html), [], JSON.stringify(input));
		assert.match(html, /<button[^>]*>Show these 24<\/button>/);
		assert.equal(anchors(html).filter(([, label]) => label!.startsWith("Show")).length, 0);
		assert.match(html, /More people match\. Ask Evry for page 2\./);
	}
});

test("INV-counts: an unfold button says Show all only when it shows every match; a complete card keeps Show all N", () => {
	const complete = render("people.listPeople", result("people.listPeople", prospects(8)), { stages: ["prospect"] });
	assert.deepEqual(showAlls(complete), [8]);
	assert.match(complete, /<button[^>]*>Show all 8<\/button>/);
	assert.equal(anchors(complete).filter(([, label]) => label!.startsWith("Show")).length, 0);

	const households = Array.from({ length: 8 }, (_, n) => ({
		kind: "household",
		id: id(n),
		label: `Household ${n + 1}`,
		fields: { name: `Household ${n + 1}`, city: null, memberCount: "2", revision: "1" },
	}));
	const partial = render("people.listHouseholds", result("people.listHouseholds", households, 30), {});
	assert.match(partial, />8 of 30</);
	assert.deepEqual(showAlls(partial), []);
	assert.match(partial, /<button[^>]*>Show these 8<\/button>/);

	const few = render("people.listPeople", result("people.listPeople", prospects(4), 43), { stages: ["prospect"] });
	assert.doesNotMatch(few, /Show these/);
	assert.deepEqual(showAlls(few), [43]);
});
