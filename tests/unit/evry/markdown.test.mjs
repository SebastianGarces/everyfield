import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { renderMarkdown } from "../../../apps/web/src/features/evry/conversation/view.ts";
import { plainText, safeHref } from "../../../apps/web/src/components/markdown.ts";
import { EMPTY, merge, mergeLive, turnsOf } from "../../../apps/web/src/features/evry/conversation/model.ts";
import { CSV_HEADER, DOC_04, PIP_01 } from "./answers-fixture.mjs";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement, Fragment } = web("react");
const html = (text, open = false) => renderToStaticMarkup(createElement(Fragment, null, ...renderMarkdown(text, open)));

test("INV-markdown: each element renders", () => {
	assert.equal(
		html("First.\n\nSecond.\nSame paragraph."),
		"<p><span>First.</span></p><p><span>Second.</span><span><br/>Same paragraph.</span></p>",
	);
	assert.match(html("There are **19 prospects**."), /<strong class="[^"]*">19 prospects<\/strong>\./);
	assert.match(html("This is *italic* text"), /<em>italic<\/em>/);
	assert.match(html("Run `pnpm test` now"), /<code class="[^"]*">pnpm test<\/code>/);
	assert.match(html("- one\n- two\n"), /<ul[^>]*><li>one<\/li><li>two<\/li><\/ul>/);
	assert.match(html("1. first\n2. second"), /<ol[^>]*><li>first<\/li><li>second<\/li><\/ol>/);
	const link = html("See [the guide](https://example.com/a?b=1&c=2).");
	assert.match(link, /<a [^>]*href="https:\/\/example.com\/a\?b=1&amp;c=2"/);
	assert.match(link, /target="_blank"/);
	assert.match(link, /rel="noopener noreferrer"/);
	assert.match(link, />the guide<\/a>\.<\/span>/);
	assert.match(html("[people](/people)"), /<a [^>]*href="\/people"[^>]*>people<\/a>/);
	assert.doesNotMatch(html("[people](/people)"), /target=|rel=/);
	assert.match(html("[mail](mailto:a@b.test)"), /href="mailto:a@b.test"/);
	assert.match(
		html("**bold with *italic* and `code`**"),
		/<strong[^>]*>bold with <em>italic<\/em> and <code[^>]*>code<\/code><\/strong>/,
	);
});

test("INV-markdown: HTML in model text renders as visible text", () => {
	const out = html("<img src=x onerror=alert(1)> and <script>alert(1)</script>");
	assert.ok(!out.includes("<img") && !out.includes("<script"));
	assert.ok(out.includes("&lt;img src=x onerror=alert(1)&gt;"));
});

test("INV-markdown: only http, https, mailto and app-relative links are links", () => {
	for (const bad of [
		"javascript:alert(1)",
		"JaVaScRiPt:alert(1)",
		"data:text/html,x",
		"vbscript:x",
		"//evil.example",
		"java\nscript:alert(1)",
		"file:///etc/passwd",
		"ftp://x.y",
	]) {
		assert.equal(safeHref(bad), null, bad);
		const out = html(`[click](${bad})`);
		assert.ok(!out.includes("<a "), bad);
		assert.ok(out.includes("click"), bad);
	}
	assert.deepEqual(safeHref("http://a.test"), { href: "http://a.test", external: true });
	assert.deepEqual(safeHref("/people/1"), { href: "/people/1", external: false });
});

test("INV-partial: an open marker never shows while streaming", () => {
	for (const partial of [
		"There are **19 pro",
		"There are *19 pro",
		"There are `19 pro",
		"See [the guide](",
		"See [the guide](https://exa",
		"See [the gu",
		"There are **",
		"There are *",
		"A **bold** and **",
	]) {
		const out = html(partial, true);
		assert.doesNotMatch(out.replace(/<[^>]+>/g, ""), /[*`\[\]()]/, partial);
	}
	assert.match(html("There are **19 pro", true), /<strong[^>]*>19 pro<\/strong>/);
	assert.match(html("Run `pnpm te", true), /<code[^>]*>pnpm te<\/code>/);
	assert.ok(html("See [the guide](https://exa", true).includes("the guide"));
	assert.equal(html("There are **19 pro", true).replace(/<[^>]+>/g, ""), "There are 19 pro");
	assert.equal(html("There are **19 pro**", true).replace(/<[^>]+>/g, ""), "There are 19 pro");
});

test("INV-partial: a finished answer shows an unmatched marker as text", () => {
	assert.equal(html("There are **19 pro").replace(/<[^>]+>/g, ""), "There are **19 pro");
	assert.equal(html("5 * 3 = 15").replace(/<[^>]+>/g, ""), "5 * 3 = 15");
	assert.equal(html("a `b").replace(/<[^>]+>/g, ""), "a `b");
	assert.equal(html("a [b](c").replace(/<[^>]+>/g, ""), "a [b](c");
	assert.equal(html("a \\*b\\*").replace(/<[^>]+>/g, ""), "a *b*");
});

const visible = (markup) => markup.replace(/<[^>]+>/g, "");

test("INV-markdown: a heading, a table and a fenced block render as elements", () => {
	const pip = html(PIP_01);
	assert.match(pip, /^<h3 class="[^"]*">Pipeline — 14 people total<\/h3>/);
	assert.doesNotMatch(visible(pip), /##|\||---/);
	const rows = [...pip.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) =>
		[...row.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) => visible(cell)),
	);
	assert.deepEqual(
		rows.map((row) => row.slice(0, 2)),
		[
			["Column", "Count"],
			["Prospect", "2"],
			["Attendee", "2"],
			["Following up", "1"],
			["Interviewed", "1"],
			["Core group*", "8"],
		],
	);
	assert.equal(
		rows[5][2],
		"Core group (3): Lena Park, Maria Santos (Austin), Joao Santos (Austin). Launch team (1): Ana Lee. Leader (4): you, Ruth Allen, Owen Price, Tom Baker. All eight are marked uncovered.",
	);
	assert.match(pip, /<td class="[^"]*text-right[^"]*">2<\/td>/);
	assert.match(pip, /<strong[^>]*>Core group \(3\):<\/strong>/);
	assert.match(pip, /<\/table><\/div><p><span>Everyone listed/);
	const doc = html(DOC_04);
	assert.equal(
		doc.replace(/ class="[^"]*"/g, ""),
		`<p><span>Copy this as the first row of your spreadsheet:</span></p><pre data-code-block=""><code>${CSV_HEADER}</code></pre>`,
	);
	assert.equal(html("### Next steps"), html("#### Next steps").replace(/h4/g, "h4"));
	assert.match(html("### Next steps"), /^<h4[^>]*>Next steps<\/h4>$/);
	assert.match(html("# Title #"), /^<h3[^>]*>Title<\/h3>$/);
	assert.equal(visible(html("#1 is up\n#hashtag")), "#1 is up#hashtag");
	assert.equal(
		visible(html("```\n  keep  indent\n\n**not bold**\n```")),
		"  keep  indent\n\n**not bold**",
	);
	assert.equal(visible(html("~~~\na\n```\nb\n~~~\nafter")), "a\n```\nbafter");
	assert.match(html("| a | b |\n|:-:|:--|\n| x \\| y | z |"), /<td class="[^"]*text-center[^"]*">x \| y<\/td><td class="[^"]*text-left/);
	assert.equal(visible(html("| a | b |\n|---|---|---|")), "| a | b ||---|---|---|", "a delimiter that does not match is text");
	assert.equal(visible(html("a | b\nmore text")), "a | bmore text");
});

test("INV-markdown: a table row with fewer or more cells keeps the header's columns", () => {
	const out = html("| a | b |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |");
	assert.deepEqual(
		[...out.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, row]) => (row.match(/<t[hd]/g) ?? []).length),
		[2, 2, 2],
	);
	assert.ok(!visible(out).includes("3"));
});

test("INV-markdown: HTML and unsafe links in a heading, table cell or code block stay visible text", () => {
	const hostile = [
		"## <img src=x onerror=alert(1)> [x](javascript:alert(1))",
		"",
		"| <script>alert(1)</script> | b |",
		"|---|---|",
		"| <iframe src=x></iframe> | [c](data:text/html,x) |",
		"",
		"```html",
		"<script>alert(2)</script> [d](javascript:alert(3))",
		"```",
	].join("\n");
	for (const open of [false, true]) {
		const out = html(hostile, open);
		for (const tag of out.match(/<[^>]*>/g) ?? []) {
			assert.doesNotMatch(tag, /^<\/?(script|img|iframe|style|object|embed)\b/i, tag);
			assert.doesNotMatch(tag, /\son[a-z]+\s*=/i, tag);
		}
		assert.ok(!out.includes("<a "), out);
		assert.doesNotMatch(out, /href=/);
		assert.ok(out.includes("&lt;img src=x onerror=alert(1)&gt;"));
		assert.ok(out.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
		assert.ok(out.includes("&lt;iframe src=x&gt;&lt;/iframe&gt;"));
		assert.ok(out.includes("[c](data:text/html,x)"));
		assert.ok(out.includes("&lt;script&gt;alert(2)&lt;/script&gt; [d](javascript:alert(3))"));
	}
});

test("INV-partial: a half-written heading, table or fence never shows its markup while streaming", () => {
	for (const answer of [PIP_01, DOC_04]) {
		for (let n = 1; n <= answer.length; n++) {
			const partial = answer.slice(0, n);
			const shown = visible(html(partial, true));
			assert.doesNotMatch(shown, /#|`|\||---|\*\*/, JSON.stringify(partial));
			if (answer === DOC_04) assert.doesNotMatch(shown, /csv(?!.)/, JSON.stringify(partial));
		}
	}
	assert.equal(visible(html("## Pipel", true)), "Pipel");
	assert.equal(visible(html("##", true)), "");
	assert.equal(visible(html("Intro\n| Column | Co", true)), "Intro");
	assert.equal(visible(html("a | b\n", true)), "a | b");
	assert.match(html("| Column | Count |\n|--", true), /<th[^>]*>Column<\/th><th[^>]*>Count<\/th>/);
	assert.match(html("| a | b |\n|---|---|\n| 1 | **tw", true), /<td[^>]*><strong[^>]*>tw<\/strong><\/td>/);
	assert.equal(visible(html("```csv\nfirst_name,la", true)), "first_name,la");
	assert.equal(visible(html("```csv\nfirst_name\n``", true)), "first_name");
	assert.equal(visible(html("Copy this:\n``", true)), "Copy this:");
});

test("INV-partial: the finished answer settles into its final rendering", () => {
	const table = PIP_01.split("\n\nEveryone")[0];
	assert.equal(html(table, true), html(table));
	assert.equal(html(`${table}\n`, true), html(table));
	assert.equal(html(DOC_04, true), html(DOC_04));
	assert.equal(visible(html("| only a pipe line")), "| only a pipe line");
	assert.equal(visible(html("```csv\nunclosed")), "unclosed");
});

test("INV-markdown: the announced answer reads a heading, table and code block as plain text", () => {
	assert.equal(
		plainText(DOC_04),
		`Copy this as the first row of your spreadsheet:\n\n${CSV_HEADER}`,
	);
	assert.equal(
		plainText("## Board\n\n| Column | Count |\n|---|---:|\n| Prospect | 2 |"),
		"Board\n\nColumn, Count\nProspect, 2",
	);
});

const T = "11111111-1111-4111-8111-111111111111";
const text = (sequence, body) => ({
	sequence,
	turnId: T,
	kind: "assistant_text",
	body: { text: body },
	createdAt: "2026-10-31T00:00:00Z",
});
const ask = {
	sequence: 1,
	turnId: T,
	kind: "user_message",
	body: { text: "Hi", references: [] },
	createdAt: "2026-10-31T00:00:00Z",
};

test("INV-live: live text adds only what the panel lacks", () => {
	let s = merge(EMPTY, [ask]);
	s = mergeLive(s, T, 0, "Hello ");
	s = mergeLive(s, T, 0, "Hello wor");
	s = mergeLive(s, T, 6, "world");
	s = mergeLive(s, T, 20, "gap");
	assert.equal(s.live[T], "Hello world");
	assert.equal(mergeLive(s, T, 2, "llo"), s);
	assert.equal(turnsOf(s.events, s.live)[0].blocks[0].text, "Hello world");
	s = merge(s, [text(2, "Hello ")]);
	const [turn] = turnsOf(s.events, s.live);
	assert.equal(turn.blocks.length, 1);
	assert.equal(turn.blocks[0].text, "Hello world");
	s = merge(s, [
		text(3, "world"),
		{
			sequence: 4,
			turnId: T,
			kind: "status",
			body: { state: "completed", reason: "completed" },
			createdAt: "2026-10-31T00:00:00Z",
		},
	]);
	assert.equal(T in s.live, false);
	assert.equal(turnsOf(s.events, s.live)[0].blocks[0].text, "Hello world");
});
