import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, load, renderToStaticMarkup } from "./render.mts";

test("live /discovery is in the sitemap and the robots allow list with its share images, and its page may be indexed", async () => {
	const { default: sitemap } = await load<{ default: () => { url: string }[] }>("app/sitemap.ts");
	const { default: robots } = await load<{ default: () => { rules: { allow: string[]; disallow: string } } }>(
		"app/robots.ts",
	);
	const { PAGES, pageMetadata } =
		await load<typeof import("../../../apps/web/src/marketing/meta.ts")>("marketing/meta.ts");

	assert.equal(sitemap().filter((e) => new URL(e.url).pathname === "/discovery").length, 1);
	const { allow, disallow } = robots().rules;
	assert.deepEqual(
		allow.filter((p) => p.startsWith("/discovery")),
		["/discovery", "/discovery/opengraph-image", "/discovery/twitter-image"],
	);
	assert.equal(disallow, "/");
	assert.equal(pageMetadata(PAGES.discovery).robots, undefined);
});

const { DiscoveryPage } = await load<{ DiscoveryPage: () => unknown }>("marketing/discovery/DiscoveryPage.tsx");

const EVRY_SCREEN = "Evry in Discovery: next to your private document";
const EVRY_LINE = "Ask Evry, Everyfield's assistant, questions about the wiki and your own documents.";

function render(env: Record<string, string | undefined>) {
	const saved = { ...process.env };
	Object.assign(process.env, env);
	for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
	try {
		const html: string = renderToStaticMarkup(createElement(DiscoveryPage));
		return {
			html,
			tabs: [...html.matchAll(/id="tour-tab-([a-z]+)"/g)].map((m) => m[1]),
			text: html.replaceAll("&#x27;", "'"),
		};
	} finally {
		process.env = saved;
	}
}

test("with production Evry off, /discovery renders five tour tabs and no Evry line or Evry screen", () => {
	const page = render({ VERCEL_ENV: "production", AI_PROVIDER_RECORD: undefined });
	assert.deepEqual(page.tabs, ["wiki", "documents", "templates", "tasks", "ready"]);
	assert.equal(page.text.includes(EVRY_LINE), false);
	assert.equal(page.html.includes("tour-panel-evry"), false);
	assert.equal(page.text.includes(EVRY_SCREEN), false);
	assert.match(page.html, /--tabs:5/);
	assert.ok(page.text.includes("Everything you wrote in Discovery comes with you and stays private to you."));
	assert.ok(page.text.includes("What happens to my notes when I start my church plant?"));
});

test("with Evry available, /discovery renders the Evry tab after Tasks with its line, in six columns", () => {
	const page = render({ VERCEL_ENV: "preview" });
	assert.deepEqual(page.tabs, ["wiki", "documents", "templates", "tasks", "evry", "ready"]);
	assert.equal(page.text.split(EVRY_LINE).length - 1, 2);
	assert.ok(page.html.includes("tour-panel-evry"));
	assert.ok(page.text.includes(EVRY_SCREEN));
	assert.match(page.html, /--tabs:6/);
	assert.ok(page.text.includes("Everything you wrote in Discovery comes with you and stays private to you."));
});
