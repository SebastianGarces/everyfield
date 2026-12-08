import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { mount, propsOf } = await import("../evry/fake-dom.mts");

type Answer = "later" | "decline" | "add";
type Action = { label: string; onSelect: () => void };
type Toast = { message: string; tone?: string; action?: Action; secondAction?: Action };

const STEPS = [
	{ key: "phase-0.commitments", title: "Agree the commitments", reason: "Families know what you ask." },
	{ key: "phase-0.prayer", title: "Start a prayer rhythm", reason: "The team prays together." },
	{ key: "phase-0.budget", title: "Draft a first budget", reason: "Money questions come early." },
].map((s) => ({ ...s, article: null, finding: null as Finding | null }));
type Finding = { lens: "prayer" | "cohesion"; label: string; standing: "attention" | "watch" };

const answers = new Map<string, Answer>();
const toasts: Toast[] = [];
let refreshes = 0;
const pushed: string[] = [];
let undoRefused: string | null = null;
const server = () => ({
	plantName: "Hope Church",
	phase: { phase: 0, name: "Discovery" },
	steps: STEPS.filter((s) => !answers.has(s.key)),
	later: STEPS.filter((s) => answers.get(s.key) === "later").length,
	saved: STEPS.filter((s) => answers.get(s.key) === "later"),
	handled: answers.size > 0,
	moved: false,
	ready: null,
	catchUp: null,
});

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		useRouter: () => ({ refresh: () => refreshes++, push: (href: string) => pushed.push(href) }),
		usePathname: () => "/overview",
		useSearchParams: () => new URLSearchParams(),
	},
});
mock.module(new URL("../../../packages/ui/src/controls/Toaster.tsx", import.meta.url).href, {
	exports: { toast: (t: Toast) => toasts.push(t), Toaster: () => null },
});
mock.module(new URL("../../../apps/web/src/features/overview/actions.ts", import.meta.url).href, {
	exports: {
		answerUpNext: async (_key: string, stepKey: string, answer: Answer | "restore") => {
			if (answer === "restore" && undoRefused) return { status: "failed", code: undoRefused };
			if (answer === "restore") answers.delete(stepKey);
			else answers.set(stepKey, answer);
			const task = answer === "add" ? { id: "task-1" } : null;
			return { status: "ok", value: { receiptId: "r", stepKey, answer, task } };
		},
		dismissPhaseReady: async () => ({ status: "ok" }),
		dismissCatchUp: async () => ({ status: "ok" }),
	},
});
let evryOpened = 0;
mock.module(new URL("../../../apps/web/src/components/evry-opener.ts", import.meta.url).href, {
	exports: { useEvryOpener: () => () => evryOpened++ },
});
const { UpNextCard } = await import("../../../apps/web/src/features/overview/UpNext.tsx");

async function card() {
	answers.clear();
	toasts.length = 0;
	refreshes = 0;
	const view = await mount(UpNextCard, { data: server() });
	let seen = refreshes;
	const sync = async () => {
		if (refreshes === seen) return;
		seen = refreshes;
		await view.update({ data: server() });
	};
	return { view, sync };
}

test("Undo after Not for us shows the step in Up next again, with the server's fresh list", async () => {
	const { view, sync } = await card();
	await view.click("Not for us");
	await sync();
	assert.ok(!view.text().includes("Agree the commitments"), "the declined step leaves Up next");
	const undo = toasts.at(-1)?.action;
	assert.equal(undo?.label, "Undo");
	await view.run(() => undo!.onSelect());
	await sync();
	assert.equal(toasts.at(-1)?.message, "Undone. The step is back in Up next.");
	assert.ok(view.text().includes("Agree the commitments"), "the step is back on screen without a reload");
	await view.unmount();
});

test("the Add toast offers Undo and View: View opens the new task, and Undo puts the step back in Up next", async () => {
	const { view, sync } = await card();
	await view.click("Add");
	await sync();
	assert.ok(!view.text().includes("Agree the commitments"), "the added step leaves Up next");
	const added = toasts.at(-1)!;
	assert.deepEqual(
		[added.message, added.action?.label, added.secondAction?.label],
		["Added to your tasks.", "Undo", "View"],
	);
	added.secondAction!.onSelect();
	assert.equal(pushed.at(-1), "/tasks?task=task-1");
	await view.run(() => added.action!.onSelect());
	await sync();
	assert.equal(answers.has("phase-0.commitments"), false, "Undo restores the step");
	assert.equal(toasts.at(-1)?.message, "Undone. The step is back in Up next.");
	assert.ok(view.text().includes("Agree the commitments"), "the step is back on screen without a reload");
	await view.unmount();
});

test("Undo on Add after the task changed in Tasks says so and leaves the step out of Up next", async () => {
	const { view, sync } = await card();
	await view.click("Add");
	await sync();
	undoRefused = "conflict";
	try {
		await view.run(() => toasts.at(-1)!.action!.onSelect());
		await sync();
	} finally {
		undoRefused = null;
	}
	assert.equal(toasts.at(-1)?.message, "This task changed since it was added, so it stays in Tasks.");
	assert.ok(!view.text().includes("Agree the commitments"), "the step stays out of Up next");
	await view.unmount();
});

test("Later on one step then Not for us on another counts one step saved for later", async () => {
	const { view, sync } = await card();
	await view.click("Later");
	assert.match(view.text(), /1 saved for later/);
	await view.click("Not for us");
	await sync();
	assert.match(view.text(), /1 saved for later/);
	assert.doesNotMatch(view.text(), /2 saved for later/);
	await view.unmount();
});

test("steps saved for later open from the count with their reason and source, and Add takes one to Tasks", async () => {
	const article = {
		slug: "core-group/planning",
		title: "Planning Your Vision Meeting",
		source: { kind: "global", name: "Everyfield" },
	};
	STEPS[0]!.article = article as never;
	try {
		const { view, sync } = await card();
		for (const title of ["Agree the commitments", "Start a prayer rhythm"]) {
			const later = view.byTag("BUTTON").find((n) => n.getAttribute("aria-label") === `Later: ${title}`)!;
			await view.run(() => propsOf(later).onClick?.({ preventDefault() {}, defaultPrevented: false }));
			await sync();
		}
		await view.click("Add");
		await sync();
		assert.match(view.text(), /That's everything for now/);
		const toggle = () => view.byTag("BUTTON").find((n) => /saved for later$/.test(n.textContent))!;
		assert.equal(toggle().getAttribute("aria-expanded"), "false");
		await view.click("2 saved for later");
		assert.equal(toggle().getAttribute("aria-expanded"), "true", "the count opens the saved steps");
		const saved = view.text();
		assert.match(saved, /Agree the commitments · Families know what you ask\./);
		assert.match(saved, /From “Planning Your Vision Meeting” · Suggested by Everyfield · Read the article/);
		assert.match(saved, /Start a prayer rhythm · The team prays together\./);
		const add = view.byTag("BUTTON").find((n) => n.getAttribute("aria-label") === "Add: Agree the commitments")!;
		await view.run(() => propsOf(add).onClick?.({ preventDefault() {}, defaultPrevented: false }));
		await sync();
		assert.equal(answers.get("phase-0.commitments"), "add");
		assert.equal(toasts.at(-1)?.message, "Added to your tasks.");
		assert.equal(toggle().textContent, "1 saved for later");
		await view.unmount();
	} finally {
		STEPS[0]!.article = null;
	}
});

test("a brought-forward step names its lens and links it in Plant Intelligence; other steps show no such line", async () => {
	STEPS[1]!.finding = { lens: "prayer", label: "Prayer", standing: "attention" };
	STEPS[2]!.finding = { lens: "cohesion", label: "Core Group Cohesion", standing: "watch" };
	try {
		const { view } = await card();
		const links = view.byTag("A").map((a) => [a.textContent, a.getAttribute("href")]);
		assert.deepEqual(
			links.filter(([, href]) => href?.startsWith("/intelligence")),
			[
				["Prayer", "/intelligence#lens-prayer"],
				["Core Group Cohesion", "/intelligence#lens-cohesion"],
			],
		);
		const lines = view.byTag("P").map((p) => p.textContent);
		assert.ok(lines.includes("Moved up because Plant Intelligence marks Prayer for attention."));
		assert.ok(lines.includes("Moved up because Plant Intelligence is watching Core Group Cohesion."));
		assert.equal(lines.filter((l) => l.startsWith("Moved up")).length, 2, "the first step has no line");
		assert.doesNotMatch(
			lines.filter((l) => l.startsWith("Moved up")).join(" "),
			/\b(score|grade|behind|required|missing|\d+)\b/i,
		);
		await view.unmount();
	} finally {
		STEPS[1]!.finding = null;
		STEPS[2]!.finding = null;
	}
});

test("Ask Evry about these steps opens Evry", async () => {
	const { view } = await card();
	evryOpened = 0;
	await view.click("Ask Evry about these steps");
	assert.equal(evryOpened, 1);
	await view.unmount();
});
