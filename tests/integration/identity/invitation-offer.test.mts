import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";
import { eq, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const denied = (promise: Promise<unknown>) =>
	assert.rejects(promise, (e) => {
		assert.equal(codeOf(e), "invitation_unavailable");
		return true;
	});
const claim = (invitationId: string) => ({ requestKey: key(), expectedRevision: "1", input: { invitationId } });
const verified = (user: unknown, value: boolean) =>
	f.admin.execute(sql`UPDATE auth_user SET email_verified=${value} WHERE id=${user}`);

test("INV-invitations: a signed-in account is offered only the pending seat invitation sent to its own verified email, never its proof", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	const offer = (await f.invitations.offered(s.recipient.session))?.offer;
	assert.equal(offer?.status, "pending");
	assert.ok(offer?.status === "pending" && offer.subject.purpose === "seat");
	assert.equal(offer.invitationId, id);
	assert.equal(offer.subject.role, "member");
	assert.equal(offer.workspaceName, "Synthetic plant");
	assert.equal(JSON.stringify(offer).includes(i.proof), false);

	const stranger = await f.account("pending_domain");
	assert.equal(await f.invitations.offered(stranger.session), null);
	assert.equal(await f.invitations.offered(s.sender.session), null);

	await verified(s.recipient.user, false);
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
	await verified(s.recipient.user, true);
});

test("INV-acceptance: the offered seat invitation is accepted by its addressee without the proof, and by no one else", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	const stranger = await f.account("pending_domain");
	await denied(f.invitations.acceptOffered(stranger.session, claim(id)));
	await assert.rejects(
		f.invitations.acceptOffered(s.recipient.session, { ...claim(id), input: { invitationId: id, proof: i.proof } }),
	);

	const accepted = await f.invitations.acceptOffered(s.recipient.session, claim(id));
	assert.equal(accepted.status, "accepted");
	assert.equal(accepted.seat.role, "member");
	const seats = await f.admin.select().from(t.seat).where(eq(t.seat.account_id, s.recipient.id));
	assert.deepEqual(
		seats.map((r) => ({ plant: r.plant_id, role: r.role, invitation: r.invitation_id, ended: r.ended_at })),
		[{ plant: s.w.id, role: "member", invitation: id, ended: null }],
	);
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
});

test("INV-invitations: a revoked seat invitation is no longer offered", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	await f.invitations.revoke(await f.actor(s.sender.session), claim(id));
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
});
