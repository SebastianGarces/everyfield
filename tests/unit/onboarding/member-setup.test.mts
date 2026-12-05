import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { Elsewhere } = await import("../../../apps/web/src/features/onboarding/OnboardingFlow.tsx");

const render = (reason: string) =>
	renderToStaticMarkup(createElement(Elsewhere, { entry: { kind: "elsewhere", reason }, onReload() {} }));

test("BUG-onboarding-member: a Member on /onboarding is sent home instead of a Try again that reloads the same page", () => {
	const member = render("member");
	assert.match(member, /Setup belongs to the Owner/);
	assert.match(member, /<a href="\/home"[^>]*>Go to your church<\/a>/);
	assert.doesNotMatch(member, /Try again/);

	const waiting = render("member_waiting");
	assert.match(waiting, /Setup belongs to the Owner/);
	assert.match(waiting, /hasn’t finished setting it up/);
	assert.doesNotMatch(waiting, /href="\/home"/, "home sends a Member of an unfinished church straight back here");
	assert.doesNotMatch(waiting, /Try again/);

	const unavailable = render("unavailable");
	assert.match(unavailable, /Setup isn’t available right now/);
	assert.match(unavailable, /<button[^>]*>Try again<\/button>/);
});
