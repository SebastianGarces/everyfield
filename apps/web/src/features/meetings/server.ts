import { createFacts, createAssessments } from "@everyfield/domain/intelligence";
import { followUpReader } from "@everyfield/domain/followups";
import { addCivilDays } from "@everyfield/contracts/common";
import { cadence, priorFollowUps, attendanceChange, followUpRate } from "./metrics.ts";
import { requestDatabase } from "@/server/database";
import type { PlantSeat } from "@/server/request-context";
import type { Lost } from "@everyfield/contracts/common";
import type { MeetingsContext } from "@everyfield/domain/meetings";
import { documentsReader } from "@everyfield/domain/documents";
import { attendanceReader, meetingsReader, withMeetingsWrite } from "@everyfield/domain/meetings";
import { phaseReader } from "@everyfield/domain/phases";
import type { MeetingsReply } from "@everyfield/contracts/meetings";
import type { Database } from "@everyfield/db/client";
import "server-only";
import { isFiltered, listRequest, NEXT_REQUEST, pageCount, type MeetingsQuery, type Outcome } from "./model.ts";
import { canWrite } from "../../components/seat-role.ts";
import { transient } from "../../server/platform/transient.ts";
import { readTx, readDb, guardedWrite } from "../../server/platform/tx.ts";
import type { WriteTx } from "@everyfield/domain/access";

export type Viewer = PlantSeat;

type Reply<T> = MeetingsReply<T> | Lost;

export async function read<T>(
	viewer: Pick<Viewer, "authority">,
	run: (db: Database, authority: Viewer["authority"]) => Promise<MeetingsReply<T>>,
): Promise<Reply<T>> {
	return readDb("meetings", (db) => run(db, viewer.authority));
}

export async function write<T>(
	viewer: Viewer,
	run: (tx: WriteTx, context: MeetingsContext) => Promise<MeetingsReply<T>>,
): Promise<Outcome<T>> {
	return guardedWrite("meetings", async () =>
		outcome(await withMeetingsWrite(requestDatabase(), viewer.authority, run)),
	);
}

export function outcome<T>(reply: Reply<T>): Outcome<T> {
	if (reply.status === "lost") return reply;
	if (reply.status === "refused") {
		const e = reply.error;
		return e.code === "ambiguous_local_time"
			? { status: "refused", code: e.code, choices: e.details.choices }
			: e.code === "invalid_input"
				? { status: "refused", code: e.code, issues: e.details.issues }
				: { status: "refused", code: e.code };
	}
	return { status: "ok", value: reply.value };
}

const value = <T>(r: Reply<T>): T | null => (r.status === "ok" ? r.value : null);

export type MeetingsView = Awaited<ReturnType<typeof loadMeetings>>;

export async function loadMeetings(viewer: Viewer, query: MeetingsQuery) {
	const list = (q: MeetingsQuery) => read(viewer, (db, a) => meetingsReader.list(db, a, listRequest(q)));
	const [first, metrics, upcoming] = await Promise.all([
		list(query),
		overview(viewer),
		read(viewer, (db, a) => meetingsReader.list(db, a, NEXT_REQUEST)),
	]);
	let page = first;
	if (page.status === "ok" && page.value.items.length === 0 && query.page > pageCount(page.value.total)) {
		query = { ...query, page: pageCount(page.value.total) };
		page = await list(query);
	}
	const items = value(page);
	const history =
		items && items.total === 0 && isFiltered(query)
			? value(await read(viewer, (db, a) => meetingsReader.hasHistory(db, a, {})))?.hasHistory === true
			: (items?.total ?? 0) > 0;
	const next = value(upcoming)?.items[0] ?? null;
	const responses = next
		? value(await read(viewer, (db, a) => meetingsReader.listGuests(db, a, { meetingId: next.id })))
		: null;
	return {
		metrics,
		responses:
			responses?.guests.filter((g) => !g.walkIn).map((g) => ({ name: g.person.displayName, rsvp: g.rsvp })) ?? null,
		query,
		page: items,
		next,
		hasHistory: history,
		phase: !history && items && canWrite(viewer) ? await currentPhase(viewer) : null,
		now: new Date().toISOString(),
	};
}

async function currentPhase(viewer: Viewer) {
	const reply = await readDb("meetings", (db) => phaseReader.readHistory(db, viewer.authority));
	return reply.status === "ok" ? reply.value.state.phase : null;
}

async function readAgendaTemplate(viewer: Viewer, meetingId: string) {
	const db = requestDatabase();
	return transient(
		{ component: "meetings", outcome: "agenda_template_failed" },
		async () => {
			const reply = await documentsReader["templates.contextual"](db, viewer.authority, { meetingId });
			return reply.status === "ok" ? (reply.value.templates[0]?.id ?? null) : null;
		},
		null,
	);
}

export async function loadMeeting(viewer: Viewer, meetingId: string) {
	const request = { meetingId };
	const meetingRead = read(viewer, (db, a) => meetingsReader.get(db, a, request));
	const [meeting, people, kit, own, analytics, evaluation, agendaTemplate] = await Promise.all([
		meetingRead,
		read(viewer, (db, a) => meetingsReader.pageGuests(db, a, request)),
		read(viewer, (db, a) => meetingsReader.listKit(db, a, request)),
		read(viewer, (db, a) => meetingsReader.getOwnRsvp(db, a, request)),
		canWrite(viewer) ? readAnalytics(viewer, meetingId) : null,
		meetingRead.then((m) =>
			m.status === "ok" && m.value.status !== "unavailable" && m.value.meeting.type === "vision_meeting"
				? read(viewer, (db, a) => attendanceReader.getEvaluation(db, a, request))
				: null,
		),
		readAgendaTemplate(viewer, meetingId),
	]);
	if (meeting.status === "lost") return { status: "failed" } as const;
	if (meeting.status === "refused" || meeting.value.status === "unavailable") return { status: "missing" } as const;
	const page = value(people);
	const detail = meeting.value.meeting;
	const [follow, visits] = await Promise.all([
		followUps(viewer, meetingId, detail.occurrence.heldAt ?? detail.startsAt),
		page
			? guestVisits(
					viewer,
					page.guests.guests.map((g) => g.person.personId),
				)
			: null,
	]);
	return {
		status: "found",
		meeting: meeting.value.meeting,
		agendaTemplate,
		follow,
		visits,
		guests: page?.guests.guests ?? null,
		emailOpens: page?.guests.emailOpens ?? [],
		photos: page?.guests.photos ?? [],
		kit: value(kit),
		cards: page?.cards.cards ?? null,
		own: value(own),
		attendance: page?.attendance ?? null,
		analytics: analytics ? value(analytics) : null,
		evaluation: evaluation ? value(evaluation) : null,
		now: new Date().toISOString(),
	} as const;
}

const readAttendance = (viewer: Viewer, meetingId: string) =>
	read(viewer, (db, a) => attendanceReader.listAttendance(db, a, { meetingId, limit: 500 }));
export const readAnalytics = (viewer: Viewer, meetingId: string) =>
	read(viewer, (db, a) => attendanceReader.readAnalytics(db, a, { meetingId }));

export type MeetingsReport = Awaited<ReturnType<typeof loadReport>>;
export async function loadReport(viewer: Viewer) {
	const window = { types: ["vision_meeting"], limit: 12 };
	const [stats, attendance, evaluation] = await Promise.all([
		read(viewer, (db, a) => attendanceReader.summaryStats(db, a, window)),
		read(viewer, (db, a) => attendanceReader.attendanceTrend(db, a, window)),
		read(viewer, (db, a) => attendanceReader.evaluationTrend(db, a, window)),
	]);
	return { stats: value(stats), attendance: value(attendance), evaluation: value(evaluation) };
}
export type MeetingPageData = Extract<Awaited<ReturnType<typeof loadMeeting>>, { status: "found" }>;

export async function loadCheckIn(viewer: Viewer, meetingId: string) {
	const request = { meetingId };
	const [meeting, guests, attendance] = await Promise.all([
		read(viewer, (db, a) => meetingsReader.get(db, a, request)),
		read(viewer, (db, a) => meetingsReader.listGuests(db, a, request)),
		readAttendance(viewer, meetingId),
	]);
	if (meeting.status === "lost" || guests.status === "lost") return { status: "failed" } as const;
	if (meeting.status === "refused" || meeting.value.status === "unavailable") return { status: "missing" } as const;
	if (guests.status !== "ok") return { status: "failed" } as const;
	return {
		status: "found",
		meeting: meeting.value.meeting,
		guests: guests.value.guests,
		attendance: value(attendance),
		now: new Date().toISOString(),
	} as const;
}
export type CheckInData = Extract<Awaited<ReturnType<typeof loadCheckIn>>, { status: "found" }>;
async function heldMeetings(viewer: Viewer, types: string[]) {
	const meetings = [];
	let page: number | null = 1;
	while (page !== null) {
		const request: Record<string, unknown> = { heldOnly: true, types, limit: 100, page };
		const held = value(await read(viewer, (db, a) => meetingsReader.list(db, a, request)));
		if (!held) return null;
		meetings.push(...held.items);
		page = held.next;
	}
	return meetings;
}

async function guestVisits(viewer: Viewer, ids: string[]) {
	const counts: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
	if (!ids.length) return counts;
	const meetings = await heldMeetings(viewer, []);
	if (!meetings) return null;
	// The existing attendance reader is per meeting. Bound concurrent reads and keep only this roster's counts.
	const batch = 4;
	for (let i = 0; i < meetings.length; i += batch) {
		const pages = await Promise.all(meetings.slice(i, i + batch).map((m) => readAttendance(viewer, m.id)));
		for (const result of pages) {
			const attendance = value(result);
			if (!attendance || attendance.next !== null) return null;
			for (const { person, presence } of attendance.items) {
				const count = counts[person.personId];
				if (count !== undefined && presence === "attended") counts[person.personId] = count + 1;
			}
		}
	}
	return counts;
}

async function overview(viewer: Viewer) {
	const [held, report] = await Promise.all([
		heldMeetings(viewer, ["vision_meeting"]),
		canWrite(viewer) ? reportMetrics(viewer) : null,
	]);
	return { held: held?.length, spacing: held ? cadence(held.map((m) => m.localDate)) : null, ...report };
}
async function reportMetrics(viewer: Viewer) {
	const [facts, history] = await Promise.all([
		readDb("meetings", (db) => createFacts().readFacts(db, viewer.authority)),
		readDb("meetings", (db) => createAssessments().readHistory(db, viewer.authority)),
	]);
	if (facts.status !== "ok") return null;
	const previous = history.status === "ok" ? history.value.runs.find((r) => r.measuredOn < facts.value.today) : null;
	const types = ["vision_meeting"];
	const [stats, recent, trend] = await Promise.all([
		read(viewer, (db, a) => attendanceReader.summaryStats(db, a, { types })),
		read(viewer, (db, a) =>
			attendanceReader.summaryStats(db, a, {
				types,
				from: addCivilDays(facts.value.today, -27),
				to: facts.value.today,
			}),
		),
		read(viewer, (db, a) => attendanceReader.attendanceTrend(db, a, { types, limit: 4 })),
	]);
	return {
		stats: value(stats),
		first: value(recent)?.firstTime,
		change: attendanceChange(value(trend)?.points ?? []),

		follow: followUpRate(facts.value.followUps, previous?.rates.followUpWithin48Hours ?? null),
		compared: previous?.measuredOn,
	};
}

async function followUps(viewer: Viewer, meetingId: string, at: string) {
	const items = [];
	let page: number | null = 1;
	while (page !== null) {
		const request: Record<string, unknown> = { limit: 100, page };
		const reply = await readTx("meetings", (db) => followUpReader.readObligations(db, viewer.authority, request));
		if (reply.status !== "ok") return null;
		items.push(...reply.value.items.filter((o) => o.kind === "first_vision_follow_up"));
		page = reply.value.next;
	}
	return priorFollowUps(items, meetingId, at);
}
