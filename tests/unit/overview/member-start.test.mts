import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath } from "node:url";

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
const { ActivityCard } = await import("../../../apps/web/src/features/overview/cards.tsx");

const html = (element: unknown): string =>
	renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element));
const hrefs = (markup: string) => [...markup.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const frame = (role: string) => ({
	plantName: "Harvest Point",
	phase: 1,
	timeZone: "America/Chicago",
	today: "2026-12-05",
	firstWeek: true,
	role,
	actions: [],
	setup: { gaps: ["set_launch_date"] },
	prompts: [],
});

test("BUG-onboarding-member: a new Member's first screen lists what a Member can do, not the Owner's setup checklist", () => {
	const member = html(createElement(GetStarted, { frame: frame("member") }));
	assert.match(member, /What you can do here/);
	assert.doesNotMatch(member, /Your first week|Set Launch Sunday|Invite your spouse/);
	assert.deepEqual(hrefs(member), ["/tasks?view=my", "/people", "/meetings", "/wiki"]);

	const owner = html(createElement(GetStarted, { frame: frame("owner") }));
	assert.match(owner, /Your first week/);
	assert.match(owner, /Set Launch Sunday/);
	assert.doesNotMatch(owner, /What you can do here/);
});

test("BUG-onboarding-member: Recent changes links a phase change to Plant Intelligence only for Owners and Admins", () => {
	const loaded = {
		status: "ok",
		value: {
			timeZone: "UTC",
			more: false,
			entries: [
				{ id: "1", at: "2026-12-05T12:00:00.000Z", actor: null, change: { kind: "phase_changed", phase: 2 } },
				{
					id: "2",
					at: "2026-12-05T12:00:00.000Z",
					actor: null,
					change: { kind: "launch_date", event: "postponed", date: null },
				},
			],
		},
	};
	assert.deepEqual(hrefs(html(createElement(ActivityCard, { loaded, admin: false }))), ["/launch"]);
	assert.deepEqual(hrefs(html(createElement(ActivityCard, { loaded, admin: true }))), ["/intelligence", "/launch"]);
});
