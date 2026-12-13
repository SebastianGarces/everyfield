import assert from "node:assert/strict";
import test from "node:test";
import { conversationEvent, turnsOf } from "../../../apps/web/src/features/evry/conversation/model.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { byName, goldenChurch, NEW_GUESTS, SEATS } from "./golden-church.mts";
import { scriptedTurns } from "./scripted-turns.mts";

test("INV-followups: the Owner reviews one balanced split of unassigned guests only after both people qualify", async (t) => {
	const church = await goldenChurch({ seatNames: true });
	t.after(() => church.close());
	const { ask, approve } = scriptedTurns(church.db, null);
	const owner = church.actors.owner;
	const prompt = "split the 6 new guests between Carlos and Ana for follow up";
	assert.equal((await ask(owner, prompt)).proposals.length, 0);
	await church.admin.execute(
		sql`UPDATE person SET linked_account_id=${SEATS.carlos.account} WHERE id=${byName("Carlos Mendez").id}`,
	);
	const { proposals } = await ask(owner, prompt);
	assert.equal(proposals.length, 1);
	const [split] = proposals;
	assert.ok(split);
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
	const { transcript, answer } = await scriptedTurns(church.db, null).ask(
		church.actors.owner,
		"who came for the first time last night and still needs a follow up",
	);
	assert.match(answer, /Hannah Barnes.*Ana Rivera/);
	assert.doesNotMatch(answer, /Isaac Barnes/);
	const turns = turnsOf(conversationEvent.array().parse(JSON.parse(transcript)));
	const cards = turns.flatMap((turn) =>
		turn.blocks.flatMap((block) => (block.kind === "result" ? block.result.rows.map((row) => row.label) : [])),
	);
	assert.equal(cards.length, 1);
	assert.match(cards.join(" "), /Hannah Barnes/);
});
