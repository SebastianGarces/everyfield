import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	applyCredit,
	applyRetire,
	applyRoster,
	assignForm,
	toShown,
} from "../../../apps/web/src/features/teams/training/model.ts";
import { progressFor, trainingRate } from "../../../apps/web/src/features/teams/training/progress.ts";

const team = "11111111-1111-4111-8111-111111111111";
const program = (id, extra = {}) => ({
	id,
	teamId: team,
	name: `Program ${id}`,
	required: true,
	version: 1,
	revision: "1",
	archived: false,
	countsKnown: true,
	requiredPeople: 0,
	compatibleCredits: 0,
	...extra,
});

test("BUG-e3b980a66: Who must finish reopens with the saved people and program revision", () => {
	const load = {
		programs: [program("a", { requiredPeople: 1 })],
		assigned: [{ id: "a", personIds: ["p1"], people: [{ personId: "p1", name: "Outside Ministry" }] }],
	};
	const [shown] = toShown(load, team);
	const form = assignForm(shown);
	assert.deepEqual([form.personIds, form.names], [["p1"], { p1: "Outside Ministry" }]);
	const result = { outcome: "changed", programId: "a", personIds: ["p1", "p2"] };
	const submitted = { ...form, names: { ...form.names, p2: "Picked Later" } };
	const [saved] = applyRoster([shown], result, submitted);
	assert.deepEqual(applyRoster([saved], result, submitted), [saved]);
	assert.equal(assignForm(saved).revision, "2");
	assert.deepEqual(assignForm(saved).personIds, ["p1", "p2"]);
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

test("role progress counts only assigned required programs and follows each person's credits", () => {
	const programs = [
		program("a"),
		program("b"),
		program("optional", { required: false }),
		program("other", { teamId: "other" }),
	];
	const rows = toShown(
		{
			programs,
			assigned: programs.map(({ id }) => ({
				id,
				personIds: ["p", "q"],
				people: [
					{ personId: "p", name: "P", complete: id === "a" },
					{ personId: "q", name: "Q", complete: true },
				],
			})),
		},
		team,
	);
	assert.deepEqual(progressFor(rows, "p"), { done: 1, total: 2 });
	assert.deepEqual(progressFor(rows, "q"), { done: 2, total: 2 });
	assert.equal(progressFor(rows, "absent"), null);
	const credit = { outcome: "changed", programId: "b", personId: "p", kind: "earned" };
	const done = applyCredit(rows, credit);
	assert.deepEqual(progressFor(done, "p"), { done: 2, total: 2 });
	assert.deepEqual(progressFor(applyCredit(done, { ...credit, kind: "revoked" }), "p"), { done: 1, total: 2 });
});

test("ministry training is weighted by required assignments and distinguishes no assignments from zero credit", () => {
	assert.equal(trainingRate([program("empty")]), null);
	assert.equal(trainingRate([program("a", { requiredPeople: 2 })]), 0);
	assert.equal(
		trainingRate([
			program("a", { requiredPeople: 2, compatibleCredits: 1 }),
			program("b", { requiredPeople: 1, compatibleCredits: 1 }),
			program("optional", { required: false, requiredPeople: 5 }),
			program("old", { archived: true, requiredPeople: 4 }),
		]),
		2 / 3,
	);
});

test("INV-training: churchwide assignments affect individual badges but never ministry health", () => {
	const rows = toShown(
		{
			programs: [
				program("practice", { requiredPeople: 1, compatibleCredits: 1 }),
				program("church", { teamId: null, requiredPeople: 2 }),
			],
			assigned: [
				{ id: "practice", personIds: ["singer"], people: [{ personId: "singer", complete: true }] },
				{
					id: "church",
					personIds: ["singer", "outside"],
					people: [
						{ personId: "singer", complete: false },
						{ personId: "outside", complete: false },
					],
				},
			],
		},
		team,
	);
	assert.deepEqual(progressFor(rows, "singer"), { done: 1, total: 2 });
	assert.equal(trainingRate(rows), 1);
});
