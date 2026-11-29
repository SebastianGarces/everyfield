import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import {
	approveProposal,
	createConversation,
	executeProposal,
	prepareProposal,
	readReview,
	readStagedPhoto,
	submitTurn,
	type EvryActor,
	type Proposal,
} from "../../../../../packages/evry/src/index.ts";
import { verifyPeople } from "../../../../../packages/evry/src/adapters/people/reads/index.ts";
import { transaction } from "../../../../../packages/domain/src/jobs/transaction.ts";
import { claimDue, finishClaim } from "../../../../../packages/domain/src/jobs/queue.ts";
import {
	accounts,
	actor,
	admin,
	bucket,
	db,
	people,
	plant,
	png,
	queries,
	setup,
	sql,
	teardown,
} from "../../../runtime/support.mts";
import type { PrivateStorage } from "../../../../../packages/db/src/schema/storage.ts";

const noReminders = async () => {
	throw Error("unexpected task reminder replan");
};
const noPorts = {
	reminders: noReminders,
	phaseNotices: async () => {
		throw Error("unexpected phase notice");
	},
};

before(setup);
after(teardown);

const counted = (start: number) =>
	queries.slice(start).filter((q) => !/^(BEGIN|COMMIT|ROLLBACK)/i.test(q.trim())).length;

type Photos = ReturnType<typeof bucket>;
type Attached = Awaited<ReturnType<Photos["attach"]>>;
const PREPARES: Record<string, number> = { "people.setPersonPhoto": 2, "people.changeStatus": 4 };
async function turn(who: EvryActor, photos?: Photos, attach: [string, Buffer][] = []) {
	const c = await createConversation(db, who, { requestKey: randomUUID() });
	const attached: Attached[] = [];
	for (const [name, bytes] of attach) attached.push(await photos!.attach(who, c.id, name, bytes));
	const attachments = attached.map(({ id, name }) => ({ id, name }));
	await submitTurn(db, who, c.id, { requestKey: randomUUID(), text: "hold this turn", attachments });
	const [claim] = await claimDue(db, ["assistant_turn"], 1, 240);
	assert.ok(claim);
	const run = {
		turnId: claim.id,
		tenantId: claim.tenant_id,
		leaseOwner: claim.lease_owner,
		generation: claim.claim_generation,
	};
	return {
		conversationId: c.id,
		attached,
		async propose(operation: string, input: unknown) {
			const start = queries.length;
			const proposal = await prepareProposal(db, who, run, c.id, { operation, input });
			assert.equal(counted(start), PREPARES[operation] ?? 1, operation);
			return proposal;
		},
	};
}

async function approveAndRun(who: EvryActor, proposal: Proposal, storage: PrivateStorage | null = null) {
	await approveProposal(db, who, proposal.id, { revision: proposal.revision, digest: proposal.digest }, storage);
	assert.equal(
		(await approveProposal(db, who, proposal.id, { revision: proposal.revision, digest: proposal.digest }, storage))
			.replayed,
		true,
	);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim);
	const start = queries.length;
	const outcome = await executeProposal(
		db,
		{
			jobId: claim.id,
			tenantId: claim.tenant_id,
			leaseOwner: claim.lease_owner,
			generation: claim.claim_generation,
		},
		noPorts,
	);
	const statements = counted(start);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	assert.deepEqual(await claimDue(db, ["evry_effect"], 1, 60), [], "the effect is queued once");
	return { outcome, statements, review: await readReview(db, who, proposal.id) };
}

async function effectAudits(proposalId: string) {
	const r = await admin.execute(
		sql`SELECT actor_id,action,subject_id FROM audit_event WHERE request_key LIKE ${"evry:" + proposalId + ":%"}`,
	);
	return r.rows as { actor_id: string; action: string; subject_id: string }[];
}
async function personRow(id: string) {
	const r = await admin.execute(
		sql`SELECT display_name,city,stage,state,photo_object_id,revision::text FROM person WHERE id=${id}`,
	);
	return r.rows[0] as Record<string, string | null>;
}
async function addPerson(name: string, stage = "prospect") {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		VALUES(${id},${plant},${plant},${name},'other',clock_timestamp(),${stage},'unknown','unknown',1000,'live')`);
	return id;
}
async function openTask(personId: string) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,person_id)
		VALUES(${id},${plant},'Call back','follow_up','medium','not_started',clock_timestamp(),'undated',${personId})`);
	return id;
}

test("INV-budget: a proposed person is created only after approval, once, with its audit row", async () => {
	const owner = await actor("owner");
	const t = await turn(owner);
	const before = (await admin.execute<{ n: number }>(sql`SELECT count(*)::int n FROM person WHERE plant_id=${plant}`))
		.rows[0]!.n;
	const proposal = await t.propose("people.createPerson", { displayName: "Jamie Park", city: "Oak Park" });
	assert.ok(proposal);
	assert.deepEqual(proposal.review, {
		target: null,
		changes: [
			{ field: "displayName", before: null, after: "Jamie Park" },
			{ field: "city", before: null, after: "Oak Park" },
			{ field: "stage", before: null, after: "prospect" },
			{ field: "source", before: null, after: "other" },
			{ field: "adultClassification", before: null, after: "unknown" },
			{ field: "country", before: null, after: "US" },
		],
	});
	const count = async () =>
		(await admin.execute<{ n: number }>(sql`SELECT count(*)::int n FROM person WHERE plant_id=${plant}`)).rows[0]!.n;
	assert.equal(await count(), before, "nothing changes before approval");

	const { outcome, statements, review } = await approveAndRun(owner, proposal);
	assert.equal(outcome, "completed");
	const created = await admin.execute(
		sql`SELECT id,city,stage,country FROM person WHERE plant_id=${plant} AND display_name='Jamie Park'`,
	);
	assert.deepEqual(
		created.rows.map((r) => [r.city, r.stage, r.country]),
		[["Oak Park", "prospect", "US"]],
	);
	assert.equal(await count(), before + 1);
	assert.deepEqual(await effectAudits(proposal.id), [
		{ actor_id: owner.accountId, action: "people.created", subject_id: created.rows[0]!.id },
	]);
	assert.deepEqual([review.status, review.outcome, review.review.target], ["approved", "completed", null]);
	console.log(JSON.stringify({ effect: "people.createPerson", statements }));
	assert.equal(statements, 5);

	const member = await actor("member");
	await assert.rejects(
		() =>
			prepareProposal(
				db,
				member,
				{ turnId: randomUUID(), tenantId: plant, leaseOwner: "x", generation: "1" },
				randomUUID(),
				{
					operation: "people.createPerson",
					input: { displayName: "Nobody" },
				},
			),
		(e: { code?: string }) => e.code === "access_denied",
	);
});

test("INV-budget: a stage change hands the person's open tasks back as reviewed, in a fixed statement count", async () => {
	const owner = await actor("owner");
	const t = await turn(owner);
	const statements: number[] = [];
	for (const tasks of [1, 3]) {
		const id = await addPerson(`Core ${tasks}`, "core_group");
		const taskIds = await Promise.all(Array.from({ length: tasks }, () => openTask(id)));
		const proposal = await t.propose("people.changeStatus", { personId: id, stage: "attendee", reason: "Moved away" });
		assert.ok(proposal);
		assert.deepEqual(proposal.review.changes, [
			{ field: "stage", before: "core_group", after: "attendee" },
			{ field: "reason", before: null, after: "Moved away" },
			{ field: "openTasksNeedingOwner", before: null, after: tasks },
		]);
		const run = await approveAndRun(owner, proposal);
		assert.equal(run.outcome, "completed");
		statements.push(run.statements);
		assert.equal((await personRow(id)).stage, "attendee");
		const handed = await admin.execute(
			sql`SELECT count(*)::int n FROM task WHERE person_id=${id} AND NOT EXISTS(SELECT FROM task_assignee a WHERE a.task_id=task.id) AND revision=2`,
		);
		assert.equal(handed.rows[0]!.n, taskIds.length);
		assert.deepEqual(
			(await effectAudits(proposal.id)).map((a) => a.action),
			["people.stage_changed"],
		);
	}
	console.log(JSON.stringify({ effect: "people.changeStatus", statements }));
	assert.deepEqual(statements, [8, 8], "the effect does not grow with the number of open tasks");

	const proposal = await t.propose("people.changeStatus", {
		personId: people.casey,
		stage: "attendee",
		reason: "Came twice",
	});
	assert.equal(proposal?.review.changes.length, 2);
	const late = await addPerson("Core late", "core_group");
	const review = await t.propose("people.changeStatus", { personId: late, stage: "prospect", reason: "Paused" });
	assert.ok(review);
	await openTask(late);
	const refused = await approveAndRun(owner, review);
	assert.deepEqual(
		[refused.outcome, refused.review.status, refused.review.outcome, (await personRow(late)).stage],
		["reviewing", "pending", null, "core_group"],
	);
	assert.deepEqual(
		refused.review.review.changes.at(-1),
		{ field: "openTasksNeedingOwner", before: null, after: 1 },
		"the new review shows the task the approved one did not",
	);
	assert.deepEqual(await effectAudits(review.id), []);
});

test("AC:PERSONREF-ASSISTANT-VERIFIED-CONTEXT-PROPOSAL-RETIRE a retirement runs once on the reviewed person; its receipt stays and nothing retargets", async () => {
	const owner = await actor("owner");
	const t = await turn(owner);
	const p1 = await addPerson("Alex Rivera (P1)");
	const p2 = await addPerson("Alex Chen (P2)");
	await openTask(p2);
	const proposal = await t.propose("people.deletePerson", { personId: p2, reason: "Duplicate entry" });
	assert.ok(proposal);
	assert.deepEqual(proposal.review, {
		target: { kind: "person", id: p2, label: "Alex Chen (P2)" },
		changes: [
			{ field: "state", before: "live", after: "retired" },
			{ field: "reason", before: null, after: "Duplicate entry" },
			{ field: "openTasksNeedingOwner", before: null, after: 1 },
		],
	});
	const p1Before = await personRow(p1);
	const { outcome, statements, review } = await approveAndRun(owner, proposal);
	assert.equal(outcome, "completed");
	console.log(JSON.stringify({ effect: "people.deletePerson", statements }));
	assert.equal(statements, 9);
	assert.deepEqual([(await personRow(p2)).state, await personRow(p1)], ["retired", p1Before]);
	assert.deepEqual(await effectAudits(proposal.id), [
		{ actor_id: owner.accountId, action: "people.retired", subject_id: p2 },
	]);
	assert.deepEqual([review.outcome, review.review.target, review.review.withheld], ["completed", null, true]);
	assert.ok(review.receipt?.receiptId);
	assert.deepEqual(
		(await verifyPeople(db, owner, [p1, p2])).map((r) => r.id),
		[p1],
	);
	assert.equal(await t.propose("people.deletePerson", { personId: p2, reason: "Again" }), null);
	assert.equal(await t.propose("people.updatePerson", { personId: p2, patch: { city: "Elgin" } }), null);
});

const refusal = (p: Promise<unknown>) =>
	p.then(
		() => "delivered",
		(e: { code?: string }) => e.code,
	);
const fileRow = async (id: string) =>
	(await admin.execute(sql`SELECT purpose,state,sha256,byte_count::int AS bytes FROM file_object WHERE id=${id}::uuid`))
		.rows[0] as { purpose: string; state: string; sha256: string | null; bytes: number | null };

test("AC:PROVIDER48-002 a photo change binds only a photo attached in this conversation, runs once, and can't bind it to a second person; removal releases it", async () => {
	const owner = await actor("owner");
	const photos = bucket();
	const elsewhere = await turn(owner, photos, [["elsewhere.png", png]]);
	const t = await turn(owner, photos, [
		["priya.png", png],
		["notes.csv", Buffer.from("first_name\nPriya")],
	]);
	const [photo, csv] = t.attached as [Attached, Attached];
	const other = await addPerson("Sam Photo");
	const outside = elsewhere.attached[0]!.id;
	assert.equal(
		await refusal(t.propose("people.setPersonPhoto", { personId: people.alexRivera, uploadId: outside })),
		"attachment_elsewhere",
	);
	assert.equal(
		await refusal(t.propose("people.setPersonPhoto", { personId: people.alexRivera, uploadId: csv.id })),
		"attachment_elsewhere",
		"a CSV is not a photo",
	);
	assert.equal(await t.propose("people.removePersonPhoto", { personId: people.alexRivera }), null, "no photo yet");

	const set = await t.propose("people.setPersonPhoto", { personId: people.alexRivera, uploadId: photo.id });
	const rival = await t.propose("people.setPersonPhoto", { personId: other, uploadId: photo.id });
	assert.ok(set && rival);
	assert.deepEqual(set.review.changes, [{ field: "photo", before: null, after: photo.id }]);
	assert.equal((await personRow(people.alexRivera)).photo_object_id, null, "nothing changes before approval");
	const first = await approveAndRun(owner, set, photos.storage);
	assert.equal(first.outcome, "completed");
	assert.equal((await personRow(people.alexRivera)).photo_object_id, photo.id);
	assert.deepEqual(await fileRow(photo.id), {
		purpose: "person_photo",
		state: "ready",
		sha256: createHash("sha256").update(png).digest("hex"),
		bytes: png.length,
	});
	assert.equal(
		await refusal(
			approveProposal(db, owner, rival.id, { revision: rival.revision, digest: rival.digest }, photos.storage),
		),
		"photo_unavailable",
		"the bound photo can't be approved for a second person",
	);
	assert.equal(
		await refusal(t.propose("people.setPersonPhoto", { personId: other, uploadId: photo.id })),
		"attachment_gone",
	);
	assert.equal((await personRow(other)).photo_object_id, null);
	assert.deepEqual(
		(await effectAudits(set.id)).map((a) => a.action),
		["people.updated"],
		"one receipt",
	);

	const remove = await t.propose("people.removePersonPhoto", { personId: people.alexRivera });
	assert.ok(remove);
	assert.deepEqual(remove.review.changes, [{ field: "photo", before: photo.id, after: null }]);
	const second = await approveAndRun(owner, remove);
	assert.equal(second.outcome, "completed");
	assert.equal((await personRow(people.alexRivera)).photo_object_id, null);
	const cleanup = await admin.execute(
		sql`SELECT count(*)::int n FROM job WHERE kind='object_cleanup' AND subject_record_id=${photo.id} AND producer_key=${"person-photo-release/" + photo.id}`,
	);
	assert.equal(cleanup.rows[0]!.n, 1, "the released object is queued for cleanup");
	assert.deepEqual(
		(await effectAudits(remove.id)).map((a) => a.action),
		["people.updated"],
	);
	console.log(
		JSON.stringify({
			effect: "people.setPersonPhoto/removePersonPhoto",
			statements: [first.statements, second.statements],
		}),
	);
	assert.deepEqual([first.statements, second.statements], [7, 6]);
});

test("AC:UI45-003 a photo proposal's owner sees the exact attached photo while the review lasts; approval needs it", async () => {
	const owner = await actor("owner");
	const photos = bucket();
	const other = Buffer.concat([png, Buffer.from("second upload")]);
	const t = await turn(owner, photos, [
		["a.png", png],
		["b.png", other],
		["c.png", png],
	]);
	const [a, b, c] = t.attached as [Attached, Attached, Attached];
	const target = await addPerson("Robin Photo");
	const first = await t.propose("people.setPersonPhoto", { personId: target, uploadId: a.id });
	const second = await t.propose("people.setPersonPhoto", { personId: target, uploadId: b.id });
	assert.ok(first && second);

	const start = queries.length;
	const shown = await readStagedPhoto(db, photos.storage, owner, first.id);
	console.log(JSON.stringify({ read: "evry.readStagedPhoto", statements: counted(start) }));
	assert.equal(counted(start), 2);
	assert.deepEqual([Buffer.from(shown.bytes), shown.mediaType], [png, "image/png"]);
	assert.deepEqual(Buffer.from((await readStagedPhoto(db, photos.storage, owner, second.id)).bytes), other);

	for (const who of ["member", "foreign"] as const)
		assert.equal(await refusal(readStagedPhoto(db, photos.storage, await actor(who), first.id)), "not_found", who);
	await admin.execute(
		sql`UPDATE auth_session SET expires_at=clock_timestamp()-interval '1 second' WHERE id=${accounts.owner.session}`,
	);
	try {
		assert.equal(await refusal(readStagedPhoto(db, photos.storage, owner, first.id)), "not_found", "signed out");
		assert.equal(
			await refusal(
				approveProposal(db, owner, first.id, { revision: first.revision, digest: first.digest }, photos.storage),
			),
			"not_found",
		);
	} finally {
		await admin.execute(
			sql`UPDATE auth_session SET expires_at=clock_timestamp()+interval '1 day' WHERE id=${accounts.owner.session}`,
		);
	}

	photos.objects.delete(b.key);
	assert.equal(await refusal(readStagedPhoto(db, photos.storage, owner, second.id)), "not_found");
	const witness = { revision: second.revision, digest: second.digest };
	assert.equal(await refusal(approveProposal(db, owner, second.id, witness, photos.storage)), "photo_unavailable");
	assert.equal(await refusal(approveProposal(db, owner, second.id, witness, null)), "photo_unavailable");
	assert.equal((await readReview(db, owner, second.id)).status, "pending");
	const third = await t.propose("people.setPersonPhoto", { personId: target, uploadId: c.id });
	assert.ok(third);
	await admin.execute(sql`UPDATE file_object SET state='cleanup' WHERE id=${c.id}`);
	assert.equal(
		await refusal(
			approveProposal(db, owner, third.id, { revision: third.revision, digest: third.digest }, photos.storage),
		),
		"photo_unavailable",
	);
	const queued = await admin.execute(
		sql`SELECT count(*)::int n FROM job WHERE kind='evry_effect' AND (producer_key LIKE ${second.id + ":%"} OR producer_key LIKE ${third.id + ":%"})`,
	);
	assert.equal(queued.rows[0]!.n, 0, "a refused approval queues nothing");

	const begin = queries.length;
	const approved = await approveProposal(
		db,
		owner,
		first.id,
		{ revision: first.revision, digest: first.digest },
		photos.storage,
	);
	console.log(JSON.stringify({ write: "evry.approveProposal(people.setPersonPhoto)", statements: counted(begin) }));
	assert.equal(counted(begin), 4);
	assert.deepEqual([approved.replayed, approved.proposal.status], [false, "approved"]);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim, "the approved photo change is queued");
	const outcome = await executeProposal(
		db,
		{
			jobId: claim.id,
			tenantId: claim.tenant_id,
			leaseOwner: claim.lease_owner,
			generation: claim.claim_generation,
		},
		noPorts,
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	assert.equal(outcome, "completed");
	assert.equal((await personRow(target)).photo_object_id, a.id, "approve saves that exact photo");
	assert.equal(await refusal(readStagedPhoto(db, photos.storage, owner, first.id)), "not_found");
});

test("INV-screen-parity: a person added through Evry gets the Add person form's US country unless the planter names another or none", async () => {
	const owner = await actor("owner");
	const countryOf = async (input: object) => {
		const proposal = await (await turn(owner)).propose("people.createPerson", input);
		assert.ok(proposal);
		return (proposal.review as { changes: { field: string; after: unknown }[] }).changes.find(
			(c) => c.field === "country",
		)?.after;
	};
	assert.equal(await countryOf({ displayName: "Quinn Lee" }), "US");
	assert.equal(await countryOf({ displayName: "Quinn Lee", country: "CA" }), "CA");
	assert.equal(await countryOf({ displayName: "Quinn Lee", country: null }), null);
});
