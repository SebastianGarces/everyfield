import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});
const { UnsubscribeScreen } = await import("../../../apps/web/src/features/communication/UnsubscribeScreen.tsx");

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");

test("BUG-0644713: church preferences show church initials and announce the unsubscribe result with Undo", () => {
	const churchName = "Harvest Point (QA)";
	const render = (unsubscribed: boolean): string =>
		renderToStaticMarkup(
			createElement(UnsubscribeScreen, {
				token: "fixture",
				preferences: true,
				view: { state: "open", churchName, unsubscribed, undoToken: unsubscribed ? "undo" : null },
			}),
		);
	const open = render(false);
	assert.match(open, />HP</);
	assert.ok(open.includes(churchName));
	assert.match(open, /aria-live="polite"[^]*>Unsubscribe</);
	assert.match(render(true), /aria-live="polite"[^]*will see that you unsubscribed[^]*>Undo<[^]*one hour/);
});
