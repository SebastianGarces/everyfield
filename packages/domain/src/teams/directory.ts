import * as c from "@everyfield/contracts/teams";
import { personMatch } from "@everyfield/contracts/people";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { PeopleReadContext } from "../people/core.ts";
import { directorySkillMatches } from "../people/queries.ts";
import { read, type Reader } from "./core.ts";
import { leaderCandidatesSql, row, teamListSql } from "./reads.ts";
import { aggregateHealthSql, parseHealth, trainingListSql } from "./training/reads.ts";

// Keep every card and its suggested leaders on the same live-seat snapshot.
export function readTeamDirectory(db: Reader, authority: RequestActor) {
	return read(authority, async (viewer) => {
		const plant = viewer.plantId;
		const found = await row(
			db,
			viewer,
			sql`SELECT
 (${teamListSql(plant)}) AS items,
 (${aggregateHealthSql(plant)}) AS health,
 (${trainingListSql(plant)}) AS programs,
 (${leaderCandidatesSql(plant)}) AS people,
 (${directorySkillMatches(new PeopleReadContext(authority))}) AS matches`,
		);
		return {
			items: z.array(c.listedTeam).parse(found.items).slice(0, 200),
			health: parseHealth(found.health),
			programs: c.trainingList.parse({ programs: found.programs }).programs,
			people: c.leaderCandidates.parse({ people: found.people }).people,
			matches: z.array(personMatch).parse(found.matches),
		};
	});
}
