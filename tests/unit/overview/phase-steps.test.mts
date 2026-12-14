import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { phaseSetupSteps, type SetupStep } from "../../../packages/contracts/src/dashboard/index.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const web = createRequire(root + "apps/web/package.json");
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const { AppRouterContext } = web("next/dist/shared/lib/app-router-context.shared-runtime");
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
mock.module(new URL("../../../apps/web/src/features/overview/actions.ts", import.meta.url).href, {
	exports: { dismissPrompt: async () => ({ status: "ok" }) },
});
for (const dialog of ["meetings/PlanMeetingDialog.tsx", "people/AddPersonDialog.tsx"])
	mock.module(new URL(`../../../apps/web/src/features/${dialog}`, import.meta.url).href, {
		exports: { PlanMeetingDialog: () => null, AddPersonDialog: () => null },
	});
const { GetStarted } = await import("../../../apps/web/src/features/overview/client.tsx");

const html = (element: unknown): string =>
	renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element));
const text = (markup: string) =>
	markup
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
const titles = (markup: string) =>
	[...markup.matchAll(/<li[^>]*>.*?<p class="[^"]*font-medium[^"]*">(.*?)<\/p>/g)].map((m) =>
		(m[1] ?? "").replace(/<[^>]+>/g, "").replace(" (done)", ""),
	);
const links = (markup: string) =>
	[...markup.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((m) => [m[2], m[1]]);

const ADD = "Add the people you already know";
const VISION = "Plan your first Vision Meeting";
const PRACTICE = "Plan a pre-launch practice service";
const PROMOTION = "Choose your promotion plan";
const INVITE = "Invite your spouse or co-leader";
const LAUNCH = "Set Launch Sunday";

const overview = (phase: number, open: readonly SetupStep[], over: Record<string, unknown> = {}) =>
	html(
		createElement(GetStarted, {
			frame: {
				plantName: "Harvest Point",
				phase,
				timeZone: "America/Chicago",
				today: "2026-12-05",
				firstWeek: true,
				role: "owner",
				actions: [],
				setup: { setupComplete: true, gaps: phaseSetupSteps(phase).filter((s) => open.includes(s)) },
				prompts: [],
				notSentInvitations: 0,
				invitedBy: null,
				...over,
			},
		}),
	);
const EVERY: SetupStep[] = [
	"add_people",
	"plan_vision_meeting",
	"plan_practice_service",
	"choose_promotion_plan",
	"invite_team",
	"set_launch_date",
];

const GROUPS: { phases: number[]; steps: string[] }[] = [
	{ phases: [0, 1], steps: [ADD, VISION, LAUNCH, INVITE] },
	{ phases: [2], steps: [ADD, VISION, LAUNCH, INVITE] },
	{ phases: [3], steps: [ADD, PRACTICE, LAUNCH, INVITE] },
	{ phases: [4], steps: [ADD, PRACTICE, PROMOTION, LAUNCH, INVITE] },
	{ phases: [5, 6], steps: [ADD, LAUNCH, INVITE] },
];
for (const { phases, steps } of GROUPS)
	for (const phase of phases)
		test(`INV-overview: Phase ${phase} progress includes church and phase, then the applicable steps with Invite last`, () => {
			const markup = overview(phase, ["plan_vision_meeting", "plan_practice_service", "choose_promotion_plan"]);
			assert.deepEqual(titles(markup), [
				"Create Harvest Point",
				`Phase ${phase} · ${["Discovery", "Core group", "Launch team", "Training", "Pre-launch", "Launch Sunday", "Post-launch"][phase]}`,
				...steps,
			]);
			const meetingSteps = steps.filter((s) => s === VISION || s === PRACTICE || s === PROMOTION).length;
			assert.match(text(markup), new RegExp(`${steps.length + 2 - meetingSteps} of ${steps.length + 2} done\\.`));
		});

test("a Pre-launch Owner's practice service step opens Meetings and the promotion step opens Launch", () => {
	const shown = links(overview(4, EVERY));
	assert.deepEqual(
		shown.filter(([, href]) => href === "/meetings" || href === "/launch"),
		[
			["Plan", "/meetings"],
			["Choose", "/launch"],
			["Set date", "/launch"],
		],
	);
	assert.doesNotMatch(text(overview(4, EVERY)), /Vision Meeting/);
});

test("a Pre-launch Owner's practice service and promotion steps show done once they are no longer open", () => {
	const markup = overview(4, ["add_people", "invite_team", "set_launch_date"]);
	assert.match(text(markup), new RegExp(`${PRACTICE} \\(done\\)`));
	assert.match(text(markup), new RegExp(`${PROMOTION} \\(done\\)`));
	assert.match(text(markup), /4 of 7 done\./);
});

test("past the first week, Next steps offers only the dismissible prompts, the same in every phase", () => {
	for (let phase = 0; phase <= 6; phase++) {
		const markup = overview(phase, EVERY, { firstWeek: false, prompts: ["import_people", "invite_team"] });
		assert.deepEqual(titles(markup).slice(2), ["Import your people", "Invite your team"], `Phase ${phase}`);
		assert.match(text(markup), /Next steps Optional\. Dismiss one you don(&#x27;|')t need\./);
	}
});

test("INV-overview: an empty plant retains its completed launch date and only offers the outstanding prompts", () => {
	const markup = overview(4, ["add_people", "invite_team"], {
		firstWeek: false,
		prompts: ["import_people", "invite_team"],
	});
	assert.match(text(markup), /3 of 5 done/);
	assert.deepEqual(links(markup), [
		["Import", "/people/import"],
		["Invite", "/settings/seats"],
	]);
});
