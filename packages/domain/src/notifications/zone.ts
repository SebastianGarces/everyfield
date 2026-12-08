import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { z } from "zod";

export async function accountZone(db: Pick<Database, "execute">, accountId: string): Promise<string> {
	const r = await db.execute(sql`SELECT coalesce(a.personal_timezone,
		(SELECT coalesce(p.timezone,o.timezone) FROM seat s LEFT JOIN plant p ON p.id=s.plant_id
			LEFT JOIN organization o ON o.id=s.organization_id
			WHERE s.account_id=a.id AND s.ended_at IS NULL ORDER BY s.accepted_at NULLS LAST,s.id LIMIT 1),
		'UTC') AS zone FROM account a WHERE a.id=${accountId}::uuid`);
	return z.object({ zone: z.string() }).optional().parse(r.rows[0])?.zone ?? "UTC";
}
