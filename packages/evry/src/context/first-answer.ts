import type { Database } from "@everyfield/db/client";
import { counted } from "@everyfield/contracts/common";
import { gatedTransaction } from "@everyfield/domain/operations";
import type { SourceResult } from "../catalog/types.ts";
import { readCountdown } from "../adapters/launch/reads/index.ts";
import { list as listMeetings } from "../adapters/meetings/reads/index.ts";
import { ONBOARDING_READS } from "../adapters/onboarding/reads/index.ts";
import type { NativePorts } from "../proposals/types.ts";
import type { EvryActor } from "./actor.ts";
import { MEMBER_CAN } from "./compile.ts";

const discoveryProfile = ONBOARDING_READS[1];
const settled = (read: Promise<SourceResult>) => read.catch(() => null);

export async function discoveryStartHere(db: Database, actor: EvryActor, native: NativePorts | null) {
	if (actor.contextKind !== "account" || !actor.discovery || !native) return null;
	const found = await settled(gatedTransaction(db, (tx) => discoveryProfile.invoke(tx, actor, {}, native)));
	const start = found?.status === "available" ? found.facts?.startHere : null;
	return typeof start === "string" ? start : null;
}

function countdownLine(f: NonNullable<SourceResult["facts"]>) {
	if (typeof f.daysLeft === "number")
		return f.daysLeft === 0
			? `Launch Sunday is today, ${String(f.plannedDate)}.`
			: `Launch Sunday is ${counted(f.daysLeft, "day")} away, on ${String(f.plannedDate)}.`;
	return f.status === "No date set" ? "Launch Sunday has no date yet." : "";
}

export async function memberWelcome(db: Database, actor: EvryActor) {
	if (actor.contextKind !== "plant" || actor.role !== "member") return null;
	const [countdown, meetings] = await Promise.all([
		settled(gatedTransaction(db, (tx) => readCountdown.invoke(tx, actor))),
		settled(gatedTransaction(db, (tx) => listMeetings.invoke(tx, actor, { window: "upcoming", limit: 3 }, null))),
	]);
	const f = countdown?.status === "available" ? (countdown.facts ?? {}) : null;
	const next = (meetings?.status === "available" ? meetings.rows : []).filter(
		(m) => m.kind === "meeting" && m.fields.status !== "cancelled",
	);
	return [
		f ? [`Your church plant is in ${String(f.phase)}.`, countdownLine(f)].filter(Boolean).join(" ") : "",
		f && typeof f.phaseGuidance === "string" ? f.phaseGuidance : "",
		next.length
			? ["Coming up:", ...next.map((m) => `- [${m.label}](/meetings/${m.id}), ${String(m.fields.when)}`)].join("\n")
			: "",
		`Here is what you can do as a Member:\n${MEMBER_CAN}`,
		"An Owner or Admin of this church assigns tasks, so new ones for you will show up in My tasks.",
	]
		.filter(Boolean)
		.join("\n\n");
}
