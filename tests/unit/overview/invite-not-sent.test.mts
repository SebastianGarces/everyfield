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

const html = (element: unknown): string =>
	renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element));
const text = (markup: string) =>
	markup
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.replace(/ \./g, ".")
		.trim();
const items = (markup: string) => [...markup.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1] ?? "");
const inviteItem = (markup: string) =>
	items(markup).find((li) => /Invite your (spouse|team)/.test(li)) ?? assert.fail("no invite item");

const frame = (over: Record<string, unknown> = {}) => ({
	plantName: "Harvest Point",
	phase: 1,
	timeZone: "America/Chicago",
	today: "2026-12-05",
	firstWeek: true,
	role: "owner",
	actions: [],
	setup: { setupComplete: false, gaps: ["plan_vision_meeting"] },
	prompts: [],
	notSentInvitations: 0,
	...over,
});

test("the first-week invite item with one invitation not sent is open, uncounted, and says so with a link to Seats", () => {
	const markup = html(createElement(GetStarted, { frame: frame({ notSentInvitations: 1 }) }));
	assert.match(text(markup), /2 of 4 done/);
	const item = inviteItem(markup);
	assert.doesNotMatch(item, /line-through|\(done\)/);
	assert.match(
		text(item),
		/Invite your spouse or co-leader Your invitation was not sent\. You can resend it from Seats and invitations\./,
	);
	assert.match(item, /href="\/settings\/seats"[^>]*>Seats and invitations</);
	assert.doesNotMatch(item, /Dismiss/);
});

test("two or more not-sent invitations are counted in the note", () => {
	const item = inviteItem(html(createElement(GetStarted, { frame: frame({ notSentInvitations: 2 }) })));
	assert.match(text(item), /2 invitations were not sent\. You can resend them from Seats and invitations\./);
});

test("past the first week the noted invite item shows in Next steps even when its prompt was dismissed, with no dismiss control", () => {
	const markup = html(
		createElement(GetStarted, {
			frame: frame({
				firstWeek: false,
				setup: { setupComplete: false, gaps: ["add_people"] },
				prompts: ["import_people"],
				notSentInvitations: 1,
			}),
		}),
	);
	assert.match(text(markup), /Next steps/);
	const item = inviteItem(markup);
	assert.match(text(item), /Invite your team Your invitation was not sent/);
	assert.doesNotMatch(item, /Dismiss/);
	const other = items(markup).find((li) => /Import your people/.test(li)) ?? assert.fail("no import item");
	assert.match(other, /Dismiss &quot;Import your people&quot;/);
	assert.match(text(markup), /Optional\. Dismiss one you don/);
	const alone = html(
		createElement(GetStarted, {
			frame: frame({ firstWeek: false, prompts: [], notSentInvitations: 1 }),
		}),
	);
	assert.match(text(alone), /0 of 1 done\. Next steps 1 Invite your team Your invitation was not sent/);
	assert.doesNotMatch(alone, /Dismiss/);
});

test("with nothing not sent the invite item reads as on the base commit", () => {
	const done = html(createElement(GetStarted, { frame: frame() }));
	assert.match(text(done), /3 of 4 done/);
	assert.match(inviteItem(done), /line-through/);
	assert.doesNotMatch(done, /not sent/);
	const later = html(createElement(GetStarted, { frame: frame({ firstWeek: false, prompts: [] }) }));
	assert.equal(later, "");
	const open = html(
		createElement(GetStarted, {
			frame: frame({
				firstWeek: false,
				setup: { setupComplete: false, gaps: ["invite_team"] },
				prompts: ["invite_team"],
			}),
		}),
	);
	assert.match(text(inviteItem(open)), /Invite your team Seats are free for your planting team\./);
	assert.match(inviteItem(open), /Dismiss &quot;Invite your team&quot;/);
	assert.match(text(open), /Optional\. Dismiss one you don/);
});
