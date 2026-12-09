import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createLaunchReader } from "../../../packages/domain/src/launch/reads.ts";
import { createLaunchWriter } from "../../../packages/domain/src/launch/writes.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { createConversation, readConversation, submitTurn, type EvryActor } from "../../../packages/evry/src/index.ts";
import { nativePorts } from "../evals/settings-ports.mts";
import { accounts, admin, db, freshActor, setup, teardown, work } from "./support.mts";

before(setup);
after(teardown);

const COVERAGE =
	"Not covered: anything kept outside Everyfield, such as your own calendar, inbox or texts, so check those too.";

async function ask(actor: EvryActor, text: string) {
	const conversation = (await createConversation(db, actor, { requestKey: randomUUID() })).id;
	await submitTurn(db, actor, conversation, { requestKey: randomUUID(), text, references: [] });
	assert.equal(await work(), "succeeded", text);
	const events = (await readConversation(db, actor, conversation, 0)).events;
	const turn = events.slice(events.findLastIndex((e) => e.kind === "user_message") + 1);
	return {
		reads: turn.flatMap((e) =>
			e.kind === "tool_result" && typeof e.body.operation === "string" ? [e.body.operation] : [],
		),
		answer: turn
			.flatMap((e) => (e.kind === "assistant_text" && typeof e.body.text === "string" ? [e.body.text] : []))
			.join(""),
	};
}

async function preLaunchPlant() {
	const created = await gatedTransaction(db, (tx) =>
		nativePorts().onboarding.createPlant(
			tx,
			{ session: accounts.seatless.session, selected: { kind: "account", id: accounts.seatless.id } } as never,
			{ requestKey: randomUUID(), expectedRevision: "1", input: { name: "Harbor Church", confirmed: true } } as never,
		),
	);
	assert.equal(created.status, "ok");
	const plant = (created as { value: { plant: { id: string } } }).value.plant.id;
	await admin.execute(sql`UPDATE plant SET phase=4 WHERE id=${plant}`);
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		VALUES(${randomUUID()},${plant},${plant},'First Prospect','other',clock_timestamp(),'prospect','unknown','unknown',1,'live')`);
	const authority = await RequestActor.resolve(db, accounts.seatless.session as never);
	const read = await createLaunchReader().readPlan(db, authority);
	assert.equal(read.status, "ok");
	const plan = (read as { value: { plan: { revision: string; today: string } } }).value.plan;
	const date = new Date(Date.parse(`${plan.today}T12:00:00Z`) + 40 * 86_400_000).toISOString().slice(0, 10);
	const scheduled = await createLaunchWriter({ notices: async () => undefined }).schedule(db, authority, {
		requestKey: randomUUID(),
		expectedRevision: plan.revision,
		input: { date, reason: null },
	});
	assert.equal(scheduled.status, "ok", JSON.stringify(scheduled));
	return { owner: (await freshActor(accounts.seatless.session))!, date };
}

test("A Pre-launch Owner with a Launch Sunday date and no tasks, meetings or follow-ups who asks what to focus on hears the countdown and Pre-launch guidance with Wiki links first, then one plain sentence for the empty records, and the coverage line last", async () => {
	const { owner, date } = await preLaunchPlant();
	const { reads, answer } = await ask(owner, `We launch on ${date}. What should I focus on this week?`);
	assert.equal(reads[0], "launch.readCountdown");
	assert.match(answer, /^40 days until Launch Sunday, /);
	const guidance = answer.indexOf("In Pre-launch, the church plant gets ready for Launch Sunday");
	assert.ok(guidance > 0, answer);
	assert.ok(answer.includes("[promotion plan](/wiki/pre-launch/the-promotion-plan)"), answer);
	assert.ok(answer.includes("[preview services](/wiki/pre-launch/pre-launch-services)"), answer);
	const records = answer.indexOf("Here is your week");
	assert.ok(records > guidance, answer);
	assert.ok(
		answer.includes(
			"There are no meetings this week, no people marked for follow-up and no overdue tasks yet (from Meetings, People and Tasks).",
		),
		answer,
	);
	assert.doesNotMatch(answer, /\b0 (?:open|upcoming)\b|No meeting is scheduled|marks no one|no overdue tasks \(from/);
	assert.ok(answer.trimEnd().endsWith(COVERAGE), answer);
});
