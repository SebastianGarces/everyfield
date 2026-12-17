import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";
import { refusalText } from "../../../apps/web/src/features/organizations/board/model.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { pipelineWriter } from "../../../packages/domain/src/organizations/index.ts";
import { ok } from "../../support/fixture.mts";
import { sendingWorld } from "./sending-world.mts";

const w = await sendingWorld("pipelineaccess");
after(() => w.close());

test("INV-pipeline: only the organization director among these seats can change a pipeline person", async (t) => {
	const { O, A: director, R: resident } = await w.scene("owner");
	const personId = await w.place(director, "Casey Lee", { stage: "resident", email: resident.email });
	await w.link(O, personId, resident);
	const reopen = async () => ok(await w.record(director, personId));
	const destination = (await w.board(director)).stages.find((stage) => stage.kind === "commissioned");
	assert.ok(destination);
	const original = await reopen();
	assert.equal(original.stage.kind, "resident");
	assert.equal(original.residency.status, "linked");

	const leader = await w.actor(w.tenant, "member");
	const leaderId = randomUUID();
	await w.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${leaderId},${w.tenant.id},${w.tenant.id},
		'Team Leader','other','leader','adult','unknown','2','live',clock_timestamp(),${leader.id})`);
	await w.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${randomUUID()},${w.tenant.id},'Worship','active',3,${leaderId},'explicit')`);
	const discovery = await w.actor(null);
	await w.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
	const triager = await w.actor(null);
	await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);

	// A visitor submits a form opened before signing out.
	const visitor = await w.actor(O, "admin");
	const signedOut = await w.authority(visitor);
	await w.admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	assert.deepEqual(await RequestActor.resolve(w.db, visitor.session), { status: "unavailable" });

	const seats = [
		["PIPE.03.OW church plant Owner", await w.authority(w.actors.owner)],
		["PIPE.03.AD church plant Admin", await w.authority(w.actors.admin)],
		["PIPE.03.ML Member who leads a team", await w.authority(leader)],
		["PIPE.03.MB church plant Member", await w.authority(w.actors.member)],
		["PIPE.03.DS Discovery planter", await w.authority(discovery)],
		["PIPE.03.RS linked resident", await w.authority(resident)],
		["PIPE.03.XT another church plant's Owner", await w.authority(await w.actor(await w.plant(), "owner"))],
		["PIPE.03.SO signed-out visitor", signedOut],
		["PIPE.03.TR feedback triager", await w.authority(triager)],
	] as const;

	const edit = (actor: RequestActor, expectedRevision: string) =>
		pipelineWriter.editPerson(w.db, actor, {
			personId,
			expectedRevision,
			displayName: "Casey Park",
			email: resident.email,
			responsibleSeatId: null,
		});
	const move = (actor: RequestActor, expectedRevision: string) =>
		pipelineWriter.movePerson(w.db, actor, {
			personId,
			expectedRevision,
			stageId: destination.id,
			reason: "Completed residency",
		});
	for (const [seat, actor] of seats) {
		for (const [action, submit] of [
			["edit details", edit],
			["move stage", move],
		] as const) {
			await t.test(`INV-pipeline: ${seat} cannot ${action}`, async () => {
				const answer = await submit(actor, original.revision);
				assert.equal(answer.status, "refused");
				assert.equal(answer.refusal.code, "unavailable");
				assert.equal(refusalText(answer), "You don’t have access to make this change.");
				assert.deepEqual(await reopen(), original);
			});
		}
	}

	await t.test("INV-pipeline: organization director sees edited details after reopening", async () => {
		ok(await edit(await w.authority(director), original.revision));
		assert.equal((await reopen()).name, "Casey Park");
	});
	await t.test("INV-pipeline: organization director sees the stage move on the reloaded board", async () => {
		ok(await move(await w.authority(director), (await reopen()).revision));
		const board = await w.board(director);
		assert.deepEqual(
			board.stages.filter((stage) => stage.people.some((p) => p.personId === personId)).map((stage) => stage.id),
			[destination.id],
		);
	});
});
