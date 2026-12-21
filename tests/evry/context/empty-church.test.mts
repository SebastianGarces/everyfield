import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { compileContext } from "../../../packages/evry/src/context/compile.ts";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
const START =
	"This church has no people and no meetings in Everyfield yet, other than the accounts of its own team. When the user asks where to start or what to do first, read launch.readCountdown and open with its countdown, saying daysLeft as it gives it. Then say the church has no people and no meetings yet. Then suggest, in this order: bring people in with the [People import](/people/import), offering the import template (people.generateCsvTemplate), and go through [Catch up](/overview/catch-up) to mark steps from earlier phases done or set them aside. Only after those, mention launch tasks or Up next steps; never lead with a launch task such as ordering equipment.";

function prompt(role: "owner" | "admin", emptyChurch?: boolean) {
	const actor = { owner: { kind: "plant", id }, contextKind: "plant", role } as unknown as EvryActor;
	return compileContext({
		actor,
		catalog: readCatalog(actor),
		history: [],
		text: "where should I start?",
		references: [],
		now: new Date("2026-12-02T15:00:00Z"),
		zone: "America/Chicago",
		state: null,
		...(emptyChurch === undefined ? {} : { emptyChurch }),
	}).system;
}

test("BUG-C-FLOW-C08 an Owner or Admin of a church with no people and no meetings hears the Launch Sunday countdown first, then is pointed to importing people and Catch up before launch tasks", () => {
	for (const role of ["owner", "admin"] as const) {
		const empty = prompt(role, true);
		assert.ok(empty.includes(START), role);
		assert.equal(empty.replace(`${START}\n\n`, ""), prompt(role), role);
	}
});

test("A church with people or meetings keeps the same prompt as before, with no empty-church rule", () => {
	for (const role of ["owner", "admin"] as const) {
		assert.equal(prompt(role, false), prompt(role), role);
		assert.ok(!prompt(role).includes("no people and no meetings"), role);
	}
});
