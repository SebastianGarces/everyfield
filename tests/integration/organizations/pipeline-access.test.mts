import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { refusalText } from "../../../apps/web/src/features/organizations/board/model.ts";
import type { PipelineReply } from "../../../packages/contracts/src/organizations/pipeline.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { pipelineWriter } from "../../../packages/domain/src/organizations/index.ts";
import { ok } from "../../support/fixture.mts";
import { sendingWorld } from "./sending-world.mts";

function denied(reply: PipelineReply<unknown>) {
	assert.equal(reply.status, "refused");
	assert.equal(reply.refusal.code, "unavailable");
	assert.equal(refusalText(reply), "You don’t have access to make this change.");
}

test("INV-pipeline: logging conversations and removing a pipeline person require organization access", async (t) => {
	const w = await sendingWorld("pipelineaccess");
	t.after(() => w.close());
	const { O, A: director, R: resident } = await w.scene("owner");
	const personId = await w.place(director, "Casey Lee", { stage: "resident" });
	await w.link(O, personId, resident);
	const record = async () => ok(await w.record(director, personId));
	const conversation = { personId, occurredOn: "2026-10-16", note: "Discussed next steps with Casey" };
	const authority = await w.authority(director);
	const conversationId = randomUUID();
	ok(await pipelineWriter.logConversation(w.db, authority, { ...conversation, conversationId }));
	ok(await pipelineWriter.addNote(w.db, authority, { personId, noteId: randomUUID(), body: "Follow up next week" }));
	const saved = await record();

	await t.test("Organization director logs a conversation and reads it back on the same person", () => {
		assert.equal(saved.personId, personId);
		assert.deepEqual(
			saved.conversations.map((c) => [c.id, c.on, c.note, c.metBy]),
			[[conversationId, conversation.occurredOn, conversation.note, "Alex"]],
		);
	});

	const leader = await w.actor(w.tenant, "member");
	const leaderId = randomUUID();
	await w.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${leaderId},${w.tenant.id},${w.tenant.id},
		'Casey Leader','other','leader','adult','unknown','2','live',clock_timestamp(),${leader.id})`);
	await w.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${randomUUID()},${w.tenant.id},'Worship','active',1,${leaderId},'explicit')`);
	const triager = await w.actor(null);
	await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);

	// Sign out after resolving the request so even a previously authorized submission must fail.
	const visitor = await w.actor(O, "admin");
	const signedOut = await w.authority(visitor);
	await w.admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	assert.equal((await RequestActor.resolve(w.db, visitor.session)).status, "unavailable");

	const seats = [
		["OW", "church plant Owner", await w.authority(w.actors.owner)],
		["AD", "church plant Admin", await w.authority(w.actors.admin)],
		["ML", "Member who leads a team", await w.authority(leader)],
		["MB", "Member", await w.authority(w.actors.member)],
		["DS", "Discovery planter", await w.authority(await w.actor(null))],
		["RS", "linked resident", await w.authority(resident)],
		["XT", "another church plant’s Owner", await w.authority(await w.actor(await w.plant()))],
		["SO", "signed-out visitor", signedOut],
		["TR", "feedback triager", await w.authority(triager)],
	] as const;

	async function unchanged() {
		const current = await record();
		assert.deepEqual(current.conversations, saved.conversations);
		assert.deepEqual(current.notes, saved.notes);
	}

	for (const [code, seat, actor] of seats) {
		await t.test(`PIPE.04.${code} ${seat} cannot log a conversation or note`, async () => {
			denied(
				await pipelineWriter.logConversation(w.db, actor, {
					...conversation,
					conversationId: randomUUID(),
					note: "Another meeting",
				}),
			);
			await unchanged();
			denied(await pipelineWriter.addNote(w.db, actor, { personId, noteId: randomUUID(), body: "Another note" }));
			await unchanged();
		});
		await t.test(`PIPE.05.${code} ${seat} cannot remove the pipeline person`, async () => {
			denied(await pipelineWriter.retirePerson(w.db, actor, { personId, expectedRevision: saved.revision }));
			const current = await record();
			assert.equal(current.personId, personId);
			assert.equal(current.retired, false);
			assert.ok((await w.board(director)).stages.some((stage) => stage.people.some((p) => p.personId === personId)));
		});
	}
});
