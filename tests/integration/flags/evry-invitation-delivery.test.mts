import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
	approveProposal,
	createConversation,
	executeProposal,
	readConversation,
	readReview,
	submitTurn,
	type EvryActor,
	type NativePorts,
	type Proposal,
} from "../../../packages/evry/src/index.ts";
import { conversationState } from "../../../packages/evry/src/conversations/store.ts";
import { outcomeOf } from "../../../packages/evry/src/context/compile.ts";
import { localTime } from "../../../packages/evry/src/adapters/clock.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { invitationServiceOn } from "../../../apps/web/src/server/invitations/index.ts";
import { nativePorts } from "../../evry/evals/settings-ports.mts";
import { actor, admin, db, scripted, setup, sql, teardown, work } from "../../evry/runtime/support.mts";
import { setServerEnv } from "../../support/server-env.mts";
import type { SQL } from "../../../packages/db/src/query.ts";

setServerEnv();
let owner: EvryActor;
let native: NativePorts;

before(async () => {
	await setup();
	owner = await actor("owner");
	native = { ...nativePorts(), invitations: invitationServiceOn };
});
after(teardown);

async function prepared(text: string, conversation?: string) {
	const id = conversation ?? (await createConversation(db, owner, { requestKey: randomUUID() })).id;
	await submitTurn(db, owner, id, { requestKey: randomUUID(), text });
	assert.equal(await work(scripted(), { native }), "succeeded");
	const proposal = Object.values((await readConversation(db, owner, id)).reviews).find((p) => p?.status === "pending");
	assert.ok(proposal, text);
	return proposal;
}
async function run(text: string, conversation?: string) {
	const proposal = await prepared(text, conversation);
	await approveProposal(db, owner, proposal.id, { revision: proposal.revision, digest: proposal.digest }, null);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim);
	const outcome = await executeProposal(
		db,
		{ jobId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{
			reminders: async () => undefined,
			phaseNotices: async () => {
				throw Error("unexpected phase notice");
			},
		},
		null,
		native,
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: "succeeded" }));
	assert.equal(outcome, "completed");
	return readReview(db, owner, proposal.id);
}
const deliveryOf = async (card: Proposal) => (await readReview(db, owner, card.id)).invitationDelivery;
const keyOf = (card: Proposal) => `invitation/${card.receipt?.receiptId}/${card.receipt?.revision}`;
async function setMail(card: Proposal, mail: SQL, job: SQL = sql`state=job.state`) {
	const { rows } =
		await admin.execute(sql`WITH m AS (UPDATE mail SET ${mail} WHERE logical_key=${keyOf(card)} RETURNING job_id)
		UPDATE job SET ${job} FROM m WHERE job.id=m.job_id RETURNING job.id`);
	assert.equal(rows.length, 1, keyOf(card));
}
const acceptedAt = async (card: Proposal) => {
	const { rows } = await admin.execute(
		sql`UPDATE mail SET state='accepted',accepted_at=created_at+interval '30 seconds' WHERE logical_key=${keyOf(card)} RETURNING accepted_at`,
	);
	return new Date(String(rows[0]!.accepted_at)).toISOString();
};
const pastCooldown = (card: Proposal) =>
	admin.execute(sql`UPDATE invitation SET created_at=created_at-interval '2 minutes',
		resent_at=resent_at-interval '2 minutes' WHERE id=${card.receipt?.receiptId}::uuid`);
const address = () => `${randomUUID()}@example.test`;

test("an approved invite card reads its own email's delivery: Sending, Delayed past 10 minutes, Sent at the accept time, Not sent per kind", async () => {
	const card = await run(`invite ${address()} as a Member`);
	assert.equal(card.operation, "seats.invite");
	assert.equal(card.invitationDelivery?.state, "sending");
	assert.deepEqual(Object.keys(card.invitationDelivery), ["state", "since"]);

	await setMail(card, sql`created_at=created_at-interval '11 minutes'`);
	assert.equal((await deliveryOf(card))?.state, "delayed");
	await setMail(card, sql`state='unknown'`);
	assert.equal((await deliveryOf(card))?.state, "delayed");

	const at = await acceptedAt(card);
	assert.deepEqual(await deliveryOf(card), { state: "sent", at });
	await setMail(card, sql`state='sent',delivered_at=accepted_at+interval '1 second'`, sql`state='succeeded'`);
	assert.deepEqual(await deliveryOf(card), { state: "sent", at });

	const kinds: [SQL, SQL, string][] = [
		[sql`state='refused',accepted_at=NULL,delivered_at=NULL`, sql`state='failed'`, "refused"],
		[sql`state='failed'`, sql`state='failed'`, "failed"],
		[sql`state='pending'`, sql`state='failed',error_code='suppressed'`, "blocked"],
		[sql`state='sent',accepted_at=created_at,bounced_at=created_at`, sql`state='succeeded',error_code=NULL`, "bounced"],
	];
	for (const [mail, job, reason] of kinds) {
		await setMail(card, mail, job);
		assert.deepEqual(await deliveryOf(card), { state: "not_sent", reason }, reason);
	}
});

test("a resend card reads the new email, and a later resend never changes an earlier card", async () => {
	const email = address();
	const first = await run(`invite ${email} as a Member`);
	const at = await acceptedAt(first);
	await pastCooldown(first);
	const again = await run(`resend the invitation to ${email}`);
	assert.equal(again.operation, "seats.resendInvitation");
	assert.notEqual(keyOf(again), keyOf(first));
	assert.equal(again.invitationDelivery?.state, "sending");
	assert.deepEqual(await deliveryOf(first), { state: "sent", at });

	await setMail(again, sql`state='refused'`, sql`state='failed'`);
	assert.deepEqual(await deliveryOf(again), { state: "not_sent", reason: "refused" });
	assert.deepEqual(await deliveryOf(first), { state: "sent", at });

	const revoked = await run(`revoke the invitation to ${email}`);
	assert.equal(revoked.invitationDelivery, undefined, "only invite and resend cards carry delivery");
});

test("a reader who cannot read the review sees no delivery state", async () => {
	const card = await run(`invite ${address()} as a Member`);
	assert.equal(card.invitationDelivery?.state, "sending");
	const member = await actor("member");
	await assert.rejects(readReview(db, member, card.id));
	await assert.rejects(readConversation(db, member, card.conversationId));
	assert.equal(await conversationState(db, member, card.conversationId), null);
});

test("Evry is told the invitation email's delivery and never says sent before the provider accepted it", async () => {
	const card = await run(`invite ${address()} as a Member`);
	const told = async () => {
		const state = await conversationState(db, owner, card.conversationId);
		const review = state?.reviews.find((r) => r.id === card.id);
		assert.ok(review);
		return outcomeOf(review, "America/Chicago");
	};
	assert.equal(
		await told(),
		"approved and applied: the invitation is saved; its email is still sending and has not been sent yet",
	);

	await submitTurn(db, owner, card.conversationId, {
		requestKey: randomUUID(),
		text: "What happened with the changes you proposed?",
	});
	assert.equal(await work(scripted(), { native }), "succeeded");
	const { events } = await readConversation(db, owner, card.conversationId);
	const said = events.flatMap((e) => (e.kind === "assistant_text" ? [String(e.body.text)] : [])).at(-1) ?? "";
	assert.match(said, /its email is still sending and has not been sent yet/);
	assert.doesNotMatch(said, /email was sent|accepted it/);

	await setMail(card, sql`state='refused'`, sql`state='failed'`);
	assert.equal(
		await told(),
		"approved and applied: the invitation is saved, but its email was not sent (the email provider refused it); it can be resent from Settings, Seats and invitations",
	);
	const at = await acceptedAt(card);
	assert.match(
		await told(),
		new RegExp(`its email was sent: the email provider accepted it at ${localTime(at, "America/Chicago")}`),
	);
});
