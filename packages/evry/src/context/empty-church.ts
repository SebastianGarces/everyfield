import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { liveRead } from "@everyfield/domain/access";
import { z } from "zod";
import type { EvryActor } from "./actor.ts";

export async function resolveEmptyChurch(db: Pick<Database, "execute">, actor: EvryActor): Promise<boolean> {
	if (actor.owner.kind !== "plant" || actor.role === null || actor.role === "member") return false;
	const plant = sql`${actor.owner.id}::uuid`;
	const read = db.execute(sql`
		SELECT NOT EXISTS(SELECT FROM person p WHERE p.tenant_id=${plant} AND p.retired_at IS NULL AND p.linked_account_id IS NULL)
			AND NOT EXISTS(SELECT FROM meeting m WHERE m.plant_id=${plant}) AS empty
		WHERE ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })}`);
	const r = await read.catch(() => null);
	return z.strictObject({ empty: z.boolean() }).optional().parse(r?.rows[0])?.empty ?? false;
}
