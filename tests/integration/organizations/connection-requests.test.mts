import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { acceptedInvitationResult, invitationResult } from "../../../packages/contracts/src/organizations/index.ts";
import { OrganizationRefusal, readReceivedInvitations } from "../../../packages/domain/src/organizations/index.ts";
import * as S from "./support.mts";

after(S.teardown);
type Tenant = Awaited<ReturnType<typeof S.tenant>>;

async function participants(plant: Tenant, organization: Tenant) {
	const lead = await S.identity(plant, "member");
	const person = randomUUID();
	await S.db.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${person},${plant.id},${plant.id},'Casey Leader',
		'other','leader','adult','unknown','2','live',clock_timestamp(),${lead.account})`);
	await S.db.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${plant.id},'Welcome','active',1,${person},'explicit')`);

	const residencyDirector = await S.identity(organization, "member");
	const program = await S.db
		.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		SELECT ${randomUUID()},organization_id,'residency','Residency',id,1 FROM seat WHERE account_id=${residencyDirector.account} RETURNING id`);
	assert.equal(program.rows.length, 1);

	const discovery = await S.identity();
	const resident = await S.identity();
	await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.account}),(${resident.account})`);
	const link = await S.affiliation(resident.selected, organization);
	const trainee = randomUUID(),
		invitation = randomUUID();
	await S.db
		.execute(sql`INSERT INTO person(id,tenant_id,organization_id,display_name,source,state,linked_account_id,created_at,revision)
		VALUES(${trainee},${organization.id},${organization.id},'Kay Resident','other','live',${resident.account},clock_timestamp(),1)`);
	await S.db
		.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id)
		VALUES(${invitation},${organization.id},'residency_link',${resident.email},${randomUUID()},'accepted',clock_timestamp(),${resident.account},${trainee})`);
	await S.db
		.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
		accepted_at,consent_revision,revision) VALUES(${randomUUID()},${organization.id},${trainee},${resident.account},${link},${invitation},clock_timestamp(),1,1)`);

	const triager = await S.identity();
	await S.db.execute(
		sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.account},'feedback_triage')`,
	);
	const visitor = await S.identity();
	await S.db.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	return [
		["ML", "Member leading a team", lead],
		["MB", "Member", await S.identity(plant, "member")],
		["OM", "organization staff", await S.identity(organization, "member")],
		["RD", "residency director", residencyDirector],
		["DS", "Discovery planter", discovery],
		["RS", "linked resident", resident],
		["XT", "another plant's Owner", await S.identity(await S.tenant("plant"))],
		["SO", "signed-out visitor", visitor],
		["TR", "feedback triager", triager],
	] as const;
}

test("INV-tenancy: only authorized parties can make a plant connection", async (t) => {
	const subject = await S.tenant("plant"),
		organization = await S.tenant("sending_church");
	const owner = await S.identity(subject),
		director = await S.identity(organization);
	const actors = await participants(subject, organization);
	const pair = { kind: "plant", subject, organization };
	const send = (who: S.Actor) =>
		S.call("associations.invite", who, S.command({ pair, recipientEmail: director.email }));
	const received = () => S.write(director, (tx) => readReceivedInvitations(tx, director.session, director.selected));
	const requests = async () =>
		(
			await S.db
				.execute(sql`SELECT i.id,i.state FROM invitation i JOIN relationship_invitation r ON r.invitation_id=i.id
		WHERE r.plant_id=${subject.id} AND r.organization_id=${organization.id}`)
		).rows;
	const links = async () =>
		(
			await S.db.execute(
				sql`SELECT id FROM affiliation WHERE plant_id=${subject.id} AND organization_id=${organization.id} AND ended_at IS NULL`,
			)
		).rows;
	// Signed-out requests stop at the session gate before the organization operation.
	const denied = (code: string) => (e: unknown) =>
		e instanceof Error && e.message === "unavailable" && (code === "SO" || e instanceof OrganizationRefusal);
	for (const [code, name, actor] of actors) {
		await t.test(`INV-tenancy: CONN.01.${code} ${name} cannot send`, async () => {
			assert.deepEqual(await requests(), []);
			await assert.rejects(send(actor), denied(code));
			assert.deepEqual(await requests(), []);
			assert.deepEqual(await links(), []);
		});
	}
	const pending = invitationResult.parse(await send(owner));
	await t.test("INV-tenancy: plant Owner sends a request visible to the organization director", async () => {
		assert.deepEqual(pending.pair, pair);
		assert.deepEqual(
			(await received()).map((i) => i.invitationId),
			[pending.invitationId],
		);
	});
	const accept = (who: S.Actor) =>
		S.call(
			"associations.acceptInvitation",
			who,
			S.command({ invitationId: pending.invitationId, decision: "accept" }, pending.revision),
		);
	const unlinked = async () => {
		assert.deepEqual(await requests(), [{ id: pending.invitationId, state: "pending" }]);
		assert.deepEqual(await links(), []);
	};
	for (const [code, name, actor] of actors) {
		await t.test(`INV-tenancy: CONN.02.${code} ${name} cannot accept`, async () => {
			await unlinked();
			await assert.rejects(accept(actor), denied(code));
			await unlinked();
		});
	}
	await t.test("INV-tenancy: organization director accepts the plant request and connects the pair", async () => {
		const result = acceptedInvitationResult.parse(await accept(director));
		assert(result.status === "accepted");
		assert.deepEqual(result.relationship.pair, pair);
		assert.deepEqual(await links(), [{ id: result.relationship.id }]);
		assert.deepEqual(await received(), []);
	});
});
