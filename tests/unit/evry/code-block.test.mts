import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CSV_HEADER, DOC_04 } from "./answers-fixture.mjs";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement, Fragment } = web("react");
const { CodeBlock, copyText } = await import("../../../apps/web/src/features/evry/conversation/CodeBlock.tsx");
const { renderMarkdown } = await import("../../../apps/web/src/features/evry/conversation/view.ts");

function clipboard(writeText: (text: string) => Promise<void>) {
	Object.defineProperty(globalThis, "navigator", { value: { clipboard: { writeText } }, configurable: true });
}

test("INV-markdown: Evry's fenced block carries a Copy button and an empty status for the announcement", () => {
	const blocks = renderMarkdown(DOC_04, false, CodeBlock);
	const code = blocks.find((block: { type?: unknown }) => block.type === CodeBlock);
	assert.equal(code.props.text, CSV_HEADER);
	const out = renderToStaticMarkup(createElement(Fragment, null, ...blocks));
	assert.match(out, /<button[^>]*>.*Copy<\/button><span role="status" class="sr-only"><\/span>/);
	assert.ok(out.includes(`<code>${CSV_HEADER}</code>`));
	assert.doesNotMatch(out.replace(/<[^>]+>/g, ""), /```|csv\n/);
});

test("INV-markdown: copying writes exactly the block's text and reports a failure", async () => {
	const written: string[] = [];
	clipboard(async (text) => void written.push(text));
	assert.equal(await copyText(CSV_HEADER), "copied");
	assert.deepEqual(written, [CSV_HEADER]);
	clipboard(async () => {
		throw new Error("NotAllowedError");
	});
	assert.equal(await copyText(CSV_HEADER), "failed");
	Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
	assert.equal(await copyText(CSV_HEADER), "failed");
});
