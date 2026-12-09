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
import { conversationState, readReviews } from "../../../packages/evry/src/conversations/store.ts";
import { outcomeOf } from "../../../packages/evry/src/context/compile.ts";
import { reviewsRead } from "../../../packages/evry/src/runtime/tools.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { invitationServiceOn } from "../../../apps/web/src/server/invitations/index.ts";
import { nativePorts } from "../../evry/evals/settings-ports.mts";
import {
	accounts,
	actor,
	admin,
	db,
	plant,
	scripted,
	setup,
	sql,
	teardown,
	work,
} from "../../evry/runtime/support.mts";
import type { LanguageModelV4 } from "../../../packages/evry/node_modules/@ai-sdk/provider/dist/index.js";
import { setServerEnv } from "../../support/server-env.mts";

setServerEnv();
let owner: EvryActor;
let native: NativePorts;
const sentToModel: string[] = [];

const recorded = () => {
	const qualified = scripted();
	if (qualified.status !== "qualified") throw Error("the scripted model is always qualified");
	const model = qualified.model;
	const recording: LanguageModelV4 = {
		...model,
		doGenerate: (options) => {
			sentToModel.push(JSON.stringify(options));
			return model.doGenerate(options);
		},
		doStream: (options) => {
			sentToModel.push(JSON.stringify(options));
			return model.doStream(options);
		},
	};
	return { ...qualified, model: recording };
};

before(async () => {
	await setup();
	owner = await actor("owner");
	native = { ...nativePorts(), invitations: invitationServiceOn };
});
after(teardown);

async function turn(text: string, conversation?: string) {
	const id = conversation ?? (await createConversation(db, owner, { requestKey: randomUUID() })).id;
	await submitTurn(db, owner, id, { requestKey: randomUUID(), text });
	assert.equal(await work(recorded(), { native }), "succeeded");
	return id;
}
async function prepared(text: string, conversation?: string) {
	const id = await turn(text, conversation);
	const proposal = Object.values((await readConversation(db, owner, id)).reviews).find((p) => p?.status === "pending");
	assert.ok(proposal, text);
	return proposal;
}
async function run(text: string, conversation?: string) {
	const proposal = await prepared(text, conversation);
	assert.equal((await readReview(db, owner, proposal.id)).invitationShare, undefined, "no code before approval");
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
const codeOf = async (card: Proposal) => {
	const { rows } = await admin.execute(
		sql`SELECT code FROM invitation WHERE id=${card.receipt?.receiptId}::uuid AND tenant_id=${plant}::uuid`,
	);
	return String(rows[0]!.code);
};
const shareOf = async (card: Proposal) => (await readReview(db, owner, card.id)).invitationShare;
const address = () => `${randomUUID()}@example.test`;

test("a completed invite card reads its pending invitation's code, the same code Seats shows", async () => {
	const card = await run(`invite ${address()} as a Member`);
	const code = await codeOf(card);
	assert.match(code, /^[A-Z0-9]{6}$/);
	assert.deepEqual(card.invitationShare, { code });
	const page = await readConversation(db, owner, card.conversationId);
	assert.deepEqual(page.reviews[card.id]?.invitationShare, { code });
});

test("the card stops showing the code once the invitation is no longer pending", async () => {
	const email = address();
	const revoked = await run(`invite ${email} as an Admin`);
	assert.ok(await shareOf(revoked));
	await run(`revoke the invitation to ${email}`);
	assert.equal(await shareOf(revoked), undefined, "revoked");

	const other = address();
	const replaced = await run(`invite ${other} as a Member`);
	const replacement = await run(`invite ${other} as a Member`);
	assert.equal(await shareOf(replaced), undefined, "replaced by a new invite to the same address");
	assert.deepEqual(await shareOf(replacement), { code: await codeOf(replacement) });

	await admin.execute(
		sql`UPDATE invitation SET created_at=created_at-interval '31 days' WHERE id=${replacement.receipt?.receiptId}::uuid`,
	);
	assert.equal(await shareOf(replacement), undefined, "expired");

	const used = await run(`invite ${address()} as a Member`);
	await admin.execute(sql`UPDATE invitation SET state='accepted' WHERE id=${used.receipt?.receiptId}::uuid`);
	assert.equal(await shareOf(used), undefined, "used");
});

test("only a live Owner or Admin seat reads the code, the same authority as the Seats invitation list", async () => {
	const card = await run(`invite ${address()} as a Member`);
	assert.ok(card.invitationShare);
	const member = await actor("member");
	await assert.rejects(readReview(db, member, card.id));
	await assert.rejects(readConversation(db, member, card.conversationId));

	await admin.execute(
		sql`UPDATE seat SET role='member' WHERE account_id=${accounts.owner.id}::uuid AND plant_id=${plant}::uuid`,
	);
	try {
		const stale = await readReview(db, owner, card.id);
		assert.equal(stale.operation, "seats.invite");
		assert.equal(stale.invitationShare, undefined, "a seat demoted since the session began reads no code");
	} finally {
		await admin.execute(
			sql`UPDATE seat SET role='owner' WHERE account_id=${accounts.owner.id}::uuid AND plant_id=${plant}::uuid`,
		);
	}
	assert.ok(await shareOf(card));
});

test("the code never reaches Evry's model: not its context, its tools or the reviews it reads", async () => {
	sentToModel.length = 0;
	const card = await run(`invite ${address()} as a Member`);
	const code = await codeOf(card);
	await turn("What happened with the changes you proposed?", card.conversationId);

	const state = await conversationState(db, owner, card.conversationId);
	const review = state?.reviews.find((r) => r.id === card.id);
	assert.ok(review);
	assert.equal("invitationShare" in review, false);
	assert.doesNotMatch(outcomeOf(review), new RegExp(code));
	const read = await readReviews(db, owner, card.conversationId, card.id);
	assert.ok(read);
	assert.doesNotMatch(JSON.stringify(read), new RegExp(code));
	assert.doesNotMatch(JSON.stringify(reviewsRead(read.total, read.reviews)), new RegExp(code));

	assert.ok(sentToModel.length > 0);
	for (const sent of sentToModel) {
		assert.doesNotMatch(sent, new RegExp(code));
		assert.doesNotMatch(sent, /\/join\//);
	}
});

test("a completed resend card shows the invitation's unchanged code, and hides it once the invitation is revoked", async () => {
	sentToModel.length = 0;
	const email = address();
	const invited = await run(`invite ${email} as a Member`);
	const code = await codeOf(invited);
	await admin.execute(
		sql`UPDATE invitation SET created_at=created_at-interval '2 minutes' WHERE id=${invited.receipt?.receiptId}::uuid`,
	);
	const resent = await run(`resend the invitation to ${email}`);
	assert.equal(resent.operation, "seats.resendInvitation");
	assert.deepEqual(resent.review.notes, [
		`Everyfield emails ${email} the invitation again. Its code and link stay the same.`,
	]);
	assert.equal(resent.receipt?.receiptId, invited.receipt?.receiptId);
	assert.equal(await codeOf(resent), code, "the resend keeps the code Seats showed");
	assert.deepEqual(resent.invitationShare, { code });
	assert.deepEqual((await readConversation(db, owner, resent.conversationId)).reviews[resent.id]?.invitationShare, {
		code,
	});
	assert.deepEqual(await shareOf(invited), { code }, "the earlier invite card still shows the same code");

	const member = await actor("member");
	await assert.rejects(readReview(db, member, resent.id));

	const state = await conversationState(db, owner, resent.conversationId);
	for (const sent of [...sentToModel, JSON.stringify(state)]) assert.doesNotMatch(sent, new RegExp(code));

	await run(`revoke the invitation to ${email}`);
	assert.equal(await shareOf(resent), undefined, "revoked");
});
