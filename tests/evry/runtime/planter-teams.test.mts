import "../evals/golden-clock.mts";
import assert from "node:assert/strict";
import test from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { invokeRead } from "../../../packages/evry/src/catalog/invoke.ts";
import { readCommittedAdultCohort } from "../../../packages/evry/src/adapters/intelligence/reads/assessment.ts";
import { ACTOR_SPECS, NOW, PLANT, evalDatabase, seedGolden } from "../evals/golden-church.mts";
import { harness } from "../evals/intelligence-harness.mts";

test("BUG-T-977 team answers use current leadership, required participants and distinct ministries", async () => {
	const database = await evalDatabase({ prefix: "planterteams", max: 10 });
	try {
		await seedGolden(database.admin);
		const h = harness(database.pools.runtime, NOW);
		const owner = await h.freshActor(ACTOR_SPECS.owner.session);
		assert.ok(owner);
		const ask = async (text: string) => {
			const result = await h.ask(owner, text);
			assert.deepEqual(result.proposals, []);
			return result.answer;
		};
		const health = await ask("how healthy is our core team right now?");
		assert.match(health, /Nov 9, 2026/);
		assert.match(health, /staffing 75%/);
		assert.match(health, /training 67%, attendance 67%/);
		assert.match(health, /Oct 13, 2026 to Nov 3, 2026/);
		const leaders = await ask("which teams don't have a leader");
		assert.match(leaders, /Hospitality/);
		assert.doesNotMatch(leaders, /Worship|Core team|Kids ministry|Prayer team/i);
		const training = await ask("who hasn't finished kids ministry training");
		assert.match(training, /Casey Morgan/);
		assert.doesNotMatch(training, /Alex Rivera|Sam Patel|background/i);
		const counts = await ask("is anyone serving on 3+ teams? I'm worried about burnout");
		assert.match(counts, /Sam Patel.*3/);
		assert.match(counts, /check in.*diagnosis/i);
		assert.doesNotMatch(counts, /Alex Rivera/);

		const initial = await invokeRead(database.pools.runtime, owner, readCommittedAdultCohort, {});
		assert.equal(initial.facts?.needsClassifying, 1);
		await database.admin.execute(sql`WITH signers AS (
			SELECT id,row_number() over (order by id) AS n FROM person
			WHERE plant_id=${PLANT} AND state='live' AND stage='prospect' ORDER BY id LIMIT 11
		), classified AS (
			UPDATE person p SET adult_classification=CASE WHEN s.n<=9 THEN 'adult' ELSE 'unknown' END
			FROM signers s WHERE p.id=s.id RETURNING p.id
		)
		INSERT INTO commitment(plant_id,person_id,kind,signed_on,recorded_at)
			SELECT ${PLANT},id,'core_group','2026-11-01',now() FROM classified`);
		const cohort = await invokeRead(database.pools.runtime, owner, readCommittedAdultCohort, {});
		const f = cohort.facts;
		assert.ok(f);
		assert.deepEqual([f.known, f.needsClassifying, f.exact, f.target], [9, 3, null, 30]);
		const question = "how many committed adults do we have? are we at 30?";
		assert.match(await ask(question), /9 committed adults.*Nov 9, 2026.*3 more people.*30.*Unknown/);
		await database.admin.execute(sql`UPDATE person SET adult_classification='adult'
			WHERE plant_id=${PLANT} AND id IN (SELECT person_id FROM commitment WHERE plant_id=${PLANT})`);
		assert.match(await ask(question), /12 committed adults.*18 adults short of 30/);
	} finally {
		await database.close();
	}
});

test("INV-church-day: household and milestone lists show the church day independently of task dates", async () => {
	const database = await evalDatabase({ prefix: "planterlists", max: 10 });
	try {
		await seedGolden(database.admin);
		await database.admin.execute(sql`UPDATE plant SET timezone='Pacific/Kiritimati' WHERE id=${PLANT}`);
		const h = harness(database.pools.runtime, NOW);
		const owner = await h.freshActor(ACTOR_SPECS.owner.session);
		assert.ok(owner);
		const households = await h.ask(owner, "who isn't in any household yet");
		const milestones = await h.ask(owner, "what launch milestones are left");
		assert.match(households.answer, /As of Nov 10, 2026, .*no household/);
		assert.match(milestones.answer, /As of Nov 10, 2026, .*launch milestones are still open/);
		assert.match(milestones.answer, /due Mon, Nov 2/);
	} finally {
		await database.close();
	}
});
