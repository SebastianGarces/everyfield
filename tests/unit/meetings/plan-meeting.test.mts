import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { mount, propsOf } from "../evry/fake-dom.mts";

class Control {
	get value() {
		return "";
	}
	set value(_: string) {}
}
const body = document.createElement("div");
Object.assign(Object.getPrototypeOf(body), {
	insertAdjacentElement() {},
	querySelectorAll: () => [],
	hasAttribute: () => false,
	remove() {},
	children: [],
});
Object.assign(document, {
	body,
	documentElement: document.createElement("html"),
	defaultView: globalThis,
	querySelectorAll: () => [],
	getElementById: () => body,
	createTreeWalker: () => ({ nextNode: () => null }),
});
const Fake = body.constructor as new (name: string, type: number) => object;
Object.assign(globalThis, {
	DocumentFragment: class extends Fake {
		constructor() {
			super("#document-fragment", 11);
		}
	},
	HTMLTextAreaElement: Control,
	HTMLInputElement: Control,
	HTMLSelectElement: Control,
	HTMLElement: Control,
	NodeFilter: {},
	getComputedStyle: () => ({ getPropertyValue: () => "" }),
	MutationObserver: class {
		observe() {}
		disconnect() {}
	},
});

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
type Node = Parameters<typeof propsOf>[0];
type Saved = { status: "ok"; value: { meeting: { id: string } } };

const pushed: string[] = [];
const sent: { requestKey: string; input: unknown }[] = [];
let answer: () => Promise<Saved> = async () => saved;
const saved: Saved = { status: "ok", value: { meeting: { id: "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d" } } };

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: { useRouter: () => ({ push: (href: string) => pushed.push(href), refresh() {}, prefetch() {} }) },
});
mock.module(new URL("../../../apps/web/src/features/meetings/actions.ts", import.meta.url).href, {
	exports: {
		scheduleMeeting: (requestKey: string, input: unknown) => {
			sent.push({ requestKey, input });
			return answer();
		},
		editMeeting: () => assert.fail("planning never edits"),
	},
});
mock.module(new URL("../../../apps/web/src/features/meetings/fetch.ts", import.meta.url).href, {
	exports: {
		listVenues: async () => ({ status: "ok", value: { items: [] } }),
		listMinistries: async () => ({ status: "ok", value: [] }),
	},
});
const { PlanMeetingDialog } = await import("../../../apps/web/src/features/meetings/PlanMeetingDialog.tsx");
const { useSaveIntent } = await import("../../../apps/web/src/components/save/parts.tsx");

function Planning() {
	const lane = useSaveIntent({ explain: (code: string) => code });
	return createElement(PlanMeetingDialog, { open: true, onOpenChange() {}, lane });
}

async function plan() {
	pushed.length = 0;
	sent.length = 0;
	const page = await mount(Planning, {});
	const nodes = () => (body as unknown as Node).all();
	const date = nodes().find((n) => n.tagName === "INPUT" && propsOf(n).type === "date");
	assert.ok(date, `a date field in: ${body.textContent}`);
	await page.run(() => propsOf(date).onChange?.({ target: { value: "2026-12-10" } }));
	const submit = () =>
		page.run(() => {
			const form = nodes().find((n) => n.tagName === "FORM");
			assert.ok(form, `a form in: ${body.textContent}`);
			return void propsOf(form).onSubmit?.({ preventDefault() {} });
		});
	const button = () => nodes().find((n) => n.tagName === "BUTTON" && n.textContent.trim() === "Plan meeting");
	return { page, submit, button };
}

test("Plan meeting opens the meeting it saved, with no lost-connection notice", async () => {
	answer = async () => saved;
	for (let attempt = 0; attempt < 5; attempt++) {
		const { page, submit } = await plan();
		await submit();
		assert.deepEqual(pushed, ["/meetings/6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d"]);
		assert.equal(sent.length, 1);
		assert.ok(!body.textContent!.includes("did not hear back"), body.textContent!);
		await page.unmount();
	}
});

test("A slow save shows Plan meeting busy, sends once however often it is chosen, then opens the meeting", async () => {
	let finish: (r: Saved) => void = () => {};
	answer = () => new Promise<Saved>((resolve) => (finish = resolve));
	const { page, submit, button } = await plan();
	await submit();
	assert.equal(button()?.getAttribute("aria-busy"), "true");
	await submit();
	await submit();
	assert.equal(sent.length, 1);
	assert.deepEqual(pushed, []);
	await page.run(() => finish(saved));
	assert.deepEqual(pushed, ["/meetings/6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d"]);
	assert.equal(sent.length, 1);
	assert.ok(!body.textContent!.includes("did not hear back"), body.textContent!);
	await page.unmount();
});
