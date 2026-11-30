import "../platform/setup.mts";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createWikiProducer } from "../../../packages/domain/src/wiki/index.ts";
import { fixture, ok, type Actor, type Workspace } from "../../support/fixture.mts";

const api = createWikiProducer();
let database: Awaited<ReturnType<typeof fixture>>;
before(async () => {
	database = await fixture({ prefix: "wikidefault", max: 4 });
});
after(() => database?.close());

const run = (q: ReturnType<typeof sql>) => database.admin.execute(q);
const keyed = (source: object) => ({ requestKey: randomUUID(), input: { source } });

async function authority(who: Actor) {
	const resolved = await RequestActor.resolve(database.pools.runtime, who.session);
	assert.ok(resolved instanceof RequestActor, JSON.stringify(resolved));
	return resolved;
}

async function chosen(who: RequestActor) {
	const view = ok(await api.readDefaultSource(database.pools.runtime, who));
	assert.ok(view);
	return view.chosen;
}

async function link(plant: { id: string }, org: { id: string }, shareWiki = true) {
	const id = randomUUID();
	await run(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${id},${plant.id},${org.id},clock_timestamp(),false,false,false,false,${shareWiki},false,false)`);
	return id;
}

async function stored(who: Actor) {
	return (
		await run(
			sql`SELECT plant_id, organization_id FROM wiki_default_source WHERE account_id=${who.id} ORDER BY plant_id`,
		)
	).rows as { plant_id: string; organization_id: string | null }[];
}

const orderHistory = async (plant: { id: string }) =>
	(
		await run(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE tenant_id=${plant.id} AND action='wiki.source_order_changed'`,
		)
	).rows[0] as { n: number };

test("INV-wiki-default-source: a seat saves its own default among Everyfield and the organizations sharing Wiki, refusals store nothing, and the plant's order is untouched", async () => {
	const { tenant: P, actors } = database;
	const church = await database.organization("sending_church", { name: "Grace Church" });
	const network = await database.organization("sending_network", { name: "Acts Network" });
	const unshared = await database.organization("sending_church", { name: "Quiet Church" });
	const foreign = await database.organization("sending_network", { name: "Elsewhere Network" });
	const churchLink = await link(P, church);
	const networkLink = await link(P, network);
	await link(P, unshared, false);
	const elsewhere = await database.plant({ name: "Elsewhere" });
	await link(elsewhere, foreign);

	const member = await authority(actors.member);
	const owner = await authority(actors.owner);
	const plantName = ((await run(sql`SELECT name FROM plant WHERE id=${P.id}`)).rows[0] as { name: string }).name;
	const options = [
		{ kind: "global", organizationId: null, name: "Everyfield" },
		{ kind: "church", organizationId: church.id, name: "Grace Church" },
		{ kind: "network", organizationId: network.id, name: "Acts Network" },
	];
	const view = (over: object) => ({
		options,
		chosen: { kind: "preferred" },
		preferred: "Grace Church",
		plant: plantName,
		lapsed: null,
		...over,
	});
	assert.deepEqual(ok(await api.readDefaultSource(database.pools.runtime, member)), view({}));

	const historyBefore = await orderHistory(P);
	const plantArticles = ok(await api.listArticles(database.pools.runtime, owner, { page: 1 }));
	assert.deepEqual(
		ok(
			await api.setDefaultSource(
				database.pools.runtime,
				member,
				keyed({ kind: "organization", organizationId: network.id }),
			),
		),
		{ errorCode: null, written: true },
	);
	assert.deepEqual(await chosen(member), {
		kind: "organization",
		organizationId: network.id,
	});
	assert.deepEqual(await chosen(owner), { kind: "preferred" });
	assert.deepEqual(await orderHistory(P), historyBefore);
	const after = ok(await api.listArticles(database.pools.runtime, owner, { page: 1 }));
	assert.deepEqual(
		[after.churches, after.networks, after.orderRevision],
		[plantArticles.churches, plantArticles.networks, plantArticles.orderRevision],
	);

	for (const refusedId of [foreign.id, unshared.id, randomUUID()])
		assert.deepEqual(
			ok(
				await api.setDefaultSource(
					database.pools.runtime,
					member,
					keyed({ kind: "organization", organizationId: refusedId }),
				),
			),
			{ errorCode: "source_unavailable", written: false },
		);
	assert.deepEqual(await stored(actors.member), [{ plant_id: P.id, organization_id: network.id }]);

	assert.deepEqual(ok(await api.setDefaultSource(database.pools.runtime, owner, keyed({ kind: "global" }))), {
		errorCode: null,
		written: true,
	});
	assert.deepEqual(await chosen(owner), { kind: "global" });
	assert.deepEqual(ok(await api.setDefaultSource(database.pools.runtime, owner, keyed({ kind: "preferred" }))), {
		errorCode: null,
		written: true,
	});
	assert.deepEqual(await stored(actors.owner), []);

	await run(sql`UPDATE affiliation SET share_wiki=false WHERE id=${networkLink}`);
	assert.deepEqual(
		ok(await api.readDefaultSource(database.pools.runtime, member)),
		view({ options: [options[0], options[1]], lapsed: "Acts Network" }),
	);
	assert.deepEqual(
		ok(await api.readDefaultSource(database.pools.runtime, owner)),
		view({ options: [options[0], options[1]] }),
	);
	await run(sql`UPDATE affiliation SET share_wiki=true WHERE id=${networkLink}`);
	assert.deepEqual(await chosen(member), {
		kind: "organization",
		organizationId: network.id,
	});
	const bethel = await database.organization("sending_church", { name: "Bethel Church" });
	await link(P, bethel);
	assert.equal(ok(await api.readDefaultSource(database.pools.runtime, member))?.preferred, "Grace Church");
	const order = ok(await api.listArticles(database.pools.runtime, owner, { page: 1 }));
	ok(
		await api.setSourceOrder(database.pools.runtime, owner, {
			requestKey: randomUUID(),
			expectedRevision: order.orderRevision,
			input: { churches: [bethel.id, church.id], networks: [network.id] },
		}),
	);
	assert.equal(ok(await api.readDefaultSource(database.pools.runtime, member))?.preferred, "Bethel Church");
	assert.deepEqual(await chosen(member), { kind: "organization", organizationId: network.id });
	await run(
		sql`UPDATE affiliation SET ended_at=clock_timestamp() WHERE plant_id=${P.id} AND organization_id=${bethel.id}`,
	);
	await run(sql`UPDATE affiliation SET ended_at=clock_timestamp() WHERE id=${networkLink}`);
	assert.deepEqual(
		ok(await api.readDefaultSource(database.pools.runtime, member)),
		view({ options: [options[0], options[1]], lapsed: "Acts Network" }),
	);

	await run(sql`UPDATE affiliation SET ended_at=clock_timestamp() WHERE id=${churchLink}`);
	assert.equal(ok(await api.readDefaultSource(database.pools.runtime, member)), null);
	assert.deepEqual(ok(await api.setDefaultSource(database.pools.runtime, member, keyed({ kind: "global" }))), {
		errorCode: "source_unavailable",
		written: false,
	});
});

test("INV-wiki-default-source: one account keeps a separate default in each plant it joins, and an account with no plant seat has none", async () => {
	const first = await database.plant({ name: "First" });
	const second = await database.plant({ name: "Second" });
	const shared = await database.organization("sending_church", { name: "Shared Church" });
	const net = await database.organization("sending_network", { name: "Second Network" });
	await link(first, shared);
	await link(second, shared);
	await link(second, net);
	const planter = await database.actor(first, "member");
	const move = async (to: Workspace & { kind: "plant" }) => {
		await run(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${planter.id} AND ended_at IS NULL`);
		await database.seat({ id: planter.id }, to, "admin");
		return authority(planter);
	};

	const inFirst = await authority(planter);
	ok(
		await api.setDefaultSource(
			database.pools.runtime,
			inFirst,
			keyed({ kind: "organization", organizationId: shared.id }),
		),
	);
	const inSecond = await move(second);
	assert.deepEqual(await chosen(inSecond), { kind: "preferred" });
	ok(
		await api.setDefaultSource(
			database.pools.runtime,
			inSecond,
			keyed({ kind: "organization", organizationId: net.id }),
		),
	);
	assert.deepEqual(await chosen(inSecond), {
		kind: "organization",
		organizationId: net.id,
	});
	const back = await move(first);
	assert.deepEqual(await chosen(back), {
		kind: "organization",
		organizationId: shared.id,
	});
	assert.deepEqual(
		(await stored(planter)).map((row) => [row.plant_id, row.organization_id]).sort(),
		[
			[first.id, shared.id],
			[second.id, net.id],
		].sort(),
	);

	const seatless = await authority(await database.actor(null));
	assert.equal(ok(await api.readDefaultSource(database.pools.runtime, seatless)), null);
	assert.deepEqual(ok(await api.setDefaultSource(database.pools.runtime, seatless, keyed({ kind: "global" }))), {
		errorCode: "access_denied",
		written: false,
	});
});
