import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url);
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const resolved = (specifier: string) => pathToFileURL(web.resolve(specifier)).href;
const { renderToStaticMarkup } = web("react-dom/server");
const unused = () => assert.fail("not used by a link page");
const stubbed = (path: string) =>
	mock.module(at(path).href, {
		exports: Object.fromEntries(
			[...readFileSync(at(path), "utf8").matchAll(/^export (?:async function|function|const) (\w+)/gm)].map(
				([, name]) => [name, unused],
			),
		),
	});

mock.module(resolved("server-only"), { exports: {} });
mock.module(resolved("next/navigation"), {
	exports: { notFound: unused, redirect: unused, useRouter: unused, usePathname: unused, useSearchParams: unused },
});
mock.module(at("server/database.ts").href, { exports: { requestDatabase: () => ({}), database: unused } });
for (const path of [
	"features/communication/unsubscribeActions.ts",
	"features/meetings/actions.ts",
	"features/meetings/server.ts",
	"server/sign-in.ts",
])
	stubbed(path);
let unsubscribeAnswer: unknown;
mock.module(at("features/communication/unsubscribe.ts").href, {
	exports: { unsubscribeCall: async () => unsubscribeAnswer },
});
let rsvpAnswer: unknown;
mock.module(resolved("@everyfield/domain/meetings"), { exports: { describeRsvpToken: async () => rsvpAnswer } });

const { UnsubscribePage } = await import("../../../apps/web/src/features/communication/unsubscribeRoute.tsx");
const { RsvpPage } = await import("../../../apps/web/src/features/meetings/routes.tsx");

const render = async (page: Promise<unknown>) => {
	const html = renderToStaticMarkup(await page) as string;
	const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
	return { text, onward: /<a [^>]*href="\/"[^>]*>Go to Everyfield<\/a>/.test(html) };
};
const params = (token: string) => ({ params: Promise.resolve({ token }) });

test("INV-route: a bad or unknown unsubscribe or RSVP link says it does not work and links onward, never a found record", async () => {
	for (const code of ["invalid_input", "access_denied"]) {
		unsubscribeAnswer = { status: "refused", code };
		const page = await render(UnsubscribePage(params("not-a-token")));
		assert.match(page.text, /This link does not work/);
		assert.doesNotMatch(page.text, /Stop email from/);
		assert.equal(page.onward, true, code);
	}
	unsubscribeAnswer = { status: "ok", value: { churchName: "Harvest Point", unsubscribed: false, undoToken: null } };
	assert.match((await render(UnsubscribePage(params("a-real-token")))).text, /Stop email from Harvest Point/);

	rsvpAnswer = { state: "unavailable" };
	for (const token of ["short", "x".repeat(43)]) {
		const page = await render(RsvpPage(params(token)));
		assert.match(page.text, /This link does not work/);
		assert.equal(page.onward, true, token);
	}
});
