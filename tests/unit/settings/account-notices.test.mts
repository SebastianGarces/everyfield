import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { mount, propsOf } from "../evry/fake-dom.mts";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");

const stored = new Map<string, string>();
const assigned: string[] = [];
Object.assign(globalThis, {
	localStorage: {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => void stored.set(key, value),
	},
});
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
Object.assign(globalThis.location, { assign: (url: URL | string) => void assigned.push(String(url)) });

const { EmailChange } = await import("../../../apps/web/src/features/settings/flows/EmailChange.tsx");
const { AccountSection } = await import("../../../apps/web/src/features/settings/sections/AccountSection.tsx");
const { SettingsProvider } = await import("../../../apps/web/src/features/settings/store.tsx");
const { createSettingsStore } = await import("../../../apps/web/src/features/settings/settings.store.ts");
const { createFixturePort } = await import("../../../apps/web/src/features/settings/preview/fixtures.ts");

const viewer = { context: "account", accountId: "11111111-1111-4111-8111-111111111111" } as const;
const pending = (requestId: string, email: string) => ({ requestId, email }) as never;

function emailHost(props: { pending: unknown }) {
	const { port } = createFixturePort("admin");
	const store = createSettingsStore({ port, seed: null });
	return createElement(
		SettingsProvider,
		{ store, viewer },
		createElement(EmailChange, { currentEmail: "old@example.test", onRequested() {}, ...props }),
	);
}

test("BUG-account-notice: the pending email-change notice comes from the server's request and stays gone once dismissed", async () => {
	const first = pending("22222222-2222-4222-8222-222222222222", "new@example.test");
	const page = await mount(emailHost, { pending: first });
	assert.match(page.text(), /We sent a link to new@example\.test/);
	await page.update({ pending: first });
	assert.match(page.text(), /We sent a link to new@example\.test/, "a reload rebuilds it from the request");
	await page.click("Dismiss");
	assert.doesNotMatch(page.text(), /We sent a link/);
	await page.unmount();

	const reloaded = await mount(emailHost, { pending: first });
	assert.doesNotMatch(reloaded.text(), /We sent a link/, "a dismissed notice stays gone after a reload");
	await reloaded.update({ pending: pending("33333333-3333-4333-8333-333333333333", "newer@example.test") });
	assert.match(reloaded.text(), /We sent a link to newer@example\.test/, "a newer request shows again");
	assert.doesNotMatch(reloaded.text(), /new@example\.test\b/);
	await reloaded.update({ pending: null });
	assert.doesNotMatch(reloaded.text(), /We sent a link/, "a completed or expired request shows nothing");
	await reloaded.unmount();
});

function accountHost(props: { port: unknown }) {
	const store = createSettingsStore({ port: props.port as never, seed: null });
	return createElement(
		SettingsProvider,
		{ store, viewer },
		createElement(AccountSection, { onDeletionRequested() {} }),
	);
}

for (const reached of ["committed", "never committed", "signed out"] as const) {
	test(`BUG-account-load-latest: Load latest after an unreachable save shows what is stored (${reached})`, async () => {
		const { port } = createFixturePort("admin");
		const wrapped = {
			...port,
			saveSection: async (request: Parameters<typeof port.saveSection>[0]) => {
				if (reached === "committed") await port.saveSection(request);
				throw new TypeError("Failed to fetch");
			},
			getSection: async (request: Parameters<typeof port.getSection>[0]) => {
				if (reached === "signed out" && calls++ > 0) throw new TypeError("Failed to fetch");
				return port.getSection(request);
			},
		};
		let calls = 0;
		assigned.length = 0;
		const page = await mount(accountHost, { port: wrapped });
		const name = () => page.byTag("INPUT").find((n) => propsOf(n).autoComplete === "name")!;
		const before = String(propsOf(name()).value);
		await page.run(() => propsOf(name()).onChange?.({ target: { value: "Saved Elsewhere" } }));
		await page.click("Save");
		assert.match(page.text(), /could not be reached.*Reference EF-OFFLINE/);
		assert.equal(propsOf(name()).value, "Saved Elsewhere");
		await page.click("Load latest");
		if (reached === "signed out") {
			assert.deepEqual(assigned, ["https://app.example.test/settings/account"]);
		} else {
			assert.equal(propsOf(name()).value, reached === "committed" ? "Saved Elsewhere" : before);
			assert.doesNotMatch(page.text(), /EF-OFFLINE/);
			assert.deepEqual(assigned, []);
		}
		await page.unmount();
	});
}
