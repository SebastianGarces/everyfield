import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const { SignInScreen } = await import("../../../apps/web/src/features/identity/SignInScreen.tsx");

function screen(signedIn: string) {
	const html: string = renderToStaticMarkup(
		createElement(
			AppRouterContext.Provider,
			{ value: router },
			createElement(SignInScreen, { returnTo: null, signedIn }),
		),
	);
	const main = /<a href="([^"]+)"[^>]*>([^<]+)<\/a>/.exec(html);
	return { text: html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), href: main?.[1], label: main?.[2] };
}

test("BUG-onboarding-explorer: an explorer who confirmed their email is sent to Discovery, not told church setup comes next", () => {
	const explorer = screen("pending_discovery");
	assert.doesNotMatch(explorer.text, /setting up your church|set up your church/i);
	assert.deepEqual([explorer.label, explorer.href], ["Go to Discovery", "/my-discovery"]);

	const planter = screen("pending_church");
	assert.match(planter.text, /Setting up your church comes next\./);
	assert.deepEqual([planter.label, planter.href], ["Set up your church", "/onboarding"]);
});

test("BUG-invitation-offer: a seatless account with a pending seat invitation is offered it, not church setup", () => {
	const invitee = screen("invited");
	assert.doesNotMatch(invitee.text, /setting up your church|set up your church|discovery/i);
	assert.match(invitee.text, /An invitation to join a church is waiting for you\./);
	assert.deepEqual([invitee.label, invitee.href], ["See your invitation", "/invitation/offer"]);
});
