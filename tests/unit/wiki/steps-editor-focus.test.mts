import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { mount } from "../evry/fake-dom.mts";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { StepsEditor, useStepList } = await import("../../../apps/web/src/features/wiki/steps-editor.tsx");

type Node = { tagName: string; getAttribute(name: string): string | null; all(): Node[] };
const focusedNodes: Node[] = [];
const focused = () =>
	focusedNodes.at(-1)?.tagName === "TEXTAREA"
		? "reason"
		: focusedNodes.at(-1)?.getAttribute("placeholder")?.startsWith("Start with a verb")
			? "task"
			: focusedNodes.at(-1)?.tagName;

const step = {
	key: "intercessors",
	title: "Book a planning call with your coach",
	description: "",
	reason: "Your coach can spot gaps\nbefore launch",
	subtasks: [],
};
const view = {
	organizationId: "00000000-0000-4000-8000-000000000001",
	organizationName: "Grace Church",
	steps: [step],
	everyfield: [step],
	fresh: false,
};

let state: ReturnType<typeof useStepList> | undefined;
const Editor = () => {
	state = useStepList(view);
	return createElement(StepsEditor, { view, state });
};

async function editor() {
	const page = await mount(Editor, {});
	const proto = Object.getPrototypeOf(page.all()[0]);
	proto.focus = function (this: Node) {
		focusedNodes.push(this);
	};
	proto.querySelector = function (this: Node, selector: string) {
		const [, name = "", value] = selector.match(/^\[([^=\]]+)="([^"]*)"\]$/) ?? [];
		return this.all().find((n) => n.tagName && n.getAttribute(name) === value) ?? null;
	};
	const edit = (next: Partial<typeof step>) =>
		page.run(() => {
			const row = state?.list.rows[0];
			if (row) state?.change({ type: "edit", uid: row.uid, step: { ...row.step, ...next } });
		});
	return { page, edit, check: () => page.run(() => state?.check()) };
}

test("INV-steps-editor-focus: fixing a one-line error keeps focus in the reason", async () => {
	focusedNodes.length = 0;
	const { page, edit, check } = await editor();
	await check();
	assert.match(page.text(), /Keep this to one line\./);
	assert.equal(focused(), "reason", "the check focuses the invalid reason");
	await edit({ reason: "Y" });
	assert.doesNotMatch(page.text(), /Keep this to one line\./);
	assert.equal(focused(), "reason", "the reason keeps focus once its error clears");
	await edit({ reason: "Your coach can spot gaps" });
	assert.equal(focused(), "reason");
	await page.unmount();
});

test("INV-steps-editor-focus: an empty task name takes focus first and keeps it while typing", async () => {
	focusedNodes.length = 0;
	const { edit, check } = await editor();
	await edit({ title: "" });
	await check();
	assert.equal(focused(), "task");
	await edit({ title: "B" });
	assert.equal(focused(), "task", "a one-line error left on the row does not pull focus to the reason");
});
