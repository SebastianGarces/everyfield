import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
let search = "";
mock.module(web.resolve("next/navigation"), {
	namedExports: {
		useRouter: () => ({ push() {}, prefetch() {} }),
		usePathname: () => "/documents/church",
		useSearchParams: () => new URLSearchParams(search),
	},
});
const feature = new URL("../../../apps/web/src/features/documents/church/", import.meta.url);
mock.module(new URL("actions.ts", feature).href, {
	namedExports: { createChurchDocument() {}, deleteChurchTemplate() {}, editChurchTemplate() {} },
});
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { ChurchLibrary } = await import(new URL("ChurchLibrary.tsx", feature).href);

function picker(address: string, startWith: string | null) {
	search = address;
	const html: string = renderToStaticMarkup(
		createElement(ChurchLibrary, {
			documents: [],
			templates: [],
			churchTemplates: [],
			canManage: true,
			notice: null,
			startWith,
		}),
	);
	return html.match(/<button[^>]*data-state="(open|closed)"[^>]*>/)?.[1];
}

test("INV-documents: New from template opens by itself only while the address names a template", () => {
	assert.equal(picker("template=child-protection-policy", "Child Protection Policy"), "open");
	assert.equal(picker("", "Child Protection Policy"), "closed");
	assert.equal(picker("template=unknown", null), "closed");
});
