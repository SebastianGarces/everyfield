import { z } from "zod";
import { requestKey, revision } from "../common/values.ts";

export const teamGoal = z.int().min(1).max(10_000);
export const launchTeam = z.strictObject({ count: z.int().min(0), goal: teamGoal.nullable() });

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
