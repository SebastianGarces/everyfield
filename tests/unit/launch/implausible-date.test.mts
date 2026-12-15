import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { addDays, dayText, daysBetween } from "../../../packages/contracts/src/common/day.ts";
import { localDate } from "../../../packages/contracts/src/common/time.ts";
import { countdown, plan as launchPlan, type Plan } from "../../../packages/contracts/src/launch/index.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const noAction = () => assert.fail("no action runs while rendering");
const actions = (path: string, names: string[]) =>
	mock.module(new URL(path, import.meta.url).href, {
		namedExports: Object.fromEntries(names.map((n) => [n, noAction])),
	});
actions("../../../apps/web/src/features/launch/actions.ts", [
	"setLaunchDate",
	"postponeLaunch",
	"completeMilestone",
	"reopenMilestone",
	"recordOutcome",
	"correctOutcome",
	"addGuest",
	"saveDebrief",
	"saveSummary",
	"chooseGatheringPath",
	"saveGathering",
	"setTeamGoal",
]);
actions("../../../apps/web/src/features/tasks/actions.ts", ["changeTaskStatus"]);
const { LaunchScreen } = await import("../../../apps/web/src/features/launch/LaunchScreen.tsx");
const { LaunchCard } = await import("../../../apps/web/src/features/overview/cards.tsx");

const text = (element: unknown) =>
	renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element))
		.replace(/<[^>]+>/g, " ")
		.replace(/&#x27;/g, "'")
		.replace(/\s+/g, " ")
		.trim();
const day = (d: string) => localDate.parse(d);
const TODAY = day("2026-12-05");
const plan = (targetDate: string): Plan =>
	launchPlan.parse({
		today: TODAY,
		phase: 4,
		timeZone: "America/Chicago",
		launch: { status: "scheduled", targetDate, revision: "2" },
		path: { kind: "launch_sunday" },
		revision: "2",
		milestones: [],
		outcome: null,
		guests: { count: 0, named: [] },
		launchTeam: { count: 0, goal: null },
		evidence: {
			guestNamesEntered: { status: "unknown", remaining: null },
			debriefDone: { status: "unknown" },
			submittedAt: null,
		},
		debrief: { draft: null, submitted: null },
		summary: { draft: null, published: [] },
		preparation: { launched: false, daysToLaunch: null, unfilledRoles: null, outstandingTraining: null },
	});
const launchPage = (p: Plan, admin = true) =>
	text(
		createElement(LaunchScreen, {
			plan: p,
			offers: { status: "ok", value: [] },
			viewer: { accountId: "00000000-0000-4000-8000-000000000001", admin },
		}),
	);
const overviewCard = (p: Plan, admin = true) =>
	text(createElement(LaunchCard, { loaded: { status: "ok", value: p }, admin }));

for (const stored of ["0027-12-09", "9999-12-31"]) {
	test(`a stored launch date of ${stored} gives a "date looks wrong" countdown instead of a count`, () => {
		assert.deepEqual(countdown({ status: "scheduled", targetDate: day(stored) }, TODAY), { kind: "implausible" });
	});

	test(`the Launch plan with a stored launch date of ${stored} renders and asks the Owner to change the date`, () => {
		const page = launchPage(plan(stored));
		assert.match(page, /Check date/);
		assert.match(page, new RegExp(`Launch Sunday ${stored} This launch date looks wrong`));
		assert.match(page, /Change the date to start it\. Change date/);
		assert.doesNotMatch(page, /days to go|days overdue/);
		assert.match(launchPage(plan(stored), false), /An Owner or Admin can change the date\./);
	});

	test(`the Overview launch card with a stored launch date of ${stored} renders and links to change it`, () => {
		const card = overviewCard(plan(stored));
		assert.match(
			card,
			new RegExp(
				`Check date Check the date Launch Sunday is saved as ${stored}, which looks wrong\\. Change it on the Launch plan to start the countdown\\. Change date`,
			),
		);
		assert.doesNotMatch(card, /\d+ days/);
		const member = overviewCard(plan(stored), false);
		assert.match(member, /An Owner or Admin can change it on the Launch plan\./);
		assert.doesNotMatch(member, /Change date/);
	});
}

test("after the date is corrected the normal countdown shows on both pages", () => {
	assert.deepEqual(countdown({ status: "scheduled", targetDate: day("2027-01-10") }, TODAY), {
		kind: "ahead",
		days: 36,
		window: false,
	});
	assert.match(overviewCard(plan("2027-01-10")), /36 days Until Sun, Jan 10, 2027/);
	const page = launchPage(plan("2027-01-10"));
	assert.match(page, /36 days to go, 5 Sundays Before the launch window/);
	assert.doesNotMatch(page, /looks wrong/);
});

test("day math on a year below 100 counts that year instead of throwing", () => {
	assert.equal(daysBetween("0027-12-08", "0027-12-09"), 1);
	assert.equal(addDays("0027-12-09", -28), "0027-11-11");
	assert.equal(dayText("0027-12-09", { year: "never" }), "Dec 9");
	assert.throws(() => daysBetween("2026-12-05", "0027-02-29"), RangeError);
});

test("only preparation Sundays strictly between church today and launch count", () => {
	assert.match(launchPage(plan("2026-12-06")), /1 day to go, 0 Sundays/);
	assert.match(launchPage(plan("2026-12-07")), /2 days to go, 1 Sunday Inside/);
	assert.match(launchPage({ ...plan("2026-12-13"), today: day("2026-12-06") }), /7 days to go, 0 Sundays/);
	assert.doesNotMatch(launchPage({ ...plan("2026-12-13"), launch: null }), /days? to go|\d Sundays?/);
});
