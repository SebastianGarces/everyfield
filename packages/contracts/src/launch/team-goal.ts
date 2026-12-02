import { z } from "zod";
import { requestKey, revision } from "../common/values.ts";

export const TEAM_GOAL_MIN = 1;
export const TEAM_GOAL_MAX = 10_000;
export const teamGoal = z.int().min(TEAM_GOAL_MIN).max(TEAM_GOAL_MAX);
export const launchTeam = z.strictObject({ count: z.int().min(0), goal: teamGoal.nullable() });
export type LaunchTeam = z.infer<typeof launchTeam>;

export function checkTeamGoal(raw: number | string): { ok: true; goal: number } | { ok: false } {
	const text = typeof raw === "number" ? String(raw) : raw.trim();
	if (!/^\d{1,5}$/.test(text)) return { ok: false };
	const goal = teamGoal.safeParse(Number(text));
	return goal.success ? { ok: true, goal: goal.data } : { ok: false };
}

export const setTeamGoalRequest = z.strictObject({
	requestKey,
	expectedRevision: revision,
	input: z.strictObject({ goal: z.union([z.number(), z.string().max(40)]).nullable() }),
});
