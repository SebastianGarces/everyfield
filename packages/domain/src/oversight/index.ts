import { daysBetween, localDate, recordId, type Clock, type Owner } from "@everyfield/contracts/common";
import * as C from "@everyfield/contracts/oversight";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { logFailure } from "../log.ts";
import { z } from "zod";
import { liveAccess, liveRead, liveRows, type RequestActor } from "../access/session.ts";
import { organizationSeatContext } from "../access/organization-seat.ts";
import { createLaunchReader, offersTo } from "../launch/reads.ts";
import { linkActive, type Reader } from "../organizations/core.ts";
import { areaOf, latestGeography } from "../organizations/geography.ts";
import { staffingCounts, trainingCounts } from "./comparison.ts";
export { compareTeams, teamSharingKey } from "./comparison.ts";
import { guidedStepsBody, guidedStepsOf } from "./guided.ts";
import { launchJson, plantLaunchOf, preparationJson } from "./launch.ts";
import { released, releasedHealth, releasedJson, releasedOf } from "./released.ts";
export {
	placedIn,
	requestIntelligenceRefresh,
	readIntelligence,
	readPattern,
	submitIntelligenceFeedback,
	claimIntelligenceRefresh,
	runIntelligenceRefresh,
	runIntelligenceRefreshBatch,
	scheduleIntelligenceRefresh,
	NetworkProviderDeadline,
	NetworkRetrievalUnavailable,
	type RefreshConfig,
} from "./intelligence.ts";
export { activateNetworkReference, validateNetworkReference, writeNetworkReference } from "./reference.ts";
export { readLocationHistory } from "./locations.ts";

type Organization = Extract<Owner, { kind: "organization" }>;
function organizationOf(authority: RequestActor): Organization | null {
	return organizationSeatContext(authority)?.owner ?? null;
}
const live = (authority: RequestActor) => liveRead(liveAccess(authority));

const nowOf = (clock?: Clock) => (clock ? sql`${clock.now()}::timestamptz` : sql`clock_timestamp()`);

const directory = (org: SQL, where: SQL, now: SQL = nowOf()) => sql`SELECT p.id AS plant_id, p.name,
	CASE WHEN g.plant_id IS NULL THEN p.city ELSE g.city END AS city,
	CASE WHEN g.plant_id IS NULL THEN p.state_province ELSE g.state_province END AS state_province,
	CASE WHEN g.plant_id IS NULL THEN p.country ELSE g.country END AS country,
	ri.canonical_key AS region_key, k.shared_findings,
	CASE WHEN k.shared_findings THEN ${preparationJson(sql`p.id`, sql`k.share_ministry_teams`)} END AS preparation,
	CASE WHEN k.shared_findings THEN ${releasedJson(sql`p.id`, now)} END AS released,
	k.share_people, k.share_meetings, k.share_tasks, k.share_ministry_teams,
	p.phase, l.target_date::text AS launch_date, l.gathering_path,
	CASE WHEN go.id=${org} THEN go.name END AS chosen_by, go.gathering_milestone_name AS offered_name,
	coalesce(${offersTo("go", sql`p.id`)}, false) AS offered,
	CASE WHEN k.shared_findings THEN l.gathering_reached_on::text END AS reached_on,
	CASE WHEN k.shared_findings THEN l.gathering_reached_name END AS reached_name,
	(SELECT coalesce(json_agg(DISTINCT o.name), '[]'::json) FROM affiliation ps
		JOIN organization o ON o.id=ps.organization_id AND o.kind='sending_church'
		JOIN affiliation sn ON sn.sending_church_id=ps.organization_id AND sn.organization_id=${org} AND ${linkActive("sn")}
		WHERE ps.plant_id=p.id AND ${linkActive("ps")}) AS through,
	(SELECT CASE WHEN count(*)=1 THEN min(pe.display_name) END FROM onboarding_setup s
		JOIN team_role r ON r.id=(s.lead->'assignment'->>'roleId')::uuid AND r.plant_id=s.plant_id AND r.retired_at IS NULL
		JOIN team_tenure tn ON tn.role_id=r.id AND tn.plant_id=r.plant_id AND tn.ended_on IS NULL
		JOIN person pe ON pe.id=tn.person_id AND pe.plant_id=r.plant_id AND pe.state='live'
		WHERE s.plant_id=p.id AND s.lead->>'answer'='yes') AS lead_planter
	FROM affiliation k JOIN plant p ON p.id=k.plant_id LEFT JOIN launch l ON l.plant_id=p.id
	LEFT JOIN organization go ON go.id=l.gathering_organization_id AND l.gathering_path='milestone'
	LEFT JOIN LATERAL ${latestGeography(sql`p.id`)} g ON true
	LEFT JOIN reference_item ri ON ri.id=g.region_item_id AND ri.kind='geography_region'
	WHERE k.organization_id=${org} AND k.plant_id IS NOT NULL AND ${linkActive("k")} AND ${where}`;
const directoryRow = z.object({
	plant_id: z.string(),
	name: z.string(),
	city: z.string().nullable(),
	state_province: z.string().nullable(),
	country: z.string().nullable(),
	phase: z.number(),
	launch_date: localDate.nullable(),
	gathering_path: z.enum(["launch_sunday", "milestone"]).nullable(),
	chosen_by: z.string().nullable(),
	offered_name: z.string().nullable(),
	offered: z.boolean(),
	reached_on: localDate.nullable(),
	reached_name: z.string().nullable(),
	through: z.array(z.string()),
	lead_planter: z.string().nullable(),
	region_key: z.string().nullable(),
	shared_findings: z.boolean(),
	preparation: z.unknown().nullable(),
	released,
	share_people: z.boolean(),
	share_meetings: z.boolean(),
	share_tasks: z.boolean(),
	share_ministry_teams: z.boolean(),
});
type DirectoryRow = z.infer<typeof directoryRow>;

const assessmentOf = (r: DirectoryRow) =>
	releasedOf(
		r.shared_findings,
		{ people: r.share_people, meetings: r.share_meetings, tasks: r.share_tasks, ministry: r.share_ministry_teams },
		r.released,
	);

function pathOf(r: DirectoryRow): C.PlantPath {
	if (r.gathering_path !== "milestone") return { kind: "launch_sunday", date: r.launch_date };
	const progress: C.MilestoneProgress = !r.shared_findings
		? { status: "withheld" }
		: r.reached_on
			? { status: "reached", date: r.reached_on }
			: r.offered
				? { status: "not_reached" }
				: { status: "withdrawn" };
	const name = progress.status === "reached" ? r.reached_name : r.offered_name;
	return { kind: "milestone", name, chosenBy: r.chosen_by, progress };
}

function plantRow(r: DirectoryRow, assessment: C.ReleasedAssessment): C.PlantDirectoryRow {
	return C.plantDirectoryRow.parse({
		plantId: r.plant_id,
		name: r.name,
		city: r.city,
		stateProvince: r.state_province,
		country: r.country,
		phase: r.phase,
		path: pathOf(r),
		provenance: r.through.length ? { kind: "through", sendingChurches: [...r.through].sort() } : { kind: "direct" },
		leadPlanter: r.lead_planter,
		region: areaOf(r.region_key),
		health: C.healthOf(
			r.shared_findings,
			r.preparation ? C.preparation.parse(r.preparation) : null,
			releasedHealth(assessment),
		),
	});
}
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
const uuid = (id: string) => sql`${id}::uuid`;

const plantsJson = (plants: SQL) => sql`(SELECT coalesce(json_agg(d), '[]'::json) FROM (${plants}) d)`;
const coreGroup = z.object({ plant_id: z.string(), total: z.int(), members: z.int() });

async function directoryPeople(db: Reader, authority: RequestActor, org: SQL, ids: string[]) {
	try {
		const rows = await liveRows(
			db,
			live(authority),
			sql`SELECT k.plant_id, count(pe.id)::int AS total,
				count(*) FILTER (WHERE pe.stage='core_group')::int AS members
			FROM affiliation k LEFT JOIN person pe ON pe.plant_id=k.plant_id AND pe.state='live'
			WHERE k.organization_id=${org} AND k.share_people AND ${linkActive("k")}
				AND k.plant_id=ANY(${sql.param(ids)}::uuid[]) GROUP BY k.plant_id`,
		);
		if (!rows) return null;
		return new Map(
			rows.map((raw) => {
				const r = coreGroup.parse(raw);
				const people: C.BulkPlant["people"] = r.total
					? { status: "shared", counts: { core_group: r.members } }
					: { status: "empty" };
				return [r.plant_id, people] as const;
			}),
		);
	} catch (error) {
		logFailure({ component: "oversight", outcome: "section_failed", section: "people" }, error);
		return null;
	}
}

async function plantList(db: Reader, authority: RequestActor, org: SQL, raw: unknown) {
	const entries = z.array(directoryRow).parse(raw);
	const people = await directoryPeople(
		db,
		authority,
		org,
		entries.filter((r) => r.share_people).map((r) => r.plant_id),
	);
	return entries
		.map((r): C.BulkPlant => {
			const assessment = assessmentOf(r);
			return {
				...plantRow(r, assessment),
				people:
					!people && r.share_people ? { status: "unavailable" } : (people?.get(r.plant_id) ?? { status: "withheld" }),
				assessment:
					assessment.status === "released"
						? { status: "released", concernCount: assessment.concerns.length }
						: assessment,
			};
		})
		.sort(byName);
}

export async function listPlants(db: Reader, authority: RequestActor, clock?: Clock): Promise<C.PlantDirectory | null> {
	const org = organizationOf(authority);
	if (!org) return null;
	const o = uuid(org.id);
	const rows = await liveRows(
		db,
		live(authority),
		sql`SELECT o.name, ${plantsJson(directory(o, sql`true`, nowOf(clock)))} AS plants FROM organization o WHERE o.id=${o}`,
	);
	const row = rows?.[0];
	return row
		? C.plantDirectory.parse({ organizationName: row.name, plants: await plantList(db, authority, o, row.plants) })
		: null;
}

const SECTIONS = {
	people: {
		share: "share_people",
		body: (p: SQL) => sql`SELECT json_build_object('total', coalesce(sum(x.n), 0)::int,
			'byStage', coalesce(json_object_agg(x.stage, x.n), '{}'::json)) FROM
			(SELECT pe.stage, count(*)::int AS n FROM person pe
				WHERE pe.plant_id=${p} AND pe.state='live' GROUP BY 1) x`,
		parse: (raw: unknown) => {
			const r = z.object({ total: z.int(), byStage: z.record(z.string(), z.int()) }).parse(raw);
			const byStage = Object.fromEntries(C.PERSON_STAGES.map((s) => [s, r.byStage[s] ?? 0]));
			return r.total ? C.peopleCounts.parse({ total: r.total, byStage }) : null;
		},
	},
	tasks: {
		share: "share_tasks",
		body: (p: SQL) => {
			const open = sql`t.status IN ('not_started','in_progress','blocked')`;
			const late = sql`CASE t.due_kind WHEN 'timed' THEN t.due_at < clock_timestamp()
				WHEN 'date_only' THEN clock_timestamp() >= ((t.due_date + 1)::timestamp AT TIME ZONE pl.timezone) ELSE false END`;
			return sql`SELECT json_build_object('recorded', count(*)::int, 'open', (count(*) FILTER (WHERE ${open}))::int,
				'overdue', (count(*) FILTER (WHERE ${open} AND ${late}))::int)
				FROM task t JOIN plant pl ON pl.id=t.plant_id
				WHERE t.plant_id=${p} AND t.parent_id IS NULL AND t.deleted_at IS NULL`;
		},
		parse: (raw: unknown) => {
			const r = z.object({ recorded: z.int(), open: z.int(), overdue: z.int() }).parse(raw);
			return r.recorded ? ({ open: r.open, overdue: r.overdue } satisfies z.output<typeof C.taskCounts>) : null;
		},
	},
	meetings: {
		share: "share_meetings",
		body: (p: SQL) => sql`SELECT coalesce(json_agg(json_build_object('date', x.local_date, 'attended', x.attended)
			ORDER BY x.occurred, x.id), '[]'::json) FROM (SELECT m.id, m.local_date, coalesce(m.actual_occurrence_at, m.starts_at) AS occurred,
				CASE WHEN m.finalized_at IS NOT NULL THEN (SELECT count(DISTINCT g.person_id) FROM participation g
					WHERE g.meeting_id=m.id AND g.presence='attended' AND g.removed_at IS NULL)::int END AS attended
				FROM meeting m WHERE m.plant_id=${p} AND m.retired_at IS NULL AND m.occurrence_voided_at IS NULL
					AND m.status <> 'cancelled' AND coalesce(m.actual_occurrence_at, m.starts_at) <= clock_timestamp()
				ORDER BY occurred DESC, m.id DESC LIMIT 12) x`,
		parse: (raw: unknown) => {
			const meetings = z.array(z.object({ date: z.string(), attended: z.int().nullable() })).parse(raw);
			const [first] = meetings;
			const last = meetings.at(-1);
			if (!first || !last) return null;
			const span = daysBetween(first.date, last.date);
			return C.meetingCounts.parse({
				meetings,
				averageDaysBetween: meetings.length > 1 ? Math.round(span / (meetings.length - 1)) : null,
				attendedTotal: C.attendanceOf(meetings).total,
			});
		},
	},
	ministryTeams: {
		share: "share_ministry_teams",
		body: (p: SQL) => sql`SELECT jsonb_build_object(
			'teams', (SELECT count(*)::int FROM team t WHERE t.plant_id=${p} AND t.archived_at IS NULL))
			|| ${staffingCounts(p)} || (${trainingCounts(p)})`,
		parse: (raw: unknown) => {
			const r = C.teamCounts.parse(raw);
			return r.teams ? r : null;
		},
	},
	wiki: {
		share: "share_wiki",
		body: (
			p: SQL,
		) => sql`SELECT json_build_object('finished', (count(*) FILTER (WHERE r.completed_at IS NOT NULL))::int,
			'inProgress', (count(*) FILTER (WHERE r.completed_at IS NULL))::int) FROM reading r WHERE r.plant_context_id=${p}`,
		parse: (raw: unknown) => {
			const r = C.wikiCounts.parse(raw);
			return r.finished + r.inProgress ? r : null;
		},
	},
} as const satisfies Record<C.SectionKey, SectionRead<object>>;

type ShareColumn = "share_people" | "share_meetings" | "share_tasks" | "share_ministry_teams" | "share_wiki";
type SectionRead<T> = {
	share: ShareColumn;
	body: (plant: SQL, org: SQL) => SQL;
	parse: (raw: unknown) => T | null | Promise<T | null>;
};
type SectionOf<T> =
	{ status: "withheld" } | { status: "empty" } | { status: "shared"; counts: T } | { status: "unavailable" };
const GUIDED_STEPS: SectionRead<C.GuidedStepCounts> = {
	share: "share_tasks",
	body: guidedStepsBody,
	parse: guidedStepsOf,
};

async function readSection<T>(
	db: Reader,
	authority: RequestActor,
	org: Organization,
	plantId: string,
	share: ShareColumn,
	s: SectionRead<T>,
): Promise<SectionOf<T>> {
	const p = uuid(plantId),
		o = uuid(org.id);
	const rows = await liveRows(
		db,
		live(authority),
		sql`SELECT k.${sql.raw(share)} AS shared, CASE WHEN k.${sql.raw(share)} THEN (${s.body(p, o)}) END AS counts
		FROM affiliation k WHERE k.organization_id=${o} AND k.plant_id=${p} AND ${linkActive("k")}`,
	);
	if (!rows) return { status: "unavailable" };
	const row = rows[0];
	return sectionResult(s, row);
}

async function sectionResult<T>(s: SectionRead<T>, row: Record<string, unknown> | undefined): Promise<SectionOf<T>> {
	if (row?.shared !== true) return { status: "withheld" };
	const counts = await s.parse(row.counts);
	return counts ? { status: "shared", counts } : { status: "empty" };
}

// The network report needs getPlant availability, never the section contents.
// Read once per category so a failed category stays isolated, regardless of plant count.
export async function sharedSections(db: Reader, authority: RequestActor) {
	const org = organizationOf(authority);
	const result = new Map<string, C.SectionKey[]>();
	if (!org) return result;
	const o = uuid(org.id);
	for (const key of KEYS) {
		const section = SECTIONS[key];
		const share = sql.raw(section.share);
		try {
			const rows = await liveRows(
				db,
				live(authority),
				sql`SELECT k.plant_id,k.${share} AS shared,
			CASE WHEN k.${share} THEN (${section.body(sql`k.plant_id`)}) END AS counts
			FROM affiliation k WHERE k.plant_id IS NOT NULL AND k.organization_id=${o} AND ${linkActive("k")}`,
			);
			for (const row of rows ?? []) {
				const id = recordId.parse(row.plant_id);
				try {
					const { status } = await sectionResult<object>(section, row);
					if (status === "shared" || status === "empty") result.set(id, [...(result.get(id) ?? []), key]);
				} catch (error) {
					logFailure({ component: "oversight", outcome: "section_failed", section: key }, error);
				}
			}
		} catch (error) {
			logFailure({ component: "oversight", outcome: "section_failed", section: key }, error);
		}
	}
	return result;
}

const KEYS = Object.keys(SECTIONS) as C.SectionKey[];
export async function getPlant(
	db: Reader,
	authority: RequestActor,
	plantId: string,
	report: (section: C.SectionKey | "guidedSteps", error: unknown) => void = () => {},
	clock?: Clock,
): Promise<C.PlantView | null> {
	const seat = organizationSeatContext(authority);
	const org = seat?.owner;
	if (!seat || !org || !recordId.safeParse(plantId).success) return null;
	const p = uuid(plantId);
	const rows = await liveRows(
		db,
		live(authority),
		sql`SELECT d.*, CASE WHEN d.shared_findings THEN ${launchJson(p)} END AS launch,
			(SELECT timezone FROM plant WHERE id=${p}) AS timezone,
			(SELECT name FROM organization WHERE id=${uuid(org.id)}) AS organization_name
		FROM (${directory(uuid(org.id), sql`p.id=${p}`, nowOf(clock))}) d`,
	);
	if (!rows?.[0]) return null;
	const sections: Partial<Record<C.SectionKey, unknown>> = {};
	const read = async <T>(key: C.SectionKey | "guidedSteps", s: SectionRead<T>): Promise<SectionOf<T>> => {
		try {
			return await readSection(db, authority, org, plantId, s.share, s);
		} catch (error) {
			report(key, error);
			return { status: "unavailable" };
		}
	};
	for (const key of KEYS) sections[key] = await read<object>(key, SECTIONS[key]);
	const guidedSteps = seat.role === "member" ? null : await read("guidedSteps", GUIDED_STEPS);
	const row = rows[0];
	const launch = row.launch ? plantLaunchOf(row.launch, row.preparation) : { status: "withheld" };
	const summary = await createLaunchReader().readPublishedSummary(db, authority, plantId);
	const directoryEntry = directoryRow.parse(row);
	const assessment = assessmentOf(directoryEntry);
	return C.plantView.parse({
		plant: plantRow(directoryEntry, assessment),
		timeZone: row.timezone,
		organizationName: row.organization_name,
		sections,
		guidedSteps,
		launch,
		summary,
		assessment,
	});
}

const churchLink = (net: SQL, church: SQL) =>
	sql`sn.organization_id=${net} AND sn.sending_church_id=${church} AND ${linkActive("sn")}`;
const networkOf = (authority: RequestActor) => {
	const org = organizationOf(authority);
	return org?.organizationKind === "sending_network" ? org : null;
};

export async function listSendingChurches(db: Reader, authority: RequestActor): Promise<C.SendingChurchRoster | null> {
	const net = networkOf(authority);
	if (!net) return null;
	const n = uuid(net.id);
	const rows = await liveRows(
		db,
		live(authority),
		sql`SELECT (SELECT count(*)::int FROM relationship_invitation r JOIN invitation i ON i.id=r.invitation_id
			WHERE r.organization_id=${n} AND r.sending_church_id IS NOT NULL AND i.state='pending'
			AND coalesce(i.resent_at,i.created_at) > clock_timestamp() - interval '720 hours') AS pending,
		(SELECT coalesce(json_agg(json_build_object('organizationId', o.id, 'name', o.name, 'plants',
			(SELECT count(*)::int FROM affiliation ps JOIN affiliation k ON k.plant_id=ps.plant_id AND k.organization_id=${n}
				AND ${linkActive("k")} WHERE ps.organization_id=o.id AND ps.plant_id IS NOT NULL AND ${linkActive("ps")}))), '[]'::json)
			FROM affiliation sn JOIN organization o ON o.id=sn.sending_church_id
			WHERE ${churchLink(n, sql`sn.sending_church_id`)}) AS churches`,
	);
	if (!rows?.[0]) return null;
	const r = z.object({ pending: z.int(), churches: z.array(z.unknown()) }).parse(rows[0]);
	return C.sendingChurchRoster.parse({
		pendingInvitations: r.pending,
		churches: r.churches.map((c) => C.sendingChurchRow.parse(c)).sort(byName),
	});
}

export async function getSendingChurch(
	db: Reader,
	authority: RequestActor,
	churchId: string,
): Promise<C.SendingChurchView | null> {
	const net = networkOf(authority);
	if (!net || !recordId.safeParse(churchId).success) return null;
	const n = uuid(net.id),
		church = uuid(churchId);
	const plants = directory(
		n,
		sql`EXISTS(SELECT FROM affiliation ps WHERE ps.plant_id=p.id AND ps.organization_id=${church} AND ${linkActive("ps")})`,
	);
	const rows = await liveRows(
		db,
		live(authority),
		sql`SELECT o.id, o.name, ${plantsJson(plants)} AS plants
		FROM affiliation sn JOIN organization o ON o.id=sn.sending_church_id WHERE ${churchLink(n, church)}`,
	);
	if (!rows?.[0]) return null;
	const r = z.object({ id: z.string(), name: z.string(), plants: z.unknown() }).parse(rows[0]);
	return C.sendingChurchView.parse({
		organizationId: r.id,
		name: r.name,
		plants: await plantList(db, authority, n, r.plants),
	});
}
