import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { mount } = await import("../evry/fake-dom.mts");

type Answer = "later" | "decline";
type Toast = { message: string; action?: { label: string; onSelect: () => void } };

const STEPS = [
	{ key: "phase-0.commitments", title: "Agree the commitments", reason: "Families know what you ask." },
	{ key: "phase-0.prayer", title: "Start a prayer rhythm", reason: "The team prays together." },
	{ key: "phase-0.budget", title: "Draft a first budget", reason: "Money questions come early." },
].map((s) => ({ ...s, article: null, finding: null as Finding | null }));
type Finding = { lens: "prayer" | "cohesion"; label: string; standing: "attention" | "watch" };

const answers = new Map<string, Answer>();
const toasts: Toast[] = [];
let refreshes = 0;
const server = () => ({
	plantName: "Hope Church",
	phase: { phase: 0, name: "Discovery" },
	steps: STEPS.filter((s) => !answers.has(s.key)),
	later: [...answers.values()].filter((a) => a === "later").length,
	handled: answers.size > 0,
	moved: false,
	ready: null,
	catchUp: null,
});

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: { useRouter: () => ({ refresh: () => refreshes++, push() {} }) },
});
mock.module(new URL("../../../packages/ui/src/controls/Toaster.tsx", import.meta.url).href, {
	exports: { toast: (t: Toast) => toasts.push(t), Toaster: () => null },
});
mock.module(new URL("../../../apps/web/src/features/overview/actions.ts", import.meta.url).href, {
	exports: {
		answerUpNext: async (_key: string, stepKey: string, answer: Answer | "restore") => {
			if (answer === "restore") answers.delete(stepKey);
			else answers.set(stepKey, answer);
			return { status: "ok", value: { receiptId: "r", stepKey, answer, task: null } };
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
