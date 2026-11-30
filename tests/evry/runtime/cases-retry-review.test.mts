import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { cancelProposal, LIMITS, retryTurn } from "../../../packages/evry/src/index.ts";
import { caseWorld, proposes, sql, type CaseWorld } from "./case-world.mts";

let w: CaseWorld;
before(async () => {
	w = await caseWorld("caseretryreview");
});
after(() => w?.close());

const SAID = "add Maria Lopez maria.lopez@gmail.com, came to vision night, Ana invited her";
const MARIA = {
	displayName: "Maria Lopez",
	email: "maria.lopez@gmail.com",
	source: "vision_meeting",
	sourceDetails: "Ana invited her",
};

test("Try again after a turn stopped past its review keeps one pending review, and approving it adds the person once", async () => {
	const c = await w.church();
	const stopped = await w.ask(c.A, SAID, [proposes("people.createPerson", MARIA), () => "Done."], {
		usage: { input: 0, output: LIMITS.outputTokens },
	});
	assert.deepEqual([stopped.status.state, stopped.status.reason], ["stopped", "output_budget"]);
	const [first] = stopped.proposals;
	assert.ok(first, JSON.stringify(stopped.replies));
	const conversation = stopped.conversation;

	await retryTurn(w.db, c.Aa, conversation, { requestKey: randomUUID() });
	assert.equal((await w.work([proposes("people.createPerson", MARIA), () => "Done."])).outcome, "succeeded");
	const { events } = await w.eventsOf(c.Aa, conversation);
	const retried = events.slice(events.findLastIndex((e) => e.kind === "user_message"));
	assert.deepEqual(
		retried.flatMap((e) =>
			e.kind === "tool_result" ? [(e.body as { result: { proposalId?: string } }).result.proposalId] : [],
		),
		[first.id],
		"the retried turn refers to the same review",
	);
	assert.equal(retried.findLast((e) => e.kind === "status")?.body.state, "completed");
	const pending = await w.rows(sql`SELECT id,state FROM proposal WHERE conversation_id=${conversation}`);
	assert.deepEqual(pending, [{ id: first.id, state: "pending" }], "one pending review for the change");
	assert.equal(
		await w.count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${conversation} AND action='evry.proposal_prepared'`,
		),
		1,
	);

	const { outcome, review } = await w.approve(c.A, first);
	assert.deepEqual([outcome, review.outcome], ["completed", "completed"]);
	assert.equal(await w.effect(), null, "one effect runs");
	assert.equal(
		await w.count(
			sql`SELECT count(*)::int AS n FROM job WHERE kind='evry_effect' AND subject_record_id=${conversation}`,
		),
		1,
	);
	assert.equal(
		await w.count(
			sql`SELECT count(*)::int AS n FROM person WHERE plant_id=${c.P.id} AND display_name='Maria Lopez' AND state='live'`,
		),
		1,
		"one Maria Lopez",
	);
	const later = await w.ask(c.A, SAID, [proposes("people.createPerson", MARIA)], { conversation });
	assert.deepEqual([later.replies[0].error, later.proposals], ["already_applied", []]);
	assert.equal(await w.count(sql`SELECT count(*)::int AS n FROM proposal WHERE conversation_id=${conversation}`), 1);
});

test("a different change, or the same change after its review expired, was declined or went stale, gets its own new review", async () => {
	const c = await w.church();
	const conversation = await w.converse(c.Aa);
	const on = { conversation };
	const rosa = { displayName: "Rosa Diaz", source: "vision_meeting" };
	const first = await w.prepare(c.A, "people.createPerson", rosa, on);
	assert.equal(
		(await w.prepare(c.A, "people.createPerson", rosa, on)).id,
		first.id,
		"an identical pending review is kept",
	);

	const other = await w.prepare(c.A, "people.createPerson", { ...rosa, email: "rosa@example.test" }, on);
	assert.notEqual(other.id, first.id, "a different input is a different change");

	await w.admin.execute(sql`UPDATE proposal SET expires_at=clock_timestamp()-interval '1 second' WHERE id=${first.id}`);
	const afterExpiry = await w.prepare(c.A, "people.createPerson", rosa, on);
	assert.deepEqual(
		[afterExpiry.status, afterExpiry.id === first.id],
		["pending", false],
		"an expired review is not reused",
	);

	assert.equal((await cancelProposal(w.db, c.Aa, afterExpiry.id)).cancelled, true);
	const afterDecline = await w.prepare(c.A, "people.createPerson", rosa, on);
	assert.deepEqual(
		[afterDecline.status, [first.id, afterExpiry.id].includes(afterDecline.id)],
		["pending", false],
		"a declined review is not reused",
	);

	const city = { personId: c.casey, patch: { city: "Oak Park" } };
	const move = await w.prepare(c.A, "people.updatePerson", city, on);
	assert.equal((await w.prepare(c.A, "people.updatePerson", city, on)).id, move.id);
	await w.admin
		.execute(sql`INSERT INTO person_merge(id,tenant_id,source_id,survivor_id,prior,moved,source_revision,survivor_revision,references_digest)
		VALUES(${randomUUID()},${c.P.id},${c.casey},${c.rivera},'{}','{}',1,1,'test')`);
	const afterStale = await w.prepare(c.A, "people.updatePerson", city, on);
	assert.deepEqual(
		[afterStale.status, afterStale.stale, afterStale.id === move.id],
		["pending", null, false],
		"a stale review is not reused",
	);

	const pending = await w.count(
		sql`SELECT count(*)::int AS n FROM proposal WHERE conversation_id=${conversation} AND state='pending' AND expires_at>clock_timestamp()`,
	);
	assert.equal(pending, 4, "Rosa with email, Rosa after decline, the stale move and the new move");
});
