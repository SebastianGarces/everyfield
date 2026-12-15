import assert from "node:assert/strict";
import { frozenClock, instant } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import {
	attendanceReader,
	createAttendanceWriter,
	guestsWriter,
	listMeetingPage,
	meetingOverview,
	meetingsReader,
	meetingsWriter,
	previewMeetingsWrite,
	readVisionReminders,
	rosterReader,
	venuesReader,
	venuesWriter,
	withMeetingsWrite,
} from "../../../packages/domain/src/meetings/index.ts";
import { casesFor, tenancyCase, type Tenancy, type TenancyOwner } from "./tenancy-case.mts";

export const planNoReminders = async () => {};
const attendance = createAttendanceWriter({ reminders: planNoReminders });

export async function seedMeetings(t: Tenancy) {
	const { a, MARK, key, ok, occurredOn } = t;
	const meet = <V,>(body: Parameters<typeof withMeetingsWrite<V>>[2]) =>
		withMeetingsWrite(t.f.db, t.ownerA.actor, body);
	a.venue = ok(
		await meet((tx, c) =>
			venuesWriter.create(tx, c, {
				requestKey: key(),
				input: { name: `${MARK} hall`, address: `1 ${MARK} Way`, notes: `${MARK} venue notes` },
			}),
		),
	).venue.id;
	const schedule = async (input: object) =>
		ok(await meet((tx, c) => meetingsWriter.schedule(tx, c, { requestKey: key(), input: { time: "18:00", ...input } })))
			.meeting;
	const dana = await t.personA("Dana");
	a.vision = (
		await schedule({
			type: "vision_meeting",
			title: `${MARK} vision night`,
			notes: `${MARK} meeting notes`,
			date: occurredOn,
			venue: { kind: "existing", venueId: a.venue },
			guests: [a.avery, a.blair],
		})
	).id;
	ok(
		await meet((tx, c) =>
			guestsWriter.inviteGuest(tx, c, {
				requestKey: key(),
				input: { meetingId: a.vision, personId: dana.id, inviterPersonId: a.avery },
			}),
		),
	);
	ok(
		await meet((tx, c) =>
			guestsWriter.saveOwnRsvp(tx, c, { requestKey: key(), input: { meetingId: a.vision, rsvp: "confirmed" } }),
		),
	);
	const blair = ok(await meetingsReader.listGuests(t.f.db, t.ownerA.actor, { meetingId: a.vision })).guests.find(
		(g) => g.person.personId === a.blair,
	);
	ok(
		await meet((tx, c) =>
			guestsWriter.recordCard(tx, c, {
				requestKey: key(),
				expectedRevision: blair!.revision,
				input: { meetingId: a.vision, personId: a.blair, response: "interested", notes: `${MARK} card notes` },
			}),
		),
	);
	const { attendanceRevision } = ok(
		await attendanceReader.listAttendance(t.f.db, t.ownerA.actor, { meetingId: a.vision }),
	);
	ok(
		await meet((tx, c) =>
			attendance.finalizeAttendance(tx, c, {
				requestKey: key(),
				expectedRevision: attendanceRevision,
				input: { meetingId: a.vision, attendeeIds: [a.avery, a.blair] },
			}),
		),
	);
	ok(
		await meet((tx, c) =>
			attendance.recordEvaluation(tx, c, {
				requestKey: key(),
				input: {
					meetingId: a.vision,
					scores: Object.fromEntries(
						["attendance", "location", "logistics", "agenda", "vibe", "message", "close", "nextSteps"].map((f) => [
							`${f}Score`,
							4,
						]),
					),
					notes: `${MARK} evaluation notes`,
				},
			}),
		),
	);
	await schedule({
		type: "vision_meeting",
		title: `${MARK} upcoming vision night`,
		date: "2027-03-14",
		guests: [a.blair],
	});
	a.teamMeeting = (
		await schedule({ type: "team_meeting", teamId: a.team, title: `${MARK} team night`, date: occurredOn })
	).id;
	const practice = await schedule({ type: "prelaunch_practice", title: `${MARK} practice`, date: occurredOn });
	ok(
		await meet((tx, c) =>
			meetingsWriter.completePractice(tx, c, {
				requestKey: key(),
				expectedRevision: practice.revision,
				input: { meetingId: practice.id, occurredAt: new Date(Date.now() - 86_400_000).toISOString() },
			}),
		),
	);
}

export function meetingsCases(t: Tenancy, who: TenancyOwner) {
	const { a, MARK, key } = t;
	const db = t.f.db;
	const m = casesFor("meetings:meetingsReader.");
	const at = casesFor("meetings:attendanceReader.");
	const v = casesFor("meetings:venuesReader.");
	const meeting = { meetingId: a.vision };
	const unavailable = { refused: "unavailable" };
	const gone = { ...unavailable, echo: [a.vision] };
	const vision = { types: ["vision_meeting"], from: null, to: null };
	const visionRow = async () =>
		(
			await t.rows<{ title: string; revision: string }>(
				sql`SELECT title, revision::text AS revision FROM meeting WHERE id = ${a.vision} AND plant_id = ${t.plantA.id}`,
			)
		)[0];
	return [
		tenancyCase(
			"meetings:readVisionReminders",
			() => readVisionReminders(db, who.actor, frozenClock(instant.parse("2027-03-14T17:00:00.000Z"))),
			{
				value: [],
				control: (value) =>
					assert.partialDeepStrictEqual(value, [{ title: `${MARK} upcoming vision night`, pending: 1 }]),
			},
		),
		tenancyCase("meetings:listMeetingPage", () => listMeetingPage(db, who.actor, {}), {
			value: { items: [], page: 1, total: 0, next: null },
		}),
		tenancyCase("meetings:meetingOverview", () => meetingOverview(db, who.actor), {
			partial: { history: false, dates: [], next: null, responses: null },
			control: (value) => assert.ok(value.history && value.dates.length > 0),
		}),
		m("list", () => meetingsReader.list(db, who.actor, {}), { value: { items: [], page: 1, total: 0, next: null } }),
		m("meetingHistory", () => meetingsReader.meetingHistory(db, who.actor, meeting), gone),
		m("get", () => meetingsReader.get(db, who.actor, meeting), { value: { status: "unavailable" }, echo: [a.vision] }),
		m("hasHistory", () => meetingsReader.hasHistory(db, who.actor, {}), {
			value: { hasHistory: false, types: [] },
			control: (value) => assert.deepEqual(value, { hasHistory: true, types: [] }),
		}),
		m("readAgenda", () => meetingsReader.readAgenda(db, who.actor, meeting), {
			...gone,
			control: (value) => assert.equal(value.sections[0]!.title, "Welcome"),
		}),
		m("listKit", () => meetingsReader.listKit(db, who.actor, meeting), gone),
		m("listGuests", () => meetingsReader.listGuests(db, who.actor, meeting), gone),
		m("listCards", () => meetingsReader.listCards(db, who.actor, meeting), gone),
		m("cardBreakdown", () => meetingsReader.cardBreakdown(db, who.actor, meeting), {
			...gone,
			control: (value) =>
				assert.partialDeepStrictEqual(value, { attended: { total: 2, withCard: 1, responses: { interested: 1 } } }),
		}),
		m("invitationAttribution", () => meetingsReader.invitationAttribution(db, who.actor, meeting), gone),
		m("communicationContext", () => meetingsReader.communicationContext(db, who.actor, meeting), gone),
		m("listCompletedPreLaunchPractices", () => meetingsReader.listCompletedPreLaunchPractices(db, who.actor), {
			value: { meetingIds: [], count: 0, criterion: "not_met" },
		}),
		m("getOwnRsvp", () => meetingsReader.getOwnRsvp(db, who.actor, meeting), gone),

		at("listAttendance", () => attendanceReader.listAttendance(db, who.actor, meeting), gone),
		at("attendanceSummary", () => attendanceReader.attendanceSummary(db, who.actor, meeting), {
			...gone,
			control: (value) =>
				assert.partialDeepStrictEqual(value, {
					guests: 3,
					attended: 2,
					classifications: { first_time: 1, core_group: 1 },
				}),
		}),
		at("getEvaluation", () => attendanceReader.getEvaluation(db, who.actor, meeting), gone),
		at("evaluationHistory", () => attendanceReader.evaluationHistory(db, who.actor, meeting), gone),
		at("compareEvaluation", () => attendanceReader.compareEvaluation(db, who.actor, meeting), {
			...gone,
			control: (value) => assert.deepEqual(value.current, { status: "known", value: 4 }),
		}),
		at("linkedTaskProgress", () => attendanceReader.linkedTaskProgress(db, who.actor, meeting), gone),
		at("readAnalytics", () => attendanceReader.readAnalytics(db, who.actor, meeting), gone),
		at("evaluationTrend", () => attendanceReader.evaluationTrend(db, who.actor, {}), {
			value: { window: vision, points: [] },
		}),
		at("attendanceTrend", () => attendanceReader.attendanceTrend(db, who.actor, {}), {
			value: { window: vision, points: [] },
		}),
		at("summaryStats", () => attendanceReader.summaryStats(db, who.actor, {}), {
			value: {
				window: vision,
				held: 0,
				finalized: 0,
				attendances: 0,
				uniqueAttendees: 0,
				averageAttendance: { status: "unknown" },
				firstTime: 0,
				returning: 0,
				averageEvaluation: { status: "unknown" },
			},
			control: (value) =>
				assert.partialDeepStrictEqual(value, {
					held: 2,
					finalized: 1,
					attendances: 2,
					firstTime: 1,
					averageEvaluation: { status: "known", value: 4 },
				}),
		}),

		tenancyCase(
			"meetings:rosterReader.previewRosterImport",
			() => rosterReader.previewRosterImport(db, who.actor, { meetingId: a.teamMeeting }),
			{ ...unavailable, echo: [a.teamMeeting] },
		),
		v("list", () => venuesReader.list(db, who.actor, {}), { value: { items: [], page: 1, total: 0, next: null } }),
		v("get", () => venuesReader.get(db, who.actor, { venueId: a.venue }), {
			value: { status: "unavailable" },
			echo: [a.venue],
		}),
		v("history", () => venuesReader.history(db, who.actor, { venueId: a.venue }), {
			value: { venueId: a.venue, items: [], page: 1, next: null },
			echo: [a.venue],
		}),

		tenancyCase(
			"meetings:previewMeetingsWrite",
			async () => {
				const before = await visionRow();
				const reply = await previewMeetingsWrite(db, who.actor, (tx, c) =>
					meetingsWriter.edit(tx, c, {
						requestKey: key(),
						expectedRevision: before!.revision,
						input: { meetingId: a.vision, patch: { title: `${MARK} renamed` } },
					}),
				);
				assert.deepEqual(await visionRow(), before, "previewMeetingsWrite changed church A's meeting");
				return reply;
			},
			gone,
		),
	];
}
