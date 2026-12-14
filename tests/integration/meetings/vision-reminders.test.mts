import assert from "node:assert/strict";
import test, { after } from "node:test";
import { readReminders } from "../../../apps/web/src/features/evry/conversation/reminder.ts";
import { frozenClock, instant } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { fixture } from "../../support/fixture.mts";

const f = await fixture({ prefix: "vision", plant: { timezone: "America/Chicago" } });
after(() => f.close());
const db = f.pools.runtime;
const plant = f.tenant.id;
async function actor(role: keyof typeof f.actors) {
	const viewer = await RequestActor.resolve(db, f.actors[role].session);
	assert.ok(viewer instanceof RequestActor);
	return viewer;
}

test("INV-vision: the current Owner sees pending guests from the previous local evening until start across spring forward", async () => {
	const owner = await actor("owner");
	const opens = "2027-03-14T00:30:00.000Z";
	const read = async (at = opens, viewer = owner, context = `plant:${plant}`) =>
		(await readReminders(db, viewer, context, frozenClock(instant.parse(at))))?.meetings;
	const { rows } = await f.admin
		.execute(sql`INSERT INTO meeting(plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision)
		VALUES(${plant},'vision_meeting','East Side','2027-03-14','18:30','America/Chicago','2027-03-14T23:30:00Z','1','ready',1) RETURNING id`);
	const id = rows[0]!.id;
	await f.admin.execute(sql`WITH guests AS (
		INSERT INTO person(tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,pipeline_position,state,created_at)
		SELECT ${plant},${plant},'Guest '||n,'other','prospect','adult','unknown',n,'live',now() FROM generate_series(1,6) n RETURNING id,pipeline_position)
		INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,rsvp,presence,removed_at)
		SELECT ${plant},${id},id,false,CASE pipeline_position WHEN 4 THEN 'confirmed' WHEN 5 THEN 'declined' ELSE 'pending' END,
		CASE WHEN pipeline_position=1 THEN 'attended' ELSE 'absent' END, CASE WHEN pipeline_position=6 THEN now() END FROM guests`);
	const meeting = { id, title: "East Side", date: "2027-03-14", pending: 3 };
	assert.deepEqual(await read("2027-03-14T00:29:59.999Z"), []);
	assert.deepEqual(await read(), [meeting]);
	assert.deepEqual(await read("2027-03-14T23:29:59.999Z"), [meeting]);
	assert.deepEqual(await read("2027-03-14T23:30:00.000Z"), []);
	assert.deepEqual(await read(opens, await actor("admin")), []);
	assert.equal(await read(opens, await actor("member")), undefined);
	assert.equal(await read(opens, owner, `plant:${(await f.plant()).id}`), undefined);
	await f.admin.execute(
		sql`UPDATE participation SET rsvp='confirmed' WHERE meeting_id=${id} AND presence='absent' AND rsvp='pending'`,
	);
	assert.deepEqual(await read(), [{ ...meeting, pending: 1 }]);
	await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${f.actors.owner.id}`);
	assert.deepEqual(await read(), []);
});
