import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";
import { and, eq, isNull, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const refused = (promise: Promise<unknown>, code: string) =>
	assert.rejects(promise, (e) => {
		assert.equal(codeOf(e), code);
		return true;
	});
const claim = (invitationId: string, revision = "1") => ({
	requestKey: key(),
	expectedRevision: revision,
	input: { invitationId },
});
const rename = (user: unknown, name: string) =>
	f.admin.execute(sql`UPDATE auth_user SET name=${name} WHERE id=${user}`);
const liveSeats = (account: string) =>
	f.admin
		.select({ plant: t.seat.plant_id, role: t.seat.role })
		.from(t.seat)
		.where(and(eq(t.seat.account_id, account), isNull(t.seat.ended_at)));

test("INV-invitations: a new invitee who signs up from the link and confirms the email is offered that invitation and ends seated in its plant", async () => {
	const s = await f.setup(),
		email = key() + "@example.test",
		password = "Synthetic-native-password-1";
	s.recipient.email = email;
	const i = await f.invitation(s),
		native = f.native();
	const registered = await native(
		"register",
		{ kind: "invitation", name: "New invitee", email, password, invitationProof: i.proof, requestKey: key() },
		undefined,
		{ "x-test-ip": "127.0.0.31" },
	);
	assert.deepEqual(await registered.json(), { status: "continue_identity_proof" });
	const [user] = await f.admin.select().from(t.auth_user).where(eq(t.auth_user.email, email));
	assert.ok(user);
	const [account] = await f.admin.select().from(t.account).where(eq(t.account.auth_user_id, user.id));
	assert.equal(account?.registration_state, "pending_domain");
	assert.equal((await native("sign-in/email", { email, password })).status, 200);
	const [session] = await f.admin
		.select({ id: t.auth_session.id })
		.from(t.auth_session)
		.where(eq(t.auth_session.user_id, user.id));
	assert.ok(session);

	assert.equal(await f.invitations.offered(session.id), null, "an unconfirmed address is offered nothing");
	await f.admin.update(t.auth_user).set({ email_verified: true }).where(eq(t.auth_user.id, user.id));
	const offer = (await f.invitations.offered(session.id))?.offer;
	assert.ok(offer?.status === "pending" && offer.subject.purpose === "seat");
	assert.equal(offer.invitationId, i.result.invitation.invitationId);
	assert.equal(offer.workspaceName, "Synthetic plant");

	const accepted = await f.invitations.acceptOffered(session.id, claim(offer.invitationId, offer.revision));
	assert.equal(accepted.seat.kind, "plant");
	assert.deepEqual(await liveSeats(account!.id), [{ plant: s.w.id, role: "member" }]);
	const [after] = await f.admin.select().from(t.account).where(eq(t.account.id, account!.id));
	assert.equal(after?.registration_state, "active");
	assert.equal(await f.invitations.offered(session.id), null);
});

test("INV-invitations: a seatless Discovery account is offered a pending seat invitation to its email and accepts it", async () => {
	const s = await f.setup();
	await f.admin.update(t.account).set({ registration_state: "active" }).where(eq(t.account.id, s.recipient.id));
	await f.admin.insert(t.discovery).values({ id: randomUUID(), account_id: s.recipient.id, revision: "1" });
	const i = await f.invitation(s);
	const offer = (await f.invitations.offered(s.recipient.session))?.offer;
	assert.ok(offer?.status === "pending");
	assert.equal(offer.invitationId, i.result.invitation.invitationId);
	await f.invitations.acceptOffered(s.recipient.session, claim(offer.invitationId));
	assert.deepEqual(await liveSeats(s.recipient.id), [{ plant: s.w.id, role: "member" }]);
});

test("INV-expiry: an expired invitation link says it expired and names its inviter and Owner, the Owner's list shows it expired, and a revoked link stays unavailable", async () => {
	const s = await f.setup(),
		admin = await f.account();
	await f.seat(admin, s.w, "admin");
	await rename(s.sender.user, "Olivia Owner");
	await rename(admin.user, "Adam Admin");
	const command = {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s.w, role: "member", recipientEmail: s.recipient.email },
	};
	const sent = await f.invitations.invite(await f.actor(admin.session), command);
	const id = sent.invitation.invitationId,
		proof = await f.proof(id);
	assert.equal((await f.invitations.describe({ proof })).status, "pending");

	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '720 hours'-interval '1 minute'` })
		.where(eq(t.invitation.id, id));
	const expired = await f.invitations.describe({ proof });
	const [row] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, id));
	assert.deepEqual(expired, {
		status: "expired",
		inviterDescription: "Adam Admin",
		workspaceName: "Synthetic plant",
		ownerName: "Olivia Owner",
		expiresAt: new Date(row!.created_at.getTime() + 30 * 86400000).toISOString(),
	});
	await refused(
		f.invitations.accept(s.recipient.session, { ...claim(id), input: { invitationId: id, proof } }),
		"invitation_unavailable",
	);

	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	assert.deepEqual(
		listed.items.map((item) => [item.invitationId, item.status]),
		[[id, "expired"]],
	);

	const again = await f.invitations.invite(await f.actor(s.sender.session), { ...command, requestKey: key() });
	const [marked] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, id));
	assert.equal(marked?.state, "expired");
	assert.equal((await f.invitations.describe({ proof })).status, "expired");
	const relisted = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	assert.deepEqual(
		relisted.items.map((item) => [item.invitationId, item.status]),
		[[again.invitation.invitationId, "pending"]],
	);

	const fresh = await f.proof(again.invitation.invitationId);
	await f.invitations.revoke(await f.actor(s.sender.session), claim(again.invitation.invitationId));
	assert.deepEqual(await f.invitations.describe({ proof: fresh }), { status: "unavailable" });
});

test("INV-claim: a different signed-in account learns the invited address and is refused, while the invited account that already holds a seat is told one seat per account", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		other = await f.account();
	assert.deepEqual(await f.invitations.fit(other.session, { proof: i.proof }), {
		fit: "other_account",
		recipientEmail: s.recipient.email,
	});
	await refused(f.invitations.accept(other.session, i.claim), "invitation_unavailable");
	assert.deepEqual(await f.invitations.fit(s.recipient.session, { proof: i.proof }), { fit: "recipient" });

	const own = await f.workspace();
	await f.seat(s.recipient, own, "owner");
	await f.admin.update(t.account).set({ registration_state: "active" }).where(eq(t.account.id, s.recipient.id));
	assert.deepEqual(await f.invitations.fit(s.recipient.session, { proof: i.proof }), { fit: "seated" });
	await refused(f.invitations.accept(s.recipient.session, i.claim), "already_seated");
	assert.deepEqual(await liveSeats(s.recipient.id), [{ plant: own.id, role: "owner" }]);
	const [row] = await f.admin
		.select({ state: t.invitation.state })
		.from(t.invitation)
		.where(eq(t.invitation.id, i.result.invitation.invitationId));
	assert.equal(row?.state, "pending");
	assert.equal(await f.invitations.fit(other.session, { proof: "not-a-live-proof" }), null);
});

test("INV-invitations: a resend returns the time it was sent, and the Owner's list shows that sent time", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	const [created] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, id));
	assert.equal(i.result.invitation.sentAt, created!.created_at.toISOString());
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '10 minutes'` })
		.where(eq(t.invitation.id, id));
	const resent = await f.invitations.resend(await f.actor(s.sender.session), claim(id));
	const [row] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, id));
	assert.ok(row?.resent_at && "invitation" in resent);
	assert.equal(resent.invitation.sentAt, row.resent_at.toISOString());
	assert.ok(row.resent_at > row.created_at);
	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	assert.deepEqual(
		listed.items.map((item) => [item.invitationId, item.status, item.sentAt]),
		[[id, "pending", row.resent_at.toISOString()]],
	);
});

test("INV-tenancy: an account with a live organization link is shown its pending seat invitation as linked, and accepting it stays refused", async () => {
	const s = await f.setup(),
		org = await f.workspace("sending_church");
	await f.admin.update(t.account).set({ registration_state: "active" }).where(eq(t.account.id, s.recipient.id));
	await f.admin.insert(t.affiliation).values({
		account_id: s.recipient.id,
		organization_id: org.id,
		accepted_at: new Date(),
		share_people: false,
		share_meetings: false,
		share_tasks: false,
		share_ministry_teams: false,
		share_wiki: false,
		share_activity: false,
		shared_findings: false,
	});
	const i = await f.invitation(s);
	const found = await f.invitations.offered(s.recipient.session);
	assert.equal(found?.linked, true);
	assert.equal(found.offer.status === "pending" && found.offer.invitationId, i.result.invitation.invitationId);
	assert.deepEqual(await f.invitations.fit(s.recipient.session, { proof: i.proof }), { fit: "linked" });
	await refused(
		f.invitations.acceptOffered(s.recipient.session, claim(i.result.invitation.invitationId)),
		"invitation_unavailable",
	);
	assert.deepEqual(await liveSeats(s.recipient.id), []);

	const plain = await f.setup();
	await f.invitation(plain);
	assert.equal((await f.invitations.offered(plain.recipient.session))?.linked, false);
});
