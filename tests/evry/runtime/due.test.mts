import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { caseWorld, sql, type CaseWorld } from "./case-world.mts";
import { scriptedModel } from "../../../packages/evry-scripted/src/index.ts";

let w: CaseWorld;
before(async () => {
	w = await caseWorld("evrydue", { now: "2026-12-14T04:00:00Z" });
});
after(() => w?.close());

async function church() {
	const plant = await w.plant({ timezone: "America/New_York" });
	const owner = await w.seated(plant, "owner");
	const c = await w.church({}, { plant, admin: owner });
	await w.admin.execute(sql`UPDATE person SET linked_account_id=${owner.id} WHERE id=${c.casey}`);
	const person = await c.person("Jordan Lee");
	const ask = (text: string, conversation?: string, at?: Date) =>
		w.ask(owner, text, [], { model: scriptedModel(), conversation, at });
	return { owner, person, ask, plant: plant.id };
}
type Turn = Awaited<ReturnType<CaseWorld["ask"]>>;
function due(turn: Turn) {
	assert.equal(turn.proposals.length, 1, turn.text);
	return turn.proposals[0]!.review.changes.find((change) => change.field === "due")?.after;
}

test("INV-calendar: tomorrow and weekday choices use the church day even after midnight UTC", async () => {
	const { ask, person } = await church();
	const follow = await ask("Remind me tomorrow to follow up with Jordan Lee");
	assert.equal(due(follow), "2026-12-14");
	assert.equal(follow.proposals[0]!.review.target?.id, person);
	for (const prefix of ["Remind me to call the venue", "Follow up with Jordan Lee"]) {
		assert.equal(due(await ask(prefix + " tomorrow")), "2026-12-14");
		const at = new Date("2026-12-17T23:00:00Z");
		const question = await ask(prefix + " Thursday at 7 pm", undefined, at);
		assert.deepEqual(question.proposals, []);
		assert.match(question.text, /Dec 17.*Dec 24/);
		assert.equal(due(await ask("December 24", question.conversation, at)), "2026-12-24 7:00 PM ET");
	}
});

test("INV-calendar: a launch answer supplies only the missing anchor for the original reminder", async () => {
	const { ask, plant, person } = await church();
	const question = await ask("Follow up with Jordan Lee the Friday before launch at 3 pm");
	assert.deepEqual(question.proposals, []);
	assert.match(question.text, /Launch Sunday/);
	const review = await ask("Launch is Sunday, December 20, 2026", question.conversation);
	assert.equal(due(review), "2026-12-18 3:00 PM ET");
	assert.equal(review.proposals[0]!.review.target?.id, person);
	assert.equal(
		await w.count(sql`SELECT count(*) AS n FROM launch WHERE plant_id=${plant} AND target_date IS NOT NULL`),
		0,
	);
});

test("INV-dst: neither skipped nor repeated times go to review until chosen, and both occurrences survive approval", async () => {
	const { owner, ask, plant } = await church();
	for (const [prefix, answer, zone, hour] of [
		["Remind me to call the venue", "earlier", "EDT", 5],
		["Follow up with Jordan Lee", "later", "EST", 6],
	] as const) {
		const gap = await ask(prefix + " on March 14, 2027 at 2:30 AM Eastern");
		assert.deepEqual(gap.proposals, []);
		assert.match(gap.text, /1:59 AM EST.*3:00 AM EDT/);
		assert.equal(due(await ask("3 AM", gap.conversation)), "2027-03-14 3:00 AM ET");
		const fold = await ask(prefix + " on November 7, 2027 at 1:30 AM Eastern");
		assert.deepEqual(fold.proposals, []);
		assert.match(fold.text, /1:30 AM EDT.*1:30 AM EST/);
		const unclear = await ask("Which is best?", fold.conversation);
		assert.deepEqual(unclear.proposals, []);
		const selected = await ask(answer, fold.conversation);
		assert.equal(due(selected), `2027-11-07 1:30 AM ${zone}`);
		assert.equal((await w.approve(owner, selected.proposals[0]!)).review.outcome, "completed");
		assert.equal(
			await w.count(
				sql`SELECT count(*) AS n FROM task WHERE plant_id=${plant} AND due_at=${`2027-11-07T0${hour}:30:00Z`}::timestamptz`,
			),
			1,
		);
	}
});

test("INV-calendar: the saved launch anchors the existing owner's task without changing it before approval", async () => {
	const { ask, plant, owner } = await church();
	await w.apply(owner, "tasks.create", { title: "Confirm chairs", due: "2026-12-16", assigneeIds: ["me"] });
	const task = async () =>
		w.rows(sql`SELECT id,due_date::text AS day,due_kind FROM task WHERE plant_id=${plant} AND title='Confirm chairs'`);
	const before = await task();
	for (const [launch, expected] of [
		["2026-12-20", "2026-12-18"],
		["2027-01-03", "2027-01-01"],
	] as const) {
		await w.admin.execute(
			sql`INSERT INTO launch(plant_id,status,target_date) VALUES(${plant},'scheduled',${launch}) ON CONFLICT(plant_id) DO UPDATE SET target_date=excluded.target_date,status='scheduled'`,
		);
		const context = await ask("Find my task titled Confirm chairs");
		const review = await ask("remind me the Friday before launch", context.conversation);
		assert.equal(due(review), expected);
		assert.equal(review.proposals[0]!.review.target?.id, before[0]!.id);
		assert.deepEqual(await task(), before);
	}
});
