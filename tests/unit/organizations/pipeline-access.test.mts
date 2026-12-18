import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { pipelinePage } from "../../../apps/web/src/features/organizations/board/pipeline-page.tsx";
import { SignInScreen } from "../../../apps/web/src/features/identity/SignInScreen.tsx";
import { PIPELINE_PATH } from "../../../apps/web/src/features/organizations/board/model.ts";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");

test("INV-privacy: PIPE.02 OW AD ML MB DS RS XT TR see the unavailable page without pipeline controls", async () => {
	const html = renderToStaticMarkup(await pipelinePage(null, async () => createElement("main", null, "Casey Lee")));
	assert.match(html, /This page is not available/);
	assert.match(html, /your account cannot open it/);
	assert.doesNotMatch(html, /Add person|Potential leader|Casey Lee|Stage history/i);
});

test("INV-privacy: PIPE.02.SO a signed-out visitor must sign in to continue to a pipeline person", () => {
	const returnTo = `${PIPELINE_PATH}/439ae726-cbec-4f76-8530-b8c754a7c496`;
	const html = renderToStaticMarkup(
		createElement(AppRouterContext.Provider, { value: {} }, createElement(SignInScreen, { returnTo, signedIn: null })),
	);
	assert.match(html, /Sign in to continue/);
	assert.doesNotMatch(html, /Add person|Potential leader|Casey Lee|Stage history/i);
});
