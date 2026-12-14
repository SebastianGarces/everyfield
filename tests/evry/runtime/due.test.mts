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

test("INV-calendar: tomorrow uses the church day even after midnight UTC", async () => {
	const { ask, person } = await church();
	const follow = await ask("Remind me tomorrow to follow up with Jordan Lee");
	assert.equal(due(follow), "2026-12-14");
	assert.equal(follow.proposals[0]!.review.target?.id, person);
	assert.equal(due(await ask("Remind me to call the venue tomorrow")), "2026-12-14");
	assert.equal(due(await ask("Follow up with Jordan Lee tomorrow")), "2026-12-14");
});

test("BUG-c08e9d232: either displayed Thursday selects only that date for the original task or person", async () => {
	const { ask, person } = await church();
	const at = new Date("2026-12-17T23:00:00Z");
	for (const prefix of ["Remind me to call the venue", "Follow up with Jordan Lee"]) {
		for (const [answer, day] of [
			["Thu, Dec 17, 2026", 17],
			["Thu, Dec 24, 2026", 24],
			["December 24", 24],
		] as const) {
			const question = await ask(prefix + " Thursday at 7 pm", undefined, at);
			assert.deepEqual(question.proposals, []);
			assert.match(question.text, /Thu, Dec 17, 2026 or Thu, Dec 24, 2026/);
			const selected = await ask(answer, question.conversation, at);
			assert.equal(due(selected), `2026-12-${day} 7:00 PM ET`);
			const { target, changes } = selected.proposals[0]!.review;
			if (prefix.startsWith("Follow")) assert.equal(target?.id, person);
			else assert.equal(changes.find((c) => c.field === "title")?.after, "Call the venue");
		}
		const other = await ask(prefix + " Thursday at 7 pm", undefined, at);
		assert.deepEqual((await ask("Thu, Dec 31, 2026", other.conversation, at)).proposals, []);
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

test("BUG-dcf9b3eaf: copied DST choices preserve the original subject and approved instant", async () => {
	for (const prefix of ["Remind me to call the venue", "Follow up with Jordan Lee"]) {
		const { ask, owner, person, plant } = await church();
		for (const [request, choices, other] of [
			[
				" on March 14, 2027 at 2:30 AM Eastern",
				[
					["Sun, Mar 14, 2027, 1:59 AM EST", "2027-03-14 1:59 AM ET", "2027-03-14T06:59Z"],
					["Sun, Mar 14, 2027, 3:00 AM EDT", "2027-03-14 3:00 AM ET", "2027-03-14T07:00Z"],
				],
				"Sun, Mar 21, 2027, 3:00 AM EDT",
			],
			[
				" on November 7, 2027 at 1:30 AM Eastern",
				[
					["Sun, Nov 7, 2027, 1:30 AM EDT", "2027-11-07 1:30 AM EDT", "2027-11-07T05:30Z"],
					["Sun, Nov 7, 2027, 1:30 AM EST", "2027-11-07 1:30 AM EST", "2027-11-07T06:30Z"],
				],
				"Sun, Nov 14, 2027, 1:30 AM EST",
			],
		] as const) {
			const unrelated = await ask(prefix + request);
			assert.deepEqual((await ask(other, unrelated.conversation)).proposals, []);
			for (const [label, expected, instant] of choices) {
				const question = await ask(prefix + request);
				assert.deepEqual(question.proposals, []);
				assert.ok(question.text.includes(label), question.text);
				const selected = await ask(label, question.conversation);
				assert.equal(due(selected), expected);
				const proposal = selected.proposals[0]!;
				if (prefix.startsWith("Follow")) assert.equal(proposal.review.target?.id, person);
				else assert.equal(proposal.review.changes.find((c) => c.field === "title")?.after, "Call the venue");
				assert.equal((await w.approve(owner, proposal)).review.outcome, "completed");
				assert.equal(
					await w.count(sql`SELECT count(*) AS n FROM task WHERE plant_id=${plant} AND due_at=${instant}::timestamptz`),
					1,
				);
			}
		}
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

test("BUG-e6cc95f51: the whole deadline stays out of the task title and person search in either order", async () => {
	const { ask, person } = await church();
	for (const words of ["at 3 pm tomorrow", "tomorrow at 3 pm", "at 3 pm the day after tomorrow"]) {
		const expected = words.includes("after") ? "2026-12-15 3:00 PM ET" : "2026-12-14 3:00 PM ET";
		const task = await ask("Remind me to call the venue " + words);
		assert.equal(due(task), expected);
		assert.equal(task.proposals[0]!.review.changes.find((c) => c.field === "title")?.after, "Call the venue");
		const follow = await ask("Follow up with Jordan Lee " + words);
		assert.equal(due(follow), expected);
		assert.equal(follow.proposals[0]!.review.target?.id, person);
	}
});

test("BUG-e6cc95f51: conflicting dates wait for a single date before review", async () => {
	const { ask } = await church();
	const question = await ask("Remind me to call the venue tomorrow or Thursday");
	assert.deepEqual(question.proposals, []);
	assert.match(question.text, /date.*\?/i);
	const weekday = await ask("Thursday", question.conversation, new Date("2026-12-17T23:00:00Z"));
	assert.deepEqual(weekday.proposals, []);
	assert.match(weekday.text, /Dec 17.*Dec 24/);
	const task = await ask("second", question.conversation);
	assert.equal(due(task), "2026-12-24");
	assert.equal(task.proposals[0]!.review.changes.find((c) => c.field === "title")?.after, "Call the venue");
});

test("BUG-e6cc95f51: a new request after a launch question gets the ordinary task response", async () => {
	const { ask, owner } = await church();
	await w.apply(owner, "tasks.create", { title: "Confirm chairs", assigneeIds: ["me"] });
	const question = await ask("Remind me to call the venue the Friday before launch");
	assert.match(question.text, /Launch Sunday/);
	const tasks = await ask("Find my tasks", question.conversation);
	assert.deepEqual(tasks.proposals, []);
	assert.equal(tasks.text, (await ask("Find my tasks")).text);
	const again = await ask("Follow up with Jordan Lee the Friday before launch");
	const lookup = await ask("Find my task titled Confirm chairs", again.conversation);
	assert.match(lookup.text, /I found.*Confirm chairs/i);
});

test("BUG-28aae341c: a day before the action and a clock after it form one deadline", async () => {
	const { ask, person } = await church();
	const task = await ask("Remind me tomorrow to call the venue at 3 pm");
	assert.equal(due(task), "2026-12-14 3:00 PM ET");
	assert.equal(task.proposals[0]!.review.changes.find((c) => c.field === "title")?.after, "Call the venue");
	const follow = await ask("Remind me tomorrow to follow up with Jordan Lee at 3 pm");
	assert.equal(due(follow), "2026-12-14 3:00 PM ET");
	assert.equal(follow.proposals[0]!.review.target?.id, person);
	const conflict = await ask("Remind me tomorrow at 2 pm to call the venue at 3 pm");
	assert.deepEqual(conflict.proposals, []);
	assert.match(conflict.text, /time.*\?/i);
	assert.equal(due(await ask("3 pm", conflict.conversation)), "2026-12-14 3:00 PM ET");
});

test("BUG-28aae341c: picking a Sunday leaves the skipped or repeated hour undecided", async () => {
	const { ask } = await church();
	for (const [now, time, dates, times, expected] of [
		["2027-03-07T05:15Z", "2:30", /Mar 7.*Mar 14/, /1:59 AM EST.*3:00 AM EDT/, "2027-03-14 1:59 AM ET"],
		["2027-10-31T04:15Z", "1:30", /Oct 31.*Nov 7/, /1:30 AM EDT.*1:30 AM EST/, "2027-11-07 1:30 AM EDT"],
	] as const) {
		const at = new Date(now);
		for (const prefix of ["Remind me to call the venue", "Follow up with Jordan Lee"]) {
			const day = await ask(prefix + " Sunday at " + time + " AM Eastern", undefined, at);
			assert.deepEqual(day.proposals, []);
			assert.match(day.text, dates);
			const hour = await ask("second", day.conversation, at);
			assert.equal(hour.proposals.length, 0, hour.text);
			assert.match(hour.text, times);
			assert.equal(due(await ask("first", day.conversation, at)), expected);
		}
	}
});
