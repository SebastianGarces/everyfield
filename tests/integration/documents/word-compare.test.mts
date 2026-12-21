import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	compareWithTemplate,
	wordChanges,
	type BlockNode,
	type DocDifference,
	type DocDocument,
	type DocTemplate,
	type InlineNode,
	type Mark,
	type ParagraphNode,
	type PageSetup,
	type Token,
	type WordChanges,
} from "../../../packages/contracts/src/documents/format/index.ts";

const t = (text: string, marks?: Mark[]): InlineNode => ({ type: "text", text, ...(marks ? { marks } : {}) });
const field = (key: string): InlineNode => ({ type: "field", attrs: { key } });
const p = (...content: InlineNode[]): ParagraphNode => ({ type: "paragraph", content });
const h = (level: 1 | 2 | 3, text: string): BlockNode => ({
	type: "heading",
	attrs: { level },
	content: [t(text)],
});
const bullets = (...items: string[]): BlockNode => ({
	type: "bulletList",
	content: items.map((text) => ({ type: "listItem", content: [p(t(text))] })),
});
const columns = (...texts: string[]): BlockNode => ({
	type: "columns",
	content: texts.map((text) => ({ type: "column", content: [p(t(text))] })),
});
const box = (fill: Token, text: string): BlockNode => ({ type: "box", attrs: { fill }, content: [p(t(text))] });
const body = (document: BlockNode, template: BlockNode) =>
	wordChanges({ id: 0, part: "body", kind: "changed", document, template });

const read = (side: WordChanges & { show: "words" }, which: "document" | "template") =>
	side[which].map((line) =>
		line.map((run) => `${run.op === "kept" ? "=" : run.op === "removed" ? "-" : "+"}${run.text}`),
	);
const words = (changes: WordChanges | null) => {
	assert.equal(changes?.show, "words", JSON.stringify(changes));
	const w = changes as WordChanges & { show: "words" };
	return { document: read(w, "document"), template: read(w, "template"), notes: w.notes };
};

describe("INV-word-compare: the word compare", () => {
	test("INV-word-compare: a reworded sentence marks the dropped phrase and the new one, and keeps the rest", () => {
		const changes = body(
			p(t("We meet every Sunday at the old school hall for worship and prayer.")),
			p(t("We meet every Sunday at the new community center for worship and prayer.")),
		);
		assert.deepEqual(words(changes), {
			document: [["=We meet every Sunday at the ", "-old school hall", "= for worship and prayer."]],
			template: [["=We meet every Sunday at the ", "+new community center", "= for worship and prayer."]],
			notes: [],
		});
		const w = changes as WordChanges & { show: "words" };
		assert.deepEqual(
			w.document[0]!.map((run) => [run.from, run.to]),
			[
				[0, 28],
				[28, 43],
				[43, 67],
			],
		);
	});

	test("INV-word-compare: a list compares item by item; only the changed item's word is marked", () => {
		assert.deepEqual(
			words(
				body(
					bullets("Pray daily", "Read the Gospels", "Serve others"),
					bullets("Pray daily", "Read the Psalms", "Serve others"),
				),
			),
			{
				document: [["=Pray daily"], ["=Read the ", "-Gospels"], ["=Serve others"]],
				template: [["=Pray daily"], ["=Read the ", "+Psalms"], ["=Serve others"]],
				notes: [],
			},
		);
	});

	test("INV-word-compare: a heading marks its word; a level change alone marks nothing and says the setting changed", () => {
		assert.deepEqual(words(body(h(2, "Our core values"), h(2, "Our shared values"))), {
			document: [["=Our ", "-core", "= values"]],
			template: [["=Our ", "+shared", "= values"]],
			notes: [],
		});
		assert.deepEqual(body(h(2, "Our values"), h(3, "Our values")), { show: "notes", notes: ["settings"] });
		assert.deepEqual(body(box("muted", "Note"), box("accent", "Note")), { show: "notes", notes: ["settings"] });
		assert.deepEqual(words(body(h(2, "Our values"), h(3, "Your values"))).notes, ["settings"]);
	});

	test("INV-word-compare: punctuation is its own unit; a spacing-only change marks nothing", () => {
		assert.deepEqual(words(body(p(t("Come, and see.")), p(t("Come and see!")))), {
			document: [["=Come", "-,", "= and see", "-."]],
			template: [["=Come and see", "+!"]],
			notes: [],
		});
		assert.deepEqual(body(p(t("Come  and see.")), p(t("Come and see."))), { show: "notes", notes: ["spacing"] });
		assert.deepEqual(words(body(p(t("Come and see.")), p(t("Come and see for yourself.")))), {
			document: [["=Come and see."]],
			template: [["=Come and see ", "+for yourself", "=."]],
			notes: [],
		});
	});

	test("INV-word-compare: formatting only (bold, a link) marks no word and says formatting changed", () => {
		assert.deepEqual(body(p(t("Give generously.")), p(t("Give "), t("generously", [{ type: "bold" }]), t("."))), {
			show: "notes",
			notes: ["formatting"],
		});
		assert.deepEqual(
			body(
				p(t("Visit our site.")),
				p(t("Visit "), t("our site", [{ type: "link", attrs: { href: "https://x.org" } }]), t(".")),
			),
			{ show: "notes", notes: ["formatting"] },
		);
	});

	test("INV-word-compare: a merge field is one unit by key; the words beside it are marked, the field is not", () => {
		const changes = body(
			p(t("Welcome to "), field("church.name"), t(" this Sunday.")),
			p(t("You are invited to "), field("church.name"), t(" this Sunday.")),
		);
		assert.deepEqual(words(changes), {
			document: [["-Welcome", "= to {church.name} this Sunday."]],
			template: [["+You are invited", "= to {church.name} this Sunday."]],
			notes: [],
		});
		const w = changes as WordChanges & { show: "words" };
		assert.deepEqual(w.document[0]!.at(-1), { op: "kept", text: " to {church.name} this Sunday.", from: 7, to: 25 });
		assert.deepEqual(words(body(p(t("Led by "), field("pastor.name")), p(t("Led by "), field("church.name")))), {
			document: [["=Led by ", "-{pastor.name}"]],
			template: [["=Led by ", "+{church.name}"]],
			notes: [],
		});
	});

	test("INV-word-compare: few shared words or a different shape shows both versions whole", () => {
		assert.deepEqual(body(p(t("Our mission is to love the city.")), p(t("Everyone belongs here, always."))), {
			show: "whole",
		});
		assert.deepEqual(body(columns("Left", "Right"), columns("Left", "Middle", "Right")), { show: "whole" });
		assert.deepEqual(body(bullets("One", "Two"), bullets("One", "Two", "Three")), { show: "whole" });
	});

	test("INV-word-compare: the title and a footer get the same marks", () => {
		assert.deepEqual(
			words(
				wordChanges({
					id: 0,
					part: "title",
					kind: "changed",
					document: "Board meeting policy",
					template: "Board conduct policy",
				}),
			),
			{ document: [["=Board ", "-meeting", "= policy"]], template: [["=Board ", "+conduct", "= policy"]], notes: [] },
		);
		const footer = (text: string) => ({ pages: "all" as const, content: [p(t(text))] });
		assert.deepEqual(
			words(
				wordChanges({
					id: 0,
					part: "footer",
					kind: "changed",
					document: footer("Questions go to the office."),
					template: footer("Questions go to the board chair."),
				}),
			),
			{
				document: [["=Questions go to the ", "-office", "=."]],
				template: [["=Questions go to the ", "+board chair", "=."]],
				notes: [],
			},
		);
	});

	test("INV-word-compare: a block that only differs by a field's value is still not listed", () => {
		const page: PageSetup = {
			size: "letter",
			orientation: "portrait",
			margin: { top: 72, right: 72, bottom: 72, left: 72 },
		};
		const tpl: DocTemplate = {
			format: "everyfield.doc/1",
			kind: "template",
			id: "x",
			version: 1,
			title: "X",
			class: "operational",
			exports: ["pdf"],
			fields: [{ key: "church.name", label: "Church", type: "text" }],
			page,
			body: { type: "doc", content: [p(t("Welcome to "), field("church.name"))] },
		};
		const doc: DocDocument = { ...tpl, kind: "document", origin: null, data: { "church.name": "Grace" } };
		const listed: DocDifference[] = compareWithTemplate(doc, tpl);
		assert.deepEqual(listed, []);
	});
});
