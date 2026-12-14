import type { Clock } from "@everyfield/contracts/common";
import { countdown } from "@everyfield/contracts/launch";
import type { Database } from "@everyfield/db/client";
import type { RequestActor } from "@everyfield/domain/access";
import { createLaunchReader } from "@everyfield/domain/launch";
import { readVisionReminders } from "@everyfield/domain/meetings";
import { teamsReader } from "@everyfield/domain/teams";
import "server-only";

export async function readReminders(db: Database, authority: RequestActor, context: string, clock?: Clock) {
	const seat = authority.actor.context;
	if (
		seat.kind !== "seat" ||
		seat.owner.kind !== "plant" ||
		context !== `plant:${seat.owner.id}` ||
		(seat.role !== "owner" && seat.role !== "admin")
	)
		return null;

	const [leaders, vision] = await Promise.all([
		readLeaderReminder(db, authority, clock),
		seat.role === "owner" ? readVisionReminders(db, authority, clock) : null,
	]);
	return { leaders, meetings: vision?.status === "ok" ? vision.value : [] };
}

async function readLeaderReminder(db: Database, authority: RequestActor, clock?: Clock) {
	const result = await createLaunchReader(clock).readPlan(db, authority);
	if (result.status !== "ok") return null;
	const { launch, today } = result.value.plan;
	if (launch?.status !== "scheduled" || !launch.targetDate) return null;
	const left = countdown(launch, today);
	if (left.kind !== "ahead" || !left.window) return null;

	const staffing = await teamsReader.staffingSummary(db, authority, {});
	if (staffing.status !== "ok") return null;
	const teams = staffing.value.teams.filter((team) => team.leaderStatus === "none");
	return teams.length ? { date: launch.targetDate, teams: teams.map(({ teamId, name }) => ({ teamId, name })) } : null;
}
