import type { Database } from "@everyfield/db/client";
import { readMyResidency } from "@everyfield/domain/organizations";
import type { EvryActor } from "./actor.ts";

export type Residency = "linked" | "ended" | null;

export async function resolveResidency(db: Database, actor: EvryActor): Promise<Residency> {
	if (actor.contextKind !== "account") return null;
	const reply = await readMyResidency(db, actor.authority);
	if (reply.status !== "ok") return null;
	const { status } = reply.value;
	return status === "linked" || status === "ended" ? status : null;
}
