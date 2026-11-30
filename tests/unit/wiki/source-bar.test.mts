import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { WikiSourceBar } = await import("../../../packages/ui/src/display/Content.tsx");

const SOURCES = [
	{ id: "church", short: "GC", name: "Grace Church", meta: "Published", kind: "network" as const },
	{ id: "network", short: "AN", name: "Acts Network", meta: "Published", kind: "network" as const },
	{ id: "global", short: "EV", name: "Everyfield", meta: "Published", kind: "global" as const },
];

const text = (props: Record<string, unknown>) =>
	renderToStaticMarkup(
		createElement(WikiSourceBar, { sources: SOURCES, preferredId: "church", onChoose: () => {}, ...props }),
	)
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/\s+/g, " ")
		.trim();

test("INV-wiki-default-source: the bar tags the reader's default and returns to it after a switch", () => {
	assert.match(text({ currentId: "network", defaultId: "network", personal: true }), /Published Your default/);
	const switched = text({ currentId: "global", defaultId: "network", personal: true });
	assert.match(switched, /You're reading Everyfield's version\. This changes only what you see\. Back to your default/);
});

test("INV-wiki-default-source: without a default the bar tags and returns to the church plant's preferred source", () => {
	assert.match(text({ currentId: "church" }), /Published Church plant's preferred source/);
	assert.match(
		text({ currentId: "network" }),
		/You're reading Acts Network's version\. This changes only what you see\. Back to your church plant's preferred source/,
	);
});

test("INV-wiki-default-source: the fallback line shows only while the reader is on the Source their default fell back to", () => {
	const note = "Acts Network doesn't have its own version of this article, so you're reading Grace Church's.";
	assert.ok(text({ currentId: "church", personal: true, note }).endsWith(note));
	assert.doesNotMatch(text({ currentId: "global", personal: true, note }), /doesn't have its own version/);
});
