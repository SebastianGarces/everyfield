import { counted, countWord, dayText } from "@everyfield/contracts/common";
import { SOURCE_KEYS } from "@everyfield/contracts/intelligence";
import type {
	Cohesion,
	CommittedAdults,
	FollowUps,
	Growth,
	PlantFacts,
	Training,
	VisionRhythm,
} from "@everyfield/contracts/intelligence";
import type { Status } from "@everyfield/ui/display";
import { SOURCE_LABEL } from "../people/model.ts";

export type Verdict = { status: Status; label: string };
const UNKNOWN: Verdict = { status: "unknown", label: "Unknown" };

const knownDay = (date: string | null, what: string) => {
	if (date === null) throw new RangeError(`${what} has no date`);
	return dayText(date);
};

export const adultsVerdict = (a: CommittedAdults): Verdict =>
	a.status === "met"
		? { status: "positive", label: "Met" }
		: a.status === "not_met"
			? { status: "attention", label: "Not met" }
			: UNKNOWN;
export const adultsValue = (a: CommittedAdults) => (a.exact !== null ? String(a.exact) : "Unknown");
export function adultsDetail(a: CommittedAdults): string {
	if (a.exact === null)
		return `At least ${counted(a.known, "committed adult")}. ${counted(a.needsClassifying.length, "person needs", "people need")} an adult or child classification before the count is known.`;
	return `${counted(a.exact, "committed adult")}, each counted once across core group and launch team.`;
}
export const childrenNote = (a: CommittedAdults) =>
	a.children
		? `${counted(a.children, "child", "children")} with a commitment ${countWord(a.children, "is", "are")} not counted.`
		: null;
export const KIND_LABEL = { core_group: "Core group", launch_team: "Launch team" } as const;

export const GROWTH_LABEL: Record<Growth["status"], Verdict> = {
	on_track: { status: "positive", label: "On track" },
	slowed: { status: "attention", label: "Momentum has slowed" },
	stalled: { status: "risk", label: "Growth has stalled" },
	unknown: UNKNOWN,
};
export const growthValue = (g: Growth) => (g.daysSince === null ? "Unknown" : counted(g.daysSince, "day"));
export function growthDetail(g: Growth): string {
	const windows = `${counted(g.current, "new adult")} in the last 28 days${g.currentWithdrawn ? ` (${g.currentWithdrawn} since withdrew, still counted as new)` : ""}, ${g.prior} in the 28 days before.`;
	if (g.reason === "no_acquisition") return "No committed adult has a commitment date yet.";
	if (g.reason === "unclassified_newer")
		return `Someone who signed more recently has no adult or child classification, so the growth clock cannot be read. ${windows}`;
	return `Since the newest first-time committed adult signed on ${knownDay(g.lastAcquiredOn, "The newest acquisition")}. ${windows}`;
}

export const VISION_LABEL: Record<VisionRhythm["status"], Verdict> = {
	on_target: { status: "positive", label: "Within 14 days" },
	over_target: { status: "measured", label: "Past the 14-day target" },
	watch: { status: "attention", label: "Past the 21-day mark" },
	direct: { status: "risk", label: "Past the 28-day mark" },
	unknown: UNKNOWN,
};
export const visionValue = (v: VisionRhythm) => (v.daysSince === null ? "Unknown" : counted(v.daysSince, "day"));
export function visionDetail(v: VisionRhythm): string {
	if (v.reason === "no_attendance") return "No attendance is recorded yet, so the Vision rhythm cannot be measured.";
	const next = v.nextScheduledOn ? ` Next scheduled ${dayText(v.nextScheduledOn)}; it counts once it is held.` : "";
	if (v.reason === "no_vision_meeting") return `No Vision meeting has been held with attendance yet.${next}`;
	const seen = v.lastAttendance.length === 2 ? ` ${v.lastAttendance[1]} then ${v.lastAttendance[0]} attended.` : "";
	return `Since the last completed Vision meeting on ${knownDay(v.lastHeldOn, "The last Vision meeting")}.${seen}${next}`;
}

export const COHESION_LABEL: Record<Cohesion["status"], Verdict> = {
	steady: { status: "positive", label: "Steady" },
	flagged: { status: "attention", label: "Worth a look" },
	unknown: UNKNOWN,
};
export const cohesionValue = (c: Cohesion) =>
	c.status === "unknown" ? "Unknown" : `${c.disengaged.length} of ${c.committed}`;
export const cohesionDetail = (c: Cohesion) =>
	c.status === "unknown"
		? "No attendance is recorded yet, so cohesion cannot be measured."
		: "Committed people who attended in the 28 days before last but not in the last 28 days.";

export const followUpsValue = (f: FollowUps) =>
	f.status === "unknown" ? "Unknown" : `${f.onTime} of ${f.measured} on time`;
export function followUpsDetail(f: FollowUps): string {
	const parts = [
		f.status === "unknown"
			? "No meeting follow-up is old enough to measure yet."
			: "Completed within 48 hours of the meeting.",
	];
	if (f.noLongerNeeded)
		parts.push(
			`${f.noLongerNeeded} left out because ${countWord(f.noLongerNeeded, "it was", "they were")} no longer needed.`,
		);
	if (f.pending) parts.push(`${f.pending} still inside the 48 hours.`);
	if (f.unmeasured) parts.push(`${f.unmeasured} could not be measured.`);
	return parts.join(" ");
}
export const contactLine = (f: FollowUps) =>
	`Recorded contact: ${counted(f.contacted, "follow-up")}. A ticked task is not contact.`;

export const coverageValue = (c: PlantFacts["coverage"]) =>
	`${c.filled} of ${c.slots} filled, ${counted(c.people, "person", "people")}`;

export const trainingVerdict = (t: Training): Verdict =>
	t.status === "met"
		? { status: "positive", label: "Complete" }
		: t.status === "not_met"
			? { status: "attention", label: "Not complete" }
			: UNKNOWN;
export const trainingValue = (t: Training) => (t.status === "unknown" ? "Unknown" : `${t.complete} of ${t.total}`);
export const trainingDetail = (t: Training) =>
	t.status === "unknown"
		? "No one is assigned to a required training program yet."
		: "People who completed each required program they are assigned to.";

export const presenceLine = (count: number, latestOn: string | null, noun: string) =>
	count === 0
		? `No ${noun} recorded.`
		: `${counted(count, noun)} recorded, latest ${knownDay(latestOn, `The latest ${noun}`)}.`;

type Sources = NonNullable<PlantFacts["sources"]>;
export const sourceRows = (s: Sources) =>
	SOURCE_KEYS.flatMap((key) =>
		key === "unknown" || !s.counts[key] ? [] : [{ key, label: SOURCE_LABEL[key], count: s.counts[key] }],
	);
export const sourcesValue = (s: Sources) => counted(s.total, "person", "people");
export function sourcesDetail(s: Sources): string {
	if (s.total === 0) return "No one is on your people list yet.";
	const unknown = s.counts.unknown ?? 0;
	return `Unknown: ${unknown}. That is no source recorded, or Other with no detail.`;
}

type Contact = NonNullable<PlantFacts["contact"]>;
export function contactCounts(c: Contact) {
	const recent = c.people.filter((p) => p.recent === true).length;
	const older = c.people.filter((p) => p.recent === false).length;
	const none = c.people.filter((p) => p.lastContactedAt === null).length;
	return { recent, older, none, unclear: c.people.length - recent - older - none, total: c.people.length };
}
export const contactValue = (c: Contact) =>
	c.people.length ? `${contactCounts(c).recent} of ${c.people.length}` : "No one yet";
export function contactDetail(c: Contact): string[] {
	const n = contactCounts(c);
	if (n.total === 0) return ["No one has an active commitment yet, so there is no contact to measure."];
	const lines = [
		`Of ${counted(n.total, "committed person", "committed people")}: ${n.recent} contacted in the last ${counted(c.recentDays, "day")}, ${n.older} longer ago, ${n.none} with no contact on record.`,
	];
	if (n.unclear)
		lines.push(
			`${n.unclear} with a contact dated later than this reading ${countWord(n.unclear, "is", "are")} not counted.`,
		);
	return lines;
}

type Ownership = NonNullable<PlantFacts["ownership"]>;
export const ownershipValue = (o: Ownership) => {
	const all = o.owned.length + o.unowned.length;
	return all ? `${o.owned.length} of ${all} owned` : "None open";
};
export function ownershipDetail(o: Ownership): string[] {
	const all = o.owned.length + o.unowned.length;
	if (all === 0) return ["No follow-up is open right now."];
	return [
		`${o.owned.length} owned, ${o.unowned.length} with no owner. ${counted(o.owners, "person", "people")} ${countWord(o.owners, "owns", "own")} at least one.`,
		`${counted(o.staleUnownedPeople, "person has", "people have")} an overdue follow-up with no owner.`,
	];
}
