import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { attendanceList } from "../../../packages/contracts/src/meetings/attendance.ts";
import { guest, meetingDetail, meetingSummary } from "../../../packages/contracts/src/meetings/results.ts";

const web = createRequire(fileURLToPath(new URL("../../../apps/web/package.json", import.meta.url)));
const { renderToStaticMarkup } = web("react-dom/server");
const { createElement } = web("react");
const noAction = () => assert.fail("no action runs while rendering");

mock.module(pathToFileURL(web.resolve("next/navigation")).href, {
	exports: { useRouter: () => ({ push: noAction, refresh: noAction, prefetch() {} }), usePathname: () => "/meetings" },
});
mock.module(new URL("../../../apps/web/src/features/meetings/actions.ts", import.meta.url).href, {
	exports: Object.fromEntries(
		[
			"scheduleMeeting",
			"editMeeting",
			"changeStatus",
			"deleteMeeting",
			"completePractice",
			"correctPractice",
			"correctOccurrence",
			"replaceAgenda",
			"updateRoster",
			"populateKit",
			"updateKitItem",
			"addGuests",
			"removeGuest",
			"setInviter",
			"correctRsvp",
			"saveOwnRsvp",
			"recordCard",
			"clearCard",
			"setPresence",
			"addWalkIn",
			"settleAttendance",
			"previewSettlement",
			"recordEvaluation",
			"correctEvaluation",
			"addAttendeeNote",
			"createVenue",
			"changeVenue",
			"answerRsvp",
			"readRsvpLink",
		].map((name) => [name, noAction]),
	),
});
const { MeetingsScreen } = await import("../../../apps/web/src/features/meetings/MeetingsScreen.tsx");
const { AttendanceCard, usePresence } = await import("../../../apps/web/src/features/meetings/Attendance.tsx");
const { GuestList, useGuestLane } = await import("../../../apps/web/src/features/meetings/GuestList.tsx");
const { useSaveIntent } = await import("../../../apps/web/src/components/save/parts.tsx");
const { DEFAULT_QUERY } = await import("../../../apps/web/src/features/meetings/model.ts");
const { RsvpPreview } = await import("../../../apps/web/src/features/meetings/RsvpScreen.tsx");

const meetingId = "6a1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const summary = (guestCount: number, confirmedCount: number) =>
	meetingSummary.parse({
		id: meetingId,
		revision: "3",
		type: "vision_meeting",
		subtype: null,
		team: null,
		status: "planning",
		displayTitle: "Vision Meeting #1",
		title: null,
		startsAt: "2026-12-11T00:30:00.000Z",
		localDate: "2026-12-10",
		localTime: "18:30",
		zone: "America/Chicago",
		visionNumber: 1,
		venue: null,
		guestCount,
		confirmedCount,
		preparation: "complete",
	});
const detail = meetingDetail.parse({
	...summary(2, 1),
	status: "completed",
	startsAt: "2026-12-03T00:00:00.000Z",
	localDate: "2026-12-02",
	localTime: "18:00",
	subtype: null,
	notes: null,
	agenda: { meetingId, revision: "1", sections: [], totalMinutes: 0, defaultVersion: null },
	kit: null,
	occurrence: { heldAt: "2026-12-03T00:00:00.000Z", voidedAt: null },
	retiredAt: null,
});
const person = (n: number, displayName: string) => ({
	personId: `00000000-0000-4000-8000-00000000000${n}`,
	displayName,
	state: "live" as const,
});
const guests = [
	guest.parse({
		id: "10000000-0000-4000-8000-000000000001",
		revision: "2",
		person: person(1, "Ana Invited"),
		inviter: null,
		rsvp: "pending",
		rsvpSource: null,
		rsvpBy: null,
		rsvpAt: null,
		presence: "absent",
		hasCard: false,
		walkIn: false,
	}),
	guest.parse({
		id: "10000000-0000-4000-8000-000000000002",
		revision: "1",
		person: person(2, "Priya Walkin"),
		inviter: null,
		rsvp: "pending",
		rsvpSource: null,
		rsvpBy: null,
		rsvpAt: null,
		presence: "attended",
		hasCard: false,
		walkIn: true,
	}),
];
type Classified = "first_time" | "returning" | "core_group" | null;
const attendance = (finalizedAt: string | null, classes: Classified[] = []) =>
	attendanceList.parse({
		meetingId,
		attendanceRevision: "4",
		finalized: finalizedAt ? { at: finalizedAt, revision: "4" } : null,
		items: guests.map((g, n) => ({
			guestId: g.id,
			revision: g.revision,
			person: g.person,
			presence: classes[n] ? "attended" : g.presence,
			rsvp: g.rsvp,
			hasCard: false,
			classification: classes[n] ?? null,
			classificationStage: null,
			priorVisionId: null,
		})),
		matched: 2,
		returned: 2,
		page: 1,
		next: null,
		completeness: "complete",
		viewerCanMarkAttendance: true,
	});
const textOf = (html: string) =>
	html
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ")
		.trim();

function Guests({ list = guests }: { list?: typeof guests }) {
	const lane = useGuestLane();
	const presence = usePresence({ meetingId, onSaved() {}, onStale() {} });
	return createElement(GuestList, {
		meeting: detail,
		guests: list,
		emailOpens: [],
		visits: Object.fromEntries(list.map((g) => [g.person.personId, 2])),
		photos: [],
		cards: [],
		attendance: attendance(null),
		presence,
		canMark: false,
		canWrite: true,
		project() {},
		onGuest() {},
		onRemoved() {},
		onCard() {},
		onStale() {},
		lane,
		cardsRequest: 0,
	});
}

test("a walk-in reads Walk-in with no RSVP, and Pending counts only guests still waiting to answer", () => {
	const html: string = renderToStaticMarkup(createElement(Guests));
	const rows = [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([, row]) => textOf(row!));
	const walkIn = rows.find((r) => r.includes("Priya Walkin"));
	const invited = rows.find((r) => r.includes("Ana Invited"));
	assert.ok(walkIn && invited, rows.join("\n"));
	assert.match(walkIn, /Walk-in/);
	assert.doesNotMatch(walkIn, /Pending/);
	assert.match(invited, /Pending/);
	assert.match(textOf(html), /Pending 1 /);
});

const invitedGuest = (n: number, displayName: string, rsvp: "confirmed" | "pending", presence: "absent" | "attended") =>
	guest.parse({
		id: `10000000-0000-4000-8000-00000000000${n}`,
		revision: "1",
		person: person(n, displayName),
		inviter: null,
		rsvp,
		rsvpSource: rsvp === "pending" ? null : "own",
		rsvpBy: null,
		rsvpAt: rsvp === "pending" ? null : "2026-12-01T00:00:00.000Z",
		presence,
		hasCard: false,
		walkIn: false,
	});

test("an invited guest who checks in without answering reads Attended, one who said Yes keeps Yes, and only a walk-in reads Walk-in", () => {
	const list = [
		guests[1]!,
		invitedGuest(3, "Ben Checkedin", "pending", "attended"),
		invitedGuest(4, "Cara Yes", "confirmed", "attended"),
		invitedGuest(5, "Dev Waiting", "pending", "absent"),
	];
	const html: string = renderToStaticMarkup(createElement(Guests, { list }));
	const rows = [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map(([, row]) => textOf(row!));
	const row = (name: string) => rows.find((r) => r.includes(name)) ?? assert.fail(rows.join("\n"));
	assert.match(row("Priya Walkin"), /Walk-in/);
	assert.match(row("Ben Checkedin"), /Not recorded 2 Attended/);
	assert.doesNotMatch(row("Ben Checkedin"), /Walk-in|Pending/);
	assert.match(row("Cara Yes"), /\bYes\b/);
	assert.doesNotMatch(row("Cara Yes"), /Walk-in/);
	assert.match(row("Dev Waiting"), /Pending/);
	assert.doesNotMatch(row("Dev Waiting"), /Walk-in|Attended/);
	assert.match(textOf(html), /Yes 1 /);
	assert.match(textOf(html), /Pending 1 /);
	assert.match(textOf(html), /No 0 /);
});

function Card({ at, classes = [] }: { at: string; classes?: Classified[] }) {
	const lane = useSaveIntent({ explain: (code: string) => code });
	return createElement(AttendanceCard, {
		meeting: detail,
		attendance: attendance(at, classes),
		analytics: null,
		canSettle: true,
		lane,
		blocked: false,
		onSettle() {},
		onPrefetch() {},
	});
}

test("attendance finalized on a church-time evening that is already the next day in UTC reads that church day", () => {
	const html: string = renderToStaticMarkup(createElement(Card, { at: "2026-12-03T00:24:00.000Z" }));
	assert.match(textOf(html), /Final since Wed Dec 2\b/);
	const morning: string = renderToStaticMarkup(createElement(Card, { at: "2026-12-03T15:00:00.000Z" }));
	assert.match(textOf(morning), /Final since Thu Dec 3\b/);
});

const screen = (guestCount: number, confirmedCount: number) => {
	const next = summary(guestCount, confirmedCount);
	const view = {
		query: DEFAULT_QUERY,
		page: { items: [next], page: 1, total: 1, next: null },
		next,
		metrics: { held: 0, spacing: null },
		responses: Array.from({ length: guestCount }, (_, i) => ({
			name: `Guest ${i}`,
			rsvp: i < confirmedCount ? "confirmed" : i === confirmedCount ? "declined" : "pending",
		})),
		hasHistory: true,
		now: "2026-12-02T18:00:00.000Z",
	};
	const html: string = renderToStaticMarkup(createElement(MeetingsScreen, { view, canWrite: false }));
	const card = html.slice(0, html.indexOf("All meetings"));
	return textOf(card);
};

test("the next-meeting card says No guests yet for a meeting with no guests, and counts yes answers once there are guests", () => {
	const empty = screen(0, 0);
	assert.match(empty, /No guests yet/);
	assert.doesNotMatch(empty, /of 0/);
	assert.match(screen(3, 1), /1 yes · 1 pending/);
});

test("the final attendance card names one first visit in the singular and two in the plural", () => {
	const at = "2026-12-03T15:00:00.000Z";
	const two = textOf(renderToStaticMarkup(createElement(Card, { at, classes: ["first_time", "first_time"] })));
	assert.match(two, /First visits 2 Returning 0 Core group 0/);
	const one = textOf(renderToStaticMarkup(createElement(Card, { at, classes: ["first_time", "returning"] })));
	assert.match(one, /First visit 1 Returning 1 Core group 0/);
});

test("the RSVP link in an invitation preview opens a sample page marked as a preview that asks the guest's question", () => {
	const page = textOf(renderToStaticMarkup(createElement(RsvpPreview))).replaceAll("&#x27;", "'");
	assert.match(page, /Invitation preview/);
	assert.match(page, /Nothing you choose here is saved/);
	assert.match(page, /You're invited to the meeting/);
	assert.match(page, /Yes, I'll come Can't make it/);
	assert.doesNotMatch(page, /This link does not work/);
});
