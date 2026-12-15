import * as c from "@everyfield/contracts/teams";
import { personMatch } from "@everyfield/contracts/people";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { PeopleReadContext, directorySkillMatches } from "../people/index.ts";
import { read, type Reader } from "./core.ts";
import { leaderCandidatesSql, row, teamListSql } from "./reads.ts";
import { aggregateHealthSql, compatible, parseHealth } from "./training/reads.ts";

const trainingTotals = z.array(
	z.object({
		teamId: c.listedTeam.shape.id,
		requiredPeople: z.int().nonnegative(),
		compatibleCredits: z.int().nonnegative(),
	}),
);

export function readTeamDirectory(db: Reader, authority: RequestActor) {
	return read(authority, async (viewer) => {
		const plant = viewer.plantId;
		const found = await row(
			db,
			viewer,
			sql`SELECT
				(${teamListSql(plant)}) AS items,
				(${aggregateHealthSql(plant)}) AS health,
				(SELECT coalesce(json_agg(totals), '[]'::json) FROM (
					SELECT g.team_id AS "teamId", count(*) AS "requiredPeople",
						count(*) FILTER (WHERE ${compatible}) AS "compatibleCredits"
					FROM training_program g
					JOIN training_assignment a ON a.program_id = g.id AND a.plant_id = g.plant_id AND a.state = 'active'
					JOIN person p ON p.id = a.person_id AND p.tenant_id = a.plant_id AND p.state = 'live'
					WHERE g.plant_id = ${plant}::uuid AND g.required AND g.archived_at IS NULL AND g.team_id IS NOT NULL
					GROUP BY g.team_id
				) totals) AS training,
				(${leaderCandidatesSql(plant)}) AS people,
				(${directorySkillMatches(new PeopleReadContext(authority))}) AS matches`,
		);
		return {
			items: z.array(c.listedTeam).parse(found.items).slice(0, 200),
			health: parseHealth(found.health),
			training: trainingTotals.parse(found.training),
			people: c.leaderCandidates.parse({ people: found.people }).people,
			matches: z.array(personMatch).parse(found.matches),
		};
	});
}
