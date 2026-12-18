import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { refusalText } from "../../../apps/web/src/features/organizations/board/model.ts";
import { owner } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import {
	pipelineWriter,
	readPipelineBoard,
	readPipelinePersonRecord,
	readPipelineGoals,
} from "../../../packages/domain/src/organizations/index.ts";
import {
	listOrganizationDuplicatePairs,
	peopleMerge,
	peopleUnmerge,
} from "../../../packages/domain/src/people/index.ts";
import { ok, refused, type Actor } from "../../support/fixture.mts";
import { refusedWith, sendingWorld } from "./sending-world.mts";

test("INV-pipeline: only the organization director can merge duplicates, undo the merge and set the sending goal", async (t) => {
	const w = await sendingWorld("pipedirector");
	t.after(() => w.close());
	const { O, A: director, D, R, seats } = await w.scene();
	const selected = owner.parse(O);
	const context = (a: Actor) => ({ session: a.session, selected });
	const lead = await w.actor(w.tenant, "member");
	const leader = randomUUID();
	await w.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${leader},${w.tenant.id},${w.tenant.id},
		'Casey Leader','other','leader','adult','unknown','2','live',clock_timestamp(),${lead.id})`);
	await w.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${randomUUID()},${w.tenant.id},'Worship','active',3,${leader},'explicit')`);
	const discovery = await w.actor(null);
	await w.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
	const triager = await w.actor(null);
	await w.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	const program = await w.residency(director, seats.D, D);
	const email = "casey@example.test";
	const survivorId = await w.place(director, "Casey Lee", { email, responsible: seats.D });
	const sourceId = await w.place(director, "Casey L.", { email });
	await w.link(O, survivorId, R);
	await w.enroll(director, program, survivorId);

	const visitor = await w.actor(O, "admin");
	const beforeSignOut = await w.authority(visitor);
	await w.admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	const viewerOf = (a: Actor) => (a === visitor ? beforeSignOut : w.authority(a));
	const others = [
		["OW", "Owner", w.actors.owner],
		["AD", "Admin", w.actors.admin],
		["ML", "Member leading a team", lead],
		["MB", "Member", w.actors.member],
		["OM", "organization staff member", await w.actor(O, "member")],
		["RD", "residency director", D],
		["DS", "Discovery planter", discovery],
		["RS", "linked resident", R],
		["XT", "another plant's Owner", await w.actor(await w.plant())],
		["SO", "signed-out visitor", visitor],
		["TR", "feedback triager", triager],
	] as const;

	const people = () =>
		w.rows(sql`SELECT p.*,to_jsonb(pp) AS pipeline FROM person p
		JOIN pipeline_person pp ON pp.person_id=p.id WHERE p.id IN (${sourceId},${survivorId}) ORDER BY p.id`);
	const pairs = (a: Actor) => w.tx((tx) => listOrganizationDuplicatePairs(tx, context(a)));
	assert.equal(ok(await pairs(director)).items.length, 1);
	const separate = await people();
	assert.deepEqual(
		separate.map((p) => p.state),
		["live", "live"],
	);
	const { reviewDigest } = ok(
		await w.tx((tx) => peopleMerge.getMergeReview(tx, context(director), { sourceId, survivorId })),
	);
	const merge = (a: Actor) =>
		w.tx((tx) =>
			peopleMerge.mergePeople(tx, context(a), {
				requestKey: randomUUID(),
				input: { sourceId, survivorId, reviewDigest, fieldChoices: { displayName: "survivor" } },
			}),
		);
	for (const [id, name, actor] of others) {
		await t.test(`PIPE.08.${id} ${name} cannot review or merge duplicates and both stay separate`, async () => {
			const board = await readPipelineBoard(w.db, await viewerOf(actor), {});
			if (id === "OM" || id === "RD") assert.equal(ok(board).audience, id === "RD" ? "responsible" : "counts");
			else refusedWith(board);
			refused(await pairs(actor));
			refused(await merge(actor));
			assert.deepEqual(await people(), separate);
		});
	}

	const { mergeId } = ok(await merge(director));
	const preview = (a: Actor) => w.tx((tx) => peopleUnmerge.previewUnmerge(tx, context(a), { mergeId }));
	const { reviewRevision } = ok(await preview(director));
	const undo = (a: Actor) =>
		w.tx((tx) =>
			peopleUnmerge.unmergePeople(tx, context(a), {
				requestKey: randomUUID(),
				expectedRevision: reviewRevision,
				input: { mergeId },
			}),
		);
	const history = () => w.one(sql`SELECT * FROM person_merge WHERE id=${mergeId}`);
	const original = await history();
	assert.equal(original.unmerged_at, null);
	const merged = await people();
	assert.equal(merged.find((p) => p.id === sourceId)?.merged_into_person_id, survivorId);
	assert.equal(merged.find((p) => p.id === survivorId)?.state, "live");
	for (const [id, name, actor] of others) {
		await t.test(`PIPE.08.${id} ${name} cannot preview or unmerge and the merge stays intact`, async () => {
			const record = await readPipelinePersonRecord(w.db, await viewerOf(actor), { personId: survivorId });
			if (id === "RD") assert.equal(ok(record).audience, "responsible");
			else refusedWith(record);
			refused(await preview(actor));
			refused(await undo(actor));
			assert.deepEqual(await people(), merged);
			assert.deepEqual(await history(), original);
		});
	}
	ok(await undo(director));

	const authority = await w.authority(director);
	const goal = {
		goalId: randomUUID(),
		leaderTarget: 8,
		plantTarget: 2,
		targetYear: 2028,
		rationale: "Develop the next planting team",
		countingFrom: null,
		counts: [],
	};
	const { revision } = ok(await pipelineWriter.saveGoal(w.db, authority, { ...goal, expectedRevision: null }));
	const change = { ...goal, expectedRevision: revision, leaderTarget: 12 };
	const saved = () => w.rows(sql`SELECT * FROM sending_goal WHERE organization_id=${O.id} ORDER BY id`);
	const initial = await saved();
	assert.equal(initial[0]?.leader_target, 8);
	for (const [id, name, actor] of others) {
		await t.test(`PIPE.09.${id} ${name} sees access denied and the sending goal stays saved`, async () => {
			const viewer = await viewerOf(actor);
			const goals = await readPipelineGoals(w.db, viewer);
			if (id === "OM" || id === "RD") assert.equal(ok(goals).canEdit, false);
			else refusedWith(goals);
			const reply = await pipelineWriter.saveGoal(w.db, viewer, change);
			assert.equal(reply.status, "refused");
			assert.equal(reply.refusal.code, "unavailable");
			assert.equal(refusalText(reply), "You don’t have access to make this change.");
			assert.deepEqual(await saved(), initial);
		});
	}
	await t.test("organization director sees the new sending goal saved", async () => {
		assert.equal(ok(await pipelineWriter.saveGoal(w.db, authority, change)).outcome, "changed");
		assert.equal((await w.goals(director)).goals.find((g) => g.id === goal.goalId)?.leaderTarget, 12);
		assert.equal((await saved())[0]?.leader_target, 12);
	});
});
