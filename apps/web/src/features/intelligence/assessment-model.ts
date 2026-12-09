import { counted, dayText, localDate, type Outcome } from "@everyfield/contracts/common";
import {
	ALERT_LABEL,
	coldStartTitle,
	type AlertFamily,
	type AssessedCriterion,
	type Assessment,
	type AssessmentError,
	type LensTile,
	type NewestRun,
	type OwnerFailure,
	type TrendAlert,
	type TrendValue,
} from "@everyfield/contracts/intelligence";
import { phaseText } from "../phases/model.ts";

export type ActionOutcome<T> =
	Outcome<T, AssessmentError["code"], { error: AssessmentError }> | { status: "signed_out" };

export function launchDistanceText(daysToLaunch: number): string {
	if (daysToLaunch === 0) return "on the launch date";
	return `${counted(Math.abs(daysToLaunch), "day")} ${daysToLaunch > 0 ? "before" : "after"} the launch date`;
}

type Status = "positive" | "measured" | "attention" | "risk" | "unknown";

const FACT_SOURCE: Record<string, string> = {
	committedAdults: "Counted from your People records",
	growth: "Counted from your People records",
	vision: "Counted from your Meetings records",
	cohesion: "Counted from your People and Meetings records",
	followUps: "Counted from your follow-up tasks and recorded contacts",
	coverage: "Counted from your ministry teams",
	training: "Counted from your training records",
	humanRecords: "Counted from the interviews and 4 C's recorded in People",
	launch: "Taken from your Launch records",
	firstService: "Taken from your Launch records",
	attestations: "Taken from the answers saved in Plant Intelligence",
	readiness: "Taken from the answers saved in Plant Intelligence",
};
export function factSourceText(key: string, measuredOn: string): string {
	const area = key.split(".")[0] ?? "";
	const source = Object.hasOwn(FACT_SOURCE, area) ? FACT_SOURCE[area] : "Counted from your church's records";
	return `${source} as of ${dayText(measuredOn)}.`;
}

export function factText(value: string | number | boolean | number[] | null): string {
	if (value === null) return "Unknown";
	if (typeof value === "boolean") return value ? "Yes" : "No";
	if (Array.isArray(value)) return value.length ? value.join(", ") : "None";
	if (typeof value === "number") return String(value);
	if (localDate.safeParse(value).success) return dayText(value, { weekday: "short" });
	const words = value.replaceAll("_", " ");
	return words.charAt(0).toUpperCase() + words.slice(1);
}

export const QUALITY: Record<LensTile["quality"], { label: string; note: string }> = {
	measured: { label: "Measured", note: "Counted from your records in Everyfield." },
	attested: { label: "Attested", note: "Answered by an Owner or Admin. Nothing here is counted yet." },
	unknown: { label: "Unknown", note: "No evidence yet. Unknown is not the same as weak." },
};
export const STANDING: Record<LensTile["standing"], { label: string; status: Status }> = {
	attention: { label: "Attention", status: "risk" },
	watch: { label: "Watch", status: "attention" },
	noted: { label: "Noted", status: "measured" },
	strength: { label: "Strength", status: "positive" },
	not_raised: { label: "Not raised", status: "unknown" },
	insufficient: { label: "Not enough evidence", status: "unknown" },
};
export const CRITERION: Record<AssessedCriterion["status"], { label: string; status: Status }> = {
	met: { label: "Met", status: "positive" },
	not_met: { label: "Not met", status: "attention" },
	unknown: { label: "Unknown", status: "unknown" },
	not_tracked: { label: "Not tracked", status: "unknown" },
};
export const SEVERITY_LABEL: Record<Assessment["focus"]["severity"], string> = {
	critical: "Urgent",
	high: "Urgent",
	medium: "Watch",
	low: "Worth knowing",
	info: "Going well",
};

const STOPPED: Record<OwnerFailure, string> = {
	model_service: "the model service it relies on was unavailable",
	output_check: "its draft did not pass Everyfield's output checks",
	saving: "it could not be saved",
	time_limit: "it ran past its time limit",
};
export const stoppedText = (newest: NewestRun | null) =>
	newest?.cause ? `It stopped because ${STOPPED[newest.cause]}.` : null;

export function firstAssessmentText(newest: NewestRun | null, phase: number) {
	if (newest?.state === "failed" || newest?.state === "needs_review") return coldStartTitle(newest);
	return {
		title: `Your first ${phaseText(phase)} assessment is on its way`,
		body: "Everyfield is preparing it in the background from your records. It shows here when it is ready.",
	};
}

export function newestText(newest: NewestRun | null, hasCurrent: boolean): string | null {
	if (!newest) return null;
	const kept = hasCurrent ? " The assessment below is still the latest complete one." : "";
	const stopped = newest.cause ? ` ${stoppedText(newest)}` : "";
	switch (newest.state) {
		case "preparing":
			return `A new assessment is being prepared.${kept}`;
		case "deferred":
			return `A new assessment is waiting for the assessment service and will try again shortly.${kept}`;
		case "failed":
			return `The newest assessment couldn't be finished.${stopped} Everyfield will try again.${kept}`;
		case "needs_review":
			return `The newest assessments couldn't be finished, so the Everyfield team is looking at them.${stopped}${kept}`;
	}
}

export function refreshProblem(outcome: ActionOutcome<unknown>): string | null {
	switch (outcome.status) {
		case "ok":
			return null;
		case "signed_out":
			return "You're signed out, so nothing was requested. Sign in and try again.";
		case "refused":
			return "You can't request a new assessment for this church. Only its Owners and Admins can.";
		default:
			return "We couldn't request a new assessment. The assessment below is unchanged. Try again in a moment.";
	}
}

type Reading = (n: (key: string) => string) => string;
const ALERT_READING: Record<AlertFamily, Reading> = {
	critical_mass: (n) => `${n("growth.daysSince")} days since the newest committed adult`,
	vision: (n) => `${n("vision.daysSince")} days since the last Vision meeting`,
	ownership: (n) => `${n("followUps.onTime")} of ${n("followUps.measured")} follow-ups done within 48 hours`,
	cohesion: (n) =>
		`${n("cohesion.disengaged")} of ${n("cohesion.committed")} committed people with no recent attendance`,
	leadership: (n) => `${n("coverage.filled")} of ${n("coverage.slots")} ministry responsibilities filled`,
	training: (n) => `${n("training.complete")} of ${n("training.total")} required trainings completed`,
};
export const ALERT_STANDING: Record<TrendAlert["severity"], { label: string; status: Status }> = {
	high: STANDING.attention,
	medium: STANDING.watch,
};
export function alertText(alert: TrendAlert) {
	const value = (key: string) => factText(alert.evidence.find((e) => e.key === key)?.value ?? null);
	return { label: ALERT_LABEL[alert.family][alert.severity], reading: ALERT_READING[alert.family](value) };
}
export const alertSourceText = (measuredOn: string, alert: TrendAlert) =>
	`From the assessment measured ${dayText(measuredOn)}, formula ${alert.formulaVersion}.`;

export const trendText = (v: TrendValue) =>
	v.state === "measured" ? String(v.value) : v.state === "unknown" ? "Unknown" : "Not measured";

export function deltaText(delta: Assessment["delta"]): string {
	if (!delta) return "This is your church's first complete assessment, so there is nothing earlier to compare with.";
	const since = dayText(delta.previousMeasuredOn);
	return delta.changed.length
		? `${counted(delta.changed.length, "measured fact")} changed since the assessment of ${since}.`
		: `No measured fact changed since the assessment of ${since}.`;
}
