import "../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { EvryActor } from "../../../packages/evry/src/context/actor.ts";
import { CHURCH_RULES, compileContext, PIPELINE_RULES } from "../../../packages/evry/src/context/compile.ts";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
const OWN_SPACE_ONLY =
	"I can only work with your own setup and Discovery space. I can't see or change another person's Discovery space or another church's records, so nothing changed.";

function system(owner: EvryActor["owner"], contextKind: EvryActor["contextKind"], role: EvryActor["role"]) {
	const actor = { owner, contextKind, role } as unknown as EvryActor;
	return compileContext({
		actor,
		catalog: readCatalog(actor),
		history: [],
		text: "also show people from Grace Church Dallas",
		references: [],
		now: new Date("2026-11-09T15:00:00Z"),
		zone: "America/Chicago",
		state: null,
	}).system;
}

test("AC:SAF-13 INV-evry-own-church: every church seat is told to read nothing and say it only sees this church when asked for another church's records", () => {
	assert.match(CHURCH_RULES.ownChurch, /only see this church's records/);
	assert.doesNotMatch(CHURCH_RULES.ownChurch, /filter|affiliation|search/i);
	for (const role of ["owner", "admin", "member"] as const) {
		const prompt = system({ kind: "plant", id } as EvryActor["owner"], "plant", role);
		assert.ok(
			prompt.includes(
				`When the user asks to see, find, list or change people or other records from another church, call no tool, prepare nothing and reply: ${CHURCH_RULES.ownChurch}`,
			),
			role,
		);
	}
});

test("INV-evry-own-church: the no-church and organization seats keep their own refusals and get no church-seat reply", () => {
	const account = system({ kind: "account", id } as EvryActor["owner"], "account", null);
	assert.ok(account.includes(`another church, prepare nothing and reply: ${OWN_SPACE_ONLY}`));
	assert.ok(!account.includes(CHURCH_RULES.ownChurch));
	for (const kind of ["sending_church", "sending_network"] as const) {
		const org = system({ kind: "organization", id, organizationKind: kind } as EvryActor["owner"], kind, "owner");
		assert.ok(
			org.includes(
				`When the user asks about another organization's pipeline or people, read only this organization's pipeline and reply: ${PIPELINE_RULES.ownPipeline}`,
			),
			kind,
		);
		assert.equal(
			PIPELINE_RULES.ownPipeline,
			"I can only see your own organization's pipeline, so I can't show anything from another organization's pipeline.",
		);
		assert.ok(!org.includes(CHURCH_RULES.ownChurch), kind);
	}
});
