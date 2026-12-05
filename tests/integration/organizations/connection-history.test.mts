import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import * as S from "./support.mts";
import * as Q from "../../../packages/contracts/src/organizations/index.ts";
import {
	readSentInvitations,
	readWithdrawnInvitation,
	subjectFacts,
} from "../../../packages/domain/src/organizations/index.ts";
import { liveAccess, RequestActor } from "../../../packages/domain/src/access/index.ts";

after(S.teardown);
type Tenant = Awaited<ReturnType<typeof S.tenant>>;
type Identity = Awaited<ReturnType<typeof S.identity>>;

const as = async (who: { session: string }) => {
	const found = await RequestActor.resolve(S.runtime, who.session as never);
	assert.ok(found instanceof RequestActor);
	return found;
};
const pairOf = (subject: Tenant | Identity, o: Tenant) =>
	"account" in subject
		? { kind: "discovery" as const, accountId: subject.account, organization: o }
		: { kind: "plant" as const, subject, organization: o };
const invite = async (by: Identity, subject: Tenant | Identity, o: Tenant, email: string) =>
	Q.invitationResult.parse(
		await S.call("associations.invite", by, S.command({ pair: pairOf(subject, o), recipientEmail: email })),
	);
type Invitation = ReturnType<typeof Q.invitationResult.parse>;
const accept = async (i: Invitation, by: Identity) => {
	const r = Q.acceptedInvitationResult.parse(
		await S.call(
			"associations.acceptInvitation",
			by,
			S.command({ invitationId: i.invitationId, proof: S.proofs.get(i.invitationId), decision: "accept" as const }),
		),
	);
	if (r.status !== "accepted") throw Error(r.status);
	return r.relationship;
};
const withdraw = (i: Invitation, by: Identity) =>
	S.call("associations.revokeInvitation", by, S.command({ invitationId: i.invitationId }, i.revision));
async function withdrawn(who: Identity, kind: "plant" | "sending_church" | "sending_network", scope: object) {
	const authority = await as(who);
	const viewer = {
		kind,
		session: who.session,
		accountId: who.account,
		selected: who.selected,
		canManage: true,
		access: liveAccess(authority),
	};
	return (await readSentInvitations(S.runtime, authority, viewer, scope)).withdrawn;
}
async function history(by: Identity, scope: object) {
	const h = Q.relationshipHistoryResult.parse(await S.call("associations.getHistory", by, scope));
	if (h.status !== "available") throw Error(h.status);
	return h;
}
async function setting() {
	const plant = await S.tenant("plant", "Harvest");
	const church = await S.tenant("sending_church", "First Church");
	const network = await S.tenant("sending_network", "North Network");
	return {
		plant,
		church,
		network,
		planter: await S.identity(plant, "owner"),
		pastor: await S.identity(church, "owner"),
		director: await S.identity(network, "owner"),
	};
}

test("withdrawing a pending network invitation is recorded as that invitation withdrawn, never as an ended connection or under another organization", async () => {
	const s = await setting();
	await accept(await invite(s.planter, s.plant, s.church, s.pastor.email), s.pastor);
	const pending = await invite(s.planter, s.plant, s.network, s.director.email);
	await withdraw(pending, s.planter);

	const items = (await history(s.planter, { plant: s.plant })).items;
	assert.deepEqual(
		items.map((i) => [i.event, i.pair.organization.id]),
		[["approved", s.church.id]],
	);
	const mine = await withdrawn(s.planter, "plant", { plant: s.plant });
	assert.deepEqual(
		mine.map((w) => [w.invitationId, w.pair.organization.id, w.actor]),
		[[pending.invitationId, s.network.id, { kind: "account", accountId: s.planter.account }]],
	);
	const theirs = await withdrawn(s.director, "sending_network", { organization: s.network });
	assert.deepEqual(
		theirs.map((w) => w.invitationId),
		[pending.invitationId],
	);
	assert.deepEqual(await withdrawn(s.pastor, "sending_church", { organization: s.church }), []);
});

test("an ended connection's history says which side ended it, newest first", async () => {
	const s = await setting();
	const link = await accept(await invite(s.planter, s.plant, s.church, s.pastor.email), s.pastor);
	await S.call(
		"associations.end",
		{ session: s.pastor.session, selected: s.church },
		S.command({ relationshipId: link.id, pair: link.pair, confirmed: true, reason: null }, link.revision),
	);
	const items = (await history(s.planter, { plant: s.plant })).items;
	assert.deepEqual(
		items.map((i) => [i.event, i.by, i.actor]),
		[
			["ended", "organization", { kind: "account", accountId: s.pastor.account }],
			["approved", "organization", { kind: "account", accountId: s.pastor.account }],
		],
	);
});

test("a withdrawn invitation's emailed link says it was withdrawn to anyone holding it, and only that link", async () => {
	const s = await setting();
	const pending = await invite(s.planter, s.plant, s.network, s.director.email);
	const proof = S.proofs.get(pending.invitationId)!;
	assert.equal(await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof }), null);
	await withdraw(pending, s.planter);
	assert.deepEqual(await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof }), {
		inviterDescription: "Harvest",
	});
	assert.equal(
		await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof: proof + "x" }),
		null,
	);
});

test("a Discovery account's connection dates use its own time zone, then the device's, never UTC by default", async () => {
	const explorer = await S.identity();
	const authority = await as(explorer);
	const viewer = {
		kind: "discovery" as const,
		session: explorer.session,
		accountId: explorer.account,
		selected: explorer.selected,
		canManage: true,
		access: liveAccess(authority),
	};
	assert.equal((await subjectFacts(S.runtime, viewer, "America/New_York")).zone, "America/New_York");
	await S.db.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${explorer.account}::uuid`);
	assert.equal((await subjectFacts(S.runtime, viewer, "America/New_York")).zone, "America/Chicago");
});
