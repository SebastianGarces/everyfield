import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";
import { applyMailCallback } from "../../../packages/domain/src/jobs/webhook.ts";
import { and, eq, isNull, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { invitationSentResult } from "../../../packages/contracts/src/identity/invitations.ts";
import type { TransportOutcome } from "../../../packages/domain/src/jobs/mail.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

async function invited(answer: TransportOutcome | null = null) {
	const s = await f.setup();
	const owner = await f.actor(s.sender.session);
	const sent = await f.invitations.invite(owner, {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s.w, role: "member", recipientEmail: s.recipient.email },
	});
	f.setTransport(answer === null ? null : { send: async () => answer, lookup: async () => ({ kind: "unknown" }) });
	return { s, owner, id: sent.invitation.invitationId };
}

async function row(r: Awaited<ReturnType<typeof invited>>) {
	const list = await f.invitations.list(await f.actor(r.s.sender.session), { workspace: r.s.w });
	const found = list.items.find((i) => i.invitationId === r.id);
	assert.ok(found, "invitation listed");
	return found;
}

const resend = async (r: Awaited<ReturnType<typeof invited>>) =>
	invitationSentResult.parse(
		await f.invitations.resend(await f.actor(r.s.sender.session), {
			requestKey: key(),
			expectedRevision: (await row(r)).revision,
			input: { invitationId: r.id },
		}),
	);

const refusedWith = (promise: Promise<unknown>, code: string) =>
	assert.rejects(promise, (e) => {
		assert.equal(codeOf(e), code);
		return true;
	});

async function latestMail(id: string) {
	const [m] = await f.admin
		.select()
		.from(t.mail)
		.where(sql`${t.mail.logical_key} LIKE ${`invitation/${id}/%`}`)
		.orderBy(sql`${t.mail.created_at} DESC`)
		.limit(1);
	assert.ok(m, "invitation mail queued");
	return m;
}

async function aged(id: string) {
	const m = await latestMail(id);
	await f.admin
		.update(t.mail)
		.set({ created_at: sql`clock_timestamp()-interval '11 minutes'` })
		.where(eq(t.mail.id, m.id));
}

async function blockedAfterInvite() {
	const provider = "re_" + randomUUID();
	const first = await invited({ kind: "accepted", id: provider });
	await f.dispatch();
	f.setTransport(null);
	const w = await f.workspace(),
		sender = await f.account();
	await f.seat(sender, w);
	const sent = await f.invitations.invite(await f.actor(sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: w, role: "member", recipientEmail: first.s.recipient.email },
	});
	assert.equal((await callback(provider, "email.bounced", { bounce: { type: "Permanent" } })).result, "applied");
	await f.dispatch();
	return {
		s: { w, sender, recipient: first.s.recipient },
		owner: first.owner,
		id: sent.invitation.invitationId,
		bounced: first,
	};
}

async function sentMinutesAgo(id: string, minutes: number) {
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-make_interval(mins => ${minutes})`, resent_at: null })
		.where(eq(t.invitation.id, id));
}

async function unchangedBy(r: Awaited<ReturnType<typeof invited>>, refused: () => Promise<unknown>) {
	const snapshot = async () => {
		const [invitation] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, r.id));
		const [mails] = await f.admin
			.select({ n: sql<number>`count(*)::int` })
			.from(t.mail)
			.where(sql`${t.mail.logical_key} LIKE ${`invitation/${r.id}/%`}`);
		const [attempts] = await f.admin
			.select({ n: sql<number>`count(*)::int` })
			.from(t.admission_attempt)
			.where(eq(t.admission_attempt.workspace_key, r.s.w.id));
		return { invitation, mails: mails?.n, attempts: attempts?.n };
	};
	const before = await snapshot();
	await refused();
	assert.deepEqual(await snapshot(), before);
}

async function callback(id: string, type: string, extra: Record<string, unknown> = {}) {
	const body = { type, created_at: new Date().toISOString(), data: { email_id: id, ...extra } };
	return applyMailCallback(f.db, new TextEncoder().encode(JSON.stringify(body)), randomUUID());
}

test("INV-invitation-delivery: a new invitation reads Sending until the mail job runs, then Sent at the provider's accept time", async () => {
	const r = await invited();
	const before = await row(r);
	assert.equal(before.delivery.state, "sending");
	await f.dispatch();
	const after = await row(r);
	const m = await latestMail(r.id);
	assert.equal(m.state, "accepted");
	assert.deepEqual(after.delivery, { state: "sent", at: m.accepted_at!.toISOString() });
	assert.equal(JSON.stringify(after.delivery).includes(m.provider_message_id ?? "never"), false);
});

test("INV-invitation-delivery: sent and delivered callbacks keep Sent; a later bounce turns the row Not sent, bounced", async () => {
	const provider = "re_" + randomUUID();
	const r = await invited({ kind: "accepted", id: provider });
	await f.dispatch();
	assert.equal((await callback(provider, "email.sent")).result, "applied");
	assert.equal((await row(r)).delivery.state, "sent");
	assert.equal((await callback(provider, "email.delivered")).result, "applied");
	assert.equal((await latestMail(r.id)).state, "sent");
	assert.equal((await row(r)).delivery.state, "sent");
	assert.equal((await callback(provider, "email.bounced", { bounce: { type: "Permanent" } })).result, "applied");
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "bounced" });
});

test("INV-invitation-delivery: a provider refusal that will not be retried reads Not sent, refused", async () => {
	const r = await invited({ kind: "refused", retryable: false });
	await f.dispatch();
	assert.equal((await latestMail(r.id)).state, "refused");
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "refused" });
});

test("INV-invitation-delivery: a refusal that will be retried still reads Sending", async () => {
	const r = await invited({ kind: "refused", retryable: true, retryAfterSeconds: 600 });
	await f.dispatch();
	assert.equal((await latestMail(r.id)).state, "refused");
	assert.equal((await row(r)).delivery.state, "sending");
});

test("INV-invitation-delivery: a mail skipped because the address was blocked after the invite reads Not sent, blocked", async () => {
	const r = await blockedAfterInvite();
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "blocked" });
});

test("INV-invitation-delivery: a mail cancelled because its sender lost the seat reads Not sent, failed", async () => {
	const s = await f.setup();
	const admin = await f.account();
	await f.seat(admin, s.w, "admin");
	const sent = await f.invitations.invite(await f.actor(admin.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s.w, role: "member", recipientEmail: s.recipient.email },
	});
	await f.admin
		.update(t.seat)
		.set({ ended_at: new Date() })
		.where(and(eq(t.seat.account_id, admin.id), isNull(t.seat.ended_at)));
	await f.dispatch();
	const m = await latestMail(sent.invitation.invitationId);
	assert.equal(m.state, "cancelled");
	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	const found = listed.items.find((i) => i.invitationId === sent.invitation.invitationId);
	assert.deepEqual(found?.delivery, { state: "not_sent", reason: "failed" });
});

test("INV-invitation-delivery: a mail still pending or with an unknown provider outcome after 10 minutes reads Delayed, never Sent", async () => {
	const pending = await invited();
	assert.equal((await row(pending)).delivery.state, "sending");
	await aged(pending.id);
	assert.equal((await row(pending)).delivery.state, "delayed");

	const unknown = await invited({ kind: "unknown" });
	await f.dispatch();
	assert.equal((await latestMail(unknown.id)).state, "unknown");
	assert.equal((await row(unknown)).delivery.state, "sending");
	await aged(unknown.id);
	assert.equal((await row(unknown)).delivery.state, "delayed");
});

test("INV-invitation-delivery: Resend on a Not sent row skips the resend wait, reads Sending again, and the 4th send to the address is refused by the 3-in-30-days limit", async () => {
	const r = await invited({ kind: "refused", retryable: false });
	await f.dispatch();
	assert.equal((await row(r)).delivery.state, "not_sent");
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()` })
		.where(eq(t.invitation.id, r.id));

	const second = await resend(r);
	assert.equal(second.invitation.revision, "2");
	assert.equal((await row(r)).delivery.state, "sending");
	await f.dispatch();
	assert.equal((await row(r)).delivery.state, "not_sent");

	await resend(r);
	await f.dispatch();
	assert.equal((await row(r)).delivery.state, "not_sent");
	await refusedWith(resend(r), "invitation_rate_limited");
	assert.equal((await row(r)).revision, "3");
});

test("INV-invitation-delivery: Resend on a Delayed row skips the resend wait", async () => {
	const r = await invited();
	await aged(r.id);
	assert.equal((await row(r)).delivery.state, "delayed");
	assert.equal((await resend(r)).invitation.revision, "2");
	assert.equal((await row(r)).delivery.state, "sending");
});

test("INV-invitation-delivery: Resend on a Sending or Sent row keeps the one-minute resend wait", async () => {
	const r = await invited();
	await refusedWith(resend(r), "invitation_cooldown");
	await f.dispatch();
	assert.equal((await row(r)).delivery.state, "sent");
	await refusedWith(resend(r), "invitation_cooldown");
});

test("INV-invitation-delivery: Resend on a row blocked after a bounce is refused as address_blocked and the row stays Not sent", async () => {
	const r = await blockedAfterInvite();
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "blocked" });
	await refusedWith(resend(r), "address_blocked");
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "blocked" });
	assert.equal((await row(r)).revision, "1");
});

test("INV-invitation-delivery: Resend on a blocked row more than a minute after the last send is refused as address_blocked and the row stays Not sent", async () => {
	const r = await blockedAfterInvite();
	await sentMinutesAgo(r.id, 2);
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "blocked" });
	await refusedWith(resend(r), "address_blocked");
	assert.deepEqual((await row(r)).delivery, { state: "not_sent", reason: "blocked" });
	assert.equal((await row(r)).revision, "1");
});

test("INV-invitation-delivery: Resend on a bounced row whose address is now blocked is refused as address_blocked after the minute", async () => {
	const { bounced } = await blockedAfterInvite();
	await sentMinutesAgo(bounced.id, 2);
	assert.deepEqual((await row(bounced)).delivery, { state: "not_sent", reason: "bounced" });
	await refusedWith(resend(bounced), "address_blocked");
	assert.deepEqual((await row(bounced)).delivery, { state: "not_sent", reason: "bounced" });
});

test("INV-invitation-delivery: a refused Resend on a blocked address queues no mail and leaves the invitation and the send budget unchanged, inside and after the minute", async () => {
	const r = await blockedAfterInvite();
	await sentMinutesAgo(r.id, 0);
	await unchangedBy(r, () => refusedWith(resend(r), "address_blocked"));
	await sentMinutesAgo(r.id, 2);
	await unchangedBy(r, () => refusedWith(resend(r), "address_blocked"));
});

test("INV-invitation-delivery: Resend on a Sent row more than a minute after the last send resends and reads Sending", async () => {
	const r = await invited();
	await f.dispatch();
	assert.equal((await row(r)).delivery.state, "sent");
	await sentMinutesAgo(r.id, 2);
	assert.equal((await resend(r)).invitation.revision, "2");
	assert.equal((await row(r)).delivery.state, "sending");
});
