import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount, propsOf } from "../evry/fake-dom.mts";

const { TocDisclosure } = await import("../../../packages/ui/src/display/Content.tsx");

const ITEMS = [
	{ id: "the-weight", label: "The Weight of the Calling", level: 2 as const },
	{ id: "requires", label: "What Church Planting Requires", level: 3 as const },
	{ id: "waiting", label: "Signs That Suggest Waiting", level: 2 as const },
];

async function contents() {
	const jumps: { id: string; listShown: boolean }[] = [];
	const onJump = (id: string) => jumps.push({ id, listShown: listShown() });
	const view = await mount(TocDisclosure, { items: ITEMS, current: "the-weight", onJump });
	const toggle = () => view.byTag("BUTTON").find((node) => node.textContent.trim() === "On this page")!;
	const list = () => view.byTag("UL")[0]!;
	const listShown = () => list().parentNode!.getAttribute("hidden") === null;
	const link = (label: string) => view.byTag("A").find((node) => node.textContent === label)!;
	return { view, toggle, list, listShown, link, jumps, onJump };
}

test("the phone contents start as one closed On this page button that names the list it controls", async () => {
	const { view, toggle, list, listShown } = await contents();
	assert.equal(view.byTag("BUTTON").length, 1);
	assert.equal(toggle().getAttribute("aria-expanded"), "false");
	assert.equal(toggle().getAttribute("aria-controls"), list().getAttribute("id"));
	assert.equal(listShown(), false);
	await view.unmount();
});

test("pressing On this page opens the article's headings below it and pressing it again closes them", async () => {
	const { view, toggle, listShown } = await contents();
	await view.click("On this page");
	assert.equal(toggle().getAttribute("aria-expanded"), "true");
	assert.equal(listShown(), true);
	assert.deepEqual(
		view.byTag("A").map((node) => `${node.getAttribute("href")} ${node.textContent}`),
		[
			"#the-weight The Weight of the Calling",
			"#requires What Church Planting Requires",
			"#waiting Signs That Suggest Waiting",
		],
	);
	await view.click("On this page");
	assert.equal(toggle().getAttribute("aria-expanded"), "false");
	assert.equal(listShown(), false);
	await view.unmount();
});

test("choosing a heading closes the list before the page jumps, so the section lands in view", async () => {
	const { view, toggle, link, jumps, onJump } = await contents();
	await view.click("On this page");
	const waiting = link("Signs That Suggest Waiting");
	assert.equal(waiting.getAttribute("data-scroll"), "instant");
	let prevented = false;
	await view.run(() =>
		propsOf(waiting).onClick?.({
			preventDefault() {
				prevented = true;
			},
		}),
	);
	assert.equal(prevented, true);
	assert.equal(toggle().getAttribute("aria-expanded"), "false");
	assert.deepEqual(jumps, [{ id: "waiting", listShown: false }]);
	await view.update({ items: ITEMS, current: "waiting", onJump });
	assert.deepEqual(jumps, [{ id: "waiting", listShown: false }]);
	await view.click("On this page");
	await view.run(() => propsOf(link("Signs That Suggest Waiting")).onClick?.({ preventDefault() {} }));
	assert.deepEqual(jumps, [
		{ id: "waiting", listShown: false },
		{ id: "waiting", listShown: false },
	]);
	await view.unmount();
});
