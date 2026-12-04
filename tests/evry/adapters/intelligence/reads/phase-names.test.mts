import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createPhaseWriter } from "../../../../../packages/domain/src/phases/index.ts";
import { claimDue } from "../../../../../packages/domain/src/jobs/queue.ts";
import {
	createConversation,
	invokeRead,
	prepareProposal,
	submitTurn,
	type EvryActor,
} from "../../../../../packages/evry/src/index.ts";
import { PHASE_READS } from "../../../../../packages/evry/src/adapters/intelligence/reads/index.ts";
import { readUpNext } from "../../../../../packages/evry/src/adapters/tasks/reads/upnext.ts";
import { actor, admin, db, plant, setup, sql, teardown } from "../../../runtime/support.mts";

after(teardown);

const OLD = /Pre-Launch|final three to four weeks/;
let owner: EvryActor;
const read = (operation: string, input: unknown = {}) =>
	invokeRead(db, owner, PHASE_READS.find((a) => a.operation === operation)! as never, input as never);
const moveTo = async (toPhase: number) => {
	const { revision } = (await admin.execute(sql`SELECT revision::text FROM plant WHERE id=${plant}`)).rows[0] as {
		revision: string;
	};
	const reply = await createPhaseWriter({ notices: async () => null }).transition(db, owner.authority, {
		requestKey: randomUUID(),
		expectedRevision: revision,
		input: { toPhase, reason: "Moving on." },
	});
	assert.equal(reply.status, "ok");
};

before(async () => {
	await setup();
	owner = await actor("owner");
	await moveTo(3);
});

test("exit criteria and readiness for Training & Preparation name the next phase Pre-launch", async () => {
	for (const operation of ["intelligence.readExitCriteria", "phases.readReadiness"]) {
		const head = (await read(operation)).rows[0]!;
		assert.deepEqual([head.label, head.fields.next], ["Training & Preparation", "Pre-launch"], operation);
		const four = (await read(operation, { phase: 4 })).rows[0]!;
		assert.deepEqual([four.label, four.fields.next], ["Pre-launch", "Launch Sunday"], operation);
	}
});

test("the phase list names Phase 4 Pre-launch and keeps the other six catalog names", async () => {
	assert.deepEqual(
		(await read("phases.readCatalog")).rows.map((r) => r.label),
		[
			"Discovery",
			"Core Group Development",
			"Launch Team Formation",
			"Training & Preparation",
			"Pre-launch",
			"Launch Sunday",
			"Post-Launch",
		],
	);
});

test("phase history, the journey and Up next name a move to Phase 4 Pre-launch", async () => {
	await moveTo(4);
	const history = await read("phases.readHistory");
	assert.equal(history.rows[0]!.label, "Pre-launch");
	const move = history.rows.at(-1)!;
	assert.deepEqual(
		[move.label, move.fields.fromPhase, move.fields.toPhase],
		["Pre-launch", "Training & Preparation", "Pre-launch"],
	);
	const journey = (await read("intelligence.readJourney")).rows.find((r) => r.fields.toPhase === "Pre-launch");
	assert.deepEqual([journey?.label, journey?.fields.fromPhase], ["Pre-launch", "Training & Preparation"]);
	const upNext = await invokeRead(db, owner, readUpNext, {});
	assert.equal(upNext.facts?.phase, "Pre-launch");
	assert.doesNotMatch(JSON.stringify([history, journey, upNext.facts]), OLD);
});

test("Change phase to the phase the church is already in refuses with Pre-launch", async () => {
	const conversation = await createConversation(db, owner, { requestKey: randomUUID() });
	await submitTurn(db, owner, conversation.id, { requestKey: randomUUID(), text: "hold this turn" });
	const [claim] = await claimDue(db, ["assistant_turn"], 1, 240);
	assert.ok(claim);
	const run = {
		turnId: claim.id,
		tenantId: claim.tenant_id,
		leaseOwner: claim.lease_owner,
		generation: claim.claim_generation,
	};
	const proposal = await prepareProposal(db, owner, run, conversation.id, {
		operation: "phases.transition",
		input: { toPhase: 4, reason: "Stay." },
	});
	const text = JSON.stringify(proposal);
	assert.match(text, /The church is already in Pre-launch\./);
	assert.match(text, /"name":"Pre-launch"/);
	assert.doesNotMatch(text, OLD);
});
