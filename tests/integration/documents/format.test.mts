import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import {
	FORMAT_SCHEMA,
	computeTable,
	docDocument,
	docTemplate,
	everyfieldDoc,
	forkTemplate,
	parseFormula,
	templateHash,
	tileBox,
	type DocNode,
	type DocTemplate,
	type SlotNode,
} from "../../../packages/contracts/src/documents/format/index.ts";
import { asKind, blocksOf, present } from "./support.mts";

const design = new URL("./fixtures/format/", import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, design), "utf8"));
const issues = (doc: unknown) => {
	const parsed = everyfieldDoc.safeParse(doc);
	return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message);
};
const example = (name: string): DocTemplate => read(`examples/${name}.json`);
const ledgerOf = (doc: { body: DocNode }) =>
	asKind(
		blocksOf(doc).find((b) => b.type === "table" && b.attrs.style === "ledger"),
		"table",
	);

test("INV-doc-format: the schema object is the design schema.json plus the later `if` node the design names", () => {
	const { $comment: _comment, ...file } = read("schema.json");
	const { if: conditional, ...nodes } = JSON.parse(JSON.stringify(FORMAT_SCHEMA.nodes));
	assert.deepEqual({ ...JSON.parse(JSON.stringify(FORMAT_SCHEMA)), nodes }, file);
	assert.deepEqual(Object.keys(conditional.attrs), ["field", "test", "value"]);
});

test("INV-doc-format: the four examples parse and each invalid sample fails with its exact message", () => {
	const names = readdirSync(new URL("examples/", design)).sort();
	assert.deepEqual(names, [
		"budget-worksheet.json",
		"commitment-card-sheet.json",
		"conflict-of-interest-policy.json",
		"guest-sign-in-sheet.json",
	]);
	for (const name of names) {
		const doc = read(`examples/${name}`);
		assert.deepEqual(issues(doc), [], name);
		assert.deepEqual(docTemplate.parse(doc), doc, name);
	}
	const expected: Record<string, string> = read("invalid/expected.json");
	assert.equal(Object.keys(expected).length, 4);
	for (const [name, message] of Object.entries(expected)) {
		const found = issues(read(`invalid/${name}`));
		assert.ok(found.length > 0, `${name} is refused`);
		assert.ok(
			found.some((issue) => issue.includes(message)),
			`${name}: expected "${message}", got ${JSON.stringify(found)}`,
		);
	}
	assert.deepEqual(issues(read("invalid/sign-in-row-missing-cell.json")), [
		"body.content[0] (table).content[0] (row 1): the row has 4 cells but the table has 5 columns",
	]);
});

test("AC:CASE-DOC-004 the card sheet puts four 4.25 x 5.5 in cards on one Letter page", () => {
	const card = example("commitment-card-sheet");
	assert.equal(present(card.page.tile).across * present(card.page.tile).down, 4);
	assert.deepEqual(tileBox(card.page), { width: 306, height: 396 });
});

test("AC:CASE-DOC-013 a changed amount updates its category total and the grand total", () => {
	const budget = structuredClone(example("budget-worksheet"));
	const table = ledgerOf(budget);
	const rows = present(table.content);
	const at = (label: string) =>
		rows.findIndex((r) => {
			const first = r.content[0]?.content?.[0];
			return first?.type === "text" && first.text === label;
		});
	const set = (label: string, value: number) => (present(present(rows[at(label)]).content[1]).attrs = { value });
	set("Tithes and offerings", 4000);
	set("Grants", 1000);
	set("Rent or facility", 1500);
	let out = computeTable(table);
	assert.deepEqual(out[at("Tithes and offerings")], [null, 4000, 48000]);
	assert.deepEqual(out[at("Total income")], [null, 5000, 60000]);
	assert.deepEqual(out[at("Total expenses")], [null, 1500, 18000]);
	assert.deepEqual(out[at("Net (income minus expenses)")], [null, 3500, 42000]);
	set("Rent or facility", 2000);
	out = computeTable(table);
	assert.deepEqual(out[at("Total expenses")], [null, 2000, 24000]);
	assert.deepEqual(out[at("Net (income minus expenses)")], [null, 3000, 36000]);
	assert.deepEqual(issues(budget), []);
});

test("INV-doc-format: formulas follow arithmetic order, sum a column range and name their faults", () => {
	const money = (id: string) => ({ id, label: id, type: "money" as const, width: 0 });
	const table = {
		type: "table" as const,
		attrs: {
			style: "ledger" as const,
			columns: [
				money("m1"),
				money("m2"),
				money("m3"),
				{ id: "year", label: "Year", type: "formula" as const, formula: "sum(m1:m3)", width: 0 },
				{ id: "avg", label: "Average", type: "formula" as const, formula: "year / 3 + 2 * 0", width: 0 },
			],
		},
		content: [
			{
				type: "row" as const,
				content: [10, 20, 30, null, null].map((value) => ({ type: "cell" as const, attrs: { value } })),
			},
		],
	};
	assert.deepEqual(computeTable(table)[0], [10, 20, 30, 60, 20]);
	assert.deepEqual(parseFormula("-(a + 2) * b"), {
		op: "*",
		a: { op: "neg", a: { op: "+", a: { op: "col", id: "a" }, b: { op: "num", v: 2 } } },
		b: { op: "col", id: "b" },
	});
	assert.throws(() => parseFormula("monthly *"), /ends too early/);
	assert.throws(() => parseFormula("monthly $ 2"), /unexpected character at position 8/);
	assert.throws(() => parseFormula("a b"), /extra text after a complete expression/);
});

test("AC:CASE-DOC-022 a fork records its template, version and hash, freezes its data and survives a full wipe", async () => {
	const template = example("conflict-of-interest-policy");
	const doc = await forkTemplate(template, { data: { church_name: "Harbor City Church", unknown: "x" } });
	assert.equal(doc.kind, "document");
	assert.deepEqual(doc.origin, {
		template: "conflict-of-interest-policy",
		version: 1,
		hash: await templateHash(template),
	});
	assert.match(doc.origin!.hash, /^sha256:[0-9a-f]{64}$/);
	assert.deepEqual(doc.data, { church_name: "Harbor City Church" });
	assert.deepEqual(docDocument.parse(doc), doc);
	doc.body = { type: "doc", content: [] };
	doc.page.footer = null;
	assert.deepEqual(issues(doc), []);
	assert.ok(blocksOf(template).length > 0, "the fork is a copy");
	const reordered = docTemplate.parse(Object.fromEntries(Object.entries(template).reverse()));
	const edited = { ...template, _editor: 1 };
	assert.equal(await templateHash(reordered), await templateHash(edited));
	assert.notEqual(await templateHash({ ...template, version: 2 }), doc.origin!.hash);
});

test("INV-doc-format: the kind parsers refuse the other kind", async () => {
	const template = example("guest-sign-in-sheet");
	assert.match(docDocument.safeParse(template).error?.issues[0]?.message ?? "", /takes a document, not a template/);
	const doc = await forkTemplate(template, {});
	assert.equal(docDocument.safeParse(doc).success, true);
	assert.equal(docTemplate.safeParse(doc).success, false);
	assert.equal(everyfieldDoc.safeParse([{ kind: "paragraph", text: "old body" }]).success, false);
});

type Draft = {
	kind: string;
	data?: object;
	exports: string[];
	fields: object[];
	page: { size: string; tile: object | null };
	body: { content: DraftBlock[] };
};
type DraftBlock = { type: string; attrs?: object; content?: object[] };
type DraftTable = { type: string; attrs: { columns: object[] }; content?: object[] };
const isTable = (block: DraftBlock): block is DraftTable => block.type === "table";

test("INV-doc-format: the validator names each structural fault and each size limit", () => {
	const base = read("examples/guest-sign-in-sheet.json");
	const long = "x".repeat(20_001);
	const cases: [(d: Draft) => void, RegExp][] = [
		[(d) => (d.data = {}), /a template holds no merge values/],
		[(d) => ((d.kind = "document"), delete d.data), /a document states its origin/],
		[(d) => d.fields.push({ ...d.fields[0] }), /the field key "church_name" is declared twice/],
		[
			(d) => d.body.content.push({ type: "paragraph", content: [{ type: "pageNumber" }] }),
			/a page number can sit only/,
		],
		[
			(d) =>
				d.body.content.push({ type: "writeIn", attrs: { label: "Date", key: "meeting_date", kind: "date", width: 0 } }),
			/the write-in key "meeting_date" is already used/,
		],
		[
			(d) => {
				const t = present(d.body.content.find(isTable));
				t.content = [
					{ type: "row", attrs: { role: "subtotal" }, content: t.attrs.columns.map(() => ({ type: "cell" })) },
				];
			},
			/a subtotal row needs a ledger table/,
		],
		[
			(d) => {
				const t = present(d.body.content.find(isTable));
				t.attrs.columns.push({ id: "late", label: "Late", type: "formula", formula: "later", width: 0 });
				t.attrs.columns.push({ id: "later", label: "Later", type: "number", width: 0 });
			},
			/a formula reads only columns to its left/,
		],
		[(d) => (d.exports = ["xlsx"]), /XLSX export needs at least one ledger table/],
		[(d) => d.body.content.push({ type: "chart" }), /unknown node type "chart"/],
		[(d) => d.body.content.push({ type: "listItem", content: [] }), /a listItem node is not allowed here/],
		[
			(d) => d.body.content.push({ type: "box", content: [{ type: "box" }] }),
			/a box node cannot sit inside this container/,
		],
		[
			(d) => ((d.page.size = "card-4x6"), (d.page.tile = { across: 4, down: 6, padding: 0, cutMarks: false })),
			/a tile needs at least 72 x 72 pt/,
		],
		[
			(d) =>
				d.body.content.push({
					type: "paragraph",
					content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
				}),
			/does not match/,
		],
		[(d) => d.body.content.push({ type: "paragraph", content: [{ type: "text", text: long }] }), /longer than 20000/],
		[
			(d) => (d.body.content = Array.from({ length: 5001 }, () => ({ type: "spacer" }))),
			/the document holds 5\d{3} nodes; the limit is 5000/,
		],
		[
			(d) =>
				(d.body.content = Array.from({ length: 120 }, () => ({
					type: "paragraph",
					content: [{ type: "text", text: "y".repeat(19_000) }],
				}))),
			/bytes; the limit is 2000000/,
		],
	];
	for (const [mutate, message] of cases) {
		const doc: Draft = structuredClone(base);
		mutate(doc);
		const found = issues(doc);
		assert.ok(
			found.some((e) => message.test(e)),
			`${message}: got ${JSON.stringify(found).slice(0, 400)}`,
		);
	}
});

test("AC:CASE-DOC-020 a slot takes an optional key, a lowercase slug, and keeps it through a parse and a fork", async () => {
	const template = example("conflict-of-interest-policy");
	const keyed: SlotNode = {
		type: "slot",
		attrs: { label: "Statement of faith", key: "statement-of-faith" },
		content: [],
	};
	const unkeyed: SlotNode = { type: "slot", attrs: { label: "Statement of faith" }, content: [] };
	blocksOf(template).push(keyed, unkeyed);
	assert.deepEqual(issues(template), []);
	const doc = await forkTemplate(template, { data: { church_name: "Harbor City Church" } });
	const parsed = docDocument.parse(JSON.parse(JSON.stringify(doc)));
	const slots = parsed.body.content!.filter((b) => b.type === "slot");
	assert.deepEqual(slots, [keyed, unkeyed], "the key stays as stored, and no key is added where none was");
	for (const bad of ["Statement of faith", "statement_of_faith", ""]) {
		const withBad = example("conflict-of-interest-policy");
		blocksOf(withBad).push({ type: "slot", attrs: { key: bad }, content: [] });
		assert.match(issues(withBad).join("\n"), /is not an id \(lowercase letters, digits and hyphens\)/, bad);
	}
});
