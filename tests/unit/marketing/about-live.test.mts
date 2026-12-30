import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import copy from "../../../design/marketing-copy.json" with { type: "json" };
import { createElement, load, renderToStaticMarkup } from "./render.mts";

test("INV-marketing: About publishes the founder's story before the principles, audiences and planter invitation", async () => {
	const { default: About, metadata } = await load<{
		default: () => unknown;
		metadata: { alternates: { canonical: string } };
	}>("app/about/page.tsx");
	const { default: sitemap } = await load<typeof import("../../../apps/web/src/app/sitemap.ts")>("app/sitemap.ts");
	assert.ok(sitemap().some(({ url }) => url === "https://everyfield.app/about"));
	assert.equal(metadata.alternates?.canonical, "/about");

	const html: string = renderToStaticMarkup(createElement(About));
	const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
	assert.ok(main);
	assert.deepEqual(
		[...main.matchAll(/<h([123])\b[^>]*>(.*?)<\/h\1>/g)].map(([, level, title]) => [
			level,
			title?.replaceAll("&#x27;", "'"),
		]),
		[
			["1", "A church plant changed my life."],
			["2", "Why I built Everyfield"],
			["2", "What Everyfield is built on"],
			["3", "A tool, not a replacement."],
			["3", "Admin off the planter's plate."],
			["3", "Practical first."],
			["3", "You stay in charge."],
			["2", "What Everyfield is"],
			["3", "For church planters:"],
			["3", "For sending churches and networks:"],
			["2", "Who pays"],
			["2", "Write to Sebastian"],
			["2", "Early access is coming soon."],
		],
	);
	assert.equal(main.split("For most of my adult life I was an atheist.").length, 2);
	const { email } = copy.shared.about_page.contact;
	assert.deepEqual(
		[...main.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)/g)].map((m) => m.slice(1)),
		[
			[`mailto:${email}`, email],
			["https://everyfield.app/", "everyfield.app"],
			["/access?role=planter", "Request early access"],
		],
	);
});
