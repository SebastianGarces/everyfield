import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { pathToFileURL } from "node:url";
import { guest, meetingDetail } from "../../../packages/contracts/src/meetings/results.ts";

const at = (path: string) => new URL(`../../../apps/web/src/${path}`, import.meta.url).href;
const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const noAction = () => assert.fail("no action runs while rendering");
const redirects: string[] = [];

mock.module(pathToFileURL(web.resolve("server-only")).href, { exports: {} });
mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: {
		useRouter: () => ({ push: noAction, refresh: noAction, prefetch() {} }),
		usePathname: () => "/meetings",
		useSearchParams: () => new URLSearchParams(),
		notFound: () => assert.fail("the meeting is found"),
		redirect: (to: string) => {
			redirects.push(to);
			throw new Error(`redirect ${to}`);
		},
	},
});
const actions = new URL("../../../apps/web/src/features/meetings/actions.ts", import.meta.url);
mock.module(actions.href, {
	exports: Object.fromEntries(
		[...readFileSync(actions, "utf8").matchAll(/^export (?:async function|function|const) (\w+)/gm)].map(([, name]) => [
			name,
			noAction,
		]),
	),
});
let seat: { role: string } | null = null;
let canMark = false;
const meetingId = "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const meeting = meetingDetail.parse({
	id: meetingId,
	revision: "3",
	type: "team_meeting",
	team: null,
	status: "planning",
	displayTitle: "Launch team night",
	title: "Launch team night",
	startsAt: "2026-12-11T00:30:00.000Z",
	localDate: "2026-12-10",
	localTime: "18:30",
	zone: "America/Chicago",
	visionNumber: null,
	venue: null,
	guestCount: 0,
	confirmedCount: 0,
	preparation: "complete",
	subtype: null,
	notes: null,
	agenda: { meetingId, revision: "1", sections: [], totalMinutes: 0, defaultVersion: null },
	kit: null,
	occurrence: { heldAt: null, voidedAt: null },
	retiredAt: null,
});
mock.module(at("server/sign-in.ts"), { exports: { requireSeat: async () => seat } });
mock.module(at("server/database.ts"), { exports: { requestDatabase: () => assert.fail("no database") } });
mock.module(at("features/meetings/server.ts"), {
	exports: {
		loadMeeting: () => assert.fail("only check-in loads"),
		loadMeetings: () => assert.fail("only check-in loads"),
		loadCheckIn: async () => ({
			status: "found",
			meeting,
			guests: [],
			attendance: { viewerCanMarkAttendance: canMark },
		}),
	},
});
mock.module(at("features/meetings/CheckInScreen.tsx"), {
	exports: { CheckInScreen: () => createElement("div", { "data-check-in": "" }, "Check-in screen") },
});
const { CheckInPage } = await import("../../../apps/web/src/features/meetings/routes.tsx");
const { MeetingScreen } = await import("../../../apps/web/src/features/meetings/MeetingScreen.tsx");

const textOf = (html: string) =>
	html
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();
const screen = (canWrite: boolean, guests: readonly unknown[] = []): string => {
	const data = {
		status: "found",
		meeting,
		agendaTemplate: null,
		guests,
		emailOpens: [],
		photos: [],
		kit: null,
		cards: null,
		own: null,
		attendance: null,
		analytics: null,
		evaluation: null,
		now: "2026-12-02T18:00:00.000Z",
	};
	return renderToStaticMarkup(createElement(MeetingScreen, { data, canWrite }));
};
const notesOf = (canWrite: boolean) => {
	const html = screen(canWrite);
	const notes = html.match(/<section[^>]*aria-labelledby="notes-title"[^>]*>(.*?)<\/section>/s);
	assert.ok(notes, "the page has a Notes card");
	return textOf(notes[1]!);
};

test("a meeting with no notes tells a Member there are no notes without naming Edit, and still tells an Owner or Admin to add them with Edit", () => {
	const member = notesOf(false);
	assert.match(member, /No notes/);
	assert.doesNotMatch(member, /Edit/);
	assert.match(notesOf(true), /No notes\. Add them with Edit\./);
});

const checkIn = async (): Promise<string> =>
	renderToStaticMarkup(await CheckInPage({ params: Promise.resolve({ meetingId }) }));

test("a Member who cannot mark attendance stays on the check-in link and is told why, with a link back to the meeting", async () => {
	seat = { role: "member" };
	canMark = false;
	redirects.length = 0;
	const html = await checkIn();
	assert.deepEqual(redirects, []);
	assert.doesNotMatch(html, /data-check-in/);
	assert.match(textOf(html), /Check-in is for the people taking attendance/);
	assert.match(textOf(html), /Nothing was changed/);
	assert.match(html, new RegExp(`<a[^>]*href="/meetings/${meetingId}"[^>]*>Back to the meeting</a>`));
});

test("check-in opens as today for the Owner, an Admin and a Member who leads the meeting's team", async () => {
	for (const [role, leads] of [
		["owner", false],
		["admin", false],
		["member", true],
	] as const) {
		seat = { role };
		canMark = leads;
		redirects.length = 0;
		const html = await checkIn();
		assert.deepEqual(redirects, [], role);
		assert.match(html, /data-check-in/, role);
		assert.doesNotMatch(textOf(html), /people taking attendance/, role);
	}
});

const guestRow = (n: number, displayName: string, presence: "absent" | "attended", walkIn: boolean) =>
	guest.parse({
		id: `10000000-0000-4000-8000-00000000000${n}`,
		revision: "1",
		person: { personId: `00000000-0000-4000-8000-00000000000${n}`, displayName, state: "live" },
		inviter: null,
		rsvp: "pending",
		rsvpSource: null,
		rsvpBy: null,
		rsvpAt: null,
		presence,
		hasCard: false,
		walkIn,
	});
const rsvpLine = (guests: readonly unknown[]) => {
	const card = screen(true, guests).match(/<section[^>]*aria-labelledby="rsvps-title"[^>]*>(.*?)<\/section>/s);
	assert.ok(card, "the Guests tab has an RSVPs card");
	return textOf(card[1]!).match(/\d+ invited(?: · \d+ attended so far)?/)?.[0];
};

test("a walk-in counts as attended but not as invited, and an invited guest who checks in stays invited and counts as attended", () => {
	const ana = (presence: "absent" | "attended") => guestRow(1, "Ana Invited", presence, false);
	const priya = guestRow(2, "Priya Walkin", "attended", true);
	assert.equal(rsvpLine([ana("absent")]), "1 invited");
	assert.equal(rsvpLine([ana("absent"), priya]), "1 invited · 1 attended so far");
	assert.equal(rsvpLine([ana("attended")]), "1 invited · 1 attended so far");
	assert.equal(rsvpLine([ana("attended"), priya]), "1 invited · 2 attended so far");
});
