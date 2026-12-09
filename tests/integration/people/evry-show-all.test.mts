import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok } from "../../support/fixture.mts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { PeopleReadContext, peopleReader } from "../../../packages/domain/src/people/index.ts";
import { listPeopleRequest } from "../../../packages/contracts/src/people/index.ts";
import { evryActor } from "../../../packages/evry/src/context/actor.ts";
import { invokeRead } from "../../../packages/evry/src/catalog/invoke.ts";
import type { SourceResult } from "../../../packages/evry/src/catalog/types.ts";
import { listPeople } from "../../../packages/evry/src/adapters/people/reads/index.ts";
import { cardView } from "../../../apps/web/src/features/evry/conversation/resultView.ts";
import * as peopleList from "../../../apps/web/src/features/people/model.ts";

const database = await fixture({ prefix: "evry_show_all", max: 4 });
const { admin } = database;
const db = database.pools.runtime;
after(() => database.close());

async function person(plant: string, name: string, stage: string, adult = "unknown", state = "live") {
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,retired_at,created_at,revision)
		VALUES(${randomUUID()},${plant},${plant},${name},'other',${stage},${adult},'unknown',random()*1000,${state},
		${state === "live" ? null : sql`clock_timestamp()`},clock_timestamp(),1)`);
}

test("INV-counts: Evry's people card links to a People list with the same filters and the same total, archived people left out of both", async () => {
	const w = await database.plant({ name: "Show All Church", timezone: "America/Chicago" });
	const ownerActor = await database.actor(w, "owner");
	for (let n = 0; n < 40; n++) await person(w.id, `Prospect ${n}`, "prospect");
	for (let n = 0; n < 3; n++) await person(w.id, `Ana Child ${n}`, "prospect", "child");
	for (let n = 0; n < 4; n++) await person(w.id, `Ana Attendee ${n}`, "attendee", "adult");
	for (let n = 0; n < 2; n++) await person(w.id, `Ana Archived ${n}`, "prospect", "child", "retired");
	const owner = await RequestActor.resolve(db, ownerActor.session);
	assert.ok(owner instanceof RequestActor);

	const pageTotal = async (href: string) => {
		const query = peopleList.parseQuery(new URL(href, "https://everyfield.test").searchParams);
		const page = ok(
			await gatedTransaction(db, (t) =>
				peopleReader.listPeople(
					t as never,
					new PeopleReadContext(owner),
					listPeopleRequest.parse(peopleList.listRequest(query)),
				),
			),
		);
		return page.total;
	};
	const cases = [
		[{ stages: ["prospect"] }, 43],
		[{ search: "Ana" }, 7],
		[{ adultClassification: "child" }, 3],
		[{ stages: ["prospect", "attendee"], search: "Ana", adultClassification: "adult" }, 4],
	] as const;
	for (const [filters, total] of cases) {
		const input = listPeople.input.parse({ ...filters, limit: 1 });
		const read: SourceResult = await invokeRead(db as never, evryActor(owner), listPeople, input);
		assert.equal(read.total, total, JSON.stringify(filters));
		const link = cardView("people.listPeople", read as never, null, input).showAll;
		assert.ok(link, JSON.stringify(filters));
		assert.equal(link.label, `Show all ${total}`);
		assert.equal(await pageTotal(link.href), total, link.href);
	}

	const input = listPeople.input.parse({ stages: ["prospect"], limit: 24 });
	const prospects: SourceResult = await invokeRead(db as never, evryActor(owner), listPeople, input);
	const card = cardView("people.listPeople", prospects as never, null, input);
	assert.deepEqual(
		[card.summary, card.whole, card.showAll],
		["24 of 43", false, { href: "/people?stage=prospect", label: "Show all 43" }],
	);
	assert.equal(await pageTotal("/people?stage=prospect"), 43);
});
