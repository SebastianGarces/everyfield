import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { refusalText } from "../../../apps/web/src/features/organizations/board/model.ts";
import type { PipelineReply } from "../../../packages/contracts/src/organizations/pipeline.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { organizationSeatContext } from "../../../packages/domain/src/access/organization-seat.ts";
import { pipelineWriter, readPipelinePersonRecord } from "../../../packages/domain/src/organizations/pipeline.ts";
import { ok } from "../../support/fixture.mts";
import { sendingWorld } from "./sending-world.mts";

const world = await sendingWorld("pipeline_access");
after(() => world.close());
const { actors, admin, db, tenant } = world;
const { O, A: director, D: programDirector, R: resident, seats } = await world.scene();
const program = await world.residency(director, seats.D, programDirector);
const residentId = await world.place(director, "Casey Lee", { stage: "resident" });
await world.link(O, residentId, resident);
await world.enroll(director, program, residentId);

const leader = await world.actor(tenant, "member");
const person = randomUUID();
await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
	commitment_state,pipeline_position,state,created_at,linked_account_id)
	VALUES(${person},${tenant.id},${tenant.id},'Team lead','other','leader','adult','unknown',1,'live',clock_timestamp(),${leader.id})`);
await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
	VALUES(${randomUUID()},${tenant.id},'Hospitality','active',1,${person},'explicit')`);
const discovery = await world.actor(null);
await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
const triager = await world.actor(null);
await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);

const former = await world.actor(O, "owner");
const signedOut = await world.authority(former);
await admin.execute(sql`DELETE FROM auth_session WHERE id=${former.session}`);

assert.deepEqual(await RequestActor.resolve(db, former.session), { status: "unavailable" });

const seatsToCheck = [
	["OW", "plant Owner", actors.owner],
	["AD", "plant Admin", actors.admin],
	["ML", "Member leading a team", leader],
	["MB", "Member", actors.member],
	["OM", "organization staff Member", await world.actor(O, "member")],
	["RD", "residency director", programDirector],
	["DS", "Discovery planter", discovery],
	["RS", "linked resident", resident],
	["XT", "another plant’s Owner", await world.actor(await world.plant())],
	["SO", "signed-out visitor", null],
	["TR", "feedback triager", triager],
] as const;

const stageId = (await world.board(director)).stages[0]!.id;
const newPerson = () => ({
	personId: randomUUID(),
	displayName: "River Lane",
	email: "river@example.test",
	stageId,
	responsibleSeatId: null,
});
const people = async () => (await world.board(director)).stages.flatMap((stage) => stage.people);

const reopen = async () => ok(await world.record(director, residentId));
const conversation = { personId: residentId, occurredOn: "2026-10-16", note: "Discussed next steps with Casey" };
ok(
	await pipelineWriter.addNote(db, await world.authority(director), {
		personId: residentId,
		noteId: randomUUID(),
		body: "Follow up next week",
	}),
);

function denied(reply: PipelineReply<unknown>) {
	assert.equal(reply.status, "refused");
	assert.equal(reply.refusal.code, "unavailable");
	assert.equal(refusalText(reply), "You don’t have access to make this change.");
}

const original = await reopen();
assert.equal(original.name, "Casey Lee");
assert.equal(original.stage.kind, "resident");
assert.equal(original.residency.status, "linked");
const destination = (await world.board(director)).stages.find((stage) => stage.kind === "commissioned");
assert.ok(destination);
const edit = (actor: RequestActor, expectedRevision: string) =>
	pipelineWriter.editPerson(db, actor, {
		personId: residentId,
		expectedRevision,
		displayName: "Casey Park",
		email: resident.email,
		responsibleSeatId: null,
	});
const move = (actor: RequestActor, expectedRevision: string) =>
	pipelineWriter.movePerson(db, actor, {
		personId: residentId,
		expectedRevision,
		stageId: destination.id,
		reason: "Completed residency",
	});

for (const [id, role, actor] of seatsToCheck) {
	const authority = actor ? await world.authority(actor) : signedOut;
	test(`INV-access: PIPE.01.${id} ${role} gets an access message and adds nobody`, async () => {
		const before = await people();
		const result = await pipelineWriter.addPerson(db, authority, newPerson());
		denied(result);
		assert.deepEqual(await people(), before);
	});

	if (id === "OM" || id === "RD") continue;
	test(`INV-privacy: PIPE.02.${id} ${role} gets unavailable without pipeline details`, async () => {
		if (actor) assert.equal(organizationSeatContext(authority), null);
		const result = await readPipelinePersonRecord(db, authority, { personId: residentId });
		assert.deepEqual(result, { status: "refused", refusal: { code: "unavailable" } });
	});

	for (const [action, submit] of [
		["edit details", edit],
		["move stage", move],
	] as const) {
		test(`INV-pipeline: PIPE.03.${id} ${role} cannot ${action}`, async () => {
			denied(await submit(authority, original.revision));
			assert.deepEqual(await reopen(), original);
		});
	}

	test(`INV-access: PIPE.04.${id} ${role} cannot log a conversation or note`, async () => {
		const before = await reopen();
		async function unchanged() {
			const current = await reopen();
			assert.deepEqual(current.conversations, before.conversations);
			assert.deepEqual(current.notes, before.notes);
		}
		denied(
			await pipelineWriter.logConversation(db, authority, {
				...conversation,
				conversationId: randomUUID(),
				note: "Another meeting",
			}),
		);
		await unchanged();
		denied(
			await pipelineWriter.addNote(db, authority, { personId: residentId, noteId: randomUUID(), body: "Another note" }),
		);
		await unchanged();
	});

	test(`INV-access: PIPE.05.${id} ${role} cannot remove the pipeline person`, async () => {
		const expectedRevision = (await reopen()).revision;
		denied(await pipelineWriter.retirePerson(db, authority, { personId: residentId, expectedRevision }));
		const current = await reopen();
		assert.equal(current.personId, residentId);
		assert.equal(current.retired, false);
		assert.ok((await people()).some((p) => p.personId === residentId));
	});
}

test("INV-access: organization director adds River Lane and sees them in the pipeline", async () => {
	const person = newPerson();
	ok(await pipelineWriter.addPerson(db, await world.authority(director), person));
	const added = (await people()).find((p) => p.personId === person.personId);
	assert.equal(added?.name, person.displayName);
	assert.equal(added.email, person.email);
});

test("INV-pipeline: organization director sees edited details after reopening", async () => {
	ok(await edit(await world.authority(director), original.revision));
	assert.equal((await reopen()).name, "Casey Park");
});

test("INV-pipeline: organization director sees the stage move on the reloaded board", async () => {
	ok(await move(await world.authority(director), (await reopen()).revision));
	const board = await world.board(director);
	assert.deepEqual(
		board.stages.filter((stage) => stage.people.some((p) => p.personId === residentId)).map((stage) => stage.id),
		[destination.id],
	);
});

test("INV-access: organization director logs a conversation and reads it back on the same person", async () => {
	const conversationId = randomUUID();
	ok(await pipelineWriter.logConversation(db, await world.authority(director), { ...conversation, conversationId }));
	const saved = await reopen();
	assert.equal(saved.personId, residentId);
	assert.deepEqual(
		saved.conversations.map((c) => [c.id, c.on, c.note, c.metBy]),
		[[conversationId, conversation.occurredOn, conversation.note, "Alex"]],
	);
});
