import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture, key, type Fixture } from "../identity/invitations-support.mts";
import { applyMailCallback } from "../../../packages/domain/src/jobs/webhook.ts";
import { and, eq, isNull, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { dashboardReader } from "../../../packages/domain/src/dashboard/index.ts";
import type { TransportOutcome } from "../../../packages/domain/src/jobs/mail.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

type Church = Awaited<ReturnType<Fixture["setup"]>>;
const address = () => key() + "@example.test";

async function frame(session: string) {
	const r = await dashboardReader.readAvailableActions(f.db, await f.actor(session));
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.status === "ok" ? r.value : assert.fail();
}
const notSent = async (session: string) => (await frame(session)).notSentInvitations;

async function invite(s: Church, answer: TransportOutcome | null, recipientEmail = address(), from = s.sender) {
	f.setTransport(answer === null ? null : { send: async () => answer, lookup: async () => ({ kind: "unknown" }) });
	const sent = await f.invitations.invite(await f.actor(from.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s.w, role: "member", recipientEmail },
	});
	return sent.invitation.invitationId;
}

const listed = async (s: Church, id: string) =>
	(await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w })).items.find(
		(i) => i.invitationId === id,
	) ?? assert.fail("invitation listed");

async function callback(id: string, type: string, extra: Record<string, unknown> = {}) {
	const body = { type, created_at: new Date().toISOString(), data: { email_id: id, ...extra } };
	return applyMailCallback(f.db, new TextEncoder().encode(JSON.stringify(body)), randomUUID());
}

test("INV-overview-invite-not-sent: each Not sent reason counts once on the Overview, the same as on Seats", async () => {
	const refused = await f.setup();
	const r = await invite(refused, { kind: "refused", retryable: false });
	await f.dispatch();
	assert.deepEqual((await listed(refused, r)).delivery, { state: "not_sent", reason: "refused" });
	assert.equal(await notSent(refused.sender.session), 1);

	const failed = await f.setup();
	const leaver = await f.account();
	await f.seat(leaver, failed.w, "admin");
	const x = await invite(failed, null, address(), leaver);
	await f.admin
		.update(t.seat)
		.set({ ended_at: new Date() })
		.where(and(eq(t.seat.account_id, leaver.id), isNull(t.seat.ended_at)));
	await f.dispatch();
	assert.deepEqual((await listed(failed, x)).delivery, { state: "not_sent", reason: "failed" });
	assert.equal(await notSent(failed.sender.session), 1);

	const bounced = await f.setup();
	const provider = "re_" + randomUUID();
	const blockedAddress = address();
	const b = await invite(bounced, { kind: "accepted", id: provider }, blockedAddress);
	await f.dispatch();
	assert.equal(await notSent(bounced.sender.session), 0);
	const blocked = await f.setup();
	const k = await invite(blocked, null, blockedAddress);
	assert.equal((await callback(provider, "email.bounced", { bounce: { type: "Permanent" } })).result, "applied");
	await f.dispatch();
	assert.deepEqual((await listed(bounced, b)).delivery, { state: "not_sent", reason: "bounced" });
	assert.deepEqual((await listed(blocked, k)).delivery, { state: "not_sent", reason: "blocked" });
	assert.equal(await notSent(bounced.sender.session), 1);
	assert.equal(await notSent(blocked.sender.session), 1);

	await invite(refused, { kind: "refused", retryable: false });
	await f.dispatch();
	assert.equal(await notSent(refused.sender.session), 2);
	const read = JSON.stringify(await frame(refused.sender.session));
	assert.doesNotMatch(read, /@example\.test|re_|refused|not_sent/);
});

test("INV-overview-invite-not-sent: Sending, Delayed and Sent invitations, or none, give a zero count and the base setup step", async () => {
	const s = await f.setup();
	const empty = await frame(s.sender.session);
	assert.equal(empty.notSentInvitations, 0);
	assert.ok(empty.setup.gaps.includes("invite_team"));

	const sending = await invite(s, null);
	assert.equal((await listed(s, sending)).delivery.state, "sending");
	const retrying = await invite(s, { kind: "refused", retryable: true, retryAfterSeconds: 600 });
	await f.dispatch();
	assert.equal((await listed(s, retrying)).delivery.state, "sending");
	const delayed = await invite(s, { kind: "unknown" });
	await f.dispatch();
	await f.admin.execute(
		sql`UPDATE mail SET created_at=clock_timestamp()-interval '11 minutes' WHERE logical_key LIKE ${`invitation/${delayed}/%`}`,
	);
	assert.equal((await listed(s, delayed)).delivery.state, "delayed");
	const sent = await invite(s, { kind: "accepted", id: "re_" + randomUUID() });
	await f.dispatch();
	assert.equal((await listed(s, sent)).delivery.state, "sent");

	const after = await frame(s.sender.session);
	assert.equal(after.notSentInvitations, 0);
	assert.ok(!after.setup.gaps.includes("invite_team"));
});

test("INV-overview-invite-not-sent: an Owner and an Admin get the count, a Member gets zero", async () => {
	const s = await f.setup();
	const admin = await f.account(),
		member = await f.account();
	await f.seat(admin, s.w, "admin");
	await f.seat(member, s.w, "member");
	await invite(s, { kind: "refused", retryable: false });
	await f.dispatch();
	assert.equal(await notSent(s.sender.session), 1);
	assert.equal(await notSent(admin.session), 1);
	const seen = await frame(member.session);
	assert.equal(seen.notSentInvitations, 0);
	assert.equal(seen.role, "member");
});

test("INV-overview-invite-not-sent: after a resend or a revoke the count drops to zero", async () => {
	const s = await f.setup();
	const resent = await invite(s, { kind: "refused", retryable: false });
	const revoked = await invite(s, { kind: "refused", retryable: false });
	await f.dispatch();
	assert.equal(await notSent(s.sender.session), 2);

	await f.invitations.resend(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: (await listed(s, resent)).revision,
		input: { invitationId: resent },
	});
	assert.equal((await listed(s, resent)).delivery.state, "sending");
	assert.equal(await notSent(s.sender.session), 1);

	await f.invitations.revoke(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: (await listed(s, revoked)).revision,
		input: { invitationId: revoked },
	});
	assert.equal(await notSent(s.sender.session), 0);
});
