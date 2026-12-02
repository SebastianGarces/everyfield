import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { liveRead } from "@everyfield/domain/access";
import { leadsLiveTeam } from "@everyfield/domain/meetings";
import { z } from "zod";
import type { EvryActor } from "./actor.ts";

export async function resolveSelf(db: Pick<Database, "execute">, actor: EvryActor): Promise<string | null> {
	if (actor.owner.kind !== "plant" || actor.role === null) return null;
	const r = await db.execute(sql`
		SELECT p.id FROM person p
		WHERE p.linked_account_id=${actor.accountId}::uuid AND p.tenant_id=${actor.owner.id}::uuid
			AND p.plant_id=${actor.owner.id}::uuid AND p.state='live'
			AND ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })}
		LIMIT 1`);
	const first = r.rows[0];
	return first ? z.strictObject({ id: z.uuid() }).parse(first).id : null;
}

export async function resolveLeadsTeam(db: Pick<Database, "execute">, actor: EvryActor): Promise<boolean> {
	if (actor.owner.kind !== "plant" || actor.role === null) return false;
	const r = await db.execute(sql`
		SELECT (${leadsLiveTeam(actor.accountId, sql`t.plant_id=${actor.owner.id}::uuid`)}
			AND ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })}) AS leads`);
	return z.strictObject({ leads: z.boolean() }).parse(r.rows[0]).leads;
}
