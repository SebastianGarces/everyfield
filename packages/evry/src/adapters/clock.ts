import { churchClock, churchDay, localChurchClock } from "@everyfield/contracts/common";
import type { Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import { z } from "zod";
import type { EvryActor } from "../context/actor.ts";

export async function ownerZone(db: Pick<Transaction, "execute">, { owner }: Pick<EvryActor, "owner">) {
	const r = await db.execute(
		owner.kind === "plant"
			? sql`SELECT timezone AS zone FROM plant WHERE id=${owner.id}::uuid`
			: owner.kind === "organization"
				? sql`SELECT timezone AS zone FROM organization WHERE id=${owner.id}::uuid`
				: sql`SELECT coalesce(personal_timezone,'UTC') AS zone FROM account WHERE id=${owner.id}::uuid`,
	);
	return z.strictObject({ zone: z.string() }).parse(r.rows[0]).zone;
}

export const localTime = (at: Date | string, zone: string) => `${churchDay(at, zone)} ${churchClock(at, zone)}`;
export function dueWords(due: string, zone: string, offsetSeconds?: number) {
	const [date, time] = [due.slice(0, 10), due.slice(11, 16)];
	if (time && offsetSeconds !== undefined) {
		const instant = new Date(Date.parse(due.slice(0, 16) + "Z") - offsetSeconds * 1000);
		return date + " " + churchClock(instant, zone, "specific");
	}
	return time ? `${date} ${localChurchClock(date, time, zone)}` : date;
}
type Instant = { at: string; zone: string };
const isInstant = (value: unknown): value is Instant =>
	!!value &&
	typeof value === "object" &&
	"at" in value &&
	"zone" in value &&
	typeof value.zone === "string" &&
	z.iso.datetime().safeParse(value.at).success;
export function shownInstant(value: unknown) {
	if (!isInstant(value)) return value;
	const { at, zone, ...rest } = value;
	const shown = localTime(at, zone);
	return Object.keys(rest).length ? { ...rest, at: shown } : shown;
}
export const maybeLocalTime = (at: Date | string | null | undefined, zone: string) => (at ? localTime(at, zone) : null);
