import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire, registerHooks } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { instant, localDate } from "../../../packages/contracts/src/common/time.ts";
import type { AssessmentView, NewestRun } from "../../../packages/contracts/src/intelligence/assessment.ts";
import type { PlantFacts } from "../../../packages/contracts/src/intelligence/facts.ts";
import { mount } from "../evry/fake-dom.mts";
import { facts } from "./views-fixture.mjs";

registerHooks({
	resolve: (specifier, context, next) =>
		specifier === "server-only" ? { url: "data:text/javascript,", shortCircuit: true } : next(specifier, context),
});
const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const { AssessmentScreen } = await import("../../../apps/web/src/features/intelligence/AssessmentScreen.tsx");

const MINUTE = 60_000;
const firstRun = (state: NewestRun["state"] | null, currentPhase = 1): AssessmentView => ({
	current: null,
	newest: state ? { state, retryAt: null, grounding: null, cause: null } : null,
	currentPhase,
	seen: false,
	feedback: [],
});

async function openPage(view: AssessmentView, launch: Pick<PlantFacts, "firstService" | "debrief"> = {}) {
	let rechecks = 0;
	const router = { back() {}, forward() {}, push() {}, replace() {}, prefetch() {}, refresh: () => rechecks++ };
	const Page = ({ view }: { view: AssessmentView }) =>
		createElement(
			AppRouterContext.Provider,
			{ value: router },
			createElement(AssessmentScreen, { view, facts: { ...facts, ...launch }, outOfDate: false }),
		);
	const page = await mount(Page, { view });
	return { page, rechecks: () => rechecks, show: (next: AssessmentView) => page.update({ view: next }) };
}

test("an open Plant Intelligence page re-reads each minute while the first assessment is on its way, and stops once it is not", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	const { page, rechecks, show } = await openPage(firstRun("preparing"));
	assert.match(page.text(), /Your first Phase 1 · .+ assessment is on its way/);
	assert.equal(rechecks(), 0, "nothing is re-read before a minute passes");
	mock.timers.tick(MINUTE);
	assert.equal(rechecks(), 1, "a preparing first run is re-checked after a minute");
	await show(firstRun("deferred"));
	mock.timers.tick(MINUTE);
	assert.equal(rechecks(), 2, "a deferred first run is still re-checked");
	await show(firstRun("failed"));
	mock.timers.tick(3 * MINUTE);
	assert.equal(rechecks(), 2, "a failed first run is not re-checked");
	await show(firstRun("preparing"));
	mock.timers.tick(MINUTE);
	assert.equal(rechecks(), 3);
	await page.unmount();
	mock.timers.tick(3 * MINUTE);
	assert.equal(rechecks(), 3, "a page that has been left re-reads nothing");
});

test("a page with no first run under way never re-reads on its own", async (t) => {
	mock.timers.enable({ apis: ["setInterval"] });
	t.after(() => mock.timers.reset());
	for (const state of [null, "failed", "needs_review"] as const) {
		const { page, rechecks } = await openPage(firstRun(state));
		mock.timers.tick(5 * MINUTE);
		assert.equal(rechecks(), 0, String(state));
		await page.unmount();
	}
});

test("a new Pre-launch plant's first screen names its phase and says the first assessment is on its way until a run fails", async () => {
	for (const state of [null, "preparing", "deferred"] as const) {
		const { page } = await openPage(firstRun(state, 4));
		assert.match(page.text(), /Your first Phase 4 · Pre-launch assessment is on its way/, String(state));
		assert.doesNotMatch(page.text(), /couldn't be prepared yet/, String(state));
		await page.unmount();
	}
	const { page } = await openPage(firstRun("failed", 4));
	assert.match(page.text(), /Your first assessment couldn't be prepared yet/, "a genuine failure still says so");
	await page.unmount();
});

test("INV-launch: Plant Intelligence shows held attendance and the submitted guest balance before an assessment", async (t) => {
	const { page } = await openPage(firstRun(null, 5), {
		firstService: { path: "launch_sunday", status: "met", heldOn: localDate.parse("2026-12-13"), attendance: 84 },
		debrief: {
			submitted: true,
			submittedAt: instant.parse("2026-12-14T10:00:00.000Z"),
			missingNames: true,
			missingCount: 2,
		},
	});
	t.after(() => page.unmount());
	assert.match(
		page.text(),
		/Launch Sunday held.*Sun, Dec 13, 2026.*84 attended\. 2 guests still need to be entered in People\./,
	);
});
