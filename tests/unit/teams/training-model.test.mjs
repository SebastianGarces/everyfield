import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyRetire, applyRoster, assignForm, toShown } from "../../../apps/web/src/features/teams/training/model.ts";

const team = "11111111-1111-4111-8111-111111111111";
const program = (id, extra = {}) => ({
	id,
	teamId: team,
	name: `Program ${id}`,
	required: true,
	version: 1,
	revision: "1",
	archived: false,
	requiredPeople: 0,
	compatibleCredits: 0,
	...extra,
});

test("Who must finish opens with every saved person's name, and a saved list keeps the names it was given", () => {
	const load = {
		programs: [program("a", { requiredPeople: 1 })],
		assigned: [{ id: "a", personIds: ["p1"], people: [{ personId: "p1", name: "Outside Ministry" }] }],
	};
	const [shown] = toShown(load, team);
	const form = assignForm(shown);
	assert.deepEqual([form.personIds, form.names], [["p1"], { p1: "Outside Ministry" }]);
	const [saved] = applyRoster(
		[shown],
		{ outcome: "changed", programId: "a", personIds: ["p1", "p2"] },
		{
			p2: "Picked Later",
		},
	);
	assert.deepEqual(assignForm(saved).names, { p1: "Outside Ministry", p2: "Picked Later" });
});

test("a retired program leaves the ministry's training list and every picker built from it", () => {
	const load = { programs: [program("a"), program("b", { archived: true })], assigned: [] };
	assert.deepEqual(
		toShown(load, team).map((p) => p.id),
		["a"],
	);
	const shown = toShown({ programs: [program("a"), program("c")], assigned: [] }, team);
	assert.deepEqual(
		applyRetire(shown, { program: { ...program("c"), archived: true } }).map((p) => p.id),
		["a"],
	);
});
