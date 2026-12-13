import { localDate } from "@everyfield/contracts/common";
import { teamCounts } from "@everyfield/contracts/oversight";
import { sql, type SQL } from "@everyfield/db/query";
import { z } from "zod";
import { liveAccess, liveRead, liveRows, type RequestActor } from "../access/session.ts";
import { organizationSeatContext } from "../access/organization-seat.ts";
import { readFlags } from "../flags/index.ts";
import { linkActive, type Reader } from "../organizations/core.ts";
import { compatible } from "../teams/training/reads.ts";

export const staffingCounts = (p: SQL) => sql`SELECT jsonb_build_object(
'teams', (SELECT count(*)::int FROM team t WHERE t.plant_id=${p} AND t.archived_at IS NULL),
			'roles', (SELECT count(*)::int FROM team_role r JOIN team t ON t.id=r.team_id AND t.archived_at IS NULL
				WHERE r.plant_id=${p} AND r.retired_at IS NULL),
			'rolesFilled', (SELECT count(*)::int FROM team_role r JOIN team t ON t.id=r.team_id AND t.archived_at IS NULL
				WHERE r.plant_id=${p} AND r.retired_at IS NULL AND EXISTS(SELECT FROM team_tenure tn
					JOIN person pe ON pe.id=tn.person_id AND pe.plant_id=tn.plant_id AND pe.state='live'
					WHERE tn.role_id=r.id AND tn.plant_id=r.plant_id AND tn.ended_on IS NULL)))`;
export const trainingCounts = (p: SQL) => sql`SELECT jsonb_build_object(
'trainingAssigned', count(*)::int,
			'trainingComplete', (count(*) FILTER (WHERE coalesce(${compatible}, false)))::int)
			FROM training_assignment a
			JOIN training_program g ON g.id=a.program_id AND g.plant_id=a.plant_id AND g.required AND g.archived_at IS NULL
			JOIN person pe ON pe.id=a.person_id AND pe.plant_id=a.plant_id AND pe.state='live'
			WHERE a.plant_id=${p} AND a.state='active'`;

// Bind retained answers to the exact links and consent at read time, without storing a roster.
export const teamSharingKey = (
	org: SQL,
) => sql`(SELECT md5(string_agg(k.id::text || k.share_ministry_teams::text, ',' ORDER BY k.id))
 FROM affiliation k WHERE k.organization_id=${org} AND k.plant_id IS NOT NULL AND ${linkActive("k")})`;

const plant = z.object({
	id: z.uuid(),
	name: z.string(),
	shared: z.boolean(),
	staffing: teamCounts.pick({ teams: true, roles: true, rolesFilled: true }).nullable(),
	training: teamCounts.pick({ trainingAssigned: true, trainingComplete: true }).nullable(),
});
type Plant = z.infer<typeof plant>;
type Target = { id: string } | { name: string } | null;

function measure(plants: Plant[], target: Plant, counts: (p: Plant) => [number, number] | null) {
	const percentage = (p: Plant) => {
		const pair = counts(p);
		return pair?.[1] ? (100 * pair[0]) / pair[1] : null;
	};
	const values = plants.map(percentage).filter((v) => v !== null);
	return {
		value: percentage(target),
		unavailable: target.shared && !counts(target),
		contributors: values.length,
		average: values.length < 2 ? null : values.reduce((a, b) => a + b, 0) / values.length,
	};
}

export async function compareTeams(db: Reader, authority: RequestActor, target: Target) {
	const owner = organizationSeatContext(authority)?.owner;
	if (owner?.organizationKind !== "sending_network") return null;
	if (!(await readFlags(db, authority)).value("network-team-comparison")) return { state: "off" } as const;
	const org = sql`${owner.id}::uuid`;
	const p = sql`links.plant_id`;
	const read = async (staffing: boolean, training: boolean) => {
		const rows = await liveRows(
			db,
			liveRead(liveAccess(authority)),
			sql`
 WITH links AS (SELECT k.plant_id, bool_or(k.share_ministry_teams) AS shared
 FROM affiliation k WHERE k.organization_id=${org} AND k.plant_id IS NOT NULL AND ${linkActive("k")} GROUP BY k.plant_id)
 SELECT o.name AS network,(statement_timestamp() AT TIME ZONE o.timezone)::date::text AS day,
 ${teamSharingKey(org)} AS key,
 (SELECT coalesce(json_agg(json_build_object('id',p.id,'name',p.name,'shared',links.shared,
 'staffing',CASE WHEN links.shared THEN (${staffing ? staffingCounts(p) : sql`NULL`}) END,
 'training',CASE WHEN links.shared THEN (${training ? trainingCounts(p) : sql`NULL`}) END)), '[]'::json)
 FROM links JOIN plant p ON p.id=links.plant_id) AS plants FROM organization o WHERE o.id=${org}`,
		);
		return rows?.[0]
			? z
					.object({ network: z.string(), day: localDate, key: z.string().nullable(), plants: z.array(plant) })
					.parse(rows[0])
			: null;
	};
	// If one source fails, keep the other measure from a single fresh snapshot.
	const data = await read(true, true).catch(() =>
		read(true, false).catch(() => read(false, true).catch(() => read(false, false))),
	);
	if (!data) return null;
	const { plants, day, network, key } = data;
	const matches = plants.filter(
		(p) => !target || ("id" in target ? p.id === target.id : p.name.toLowerCase() === target.name.toLowerCase()),
	);
	const selected = matches[0];
	if (!selected || matches.length !== 1 || !key) return { state: "clarify" } as const;
	return {
		state: "comparison",
		network,
		day,
		key,
		name: selected.name,
		shared: selected.shared,
		staffing: measure(plants, selected, (p) => (p.staffing ? [p.staffing.rolesFilled, p.staffing.roles] : null)),
		training: measure(plants, selected, (p) =>
			p.training ? [p.training.trainingComplete, p.training.trainingAssigned] : null,
		),
	} as const;
}
