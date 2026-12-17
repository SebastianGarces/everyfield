import "../platform/setup.mts";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test, { after, before } from "node:test";
import { proxy } from "../../../apps/web/src/proxy.ts";
import { invitationRevokedResult } from "../../../packages/contracts/src/identity/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { programWriter } from "../../../packages/domain/src/organizations/index.ts";
import { ok, seeds, type Workspace } from "../../support/fixture.mts";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => f?.close());

async function teamLead(plant: Workspace) {
	const member = await seeds(f.admin).actor(plant, "member");
	const person = key();
	await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${person},${plant.id},${plant.id},
		'Team lead','other','leader','adult','unknown','2','live',clock_timestamp(),${member.id})`);
	await f.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${key()},${plant.id},'Welcome','active',1,${person},'explicit')`);
	return member;
}

async function residencyDirector() {
	const { w, sender } = await f.setup("sending_church");
	const director = await f.account();
	const directorSeatId = await f.seat(director, w, "member");
	ok(
		await programWriter.createProgram(f.db, await f.actor(sender.session), {
			programId: key(),
			kind: "residency",
			name: "Church residency",
			directorSeatId,
			plan: {
				rhythm: "monthly",
				expectedMonths: 12,
				stages: [{ label: "Orientation", minMonths: 2, maxMonths: 3 }],
				milestones: [{ lineage: key(), title: "Preach on a Sunday", description: null, handsOn: false }],
				readings: [],
			},
		}),
	);
	return director;
}

async function discovery() {
	const planter = await f.account();
	await f.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${planter.id})`);
	return planter;
}

async function linkedResident() {
	const s = await f.setup("sending_church");
	const recipient = await discovery();
	const { claim } = await f.invitation({ ...s, recipient }, await f.resident(s.w));
	const result = await f.invitations.respondResident(recipient.session, {
		...claim,
		input: { ...claim.input, decision: "accept", choices: { shareFoundations: false, shareMilestones: true } },
	});
	assert.equal(result.status, "accepted");
	return recipient;
}

async function triager() {
	const account = await f.account();
	await f.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${account.id},'feedback_triage')`);
	return account;
}

async function pendingInvitation() {
	const setup = await f.setup();
	const {
		result: { invitation },
	} = await f.invitation(setup);
	const { invitationId, revision } = invitation;
	const checkState = async (state: "pending" | "revoked") => {
		const result = await f.admin.execute(sql`SELECT state FROM invitation
			WHERE id=${invitationId} AND tenant_id=${setup.w.id} AND purpose='seat'`);
		assert.deepEqual(result.rows, [{ state }]);
	};
	await checkState("pending");
	return { ...setup, checkState, command: { requestKey: key(), expectedRevision: revision, input: { invitationId } } };
}

const denied = [
	["ML", "Member who leads a team", teamLead],
	["MB", "Member without team leadership", (w: Workspace) => seeds(f.admin).actor(w, "member")],
	["OD", "organization director", async () => seeds(f.admin).actor(await f.workspace("sending_network"), "admin")],
	["OM", "organization staff Member", async () => seeds(f.admin).actor(await f.workspace("sending_church"), "member")],
	["RD", "residency director", residencyDirector],
	["DS", "Discovery planter", discovery],
	["RS", "linked resident", linkedResident],
	["XT", "another church plant's Owner", async () => seeds(f.admin).actor(await f.workspace())],
	["TR", "feedback triager", triager],
] as const;

for (const [row, role, createActor] of denied) {
	test(`INV-invitations: SINV.03.${row} ${role} cannot revoke a pending seat invitation`, async () => {
		const { w, command, checkState } = await pendingInvitation();
		const actor = await f.actor((await createActor(w)).session);
		const unavailable = (error: unknown) => codeOf(error) === "invitation_unavailable";
		// The Seats page builds its revoke controls from this list.
		await assert.rejects(f.invitations.list(actor, { workspace: w }), unavailable);
		await assert.rejects(f.invitations.revoke(actor, command), unavailable);
		await checkState("pending");
	});
}

test("INV-invitations: SINV.03.SO signed-out visitor must sign in and cannot revoke a pending seat invitation", async () => {
	const { command, checkState } = await pendingInvitation();
	const { NextRequest } = createRequire(new URL("../../../apps/web/package.json", import.meta.url))("next/server");
	const response = await proxy(
		new NextRequest("https://example.test/settings/seats", {
			method: "POST",
			body: JSON.stringify(["revoke", command]),
		}),
	);
	assert.equal(response.status, 307);
	assert.equal(response.headers.get("location"), "https://example.test/signin?returnTo=%2Fsettings%2Fseats");
	await checkState("pending");
});

for (const role of ["Owner", "Admin"]) {
	test(`INV-invitations: inviting plant's ${role} revokes a pending seat invitation`, async () => {
		const { w, sender, command, checkState } = await pendingInvitation();
		const manager = role === "Owner" ? sender : await seeds(f.admin).actor(w, "admin");
		const actor = await f.actor(manager.session);
		const list = async () => (await f.invitations.list(actor, { workspace: w })).items.map((i) => i.invitationId);
		assert.deepEqual(await list(), [command.input.invitationId]);
		const result = invitationRevokedResult.parse(await f.invitations.revoke(actor, command));
		assert.equal(result.status, "revoked");
		assert.equal(result.invitationId, command.input.invitationId);
		assert.deepEqual(await list(), []);
		await checkState("revoked");
	});
}
