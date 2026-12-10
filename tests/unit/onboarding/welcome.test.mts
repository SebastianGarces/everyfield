import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const markup = (element: unknown) =>
	renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element)).replaceAll("<!-- -->", "");
const { FinishStep, WelcomeGlance } = await import("../../../apps/web/src/features/onboarding/steps/Setup.tsx");
const { welcomeOf } = await import("../../../apps/web/src/features/onboarding/model.ts");
const { launchShown } = await import("../../../apps/web/src/features/overview/model.ts");

const TODAY = "2027-01-04";
const plan = (launch: unknown, outcome: unknown = null) => ({ status: "ok", value: { today: TODAY, launch, outcome } });
const scheduled = (targetDate: string) => ({ status: "scheduled", targetDate, revision: "1" });
const step = (n: number) => ({
	key: `step-${n}`,
	title: `Step number ${n}`,
	reason: "",
	article: null,
	finding: null,
});
const upNext = (count: number) => ({
	status: "ok",
	value: { steps: Array.from({ length: count }, (_, i) => step(i + 1)) },
});
const lost = { status: "lost" };

const glance = (welcome: unknown, phase = 1) => markup(createElement(WelcomeGlance, { phase, welcome }));

test("the Welcome screen lists the first three Up next steps in Up next's order, fewer when Up next has fewer", () => {
	const five = welcomeOf(upNext(5) as never, plan(null) as never);
	assert.deepEqual(five.steps, {
		status: "ok",
		value: [1, 2, 3].map((n) => ({ key: `step-${n}`, title: `Step number ${n}` })),
	});
	const html = glance(five);
	assert.match(
		html,
		/<ol[^>]*><li[^>]*>Step number 1<\/li><li[^>]*>Step number 2<\/li><li[^>]*>Step number 3<\/li><\/ol>/,
	);
	assert.doesNotMatch(html, /Step number 4/);

	const two = glance(welcomeOf(upNext(2) as never, plan(null) as never));
	assert.match(two, /Step number 1<\/li><li[^>]*>Step number 2<\/li><\/ol>/);

	const none = glance(welcomeOf(upNext(0) as never, plan(null) as never));
	assert.match(none, /Nothing in Up next right now\./);
	assert.doesNotMatch(none, /<ol/);
});

test("the Welcome screen links to Overview's Up next card and offers no Add, Later or Decline", () => {
	const html = glance(welcomeOf(upNext(3) as never, plan(null) as never));
	assert.match(html, /<a [^>]*href="\/overview#up-next"[^>]*>See all of Up next<\/a>/);
	assert.doesNotMatch(html, /<button/);
	assert.doesNotMatch(html, />(Add|Later|Not for us)</);
});

test("the Welcome screen names the church plant's current phase", () => {
	assert.match(
		glance(welcomeOf(upNext(0) as never, plan(null) as never), 1),
		/<h2[^>]*>Phase 1, Core group development<\/h2>/,
	);
	assert.match(glance(welcomeOf(upNext(0) as never, plan(null) as never), 4), /<h2[^>]*>Phase 4, Pre-launch<\/h2>/);
});

test("the Welcome countdown shows Overview's Launch Sunday state: none, ahead, today, overdue, postponed and implausible", () => {
	const launchRow = (launch: unknown) => {
		const loaded = plan(launch);
		const html = glance(welcomeOf(upNext(0) as never, loaded as never));
		return { html, shown: launchShown(loaded.value as never) };
	};

	const none = launchRow(null);
	assert.equal(none.shown.kind, "none");
	assert.doesNotMatch(none.html, /Launch Sunday/);
	assert.doesNotMatch(none.html, /0 days/);
	assert.doesNotMatch(launchRow({ status: "scheduled", targetDate: null, revision: "1" }).html, /Launch Sunday|days/);

	const ahead = launchRow(scheduled("2027-02-15"));
	assert.deepEqual(ahead.shown, { kind: "ahead", days: 42, date: "2027-02-15" });
	assert.match(
		ahead.html,
		/<dt[^>]*>Launch Sunday<\/dt><dd[^>]*><span[^>]*>42 days<\/span><span[^>]*>Until Mon, Feb 15(, 2027)?<\/span>/,
	);

	const today = launchRow(scheduled(TODAY));
	assert.equal(today.shown.kind, "today");
	assert.match(today.html, />Today<\/span><span[^>]*>Mon, Jan 4(, 2027)?<\/span>/);
	assert.doesNotMatch(today.html, /0 days/);

	const overdue = launchRow(scheduled("2026-12-27"));
	assert.equal(overdue.shown.kind, "overdue");
	assert.match(overdue.html, />Sun, Dec 27(, 2026)?<\/span>/);
	assert.match(overdue.html, /This date has passed and no Launch Sunday is recorded yet\./);
	assert.doesNotMatch(overdue.html, /\d+ days?</);

	const postponed = launchRow({ status: "postponed", targetDate: null, revision: "1" });
	assert.equal(postponed.shown.kind, "postponed");
	assert.match(postponed.html, />Postponed<\/span><span[^>]*>No date is set right now\.<\/span>/);

	const implausible = launchRow(scheduled("1999-05-02"));
	assert.equal(implausible.shown.kind, "implausible");
	assert.match(implausible.html, />Check the date<\/span>/);
	assert.match(implausible.html, /Launch Sunday is saved as 1999-05-02, which looks wrong\./);
	assert.doesNotMatch(implausible.html, /\d+ days?</);
});

test("a failed Up next or launch plan load shows one couldn't load line for that part and keeps the rest", () => {
	const noSteps = glance(welcomeOf(lost as never, plan(scheduled("2027-02-15")) as never));
	assert.match(noSteps, /Up next couldn’t load\./);
	assert.match(noSteps, />42 days</);
	assert.match(noSteps, /Phase 1, Core group development/);

	const noLaunch = glance(welcomeOf(upNext(3) as never, { status: "denied" } as never));
	assert.match(noLaunch, /Launch Sunday couldn’t load\./);
	assert.match(noLaunch, /Step number 3/);
	assert.doesNotMatch(noLaunch, /Up next couldn’t load/);
});

const resume = (completion: unknown) => ({
	status: "available",
	basics: "created",
	plant: { kind: "plant", id: "00000000-0000-4000-8000-000000000001" },
	revision: "3",
	materialRevision: "3",
	currentPhase: 1,
	lead: { answer: "no" },
	journey: { status: "pending" },
	launch: { status: "pending" },
	scheduledLaunchDate: null,
	scheduleRevision: "1",
	peopleStep: "pending",
	completion,
	reading: { status: "incomplete" },
	values: "missing",
	practiceService: "missing",
	promotionPlan: "missing",
});
const finish = (completion: unknown) =>
	markup(
		createElement(FinishStep, {
			state: { notice: null, pending: null },
			actions: { go() {}, edit() {}, run: async () => "ok", refresh: async () => {} },
			resume: resume(completion),
			plantName: "Harvest Point",
			articleCount: 3,
		}),
	);

test("the finished Welcome screen keeps the answers summary, Still to do, Review answers and Go to Overview below the new block", () => {
	const html = finish({ status: "completed", completedAt: "2027-01-04T10:00:00.000Z", materialRevision: "3" });
	assert.match(html, /Welcome to Harvest Point/);
	const order = ["Phase 1, Core group development", "Up next", ">Church<", ">Lead<", "Still to do", "Review answers"];
	const at = order.map((t) => html.indexOf(t));
	assert.ok(
		at.every((i) => i >= 0),
		`missing one of ${order.join(", ")}`,
	);
	assert.deepEqual(
		[...at].sort((a, b) => a - b),
		at,
		"phase, steps, then the summary",
	);
	assert.match(html, /<a [^>]*href="\/overview"[^>]*>Go to Overview<\/a>/);
});

test("the unfinished Ready to start screen has no phase block, countdown or steps", () => {
	const html = finish({ status: "unfinished" });
	assert.match(html, /Ready to start\?/);
	assert.doesNotMatch(html, /data-onboarding-welcome/);
	assert.doesNotMatch(html, /Up next|Core group development<\/h2>/);
	assert.match(html, /Finish setup/);
});
