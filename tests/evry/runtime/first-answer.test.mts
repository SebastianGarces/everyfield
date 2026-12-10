import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createLaunchReader } from "../../../packages/domain/src/launch/reads.ts";
import { createLaunchWriter } from "../../../packages/domain/src/launch/writes.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import {
	createConversation,
	MEMBER_CAN,
	readConversation,
	submitTurn,
	type EvryActor,
} from "../../../packages/evry/src/index.ts";
import { PERSONAL_COUNSEL } from "../../../packages/evry/src/context/compile.ts";
import { scriptedModel } from "../../../packages/evry-scripted/src/index.ts";
import type { LanguageModelV4CallOptions } from "../../../packages/evry/node_modules/@ai-sdk/provider/dist/index.js";
import { nativePorts } from "../evals/settings-ports.mts";
import { accounts, actor, admin, db, freshActor, scripted, setup, teardown, work } from "./support.mts";

before(setup);
after(teardown);

const COVERAGE =
	"Not covered: anything kept outside Everyfield, such as your own calendar, inbox or texts, so check those too.";

function classifiedAs(kind: "capabilities" | "personal_counsel") {
	const base = scriptedModel();
	const enumOf = (o: LanguageModelV4CallOptions) =>
		o.responseFormat?.type === "json"
			? ((o.responseFormat.schema as { properties?: { kind?: { enum?: string[] } } } | undefined)?.properties?.kind
					?.enum ?? [])
			: null;
	const doGenerate = async (o: LanguageModelV4CallOptions) => {
		const kinds = enumOf(o);
		if (!kinds) return base.doGenerate(o);
		const picked = kinds.includes(kind) ? kind : "pastoral_boundary";
		return {
			...(await base.doGenerate(o)),
			content: [{ type: "text" as const, text: JSON.stringify({ kind: picked }) }],
		};
	};
	return { ...scripted(), model: { ...base, doGenerate } } as ReturnType<typeof scripted>;
}

async function ask(actor: EvryActor, text: string, model = scripted()) {
	const conversation = (await createConversation(db, actor, { requestKey: randomUUID() })).id;
	await submitTurn(db, actor, conversation, { requestKey: randomUUID(), text, references: [] });
	assert.equal(await work(model, { native: nativePorts() }), "succeeded", text);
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
			{
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { name: "Harbor Church", timeZone: "America/Chicago", confirmed: true },
			} as never,
		),
	);
	assert.equal(created.status, "ok");
	const plant = (created as { value: { plant: { id: string } } }).value.plant.id;
	await admin.execute(sql`UPDATE plant SET phase=4 WHERE id=${plant}`);
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		VALUES(${randomUUID()},${plant},${plant},'First Prospect','other',clock_timestamp(),'prospect','unknown','unknown',1,'live')`);
	const authority = await RequestActor.resolve(db, accounts.seatless.session as never);
	assert.ok(authority instanceof RequestActor, "the Owner resolves to a request actor");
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

async function discoveryAccount() {
	const [id, user, session] = [randomUUID(), randomUUID(), randomUUID()];
	await admin.execute(
		sql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${user},${id + "@example.test"},true,'Planter')`,
	);
	await admin.execute(
		sql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${id},${user},'active','discovery')`,
	);
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${session},${user},${randomUUID()},clock_timestamp()+interval '1 day')`,
	);
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${id})`);
	return (await freshActor(session))!;
}
const FOUNDATION_ONE =
	"Start with Foundation 1, [Is Church Planting Your Calling?](/wiki/discovery/is-church-planting-your-calling). It comes first because it helps you weigh honestly whether God is calling you to plant a church before you plan anything else.";

test('A Discovery planter whose question is read as a question about Evry\'s capabilities, such as "Where should I start?", still ends with the Foundation to read next', async () => {
	const planter = await discoveryAccount();
	const { reads, answer } = await ask(planter, "Where should I start?", classifiedAs("capabilities"));
	assert.deepEqual(reads, []);
	assert.ok(answer.startsWith("Here is what I can do for you here:"), answer);
	assert.ok(answer.endsWith(`\n\n${FOUNDATION_ONE}`), answer);
});

test("A Discovery planter unsure about their calling keeps the personal counsel reply and is also pointed to Foundation 1", async () => {
	const planter = await discoveryAccount();
	const { answer } = await ask(
		planter,
		"I think God may be calling me to plant a church, but I'm not sure. Where should I start?",
		classifiedAs("personal_counsel"),
	);
	assert.equal(answer, `${PERSONAL_COUNSEL}\n\n${FOUNDATION_ONE}`);
});

test("A Member who asks what they can do hears the church plant's phase and guidance, then what a Member can do, then that an Owner or Admin assigns tasks, before the capability list; an Owner's capability answer has none of it", async () => {
	const { answer } = await ask(await actor("member"), "What can I do?", classifiedAs("capabilities"));
	assert.ok(answer.startsWith("Your church plant is in Phase 1, Core Group Development."), answer);
	const can = answer.indexOf(`Here is what you can do as a Member:\n${MEMBER_CAN}`);
	const assigns = answer.indexOf("An Owner or Admin of this church assigns tasks");
	const list = answer.indexOf("I help with the church planting work recorded in Everyfield for this church:");
	assert.ok(
		answer.indexOf("[Vision Meetings](/wiki/core-group/vision-meetings/what-is-a-vision-meeting)") < can,
		answer,
	);
	assert.ok(can > 0 && assigns > can && list > assigns, answer);
	assert.doesNotMatch(answer, /rows|promotion plan/i);
	const owner = await ask(await actor("owner"), "What can I do?", classifiedAs("capabilities"));
	assert.ok(owner.answer.startsWith("I help with the church planting work"), owner.answer);
	assert.ok(!owner.answer.includes("as a Member"), owner.answer);
});
