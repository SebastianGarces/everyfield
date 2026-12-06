import { sql, type SQL } from "@everyfield/db/query";

export const teamLogin = (account: SQL, plant: SQL) =>
	sql`(${account} IS NOT NULL AND EXISTS(SELECT FROM seat s WHERE s.plant_id=${plant}
		AND s.account_id=${account} AND s.ended_at IS NULL AND s.accepted_at<=clock_timestamp()))`;
