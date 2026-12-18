import { addressSuppressed } from "../../../packages/domain/src/jobs/mail.ts";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { sessionId } from "../../../packages/contracts/src/common/values.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { readViewer } from "../../../packages/domain/src/access/session.ts";
import { createInvitationService } from "../../../packages/domain/src/identity/index.ts";
import { claimDue } from "../../../packages/domain/src/jobs/queue.ts";
import { accountPersonProducer } from "../../../packages/domain/src/people/index.ts";
import {
	cancelTurn,
	createConversation,
	evryActor,
	prepareProposal,
	submitTurn,
} from "../../../packages/evry/src/index.ts";
import type { SeedEnvironment } from "../seed-env.mts";
import type { seedOversight } from "./seed.mts";

export async function guestRecords(env: SeedEnvironment, data: Awaited<ReturnType<typeof seedOversight>>) {
	const { admin, runtime, origin } = env;
	const plant = data.plants.harvestPoint;
	const owner = data.seats.harvestPointOwner.accountId;
	const personId = data.harvestPointPerson;
	const [session] = (
		await admin.execute(
			sql`SELECT s.id FROM auth_session s JOIN account a ON a.auth_user_id=s.user_id WHERE a.id=${owner} ORDER BY s.created_at DESC LIMIT 1`,
		)
	).rows;
	const viewer = await readViewer(runtime, sessionId.parse(session?.id));
	assert.ok(viewer?.authority);
	const email = process.env.UI_GUEST_EMAIL ?? "invitee@example.test";
	const inbox: string[] = [];
	const invitations = createInvitationService({
		db: runtime,
		origin,
		budgetSecret: createHmac("sha256", env.secret).update("invitation-budget").digest("hex"),
		people: accountPersonProducer,
		addressBlocked: (email) => addressSuppressed(createHmac("sha256", env.addressKey).update(email).digest("hex")),
		enqueueMail: async (_tx, mail) => {
			assert.equal(mail.recipientEmail, email);
			assert.equal(mail.purpose, "seat_invitation");
			const link = /\S+\/(?:invitation#|join\/)\S+/.exec(mail.text)?.[0];
			assert.ok(link && new URL(link).origin === origin);
			inbox.push(link);
			return randomUUID();
		},
	});
	const [row] = (
		await admin.execute(sql`UPDATE plant SET onboarding_completed_at=now() WHERE id=${plant} RETURNING revision`)
	).rows;
	const sent = await invitations.invite(viewer.authority, {
		requestKey: randomUUID(),
		expectedRevision: String(row?.revision),
		input: { workspace: { kind: "plant", id: plant }, role: "member", recipientEmail: email },
	});
	assert.ok(sent.invitation);
	assert.equal(inbox.length, 1);

	const draft = randomUUID(),
		scheduled = randomUUID(),
		history = randomUUID();
	const audience = { groups: [], teamIds: [], personIds: [personId] };
	await admin.execute(
		sql`UPDATE person SET email='recipient@example.test', adult_classification='adult' WHERE id=${personId}`,
	);
	for (const [id, subject, at] of [
		[draft, "Private draft", null],
		[scheduled, "Future message", sql`now()+interval '2 days'`],
		[history, "Past message", sql`now()-interval '2 days'`],
	] as const) {
		await admin.execute(sql`INSERT INTO communication(id,plant_id,author_id,state,subject,body_html,body_text,audience,scheduled_at)
 VALUES(${id},${plant},${owner},${at ? "scheduled" : "draft"},${subject},'<p>Private directions</p>','Private directions',${JSON.stringify(audience)}::jsonb,${at})`);
	}
	await admin.execute(sql`INSERT INTO mail(id,tenant_id,recipient_person_id,purpose,communication_id,logical_key,payload_hash,audience_hash,state,scheduled_at,created_at)
 SELECT ${randomUUID()},plant_id,${personId},'communication',id,${randomUUID()},'payload','audience','scheduled',scheduled_at,now()
 FROM communication WHERE id=${scheduled}`);
	await admin.execute(sql`INSERT INTO mail(id,tenant_id,recipient_person_id,purpose,communication_id,logical_key,payload_hash,audience_hash,state,address_hash,created_at,sent_at,delivered_at)
 VALUES(${randomUUID()},${plant},${personId},'communication',${history},${randomUUID()},'payload','audience','sent',null,now()-interval '2 days',now()-interval '2 days',now()-interval '2 days')`);

	const actor = evryActor(viewer.authority, viewer.discovery);
	const chat = async () => (await createConversation(runtime, actor, { requestKey: randomUUID() })).id;
	const question = async (id: string) =>
		submitTurn(runtime, actor, id, { requestKey: randomUUID(), text: "Change Marcus Hill's city to Elgin." });
	const idle = await chat(),
		retry = await chat(),
		active = await chat();
	await question(retry);
	assert.ok((await cancelTurn(runtime, actor, retry)).cancelled);
	const turn = await question(active);
	const [job] = await claimDue(runtime, ["assistant_turn"], 1, 300);
	assert.ok(job && job.id === turn.turnId);
	const proposal = await prepareProposal(
		runtime,
		actor,
		{ turnId: job.id, tenantId: job.tenant_id, leaseOwner: job.lease_owner, generation: job.claim_generation },
		active,
		{ operation: "people.updatePerson", input: { personId, patch: { city: "Elgin" } } },
	);
	assert.ok(proposal?.status === "pending");
	await admin.execute(sql`UPDATE job SET lease_until=now()+interval '1 day' WHERE id=${job.id}`);
	return { email, link: inbox[0], draft, scheduled, history, audience, idle, retry, active, proposal };
}
