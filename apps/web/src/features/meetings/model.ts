import type { Outcome as Shared } from "@everyfield/contracts/common";
import { churchDay, churchTime, daysBetween } from "@everyfield/contracts/common";
import { meetingStatusMachine, targets } from "@everyfield/contracts/machines";
import type * as c from "@everyfield/contracts/meetings";
import type { Status } from "@everyfield/ui/display";
import type { z } from "zod";

export type MeetingType = z.infer<typeof c.meetingType>;
export type MeetingStatus = z.infer<typeof c.meetingStatus>;
export type MeetingSubtype = z.infer<typeof c.meetingSubtype>;
export type Summary = z.infer<typeof c.meetingSummary>;
export type Detail = z.infer<typeof c.meetingDetail>;
export type Guest = z.infer<typeof c.guest>;
export type KitItem = z.infer<typeof c.kitItem>;
export type Venue = z.infer<typeof c.venue>;
export type AgendaSection = z.infer<typeof c.agendaSection>;
export type Rsvp = z.infer<typeof c.rsvp>;
export type CardResponse = z.infer<typeof c.cardResponse>;
export type Presence = z.infer<typeof c.presence>;
export type Attendee = z.infer<typeof c.attendee>;
export type Attendance = z.infer<typeof c.attendanceList>;
export type Analytics = z.infer<typeof c.meetingAnalytics>;
export type Evaluation = z.infer<typeof c.evaluation>;
export type EvaluationHistory = z.infer<typeof c.evaluationHistory>;
export type Scores = z.infer<typeof c.scores>;
export type Factor = keyof Scores;
export type Classification = z.infer<typeof c.classification>;
export type Finalization = z.infer<typeof c.finalizationResult>;

export type Outcome<T> = Shared<
	T,
	string,
	{ choices?: { instant: string; offsetSeconds: number }[]; issues?: Issue[] }
>;

export type Issue = { path: string; problem: string };

export type EvaluationIssues = {
	scores: Partial<Record<Factor, string>>;
	notes?: string;
	reason?: string;
	dialog: string[];
};

const GENERIC = "Some details are not valid. Check them and try again.";

export function evaluationIssues(issues: readonly Issue[]): EvaluationIssues {
	const out: EvaluationIssues = { scores: {}, dialog: [] };
	for (const { path } of issues) {
		const [, field, factor] = path.split(".");
		const named = FACTORS.find((f) => f.key === factor);
		if ((field === "scores" || field === "changes") && named)
			out.scores[named.key] = `Choose a score for ${named.label}.`;
		else if (field === "notes") out.notes = "Shorten the notes, or leave them empty.";
		else if (field === "reason") out.reason = "Enter a reason.";
		else if (field === "evaluatedOn")
			out.dialog.push(
				"The evaluation date must fall between the meeting date and today. Reload the page and try again.",
			);
		else if (!out.dialog.includes(GENERIC)) out.dialog.push(GENERIC);
	}
	return out;
}

const CORE_GROUP_START = "Vision meetings are how a core group starts. The Playbook suggests one every 14 days.";

const NO_MEETINGS_BY_PHASE = [
	CORE_GROUP_START,
	CORE_GROUP_START,
	"Orientations and team meetings turn your core group into a launch team. Plan one to bring people onto the eight teams.",
	"Team meetings are where your ministry teams train for launch. Plan one to get a team ready.",
	"Pre-launch practice services test your teams and systems before Launch Sunday. Plan one to rehearse the day.",
	"A team meeting walks every team through Launch Sunday before it comes, and another holds the debrief after it.",
	"Team meetings and orientations keep your teams in a weekly rhythm and bring new people onto them after launch.",
] as const;

export const noMeetingsText = (phase: number | null): string => NO_MEETINGS_BY_PHASE[phase ?? 1] ?? CORE_GROUP_START;

export const TYPES = ["vision_meeting", "orientation", "team_meeting", "prelaunch_practice"] as const;
export const TYPE_LABEL: Record<MeetingType, string> = {
	vision_meeting: "Vision meeting",
	orientation: "Orientation",
	team_meeting: "Team meeting",
	prelaunch_practice: "Pre-launch practice",
};
export const SUBTYPES = [
	"regular",
	"training",
	"planning",
	"special",
	"rehearsal",
] as const satisfies readonly MeetingSubtype[];
export const SUBTYPE_LABEL: Record<MeetingSubtype, string> = {
	regular: "Regular",
	training: "Training",
	planning: "Planning",
	special: "Special",
	rehearsal: "Rehearsal",
};
export const TYPE_SHORT: Record<MeetingType, string> = {
	vision_meeting: "Vision",
	orientation: "Orientation",
	team_meeting: "Team",
	prelaunch_practice: "Practice",
};
export const TYPE_TONE: Record<MeetingType, "green" | "blue" | "violet" | "amber"> = {
	vision_meeting: "green",
	orientation: "blue",
	team_meeting: "violet",
	prelaunch_practice: "amber",
};

export const STATUSES = ["planning", "ready", "in_progress", "completed", "cancelled"] as const;
export const STATUS_LABEL: Record<MeetingStatus, string> = {
	planning: "Planning",
	ready: "Ready",
	in_progress: "In progress",
	completed: "Completed",
	cancelled: "Cancelled",
};
const STATUS_TONE: Record<MeetingStatus, Status> = {
	planning: "measured",
	ready: "positive",
	in_progress: "attention",
	completed: "unknown",
	cancelled: "risk",
};
export function statusView(status: MeetingStatus, startsAt: string, now: string): { label: string; tone: Status } {
	if ((status === "planning" || status === "ready") && Date.parse(startsAt) < Date.parse(now))
		return { label: "Not closed", tone: "attention" };
	return { label: STATUS_LABEL[status], tone: STATUS_TONE[status] };
}
export function statusMoves(type: MeetingType, status: MeetingStatus): readonly MeetingStatus[] {
	return targets(meetingStatusMachine, "meetings.changeStatus", status, { type });
}
export const statusSavedText = (title: string, to: MeetingStatus) =>
	to === "cancelled"
		? `${title} is cancelled. No one was notified, and its reminders will not go out.`
		: `${title}: ${STATUS_ACTION[to].toLowerCase()} is saved.`;
export const STATUS_ACTION: Record<MeetingStatus, string> = {
	planning: "Back to planning",
	ready: "Mark as ready",
	in_progress: "Start the meeting",
	completed: "Mark as completed",
	cancelled: "Cancel the meeting",
};

export const RSVP_LABEL: Record<Rsvp, string> = { confirmed: "Yes", declined: "No", pending: "Pending" };
export type Reply = Rsvp | "attended" | "walk_in";
export const REPLY_LABEL: Record<Reply, string> = { ...RSVP_LABEL, attended: "Attended", walk_in: "Walk-in" };
export const REPLY_TONE: Record<Reply, Status> = {
	confirmed: "positive",
	declined: "risk",
	pending: "attention",
	attended: "positive",
	walk_in: "measured",
};
export const rsvpBucket = (g: Pick<Guest, "rsvp" | "presence">): Rsvp | null =>
	g.rsvp === "pending" && g.presence === "attended" ? null : g.rsvp;
export const replyOf = (g: Pick<Guest, "rsvp" | "presence" | "walkIn">): Reply =>
	g.walkIn ? "walk_in" : (rsvpBucket(g) ?? "attended");
const RSVP_SOURCE_LABEL = {
	invitation: "from the invitation",
	token: "from their link",
	own: "answered in Everyfield",
} as const;
export function rsvpSourceText(g: Pick<Guest, "rsvpSource" | "rsvpAt" | "rsvpBy">, zone: string): string | null {
	if (g.rsvpSource === null) return null;
	if (g.rsvpSource !== "admin") return RSVP_SOURCE_LABEL[g.rsvpSource];
	const by = `set by ${g.rsvpBy ?? "an Admin"}`;
	return g.rsvpAt ? `${by}, ${churchTime(g.rsvpAt, zone)}` : by;
}

export const CARD_RESPONSES = [
	"ready_commit",
	"interested",
	"prayer_request",
	"stay_informed",
	"not_interested",
] as const satisfies readonly CardResponse[];
export const CARD_LABEL: Record<CardResponse, string> = {
	ready_commit: "Ready to commit",
	interested: "Interested",
	prayer_request: "Prayer request",
	stay_informed: "Stay informed",
	not_interested: "Not interested",
};

export const KIT_CATEGORY_LABEL = {
	essential: "Essentials",
	materials: "Materials",
	setup: "Setup",
	av: "Audio and video",
	organization: "Organization",
} as const;

export const PRESENCE_LABEL: Record<Presence, string> = { attended: "Attended", excused: "Excused", absent: "Absent" };
export const PRESENCE_TONE: Record<Presence, Status> = { attended: "positive", excused: "measured", absent: "unknown" };
export const CLASSIFICATION_LABEL: Record<Classification, string> = {
	first_time: "First visit",
	returning: "Returning",
	core_group: "Core group",
};
export const classificationLabel = (k: Classification, n: number) =>
	k === "first_time" && n !== 1 ? "First visits" : CLASSIFICATION_LABEL[k];
export function attendanceCoverage({ held, finalized }: Pick<z.infer<typeof c.summaryStats>, "held" | "finalized">) {
	return held === 1
		? `${finalized} of 1 meeting has attendance recorded.`
		: `${finalized} of ${held} meetings have attendance recorded.`;
}

export const classificationCount = (k: Classification, n: number) => `${n} ${classificationLabel(k, n).toLowerCase()}`;

export const FACTORS: { key: Factor; label: string; hint: string }[] = [
	{ key: "attendanceScore", label: "Attendance", hint: "The core group invited people actively" },
	{ key: "locationScore", label: "Location", hint: "Easy to find, welcoming and free of distractions" },
	{ key: "logisticsScore", label: "Logistics", hint: "Room, audio, video and materials were ready" },
	{ key: "agendaScore", label: "Agenda", hint: "Detailed, and it ran on time" },
	{ key: "vibeScore", label: "Vibe", hint: "Warm, inviting and enthusiastic" },
	{ key: "messageScore", label: "Message", hint: "The vision was clear and compelling" },
	{ key: "closeScore", label: "Close", hint: "A strong call that did not pressure anyone" },
	{ key: "nextStepsScore", label: "Next steps", hint: "Clear dates and details" },
];
export const scoreText = (n: number) => n.toFixed(1);
export const deltaText = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(1);

export function historyLines(log: EvaluationHistory, zone: string) {
	const lastNotes = log.entries.findLastIndex((e) => e.notesChanged);
	return log.entries.map((e, n) => ({
		revision: e.revision,
		title: `${e.kind === "recorded" ? "Recorded" : "Corrected"} ${churchTime(e.at, zone)}`,
		average:
			e.average === null
				? "Average unchanged"
				: e.average.before === null || e.average.before === e.average.after
					? `Average ${scoreText(e.average.after)}`
					: `Average ${scoreText(e.average.before)} → ${scoreText(e.average.after)}`,
		changes: e.before
			? (FACTORS.filter((f) => e.after[f.key] !== undefined)
					.map((f) => `${f.label} ${e.before?.[f.key] ?? "–"} → ${e.after[f.key]}`)
					.join(" · ") || "Scores unchanged") + (e.notesChanged ? " · notes corrected" : "")
			: null,
		notes: n === lastNotes ? (log.notes === null ? "Notes removed" : `Notes now read: ${log.notes}`) : null,
		reason: e.reason,
		by:
			e.actor.kind === "former_account"
				? "By someone who no longer has a seat"
				: `By ${e.actor.name ?? "an Owner or Admin"}`,
	}));
}

export const WINDOWS = ["all", "upcoming", "past", "held"] as const;
export type Window = (typeof WINDOWS)[number];
export const WINDOW_LABEL: Record<Window, string> = { all: "All", upcoming: "Upcoming", past: "Past", held: "Held" };
const PAGE_SIZE = 24;

export type MeetingsQuery = { window: Window; type: MeetingType | null; status: MeetingStatus | null; page: number };
export const DEFAULT_QUERY: MeetingsQuery = { window: "all", type: null, status: null, page: 1 };

const pick = <T extends string>(all: readonly T[], raw: string[]): T | null => {
	const [only] = raw;
	return raw.length === 1 ? (all.find((value) => value === only) ?? null) : null;
};

export function parseQuery(params: URLSearchParams): MeetingsQuery {
	const page = Number(params.get("page"));
	return {
		window: pick(WINDOWS, params.getAll("when")) ?? "all",
		type: pick(TYPES, params.getAll("type")),
		status: pick(STATUSES, params.getAll("status")),
		page: Number.isInteger(page) && page >= 1 && page <= 100_000 ? page : 1,
	};
}

export function querySearch(q: MeetingsQuery): string {
	const p = new URLSearchParams();
	if (q.window !== "all") p.set("when", q.window);
	if (q.type) p.set("type", q.type);
	if (q.status) p.set("status", q.status);
	if (q.page > 1) p.set("page", String(q.page));
	const s = p.toString();
	return s ? `?${s}` : "";
}

export function listRequest(q: MeetingsQuery) {
	return {
		window: q.window === "held" ? "all" : q.window,
		types: q.type ? [q.type] : [],
		statuses: q.status ? [q.status] : [],
		heldOnly: q.window === "held" || q.status === "completed",
		page: q.page,
		limit: PAGE_SIZE,
	};
}

export const NEXT_REQUEST = {
	window: "upcoming",
	statuses: ["planning", "ready", "in_progress"],
	limit: 1,
} as const satisfies { window: Window; statuses: readonly MeetingStatus[]; limit: number };

export const isFiltered = (q: MeetingsQuery) => q.window !== "all" || q.type !== null || q.status !== null;
export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

export function whenText(m: { startsAt: string; zone: string }, thisYear?: number): string {
	return churchTime(m.startsAt, m.zone, thisYear);
}

export function untilText(m: { localDate: string; zone: string }, now: string): string {
	const days = daysBetween(churchDay(now, m.zone), m.localDate);
	if (days <= 0) return "today";
	if (days === 1) return "tomorrow";
	if (days < 14) return `in ${days} days`;
	return `in ${Math.round(days / 7)} weeks`;
}

export function rsvpCounts(guests: readonly Pick<Guest, "rsvp" | "presence">[]) {
	const out: Record<Rsvp, number> = { confirmed: 0, declined: 0, pending: 0 };
	for (const g of guests) {
		const bucket = rsvpBucket(g);
		if (bucket) out[bucket]++;
	}
	return out;
}

export function problemText(code: string): string {
	switch (code) {
		case "conflict":
			return "Someone else changed this while you were working. The latest version is shown now. Check it and try again.";
		case "conflict_kept":
			return "Someone else changed this while you were working. The form now shows their version with your changes on top. Check it and save again.";
		case "evaluation_changed":
			return "Someone else saved this evaluation after you opened it, so yours is not saved yet. The form shows their version with your changes on top, and each score that differs says what is saved now. Check it and save again.";
		case "conflict_unloaded":
			return "Someone else changed this while you were working, and the latest version did not load. Close this and reload the page before you try again.";
		case "invalid_input":
			return "Some details are not valid. Check them and try again.";
		case "invalid_subject":
			return "That person cannot be chosen here. They may have been retired or merged.";
		case "owner_ineligible":
			return "That person cannot own follow-up calls now. They need a seat and a core group, launch team or leader stage. Choose someone else.";
		case "venue_archived":
			return "That place is archived. Restore it in Places, or choose another one.";
		case "team_unavailable":
			return "That ministry is archived or no longer here. Choose another ministry, or restore it in Ministries.";
		case "wrong_meeting_type":
			return "This kind of meeting does not have that.";
		case "status_transition":
			return "The meeting cannot move to that status from where it is now.";
		case "practice_cancelled":
			return "A cancelled practice can't be corrected. Nothing changed.";
		case "nonexistent_local_time":
			return "That time does not exist on that day, because the clocks spring forward. Choose another time.";
		case "ambiguous_local_time":
			return "That time happens twice on that day, because the clocks fall back. Choose which one you mean.";
		case "required_write_failed":
			return "The server could not save this. Nothing changed. Try again in a moment.";
		case "unavailable":
			return "This is not available any more. It may have been deleted, or your seat may have changed. Reload the page.";
		default:
			return "You cannot make this change. Your seat may have changed. Reload the page.";
	}
}
