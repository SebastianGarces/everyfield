import { churchClock, churchDay, dayText, instant, type Outcome as Shared } from "@everyfield/contracts/common";
import {
	CARE_AREAS,
	noteOf,
	supportOf,
	type CareAnswers,
	type CareArea,
	type CareError,
	type CareLevel,
	type CarePage,
	type CareWeek,
	type CareWriteResult,
} from "@everyfield/contracts/intelligence";
import { nextMonday } from "../../components/time.ts";

export type Outcome<T> = Shared<T, CareError["code"], { error: CareError }>;

export const AREA: Record<CareArea, { title: string; question: string; short: string }> = {
	spiritual: { title: "Spiritually", question: "How is your own walk with God?", short: "Spiritual" },
	family: { title: "Marriage and family", question: "How are things at home?", short: "Family" },
	financial: { title: "Financially", question: "How are your personal finances?", short: "Finances" },
	pace: { title: "Pace", question: "Is your pace of life sustainable?", short: "Pace" },
};
export const LEVEL_LABEL: Record<CareLevel, string> = {
	steady: "Steady",
	strained: "Strained",
	struggling: "Struggling",
};

export function thisWeekOf(page: CarePage): CareWeek {
	const [thisWeek] = page.weeks;
	if (!thisWeek) throw new Error("The check-in page has no weeks");
	return thisWeek;
}
export type Draft = { answers: Partial<CareAnswers>; note: string };
export const draftOf = (week: CareWeek | null): Draft =>
	week?.answer ? { answers: { ...week.answer.answers }, note: week.answer.note ?? "" } : { answers: {}, note: "" };
export const missingAreas = (draft: Draft) => CARE_AREAS.filter((a) => !draft.answers[a]);
export const complete = (draft: Draft): draft is { answers: CareAnswers; note: string } =>
	missingAreas(draft).length === 0;

export function submitLabel(week: CareWeek, correcting: boolean) {
	if (correcting) return "Save correction";
	return week.id !== null && week.answer !== null ? "Save changes" : "Save check-in";
}

export const weekStartIn = (asOf: string, zone: string) =>
	new Date(Date.parse(nextMonday(asOf, zone)) - 7 * 86_400_000).toISOString().slice(0, 10);
export const savedAt = (at: string, zone: string) =>
	`${dayText(churchDay(at, zone), { year: "never" })}, ${churchClock(at, zone)}`;
const dayIn = (instant: string, zone: string) => {
	const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, month: "short", day: "numeric" }).formatToParts(
		new Date(instant),
	);
	return `${parts.find((p) => p.type === "month")?.value} ${parts.find((p) => p.type === "day")?.value}`;
};

type CareRevision = CareWeek["revisions"][number];
const corrected = (week: CareWeek) => week.revisions.some((r) => r.kind === "correction");
const changesOf = (before: CareRevision, after: CareRevision) => {
	const areas = CARE_AREAS.filter((a) => before.answers[a] !== after.answers[a]).map(
		(a) => `${AREA[a].short}: ${LEVEL_LABEL[before.answers[a]]} → ${LEVEL_LABEL[after.answers[a]]}`,
	);
	return before.note === after.note ? areas : [...areas, "Note changed"];
};

export function savedTime(week: CareWeek): string | null {
	if (!week.answer) return null;
	if (!corrected(week)) return week.answer.answeredAt;
	return week.revisions.filter((r) => r.kind === "save").at(-1)?.recordedAt ?? week.answer.answeredAt;
}

export type HistoryEntry = { revision: number; title: string; who: "You"; when: string; changes: string[] };
export function historyOf(week: CareWeek, zone: string): HistoryEntry[] {
	if (!corrected(week)) return [];
	const start = week.revisions.findLastIndex((r) => r.kind === "save");
	return week.revisions.slice(Math.max(start, 0)).map((r, i, list) => {
		const before = list[i - 1];
		return {
			revision: r.revision,
			title: r.kind === "save" ? "Saved" : "Correction",
			who: "You",
			when: savedAt(r.recordedAt, zone),
			changes: r.kind === "correction" && before ? changesOf(before, r) : [],
		};
	});
}

export function weekNote(week: CareWeek, zone: string): { text: string; tone: "plain" | "amber" } | null {
	if (week.current) return { text: "this week", tone: "plain" };
	if (!week.answer) return { text: "Skipped", tone: "plain" };
	const corrections = week.revisions.filter((r) => r.kind === "correction");
	const last = week.revisions.at(-1),
		before = week.revisions.at(-2);
	if (last?.kind !== "correction" || !before) return null;
	if (corrections.length > 1)
		return { text: `Corrected ${corrections.length} times · last ${dayIn(last.recordedAt, zone)}`, tone: "amber" };
	const changed = CARE_AREAS.filter((a) => before.answers[a] !== last.answers[a]).map(
		(a) => `${AREA[a].short} was ${LEVEL_LABEL[before.answers[a]]}`,
	);
	const what = changed.length
		? changed.slice(0, 2).join(", ") + (changed.length > 2 ? " and more" : "")
		: "Note changed";
	return { text: `Corrected ${dayIn(last.recordedAt, zone)} · ${what}`, tone: "amber" };
}

export function withAnswer(page: CarePage, week: CareWeek, answers: CareAnswers, note: string, at: string): CarePage {
	const answeredAt = instant.parse(at);
	const answer = { answers, note: noteOf(note), revision: (week.answer?.revision ?? 0) + 1, answeredAt };
	return { ...page, weeks: page.weeks.map((w) => (w.ordinal === week.ordinal ? { ...w, answer } : w)) };
}
export function withResult(page: CarePage, result: CareWriteResult): CarePage {
	return {
		...page,
		revision: result.revision,
		weeks: page.weeks.map((w) => (w.ordinal === result.week.ordinal ? result.week : w)),
	};
}

export function refusalText(error: CareError | null): string {
	switch (error?.code) {
		case "revision_conflict":
			return "Your check-in changed in another window or in Settings. Load the latest version, then save again.";
		case "personal_timezone_confirmation_required":
			return "Choose your time zone in Settings first, so your week starts on your own Monday.";
		case "invalid_input":
			return "Choose an answer for each of the four areas. A note can have up to 2,000 characters.";
		case "not_found":
			return "That week is not in your check-ins.";
		case "access_denied":
			return "Your seat no longer includes a check-in. Only an Owner or Admin of a church plant has one.";
		case "idempotency_conflict":
			return "This save was sent twice with different answers. Save again.";
		default:
			return "Everyfield could not be reached, so this may not have saved. Your answers are still here. Save again.";
	}
}

type SupportNote = { current: boolean; title: string; body: string };
export function supportNote(weeks: readonly CareWeek[]): SupportNote | null {
	const s = supportOf(weeks);
	if (s.question && s.text && s.endsOn) {
		const areas = CARE_AREAS.filter((a) => s.streaks[a] >= 3).map((a) => AREA[a].short);
		const named = areas.length > 1 ? `${areas.slice(0, -1).join(", ")} and ${areas.at(-1)}` : areas[0];
		return {
			current: true,
			title: s.text,
			body: `Your own check-ins show Strained or Struggling for ${named} three weeks or more in a row, through the week of ${dayText(s.endsOn, { year: "never" })}. Only you see this.`,
		};
	}
	if (s.historicalEndsOn)
		return {
			current: false,
			title: "An earlier run of hard weeks",
			body: `Your check-ins had three or more Strained or Struggling weeks in a row, ending the week of ${dayText(s.historicalEndsOn, { year: "never" })}.`,
		};
	return null;
}
