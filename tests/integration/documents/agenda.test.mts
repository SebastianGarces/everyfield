import "../../support/check-local.mts";
process.env.TZ = "America/New_York";
import assert from "node:assert/strict";
import test, { describe } from "node:test";
import { PDFCheckBox, PDFDocument } from "../../../packages/domain/node_modules/pdf-lib/cjs/index.js";
import { ATTENDEE_CAP, agendaKindOf, agendaMeetingOf } from "../../../packages/domain/src/documents/agenda-meeting.ts";
import type { MeetingRead } from "../../../packages/domain/src/documents/meeting-read.ts";
import { addMinutes, dateText, durationText } from "../../../packages/contracts/src/common/meeting-text.ts";
import { library } from "../../../packages/domain/src/documents/catalog.ts";
import { resolveMerge } from "../../../packages/domain/src/documents/merge.ts";
import { renderTemplatePdf } from "../../../packages/domain/src/documents/library-render.ts";
import { NEUTRAL_THEME } from "../../../packages/domain/src/documents/theme.ts";
import { entryFor } from "../../../packages/domain/src/documents/templates/registry.ts";
import { sampleKit } from "./fixtures/sample-kit.ts";

const CHURCH = "Harborlight Church";
const IDS = ["vision-meeting-agenda", "board-meeting-agenda"] as const;
const OLD_TEXT = [
	"Welcome and prayer",
	"Our story",
	"The vision",
	"The ask: GROW, PRAY, GIVE",
	"Next steps",
	"Opening prayer",
	"Approve the minutes",
	"Financial report",
	"Ministry updates",
	"Action items",
	"Greet every guest by name",
	"Read back each action",
];

const meetingOf = (over: Partial<MeetingRead> = {}): MeetingRead => ({
	type: "vision_meeting",
	title: null,
	visionNumber: 12,
	localDate: "2026-11-10",
	startsAt: "2026-11-11T00:30:00+00:00",
	zone: "America/Chicago",
	venueName: "Harbor Hall",
	venueAddress: "12 Dock Street",
	agenda: [
		{ title: "Greeting", minutes: 10 },
		{ title: "Story", minutes: 25 },
		{ title: "Prayer", minutes: 5 },
	],
	leadership: false,
	attendees: [
		{ name: "Ada Brown", role: null },
		{ name: "Ben Cole", role: null },
	],
	attendeeTotal: 2,
	...over,
});
const lines = (r: { text: string[][] }) => r.text.flat();
const render = (id: string, m?: MeetingRead, theme?: Parameters<typeof renderTemplatePdf>[2]) =>
	renderTemplatePdf(
		{ id },
		{ church_name: CHURCH, ...(id === "vision-meeting-agenda" ? { pastor_name: "Pastor Ada" } : {}) },
		theme,
		m ? agendaMeetingOf(m, 2026) : undefined,
	);
const names = (r: { fields: { name: string }[] }) => r.fields.map((f) => f.name);
const countOf = (r: { fields: { name: string }[] }, prefix: string) =>
	r.fields.filter((f) => f.name.startsWith(prefix)).length;

describe("AC:DOC-007 AC:DOC-011 agendas from the meeting", () => {
	test("AC:DOC-007 text rules match the meeting screen: title, date, time, start times, total, kind", () => {
		const a = agendaMeetingOf(meetingOf(), 2026);
		assert.equal(a.title, "Vision Meeting #12");
		assert.equal(a.date, "Tue Nov 10");
		assert.equal(agendaMeetingOf(meetingOf(), 2027).date, "Tue Nov 10, 2026");
		assert.equal(a.time, "6:30 PM CST");
		assert.equal(a.when, "Tue Nov 10 · 6:30 PM CST");
		assert.equal(a.number, "12");
		assert.equal(a.place, "Harbor Hall, 12 Dock Street");
		assert.deepEqual(
			a.sections.map((s) => [s.title, s.minutes, s.start]),
			[
				["Greeting", 10, "6:30 PM CST"],
				["Story", 25, "6:40 PM CST"],
				["Prayer", 5, "7:05 PM CST"],
			],
		);
		assert.equal(a.totalMinutes, 40);
		assert.equal(durationText(80), "1 h 20 min");
		assert.equal(addMinutes("23:50", 20), "00:10");
		assert.equal(agendaMeetingOf(meetingOf({ title: "Fall kickoff" }), 2026).title, "Fall kickoff");
		assert.equal(agendaMeetingOf(meetingOf({ venueName: null, venueAddress: null }), 2026).place, null);
		assert.equal(agendaKindOf({ type: "vision_meeting", leadership: false }), "vision");
		assert.equal(agendaKindOf({ type: "team_meeting", leadership: true }), "board");
		for (const [type, leadership] of [
			["team_meeting", false],
			["orientation", true],
			["prelaunch_practice", false],
		] as const)
			assert.equal(agendaKindOf({ type, leadership }), null, type);
	});

	test("AC:DOC-007 the default Vision agenda (6 sections, 8 guests, a venue) prints on one page", async () => {
		const agenda = [
			["Welcome and prayer", 10],
			["Our story", 20],
			["The vision", 25],
			["The ask: GROW, PRAY, GIVE", 15],
			["Questions", 10],
			["Next steps", 10],
		].map(([title, minutes]) => ({ title: title as string, minutes: minutes as number }));
		const attendees = Array.from({ length: 8 }, (_, i) => ({ name: `Guest ${i + 1}`, role: null }));
		for (const id of IDS) {
			const r = await render(id, meetingOf({ agenda, attendees, attendeeTotal: 8 }));
			assert.equal(r.pages, 1, id);
		}
	});

	test("AC:DOC-007 with no meeting both agendas are the blank sheet, with no invented segments", async () => {
		for (const id of IDS) {
			const r = await render(id);
			const text = lines(r).join(" ");
			for (const old of OLD_TEXT) assert.equal(text.includes(old), false, `${id}: ${old}`);
			assert.equal(r.pages, 1);
			const bare = await renderTemplatePdf({ id }, { church_name: CHURCH });
			assert.deepEqual(new Set(names(bare)), new Set(entryFor(id)!.fields), id);
			assert.equal(countOf(r, "time_"), 6);
			assert.equal(countOf(r, "segment_"), 6);
			assert.equal(countOf(r, "lead_"), 6);
			assert.equal(countOf(r, "notes_"), 6);
			assert.equal(countOf(r, "attendee_") / 2, 8);
			assert.equal(countOf(r, "present_"), 8);
			assert.ok(names(r).includes("meeting_date") && names(r).includes("meeting_place"));
			assert.ok(text.includes(CHURCH));
		}
		assert.ok(lines(await render("vision-meeting-agenda")).includes("Pastor Ada"));
		assert.equal(names(await render("vision-meeting-agenda")).includes("facilitator"), false);
		assert.ok(names(await render("board-meeting-agenda")).includes("facilitator"));
	});

	test("AC:DOC-007 the header and the run of show print exactly what the meeting holds, in order", async () => {
		for (const id of IDS) {
			const r = await render(id, meetingOf());
			const all = lines(r);
			const text = all.join(" ");
			for (const s of ["Vision Meeting #12", "Tue Nov 10", "6:30 PM CST"]) assert.ok(all.includes(s), `${id}: ${s}`);
			assert.ok(text.includes("Harbor Hall, 12 Dock Street"), "place");
			assert.ok(all.includes("40 min"), "total");
			const order = ["Greeting", "Story", "Prayer"].map((t) => all.indexOf(t));
			assert.ok(order.every((i) => i >= 0) && order[0]! < order[1]! && order[1]! < order[2]!, `${id}: order`);
			assert.deepEqual(all.filter((l) => /^\d{1,2}:\d{2} (AM|PM) [A-Z]{3}$/.test(l)).slice(1, 4), [
				"6:30 PM CST",
				"6:40 PM CST",
				"7:05 PM CST",
			]);
			assert.deepEqual(
				all.filter((l) => /^\d+ min$/.test(l)),
				["40 min", "10 min", "25 min", "5 min"],
			);
			for (const old of OLD_TEXT) assert.equal(text.includes(old), false, `${id}: ${old}`);
			assert.equal(countOf(r, "lead_"), 3);
			assert.equal(countOf(r, "notes_"), 3);
			assert.equal(countOf(r, "time_"), 0);
			assert.equal(countOf(r, "segment_"), 0);
			assert.equal(names(r).includes("meeting_place"), false);
			assert.equal(names(r).includes("meeting_time"), false);
		}
	});

	test("AC:DOC-007 section heads print plain numbers (1, 2, 3), never zero-padded", async () => {
		for (const id of IDS) {
			for (const m of [meetingOf(), undefined]) {
				const all = lines(await render(id, m));
				const heads = ["Run of show", "Attendees", "Follow-up actions"].map((t) => all[all.indexOf(t) - 1]);
				assert.deepEqual(heads, ["1", "2", "3"], `${id}${m ? "" : " (blank)"}`);
				assert.equal(
					all.some((l) => /^0\d$/.test(l)),
					false,
					`${id}: a zero-padded number`,
				);
			}
		}
	});

	test("AC:DOC-007 a meeting with no venue prints a blank Place field", async () => {
		const r = await render("vision-meeting-agenda", meetingOf({ venueName: null, venueAddress: null }));
		assert.ok(names(r).includes("meeting_place"));
		assert.equal(lines(r).join(" ").includes("Harbor Hall"), false);
	});

	test("AC:DOC-007 attendees print sorted names, roles, empty Here boxes and blank rows up to the minimum", async () => {
		const r = await render("vision-meeting-agenda", meetingOf());
		const all = lines(r);
		assert.ok(all.indexOf("Ada Brown") >= 0 && all.indexOf("Ada Brown") < all.indexOf("Ben Cole"));
		assert.equal(countOf(r, "present_"), 8);
		assert.equal(r.fields.filter((f) => f.name.startsWith("attendee_") && f.name.endsWith("_name")).length, 6);
		assert.equal(r.fields.filter((f) => f.name.endsWith("_role")).length, 8);
		const doc = await PDFDocument.load(r.bytes, { updateMetadata: false });
		for (const f of doc.getForm().getFields())
			if (f.getName().startsWith("present_")) {
				assert.ok(f instanceof PDFCheckBox);
				assert.equal(f.isChecked(), false);
			}
		const board = await render(
			"board-meeting-agenda",
			meetingOf({
				type: "team_meeting",
				leadership: true,
				title: "Leadership huddle",
				attendees: [
					{ name: "Ada Brown", role: "Senior pastor" },
					{ name: "Ben Cole", role: null },
				],
			}),
		);
		assert.ok(lines(board).includes("Senior pastor"));
		assert.ok(lines(board).includes("Leadership huddle"));
	});

	test("AC:DOC-007 no sections and nobody listed prints 6 blank run rows and 8 blank attendee rows", async () => {
		const r = await render(
			"board-meeting-agenda",
			meetingOf({
				type: "team_meeting",
				leadership: true,
				visionNumber: null,
				agenda: [],
				attendees: [],
				attendeeTotal: 0,
			}),
		);
		const all = lines(r);
		for (const s of ["Team Meeting", "Tue Nov 10", "6:30 PM CST"]) assert.ok(all.includes(s), s);
		assert.equal(countOf(r, "time_"), 6);
		assert.equal(countOf(r, "segment_"), 6);
		assert.equal(countOf(r, "present_"), 8);
		assert.equal(r.fields.filter((f) => f.name.endsWith("_name")).length, 8);
		assert.equal(
			all.some((l) => l.includes(" min")),
			false,
		);
	});

	test("AC:DOC-002 AC:DOC-007 40 sections and 100 people paginate with a footer on every page and stay in the limit", async () => {
		const m = meetingOf({
			agenda: Array.from({ length: 40 }, (_, i) => ({
				title: `Section ${i + 1} ${"long ".repeat(i % 7)}`.trim(),
				minutes: 5,
			})),
			attendees: Array.from({ length: 100 }, (_, i) => ({
				name: `Person ${String(i + 1).padStart(3, "0")}`,
				role: null,
			})),
			attendeeTotal: 100,
		});
		const r = await render("vision-meeting-agenda", m);
		assert.ok(r.pages > 1);
		assert.ok(r.bytes.length < 8 * 1024 * 1024);
		r.text.forEach((page, i) => {
			assert.ok(
				page.some((l) => l.includes("Vision Meeting agenda")),
				`footer text on page ${i + 1}`,
			);
			assert.ok(
				page.some((l) => l.startsWith("Page ")),
				`page number on page ${i + 1}`,
			);
		});
		const all = lines(r);
		for (let i = 1; i <= 40; i++)
			assert.ok(
				all.some((l) => l.startsWith(`Section ${i}`)),
				`Section ${i}`,
			);
		for (const n of ["001", "050", "100"]) assert.ok(all.includes(`Person ${n}`), n);
		assert.equal(
			all.some((l) => l.includes("not shown")),
			false,
		);
	});

	test("AC:DOC-002 more people than the cap prints the cap and the count not shown", async () => {
		const total = ATTENDEE_CAP + 37;
		const m = meetingOf({
			attendees: Array.from({ length: ATTENDEE_CAP }, (_, i) => ({
				name: `Person ${String(i + 1).padStart(3, "0")}`,
				role: null,
			})),
			attendeeTotal: total,
		});
		const a = agendaMeetingOf(m, 2026);
		assert.equal(a.attendees.length, ATTENDEE_CAP);
		assert.equal(a.hiddenAttendees, 37);
		const r = await render("vision-meeting-agenda", m);
		assert.ok(lines(r).join(" ").includes(`This list shows the first ${ATTENDEE_CAP} people. 37 more are not shown.`));
		assert.ok(r.bytes.length < 8 * 1024 * 1024);
	});

	test("AC:DOC-009 AC:DOC-017 the same meeting renders under the neutral theme and a brand theme with the same facts", async () => {
		for (const id of IDS) {
			const neutral = await render(id, meetingOf(), NEUTRAL_THEME);
			const brand = await render(id, meetingOf(), sampleKit());
			assert.deepEqual(
				lines(neutral).filter((l) => /Greeting|Story|Prayer|Ada Brown/.test(l)),
				lines(brand).filter((l) => /Greeting|Story|Prayer|Ada Brown/.test(l)),
			);
			assert.notDeepEqual(neutral.bytes, brand.bytes);
			assert.ok(brand.bytes.includes("Harborlight Church logo"));
			assert.deepEqual(new Set(names(neutral)), new Set(names(brand)));
		}
	});

	test("AC:DOC-002 meeting_date resolves from the meeting; an explicit override wins", async () => {
		const { templates } = await library();
		const template = templates.find((t) => t.id === "vision-meeting-agenda")!;
		const sources = { churchName: CHURCH, pastorName: null, launchDate: null, meetingDate: "Tue Nov 10" };
		const auto = resolveMerge(template, sources, {});
		assert.ok(auto.ok);
		const field = auto.ok && auto.fields.find((f) => f.key === "meeting_date");
		assert.deepEqual([field && field.value, field && field.source], ["Tue Nov 10", "meeting"]);
		const over = resolveMerge(template, sources, { meeting_date: "Nov 11" });
		assert.ok(over.ok);
		const won = over.ok && over.fields.find((f) => f.key === "meeting_date");
		assert.deepEqual([won && won.value, won && won.source], ["Nov 11", "override"]);
		const none = resolveMerge(template, { ...sources, meetingDate: null }, {});
		assert.ok(none.ok && none.fields.find((f) => f.key === "meeting_date")?.source === "absent");
	});
});

const ISO_DATE = /\d{4}-\d{2}-\d{2}/;
const timeLines = (r: { text: string[][] }) => lines(r).filter((l) => /^\d{1,2}:\d{2} (AM|PM)\b/.test(l));

describe("meeting documents print church time with its zone, whatever the process zone", () => {
	test("AC:DOC-007 AC:DOC-011 AC:CASE-DOC-007 the agenda before and after the spring clock change prints CST, then CDT, at the planned clock time", async () => {
		assert.equal(new Date("2027-03-13T23:30:00Z").getTimezoneOffset(), 300, "the process runs on Eastern");
		const before = await render(
			"vision-meeting-agenda",
			meetingOf({ localDate: "2027-03-13", startsAt: "2027-03-14T00:30:00+00:00", title: "QA vision meeting" }),
		);
		const after = await render(
			"vision-meeting-agenda",
			meetingOf({ localDate: "2027-03-20", startsAt: "2027-03-20T23:30:00+00:00", title: "QA vision meeting" }),
		);
		for (const [r, date, zone] of [
			[before, "Sat Mar 13, 2027", "CST"],
			[after, "Sat Mar 20, 2027", "CDT"],
		] as const) {
			const all = lines(r);
			assert.ok(all.includes("QA vision meeting"), "name");
			assert.ok(all.includes(date), date);
			assert.deepEqual(timeLines(r), [`6:30 PM ${zone}`, `6:30 PM ${zone}`, `6:40 PM ${zone}`, `7:05 PM ${zone}`]);
			assert.ok(
				names(r).every((name) => name !== "meeting_time" && !name.startsWith("time_")),
				"no blank time box",
			);
			assert.equal(ISO_DATE.test(all.join(" ")), false);
		}
	});

	test("AC:DOC-007 AC:CASE-DOC-007 on the morning the clocks change, the agenda prints the zone in force when the meeting starts", async () => {
		const morning = await render(
			"vision-meeting-agenda",
			meetingOf({ localDate: "2027-03-14", startsAt: "2027-03-14T12:00:00+00:00" }),
		);
		assert.ok(lines(morning).includes("Sun Mar 14, 2027"));
		assert.deepEqual(timeLines(morning), ["7:00 AM CDT", "7:00 AM CDT", "7:10 AM CDT", "7:35 AM CDT"]);
		const whenOf = (over: Partial<MeetingRead>) => agendaMeetingOf(meetingOf(over), 2026).when;
		assert.equal(
			whenOf({ localDate: "2027-03-14", startsAt: "2027-03-14T16:00:00+00:00", zone: "America/Los_Angeles" }),
			"Sun Mar 14, 2027 · 9:00 AM PDT",
		);
		assert.equal(
			whenOf({ localDate: "2026-11-01", startsAt: "2026-11-01T16:30:00+00:00", zone: "America/Los_Angeles" }),
			"Sun Nov 1 · 8:30 AM PST",
		);
	});

	test("AC:DOC-006 AC:CASE-DOC-006 the guest sign-in sheet for a meeting fills its date, time with zone, number and name", async () => {
		const m = agendaMeetingOf(
			meetingOf({
				localDate: "2026-12-12",
				startsAt: "2026-12-13T00:30:00+00:00",
				title: "QA vision meeting",
				visionNumber: 3,
			}),
			2026,
		);
		const r = await renderTemplatePdf({ id: "guest-sign-in-sheet" }, { church_name: CHURCH }, undefined, m);
		const all = lines(r);
		for (const s of ["Sat Dec 12 · 6:30 PM CST", "3", "QA vision meeting"]) assert.ok(all.includes(s), s);
		for (const box of ["meeting_date", "meeting_number"]) assert.equal(names(r).includes(box), false, box);
		const blank = await renderTemplatePdf({ id: "guest-sign-in-sheet" }, { church_name: CHURCH });
		assert.ok(
			names(blank).includes("meeting_date") && names(blank).includes("meeting_number"),
			"write-in without a meeting",
		);
		assert.equal(lines(blank).includes("QA vision meeting"), false);
	});

	test("AC:DOC-014 AC:CASE-DOC-014 the checklists print a readable launch date and never an ISO date", async () => {
		const { templates } = await library();
		const template = templates.find((t) => t.id === "launch-sunday-checklists")!;
		const merged = resolveMerge(
			template,
			{ churchName: CHURCH, pastorName: null, launchDate: dateText("2027-01-12", 2026) },
			{},
		);
		assert.ok(merged.ok);
		const launch = merged.ok ? merged.fields.find((f) => f.key === "launch_date")?.value : null;
		assert.equal(launch, "Tue Jan 12, 2027");
		const r = await renderTemplatePdf(
			{ id: "launch-sunday-checklists" },
			{ church_name: CHURCH, launch_date: launch! },
		);
		const text = lines(r).join(" ");
		assert.ok(text.includes("Launch Sunday  ·  Tue Jan 12, 2027"), "subtitle");
		assert.equal(text.split("Tue Jan 12, 2027").length - 1, 3, "subtitle and both footers");
		assert.equal(ISO_DATE.test(text), false);
	});
});
