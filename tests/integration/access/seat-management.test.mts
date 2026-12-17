import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after } from "node:test";
import { owner } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createSeatService } from "../../../packages/domain/src/identity/index.ts";
import { fixture, type Actor } from "../../support/fixture.mts";
import { person } from "./support.mts";

const f = await fixture({ prefix: "seat_management" });
after(() => f.close());
const db = f.pools.runtime;
const seats = createSeatService(db);
const workspace = owner.parse(f.tenant);

async function resolve(account: Actor) {
	const actor = await RequestActor.resolve(db, account.session);
	assert.ok(actor instanceof RequestActor);
	return actor;
}

const manager = await resolve(f.actors.owner);
async function active(account: Actor) {
	const seat = await seats.readCurrentMembership(account.session);
	assert.equal(seat.status, "active");
	assert.deepEqual(seat.workspace, workspace);
	return seat;
}
type Seat = Awaited<ReturnType<typeof active>>;

async function checkSeat(viewer: RequestActor, target: Seat, role: Seat["role"], status = "active") {
	const roster = await seats.list(viewer, { workspace });
	const row = roster.items.find((item) => item.seatId === target.seatId);
	assert.ok(row);
	assert.equal(row.role, role);
	assert.equal(row.status, status);
	return row;
}

function change(actor: RequestActor, target: Seat, action: "promote" | "demote" | "remove") {
	const command = { requestKey: randomUUID(), expectedRevision: target.revision };
	const seatId = target.seatId;
	switch (action) {
		case "promote":
			return seats.appointAdmin(actor, workspace, {
				...command,
				input: { seatId, expectedRole: "member", to: "admin" },
			});
		case "demote":
			return seats.demote(actor, workspace, {
				...command,
				input: { seatId, expectedRole: "admin", to: "member" },
			});
		case "remove":
			return seats.remove(
				actor,
				workspace,
				{
					...command,
					input: { seatId, expectedRole: "member", handoffs: [] },
				},
				async () => {
					throw Error("No task handoffs expected");
				},
			);
	}
}

async function nonManagers() {
	const ML = await f.actor(f.tenant, "member");
	const leader = await person(f.admin, f.tenant, ML.id);
	await f.admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_source,leader_person_id)
		VALUES(${f.tenant.id},'Welcome','active',1,'explicit',${leader})`);

	const org = await f.organization();
	const OD = await f.actor(org);
	const OM = await f.actor(org, "member");
	await f.admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${f.tenant.id},${org.id},now(),true,true,true,true,true,true,true)`);
	const RD = await f.actor(org, "member");
	const director = await seats.readCurrentMembership(RD.session);
	assert.equal(director.status, "active");
	await f.admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		VALUES(${randomUUID()},${org.id},'residency','Residency',${director.seatId},1)`);

	const DS = await f.actor();
	const RS = await f.actor();
	await f.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${DS.id}),(${RS.id})`);
	const resident = await person(f.admin, org, RS.id);
	const invitation = randomUUID();
	const affiliation = randomUUID();
	await f.admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,
		accepted_account_id,resident_person_id)
		VALUES(${invitation},${org.id},'residency_link',${RS.email},${randomUUID()},'accepted',now(),${RS.id},${resident})`);
	await f.admin
		.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${affiliation},${RS.id},${org.id},now(),false,false,false,false,false,false,false)`);
	await f.admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,
		invitation_id,accepted_at,consent_revision,share_foundations,share_milestones,revision)
		VALUES(${randomUUID()},${org.id},${resident},${RS.id},${affiliation},${invitation},now(),1,true,false,1)`);

	const TR = await f.actor();
	await f.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.id},'feedback_triage')`);
	const XT = await f.actor(await f.plant());
	// Keep an open admin page across sign-out so even a previously valid command reaches the live check.
	const visitor = await f.actor(f.tenant, "admin");
	const SO = await resolve(visitor);
	await f.admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	assert.deepEqual(await RequestActor.resolve(db, visitor.session), { status: "unavailable" });
	return {
		ML: await resolve(ML),
		MB: await resolve(f.actors.member),
		OD: await resolve(OD),
		OM: await resolve(OM),
		RD: await resolve(RD),
		DS: await resolve(DS),
		RS: await resolve(RS),
		XT: await resolve(XT),
		SO,
		TR: await resolve(TR),
	};
}

const member = await active(await f.actor(f.tenant, "member"));
const admin = await active(f.actors.admin);
const unavailable = { code: "invitation_unavailable" };
for (const [suffix, actor] of Object.entries(await nonManagers())) {
	for (const [action, target, role, row] of [
		["promote", member, "member", "02"],
		["demote", admin, "admin", "02"],
		["remove", member, "member", "03"],
	] as const) {
		test(`INV-access: SEAT.${row}.${suffix} cannot ${action} the ${role} seat`, async () => {
			const before = await checkSeat(manager, target, role);
			assert.equal(before.revision, target.revision);
			// Without the target roster the seat screen has no role or removal controls.
			await assert.rejects(seats.list(actor, { workspace }), unavailable);
			await assert.rejects(change(actor, target, action), unavailable);
			assert.deepEqual(await checkSeat(manager, target, role), before);
		});
	}
}

for (const role of ["owner", "admin"] as const) {
	const actor = await resolve(f.actors[role]);
	for (const action of ["promote", "remove"] as const) {
		test(`INV-access: ${role} can ${action} another Member and see the saved result`, async () => {
			const target = await active(await f.actor(f.tenant, "member"));
			const before = await checkSeat(actor, target, "member");
			assert.ok(before.allowedActions.includes(action === "promote" ? "appoint_admin" : "remove"));
			const result = await change(actor, target, action);
			assert.equal(result.seatId, target.seatId);
			assert.equal(result.outcome, "changed");
			const saved =
				action === "promote"
					? await checkSeat(actor, target, "admin")
					: await checkSeat(actor, target, "member", "removed");
			assert.equal(saved.revision, result.revision);
		});
	}
	test(`INV-access: ${role} cannot change or remove the Owner's seat`, async () => {
		const target = await active(f.actors.owner);
		const before = await checkSeat(actor, target, "owner");
		assert.deepEqual(before.allowedActions, []);
		for (const action of ["promote", "demote", "remove"] as const) {
			await assert.rejects(change(actor, target, action), { code: "protected_owner" });
			assert.deepEqual(await checkSeat(actor, target, "owner"), before);
		}
	});
}

test("INV-access: a Member cannot promote themselves to Admin", async () => {
	const actor = await resolve(f.actors.member);
	const target = await active(f.actors.member);
	assert.equal(target.role, "member");
	await assert.rejects(seats.list(actor, { workspace }), unavailable);
	await assert.rejects(change(actor, target, "promote"), unavailable);
	assert.deepEqual(await active(f.actors.member), target);
});
