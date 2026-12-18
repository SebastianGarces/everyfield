import { registerHooks, createRequire } from "node:module";
import type { SettingsPort, SettingsViewer } from "../../../apps/web/src/features/settings/port.ts";
const hooks = registerHooks({
	resolve(specifier, context, next) {
		return next(specifier, {
			...context,
			conditions: context.conditions.filter((c) => c !== "react-server" || specifier === "server-only"),
		});
	},
});
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { createElement } = web("react");
Object.assign(globalThis, { React: web("react") });
const { mount } = await import("../../unit/evry/fake-dom.mts");
const { SettingsProvider } = await import("../../../apps/web/src/features/settings/store.tsx");
const { ChurchSection } = await import("../../../apps/web/src/features/settings/sections/ChurchSection.tsx");
const { createSettingsStore } = await import("../../../apps/web/src/features/settings/settings.store.ts");
const { createFixturePort } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");
hooks.deregister();
export async function refusedProfile(viewer: SettingsViewer, getSection: SettingsPort["getSection"]) {
	const { port } = createFixturePort("owner");
	const store = createSettingsStore({ port: { ...port, getSection }, seed: null });
	const page = await mount(
		() =>
			createElement(SettingsProvider, { viewer, store }, createElement(ChurchSection, { onDeletionRequested() {} })),
		{},
	);
	try {
		return page.text();
	} finally {
		await page.unmount();
	}
}
