import assert from "node:assert/strict";
import test from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { readConversation } from "../../../packages/evry/src/index.ts";
import { fixture } from "../../support/fixture.mts";
import { withFlag } from "../../support/flags.mts";
import { harness } from "../evals/intelligence-harness.mts";

test("INV-oversight: Evry averages shared plant percentages separately and withdraws dependent answers", async () => {
	const f = await fixture({ prefix: "networkteams", plant: { name: "Aspen" } });
	try {
		const network = await f.organization("sending_network", { name: "North Network" });
		const buyer = await f.actor(network);
		const db = f.pools.runtime;
		const h = harness(db, new Date());
		const owner = await h.freshActor(buyer.session);
		assert.ok(owner);
		const link = async (id: string, organization = network.id) =>
			f.admin
				.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_ministry_teams,share_people,share_tasks,share_meetings,share_wiki,share_activity,shared_findings)
			VALUES(${id},${organization},now(),true,false,false,false,false,false,false)`);
		const foreign = await f.organization("sending_network");
		await link((await f.plant({ name: "Foreign" })).id, foreign.id);
		const other = await f.plant({ name: "Aspen." });
		for (const [id, roles, assigned, completed] of [
			[f.tenant.id, 4, 2, 1],
			[other.id, 2, 8, 8],
		] as const) {
			await link(id);
			await f.admin.execute(sql`WITH people AS (
			INSERT INTO person(tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,pipeline_position,state,created_at)
			SELECT ${id},${id},'Private '||n,'other','core_group','unknown','unknown',n,'live',now() FROM generate_series(1,${assigned}) n RETURNING id),
			ministry AS (INSERT INTO team(plant_id,name,state,sort_order) VALUES(${id},'Kids','active',0) RETURNING id),
			roles AS (INSERT INTO team_role(plant_id,team_id,name,leadership,sort_order)
			SELECT ${id},ministry.id,'Role '||n,false,n FROM ministry,generate_series(1,${roles}) n RETURNING id,sort_order),
			held AS (INSERT INTO team_tenure(plant_id,role_id,person_id,started_on)
			SELECT ${id},roles.id,(SELECT id FROM people LIMIT 1),current_date FROM roles WHERE sort_order>1),
			program AS (INSERT INTO training_program(plant_id,name,required) VALUES(${id},'Training',true) RETURNING id,version),
			assignments AS (INSERT INTO training_assignment(plant_id,program_id,person_id,version,state,effective_on)
			SELECT ${id},program.id,people.id,program.version,'active',current_date FROM people,program RETURNING *)
			INSERT INTO training_credit(plant_id,person_id,program_id,kind,version,earned_on)
			SELECT plant_id,person_id,program_id,'earned',version,current_date FROM assignments LIMIT ${completed}`);
		}
		for (let i = 0; i < 24; i++) await link((await f.plant({ name: `Middle ${i}` })).id);
		const ask = (name: string, page?: string) =>
			h.ask(owner, `How does ${name}’s team health compare with our network average?`, page);
		assert.match((await ask("this church plant")).answer, /Church plants/);
		await withFlag(
			db,
			{ flag: "network-team-comparison", scope: { kind: "workspace", id: network.id }, operator: buyer.id },
			async () => {
				const { answer: clarify, conversationId } = await ask("this church plant");
				assert.match(clarify, /Which church plant/);
				const reply = (text: string) => h.ask(owner, text, undefined, conversationId);
				const askAgain = () => reply("How does this church plant’s team health compare with our network average?");
				assert.match(
					(await reply(" Aspen. ")).answer,
					/Aspen\..*50%, below the network average 62\.5%.*100%, above the network average 75%/s,
				);
				assert.equal((await askAgain()).answer, clarify);
				await link((await f.plant({ name: "Aspen." })).id);
				assert.equal((await reply("Aspen.")).answer, clarify);
				await f.admin.execute(sql`UPDATE plant SET name='Zion Point (QA)' WHERE id=${other.id}`);
				assert.equal((await askAgain()).answer, clarify);
				assert.match((await reply("I mean Aspen.")).answer, /Aspen.*75%, above.*50%, below/s);
				assert.equal((await askAgain()).answer, clarify);
				const directory = await reply("List our church plants");
				assert.deepEqual(directory.reads, ["oversight.listPlants"]);
				assert.match(directory.answer, /Aspen/);
				assert.equal((await askAgain()).answer, clarify);
				assert.match(
					(await reply("Zion Point (QA)")).answer,
					/Zion Point \(QA\).*50%, below the network average 62\.5%/s,
				);
				assert.equal((await ask("Foreign")).answer, clarify);
				assert.equal((await ask("Unknown")).answer, clarify);
				const page = `/network/plants/${f.tenant.id}`;
				for (const question of [
					"Compare team health: Zion Point (QA) vs our network average.",
					"Compare Zion Point (QA) with our network average on team health.",
				]) {
					const { answer } = await h.ask(owner, question, page);
					assert.match(
						answer,
						/Zion Point \(QA\).*50%, below the network average 62\.5%.*100%, above the network average 75%/s,
					);
				}
				for (const name of ["Unknown", "Aspen and Zion Point (QA)", "Aspenwood"]) {
					assert.equal(
						(await h.ask(owner, `Compare team health: ${name} vs our network average.`, page)).answer,
						clarify,
					);
				}
				await link((await f.plant({ name: "Hope Church" })).id);
				const nested = "Compare team health: New Hope Church vs our network average.";
				assert.equal((await h.ask(owner, nested, page)).answer, clarify);
				await link((await f.plant({ name: "New Hope Church" })).id);
				assert.match((await h.ask(owner, nested, page)).answer, /New Hope Church.*Unknown \(no active roles\)/s);
				assert.equal(
					(await h.ask(owner, "Compare team health: Hope Church and New Hope Church vs our network average.", page))
						.answer,
					clarify,
				);
				const result = await ask("this church plant", page);
				assert.match(
					result.answer,
					/Aspen.*North Network.*As of .*75%, above the network average 62.5% \(2 plants\).*50%, below the network average 75% \(2 plants\)/s,
				);
				assert.deepEqual(result.proposals, []);
				assert.doesNotMatch(result.answer + result.results, /Zion|Private/);
				const replay = async (id: string) => JSON.stringify((await readConversation(db, owner, id)).events);
				assert.match(await replay(result.conversationId), /62.5%/);
				await f.admin.execute(sql`ALTER TABLE training_credit RENAME TO missing_credit`);
				assert.match((await ask("Aspen")).answer, /62.5%.*Unknown \(data unavailable\)/s);
				await f.admin.execute(sql`ALTER TABLE missing_credit RENAME TO training_credit`);
				await f.admin.execute(sql`DELETE FROM training_credit WHERE plant_id=${f.tenant.id}`);
				assert.match((await ask("Aspen")).answer, /0%, below the network average 50%/);
				await f.admin.execute(sql`DELETE FROM training_assignment WHERE plant_id=${f.tenant.id}`);
				assert.match((await ask("Aspen")).answer, /62.5%.*Unknown \(no assignments\).*Unknown \(1 plant/s);
				await f.admin.execute(
					sql`UPDATE affiliation SET share_ministry_teams=false WHERE plant_id=${other.id} AND organization_id=${network.id}`,
				);
				assert.doesNotMatch(await replay(result.conversationId), /62.5%/);
				await link(other.id, foreign.id);
				assert.match((await ask("Zion Point (QA)")).answer, /Not shared/);
				const recent = await ask("Aspen");
				assert.match(recent.answer, /75%, network average Unknown \(1 plant/);
				assert.match(await replay(recent.conversationId), /75%/);
				await f.admin.execute(
					sql`UPDATE affiliation SET ended_at=now() WHERE plant_id=${f.tenant.id} AND organization_id=${network.id}`,
				);
				assert.equal((await ask("Aspen")).answer, clarify);
				assert.doesNotMatch(await replay(recent.conversationId), /75%/);
				await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${buyer.id}`);
				await assert.rejects(replay(result.conversationId), { code: "not_found" });
				await assert.rejects(ask("Zion Point (QA)"), { code: "access_denied" });
			},
		);
	} finally {
		await f.close();
	}
});
