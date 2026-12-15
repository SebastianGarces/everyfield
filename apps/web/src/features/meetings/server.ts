import { cadence, priorFollowUps, attendanceChange, followUpRate } from "./metrics.ts";
import { requestDatabase } from "@/server/database";
import type { PlantSeat } from "@/server/request-context";
import type { Lost } from "@everyfield/contracts/common";
import type { MeetingsContext } from "@everyfield/domain/meetings";
import { documentsReader } from "@everyfield/domain/documents";
import {
	attendanceReader,
	meetingsReader,
	listMeetingPage,
	meetingOverview,
	withMeetingsWrite,
} from "@everyfield/domain/meetings";

import type { MeetingsReply } from "@everyfield/contracts/meetings";
import type { Database } from "@everyfield/db/client";
import "server-only";
import { listRequest, type MeetingsQuery, type Outcome } from "./model.ts";
import { canWrite } from "../../components/seat-role.ts";
import { transient } from "../../server/platform/transient.ts";
import { readDb, guardedWrite } from "../../server/platform/tx.ts";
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
	const [first, overview] = await Promise.all([
		read(viewer, (db, a) => listMeetingPage(db, a, listRequest(query))),
		read(viewer, (db, a) => meetingOverview(db, a)),
	]);
	const page = value(first);
	const data = value(overview);
	const report = data?.report;
	return {
		query: page ? { ...query, page: page.page } : query,
		page,
		metrics: {
			held: data?.dates.length,
			spacing: data ? cadence(data.dates) : null,
			average: report?.average,
			first: report?.first,
			change: attendanceChange(report?.trend ?? []),
			follow: report ? followUpRate(report.follow, report.previous) : null,
			compared: report?.compared,
		},
		next: data?.next ?? null,
		responses: data?.responses ?? null,
		hasHistory: data?.history ?? true,
		phase: data?.phase ?? null,
		now: new Date().toISOString(),
	};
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

export async function readMeetingHistory(viewer: Viewer, meetingId: string) {
	const history = value(await read(viewer, (db, a) => meetingsReader.meetingHistory(db, a, { meetingId })));
	return displayHistory(history, meetingId);
}

function displayHistory(
	history: { obligations: Parameters<typeof priorFollowUps>[0]; visits: Record<string, number> } | null,
	meetingId: string,
) {
	return {
		follow: history ? priorFollowUps(history.obligations, meetingId) : null,
		visits: history?.visits ?? null,
	};
}

export async function loadMeeting(viewer: Viewer, meetingId: string) {
	const request = { meetingId };
	const meetingRead = read(viewer, (db, a) => meetingsReader.get(db, a, request));
	const [meeting, guestRead, kit, own, analytics, evaluation, agendaTemplate] = await Promise.all([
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
	const page = value(guestRead);
	if (meeting.status === "lost") return { status: "failed" } as const;
	if (meeting.status === "refused" || meeting.value.status === "unavailable") return { status: "missing" } as const;
	return {
		status: "found",
		meeting: meeting.value.meeting,
		agendaTemplate,
		...displayHistory(page, meetingId),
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
