import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { mock, test } from "node:test";
import { mount, propsOf } from "../evry/fake-dom.mts";

Object.assign(document, {
	querySelectorAll: () => [],
	getElementById: () => null,
	createTreeWalker: () => ({ nextNode: () => null }),
	body: document.createElement("body"),
	documentElement: document.createElement("html"),
});
const Fake = document.body.constructor as new (name: string, type: number) => object;
Object.assign(Object.getPrototypeOf(document.body), {
	querySelectorAll: () => [],
	children: [],
	remove() {},
	insertAdjacentElement() {},
	getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
});
Object.assign(globalThis, {
	HTMLElement: Fake,
	MutationObserver: IntersectionObserver,
	NodeFilter: { SHOW_ELEMENT: 1 },
	getComputedStyle: () => ({ getPropertyValue: () => "" }),
	DocumentFragment: class extends Fake {
		constructor() {
			super("#document-fragment", 11);
		}
	},
	HTMLSelectElement: class {
		set value(_: string) {}
	},
});

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { createElement } = web("react");
const { ChurchSection } = await import("../../../apps/web/src/features/settings/sections/ChurchSection.tsx");
const { SettingsProvider } = await import("../../../apps/web/src/features/settings/store.tsx");
const { createSettingsStore } = await import("../../../apps/web/src/features/settings/settings.store.ts");
const { createFixturePort, previewViewer } =
	await import("../../../apps/web/src/features/settings/preview/fixtures.ts");
registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});

mock.method(web("next/headers"), "cookies", async () => new Map());
const { useProductSettings } = await import("../../../apps/web/src/features/settings/ProductSettings.tsx");
const { WorkspaceDeletionPage } = await import("../../../apps/web/src/features/settings/routes.tsx");
const { formatMoment } = await import("../../../apps/web/src/components/time.ts");

function churchSettings(role: "owner" | "admin") {
	location.pathname = "/settings/church";
	const viewer = previewViewer(role);
	const { port } = createFixturePort(role, { now: () => Date.parse("2026-12-17T12:00:00Z") });
	const store = createSettingsStore({ port, seed: null });
	return mount(() => {
		const { parts } = useProductSettings(viewer, true);
		assert.ok(parts);
		return createElement(
			SettingsProvider,
			{ store, viewer },
			createElement(ChurchSection, {
				onDeletionRequested: parts.dialog.onDeletionRequested,
			}),
		);
	}, {});
}

async function workspacePage(searchParams: URLSearchParams) {
	const screen = await WorkspaceDeletionPage({ searchParams: Promise.resolve(Object.fromEntries(searchParams)) });
	return mount(() => screen, {});
}

test("INV-plant-deletion: PLNT.04.AD Admin sees church settings without Delete church plant account", async (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	const page = await churchSettings("admin");
	assert.match(page.text(), /Lead planter/);
	assert.doesNotMatch(page.text(), /Delete church plant account/);
	await page.unmount();
});

test("INV-plant-deletion: PLNT.05 visitors without Owner proof see the proof form and no cancellation control", async () => {
	const page = await workspacePage(new URLSearchParams());
	assert.match(page.text(), /email and password of the Owner/);
	assert.doesNotMatch(page.text(), /Keep the church plant account/);
	await page.unmount();
});

test("INV-plant-deletion: the Owner confirms deletion in settings and sees the scheduled workspace deadline", async (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	const assign = t.mock.fn();
	Object.assign(location, { assign });
	const page = await churchSettings("owner");
	await page.click("Delete church plant account");
	const body = document.body as unknown as ReturnType<typeof page.all>[number];
	const input = body.all().find((node) => node.tagName === "INPUT");
	assert.ok(input);
	await page.run(() => propsOf(input).onChange?.({ target: { value: "Harvest Point Church" } }));
	const confirm = body.all().find((node) => node.tagName === "BUTTON" && node.textContent === "Delete account");
	assert.ok(confirm);
	assert.ok(!propsOf(confirm).disabled);
	await page.run(() => propsOf(confirm).onClick?.({}));
	await page.unmount();

	assert.equal(assign.mock.callCount(), 1);
	const destination = assign.mock.calls[0]?.arguments[0];
	assert.ok(destination instanceof URL);
	assert.equal(destination.pathname, "/workspace-deletion");
	const requestedUntil = destination.searchParams.get("until");
	assert.equal(requestedUntil, "2027-01-16T12:00:00.000Z");
	const status = await workspacePage(destination.searchParams);
	assert.match(status.text(), /Your church plant account is scheduled for deletion/);
	const deadline = formatMoment(requestedUntil, Intl.DateTimeFormat().resolvedOptions().timeZone);
	assert.ok(status.text().includes(`You can cancel until ${deadline}`));
	await status.unmount();
});
