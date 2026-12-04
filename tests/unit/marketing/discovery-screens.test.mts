import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { PHASE_NAME } from "../../../packages/contracts/src/phases/index.ts";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { WikiScreen } = await import("../../../apps/web/src/marketing/discovery/screens.tsx");

test("the /discovery mock Wiki screen lists the seven phases by the app's own phase names", () => {
	const html: string = renderToStaticMarkup(createElement(WikiScreen));
	const listed = [...html.matchAll(/<span class="grid size-6[^"]*">(\d)<\/span>([^<]+)<\/div>/g)].map(([, n, name]) => [
		Number(n),
		name!.replace(/&amp;/g, "&"),
	]);
	assert.deepEqual(
		listed,
		PHASE_NAME.map((name, n) => [n, name]),
	);
	assert.ok(!html.includes("Pre-Launch"));
});
