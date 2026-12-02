import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { liveRead } from "@everyfield/domain/access";
import { z } from "zod";
import type { EvryActor } from "./actor.ts";

export type LaunchTeamGoal = number | null | "unloaded";

export async function resolveLaunchTeamGoal(db: Pick<Database, "execute">, actor: EvryActor): Promise<LaunchTeamGoal> {
	if (actor.owner.kind !== "plant" || actor.role === null) return null;
	const read = db.execute(sql`
		SELECT l.team_goal FROM launch l
		WHERE l.plant_id=${actor.owner.id}::uuid
			AND ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })}`);
	const r = await read.catch(() => null);
	if (!r) return "unloaded";
	return z.strictObject({ team_goal: z.int().nullable() }).optional().parse(r.rows[0])?.team_goal ?? null;
}
