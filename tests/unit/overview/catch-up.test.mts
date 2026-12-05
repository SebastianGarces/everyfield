import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { mount, propsOf } = await import("../evry/fake-dom.mts");
Object.assign(globalThis, { getComputedStyle: () => ({ animationName: "none", display: "block" }) });

type Toast = { message: string; action?: { label: string; onSelect: () => void } };

const step = (key: string, title: string) => ({ key, title, reason: `Why ${title}.`, article: null });
const DISCOVERY = [step("vision-summary", "Write a vision summary"), step("intercessors", "Recruit intercessors")];
const CORE = [step("set-date", "Set a date")];
const data = {
	groups: [
		{ phase: { phase: 0, name: "Discovery" }, steps: DISCOVERY },
		{ phase: { phase: 1, name: "Core Group Development" }, steps: CORE },
	],
};

const toasts: Toast[] = [];
const calls: { keys: readonly string[]; answer: string }[] = [];
let dismissed = 0;
const pushed: string[] = [];

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		useRouter: () => ({ refresh() {}, push: (href: string) => pushed.push(href) }),
		usePathname: () => "/overview",
		useSearchParams: () => new URLSearchParams(),
	},
});
mock.module(new URL("../../../packages/ui/src/controls/Toaster.tsx", import.meta.url).href, {
	exports: { toast: (t: Toast) => toasts.push(t), Toaster: () => null },
});
mock.module(new URL("../../../apps/web/src/features/overview/actions.ts", import.meta.url).href, {
	exports: {
		answerUpNext: async () => ({ status: "ok" }),
		dismissPhaseReady: async () => ({ status: "ok" }),
		dismissCatchUp: async () => {
			dismissed++;
			return { status: "ok", value: { receiptId: "r" } };
		},
		answerCatchUp: async (_key: string, keys: readonly string[], answer: string) => {
			calls.push({ keys, answer });
			const tasks = answer === "add" ? keys.map((k) => ({ id: `task-${k}` })) : [];
			return { status: "ok", value: { receiptId: "r", stepKeys: keys, answer, tasks } };
		},
	},
});
const { CatchUpList } = await import("../../../apps/web/src/features/overview/CatchUp.tsx");
const { UpNextCard } = await import("../../../apps/web/src/features/overview/UpNext.tsx");
const { CatchUpState } = await import("../../../apps/web/src/features/overview/CatchUpState.tsx");

const reset = () => {
	toasts.length = 0;
	calls.length = 0;
	pushed.length = 0;
	dismissed = 0;
};
type View = Awaited<ReturnType<typeof mount>>;
const tick = (view: View, label: string) => {
	const box = view.all().find((n) => n.getAttribute("aria-label") === label || n.getAttribute("id") === label);
	if (!box) throw Error(`no ${label} checkbox`);
	return view.run(() =>
		propsOf(box).onClick?.({
			preventDefault() {},
			stopPropagation() {},
			isPropagationStopped: () => false,
			defaultPrevented: false,
		}),
	);
};
const selectAll = (view: View, phase: string) => {
	const label = view.byTag("LABEL").find((n) => n.textContent.trim() === `Select all in ${phase}`);
	if (!label) throw Error(`no Select all in ${phase}`);
	return tick(view, label.getAttribute("for")!);
};

test("Catch up groups earlier steps by phase, and Already done on a whole phase marks them in one go with Undo", async () => {
	reset();
	const view = await mount(CatchUpList, { data });
	const text = view.text();
	for (const words of [
		"Catch up",
		"Steps from earlier phases, in case you want them. All optional. Mark what's done, skip what doesn't fit, or add anything you still want to do.",
		"Phase 0 · Discovery",
		"Phase 1 · Core group",
		"Select all in Discovery",
		"Write a vision summary · Why Write a vision summary.",
		"Close Catch up",
	])
		assert.ok(text.includes(words), words);
	assert.ok(text.indexOf("Phase 0 · Discovery") < text.indexOf("Phase 1 · Core group"), "phase order");
	await selectAll(view, "Discovery");
	assert.match(view.text(), /2 selected/);
	await view.click("Already done");
	assert.deepEqual(calls, [{ keys: ["vision-summary", "intercessors"], answer: "done" }]);
	assert.ok(!view.text().includes("Write a vision summary"));
	assert.ok(!view.text().includes("Select all in Discovery"), "an emptied phase group is hidden");
	assert.equal(toasts.at(-1)?.message, "Marked 2 steps as already done. They won't show up in Up next.");
	assert.equal(toasts.at(-1)?.action?.label, "Undo");
	await view.run(() => toasts.at(-1)!.action!.onSelect());
	assert.equal(calls.at(-1)?.answer, "restore");
	assert.equal(toasts.at(-1)?.message, "Undone. Those steps are back in Catch up.");
	assert.ok(view.text().includes("Write a vision summary"), "the steps are back");
	await view.unmount();
});

test("Not for us and Add on single steps use the one-step copy, and Add offers View on the new task", async () => {
	reset();
	const view = await mount(CatchUpList, { data });
	await tick(view, "Select Recruit intercessors");
	assert.match(view.text(), /1 selected/);
	await view.click("Not for us");
	assert.equal(
		toasts.at(-1)?.message,
		"Set aside. It won't show up in Up next. You can still add it from its article.",
	);
	await view.run(() => toasts.at(-1)!.action!.onSelect());
	assert.equal(toasts.at(-1)?.message, "Undone. The step is back in Catch up.");
	const add = view.byTag("BUTTON").find((n) => n.getAttribute("aria-label") === "Add: Set a date")!;
	await view.run(() => propsOf(add).onClick?.({ preventDefault() {}, defaultPrevented: false }));
	assert.equal(toasts.at(-1)?.message, "Added to your tasks.");
	toasts.at(-1)!.action!.onSelect();
	assert.deepEqual(pushed, ["/tasks?task=task-set-date"]);
	await tick(view, "Select Write a vision summary");
	await tick(view, "Select Recruit intercessors");
	await view.click("Add to tasks");
	assert.equal(toasts.at(-1)?.message, "Added 2 tasks.");
	assert.match(view.text(), /You're all caught up\. Nothing left from earlier phases\./);
	await view.click("Close Catch up");
	assert.equal(dismissed, 1);
	assert.deepEqual(pushed.at(-1), "/overview");
	await view.unmount();
});

const PRE_LAUNCH = { phase: 4, name: "Pre-Launch (final three to four weeks)" };
const LAUNCH_SUNDAY = { phase: 5, name: "Launch Sunday" };
const upNext = (intro: boolean, phase: { phase: number; name: string } = PRE_LAUNCH) => ({
	plantName: "Hope Church",
	phase,
	steps: [],
	later: 0,
	saved: [],
	handled: false,
	moved: false,
	ready: null,
	catchUp: { intro },
});

test("Up next shows the Catch up intro once, and Not now leaves the permanent link", async () => {
	reset();
	const view = await mount(UpNextCard, { data: upNext(true) });
	assert.ok(view.text().includes("Starting partway through?"));
	assert.ok(
		view
			.text()
			.includes(
				"Hope Church is in Phase 4, Pre-launch. Steps from earlier phases aren't in your tasks, so nothing from them is waiting on you. If it helps, Catch up lets you mark what you've already done and skip what doesn't fit.",
			),
	);
	assert.ok(!view.text().includes("three to four weeks"), "no launch window the plant's real date can contradict");
	assert.ok(view.text().includes("Open Catch up"));
	assert.ok(!view.text().includes("Catch up on earlier phases"));
	await view.click("Not now");
	assert.equal(dismissed, 1);
	assert.equal(toasts.at(-1)?.message, "Catch up is hidden. You can open it from Up next anytime.");
	assert.ok(!view.text().includes("Starting partway through?"));
	assert.ok(view.text().includes("Catch up on earlier phases"));
	await view.unmount();
	const later = await mount(UpNextCard, { data: upNext(false) });
	assert.ok(!later.text().includes("Starting partway through?"));
	assert.ok(later.text().includes("Catch up on earlier phases"));
	await later.unmount();
	const none = await mount(UpNextCard, { data: { ...upNext(false), catchUp: null } });
	assert.ok(!none.text().includes("Catch up"));
	await none.unmount();
});

test("After Change phase moves a plant forward to Launch Sunday, the Catch up intro names Phase 5 and no phase it started in", async () => {
	reset();
	const view = await mount(UpNextCard, { data: upNext(true, LAUNCH_SUNDAY) });
	const text = view.text();
	assert.ok(text.includes("Hope Church is in Phase 5, Launch Sunday. Steps from earlier phases"), text);
	assert.ok(!text.includes("started in"), text);
	assert.ok(!text.includes("Phase 4"), text);
	await view.unmount();
});

test("A plant moved back to Pre-launch reads You're now in Pre-launch, with no claim about weeks left", async () => {
	reset();
	const moved = { ...upNext(false), moved: true, catchUp: null, steps: [step("promote", "Promote the launch")] };
	const view = await mount(UpNextCard, { data: moved });
	const text = view.text();
	assert.ok(text.includes("You're now in Pre-launch. Here are the first steps for this phase."), text);
	assert.ok(!/weeks/.test(text), text);
	await view.unmount();
});

test("The looks-ready card names Training and Pre-launch by their Overview names", async () => {
	reset();
	const ready = {
		...upNext(false, { phase: 3, name: "Training & Preparation" }),
		catchUp: null,
		ready: { next: PRE_LAUNCH },
	};
	const view = await mount(UpNextCard, { data: ready });
	const text = view.text();
	assert.ok(text.includes("Training looks ready"), text);
	assert.ok(
		text.includes(
			"Every sign for Training shows Met. Moving to Pre-launch is your call, whenever it feels right. Nothing changes until you do.",
		),
		text,
	);
	assert.ok(!text.includes("Pre-Launch") && !text.includes("&"), text);
	await view.unmount();
});

test("A plant that started on Launch Sunday reads Pre-launch on Catch up, with no launch window in the heading", async () => {
	reset();
	const view = await mount(CatchUpList, { data: { groups: [{ phase: PRE_LAUNCH, steps: CORE }] } });
	assert.ok(view.text().includes("Phase 4 · Pre-launch"));
	assert.ok(view.text().includes("Select all in Pre-launch"));
	assert.ok(!view.text().includes("three to four weeks"));
	await view.unmount();
});

test("A Member sees who Catch up is for and a link back to Overview, not a missing page", async () => {
	const view = await mount(CatchUpState, { state: "member" });
	const text = view.text();
	assert.ok(text.includes("Catch up is for Owners and Admins"), text);
	assert.ok(!text.includes("Page not found"));
	assert.ok(!text.includes("Nothing to catch up on"));
	assert.deepEqual(
		view.byTag("A").map((a) => [a.textContent.trim(), a.getAttribute("href")]),
		[
			["Overview", "/overview"],
			["Back to Overview", "/overview"],
		],
	);
	await view.unmount();
});

test("An Owner or Admin with nothing due sees Nothing to catch up on and a link back to Overview", async () => {
	const view = await mount(CatchUpState, { state: "nothing" });
	const text = view.text();
	assert.ok(text.includes("Nothing to catch up on"), text);
	assert.ok(!text.includes("Catch up is for Owners and Admins"));
	assert.ok(
		view.byTag("A").some((a) => a.textContent.trim() === "Back to Overview" && a.getAttribute("href") === "/overview"),
	);
	await view.unmount();
});
