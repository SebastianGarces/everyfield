import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { FormProblem } = await import("../../../apps/web/src/features/people/parts.tsx");

for (const code of ["unavailable", "access_denied"]) {
	test(`INV-person-notes: ${code} tells the user their seat cannot make the change`, () => {
		const message = renderToStaticMarkup(createElement(FormProblem, { code }));
		assert.match(message, /You cannot make this change\. Your seat/);
	});
}
