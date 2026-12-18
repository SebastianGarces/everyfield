import { addDays, daysBetween, instant, type Clock, type Instant } from "@everyfield/contracts/common";
import { measure } from "@everyfield/contracts/followups";
import * as c from "@everyfield/contracts/intelligence";
import { evidenceOf } from "@everyfield/contracts/launch";
import type { CriterionKey, CriterionStatus } from "@everyfield/contracts/phases";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import { createHash } from "node:crypto";
import "server-only";
import { z } from "zod";
import { liveRead, type RequestActor } from "../access/session.ts";
import { plantViewer } from "../documents/access.ts";
import { effectiveAdult } from "../people/adult.ts";
import { commitmentOf } from "../people/commitments/lifecycle.ts";
import { compatible } from "../teams/training/reads.ts";
import { outcomeEvidence } from "../tasks/origin.ts";
import { eligibleOwner } from "../tasks/owner.ts";
import { foundationArticles } from "../onboarding/reading.ts";
import { heldMeeting } from "../meetings/rows.ts";
import { followUpTask, OPEN } from "../followups/index.ts";
import { defineRefusals, type Deny } from "../operations/refusals.ts";

const presence = z.strictObject({ count: z.int(), latestOn: z.string().nullable() });

export const factInputs = z.strictObject({
	zone: z.string(),
	phase: z.int(),
	people: z.array(
		z.strictObject({
			id: z.uuid(),
			name: z.string(),
			birth: z.string().nullable(),
			manual: z.enum(["adult", "child", "unknown"]).nullable(),
			cards: z.array(z.strictObject({ id: z.uuid(), kind: z.enum(["core_group", "launch_team"]), on: z.string() })),
			changes: z.array(
				z.strictObject({ id: z.uuid(), kind: z.enum(["withdrawn", "reactivated"]), on: z.string(), at: z.number() }),
			),
		}),
	),
	vision: z.array(z.strictObject({ on: z.string(), attended: z.int() })).max(2),
	nextVision: z.string().nullable(),
	anyAttendance: z.boolean(),
	attendance: z.array(z.strictObject({ personId: z.uuid(), on: z.array(z.string()) })),
	followUps: z.array(
		z.strictObject({
			originAt: instant,
			state: z.enum(["open", "complete", "no_longer_needed", "superseded"]),
			completion: instant.nullable(),
			contacted: z.boolean(),
			owned: z.boolean(),
		}),
	),
	roles: z.array(z.strictObject({ key: z.string(), id: z.uuid(), name: z.string() })),
	training: z.array(
		z.strictObject({
			id: z.uuid(),
			name: z.string(),
			people: z.array(z.strictObject({ personId: z.uuid(), complete: z.boolean() })),
		}),
	),
	attestations: z.array(
		z.strictObject({
			key: z.string(),
			kind: z.enum(["answered", "corrected", "retracted", "reaffirmed"]),
			answer: z.boolean().nullable(),
			asOf: z.string(),
		}),
	),
	interviews: presence,
	fourCs: presence,
	sources: z.array(z.strictObject({ source: z.enum(c.SOURCE_KEYS), count: z.int() })),
	tenures: z.array(
		z.strictObject({ personId: z.uuid(), from: z.string(), to: z.string().nullable(), leadership: z.boolean() }),
	),
	roster: z.array(z.strictObject({ personId: z.uuid(), on: z.string(), attended: z.boolean() })),
	candidates: z.array(
		z.strictObject({
			personId: z.uuid(),
			kind: z.enum(["answered", "corrected", "retracted", "reaffirmed"]),
			attended: z.boolean().nullable(),
			volunteered: z.boolean().nullable(),
			start: z.string().nullable(),
			end: z.string().nullable(),
		}),
	),
	contacts: z.array(z.strictObject({ personId: z.uuid(), at: instant })),
	tasks: z.array(z.strictObject({ id: z.uuid(), personId: z.uuid(), owners: z.array(z.uuid()), overdue: z.boolean() })),
	launch: z
		.strictObject({
			target: z.string().nullable(),
			actual: z.string().nullable(),
			attendance: z.int().nullable(),
			status: z.enum(["planning", "scheduled", "postponed", "completed"]),
			path: z.enum(["launch_sunday", "milestone"]),
			reachedOn: z.string().nullable(),
			reachedName: z.string().nullable(),
		})
		.nullable(),
	debrief: z
		.strictObject({
			submittedAt: instant,
			missingNames: z.enum(["yes", "no"]),
			missingCount: z.int().nullable(),
		})
		.nullable(),
	readiness: z
		.array(
			z.strictObject({
				key: c.readinessKey,
				kind: z.enum(["answered", "corrected", "retracted"]),
				asOf: z.string(),
				named: z.string().nullable(),
			}),
		)
		.min(1)
		.optional(),
});
export type FactInputs = z.infer<typeof factInputs>;

const DAY = 86_400_000;
const CANDIDATE_DAYS = 60;
const within = (date: string, from: string, to: string) => date >= from && date <= to;
type Named = { id: string; name: string };
const byName = (a: Named, b: Named) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
const max = (dates: string[]) => dates.reduce<string | null>((m, d) => (m === null || d > m ? d : m), null);
const firstOnOf = (people: Acquiring[], adult: Acquiring["adult"]["value"]) =>
	people.flatMap((p) => (p.adult.value === adult && p.firstOn ? [p.firstOn] : []));
const acquiredOn = <P extends { firstOn: string | null }>(p: P): p is P & { firstOn: string } => p.firstOn !== null;
const worshipCovered = (responsibilities: readonly { key: string; people: readonly unknown[] }[]) => {
	const [worship] = responsibilities;
	if (worship?.key !== "worship") throw new Error("the first ministry responsibility is not worship");
	return worship.people.length > 0;
};
const committedOn = (commitment: { effectiveOn: string | null }) => {
	if (commitment.effectiveOn === null) throw new Error("an active commitment has no date");
	return commitment.effectiveOn;
};

type Acquiring = { adult: { value: "adult" | "child" | "unknown" }; firstOn: string | null };
const acquiring = (p: FactInputs["people"][number], today: string) => {
	const signed = p.cards.filter((k) => k.on <= today);
	return {
		adult: effectiveAdult(p.birth, p.manual ?? "unknown", today),
		signed,
		firstOn: signed.map((k) => k.on).sort()[0] ?? null,
	};
};

function growthClock(
	people: Acquiring[],
	today: string,
): Pick<z.input<typeof c.growth>, "status" | "reason" | "lastAcquiredOn" | "daysSince"> {
	const last = max(firstOnOf(people, "adult"));
	const unresolved = max(firstOnOf(people, "unknown"));
	if (last === null)
		return {
			lastAcquiredOn: last,
			daysSince: null,
			status: "unknown",
			reason: unresolved ? "unclassified_newer" : "no_acquisition",
		};
	const daysSince = daysBetween(last, today);
	const clock = { lastAcquiredOn: last, daysSince };
	if (daysSince >= c.GROWTH_SLOWED_DAYS && unresolved !== null && unresolved > last)
		return { ...clock, status: "unknown", reason: "unclassified_newer" };
	if (daysSince < c.GROWTH_SLOWED_DAYS) return { ...clock, status: "on_track", reason: null };
	return { ...clock, status: daysSince < c.GROWTH_STALLED_DAYS ? "slowed" : "stalled", reason: null };
}

export function growthDays(people: FactInputs["people"], today: string): number | null {
	const clock = growthClock(
		people.map((p) => acquiring(p, today)),
		today,
	);
	return clock.status === "unknown" ? null : clock.daysSince;
}

function launchCountdown(l: FactInputs["launch"], today: string) {
	const scheduled = l && l.status === "scheduled" && !l.actual ? l.target : null;
	return {
		targetOn: scheduled,
		daysToLaunch: scheduled ? Math.round((Date.parse(scheduled) - Date.parse(today)) / DAY) : null,
	};
}

function firstServiceOf(l: FactInputs["launch"], today: string): z.input<typeof c.firstService> {
	const held = (on: string | null) => (on !== null && on <= today ? on : null);
	if (l?.path === "milestone") {
		const heldOn = held(l.reachedOn);
		return { path: "milestone", status: heldOn ? "met" : "unknown", milestone: heldOn ? l.reachedName : null, heldOn };
	}
	const heldOn = l?.status === "completed" ? held(l.actual) : null;
	return heldOn
		? { path: "launch_sunday", status: "met", heldOn, attendance: l?.attendance }
		: { path: "launch_sunday", status: "unknown", heldOn: null };
}

function debriefOf(d: FactInputs["debrief"]): z.input<typeof c.debriefFact> {
	if (!d) return { submitted: false, submittedAt: null, missingNames: null, missingCount: null };
	return {
		submitted: true,
		submittedAt: d.submittedAt,
		missingNames: d.missingNames === "yes",
		missingCount: d.missingCount,
	};
}

function debriefCriteria(d: FactInputs["debrief"]): Partial<Record<CriterionKey, CriterionStatus>> {
	const e = evidenceOf(d && { answers: d, submittedAt: d.submittedAt });
	return { guest_data_entered: e.guestNamesEntered.status, debrief_done: e.debriefDone.status };
}

const REPORT_INPUTS = ["sources", "tenures", "roster", "candidates", "contacts", "tasks"] as const;
function assessedInputs(inputs: FactInputs): Partial<FactInputs> {
	const assessed: Partial<FactInputs> = { ...inputs };
	for (const key of REPORT_INPUTS) delete assessed[key];
	return assessed;
}
const revisionOf = (inputs: FactInputs, phase = true) => {
	const assessed = assessedInputs(inputs);
	if (!phase) delete assessed.phase;
	return createHash("sha256").update(JSON.stringify(assessed)).digest("hex");
};

function revisionMatches(inputs: FactInputs, stored: string) {
	return revisionOf(inputs) === stored || revisionOf(inputs, false) === stored;
}

function attendanceRun(rows: FactInputs["roster"], today: string) {
	const missed = max(rows.filter((r) => !r.attended).map((r) => r.on));
	const start = rows
		.filter((r) => r.attended && (missed === null || r.on > missed))
		.map((r) => r.on)
		.sort()[0];
	return start === undefined ? null : daysBetween(start, today) + 1;
}

function volunteeringRun(rows: FactInputs["tenures"], today: string) {
	if (!rows.length) return null;
	const held = rows.filter((t) => t.from <= today);
	const earliest = (ts: typeof held) => ts.map((t) => t.from).sort()[0];
	const extend = (start: string): string => {
		const reach = addDays(start, -1);
		const before = earliest(held.filter((t) => t.from < start && (t.to === null || t.to >= reach)));
		return before === undefined ? start : extend(before);
	};
	const current = earliest(held.filter((t) => t.to === null || t.to >= today));
	return current === undefined ? 0 : daysBetween(extend(current), today) + 1;
}

function leadershipOf(
	inputs: FactInputs,
	active: { id: string; name: string }[],
	today: string,
): z.input<typeof c.leadership> {
	const people = active.map((p) => {
		const attendanceDays = attendanceRun(
			inputs.roster.filter((r) => r.personId === p.id),
			today,
		);
		const volunteeringDays = volunteeringRun(
			inputs.tenures.filter((t) => t.personId === p.id),
			today,
		);
		const status =
			attendanceDays === null || volunteeringDays === null
				? ("unknown" as const)
				: Math.min(attendanceDays, volunteeringDays) >= CANDIDATE_DAYS
					? ("candidate" as const)
					: ("not_yet" as const);
		return { person: { id: p.id, name: p.name }, attendanceDays, volunteeringDays, status };
	});
	const attested = new Set(
		inputs.candidates
			.filter(
				(a) =>
					a.kind !== "retracted" &&
					a.attended &&
					a.volunteered &&
					a.start !== null &&
					a.end !== null &&
					a.end <= today &&
					daysBetween(a.start, a.end) + 1 >= CANDIDATE_DAYS,
			)
			.map((a) => a.personId),
	);
	type Basis = z.input<typeof c.leadership>["candidates"][number]["basis"];
	const candidates = people.flatMap((p) => {
		const basis: Basis | null = p.status === "candidate" ? "records" : attested.has(p.person.id) ? "attestation" : null;
		return basis ? [{ person: p.person, basis }] : [];
	});
	return { windowDays: CANDIDATE_DAYS, candidates: candidates.sort((a, b) => byName(a.person, b.person)), people };
}

export function buildFacts(
	inputs: FactInputs,
	asOf: Instant,
	today: string,
	foundations: CriterionStatus = "unknown",
): c.PlantFacts {
	const windowStart = addDays(today, -(c.WINDOW_DAYS - 1));
	const priorStart = addDays(today, -(2 * c.WINDOW_DAYS - 1));
	const priorEnd = addDays(today, -c.WINDOW_DAYS);

	const people = inputs.people.map((p) => ({
		...p,
		...acquiring(p, today),
		commitment: commitmentOf({ cards: p.cards.map(({ id, on }) => ({ id, on })), changes: p.changes }),
	}));
	const active = people.filter((p) => p.commitment.state === "active");

	const counted = active.filter((p) => p.adult.value === "adult");
	const unclassified = active.filter((p) => p.adult.value === "unknown");
	const known = counted.length;
	const committedAdults: z.input<typeof c.committedAdults> = {
		status:
			known >= c.ADULT_TARGET
				? "met"
				: unclassified.length > 0 && known + unclassified.length >= c.ADULT_TARGET
					? "unknown"
					: "not_met",
		known,
		exact: unclassified.length ? null : known,
		needsClassifying: unclassified.map(({ id, name }) => ({ id, name })).sort(byName),
		evidence: counted
			.map((p) => ({
				person: { id: p.id, name: p.name },
				kinds: [...new Set((p.signed.length ? p.signed : p.cards).map((k) => k.kind))].sort(),
				committedSince: committedOn(p.commitment),
				adultFrom: p.adult.source === "birth_date" ? ("birth_date" as const) : ("recorded" as const),
			}))
			.sort((a, b) => byName(a.person, b.person)),
		children: active.filter((p) => p.adult.value === "child").length,
	};

	const acquired = people.filter((p) => p.adult.value === "adult").filter(acquiredOn);
	const inCurrent = acquired.filter((p) => within(p.firstOn, windowStart, today));
	const growth: z.input<typeof c.growth> = {
		...growthClock(people, today),
		current: inCurrent.length,
		prior: acquired.filter((p) => within(p.firstOn, priorStart, priorEnd)).length,
		currentWithdrawn: inCurrent.filter((p) => p.commitment.state !== "active").length,
		windowStart,
		priorStart,
	};

	const lastVision = inputs.vision[0] ?? null;
	const visionDays = lastVision ? daysBetween(lastVision.on, today) : null;
	const vision: z.input<typeof c.visionRhythm> = {
		status:
			visionDays === null || !inputs.anyAttendance
				? "unknown"
				: visionDays <= c.VISION_TARGET_DAYS
					? "on_target"
					: visionDays < c.VISION_WATCH_DAYS
						? "over_target"
						: visionDays < c.VISION_DIRECT_DAYS
							? "watch"
							: "direct",
		reason: !inputs.anyAttendance ? "no_attendance" : lastVision ? null : "no_vision_meeting",
		lastHeldOn: lastVision?.on ?? null,
		daysSince: visionDays,
		lastAttendance: inputs.vision.map((v) => v.attended),
		nextScheduledOn: inputs.nextVision,
	};

	const attendedOn = new Map(inputs.attendance.map((a) => [a.personId, a.on]));
	const disengaged = active
		.filter((p) => {
			const on = attendedOn.get(p.id) ?? [];
			return on.some((d) => within(d, priorStart, priorEnd)) && !on.some((d) => within(d, windowStart, today));
		})
		.map(({ id, name }) => ({ id, name }))
		.sort(byName);
	const ledOn = (id: string) =>
		inputs.tenures.some(
			(t) => t.personId === id && t.leadership && t.from <= priorEnd && (t.to === null || t.to >= priorStart),
		);
	const leaderDisengaged = disengaged.filter((p) => ledOn(p.id));
	const flagged = disengaged.length >= c.COHESION_MIN && disengaged.length >= c.COHESION_SHARE * active.length;
	const cohesion: z.input<typeof c.cohesion> = {
		status: !inputs.anyAttendance ? "unknown" : flagged ? "flagged" : "steady",
		reason: inputs.anyAttendance ? null : "no_attendance",
		disengaged,
		committed: active.length,
		ratio: inputs.anyAttendance && active.length ? disengaged.length / active.length : null,
		leaderDisengaged,
		voice: !inputs.anyAttendance
			? null
			: flagged && leaderDisengaged.length
				? "direct"
				: flagged || leaderDisengaged.length
					? "watch"
					: "steady",
	};

	const followUps = followUpFacts(inputs.followUps, asOf);
	const holders = (key: string) =>
		inputs.roles
			.filter((r) => r.key === key)
			.map(({ id, name }) => ({ id, name }))
			.filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
			.sort(byName);
	const responsibilities = c.MINISTRY_RESPONSIBILITIES.map(({ key, label }) => ({ key, label, people: holders(key) }));
	const filled = responsibilities.filter((r) => r.people.length).length;
	const coverage: z.input<typeof c.coverage> = {
		status: filled === c.MINISTRY_RESPONSIBILITIES.length ? "met" : "not_met",
		filled,
		slots: c.MINISTRY_RESPONSIBILITIES.length,
		people: new Set(responsibilities.flatMap((r) => r.people.map((p) => p.id))).size,
		responsibilities,
		prayerLeader: holders("prayer"),
	};

	const programs = inputs.training.map((g) => ({
		id: g.id,
		name: g.name,
		complete: g.people.filter((p) => p.complete).length,
		total: g.people.length,
	}));
	const complete = programs.reduce((n, g) => n + g.complete, 0);
	const total = programs.reduce((n, g) => n + g.total, 0);
	const training: z.input<typeof c.training> = {
		status: total === 0 ? "unknown" : complete === total ? "met" : "not_met",
		complete,
		total,
		programs,
	};

	const byKey = new Map(inputs.attestations.map((a) => [a.key, a]));
	const attestations = c.SIGNAL_KEYS.map((key) => {
		const row = byKey.get(key);
		if (!row)
			return {
				key,
				state: "unanswered",
				value: null,
				asOf: null,
				ageDays: null,
				renewal: { status: "unknown" },
			} as const;
		const answered = row.kind !== "retracted";
		const age = answered ? Math.max(0, daysBetween(row.asOf, today)) : null;
		return {
			key,
			state: answered ? ("answered" as const) : ("retracted" as const),
			value: answered ? (row.answer ? ("yes" as const) : ("not_yet" as const)) : null,
			asOf: row.asOf,
			ageDays: age,
			renewal: c.renewalOf(key, answered ? "answered" : "retracted", age),
		};
	});
	const answer = (key: c.SignalKey): CriterionStatus => {
		const a = attestations.find((x) => x.key === key);
		if (!a) throw new Error(`no attestation for ${key}`);
		return a.value === "yes" ? "met" : a.value === "not_yet" ? "not_met" : "unknown";
	};

	const readiness = inputs.readiness?.map((r) => ({
		key: r.key,
		state: r.kind === "retracted" ? ("retracted" as const) : ("answered" as const),
		asOf: r.asOf,
		named: r.named,
	}));
	const attested = (key: c.ReadinessKey) =>
		readiness?.some((r) => r.key === key && r.state === "answered" && r.named !== null) ?? false;

	const launch = launchCountdown(inputs.launch, today);
	const firstService = firstServiceOf(inputs.launch, today);
	const criteria: Partial<Record<CriterionKey, CriterionStatus>> = {
		committed_adults: committedAdults.status,
		growth_trajectory: growth.status === "unknown" ? "unknown" : growth.status === "stalled" ? "not_met" : "met",
		financial_base: answer("financial_base_established"),
		worship_leader: worshipCovered(coverage.responsibilities) || attested("worship_agreement") ? "met" : "unknown",
		all_team_leaders: coverage.status,
		training_complete: training.status,
		systems_tested: answer("systems_tested"),
		...c.launchCriteria(launch),
		first_service_complete: firstService.status,
		foundations_complete: foundations,
		...debriefCriteria(inputs.debrief),
		...(attested("relationship") ? { coach_assigned: "met" as const } : {}),
		...(attested("community") ? { geographic_area: "met" as const } : {}),
	};

	const sources: z.input<typeof c.sourceMix> = {
		cohort: "live_people",
		total: inputs.sources.reduce((n, x) => n + x.count, 0),
		counts: Object.fromEntries(inputs.sources.filter((x) => x.count > 0).map((x) => [x.source, x.count])),
	};
	const asOfMs = Date.parse(asOf);
	const lastContact = new Map(inputs.contacts.map((x) => [x.personId, x.at]));
	const contact: z.input<typeof c.contactFreshness> = {
		recentDays: c.CONTACT_RECENT_DAYS,
		people: active
			.map((p) => {
				const at = lastContact.get(p.id) ?? null;
				const age = at === null ? null : asOfMs - Date.parse(at);
				return {
					person: { id: p.id, name: p.name },
					lastContactedAt: at,
					recent: age === null || age < 0 ? null : age < c.CONTACT_RECENT_DAYS * DAY,
				};
			})
			.sort((a, b) => byName(a.person, b.person)),
	};
	const owned = inputs.tasks.filter((t) => t.owners.length > 0);
	const unowned = inputs.tasks.filter((t) => t.owners.length === 0);
	const ownership: z.input<typeof c.ownership> = {
		owners: new Set(owned.flatMap((t) => t.owners)).size,
		owned: owned.map((t) => t.id),
		unowned: unowned.map((t) => t.id),
		staleUnownedPeople: new Set(unowned.filter((t) => t.overdue).map((t) => t.personId)).size,
	};

	return c.plantFacts.parse({
		asOf,
		today,
		formulaVersion: c.FACTS_FORMULA_VERSION,
		sourceRevision: revisionOf(inputs),
		committedAdults,
		growth,
		vision,
		cohesion,
		followUps,
		coverage,
		training,
		attestations,
		humanRecords: { interviews: inputs.interviews, fourCs: inputs.fourCs },
		launch,
		firstService,
		sources,
		leadership: leadershipOf(inputs, active, today),
		contact,
		ownership,
		debrief: debriefOf(inputs.debrief),
		criteria,
		...(readiness ? { readiness } : {}),
	});
}

const iso = (value: SQL) => sql`to_char(${value} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const MANUAL = sql.join(
	c.SIGNAL_KEYS.map((k) => sql`${k}`),
	sql`,`,
);
const READINESS = sql.join(
	c.readinessKey.options.map((k) => sql`${k}`),
	sql`,`,
);

export const peopleJson = (
	plant: SQL,
) => sql`coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'birth',p.birth_date::text,
   'manual',p.adult_classification,
   'cards',(SELECT jsonb_agg(jsonb_build_object('id',k.id,'kind',k.kind,'on',k.signed_on::text) ORDER BY k.signed_on,k.id)
    FROM commitment k WHERE k.person_id=p.id AND k.plant_id=p.tenant_id AND k.voided_at IS NULL),
   'changes',coalesce((SELECT jsonb_agg(jsonb_build_object('id',g.id,'kind',g.kind,'on',g.effective_on::text,
    'at',extract(epoch FROM g.recorded_at)) ORDER BY g.effective_on,g.recorded_at,g.id)
    FROM commitment_change g WHERE g.person_id=p.id AND g.plant_id=p.tenant_id),'[]'::jsonb)) ORDER BY p.id)
  FROM person p WHERE p.tenant_id=${plant} AND p.state='live'
  AND EXISTS(SELECT FROM commitment k WHERE k.person_id=p.id AND k.plant_id=p.tenant_id AND k.voided_at IS NULL)),'[]'::jsonb)`;

export function followUpFacts(items: FactInputs["followUps"], asOf: Instant): z.input<typeof c.followUps> {
	const measures = items.map((f) =>
		measure({ originAt: f.originAt, state: f.state, completion: f.state === "complete" ? f.completion : null }, asOf),
	);
	const measured = measures.filter((m) => m.eligible).length;
	return {
		status: measured ? "measured" : "unknown",
		onTime: measures.filter((m) => m.success === true).length,
		measured,
		noLongerNeeded: measures.filter((m) => m.reason === "waived").length,
		pending: measures.filter((m) => m.reason === "immature").length,
		unmeasured: measures.filter((m) => !m.eligible && m.reason !== "waived" && m.reason !== "immature").length,
		contacted: items.filter((f) => f.contacted && f.state !== "superseded").length,
		total: items.length,
	};
}

export function followUpInputsSql(plant: SQL) {
	const evidence = outcomeEvidence(sql`e`, sql`o`);
	return sql`coalesce((SELECT jsonb_agg(jsonb_build_object('originAt',${iso(sql`o.origin_at`)},
   'state',CASE WHEN o.waived_at IS NOT NULL OR (t.deleted_at IS NULL AND t.status='no_longer_needed') THEN 'no_longer_needed'
    WHEN t.deleted_at IS NULL AND t.status='complete' THEN 'complete' ELSE 'open' END,
   'completion',(SELECT ${iso(sql`e.occurred_at`)} FROM contact_outcome e WHERE e.plant_id=o.plant_id AND ${evidence}
    AND e.voided_at IS NULL AND e.completes_task ORDER BY e.occurred_at,e.id LIMIT 1),
   'contacted',EXISTS(SELECT FROM contact_outcome e WHERE e.plant_id=o.plant_id AND ${evidence}
    AND e.voided_at IS NULL AND e.outcome='contacted'),
   'owned',t.deleted_at IS NULL AND EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id=t.id
    AND ${eligibleOwner(sql`ta.account_id`, sql`t.plant_id`)})) ORDER BY o.origin_at,o.id)
  FROM obligation o LEFT JOIN LATERAL (SELECT k.* FROM task k WHERE k.obligation_id=o.id AND k.plant_id=o.plant_id
   ORDER BY k.deleted_at NULLS FIRST,k.created_at DESC LIMIT 1) t ON true
  WHERE o.plant_id=${plant} AND o.kind='follow_up' AND o.superseded_at IS NULL),'[]'::jsonb)`;
}

function inputsSql() {
	const touched = (...subjects: SQL[]) => sql`EXISTS(SELECT FROM audit_event ev WHERE ev.tenant_id=x.plant
 AND ev.subject_id IN (${sql.join(subjects, sql`,`)}) AND ev.recorded_at>x.at)`;
	const held = (m: SQL) => sql`${m}.plant_id=x.plant AND (${heldMeeting(m, sql`x.at`)}
 OR (${heldMeeting(m, sql`x.until`)} AND ${touched(sql`${m}.id`)}))`;
	const heldOn = (m: SQL) => sql`(coalesce(${m}.actual_occurrence_at,${m}.starts_at) AT TIME ZONE x.zone)::date`;
	const attended = (m: SQL) =>
		sql`(SELECT count(*)::int FROM participation pa WHERE pa.meeting_id=${m}.id AND pa.plant_id=${m}.plant_id
 AND pa.removed_at IS NULL AND pa.presence='attended')`;

	return sql`jsonb_build_object(
 'zone',x.zone,
 'phase',(SELECT ph.phase FROM plant ph WHERE ph.id=x.plant),
 'people',${peopleJson(sql`x.plant`)},
 'vision',coalesce((SELECT jsonb_agg(jsonb_build_object('on',v.on_date::text,'attended',v.attended) ORDER BY v.at_ DESC,v.id)
  FROM (SELECT m.id,${heldOn(sql`m`)} AS on_date,coalesce(m.actual_occurrence_at,m.starts_at) AS at_,${attended(sql`m`)} AS attended
   FROM meeting m WHERE m.type='vision_meeting' AND ${held(sql`m`)} AND ${attended(sql`m`)}>0
   ORDER BY coalesce(m.actual_occurrence_at,m.starts_at) DESC,m.id LIMIT 2) v),'[]'::jsonb),
 'nextVision',(SELECT min(m.local_date)::text FROM meeting m WHERE m.plant_id=x.plant AND m.type='vision_meeting'
  AND m.status IN ('planning','ready') AND m.retired_at IS NULL AND m.starts_at>x.at),
 'anyAttendance',EXISTS(SELECT FROM meeting m JOIN participation pa ON pa.meeting_id=m.id AND pa.plant_id=m.plant_id
  AND pa.removed_at IS NULL AND pa.presence='attended' WHERE ${held(sql`m`)}),
 'attendance',coalesce((SELECT jsonb_agg(jsonb_build_object('personId',q.person_id,'on',q.days) ORDER BY q.person_id) FROM (
  SELECT pa.person_id,jsonb_agg(DISTINCT ${heldOn(sql`m`)}::text ORDER BY ${heldOn(sql`m`)}::text) AS days
  FROM meeting m JOIN participation pa ON pa.meeting_id=m.id AND pa.plant_id=m.plant_id AND pa.removed_at IS NULL
   AND pa.presence='attended'
  WHERE ${held(sql`m`)} AND ${heldOn(sql`m`)}>=x.today-${2 * c.WINDOW_DAYS - 1}::int
  GROUP BY pa.person_id) q),'[]'::jsonb),
 'followUps',${followUpInputsSql(sql`x.plant`)},
 'roles',coalesce((SELECT jsonb_agg(jsonb_build_object('key',r.responsibility_key,'id',p.id,'name',p.display_name)
   ORDER BY r.responsibility_key,p.id,r.id)
  FROM team_role r JOIN team tm ON tm.id=r.team_id AND tm.plant_id=r.plant_id AND tm.archived_at IS NULL
  JOIN team_tenure tn ON tn.role_id=r.id AND tn.plant_id=r.plant_id AND tn.ended_on IS NULL
   AND (tn.started_on<=x.today OR (tn.started_on<=x.until_day AND ${touched(sql`tn.id`, sql`tm.id`)}))
  JOIN person p ON p.id=tn.person_id AND p.tenant_id=r.plant_id AND p.state='live'
  WHERE r.plant_id=x.plant AND r.retired_at IS NULL AND r.responsibility_key IS NOT NULL),'[]'::jsonb),
 'training',coalesce((SELECT jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'people',
   (SELECT coalesce(jsonb_agg(jsonb_build_object('personId',a.person_id,'complete',coalesce(${compatible},false))
    ORDER BY a.person_id),'[]'::jsonb) FROM training_assignment a
    JOIN person p ON p.id=a.person_id AND p.tenant_id=a.plant_id AND p.state='live'
    WHERE a.program_id=g.id AND a.plant_id=g.plant_id AND a.state='active')) ORDER BY g.name,g.id)
  FROM training_program g WHERE g.plant_id=x.plant AND g.required AND g.archived_at IS NULL),'[]'::jsonb),
 'attestations',coalesce((SELECT jsonb_agg(jsonb_build_object('key',a.key,'kind',r.kind,'answer',r.answer,
   'asOf',r.as_of::text) ORDER BY a.key)
  FROM attestation a JOIN LATERAL (SELECT v.kind,v.answer,v.as_of FROM attestation_revision v WHERE v.attestation_id=a.id
   ORDER BY v.revision DESC LIMIT 1) r ON true
  WHERE a.plant_id=x.plant AND a.person_id IS NULL AND a.key IN (${MANUAL})),'[]'::jsonb),
 'interviews',(SELECT jsonb_build_object('count',count(*)::int,'latestOn',max(i.interviewed_on)::text)
  FROM interview i JOIN person p ON p.id=i.person_id AND p.tenant_id=i.plant_id AND p.state='live' WHERE i.plant_id=x.plant),
 'fourCs',(SELECT jsonb_build_object('count',count(*)::int,'latestOn',max(f.assessed_on)::text)
  FROM four_cs f JOIN person p ON p.id=f.person_id AND p.tenant_id=f.plant_id AND p.state='live' WHERE f.plant_id=x.plant),
 'sources',coalesce((SELECT jsonb_agg(jsonb_build_object('source',q.src,'count',q.n) ORDER BY q.src) FROM (
  SELECT CASE WHEN p.source='other' AND nullif(btrim(p.source_details),'') IS NULL THEN 'unknown' ELSE p.source END AS src,
   count(*)::int AS n FROM person p WHERE p.tenant_id=x.plant AND p.plant_id IS NOT NULL AND p.state='live' GROUP BY 1) q),'[]'::jsonb),
 'tenures',coalesce((SELECT jsonb_agg(jsonb_build_object('personId',tn.person_id,'from',tn.started_on::text,
   'to',tn.ended_on::text,'leadership',r.leadership) ORDER BY tn.person_id,tn.started_on,tn.id)
  FROM team_tenure tn JOIN team_role r ON r.id=tn.role_id AND r.plant_id=tn.plant_id
  JOIN person p ON p.id=tn.person_id AND p.tenant_id=tn.plant_id AND p.state='live'
  WHERE tn.plant_id=x.plant AND tn.started_on<=x.today),'[]'::jsonb),
 'roster',coalesce((SELECT jsonb_agg(jsonb_build_object('personId',q.person_id,'on',q.on_date,'attended',q.attended)
   ORDER BY q.person_id,q.on_date,q.attended) FROM (
  SELECT pa.person_id,${heldOn(sql`m`)}::text AS on_date,bool_or(pa.presence='attended') AS attended
  FROM meeting m JOIN participation pa ON pa.meeting_id=m.id AND pa.plant_id=m.plant_id AND pa.removed_at IS NULL
  WHERE ${held(sql`m`)} AND ${heldOn(sql`m`)}>x.today-${c.CANDIDATE_LOOKBACK_DAYS}::int
  GROUP BY pa.person_id,m.id,2) q),'[]'::jsonb),
 'candidates',coalesce((SELECT jsonb_agg(jsonb_build_object('personId',a.person_id,'kind',r.kind,
   'attended',r.attendance_continuous,'volunteered',r.volunteering_continuous,'start',r.period_start::text,
   'end',r.period_end::text) ORDER BY a.person_id)
  FROM attestation a JOIN LATERAL (SELECT v.* FROM attestation_revision v WHERE v.attestation_id=a.id
   ORDER BY v.revision DESC LIMIT 1) r ON true
  WHERE a.plant_id=x.plant AND a.key='leadership_candidate' AND a.person_id IS NOT NULL),'[]'::jsonb),
 'contacts',coalesce((SELECT jsonb_agg(jsonb_build_object('personId',q.person_id,'at',${iso(sql`q.at`)})
   ORDER BY q.person_id) FROM (SELECT e.person_id,max(e.occurred_at) AS at FROM contact_outcome e
   WHERE e.plant_id=x.plant AND e.voided_at IS NULL AND e.outcome='contacted' GROUP BY e.person_id) q),'[]'::jsonb),
 'tasks',coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'personId',t.person_id,
   'owners',(SELECT coalesce(jsonb_agg(DISTINCT ta.account_id),'[]'::jsonb) FROM task_assignee ta WHERE ta.task_id=t.id
    AND ${eligibleOwner(sql`ta.account_id`, sql`t.plant_id`)}),
   'overdue',CASE t.due_kind WHEN 'timed' THEN x.at>t.due_at
    WHEN 'date_only' THEN x.at>=((t.due_date+1)::timestamp AT TIME ZONE x.zone) ELSE false END) ORDER BY t.id)
  FROM task t JOIN person p ON p.id=t.person_id AND p.tenant_id=t.plant_id AND p.state='live'
  WHERE t.plant_id=x.plant AND ${followUpTask(sql`t`)} AND t.status IN ${OPEN}),'[]'::jsonb),
 'launch',(SELECT jsonb_build_object('target',l.target_date::text,'actual',l.actual_date::text,'attendance',l.attendance,'status',l.status,
  'path',l.gathering_path,'reachedOn',l.gathering_reached_on::text,'reachedName',l.gathering_reached_name)
  FROM launch l WHERE l.plant_id=x.plant),
 'debrief',(SELECT jsonb_build_object('submittedAt',${iso(sql`d.submitted_at`)},'missingNames',d.missing_names,
  'missingCount',d.missing_count) FROM launch_debrief d WHERE d.plant_id=x.plant AND d.submitted_at IS NOT NULL
  ORDER BY d.version DESC LIMIT 1)
 )||coalesce((SELECT jsonb_build_object('readiness',jsonb_agg(jsonb_build_object('key',a.key,'kind',r.kind,
   'asOf',r.as_of::text,'named',CASE WHEN a.key='worship_agreement'
    THEN (SELECT p.display_name FROM person p WHERE p.id=a.person_id AND p.tenant_id=a.plant_id AND p.state='live')
    ELSE r.detail END) ORDER BY a.key))
  FROM attestation a JOIN LATERAL (SELECT v.kind,v.as_of,v.detail FROM attestation_revision v WHERE v.attestation_id=a.id
   ORDER BY v.revision DESC LIMIT 1) r ON true
  WHERE a.plant_id=x.plant AND a.key IN (${READINESS}) HAVING count(*)>0),'{}'::jsonb)`;
}

const moment = (at: SQL, until: SQL) => sql`pl.id AS plant,pl.timezone AS zone,${at} AS at,${until} AS until,
  (${at} AT TIME ZONE pl.timezone)::date AS today,(${until} AT TIME ZONE pl.timezone)::date AS until_day`;
const gated = (plant: string, ok: SQL, at: SQL) => sql`WITH gate AS (SELECT ${ok} AS ok),
 x AS (SELECT ${moment(at, at)} FROM plant pl WHERE pl.id=${plant}::uuid AND (SELECT ok FROM gate))`;
const foundationsSql = sql`(SELECT EXISTS(SELECT FROM seat s WHERE s.plant_id=x.plant AND s.role<>'member'
 AND s.ended_at IS NULL AND s.accepted_at<=x.at AND (SELECT count(DISTINCT rd.article_id) FROM reading rd
  WHERE rd.account_id=s.account_id AND rd.article_id=ANY(${sql.param(foundationArticles)}::uuid[])
  AND rd.completed_at IS NOT NULL AND rd.completed_at<=x.at AND rd.observed_fraction>0.80)=${foundationArticles.length}))`;
const measured = () =>
	sql`(SELECT ok FROM gate) AS ok,x.today::text AS today,${iso(sql`x.at`)} AS at,${inputsSql()} AS inputs,
 ${foundationsSql} AS foundations`;

const statement = (plant: string, ok: SQL, at: SQL) =>
	sql`${gated(plant, ok, at)} SELECT ${measured()} FROM gate LEFT JOIN x ON true`;

const statementSinceRun = (plant: string, ok: SQL, at: SQL) => sql`${gated(plant, ok, at)},
 run AS (SELECT r.id,r.source_revision,r.as_of FROM assessment_run r JOIN x ON x.plant=r.plant_id
  WHERE r.outcome='published' AND r.formula_version=${c.FACTS_FORMULA_VERSION}
  ORDER BY r.available_at DESC,r.id DESC LIMIT 1),
 since AS (SELECT ${moment(sql`run.as_of`, sql`greatest(x.until,run.as_of)`)}
  FROM run CROSS JOIN x JOIN plant pl ON pl.id=x.plant)
 SELECT ${measured()},
 (SELECT jsonb_build_object('id',run.id,'revision',run.source_revision,
  'inputs',(SELECT ${inputsSql()} FROM since x)) FROM run) AS run
 FROM gate LEFT JOIN x ON true`;

const factsRow = z.object({
	ok: z.boolean().nullable(),
	today: z.string().nullable(),
	at: instant.nullable(),
	inputs: z.unknown(),
	foundations: z.boolean().nullable(),
});
const foundationsOf = (read: boolean | null): CriterionStatus => (read ? "met" : "not_met");
const sinceRunRow = factsRow.extend({
	run: z.object({ id: z.uuid(), revision: z.string(), inputs: z.unknown() }).nullable(),
});

const refusals = defineRefusals(c.factsError);
const deny: Deny<typeof c.factsError> = refusals.deny;

async function measureInputs(db: Pick<Database, "execute">, plant: string, at: string | null) {
	const when = at === null ? sql`statement_timestamp()` : sql`${instant.parse(at)}::timestamptz`;
	const { rows } = await db.execute(statement(plant, sql`true`, when));
	const r = factsRow.parse(rows[0]);
	if (!r.ok || !r.today || !r.at) return null;
	return { inputs: factInputs.parse(r.inputs), at: r.at, today: r.today, foundations: foundationsOf(r.foundations) };
}

export async function captureFacts(db: Pick<Database, "execute">, plant: string, at: string | null) {
	const m = await measureInputs(db, plant, at);
	return m && buildFacts(m.inputs, m.at, m.today, m.foundations);
}

export async function captureInputs(db: Pick<Database, "execute">, plant: string, at: string) {
	const m = await measureInputs(db, plant, at);
	return m && assessedInputs(m.inputs);
}

export function createFacts(config: { clock?: Clock } = {}) {
	const now = () =>
		config.clock ? sql`${new Date(config.clock.now()).toISOString()}::timestamptz` : sql`statement_timestamp()`;
	function viewerOf(authority: RequestActor, raw: unknown) {
		if (!c.readFactsRequest.safeParse(raw).success) deny("invalid_input");
		const viewer = plantViewer(authority);
		if (!viewer || viewer.access.role === "member") deny("access_denied");
		return { plant: viewer.plantId, ok: liveRead(viewer.access, true) };
	}
	function factsOf(r: z.infer<typeof factsRow>) {
		if (!r.ok || !r.today || !r.at) deny("access_denied");
		return buildFacts(factInputs.parse(r.inputs), r.at, r.today, foundationsOf(r.foundations));
	}
	return {
		async readFacts(
			db: Pick<Database, "execute">,
			authority: RequestActor,
			raw: unknown = {},
		): Promise<c.FactsReply<c.PlantFacts>> {
			return refusals.settle(async () => {
				const v = viewerOf(authority, raw);
				const { rows } = await db.execute(statement(v.plant, v.ok, now()));
				return factsOf(factsRow.parse(rows[0]));
			});
		},

		async readFactsSinceRun(
			db: Pick<Database, "execute">,
			authority: RequestActor,
			raw: unknown = {},
		): Promise<c.FactsReply<c.FactsSinceRun>> {
			return refusals.settle(async () => {
				const v = viewerOf(authority, raw);
				const { rows } = await db.execute(statementSinceRun(v.plant, v.ok, now()));
				const r = sinceRunRow.parse(rows[0]);
				const facts = factsOf(r);
				const { run } = r;
				const changed = run && !revisionMatches(factInputs.parse(run.inputs), run.revision);
				return { facts, outOfDateRunId: changed ? run.id : null };
			});
		},
	};
}
