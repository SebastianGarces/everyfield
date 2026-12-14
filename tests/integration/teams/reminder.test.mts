import assert from "node:assert/strict";
import test, { after } from "node:test";
import { readReminders } from "../../../apps/web/src/features/evry/conversation/reminder.ts";
import { instant } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { fixture } from "../../support/fixture.mts";

const f = await fixture({ prefix: "reminder", plant: { timezone: "America/Chicago" } });
after(() => f.close());
const db = f.pools.runtime;
const plant = f.tenant.id;
const clock = { now: () => instant.parse("2027-03-02T02:00:00.000Z") };
async function actor(role: keyof typeof f.actors) {
	const viewer = await RequestActor.resolve(db, f.actors[role].session);
	assert.ok(viewer instanceof RequestActor);
	return viewer;
}
const reminder = async (viewer: RequestActor, context = `plant:${plant}`) =>
	(await readReminders(db, viewer, context, clock))?.leaders ?? null;

await f.admin.execute(sql`WITH former AS (
	INSERT INTO person(tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,created_at)
	VALUES(${plant},${plant},'Casey','other','prospect','unknown','unknown',0,'live',now()) RETURNING id)
	INSERT INTO team(plant_id,name,state,sort_order,leader_source,leader_person_id)
	SELECT ${plant},'Unavailable leader','active',2,'explicit',id FROM former`);
await f.admin.execute(
	sql`UPDATE person SET state='retired', retired_at=now() WHERE tenant_id=${plant} AND display_name='Casey'`,
);
const rows = await f.admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order)
	VALUES(${plant},'Welcome','active',1) RETURNING id`);
const teams = [{ teamId: rows.rows[0]!.id, name: "Welcome" }];
async function schedule(date: string) {
	await f.admin.execute(sql`INSERT INTO launch(plant_id,status,target_date) VALUES(${plant},'scheduled',${date})
		ON CONFLICT (plant_id) DO UPDATE SET status='scheduled', target_date=excluded.target_date`);
}

test("INV-launch: only scheduled days 1 through 28 in the church calendar show vacancies, excluding unavailable leaders", async () => {
	const owner = await actor("owner");
	assert.equal(await reminder(owner), null);
	for (const [date, show] of [
		["2027-03-30", false],
		["2027-03-29", true],
		["2027-03-02", true],
		["2027-03-01", false],
		["2027-02-28", false],
	] as const) {
		await schedule(date);
		assert.deepEqual(await reminder(owner), show ? { date, teams } : null);
	}
	await f.admin.execute(sql`UPDATE launch SET status='postponed', target_date=null WHERE plant_id=${plant}`);
	assert.equal(await reminder(owner), null);
	await schedule("2027-03-08");
	assert.deepEqual(await reminder(owner), { date: "2027-03-08", teams });
	await f.admin.execute(
		sql`UPDATE launch SET status='completed', actual_date='2027-03-01', outcome_recorded_at=now() WHERE plant_id=${plant}`,
	);
	assert.equal(await reminder(owner), null);
	await f.admin.execute(sql`DELETE FROM launch WHERE plant_id=${plant}`);
});

test("INV-tenancy: a reminder requires a current manager of the selected plant", async () => {
	const admin = await actor("admin");
	await schedule("2027-03-08");
	assert.deepEqual(await reminder(admin), { date: "2027-03-08", teams });
	assert.equal(await reminder(await actor("member")), null);
	assert.equal(await reminder(admin, `plant:${(await f.plant()).id}`), null);
	await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${f.actors.admin.id}`);
	assert.equal(await reminder(admin), null);
});
