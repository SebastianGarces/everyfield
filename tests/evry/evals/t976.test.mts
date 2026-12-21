import "../../support/check-local.mts";
import assert from "node:assert/strict";
import test from "node:test";
import { conversationEvent, turnsOf } from "../../../apps/web/src/features/evry/conversation/model.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { byName, goldenChurch, NEW_GUESTS, SEATS } from "./golden-church.mts";
import { scriptedTurns } from "./scripted-turns.mts";

const splitPrompt = "split the 6 new guests between Carlos and Ana for follow up";
const linkCarlos = sql`UPDATE person SET linked_account_id=${SEATS.carlos.account} WHERE id=${byName("Carlos Mendez").id}`;

test("INV-followups: the Owner reviews one balanced split of unassigned guests only after both people qualify", async (t) => {
	const church = await goldenChurch();
	t.after(() => church.close());
	const { ask, approve } = scriptedTurns(church.db, null);
	const owner = church.actors.owner;
	assert.equal((await ask(owner, splitPrompt)).proposals.length, 0);
	await church.admin.execute(linkCarlos);
	const mismatch = await ask(owner, splitPrompt.replace("Ana", "Ana Gomez"));
	assert.equal(mismatch.proposals.length, 0);
	assert.match(mismatch.answer, /full names/i);
	await church.admin.execute(sql`UPDATE auth_user SET name='Ana Silva' WHERE id=${SEATS.alex.user}`);
	await church.admin.execute(sql`UPDATE person SET display_name='Ana Silva' WHERE id=${byName("Alex Rivera").id}`);
	const ambiguous = await ask(owner, splitPrompt);
	assert.equal(ambiguous.proposals.length, 0);
	assert.match(ambiguous.answer, /full names/i);
	const fullNames = splitPrompt.replace("Carlos and Ana", "Carlos Mendez and Ana Rivera");
	const names = "Carlos Mendez and Ana Rivera";
	assert.equal((await ask(owner, names)).proposals.length, 0);
	const clarified = await ask(owner, names, ambiguous.conversationId);
	assert.equal(clarified.proposals.length, 1);
	const { proposals } = await ask(owner, fullNames);
	assert.equal(proposals.length, 1);
	const [split] = proposals;
	assert.ok(split);
	assert.deepEqual(clarified.proposals[0]?.review.changes, split.review.changes);
	const pairs = split.review.changes.map((c) => [c.field, c.after]);
	assert.deepEqual(pairs.map(([guest]) => guest).sort(), [...NEW_GUESTS].sort());
	for (const name of ["Ana Rivera", "Carlos Mendez"]) assert.equal(pairs.filter(([, who]) => who === name).length, 3);
	const saved = async () =>
		(
			await church.admin.execute(sql`SELECT guest.display_name AS guest, holder.display_name AS holder
		FROM task JOIN task_assignee a ON a.task_id=task.id JOIN person guest ON guest.id=task.person_id
		JOIN person holder ON holder.linked_account_id=a.account_id AND holder.plant_id=task.plant_id
		WHERE guest.display_name IN (${sql.join(
			NEW_GUESTS.map((name) => sql`${name}`),
			sql`,`,
		)})`)
		).rows.map((r) => [r.guest, r.holder]);
	assert.deepEqual(await saved(), []);
	await approve(owner, split);
	assert.deepEqual((await saved()).sort(), pairs.sort());
});

test("INV-followups: the first-time guest result excludes returning guests with open work", async (t) => {
	const church = await goldenChurch();
	t.after(() => church.close());
	await church.admin.execute(
		sql`UPDATE participation SET classification='returning' WHERE person_id=${byName("Isaac Barnes").id}`,
	);
	const { ask } = scriptedTurns(church.db, null);
	const check = async (names: string[]) => {
		const { transcript, answer } = await ask(
			church.actors.owner,
			"who came for the first time last night and still needs a follow up",
		);
		assert.doesNotMatch(answer, /Isaac Barnes/);
		for (const name of names) assert.ok(answer.includes(name));
		if (names.length) assert.match(answer, /Hannah Barnes.*Ana Rivera/);
		else assert.match(answer, /none.*open follow-up/i);
		const events = conversationEvent.array().parse(JSON.parse(transcript));
		const reads = events.filter((e) => e.kind === "tool_result");
		const attendance = reads.find((e) => e.body.operation === "meetings.listAttendance");
		const obligations = reads.find((e) => e.body.operation === "followups.readObligations");
		assert.ok(attendance && obligations);
		const reversed = events.map((e) => {
			if (e === attendance) return { ...e, body: obligations.body };
			if (e === obligations) return { ...e, body: attendance.body };
			return e;
		});
		for (const order of [events, reversed]) {
			const cards = turnsOf(order).flatMap((turn) =>
				turn.blocks.flatMap((block) => (block.kind === "result" ? block.result.rows.map((row) => row.label) : [])),
			);
			assert.deepEqual(cards.sort(), names);
		}
	};
	await check(["Hannah Barnes"]);
	await church.admin.execute(sql`UPDATE task SET status='not_started', completed_at=NULL
		WHERE person_id=${byName("Gavin Barnes").id} AND category='follow_up'`);
	await check(["Gavin Barnes", "Hannah Barnes"]);
	await church.admin.execute(sql`UPDATE participation SET classification='returning'
		WHERE person_id IN (${byName("Gavin Barnes").id}, ${byName("Hannah Barnes").id})`);
	await check([]);
});

test("INV-followups: six unassigned duties with a returning guest do not establish six new guests", async (t) => {
	const church = await goldenChurch();
	t.after(() => church.close());
	await church.admin.execute(linkCarlos);
	await church.admin.execute(
		sql`UPDATE participation SET classification='returning' WHERE person_id=${byName("Fiona Abbott").id}`,
	);
	const { ask } = scriptedTurns(church.db, null);
	const uncertain = await ask(church.actors.owner, splitPrompt);
	assert.equal(uncertain.proposals.length, 0);
	assert.match(uncertain.answer, /which guests/i);
	const five = await ask(church.actors.owner, splitPrompt.replace("6", "5"));
	assert.deepEqual(
		five.proposals.flatMap((p) => p.review.changes.map((c) => c.field)).sort(),
		NEW_GUESTS.filter((name) => name !== "Fiona Abbott").sort(),
	);
});

test("BUG-21b39fcd8: giving all six to one owner keeps the verified guests and respects the full name", async (t) => {
	const church = await goldenChurch();
	t.after(() => church.close());
	const { ask } = scriptedTurns(church.db, null);
	const owner = church.actors.owner;
	await church.admin.execute(sql`UPDATE person SET linked_account_id=NULL WHERE id=${byName("Alex Rivera").id}`);
	await church.admin.execute(linkCarlos);
	const returning = byName("Isaac Barnes").id;
	await church.admin.execute(sql`UPDATE participation SET classification='returning' WHERE person_id=${returning}`);
	await church.admin.execute(
		sql`DELETE FROM task_assignee WHERE task_id IN (SELECT id FROM task WHERE person_id=${returning})`,
	);
	const start = async () => {
		const turn = await ask(owner, "split the 6 new guests between Carlos and Alex for follow up");
		assert.equal(turn.proposals.length, 0);
		assert.match(turn.answer, /give all 6/i);
		return turn.conversationId;
	};
	const conflict = await ask(owner, "give all 5 to Carlos Mendez", await start());
	assert.equal(conflict.proposals.length, 0);
	assert.match(conflict.answer, /which guests/i);
	const wrong = await ask(owner, "give all 6 to Carlos Gomez", await start());
	for (const reply of ["give all 6 to Carlos Mendez", "give them all to Carlos"]) {
		const right = await ask(owner, reply, await start());
		assert.equal(right.proposals.length, 1);
		assert.deepEqual(
			right.proposals.flatMap((p) => p.review.changes.map((c) => [c.field, c.after])).sort(),
			NEW_GUESTS.map((guest) => [guest, "Carlos Mendez"]).sort(),
		);
	}
	assert.equal(wrong.proposals.length, 0);
	assert.match(wrong.answer, /full name/i);
});

test("INV-followups: guest coverage counts people across duties and ignores ordinary tasks and invitations", async (t) => {
	const church = await goldenChurch();
	t.after(() => church.close());
	const { ask } = scriptedTurns(church.db, null);
	const { owner, member } = church.actors;
	const question = "which guests have nobody on them";
	const aaron = byName("Aaron Abbott").id;
	const gavin = byName("Gavin Abbott").id;
	const hannah = byName("Hannah Barnes").id;
	await church.admin.execute(sql`UPDATE participation SET removed_at=now()
		WHERE person_id NOT IN (${aaron}, ${gavin}, ${hannah}) AND presence='attended'`);
	await church.admin
		.execute(sql`INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,presence,classification)
		SELECT plant_id,meeting_id,${aaron},false,'attended','returning' FROM participation WHERE person_id=${hannah}`);
	await church.admin
		.execute(sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,due_date,person_id)
		SELECT plant_id,'Earlier duty','follow_up','medium','not_started',now(),'date_only','2026-01-01',id
		FROM person CROSS JOIN generate_series(1,20) WHERE id=${hannah}`);
	await church.admin.execute(sql`INSERT INTO task_assignee(plant_id,task_id,account_id)
		SELECT plant_id,id,${SEATS.alex.account} FROM task WHERE person_id=${aaron}`);
	await church.admin.execute(sql`UPDATE person SET stage='attendee' WHERE linked_account_id=${SEATS.alex.account}`);
	await church.admin.execute(sql`UPDATE task SET person_id=${gavin} WHERE title='Call the worship leader'`);
	const mixed = await ask(owner, question);
	assert.deepEqual(
		mixed.results.flatMap((r) => r.rows.map((p) => [p.label, p.fields.coverage])),
		[
			["Aaron Abbott", "needs_owner"],
			["Gavin Abbott", "uncovered"],
		],
	);
	assert.equal(mixed.proposals.length, 0);
	const denied = await ask(member, question);
	assert.deepEqual(denied.results, []);
	assert.doesNotMatch(denied.answer, /Abbott|Barnes/);
	await church.admin.execute(sql`UPDATE person SET stage='core_group' WHERE linked_account_id=${SEATS.alex.account}`);
	await church.admin.execute(sql`UPDATE participation SET removed_at=now() WHERE person_id=${gavin}`);
	const covered = await ask(owner, "which guests have no one following up?");
	assert.match(covered.answer, /every guest.*assigned/i);
	assert.deepEqual(
		covered.results.map((r) => r.total),
		[0],
	);
	assert.equal(covered.proposals.length, 0);
});
