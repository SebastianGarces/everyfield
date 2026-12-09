import { z } from "zod";
import { defineSafeError, recordId, type Reply } from "../common/values.ts";
import { instant, localDate } from "../common/time.ts";
import { criterionKey, phaseNumber } from "../phases/index.ts";
import type { SignalKey } from "./signals.ts";

const factValue = z.union([z.number(), z.string(), z.boolean(), z.array(z.number()), z.null()]);
export const evidenceFact = z.strictObject({ key: z.string(), label: z.string(), value: factValue });
export type EvidenceFact = z.infer<typeof evidenceFact>;

export const LENSES = [
	{
		key: "vision",
		label: "Vision Casting",
		facts: ["vision"],
		attestations: [],
		headline: ["vision.daysSince", "vision.lastHeldOn"],
	},
	{
		key: "ownership",
		label: "Shared Ownership",
		facts: ["followUps"],
		attestations: [],
		headline: ["followUps.onTime", "followUps.measured"],
	},
	{
		key: "critical_mass",
		label: "Critical Mass",
		facts: ["committedAdults", "growth"],
		attestations: [],
		headline: ["committedAdults.atLeast", "growth.daysSince", "growth.current"],
	},
	{
		key: "cohesion",
		label: "Core Group Cohesion",
		facts: ["cohesion"],
		attestations: [],
		headline: ["cohesion.disengaged", "cohesion.committed"],
	},
	{
		key: "prayer",
		label: "Prayer",
		facts: [],
		attestations: ["prayer_rhythm_established", "prayer_in_gatherings"],
		headline: [],
	},
	{
		key: "generosity",
		label: "Generosity & Financial Readiness",
		facts: [],
		attestations: ["core_group_giving", "financial_base_established"],
		headline: [],
	},
	{
		key: "leadership",
		label: "Emerging Leadership",
		facts: ["coverage"],
		attestations: ["prayer_leader_assigned"],
		headline: ["coverage.filled", "coverage.people", "coverage.prayerLeader"],
	},
	{
		key: "training",
		label: "Comprehensive Training",
		facts: ["training"],
		attestations: [],
		headline: ["training.complete", "training.total"],
	},
] as const satisfies readonly {
	key: string;
	label: string;
	facts: readonly string[];
	attestations: readonly SignalKey[];
	headline: readonly string[];
}[];
export const lensKey = z.enum(LENSES.map((l) => l.key) as [LensKey, ...LensKey[]]);
export type LensKey = (typeof LENSES)[number]["key"];

export function lensOfKey(key: string): LensKey | null {
	const [group, signal] = key.split(".");
	for (const l of LENSES) {
		const keys: readonly string[] = group === "attestations" ? l.attestations : l.facts;
		if (keys.includes((group === "attestations" ? signal : group) ?? "")) return l.key;
	}
	return null;
}

export const lensTile = z.strictObject({
	key: lensKey,
	label: z.string(),
	quality: z.enum(["measured", "attested", "unknown"]),
	standing: z.enum(["attention", "watch", "noted", "strength", "not_raised", "insufficient"]),
	evidence: z.array(evidenceFact).max(3),
	attestations: z.array(
		z.strictObject({
			key: z.string(),
			label: z.string(),
			answered: z.boolean(),
			asOf: localDate.nullable(),
			needsRenewing: z.boolean(),
		}),
	),
	points: z.array(z.int().min(0)),
});
export type LensTile = z.infer<typeof lensTile>;

export const CRITERION_EVIDENCE: Partial<Record<z.infer<typeof criterionKey>, readonly string[]>> = {
	values_documented: ["attestations.values_documented", "attestations.values_documented.asOf"],
	committed_adults: ["committedAdults.atLeast", "committedAdults.count", "committedAdults.needsClassifying"],
	growth_trajectory: ["growth.daysSince", "growth.lastAcquiredOn"],
	financial_base: ["attestations.financial_base_established", "attestations.financial_base_established.asOf"],
	all_team_leaders: ["coverage.filled", "coverage.slots", "coverage.people"],
	launch_date_set: ["launch.targetOn"],
	training_complete: ["training.complete", "training.total"],
	systems_tested: ["attestations.systems_tested", "attestations.systems_tested.asOf"],
	launch_window: ["launch.daysToLaunch"],
	first_service_complete: ["firstService.milestone", "firstService.heldOn"],
	coach_assigned: ["readiness.relationship", "readiness.relationship.asOf"],
	worship_leader: ["readiness.worship_agreement", "readiness.worship_agreement.asOf"],
	geographic_area: ["readiness.community", "readiness.community.asOf"],
};

export const assessedCriterion = z.strictObject({
	key: criterionKey,
	label: z.string(),
	status: z.enum(["met", "not_met", "unknown", "not_tracked"]),
	evidence: z.array(evidenceFact),
});
export type AssessedCriterion = z.infer<typeof assessedCriterion>;

export const concern = z.strictObject({
	id: z.string().regex(/^[0-9a-f-]{36}:\d+$/),
	ordinal: z.int().min(0),
	severity: z.enum(["medium", "high"]),
	lens: lensKey.nullable(),
	evidence: z.array(evidenceFact),
});
export type Concern = z.infer<typeof concern>;
export const concernId = (runId: string, ordinal: number) => `${runId}:${ordinal}`;

export const FEEDBACK_COMMENT_MAX = 1000;
export const feedbackRating = z.enum(["useful", "not_useful"]);
export type FeedbackRating = z.infer<typeof feedbackRating>;
export const ownFeedback = z.strictObject({
	ordinal: z.int().min(0),
	rating: feedbackRating,
	comment: z.string().nullable(),
	recordedAt: instant,
});
export type OwnFeedback = z.infer<typeof ownFeedback>;
export const OWN_FEEDBACK_MAX = 60;
export const ratedFinding = ownFeedback.extend({ runId: recordId, measuredOn: localDate, title: z.string() });
export const ratedFindings = z.strictObject({
	timeZone: z.string(),
	findings: z.array(ratedFinding).max(OWN_FEEDBACK_MAX),
});
export const readOwnFeedbackRequest = z.strictObject({});
export const submitFeedbackRequest = z.strictObject({
	runId: recordId,
	ordinal: z.int().min(0).max(5),
	rating: feedbackRating,
	comment: z.string().max(FEEDBACK_COMMENT_MAX),
});
export const feedbackReceipt = z.strictObject({ outcome: z.enum(["saved", "unchanged"]), feedback: ownFeedback });
export type FeedbackReceipt = z.infer<typeof feedbackReceipt>;

export const markSeenRequest = z.strictObject({ runId: recordId });
export const seenReceipt = z.strictObject({ outcome: z.enum(["recorded", "already_seen"]) });
export type SeenReceipt = z.infer<typeof seenReceipt>;

export const releaseRequest = z.strictObject({
	plantId: recordId,
	assessmentId: recordId,
	releaseCause: z.literal("elapsed_72_hours"),
	requestKey: recordId,
});
export const releaseReceipt = z.strictObject({
	runId: recordId,
	releasedAt: instant,
	cause: z.enum(["opened", "elapsed_72_hours"]),
});
type ReleaseReceipt = z.infer<typeof releaseReceipt>;
export const releaseError = z.discriminatedUnion("code", [
	defineSafeError("invalid_input", {}, "never"),
	defineSafeError("not_found", {}, "never"),
	defineSafeError("not_due", {}, "refresh"),
]);
export type ReleaseReply = Reply<ReleaseReceipt, z.infer<typeof releaseError>>;

export const TREND_FACTS = [
	{ key: "committedAdults.known", label: "Committed adults known" },
	{ key: "growth.current", label: "New adults in the last 28 days" },
	{ key: "vision.daysSince", label: "Days since the last Vision meeting" },
	{ key: "followUps.onTime", label: "Follow-ups done within 48 hours" },
	{ key: "coverage.filled", label: "Ministry responsibilities filled (of 8)" },
	{ key: "training.complete", label: "Required training completed" },
] as const;
export const trendValue = z.discriminatedUnion("state", [
	z.strictObject({ state: z.literal("measured"), value: z.number() }),
	z.strictObject({ state: z.literal("unknown") }),
	z.strictObject({ state: z.literal("not_measured") }),
]);
export type TrendValue = z.infer<typeof trendValue>;
export const TREND_RUNS = 12;
export const ALERT_FAMILIES = [
	"critical_mass",
	"vision",
	"ownership",
	"cohesion",
	"leadership",
	"training",
] as const satisfies readonly LensKey[];
export type AlertFamily = (typeof ALERT_FAMILIES)[number];
export const ALERT_EVIDENCE: Record<AlertFamily, readonly string[]> = {
	critical_mass: ["growth.daysSince"],
	vision: ["vision.daysSince"],
	ownership: ["followUps.onTime", "followUps.measured"],
	cohesion: ["cohesion.disengaged", "cohesion.committed"],
	leadership: ["coverage.filled", "coverage.slots"],
	training: ["training.complete", "training.total"],
};
export const ALERT_LABEL: Record<AlertFamily, Record<"high" | "medium", string>> = {
	critical_mass: { high: "Growth has stalled", medium: "Growth has slowed" },
	vision: { high: "Vision meetings have lapsed", medium: "A Vision meeting is overdue" },
	ownership: { high: "Follow-ups are running late", medium: "Follow-ups are running late" },
	cohesion: { high: "Committed people have stopped attending", medium: "Committed people have stopped attending" },
	leadership: {
		high: "Ministry responsibilities are not all filled",
		medium: "Ministry responsibilities are not all filled",
	},
	training: { high: "Required training is not complete", medium: "Required training is not complete" },
};
export const trendAlert = z.strictObject({
	family: z.enum(ALERT_FAMILIES),
	severity: z.enum(["high", "medium"]),
	evidence: z.array(evidenceFact).min(1),
	runId: recordId,
	asOf: instant,
	sourceRevision: z.string(),
	formulaVersion: z.string(),
});
export type TrendAlert = z.infer<typeof trendAlert>;
export const runAlerts = z.discriminatedUnion("state", [
	z.strictObject({ state: z.literal("recorded"), alerts: z.array(trendAlert).max(ALERT_FAMILIES.length) }),
	z.strictObject({ state: z.literal("not_recorded") }),
]);
export type RunAlerts = z.infer<typeof runAlerts>;
export const trendRun = z.strictObject({
	runId: recordId,
	asOf: instant,
	measuredOn: localDate,
	phase: phaseNumber,
	formulaVersion: z.string(),
	values: z.array(trendValue).length(TREND_FACTS.length),
	rates: z.strictObject({
		followUpWithin48Hours: z.number().min(0).max(1).nullable(),
		actualContact: z.number().min(0).max(1).nullable(),
	}),
	alerts: runAlerts,
});
export const assessmentHistory = z.strictObject({ runs: z.array(trendRun).max(TREND_RUNS) });
export type AssessmentHistory = z.infer<typeof assessmentHistory>;
export const readAssessmentHistoryRequest = z.strictObject({});

const focusSeverity = z.enum(["info", "low", "medium", "high", "critical"]);
const focusPoint = z.strictObject({ title: z.string(), severity: focusSeverity, lenses: z.array(lensKey) });
const drilldownItem = z.strictObject({
	lens: lensKey,
	label: z.string(),
	severity: z.enum(["medium", "high"]),
	evidence: z.array(evidenceFact),
});
export type DrilldownItem = z.infer<typeof drilldownItem>;
export const focusView = z.strictObject({
	runId: recordId,
	primary: focusPoint,
	supplements: z.tuple([focusPoint, focusPoint]),
	positives: z.array(focusPoint),
	drilldown: z.array(drilldownItem),
});
export type FocusView = z.infer<typeof focusView>;
export const focusReply = z.strictObject({ focus: focusView.nullable() });
export const readFocusRequest = z.strictObject({});
