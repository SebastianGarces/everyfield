import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { invokeRead, readCatalog, READ_DOMAINS, type EvryActor } from "../../../../../packages/evry/src/index.ts";
import type { ReadAdapter } from "../../../../../packages/evry/src/catalog/types.ts";
import { dateText } from "../../../../../packages/contracts/src/common/index.ts";
import { actor, admin, db, plant, setup, sql, teardown } from "../../../runtime/support.mts";
import { meetingsWriter } from "../../../../../packages/domain/src/meetings/index.ts";
import { localDate, native, seedMeetings, type Seeded } from "../support.mts";

let owner: EvryActor, member: EvryActor, seeded: Seeded;
before(async () => {
	await setup();
	owner = await actor("owner");
	member = await actor("member");
	seeded = await seedMeetings(owner);
});
after(teardown);

const adapter = (operation: string) =>
	READ_DOMAINS.meetings.find((a) => a.operation === operation) as ReadAdapter<unknown>;
const read = (who: EvryActor, operation: string, input: unknown) => invokeRead(db, who, adapter(operation), input);
const zoneShort = (date: string, time: string) =>
	new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", timeZoneName: "short" })
		.formatToParts(new Date(`${date}T${time}:00-06:00`))
		.find((p) => p.type === "timeZoneName")!.value;

test("AC:GAP-EVR-408 INV-meetings-upcoming: upcoming meetings list church-local date, time and venue, soonest first, with the cancelled one marked cancelled", async () => {
	const r = await read(owner, "meetings.list", { window: "upcoming" });
	assert.equal(r.status, "available");
	assert.deepEqual(
		r.rows.map((m) => [m.label, m.fields.status, m.fields.date, m.fields.time, m.fields.venue]),
		[
			["Newcomer lunch", "cancelled", localDate(1), "12:00", null],
			["Vision night", "planning", localDate(2), "19:00", "Coffee shop"],
			["Team training", "planning", localDate(7), "18:30", "Coffee shop"],
		],
	);
	const vision = r.rows[1]!;
	assert.equal(vision.fields.zone, "America/Chicago");
	assert.match(String(vision.fields.when), new RegExp(`7:00 PM ${zoneShort(localDate(2), "19:00")}$`));
	assert.equal(r.total, 3);
});

test("BUG-A11 INV-meetings-next: the next meeting is the soonest upcoming one still on, though meetings were created out of date order; no past or later meeting comes first", async () => {
	const created = await read(owner, "meetings.list", { window: "all", limit: 50 });
	const order = (ids: string[]) => ids.map((id) => created.rows.findIndex((r) => r.id === id));
	const [vision, past, training] = order([seeded.vision.id, seeded.last.id, seeded.training.id]);
	assert.ok(training! < vision! && vision! < past!, "the list of all meetings runs latest first");
	const upcoming = await read(owner, "meetings.list", { window: "upcoming" });
	const next = upcoming.rows.find((r) => r.fields.status !== "cancelled")!;
	assert.deepEqual(
		[next.id, next.label, next.fields.date, next.fields.time],
		[seeded.vision.id, "Vision night", localDate(2), "19:00"],
	);
	assert.ok(!upcoming.rows.some((r) => [seeded.first.id, seeded.middle.id, seeded.last.id].includes(r.id)));
});

test("INV-meetings-none: a church with no upcoming meetings gets an answer with no rows, not a missing source", async () => {
	const r = await read(owner, "meetings.list", { window: "upcoming", types: ["prelaunch_practice"] });
	assert.deepEqual([r.status, r.rows, r.total], ["available", [], 0]);
});

test("INV-meetings-rsvp: guests come grouped by RSVP yes, no and no answer, and say nothing about attendance", async () => {
	const r = await read(owner, "meetings.listGuests", { meetingId: seeded.vision.id });
	assert.deepEqual(
		r.rows.map((g) => [g.label, g.fields.rsvp]),
		[
			["Gloria Yes", "yes"],
			["Nolan No", "no"],
			["Penny Pending", "no answer"],
		],
	);
	for (const g of r.rows) assert.equal("presence" in g.fields || "attended" in g.fields, false);
	assert.ok(r.exclusions.some((e) => /attendance/.test(e)));
});

test("INV-meetings-agenda: the agenda is the saved one in order, with each section's start and the app's print link", async () => {
	const r = await read(member, "meetings.readAgenda", { meetingId: seeded.vision.id });
	const [meeting, ...sections] = r.rows;
	assert.equal(meeting!.fields.print, `/meetings/${seeded.vision.id}/agenda`);
	assert.equal(meeting!.fields.when, `${dateText(localDate(2))} · 7:00 PM CT`);
	assert.deepEqual(
		sections.map((s) => [s.fields.order, s.label, s.fields.starts]),
		[
			["1", "Welcome", "7:00 PM CT"],
			["2", "Worship", "7:10 PM CT"],
			["3", "Vision", "7:25 PM CT"],
			["4", "Q&A", "7:50 PM CT"],
			["5", "Response", "8:05 PM CT"],
			["6", "Fellowship", "8:15 PM CT"],
		],
	);
	assert.equal(r.total, 6);
});

test("INV-meetings-kit: what is still needed from the kit is exactly the two unchecked items", async () => {
	const r = await read(owner, "meetings.listKit", { meetingId: seeded.vision.id, only: "unchecked" });
	assert.deepEqual(
		r.rows.map((k) => [k.label, k.fields.checked]),
		seeded.kitItems.slice(0, 2).map((k) => [k.text, false]),
	);
	assert.equal(r.total, 2);
	const all = await read(owner, "meetings.listKit", { meetingId: seeded.vision.id });
	assert.equal(all.total, seeded.kitItems.length);
});

test("INV-meetings-not-recorded: the last three Vision nights read 18, not recorded and 24: a night with no attendance is never 0", async () => {
	const r = await read(owner, "meetings.attendanceTrend", { limit: 3 });
	assert.deepEqual(
		r.rows.map((p) => [p.id, p.fields.date, p.fields.attended]),
		[
			[seeded.first.id, localDate(-21), "18"],
			[seeded.middle.id, localDate(-14), "not recorded"],
			[seeded.last.id, localDate(-7), "24"],
		],
	);
});

test("AC:GAP-EVR-426 INV-venues-search: venues.list finds the one saved venue by name and keeps its contact details out", async () => {
	const r = await read(owner, "venues.list", { search: "coffee" });
	assert.deepEqual(
		r.rows.map((v) => [v.kind, v.label, v.fields.address]),
		[["venue", "Coffee shop", "12 Main St, Oak Park, IL"]],
	);
	assert.deepEqual((await read(owner, "venues.list", { search: "library" })).rows, []);
});

test("INV-meetings-report-floor: reports stay with Owners and Admins; a Member is refused and is never offered them", async () => {
	await assert.rejects(read(member, "meetings.attendanceTrend", { limit: 3 }), { code: "access_denied" });
	const offered = readCatalog(member)
		.domains.find((d) => d.domain === "meetings")!
		.operations.map((o) => o.operation);
	assert.equal(offered.includes("meetings.attendanceTrend"), false);
	assert.ok(offered.includes("meetings.listGuests"));
});

test("INV-meetings-foreign: a meeting of another church, or one that never existed, reads as not found", async () => {
	const r = await read(owner, "meetings.get", { meetingId: "00000000-0000-4000-8000-000000000000" });
	assert.deepEqual([r.status, r.rows], ["not_found", []]);
	const foreign = await actor("foreign");
	const g = await read(foreign, "meetings.listGuests", { meetingId: seeded.vision.id });
	assert.deepEqual([g.status, g.rows], ["not_found", []]);
});

test("INV-meetings-plant-only: an organization seat has no meetings tools", async () => {
	const org = await actor("orgOwner");
	assert.equal(org.contextKind, "sending_church");
	assert.equal(
		readCatalog(org).domains.some((d) => d.domain === "meetings"),
		false,
	);
	await assert.rejects(invokeRead(db, org, adapter("meetings.list"), {}), { code: "access_denied" });
});

test("INV-meetings-search: meetings.list finds a named meeting by title across every date in one call, outside the default window too, and returns every same-title match or none", async () => {
	const founders = await native<{ meeting: { id: string } }>(owner, meetingsWriter.schedule as never, {
		input: { type: "orientation", title: "Founders breakfast", date: localDate(-120), time: "08:00" },
	});
	for (let week = 2; week <= 26; week++)
		await native(owner, meetingsWriter.schedule as never, {
			input: { type: "orientation", title: "Prayer walk", date: localDate(7 * week), time: "08:00" },
		});
	const firstPage = await read(owner, "meetings.list", {});
	assert.equal(
		firstPage.rows.some((r) => r.id === founders.meeting.id),
		false,
	);
	const found = await read(owner, "meetings.list", { window: "upcoming", search: "  founders BREAKFAST " });
	assert.deepEqual(
		found.rows.map((r) => [r.id, r.label, r.fields.date]),
		[[founders.meeting.id, "Founders breakfast", localDate(-120)]],
	);
	assert.deepEqual([found.status, found.total], ["available", 1]);
	const none = await read(owner, "meetings.list", { search: "Harvest dinner" });
	assert.deepEqual([none.status, none.rows, none.total], ["available", [], 0]);
	assert.match(String(none.facts?.noTitleMatch), /^No meeting title contains "Harvest dinner"\./);
	assert.equal(found.facts, undefined);
	assert.deepEqual((await read(owner, "meetings.list", { search: "100%" })).rows, []);
	const several = await read(owner, "meetings.list", { search: "vision NIGHT" });
	assert.deepEqual(
		several.rows.map((r) => [r.id, r.label, r.fields.date]),
		[
			[seeded.vision.id, "Vision night", localDate(2)],
			[seeded.last.id, "Vision night", localDate(-7)],
			[seeded.middle.id, "Vision night", localDate(-14)],
			[seeded.first.id, "Vision night", localDate(-21)],
		],
	);
});

test("INV-meetings-summary-names: an attendance summary names its meeting and date beside the counts, so an answer can say which meeting it counted", async () => {
	const r = await read(owner, "meetings.attendanceSummary", { meetingId: seeded.last.id });
	assert.deepEqual(
		r.rows.map((m) => [m.id, m.label, m.fields.date, m.fields.attended, m.fields.finalized]),
		[[seeded.last.id, "Vision night", localDate(-7), "24", true]],
	);
	assert.match(String(r.facts?.counted), /^Vision night, .+: name this meeting and its date with its counts\.$/);
});

test("INV-meetings-agenda: agenda times carry the zone saved on the meeting, on both sides of a clock change and past midnight", async () => {
	const agendaOf = async (zone: string, date: string, time: string) => {
		await admin.execute(sql`UPDATE plant SET timezone=${zone} WHERE id=${plant}`);
		const { meeting } = await native<{ meeting: { id: string } }>(owner, meetingsWriter.schedule as never, {
			input: { type: "vision_meeting", title: `Agenda clock ${zone} ${date}`, date, time },
		});
		await admin.execute(sql`UPDATE plant SET timezone='America/Chicago' WHERE id=${plant}`);
		const [row, ...sections] = (await read(owner, "meetings.readAgenda", { meetingId: meeting.id })).rows;
		return [row!.fields.when, ...sections.map((s) => s.fields.starts)];
	};
	assert.deepEqual(await agendaOf("America/Chicago", "2026-01-11", "18:30"), [
		"Sun Jan 11 · 6:30 PM CT",
		"6:30 PM CT",
		"6:40 PM CT",
		"6:55 PM CT",
		"7:20 PM CT",
		"7:35 PM CT",
		"7:45 PM CT",
	]);
	assert.deepEqual((await agendaOf("America/Chicago", "2026-07-12", "18:30")).slice(0, 2), [
		"Sun Jul 12 · 6:30 PM CT",
		"6:30 PM CT",
	]);
	assert.deepEqual((await agendaOf("America/New_York", "2026-07-12", "18:30")).slice(0, 2), [
		"Sun Jul 12 · 6:30 PM ET",
		"6:30 PM ET",
	]);
	assert.deepEqual(await agendaOf("America/Phoenix", "2026-07-12", "23:30"), [
		"Sun Jul 12 · 11:30 PM MST",
		"11:30 PM MST",
		"11:40 PM MST",
		"11:55 PM MST",
		"12:20 AM MST",
		"12:35 AM MST",
		"12:45 AM MST",
	]);
});
