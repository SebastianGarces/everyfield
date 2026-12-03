import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import * as S from "./support.mts";
import * as Q from "../../../packages/contracts/src/organizations/index.ts";
import { readReceivedInvitations } from "../../../packages/domain/src/organizations/index.ts";
after(S.teardown);

type Identity = Awaited<ReturnType<typeof S.identity>>;
type Tenant = Awaited<ReturnType<typeof S.tenant>>;

async function invite(by: Identity, organization: Tenant, recipient: string) {
	const subject = by.selected;
	return Q.invitationResult.parse(
		await S.call(
			"associations.invite",
			by,
			S.command({
				pair: { kind: subject.kind === "plant" ? "plant" : "sending_church", subject, organization },
				recipientEmail: recipient,
			}),
		),
	);
}
const received = (who: Identity) => S.tx((c) => readReceivedInvitations(c, who.session, who.selected));
const answer = (invitationId: string, decision: "accept" | "decline", revision = "1") =>
	Q.answerReceivedInvitationRequest.parse(S.command({ invitationId, decision }, revision));
const accept = (who: Identity, invitationId: string, revision?: string) =>
	S.call("associations.acceptInvitation", who, answer(invitationId, "accept", revision));
const decline = (who: Identity, invitationId: string, revision?: string) =>
	S.call("associations.declineInvitation", who, answer(invitationId, "decline", revision));
const count = async (query: ReturnType<typeof sql>) => Number((await S.db.execute(query)).rows[0]!.n);
const links = (plant: Tenant, organization: Tenant) =>
	count(
		sql`SELECT count(*)::int AS n FROM affiliation WHERE plant_id=${sql.param(plant.id)} AND organization_id=${sql.param(organization.id)} AND ended_at IS NULL`,
	);

test("INV-received-request: the addressed network Admin sees a plant's request without its proof and accepts it in the app", async () => {
	const plant = await S.tenant("plant", "Cole Creek Church"),
		owner = await S.identity(plant),
		network = await S.tenant("sending_network", "Harvest Network"),
		addressee = await S.identity(network, "admin");
	const i = await invite(owner, network, addressee.email);

	const [listed, ...rest] = await received(addressee);
	assert.deepEqual(rest, []);
	assert.ok(listed);
	assert.deepEqual(Object.keys(listed).sort(), [
		"expiresAt",
		"invitationId",
		"inviterDescription",
		"pair",
		"revision",
		"sentAt",
		"status",
	]);
	assert.equal(listed.invitationId, i.invitationId);
	assert.deepEqual(listed.pair, i.pair);
	assert.equal(listed.inviterDescription, "Cole Creek Church");
	assert.equal(listed.expiresAt, i.expiresAt);
	assert.equal(new Date(listed.sentAt).getTime() + 30 * 86_400_000, new Date(listed.expiresAt).getTime());
	const serialized = JSON.stringify(listed);
	assert.equal(serialized.includes(S.proofs.get(i.invitationId)!), false);
	assert.equal(serialized.includes(addressee.email), false);
	assert.equal(
		Q.answerReceivedInvitationRequest.safeParse(
			S.command({ invitationId: i.invitationId, decision: "accept", proof: S.proofs.get(i.invitationId) }),
		).success,
		false,
	);

	const r = Q.acceptedInvitationResult.parse(await accept(addressee, i.invitationId));
	assert.equal(r.status, "accepted");
	if (r.status !== "accepted") throw Error();
	assert.deepEqual(await received(addressee), []);
	assert.equal(await links(plant, network), 1);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM job WHERE kind='notification' AND subject_record_id=${sql.param(r.relationship.id)}`,
		),
		1,
	);
	await assert.rejects(accept(addressee, i.invitationId, "2"), /unavailable/);
});

test("INV-received-request: a declined request leaves the list and connects nothing", async () => {
	const plant = await S.tenant("plant"),
		owner = await S.identity(plant),
		network = await S.tenant("sending_network"),
		addressee = await S.identity(network, "owner");
	const i = await invite(owner, network, addressee.email);
	assert.equal((await received(addressee)).length, 1);
	assert.equal(Q.declinedInvitationResult.parse(await decline(addressee, i.invitationId)).status, "declined");
	assert.deepEqual(await received(addressee), []);
	assert.equal(await links(plant, network), 0);
	await assert.rejects(accept(addressee, i.invitationId, "2"), /unavailable/);
});

test("INV-received-request: a Member, an Admin who is not the addressee and other seats see nothing and cannot answer", async () => {
	const plant = await S.tenant("plant"),
		owner = await S.identity(plant),
		network = await S.tenant("sending_network"),
		addressee = await S.identity(network, "admin"),
		member = await S.identity(network, "member"),
		otherAdmin = await S.identity(network, "admin"),
		foreign = await S.identity(await S.tenant("sending_network"), "admin");
	const i = await invite(owner, network, addressee.email);
	for (const who of [member, otherAdmin, foreign, owner]) {
		assert.deepEqual(await received(who), []);
		await assert.rejects(accept(who, i.invitationId), /unavailable/);
		await assert.rejects(decline(who, i.invitationId), /unavailable/);
	}
	assert.equal(await links(plant, network), 0);
	assert.equal((await received(addressee)).length, 1);
});

test("INV-received-request: expired, revoked and already answered requests are not listed and cannot be accepted", async () => {
	const network = await S.tenant("sending_network"),
		addressee = await S.identity(network, "admin");
	const fresh = async () => {
		const plant = await S.tenant("plant"),
			owner = await S.identity(plant);
		return { plant, owner, i: await invite(owner, network, addressee.email) };
	};
	const expired = await fresh();
	await S.db.execute(
		sql`UPDATE invitation SET created_at=clock_timestamp()-interval '31 days' WHERE id=${sql.param(expired.i.invitationId)}`,
	);
	const revoked = await fresh();
	await S.call("associations.revokeInvitation", revoked.owner, S.command({ invitationId: revoked.i.invitationId }));
	const answered = await fresh();
	await decline(addressee, answered.i.invitationId);

	assert.deepEqual(await received(addressee), []);
	await assert.rejects(accept(addressee, expired.i.invitationId), /unavailable/);
	await assert.rejects(accept(addressee, revoked.i.invitationId, "2"), /unavailable/);
	await assert.rejects(accept(addressee, answered.i.invitationId, "2"), /unavailable/);
	for (const { plant } of [expired, revoked, answered]) assert.equal(await links(plant, network), 0);
});

test("INV-received-request: a sending church's addressed Admin sees and accepts a plant's request the same way", async () => {
	const plant = await S.tenant("plant"),
		owner = await S.identity(plant),
		church = await S.tenant("sending_church", "First Church"),
		addressee = await S.identity(church, "admin");
	const i = await invite(owner, church, addressee.email);
	const [listed] = await received(addressee);
	assert.equal(listed?.invitationId, i.invitationId);
	assert.equal(listed?.pair.organization.organizationKind, "sending_church");
	assert.equal(Q.acceptedInvitationResult.parse(await accept(addressee, i.invitationId)).status, "accepted");
	assert.deepEqual(await received(addressee), []);
	assert.equal(await links(plant, church), 1);
});
