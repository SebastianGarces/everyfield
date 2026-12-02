import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inlineParts } from "../../../apps/web/src/features/wiki/model.ts";
import { ArticleBody } from "../../../apps/web/src/features/wiki/prose.tsx";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const html = (body: string): string =>
	renderToStaticMarkup(createElement(ArticleBody, { contentType: "safe_mdx", body }));
const text = (markup: string) => markup.replace(/<[^>]*>/g, "");

test("BUG-1552: single-star emphasis reads as italics beside bold and links, and a lone star stays text", () => {
	assert.deepEqual(inlineParts('*"Entrust these to faithful men."* — 2 Timothy 2:2 (LSB)'), [
		{ kind: "em", text: '"Entrust these to faithful men."' },
		{ kind: "text", text: " — 2 Timothy 2:2 (LSB)" },
	]);
	assert.deepEqual(inlineParts("**Goal:** know *why* groups exist, see [Groups](/wiki/groups)"), [
		{ kind: "strong", text: "Goal:" },
		{ kind: "text", text: " know " },
		{ kind: "em", text: "why" },
		{ kind: "text", text: " groups exist, see " },
		{ kind: "link", text: "Groups", href: "/wiki/groups" },
	]);
	for (const plain of ["5 * 3 = 15", "a *loose star", "rated 4* and 5 * stars", "* spaced *"])
		assert.deepEqual(inlineParts(plain), [{ kind: "text", text: plain }], plain);
});

test("BUG-1552: a scripture callout renders its quote in <em> with no literal stars", () => {
	const out = html(
		[
			'<Callout type="scripture">',
			'  *"And the things which you have heard from me, entrust these to faithful men."* — 2 Timothy 2:2 (LSB)',
			"</Callout>",
		].join("\n"),
	);
	assert.match(
		out,
		/<em>&quot;And the things which you have heard from me, entrust these to faithful men\.&quot;<\/em>/,
	);
	assert.equal(text(out).includes("*"), false);
});

test("BUG-1552: checklist items show a box for [ ] and [x], never the marker text", () => {
	const out = html(
		["- [ ] Worship facility secured", "- [x] Budget funded", "- Plain item", "- [link](/wiki/a) stays"].join("\n"),
	);
	const items = [...out.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((match) => match[1] ?? "");
	assert.deepEqual(items.map(text), ["Worship facility secured", "Done: Budget funded", "Plain item", "link stays"]);
	assert.equal(text(out).includes("["), false);
	assert.equal(items.filter((item) => item.includes('aria-hidden="true"')).length, 2);
	assert.equal(/<input|role="checkbox"/.test(out), false);
});

test("BUG-1552: a callout's wrapped source lines read as one paragraph, and a blank line starts the next", () => {
	const out = html(
		[
			'<Callout type="important">',
			"  If you're significantly behind on any objective as your launch date",
			"  approaches, consider whether to delay.",
			"",
			"  A delayed launch done well is better",
			"  than a premature launch done poorly.",
			"</Callout>",
		].join("\n"),
	);
	const paragraphs = [...out.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map((match) => text(match[1] ?? ""));
	assert.deepEqual(paragraphs, [
		"Important",
		"If you&#x27;re significantly behind on any objective as your launch date approaches, consider whether to delay.",
		"A delayed launch done well is better than a premature launch done poorly.",
	]);
});
