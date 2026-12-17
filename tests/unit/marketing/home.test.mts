import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mount, propsOf } from "../evry/fake-dom.mts";

let reduced = false;
const motionListeners = new Set<() => void>();
Object.assign(globalThis, {
	matchMedia: () => ({
		get matches() {
			return reduced;
		},
		addEventListener: (_: string, listener: () => void) => motionListeners.add(listener),
		removeEventListener: (_: string, listener: () => void) => motionListeners.delete(listener),
	}),
});
const visibilityListeners = new Set<() => void>();
Object.assign(document, {
	hidden: false,
	getElementById: () => null,
	addEventListener: (type: string, listener: () => void) =>
		type === "visibilitychange" && visibilityListeners.add(listener),
	removeEventListener: (_: string, listener: () => void) => visibilityListeners.delete(listener),
});

let intersect: (entries: { isIntersecting: boolean }[]) => void;
Object.assign(globalThis, {
	IntersectionObserver: class {
		constructor(callback: typeof intersect) {
			intersect = callback;
		}
		observe() {}
		disconnect() {}
	},
});
const { Carousel } = await import("../../../apps/web/src/marketing/home/Carousel.tsx");
const { Proposal } = await import("../../../apps/web/src/marketing/home/Demos.tsx");
import raw from "../../../design/marketing-copy.json" with { type: "json" };

test("the visible card and timer follow manual wrap, pause, visibility and motion preferences", async (t) => {
	t.mock.timers.enable({ apis: ["setTimeout"] });
	const page = await mount(Carousel, { cards: ["1", "2", "3", "4", "5", "6"] });
	const check = (n: number) => {
		assert.deepEqual(
			page
				.byTag("ARTICLE")
				.filter((a) => a.getAttribute("aria-hidden") === "false")
				.map((a) => a.textContent),
			[String(n).repeat(2)],
		);
		assert.deepEqual(
			page
				.all()
				.filter((a) => a.getAttribute("aria-current") === "step")
				.map((a) => a.getAttribute("aria-label")),
			[`Card ${n} of 6`],
		);
	};
	const tick = (ms: number) => page.run(() => t.mock.timers.tick(ms));
	const click = (name: string) =>
		page.run(() => propsOf(page.byTag("BUTTON").find((b) => b.getAttribute("aria-label") === name)!).onClick?.({}));
	const visible = (v: boolean) => page.run(() => intersect([{ isIntersecting: v }]));
	await visible(true);
	await tick(5999);
	check(1);
	await tick(1);
	check(2);
	await tick(3000);
	await click("Previous card");
	await tick(3001);
	check(1);
	await click("Pause carousel");
	await click("Previous card");
	await tick(7000);
	check(6);
	await click("Next card");
	check(1);
	await click("Play carousel");
	await tick(5000);
	await visible(false);
	await tick(9000);
	check(1);
	await visible(true);
	await tick(5999);
	check(1);
	await tick(1);
	check(2);
	const hidden = (value: boolean) =>
		page.run(() => {
			Object.assign(document, { hidden: value });
			for (const f of visibilityListeners) f();
		});
	await tick(4000);
	await hidden(true);
	await tick(9000);
	check(2);
	await hidden(false);
	await tick(5999);
	check(2);
	await page.run(() => {
		reduced = true;
		for (const f of motionListeners) f();
	});
	await tick(7000);
	check(2);
	assert.ok(!page.lines().includes("Pause carousel"));
	await click("Next card");
	check(3);
	await page.unmount();
});
test("approval adds only the meeting and reset returns to draft", async () => {
	const page = await mount(Proposal, { copy: raw.shared.home });
	assert.match(page.text(), /Draft/);
	await page.click("Approve");
	assert.match(page.text(), /Meeting added\. 9 invitations ready for your review\./);
	await page.click("Reset demo");
	assert.match(page.text(), /Draft/);
	assert.doesNotMatch(page.text(), /Meeting added/);
	await page.unmount();
});
