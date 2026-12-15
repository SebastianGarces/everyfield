import { counted, dayText, lost, type Lost } from "@everyfield/contracts/common";
import {
	countdown,
	type Countdown,
	type DebriefProblem,
	type EvidenceStatus,
	type GatheringProblem,
	type HistoryEntry,
	type LaunchError,
	type Milestone,
	type NoteProblem,
	type OutcomeField,
	type OutcomeProblem,
	type Plan,
	type SummaryProblem,
} from "@everyfield/contracts/launch";
import type { Outcome as Shared } from "@everyfield/contracts/common";
import { READ_FAILED } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

export type Outcome<T> = Shared<T, LaunchError["code"], { error: LaunchError }>;

export async function sent<R extends { status: string }>(call: () => Promise<R>): Promise<R | Lost> {
	try {
		return await call();
	} catch {
		return lost;
	}
}

export const instantDate = (instant: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric", year: "numeric" }).format(
		new Date(instant),
	);

export type Shown = { kind: Countdown["kind"]; badge: string; tone: "positive" | "attention" | "risk" | "unknown" };
export function shownOf(plan: Plan): Shown {
	if (plan.path.kind === "milestone")
		return plan.path.reached
			? { kind: "completed", badge: "Reached", tone: "positive" }
			: { kind: "none", badge: "Not reached", tone: "unknown" };
	const c = countdown(plan.launch, plan.today);
	switch (c.kind) {
		case "none":
			return { kind: c.kind, badge: "No date", tone: "unknown" };
		case "implausible":
			return { kind: c.kind, badge: "Check date", tone: "attention" };
		case "postponed":
			return { kind: c.kind, badge: "Postponed", tone: "attention" };
		case "overdue":
			return { kind: c.kind, badge: "Overdue", tone: "risk" };
		case "completed":
			return { kind: c.kind, badge: "Launched", tone: "positive" };
		default:
			return { kind: c.kind, badge: "Scheduled", tone: "positive" };
	}
}

export const milestoneDone = (m: Milestone) => Boolean(m.completion && !m.needsReview);
export const milestonesDone = (plan: Pick<Plan, "milestones">) => plan.milestones.filter(milestoneDone).length;

export const isOpen = (status: Milestone["tasks"][number]["status"]) =>
	status !== "complete" && status !== "no_longer_needed";
export const progressOf = (m: Pick<Milestone, "tasks">) => ({
	done: m.tasks.filter((t) => t.status === "complete").length,
	total: m.tasks.length,
});
export const tasksText = ({ done, total }: { done: number; total: number }) => `${done} of ${counted(total, "task")}`;

export const NOTE_MESSAGE: Record<NoteProblem, string> = {
	empty: "Write a short reason. It stays in the Launch history.",
	too_long: "Keep the reason to 2,000 characters or fewer.",
};

export const OUTCOME_MESSAGE: Record<OutcomeProblem, string> = {
	date_in_future: "Launch Sunday can't be recorded for a date after today.",
	count_out_of_range: "Counts are whole numbers from 0 to 1,000,000. Leave one empty if you didn't count.",
	note_too_long: "Keep the note to 10,000 characters or fewer.",
};
export const GATHERING_MESSAGE: Record<GatheringProblem, string> = {
	invalid_date: "Choose the day it was reached.",
	date_in_future: "It can't be recorded for a date after today.",
	note_too_long: "Keep the note to 2,000 characters or fewer.",
};
const goalText = (n: number | null) => (n === null ? "none" : counted(n, "person", "people"));
export const GOAL_MESSAGE = "Enter a whole number from 1 to 10,000.";
export const offerLabel = (name: string, organization: string | null) =>
	organization ? `${name} (chosen by ${organization})` : name;
export const DEBRIEF_MESSAGE: Record<DebriefProblem, string> = {
	guest_answer_needed: "Answer the guest question to submit. Everything else can stay as short as you like.",
	guest_count_needed: "Say how many guests aren't entered by name yet.",
	count_out_of_range: "Use a whole number from 1 to 1,000,000.",
	too_long: "Keep each answer to 10,000 characters or fewer.",
};
export const SUMMARY_MESSAGE: Record<SummaryProblem, string> = {
	empty: "Write the summary before you publish it.",
	too_long: "Keep the summary to 4,000 characters or fewer.",
};

export function parseCount(raw: string): { ok: true; value: number | null } | { ok: false } {
	const t = raw.trim();
	if (!t) return { ok: true, value: null };
	if (!/^\d+$/.test(t)) return { ok: false };
	return { ok: true, value: Number(t) };
}
export const countText = (n: number | null) => (n === null ? "Not recorded" : n.toLocaleString("en-US"));

export const EVIDENCE_TEXT: Record<EvidenceStatus, { label: string; tone: "positive" | "risk" | "unknown" }> = {
	met: { label: "Met", tone: "positive" },
	not_met: { label: "Not met", tone: "risk" },
	unknown: { label: "Unknown", tone: "unknown" },
};

const FIELD_LABEL: Record<OutcomeField, string> = {
	actualDate: "Date held",
	attendance: "Attendance",
	decisions: "Decisions",
	note: "Note",
};
export function historyText(e: HistoryEntry, today: string): { title: string; lines: string[] } {
	const c = e.change;
	const day = (d: string | null) => (d ? dayText(d, { year: Number(today.slice(0, 4)) }) : "no date");
	switch (c.kind) {
		case "date":
			return {
				title: {
					scheduled: "Launch Sunday set",
					moved: "Launch Sunday moved",
					postponed: "Launch Sunday postponed",
					rescheduled: "Launch Sunday set again",
				}[c.event],
				lines: [
					c.event === "postponed"
						? `Was ${day(c.from)}`
						: c.from
							? `${day(c.from)} → ${day(c.to)}`
							: `Set to ${day(c.to)}`,
					...(c.reason ? [`Reason: ${c.reason}`] : []),
				],
			};
		case "milestone":
			return { title: c.event === "completed" ? "Milestone completed" : "Milestone reopened", lines: [c.title] };
		case "outcome":
			return {
				title: c.event === "recorded" ? "Launch Sunday recorded" : "Launch Sunday corrected",
				lines: [
					...c.changes.map((x) =>
						x.field === "note"
							? c.event === "recorded"
								? "Note added"
								: "Note changed"
							: c.event === "recorded"
								? `${FIELD_LABEL[x.field]}: ${historyValue(x.field, x.after, today)}`
								: `${FIELD_LABEL[x.field]}: ${historyValue(x.field, x.before, today)} → ${historyValue(x.field, x.after, today)}`,
					),
					...(c.reason ? [`Reason: ${c.reason}`] : []),
				],
			};
		case "guest":
			return { title: "Guest named", lines: [`${c.name ?? "A guest"}${c.added ? " · added to People" : ""}`] };
		case "guest_correction":
			return {
				title: c.event === "voided" ? "Guest removed from the list" : "Guest corrected",
				lines: [
					c.event === "voided" ? (c.from ?? "A guest") : `${c.from ?? "A guest"} → ${c.to ?? "A guest"}`,
					`Guests named: ${c.countBefore} → ${c.countAfter}`,
				],
			};
		case "debrief":
			return {
				title: c.event === "submitted" ? "Debrief submitted" : "Debrief corrected",
				lines: [`Version ${c.version}`],
			};
		case "summary":
			return { title: "Summary published", lines: [`Version ${c.version}`] };
		case "path":
			return c.to === "milestone"
				? {
						title: "Milestone chosen instead of Launch Sunday",
						lines: [offerLabel(c.milestone ?? "A milestone", c.organization)],
					}
				: {
						title: "Launch Sunday chosen again",
						lines: c.milestone ? [`Was ${offerLabel(c.milestone, c.organization)}`] : [],
					};
		case "gathering":
			return {
				title: { recorded: `${c.name} reached`, corrected: `${c.name} corrected`, cleared: `${c.name} record cleared` }[
					c.event
				],
				lines: [
					c.event === "recorded"
						? `Reached ${day(c.to)}`
						: c.event === "corrected"
							? `Reached: ${day(c.from)} → ${day(c.to)}`
							: `Was reached ${day(c.from)}`,
					...(c.noteChanged
						? [c.event === "recorded" ? "Note added" : c.event === "cleared" ? "Note removed" : "Note changed"]
						: []),
					...(c.reason ? [`Reason: ${c.reason}`] : []),
				],
			};
		case "team_goal":
			return c.from === null
				? { title: "Launch-team goal set", lines: [`Goal: ${goalText(c.to)}`] }
				: c.to === null
					? { title: "Launch-team goal cleared", lines: [`Was ${goalText(c.from)}`] }
					: { title: "Launch-team goal changed", lines: [`${goalText(c.from)} → ${goalText(c.to)}`] };
	}
}
function historyValue(field: OutcomeField, v: string | number | null, today: string) {
	if (v === null) return "Not recorded";
	return field === "actualDate" ? dayText(String(v), { year: Number(today.slice(0, 4)) }) : String(v);
}
export const actorText = (e: Pick<HistoryEntry, "actor">) => e.actor?.displayName || "A former account";

const NOT_READY_MESSAGE: Record<Extract<LaunchError, { code: "not_ready" }>["details"]["needs"], string> = {
	launch_sunday:
		"Launch Sunday can be recorded once it is scheduled and its planned date has come. Reload the page to see it now.",
	outcome: "Record Launch Sunday first. Reload the page to see it now.",
	debrief: "Submit the debrief first. Reload the page to see it now.",
};

export function refusalMessage(outcome: Exclude<Outcome<unknown>, { status: "ok" }> | ReadFailure): string {
	if (outcome.status === "failed") return READ_FAILED;
	if (outcome.status === "lost")
		return "Everyfield's answer did not come back, so this may not have saved. Try again: the same change will not apply twice.";
	const error = outcome.error;
	switch (error.code) {
		case "invalid_reason":
			return NOTE_MESSAGE[error.details.problem];
		case "conflict":
			return "Someone changed the Launch plan while you were looking. Reload the page to see it now.";
		case "stale_review":
			return "The tasks changed since you opened this milestone. Review them and complete it again.";
		case "access_denied":
			return "Only an Owner or Admin can change the Launch plan. Your seat may have changed.";
		case "invalid_outcome":
			return OUTCOME_MESSAGE[error.details.problem];
		case "invalid_debrief":
			return DEBRIEF_MESSAGE[error.details.problem];
		case "invalid_summary":
			return SUMMARY_MESSAGE[error.details.problem];
		case "not_ready":
			return NOT_READY_MESSAGE[error.details.needs];
		case "already_guest":
			return "That Person is already named as a Launch Sunday guest.";
		case "derived_evidence_only":
			return "This milestone follows the submitted debrief. It can't be checked off by hand.";
		case "invalid_gathering":
			return GATHERING_MESSAGE[error.details.problem];
		case "gathering_unavailable":
			return "That milestone is no longer offered to your church. Reload the page to see what is offered now.";
		case "gathering_reached":
			return "Clear the reached record first. It stays in the Launch history.";
		case "invalid_goal":
			return GOAL_MESSAGE;
		default:
			return "Nothing changed. Reload the page and try again.";
	}
}

export function requestKeys(fresh: () => string) {
	const keys = new Map<string, string>();
	return {
		keyFor(intent: readonly unknown[]) {
			const id = JSON.stringify(intent);
			const known = keys.get(id);
			if (known !== undefined) return known;
			const key = fresh();
			keys.set(id, key);
			return key;
		},
		settle(intent: readonly unknown[]) {
			keys.delete(JSON.stringify(intent));
		},
	};
}
