import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import type { LaunchTeamGoal } from "../../../packages/evry/src/context/launch-goal.ts";
import { compileContext } from "../../../packages/evry/src/context/compile.ts";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
const NO_GOAL_BASE =
	"No church records a launch-team goal. Asked how the launch team compares with a goal, give the launch-team count and say plainly that no launch-team goal is recorded. Never put another number in its place: Plant Intelligence's 30 committed adults is a phase criterion, and a network's sending goal is not the church's. A team the user names, such as the core team, is a ministry in teams.list, never a People stage.";
const NO_GOAL_RULE =
	"When the user asks about a launch-team goal, give the launch_team count from People and reply: Your church hasn't recorded a launch-team goal in Everyfield, so I have no goal to compare it with. I don't use a sending church's or network's goals in its place. If you mention the Playbook's guidance, say it is the Playbook's guidance, not the church's goal.";
const GOAL_BASE =
	"This church records its own launch-team goal on its Launch plan: 30 people. Asked how the launch team compares with a goal, give the launch-team count and this goal. Never put another number in its place: Plant Intelligence's 30 committed adults is a phase criterion, and a network's sending goal is not the church's. A team the user names, such as the core team, is a ministry in teams.list, never a People stage.";
const GOAL_RULE =
	"When the user asks about a launch-team goal, give the launch_team count from People and compare it with the church's own goal: Your church's recorded launch-team goal is 30 people. If you mention the Playbook's guidance, say it is the Playbook's guidance, not the church's goal.";

function prompt(role: "owner" | "admin" | "member", goal?: LaunchTeamGoal) {
	const actor = { owner: { kind: "plant", id }, contextKind: "plant", role } as unknown as EvryActor;
	const { system } = compileContext({
		actor,
		catalog: readCatalog(actor),
		history: [],
		text: "how many on launch team vs our goal",
		references: [],
		now: new Date("2026-12-02T15:00:00Z"),
		zone: "America/Chicago",
		state: null,
		...(goal === undefined ? {} : { launchTeamGoal: goal }),
	});
	return system;
}

test("INV-evry-launch-goal: a church with no recorded goal gets the base commit's no-goal lines, and the same prompt with or without the goal input", () => {
	for (const role of ["owner", "admin", "member"] as const) {
		const none = prompt(role, null);
		assert.equal(none, prompt(role), role);
		assert.ok(none.includes(NO_GOAL_BASE), role);
		assert.ok(none.includes(NO_GOAL_RULE), role);
		assert.doesNotMatch(none, /recorded launch-team goal is/, role);
	}
});

test("INV-evry-launch-goal: a recorded goal replaces only the two no-goal lines with the church's own number", () => {
	for (const role of ["owner", "admin", "member"] as const) {
		const goal = prompt(role, 30);
		assert.ok(goal.includes(GOAL_BASE) && goal.includes(GOAL_RULE), role);
		assert.ok(!goal.includes(NO_GOAL_BASE) && !goal.includes(NO_GOAL_RULE), role);
		assert.equal(goal.replace(GOAL_BASE, NO_GOAL_BASE).replace(GOAL_RULE, NO_GOAL_RULE), prompt(role, null), role);
	}
	assert.ok(prompt("owner", 1).includes("Your church's recorded launch-team goal is 1 person."));
	assert.ok(prompt("owner", 10000).includes("Your church's recorded launch-team goal is 10,000 people."));
});

test("INV-evry-launch-goal: a goal that couldn't be read is never called missing", () => {
	const unloaded = prompt("owner", "unloaded");
	assert.ok(!unloaded.includes(NO_GOAL_BASE) && !unloaded.includes(NO_GOAL_RULE) && !unloaded.includes(GOAL_RULE));
	assert.ok(
		unloaded.includes(
			"When the user asks about a launch-team goal, give the launch_team count from People and reply: I couldn't load the Launch plan just now",
		),
	);
});
