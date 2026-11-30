import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { wrapLanguageModel } from "../../../packages/evry/node_modules/ai/dist/index.js";
import type {
	LanguageModelV4,
	LanguageModelV4CallOptions,
} from "../../../packages/evry/node_modules/@ai-sdk/provider/dist/index.js";
import {
	approveProposal,
	cancelProposal,
	projectError,
	cancelTurn,
	createConversation,
	executeProposal,
	openLatestConversation,
	readConversation,
	prepareProposal,
	readReview,
	retryUnresolvedEffects,
	reviseProposal,
	submitTurn,
	type EvryActor,
} from "../../../packages/evry/src/index.ts";
import { waitingOnLock } from "../../support/fixture.mts";
import type { SQL } from "../../../packages/db/src/query.ts";
import { readViewer } from "../../../packages/domain/src/access/session.ts";
import { evryActor } from "../../../packages/evry/src/context/actor.ts";
import { scriptedModel } from "../../../packages/evry-scripted/src/scripted.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { claimDue, finishClaim, recoverLease, type Claim } from "../../../packages/domain/src/jobs/queue.ts";
import {
	accounts,
	actor,
	admin,
	db,
	otherPlant,
	people,
	plant,
	queries,
	setup,
	sql,
	teardown,
	work,
} from "../runtime/support.mts";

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

const lease = (claim: Claim) => ({
	jobId: claim.id,
	tenantId: claim.tenant_id,
	leaseOwner: claim.lease_owner,
	generation: claim.claim_generation,
});
const counted = (start: number) =>
	queries.slice(start).filter((q) => !/^(BEGIN|COMMIT|ROLLBACK)/i.test(q.trim())).length;

async function effects() {
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	if (!claim) return null;
	const start = queries.length;
	const outcome = await executeProposal(db, lease(claim), noPorts);
	const statements = counted(start);
	if (outcome !== "lost")
		await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	return { outcome, statements };
}

async function backendPid(tx: Parameters<Parameters<typeof admin.transaction>[0]>[0]) {
	const [row] = (await tx.execute<{ pid: number }>(sql`SELECT pg_backend_pid() AS pid`)).rows;
	assert.ok(row);
	return row.pid;
}

const CLOCKS = ["clock_timestamp", "statement_timestamp", "transaction_timestamp", "now"];
async function passTime(to: SQL) {
	const [row] = (
		await admin.execute<{ schema: string; shift: string }>(
			sql`SELECT current_schema() AS schema,greatest(interval '0',(${to})-pg_catalog.clock_timestamp()+interval '1 millisecond')::text AS shift`,
		)
	).rows;
	assert.ok(row && /^[a-z0-9_]+$/.test(row.schema) && /^[-0-9:. a-z]+$/.test(row.shift));
	await admin.execute(
		sql.raw(
			CLOCKS.map(
				(fn) =>
					`CREATE OR REPLACE FUNCTION ${row.schema}.${fn}() RETURNS timestamptz LANGUAGE sql ${fn === "clock_timestamp" ? "VOLATILE" : "STABLE"} PARALLEL SAFE AS $$ SELECT pg_catalog.${fn}()+'${row.shift}'::interval $$`,
			).join(";"),
		),
	);
}

async function stalledEffect(
	{ leaseSeconds, lapse }: { leaseSeconds: number; lapse: (claim: Claim) => SQL },
	during: (claim: Claim, stillWaiting: () => Promise<void>) => Promise<void> = async () => {},
) {
	const [claim] = await claimDue(db, ["evry_effect"], 1, leaseSeconds);
	assert.ok(claim);
	let running: Promise<string> | undefined;
	const settled = new AbortController();
	await admin.transaction(async (tx) => {
		await tx.execute(sql`SELECT id FROM plant WHERE id=${plant} FOR UPDATE`);
		const holder = await backendPid(tx);
		running = executeProposal(db, lease(claim), noPorts);
		running.finally(() => settled.abort()).catch(() => {});
		const stillWaiting = async () => {
			if (!(await waitingOnLock(admin, { blockedBy: holder, signal: settled.signal })))
				assert.fail(
					`timing setup did not happen: the executor ended (${await running}) instead of waiting on the held plant lock`,
				);
		};
		await stillWaiting();
		await passTime(lapse(claim));
		const [row] = (await tx.execute<{ passed: boolean }>(sql`SELECT ${lapse(claim)}<=clock_timestamp() AS passed`))
			.rows;
		assert.equal(row?.passed, true, "the lapse happens while the executor waits");
		await during(claim, stillWaiting);
		await stillWaiting();
	});
	const outcome = await running!;
	if (outcome !== "lost")
		await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	return outcome;
}

async function propose(who: EvryActor, text: string) {
	const c = await createConversation(db, who, { requestKey: randomUUID() });
	await submitTurn(db, who, c.id, { requestKey: randomUUID(), text });
	assert.equal(await work(), "succeeded");
	const page = await readConversation(db, who, c.id);
	const card = page.events.find((e) => e.kind === "tool_result" && e.body.operation === "evry.prepareProposal");
	const said = page.events
		.filter((e) => e.kind === "assistant_text")
		.map((e) => e.body.text)
		.join("");
	assert.ok(card, said);
	return { proposal: await readReview(db, who, (card.body.result as { proposalId: string }).proposalId), said };
}

async function person(id: string) {
	const r = await admin.execute(sql`SELECT city,phone,revision::text FROM person WHERE id=${id}`);
	return r.rows[0] as { city: string | null; phone: string | null; revision: string };
}
async function effectAudits(proposalId: string) {
	const r = await admin.execute(
		sql`SELECT id,actor_id,action,after_value FROM audit_event WHERE request_key LIKE ${"evry:" + proposalId + ":%"}`,
	);
	return r.rows as { id: string; actor_id: string; action: string; after_value: Record<string, unknown> }[];
}
async function effectJobs(proposalId: string) {
	const r = await admin.execute(
		sql`SELECT state FROM job WHERE kind='evry_effect' AND producer_key LIKE ${proposalId + ":%"} ORDER BY eligible_at`,
	);
	return r.rows.map((row) => row.state as string);
}
const witness = (p: { revision: number; digest: string }) => ({ revision: p.revision, digest: p.digest });
async function refusal(promise: Promise<unknown>) {
	return promise.then(
		() => "none",
		(error: { code?: string }) => error.code,
	);
}

test("AC:UI45-004 AC:UI45-003 AC:INH-REGRESSION-REVISED-APPROVAL AC:INH-REGRESSION-TEMPLATE-EDIT AC:INH-REGRESSION-CONFIRM-REPLAY AC:UI45-005 AC:AUDIT-002 INV-budget: nothing changes until the exact current revision is approved; then the change runs once with its own audit row", async () => {
	const owner = await actor("owner");
	const before = await person(people.casey);
	const { proposal, said } = await propose(owner, "Change Casey's city to Austin");
	assert.match(said, /Nothing changes until you approve it/);
	assert.deepEqual(
		[proposal.status, proposal.revision, proposal.outcome, proposal.review],
		[
			"pending",
			1,
			null,
			{
				target: { kind: "person", id: people.casey, label: "Casey Reed" },
				changes: [{ field: "city", before: null, after: "Austin" }],
			},
		],
	);
	assert.deepEqual([await person(people.casey), await effectAudits(proposal.id)], [before, []]);
	let start = queries.length;
	await readReview(db, owner, proposal.id);
	assert.equal(counted(start), 1);

	const c = await createConversation(db, owner, { requestKey: randomUUID() });
	await submitTurn(db, owner, c.id, { requestKey: randomUUID(), text: "hold this turn" });
	const [turn] = await claimDue(db, ["assistant_turn"], 1, 240);
	const run = {
		turnId: turn!.id,
		tenantId: turn!.tenant_id,
		leaseOwner: turn!.lease_owner,
		generation: turn!.claim_generation,
	};
	const call = { operation: "people.updatePerson", input: { personId: people.casey, patch: { city: "Elgin" } } };
	start = queries.length;
	assert.equal((await prepareProposal(db, owner, run, c.id, call))?.status, "pending");
	assert.equal(counted(start), 1);
	await cancelTurn(db, owner, c.id);
	assert.equal(await prepareProposal(db, owner, run, c.id, call), null);

	for (const who of ["member", "foreign"] as const) {
		const other = await actor(who);
		assert.equal(await refusal(readReview(db, other, proposal.id)), "not_found");
		assert.equal(await refusal(approveProposal(db, other, proposal.id, witness(proposal), null)), "not_found");
	}

	start = queries.length;
	const revised = await reviseProposal(db, owner, proposal.id, {
		operation: "people.updatePerson",
		revision: 1,
		input: { personId: people.casey, patch: { city: "Denver" } },
	});
	assert.equal(counted(start), 1);
	assert.deepEqual([revised.revision, revised.review.changes], [2, [{ field: "city", before: null, after: "Denver" }]]);
	assert.notEqual(revised.digest, proposal.digest);
	assert.equal(await refusal(approveProposal(db, owner, proposal.id, witness(proposal), null)), "review_changed");
	assert.equal(
		await refusal(approveProposal(db, owner, proposal.id, { revision: 2, digest: proposal.digest }, null)),
		"review_changed",
	);
	assert.deepEqual(await effectJobs(proposal.id), []);

	start = queries.length;
	const first = await approveProposal(db, owner, proposal.id, witness(revised), null);
	assert.equal(counted(start), 1);
	const [a, b] = await Promise.all([
		approveProposal(db, owner, proposal.id, witness(revised), null),
		approveProposal(db, owner, proposal.id, witness(revised), null),
	]);
	assert.deepEqual([first.replayed, a.replayed, b.replayed, first.proposal.status], [false, true, true, "approved"]);
	assert.deepEqual(await effectJobs(proposal.id), ["ready"]);

	const runs = (await Promise.all([effects(), effects()])).filter((r) => r !== null);
	assert.deepEqual(
		runs.map((r) => r.outcome),
		["completed"],
	);
	assert.equal(runs[0]!.statements, 6);
	const audits = await effectAudits(proposal.id);
	const done = await readReview(db, owner, proposal.id);
	assert.deepEqual(
		[(await person(people.casey)).city, audits.length, audits[0]!.action, audits[0]!.actor_id],
		["Denver", 1, "people.updated", accounts.owner.id],
	);
	assert.deepEqual(audits[0]!.after_value, { fields: ["city"] });
	assert.deepEqual(
		[done.status, done.outcome, done.executing, done.receipt?.receiptId],
		["approved", "completed", false, audits[0]!.id],
	);

	assert.equal((await approveProposal(db, owner, proposal.id, witness(revised), null)).proposal.outcome, "completed");
	assert.equal((await retryUnresolvedEffects(db, owner, proposal.id)).retried, false);
	const cancel = await cancelProposal(db, owner, proposal.id);
	assert.deepEqual([cancel.cancelled, cancel.proposal.outcome], [false, "completed"]);
	assert.equal(await effects(), null);
	assert.deepEqual([(await effectAudits(proposal.id)).length, await effectJobs(proposal.id)], [1, ["succeeded"]]);
});

test("AC:INH-REGRESSION-EXPIRED-APPROVAL AC:UI45-004 AC:SEC-12 an approval at or after expiry, even one that lapses while the effect waits, or a cancelled one, starts nothing", async () => {
	const owner = await actor("owner");
	const before = await person(people.casey);
	const { proposal } = await propose(owner, "Change Casey's phone to 555-0100");
	await admin.execute(sql`UPDATE proposal SET expires_at=clock_timestamp() WHERE id=${proposal.id}`);
	assert.equal(await refusal(approveProposal(db, owner, proposal.id, witness(proposal), null)), "review_expired");
	assert.equal((await readReview(db, owner, proposal.id)).status, "expired");

	const fresh = await reviseProposal(db, owner, proposal.id, {
		operation: "people.updatePerson",
		revision: 1,
		input: { personId: people.casey, patch: { phone: "555-0100" } },
	});
	const [clock] = (await admin.execute<{ now: string }>(sql`SELECT clock_timestamp()::text AS now`)).rows;
	assert.ok(clock);
	assert.ok(fresh.expiresAt.getTime() - Date.parse(clock.now) > 14 * 60_000);
	await approveProposal(db, owner, proposal.id, witness(fresh), null);
	await admin.execute(sql`UPDATE proposal SET expires_at=clock_timestamp() WHERE id=${proposal.id}`);
	assert.equal((await effects())?.outcome, "expired");
	const lapsed = await readReview(db, owner, proposal.id);
	assert.deepEqual([lapsed.status, lapsed.outcome], ["expired", null]);
	assert.equal(await refusal(retryUnresolvedEffects(db, owner, proposal.id)), "review_expired");

	const late = await reviseProposal(db, owner, proposal.id, {
		operation: "people.updatePerson",
		revision: 2,
		input: { personId: people.casey, patch: { phone: "555-0100" } },
	});
	await approveProposal(db, owner, proposal.id, witness(late), null);
	await admin.execute(
		sql`UPDATE proposal SET expires_at=clock_timestamp()+interval '1 minute' WHERE id=${proposal.id}`,
	);
	const outcome = await stalledEffect({
		leaseSeconds: 300,
		lapse: () => sql`(SELECT expires_at FROM proposal WHERE id=${proposal.id})`,
	});
	const waited = await readReview(db, owner, proposal.id);
	assert.deepEqual(
		[outcome, waited.status, waited.outcome, await effectAudits(proposal.id)],
		["expired", "expired", null, []],
	);

	const again = await reviseProposal(db, owner, proposal.id, {
		operation: "people.updatePerson",
		revision: 3,
		input: { personId: people.casey, patch: { phone: "555-0100" } },
	});
	await approveProposal(db, owner, proposal.id, witness(again), null);
	const start = queries.length;
	const cancelled = await cancelProposal(db, owner, proposal.id);
	assert.equal(counted(start), 1);
	assert.deepEqual([cancelled.cancelled, cancelled.proposal.status], [true, "cancelled"]);
	assert.equal(await effects(), null);
	assert.equal(await refusal(approveProposal(db, owner, proposal.id, witness(again), null)), "review_closed");
	assert.deepEqual(
		[await person(people.casey), await effectAudits(proposal.id), await effectJobs(proposal.id)],
		[before, [], ["succeeded", "succeeded", "cancelled"]],
	);
});

test("AC:INH-REGRESSION-REVOKED-SEAT AC:SEC-02 AC:B03-036 AC:SEC-12 INV-tenancy: live authority and the reviewed state are checked again when the effect starts", async () => {
	const owner = await actor("owner");
	const seat = sql`account_id=${accounts.owner.id} AND plant_id IS NOT NULL`;
	const cases: [string, () => Promise<unknown>, () => Promise<unknown>, string][] = [
		[
			"role changed",
			() => admin.execute(sql`UPDATE seat SET role='member' WHERE ${seat}`),
			() => admin.execute(sql`UPDATE seat SET role='owner' WHERE ${seat}`),
			"access_denied",
		],
		[
			"seat ended",
			() => admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE ${seat}`),
			() => admin.execute(sql`UPDATE seat SET ended_at=NULL WHERE ${seat}`),
			"access_denied",
		],
		[
			"person retired since the review",
			() =>
				admin.execute(
					sql`UPDATE person SET state='retired',retired_at=clock_timestamp(),revision=revision+1 WHERE id=${people.alexChen}`,
				),
			() =>
				admin.execute(
					sql`UPDATE person SET state='live',retired_at=NULL,revision=revision+1 WHERE id=${people.alexChen}`,
				),
			"access_denied",
		],
	];
	for (const [name, change, restore, code] of cases) {
		const { proposal } = await propose(owner, "Change Chen's city to Joliet");
		await approveProposal(db, owner, proposal.id, witness(proposal), null);
		await change();
		const expected = (await person(people.alexChen)).city;
		const ran = await effects();
		await restore();
		const after = await readReview(db, owner, proposal.id);
		assert.deepEqual(
			[
				ran?.outcome,
				after.outcome,
				after.receipt?.code,
				(await person(people.alexChen)).city,
				await effectAudits(proposal.id),
			],
			["refused", "refused", code, expected, []],
			name,
		);
		assert.equal(await refusal(retryUnresolvedEffects(db, owner, proposal.id)), "review_closed", name);
	}

	const session = randomUUID();
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${session},${accounts.owner.user},${randomUUID()},clock_timestamp()+interval '1 hour')`,
	);
	const second = evryActor((await readViewer(db, session as never))!.authority!);
	const { proposal } = await propose(owner, "Change Chen's city to Joliet");
	await approveProposal(db, second, proposal.id, witness(proposal), null);
	await admin.execute(sql`DELETE FROM auth_session WHERE id=${session}`);
	assert.equal((await effects())?.outcome, "refused");
	assert.deepEqual(
		[(await readReview(db, owner, proposal.id)).receipt?.code, await effectAudits(proposal.id)],
		["access_denied", []],
	);
});

test("AC:EVRY-LEASE-FENCE AC:INH-REGRESSION-RETRY AC:INH-EDGES-12: an executor stalled before or after its first check cannot publish once its claim is replaced; a retry never repeats a completed effect", async () => {
	const owner = await actor("owner");
	const { proposal } = await propose(owner, "Change Rivera's city to Naperville");
	await approveProposal(db, owner, proposal.id, witness(proposal), null);
	assert.equal((await readReview(db, owner, proposal.id)).executing, true);
	let stalled: Claim | undefined;
	const outcome = await stalledEffect(
		{ leaseSeconds: 60, lapse: (claim) => sql`(SELECT lease_until FROM job WHERE id=${claim.id})` },
		async (claim, stillWaiting) => {
			stalled = claim;
			const recovered = await recoverLease(admin);
			await stillWaiting();
			assert.equal(recovered, 0);
		},
	);
	assert.equal(outcome, "lost");
	assert.equal(await recoverLease(admin), 1);
	assert.deepEqual([await effectAudits(proposal.id), (await person(people.alexRivera)).city], [[], "Chicago"]);
	assert.equal((await readReview(db, owner, proposal.id)).outcome, "unknown");
	const start = queries.length;
	assert.equal((await retryUnresolvedEffects(db, owner, proposal.id)).retried, true);
	assert.equal(counted(start), 1);
	assert.equal((await effects())?.outcome, "completed");
	assert.equal(await executeProposal(db, lease(stalled!), noPorts), "lost");
	const retry = await retryUnresolvedEffects(db, owner, proposal.id);
	assert.deepEqual([retry.retried, retry.proposal.outcome], [false, "completed"]);
	assert.equal(await effects(), null);
	const audits = await effectAudits(proposal.id);
	assert.deepEqual([audits.length, (await person(people.alexRivera)).city], [1, "Naperville"]);
});

test("AC:UI45-006 AC:EVRY-CONTEXT-BOUNDS a review's fields leave model input once its target is retired during the turn", async () => {
	const owner = await actor("owner");
	const robin = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,city,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		VALUES(${robin},${plant},${plant},'Robin Vale','Oldtown','other',clock_timestamp(),'prospect','unknown','unknown',500,'live')`);
	const calls: LanguageModelV4CallOptions[] = [];
	const model = wrapLanguageModel({
		model: scriptedModel(),
		middleware: { specificationVersion: "v4", transformParams: async ({ params }) => (calls.push(params), params) },
	}) as LanguageModelV4;
	await admin.execute(
		sql.raw(`CREATE FUNCTION f6_retire() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN
			UPDATE person SET state='retired',retired_at=clock_timestamp() WHERE id='${robin}' AND id::text=NEW.review->'target'->>'id';
			RETURN NULL; END$$`),
	);
	await admin.execute(
		sql.raw(`CREATE TRIGGER f6_retire AFTER INSERT ON proposal FOR EACH ROW EXECUTE FUNCTION f6_retire()`),
	);
	const c = await createConversation(db, owner, { requestKey: randomUUID() });
	await submitTurn(db, owner, c.id, { requestKey: randomUUID(), text: "Change Robin's city to Newtown" });
	try {
		assert.equal(await work({ status: "qualified", id: "test", model }), "succeeded");
	} finally {
		await admin.execute(sql.raw(`DROP TRIGGER f6_retire ON proposal; DROP FUNCTION f6_retire()`));
	}
	const page = await readConversation(db, owner, c.id);
	const card = page.events.find((e) => e.kind === "tool_result" && e.body.operation === "evry.prepareProposal");
	assert.ok(card, "a review was prepared before the retirement");
	const last = JSON.stringify(calls.at(-1)!.prompt);
	assert.ok(
		!last.includes("Oldtown") && !last.includes("Robin Vale"),
		"no retired source fields reach the next model call",
	);
	assert.ok(
		JSON.stringify(calls[calls.length - 2]!.prompt).includes("Robin Vale"),
		"the earlier call did see the live row",
	);
	assert.equal(
		(await readReview(db, owner, (card.body.result as { proposalId: string }).proposalId)).review.withheld,
		true,
	);
});

test("AC:EVRY-LEASE-FENCE an executor whose lease expires while it waits for the publication locks does not publish", async () => {
	const owner = await actor("owner");
	const { proposal } = await propose(owner, "Change Chen's city to Aurora");
	await approveProposal(db, owner, proposal.id, witness(proposal), null);
	const before = await person(people.alexChen);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim);
	let running: Promise<string> | undefined;
	await admin.transaction(async (tx) => {
		await tx.execute(sql`SELECT id FROM job WHERE id=${claim.id} FOR UPDATE`);
		running = executeProposal(db, lease(claim), noPorts);
		await waitingOnLock(admin, { blockedBy: await backendPid(tx) });
		await tx.execute(sql`UPDATE job SET lease_until=clock_timestamp()-interval '1 millisecond' WHERE id=${claim.id}`);
	});
	assert.equal(await running!, "lost");
	const after = await readReview(db, owner, proposal.id);
	assert.deepEqual(
		[await effectAudits(proposal.id), (await person(people.alexChen)).city, after.outcome],
		[[], before.city, "unknown"],
	);
});

test("AC:SEC-02 INV-tenancy: a review read takes no lock that a sign-out or session update waits for (C32)", async () => {
	const owner = await actor("owner");
	const { proposal } = await propose(owner, "Change Casey's city to Wheaton");
	await db.transaction(async (tx) => {
		assert.equal((await readReview(tx as unknown as typeof db, owner, proposal.id)).status, "pending");
		await admin.transaction(async (other) => {
			await other.execute(sql`SET LOCAL lock_timeout = '2s'`);
			await other.execute(sql`UPDATE auth_session SET expires_at=expires_at WHERE id=${accounts.owner.session}`);
		});
	});
});

test("INV-effect-recovery: an approved effect that no worker took within 60 s reads as unconfirmed, not as saving; Try again's job is claimed first and runs it once", async () => {
	const owner = await actor("owner");
	const { proposal } = await propose(owner, "Change Casey's city to Elgin");
	await approveProposal(db, owner, proposal.id, witness(proposal), null);
	const queued = await readReview(db, owner, proposal.id);
	assert.deepEqual([queued.executing, queued.outcome], [true, null]);
	await admin.execute(
		sql`UPDATE job SET eligible_at=clock_timestamp()-interval '61 seconds' WHERE kind='evry_effect' AND producer_key LIKE ${proposal.id + ":%"}`,
	);
	const stale = await readReview(db, owner, proposal.id);
	assert.deepEqual([stale.executing, stale.outcome], [false, "unknown"]);
	const start = queries.length;
	assert.equal((await retryUnresolvedEffects(db, owner, proposal.id)).retried, true);
	assert.equal(counted(start), 1);
	assert.deepEqual(await effectJobs(proposal.id), ["superseded", "ready"]);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.equal(await executeProposal(db, lease(claim!), noPorts), "completed");
	const shown = await readReview(db, owner, proposal.id);
	assert.deepEqual([shown.outcome, shown.executing], ["completed", false]);
	assert.equal(await transaction(db, (tx) => finishClaim(tx, claim!, { state: "succeeded" })), true);
	assert.equal(await effects(), null);
	assert.deepEqual([(await effectAudits(proposal.id)).length, (await person(people.casey)).city], [1, "Elgin"]);
});

test("BUG-f52e88212: an effect that ends with an error Evry cannot classify stays unconfirmed instead of 'failed, nothing was changed'; Try again saves it once", async () => {
	const owner = await actor("owner");
	const { proposal } = await propose(owner, "Change Chen's city to Joliet");
	await approveProposal(db, owner, proposal.id, witness(proposal), null);
	await admin.execute(
		sql.raw(`CREATE FUNCTION f6_fail() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'synthetic'; END$$`),
	);
	await admin.execute(
		sql.raw(`CREATE TRIGGER f6_fail BEFORE UPDATE ON person FOR EACH ROW EXECUTE FUNCTION f6_fail()`),
	);
	try {
		assert.equal((await effects())?.outcome, "failed");
	} finally {
		await admin.execute(sql.raw(`DROP TRIGGER f6_fail ON person; DROP FUNCTION f6_fail()`));
	}
	const after = await readReview(db, owner, proposal.id);
	assert.deepEqual([after.outcome, after.receipt, after.executing], ["unknown", null, false]);
	assert.equal((await retryUnresolvedEffects(db, owner, proposal.id)).retried, true);
	assert.equal((await effects())?.outcome, "completed");
	assert.deepEqual([(await effectAudits(proposal.id)).length, (await person(people.alexChen)).city], [1, "Joliet"]);
});

test("INV-budget: a conversation's page read brings every review card's current review, as readReview reads it, in its one statement", async () => {
	const owner = await actor("owner");
	const names = ["Wren Halloway", "Juno Pike", "Indigo Marsh"];
	const ids: Record<string, string> = {};
	for (const [i, name] of names.entries()) {
		ids[name] = randomUUID();
		await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,city,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
			VALUES(${ids[name]},${plant},${plant},${name},'Oldtown','other',clock_timestamp(),'prospect','unknown','unknown',${600 + i},'live')`);
	}
	const c = await createConversation(db, owner, { requestKey: randomUUID() });
	for (const name of names) {
		await submitTurn(db, owner, c.id, {
			requestKey: randomUUID(),
			text: `Change ${name.split(" ")[0]}'s city to Newtown`,
		});
		assert.equal(await work(), "succeeded");
	}
	const cards = (page: { events: { kind: string; sequence: number; body: Record<string, unknown> }[] }) =>
		page.events.flatMap((e) =>
			e.kind === "tool_result" && (e.body.result as { proposalId?: string }).proposalId
				? [{ sequence: e.sequence, id: (e.body.result as { proposalId: string }).proposalId }]
				: [],
		);
	const [pending, expired, withheld] = cards(await readConversation(db, owner, c.id));
	assert.ok(pending && expired && withheld, "each turn prepared one review");
	await admin.execute(sql`UPDATE proposal SET expires_at=clock_timestamp() WHERE id=${expired.id}`);
	await admin.execute(
		sql`UPDATE person SET state='retired',retired_at=clock_timestamp() WHERE id=${ids["Indigo Marsh"]}`,
	);
	const { proposal: theirs } = await propose(await actor("foreign"), "Change Quinn's city to Springfield");
	await admin.execute(sql`WITH c AS (
			UPDATE conversation SET last_sequence=last_sequence+1,updated_at=clock_timestamp() WHERE id=${c.id} RETURNING id,last_sequence
		) INSERT INTO conversation_event(conversation_id,sequence,turn_id,kind,body)
		SELECT id,last_sequence,NULL,'tool_result',${JSON.stringify({ operation: "evry.prepareProposal", result: { operation: "evry.prepareProposal", status: "available", rows: [], total: 0, page: 1, next: null, completeness: "complete", exclusions: [], proposalId: theirs.id } })}::jsonb FROM c`);

	const start = queries.length;
	const page = await readConversation(db, owner, c.id);
	assert.equal(counted(start), 1, "the reviews come in the page read's one statement");
	const opened = await openLatestConversation(db, owner);
	assert.equal(opened?.conversation.id, c.id);
	for (const read of [page, opened!]) {
		assert.deepEqual(Object.keys(read.reviews).sort(), [pending.id, expired.id, withheld.id, theirs.id].sort());
		for (const card of [pending, expired, withheld]) {
			const { now, ...shown } = read.reviews[card.id]!;
			const { now: alsoNow, ...current } = await readReview(db, owner, card.id);
			assert.deepEqual(shown, current);
			assert.ok(now <= alsoNow, "now is the database clock when the page was read");
		}
		assert.deepEqual(
			[pending, expired, withheld].map((card) => [
				read.reviews[card.id]!.status,
				read.reviews[card.id]!.review.withheld,
			]),
			[
				["pending", undefined],
				["expired", undefined],
				["pending", true],
			],
		);
		assert.equal(read.reviews[theirs.id], null);
	}
	assert.equal(await refusal(readReview(db, owner, theirs.id)), "not_found");

	const later = await readConversation(db, owner, c.id, pending.sequence);
	assert.deepEqual(Object.keys(later.reviews).sort(), [expired.id, withheld.id, theirs.id].sort());

	const seat = sql`account_id=${accounts.owner.id} AND plant_id IS NOT NULL`;
	await admin.execute(sql`UPDATE seat SET role='member' WHERE ${seat}`);
	try {
		const member = await actor("owner");
		const read = await readConversation(db, member, c.id);
		assert.deepEqual(Object.values(read.reviews), [null, null, null, null]);
		assert.equal(await refusal(readReview(db, member, pending.id)), "not_found");
	} finally {
		await admin.execute(sql`UPDATE seat SET role='owner' WHERE ${seat}`);
	}
});

test("INV-church-changed: approving the old church's pending proposal after the seat moves church is refused as church_changed and changes nothing", async () => {
	const [id, user, session] = [randomUUID(), randomUUID(), randomUUID()];
	await admin.execute(
		sql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${user},${id + "@example.test"},true,'Mover')`,
	);
	await admin.execute(
		sql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${id},${user},'active','planter')`,
	);
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${session},${user},${randomUUID()},clock_timestamp()+interval '1 day')`,
	);
	const seat = (church: string) =>
		admin.execute(
			sql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES(${id},${church},'admin',clock_timestamp())`,
		);
	const fresh = async () => evryActor((await readViewer(db, session as never))!.authority!);
	await seat(plant);
	const before = await fresh();
	const { proposal } = await propose(before, "Change Chen's city to Joliet");
	const { proposal: theirs } = await propose(await actor("owner"), "Change Chen's city to Joliet");
	const approve = (as: EvryActor, p: { id: string; revision: number; digest: string }) =>
		refusal(approveProposal(db, as, p.id, witness(p), null));
	const missing = { ...proposal, id: randomUUID() };
	const state = async () => {
		const r = await admin.execute(sql`SELECT p.state,p.outcome,p.approved_at,p.job_id,
			(SELECT count(*)::int FROM audit_event a WHERE a.subject_id=p.conversation_id) AS audits,
			(SELECT count(*)::int FROM job j WHERE j.kind='evry_effect') AS jobs FROM proposal p WHERE p.id=${proposal.id}`);
		const row = r.rows[0] as { state: string; outcome: string | null; approved_at: unknown; job_id: string | null };
		return { ...row, city: (await person(people.alexChen)).city, effects: await effectJobs(proposal.id) };
	};

	await admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${id}`);
	const seatless = await fresh();
	assert.equal(seatless.seatId, null);
	for (const as of [seatless, before]) assert.equal(await approve(as, proposal), "not_found");

	await seat(otherPlant);
	const moved = await fresh();
	assert.equal(moved.owner.id, otherPlant);
	const pending = await state();
	assert.equal(pending.state, "pending");
	const thrown = await approveProposal(db, moved, proposal.id, witness(proposal), null).then(
		() => assert.fail("a moved seat must not approve the old church's proposal"),
		(e: unknown) => e,
	);
	const { correlationId, ...body } = projectError(thrown);
	assert.match(correlationId, /^[0-9a-f-]{36}$/);
	assert.deepEqual(body, { code: "church_changed", retry: "never", outcome: "refused" });
	assert.equal(await approve(moved, missing), "not_found");
	assert.equal(await approve(moved, theirs), "not_found");
	assert.deepEqual(
		await state(),
		pending,
		"the proposal stays pending: no approval, effect job, record write or audit row",
	);
	assert.equal(await refusal(readReview(db, moved, proposal.id)), "not_found", "a review read keeps its code");
});
