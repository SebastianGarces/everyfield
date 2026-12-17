import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { sessionId } from "../../../packages/contracts/src/common/values.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor, organizationSeatContext } from "../../../packages/domain/src/access/index.ts";
import { getPlant, listPlants } from "../../../packages/domain/src/oversight/index.ts";
import { ACTOR_SPECS, PLANT, SEATS, seedHope } from "../../evry/evals/golden-church.mts";
import { linkResident, PEOPLE, seedPipeline } from "../../evry/evals/pipeline-church.mts";
import { oversightViewers } from "../../support/oversight-viewers.mts";
import { fixture } from "../../support/fixture.mts";

test("INV-oversight: plant and account roles have no organization seat or oversight data", async (t) => {
	const f = await fixture({ prefix: "oversightviewers" });
	t.after(() => f.close());
	const {
		admin,
		pools: { runtime },
	} = f;
	await seedHope(admin);
	await seedPipeline(admin, runtime);
	const lead =
		await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		SELECT ${randomUUID()},${PLANT},'Welcome','active',100,id,'explicit' FROM person
		WHERE linked_account_id=${ACTOR_SPECS.member.account} AND plant_id=${PLANT} RETURNING id`);
	assert.equal(lead.rows.length, 1);
	const discovery = await f.actor(null);
	const resident = await linkResident(admin, PEOPLE.casey, "Casey Lee");
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id}),(${resident})`);
	const residentSession = randomUUID();
	await admin.execute(sql`INSERT INTO auth_session(id,user_id,token,expires_at)
		SELECT ${residentSession},auth_user_id,${randomUUID()},clock_timestamp()+interval '1 hour' FROM account WHERE id=${resident}`);
	const triager = await f.actor(null);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);

	async function viewer(session: string) {
		const actor = await RequestActor.resolve(runtime, sessionId.parse(session));
		assert.equal(actor.status, "active");
		return actor;
	}
	const network = await viewer(ACTOR_SPECS.network.session);
	const row = (await listPlants(runtime, network))?.plants.find((p) => p.plantId === PLANT);
	assert.ok(row?.health);
	assert.equal((await getPlant(runtime, network, PLANT))?.plant.name, row.name);
	const sessions = {
		OW: ACTOR_SPECS.owner.session,
		AD: ACTOR_SPECS.admin.session,
		ML: ACTOR_SPECS.member.session,
		MB: SEATS.ana.session,
		DS: discovery.session,
		RS: residentSession,
		XT: ACTOR_SPECS.other.session,
		TR: triager.session,
	};
	for (const [role, , expected] of oversightViewers) {
		const actor = await viewer(sessions[role]);
		const context = actor.actor.context;
		assert.equal(context.kind === "seat" ? context.role : context.kind, expected, role);
		if (context.kind === "seat") assert.equal(context.owner.id, role === "XT" ? ACTOR_SPECS.other.plant : PLANT, role);
		assert.equal(organizationSeatContext(actor), null, role);
		assert.equal(await listPlants(runtime, actor), null, role);
		assert.equal(await getPlant(runtime, actor, PLANT), null, role);
	}
});
