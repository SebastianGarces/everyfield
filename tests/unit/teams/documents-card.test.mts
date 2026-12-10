import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
mock.module(web.resolve("next/navigation"), {
	namedExports: {
		useRouter: () => ({ push() {}, prefetch() {} }),
		usePathname: () => "/ministries/1",
		useSearchParams: () => new URLSearchParams(),
	},
});
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { DocumentsCard } = await import("../../../apps/web/src/features/teams/DocumentsCard.tsx");

const rendered = (documents: unknown): string => renderToStaticMarkup(createElement(DocumentsCard, { documents }));
const links = (html: string) =>
	[...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(([, href, name]) => [name, href]);
const LIBRARIES = [
	["Documents library", "/documents"],
	["Church documents", "/documents/church"],
];

test("INV-documents: a failed read says the documents did not load, never that there are none", () => {
	const failed = rendered(null);
	assert.match(failed, /The documents did not load/);
	assert.doesNotMatch(failed, /No templates/);
	assert.deepEqual(links(failed), LIBRARIES);

	const none = rendered({ templates: [], documents: [] });
	assert.match(none, /No templates are matched to this ministry\./);
	assert.deepEqual(links(none), LIBRARIES);
});

test("AC:CASE-DOC-001 each template opens where it can be used, and each church document opens itself", () => {
	const html = rendered({
		templates: [
			{ id: "child-protection-policy", name: "Child Protection Policy", opensIn: "church" },
			{ id: "launch-sunday-checklists", name: "Launch Sunday Checklists", opensIn: "library" },
		],
		documents: [{ id: "d1", title: "Our child safety rules" }],
	});
	assert.deepEqual(links(html), [
		["Child Protection Policy", "/documents/church?template=child-protection-policy"],
		["Launch Sunday Checklists", "/documents?template=launch-sunday-checklists#selected-template"],
		["Our child safety rules", "/documents/church/d1"],
		...LIBRARIES,
	]);
});
