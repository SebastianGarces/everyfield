import { type Clock } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/launch";
import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { auditTransaction } from "../operations/writes.ts";
import { deny, identityOf, parse, priorKey, priorRow, replay, scopeOf, settle } from "./core.ts";
import { auditCte } from "./outcome.ts";
import { planAfter } from "./reads.ts";

const lockRow = z.object({
	ok: z.boolean(),
	prior: priorRow,
	launch: z.object({ revision: z.string(), team_goal: z.int().nullable() }).nullable(),
});

function goalOf(raw: number | string | null) {
	if (raw === null) return null;
	const checked = c.checkTeamGoal(raw);
	if (!checked.ok) deny("invalid_goal");
	return checked.goal;
}

export function teamGoalCommands(clock: Clock) {
	return {
		async setTeamGoal(db: Database, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const q = parse(c.setTeamGoalRequest, raw);
				const scope = scopeOf(authority);
				const identity = identityOf(scope, "launch.setTeamGoal", q);
				const p = sql`${scope.plantId}::uuid`;
				return auditTransaction(db, async (tx) => {
					const { rows } =
						await tx.execute(sql`WITH gate AS (SELECT ${scope.admin} AS ok), ${priorKey(scope, q.requestKey)},
 cur AS (INSERT INTO launch(plant_id,status) SELECT ${p},'planning'
	WHERE (SELECT ok FROM gate) AND NOT EXISTS(SELECT FROM prior)
	ON CONFLICT (plant_id) DO UPDATE SET status=launch.status RETURNING revision::text,team_goal)
 SELECT (SELECT ok FROM gate) AS ok,(SELECT to_jsonb(prior) FROM prior) AS prior,(SELECT to_jsonb(cur) FROM cur) AS launch`);
					const l = lockRow.parse(rows[0]);
					if (l.prior) {
						const stored = z.object({ outcome: z.enum(["changed", "noop"]) }).parse(replay(l.prior, identity));
						return c.planResult.parse({ outcome: stored.outcome, plan: await planAfter(tx, scope, clock) });
					}
					if (!l.ok || !l.launch) deny("access_denied");
					const was = l.launch.team_goal;
					const goal = goalOf(q.input.goal);
					if (l.launch.revision !== q.expectedRevision) deny("conflict");
					if (goal === was) return c.planResult.parse({ outcome: "noop", plan: await planAfter(tx, scope, clock) });
					const event = was === null ? "team_goal_set" : goal === null ? "team_goal_cleared" : "team_goal_changed";
					await tx.execute(sql`WITH up AS (UPDATE launch SET team_goal=${goal}::int,revision=revision+1
	WHERE plant_id=${p} RETURNING plant_id),
 ${auditCte(scope, identity, randomUUID(), {
		action: "launch.changed",
		kind: was === null ? "create" : goal === null ? "remove" : "edit",
		subjectType: "launch",
		subjectId: sql`up.plant_id`,
		before: { teamGoal: was },
		after: { teamGoal: goal },
		metadata: { event },
		from: "up",
 })}
 SELECT 1`);
					return c.planResult.parse({ outcome: "changed", plan: await planAfter(tx, scope, clock) });
				});
			});
		},
	};
}
