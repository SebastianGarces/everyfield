import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { resolveEmptyChurch } from "../../../packages/evry/src/context/empty-church.ts";
import { nativePorts } from "../evals/settings-ports.mts";
import { accounts, admin, db, freshActor, setup, teardown } from "./support.mts";

before(setup);
after(teardown);

test("BUG-C-FLOW-C08 a new church plant whose only person is its Owner's own row is empty for Evry until a person or a meeting is added", async () => {
	const created = await gatedTransaction(db, (tx) =>
		nativePorts().onboarding.createPlant(
			tx,
			{ session: accounts.seatless.session, selected: { kind: "account", id: accounts.seatless.id } } as never,
			{
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { name: "New Plant", timeZone: "America/Chicago", confirmed: true },
			} as never,
		),
	);
	assert.equal(created.status, "ok");
	const plant = (created as { value: { plant: { id: string } } }).value.plant.id;
	const people = await admin.execute(
		sql`SELECT count(*)::int AS n, count(linked_account_id)::int AS linked FROM person WHERE tenant_id=${plant} AND state='live'`,
	);
	assert.deepEqual(people.rows[0], { n: 1, linked: 1 });
	const owner = (await freshActor(accounts.seatless.session))!;
	assert.deepEqual([owner.owner, owner.role], [{ kind: "plant", id: plant }, "owner"]);
	assert.equal(await resolveEmptyChurch(db, owner), true);

	const person = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,created_at,stage,adult_classification,commitment_state,pipeline_position,state)
		VALUES(${person},${plant},${plant},'First Prospect','other',clock_timestamp(),'prospect','unknown','unknown',1,'live')`);
	assert.equal(await resolveEmptyChurch(db, owner), false);
	await admin.execute(sql`UPDATE person SET state='retired',retired_at=clock_timestamp() WHERE id=${person}`);
	assert.equal(await resolveEmptyChurch(db, owner), true);
});
