import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { mount } from "../evry/fake-dom.mts";

Object.assign(document, { body: document.createElement("body"), documentElement: document.createElement("html") });
const Fake = document.body.constructor as new (name: string, type: number) => object;
Object.assign(Object.getPrototypeOf(document.body), {
	getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
});
Object.assign(globalThis, {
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
const { DeletionStatusScreen } =
	await import("../../../apps/web/src/features/settings/restricted/DeletionStatusScreen.tsx");

test("INV-plant-deletion: the Owner sees Delete church plant account and the Admin does not (PLNT.04.AD)", async (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	for (const role of ["admin", "owner"] as const) {
		const { port } = createFixturePort(role);
		const store = createSettingsStore({ port, seed: null });
		const page = await mount(
			() =>
				createElement(
					SettingsProvider,
					{ store, viewer: previewViewer(role) },
					createElement(ChurchSection, { onDeletionRequested() {} }),
				),
			{},
		);
		assert.match(page.text(), /Lead planter/);
		assert.equal(
			page.byTag("BUTTON").some((b) => b.textContent.includes("Delete church plant account")),
			role === "owner",
		);
		await page.unmount();
	}
});

const proof = {
	subject: { kind: "workspace" },
	initial: Promise.resolve({ status: "refused", error: { code: "proof_invalid" } }),
	zone: "UTC",
	now: Date.now,
	signInHref: "/signin",
};

test("INV-plant-deletion: PLNT.05 visitors without Owner proof see the proof form and no cancellation control", async () => {
	const page = await mount(DeletionStatusScreen, proof);
	assert.match(page.text(), /email and password of the Owner/);
	assert.doesNotMatch(page.text(), /Keep the church plant account/);
	await page.unmount();
});

test("INV-plant-deletion: after requesting deletion the Owner sees the scheduled state and cancellation deadline", async () => {
	const page = await mount(DeletionStatusScreen, { ...proof, requestedUntil: "2027-01-16T12:00:00Z" });
	assert.match(page.text(), /Your church plant account is scheduled for deletion/);
	assert.match(page.text(), /You can cancel until .*16/);
	await page.unmount();
});
