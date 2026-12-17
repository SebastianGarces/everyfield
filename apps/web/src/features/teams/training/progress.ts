import type { Program, Remaining, ShownProgram } from "./model.ts";

export function progressFor(
	programs: readonly Pick<ShownProgram, "required" | "assignedIds" | "completedIds" | "countsKnown">[],
	personId: string,
	remaining: Remaining = [],
) {
	const assigned = programs.filter((p) => p.required && p.assignedIds.includes(personId));
	if (assigned.some((p) => !p.countsKnown || !p.completedIds)) return null;
	let done = assigned.filter((p) => p.completedIds?.includes(personId)).length;
	let total = assigned.length;
	for (const row of remaining) {
		if (row.personId !== personId) continue;
		done += row.compatibleCredits;
		total += row.requiredPeople;
	}
	return total ? { done, total } : null;
}

export function trainingRate(programs: readonly ShownProgram[], remaining: Remaining = []) {
	const team = programs.filter((p) => p.teamId !== null && !p.archived && p.required);
	return team.every((p) => p.countsKnown)
		? assignmentRate([...team, ...remaining.filter((row) => row.teamId !== null)])
		: null;
}

export function assignmentRate(totals: readonly Pick<Program, "requiredPeople" | "compatibleCredits">[]) {
	let done = 0,
		total = 0;
	for (const program of totals) {
		done += program.compatibleCredits;
		total += program.requiredPeople;
	}
	return total ? done / total : null;
}
