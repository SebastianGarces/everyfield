import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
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
		useSearchParams: () => new URLSearchParams("start=church"),
		usePathname: () => "/onboarding",
		useRouter: () => ({}),
	},
});
mock.module(at("server/database.ts"), {
	exports: {
		...(await import("../../../apps/web/src/server/database.ts")),
		requestDatabase: () => ({ execute: async () => ({ rows: [{ complete: true }] }) }),
	},
});
let viewer: object;
const context = await import("../../../apps/web/src/server/request-context.ts");
mock.module(at("server/request-context.ts"), { exports: { ...context, getViewer: async () => viewer } });
mock.module(at("features/onboarding/mount.ts"), {
	exports: {
		...(await import("../../../apps/web/src/features/onboarding/mount.ts")),
		onboardingEntry: async () => ({ kind: "elsewhere", reason: "member" }),
	},
});
const { OnboardingPage } = await import("../../../apps/web/src/features/onboarding/routes.tsx");
const { default: HomePage } = await import("../../../apps/web/src/app/(product)/home/page.tsx");
const onboarding = () => OnboardingPage({ searchParams: Promise.resolve({ start: "church" }) });
for (const [id, role] of Object.entries({
	OW: "owner",
	AD: "admin",
	ML: "member",
	MB: "member",
	XT: "owner",
	OD: "owner",
	OM: "member",
	RD: "member",
})) {
	test(`INV-tenancy: PLNT.01.${id} setup routes to the seat's home`, async () => {
		const organization = ["OD", "OM", "RD"].includes(id);
		const owner = { kind: organization ? "organization" : "plant", id: id === "XT" ? "south" : "north" };
		viewer = { status: "active", authority: { actor: { context: { kind: "seat", owner, role } } } };
		if (organization) {
			await assert.rejects(onboarding, { digest: "NEXT_REDIRECT;replace;/network;307;" });
			return;
		}
		const html = renderToStaticMarkup(await onboarding());
		assert.match(html, /<a href="\/home"[^>]*>Go to your church<\/a>/);
		await assert.rejects(() => HomePage({ searchParams: Promise.resolve({}) }), {
			digest: "NEXT_REDIRECT;replace;/overview;307;",
		});
	});
}

mock.module(pathToFileURL(web.resolve("next/font/google")).href, {
	exports: Object.fromEntries(
		"DM_Sans DM_Serif_Display DM_Serif_Text Inter Lora Merriweather Nunito_Sans Playfair_Display Source_Sans_3 Source_Serif_4 Work_Sans"
			.split(" ")
			.map((name) => [name, () => ({ style: { fontFamily: name } })]),
	),
});
const { getViewer } = await import("../../../apps/web/src/server/request-context.ts");
const { SettingsSectionPage } = await import("../../../apps/web/src/features/settings/dialog-routes.tsx");
const { SettingsDialog } = await import("../../../apps/web/src/features/settings/SettingsDialog.tsx");
const { SettingsProvider } = await import("../../../apps/web/src/features/settings/store.tsx");
const { createSettingsStore } = await import("../../../apps/web/src/features/settings/settings.store.ts");
const { createFixturePort } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");
const { settingsViewerOf } = await import("../../../apps/web/src/features/settings/server.ts");
const { createElement } = web("react");
const openChurch = () => SettingsSectionPage({ params: Promise.resolve({ section: "church" }) });
test("INV-privacy: PLNT.02.SO signed-out profile visit redirects to sign-in", async () => {
	viewer = { status: "unauthenticated", authority: null };
	await assert.rejects(openChurch, { digest: "NEXT_REDIRECT;replace;/signin?returnTo=%2Fsettings%2Fchurch;307;" });
});
for (const id of ["RD", "DS", "RS", "TR"]) {
	test(`INV-privacy: PLNT.02.${id} church settings show a locked profile`, async () => {
		const seat = id === "RD" ? { kind: "seat", owner: { kind: "organization" }, role: "member" } : { kind: "account" };
		viewer = {
			status: "active",
			accountId: id,
			discovery: id === "DS" || id === "RS",
			authority: { actor: { context: seat } },
		};
		await openChurch();
		const settings = settingsViewerOf(await getViewer());
		const { port } = createFixturePort("admin");
		const store = createSettingsStore({ port, seed: null });
		const html = renderToStaticMarkup(
			createElement(
				SettingsProvider,
				{ viewer: settings, store },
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
