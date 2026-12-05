import type { Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { z } from "zod";

type Db = Pick<Transaction, "execute">;

export type DriveHeard = { heardAt: Date | null; silent: boolean };

const heardRow = z.object({ heard_at: z.coerce.date(), silent: z.boolean() });

export async function recordDriveHeard(db: Db): Promise<Date> {
	const { rows } = await db.execute(sql`INSERT INTO qa_drive_heartbeat (heard_at) VALUES (now())
 ON CONFLICT (id) DO UPDATE SET heard_at=EXCLUDED.heard_at RETURNING heard_at, false AS silent`);
	return heardRow.parse(rows[0]).heard_at;
}

export async function readDriveHeard(db: Db): Promise<DriveHeard> {
	const { rows } = await db.execute(
		sql`SELECT heard_at, now()-heard_at > interval '2 minutes' AS silent FROM qa_drive_heartbeat`,
	);
	const row = rows[0];
	if (!row) return { heardAt: null, silent: true };
	const heard = heardRow.parse(row);
	return { heardAt: heard.heard_at, silent: heard.silent };
}
