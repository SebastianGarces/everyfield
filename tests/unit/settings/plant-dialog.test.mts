import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
mock.module(pathToFileURL(web.resolve("server-only")).href, { exports: {} });

const ui = createRequire(new URL("../../../packages/ui/package.json", import.meta.url));
const radixUrl = pathToFileURL(ui.resolve("radix-ui").replace(/index.js$/, "index.mjs")).href;
const radix = await import(radixUrl);
mock.module(radixUrl, {
	exports: { ...radix, Dialog: { ...radix.Dialog, Portal: ({ children }: { children: unknown }) => children } },
});
mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		...web("next/navigation"),
		useSearchParams: () => new URLSearchParams(""),
		usePathname: () => "/settings/church",
		useRouter: () => ({}),
	},
});
mock.module(pathToFileURL(web.resolve("next/font/google")).href, {
	exports: Object.fromEntries(
		"DM_Sans DM_Serif_Display DM_Serif_Text Inter Lora Merriweather Nunito_Sans Playfair_Display Source_Sans_3 Source_Serif_4 Work_Sans"
			.split(" ")
			.map((name) => [name, () => ({ style: { fontFamily: name } })]),
	),
});
const { SettingsDialog } = await import("../../../apps/web/src/features/settings/SettingsDialog.tsx");
const { SettingsProvider } = await import("../../../apps/web/src/features/settings/store.tsx");
const { createSettingsStore } = await import("../../../apps/web/src/features/settings/settings.store.ts");
const { createFixturePort } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");
const { createElement } = web("react");
for (const viewer of [
	{
		context: "organization",
		accountId: "director",
		organization: { kind: "organization", id: "sending" },
		role: "member",
	},
	{ context: "account", accountId: "planter" },
]) {
	test(`INV-privacy: church settings show a locked profile in ${viewer.context} context`, () => {
		const { port } = createFixturePort("admin");
		const store = createSettingsStore({ port, seed: null });
		const html = renderToStaticMarkup(
			createElement(
				SettingsProvider,
				{ viewer, store },
				createElement(SettingsDialog, {
					section: "church",
					hrefFor: (key: string) => "/settings/" + key,
					onNavigate: assert.fail,
					onDeletionRequested: assert.fail,
				}),
			),
		);
		assert.match(html, /Church profile is not available to you/);
		assert.doesNotMatch(html, /North Church|America\/Chicago|<input/);
	});
}

test("BUG-fe386d4: a Church profile read redirected to sign-in shows only unavailability", async (t) => {
	const { createServer } = await import("node:http");
	const { getSection } = await import("../../../apps/web/src/features/settings/fetch.ts");
	const { sectionError } = await import("../../../apps/web/src/features/settings/store.tsx");
	const { previewViewer } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");
	const viewer = previewViewer("admin");
	assert.equal(viewer.context, "plant");
	const request = { section: "plant", plant: viewer.plant } as const;
	const paths: URL[] = [];
	const server = createServer((req, res) => {
		paths.push(new URL(req.url ?? "/", "http://localhost"));
		if (req.url === "/signin") res.writeHead(200, { "Content-Type": "text/html" }).end("<html>Sign in</html>");
		else res.writeHead(307, { Location: "/signin" }).end();
	});
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	t.after(() => server.close());
	const address = server.address();
	assert.ok(address && typeof address === "object");
	const original = fetch;
	t.mock.method(globalThis, "fetch", (url: string, init: RequestInit) =>
		original(new URL(url, `http://127.0.0.1:${address.port}`), init),
	);
	const { port } = createFixturePort("admin");
	const store = createSettingsStore({ port: { ...port, getSection }, seed: null });
	const reply = await store.getState().reads.section.get(request);
	const [path, redirect] = paths;
	assert.equal(redirect?.pathname, "/signin");
	assert.ok(path);
	assert.equal(path.pathname, "/settings/read");
	assert.equal(path.searchParams.get("what"), "section");
	assert.deepEqual(JSON.parse(path.searchParams.get("in") ?? "null"), request);
	if (reply.status === "ok") assert.fail("Signed-out read returned profile details");
	const { LoadableView } = await import("../../../packages/ui/src/display/index.ts");
	const html = renderToStaticMarkup(createElement(LoadableView, { state: sectionError(reply, assert.fail) }));
	assert.doesNotMatch(html, /North Church|America\/Chicago|<input|could not be reached|connection/i);
	assert.match(html, /Church profile is not available to you/);
});
