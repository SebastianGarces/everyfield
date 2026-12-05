import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok } from "../../support/fixture.mts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { METRIC_HREF } from "../../../packages/contracts/src/dashboard/index.ts";
import { listPeopleRequest } from "../../../packages/contracts/src/people/requests.ts";
import { dashboardReader } from "../../../packages/domain/src/dashboard/index.ts";
import { attendanceReader, meetingsReader } from "../../../packages/domain/src/meetings/index.ts";
import { createFacts } from "../../../packages/domain/src/intelligence/index.ts";
import { peopleReader } from "../../../packages/domain/src/people/index.ts";
import { PeopleReadContext } from "../../../packages/domain/src/people/core.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { evryActor } from "../../../packages/evry/src/context/actor.ts";
import { invokeRead } from "../../../packages/evry/src/catalog/invoke.ts";
import { DASHBOARD_READS } from "../../../packages/evry/src/adapters/dashboard/reads/index.ts";
import * as meetingsList from "../../../apps/web/src/features/meetings/model.ts";
import * as peopleList from "../../../apps/web/src/features/people/model.ts";
import { METRICS } from "../../../apps/web/src/features/overview/model.ts";

const ZONE = "America/Chicago";
const database = await fixture({ prefix: "held_counts", max: 4 });
const { admin } = database;
const db = database.pools.runtime;
after(() => database.close());
const run = (q: ReturnType<typeof sql>) => admin.execute(q);
const authority = async (a: { session: unknown }) => {
	const r = await RequestActor.resolve(db, a.session as never);
	assert.ok(r instanceof RequestActor, JSON.stringify(r));
	return r;
};
const record = (id: string, kind: string, tenant: string) =>
	run(sql`INSERT INTO record(id,kind,tenant_id) VALUES(${id},${kind},${tenant}) ON CONFLICT DO NOTHING`);

async function person(plant: string, stage = "prospect", linked: string | null = null) {
	const id = randomUUID();
	await run(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,linked_account_id,created_at,revision)
		VALUES(${id},${plant},${plant},${"Person " + id.slice(0, 6)},'other',${stage},'unknown','unknown',random()*1000,'live',
		${linked},clock_timestamp(),1)`);
	return id;
}

async function vision(
	plant: string,
	daysAgo: number,
	attended: string[],
	shape: { status?: string; finalized?: boolean; retired?: boolean; voided?: boolean } = {},
) {
	const id = randomUUID();
	await record(id, "meeting", plant);
	const at = sql`(clock_timestamp()-make_interval(days=>${daysAgo}))`;
	await run(sql`INSERT INTO meeting(id,plant_id,type,local_date,local_time,timezone,starts_at,resolver_version,status,
		attendance_revision,finalized_at,retired_at,occurrence_voided_at,vision_number)
		VALUES(${id},${plant},'vision_meeting',(${at} AT TIME ZONE ${ZONE})::date,'18:00',${ZONE},${at},'r1',
		${shape.status ?? "planning"},1,${shape.finalized === false ? null : at},
		${shape.retired ? sql`clock_timestamp()` : null},${shape.voided ? sql`clock_timestamp()` : null},
		(SELECT coalesce(max(vision_number),0)+1 FROM meeting WHERE plant_id=${plant}))`);
	for (const who of attended) {
		const pa = randomUUID();
		await record(pa, "participation", plant);
		await run(sql`INSERT INTO participation(id,plant_id,meeting_id,person_id,roster_member,presence)
			VALUES(${pa},${plant},${id},${who},true,'attended')`);
	}
	return id;
}

const hrefOf = (key: keyof typeof METRIC_HREF) => new URL(METRIC_HREF[key], "https://everyfield.test");

test("INV-held: Vision Meetings with finalized attendance but never marked Completed count as held on Overview, its list, the Meetings report and Plant Intelligence; cancelled, retired, voided and future ones count nowhere", async () => {
	const w = await database.plant({
		name: "Held Church",
		timezone: ZONE,
		onboarding_completed_at: sql`clock_timestamp()`,
	});
	const owner = await authority(await database.actor(w, "owner"));
	const people = [];
	for (let i = 0; i < 9; i++) people.push(await person(w.id, "attendee"));
	const held = [];
	for (let i = 0; i < 5; i++) held.push(await vision(w.id, 70 - i * 14, people.slice(0, 3)));
	held.push(await vision(w.id, 6, people.slice(0, 4), { status: "completed", finalized: false }));
	const latest = held.at(-1)!;
	const nowhere = [
		await vision(w.id, 2, people, { status: "cancelled" }),
		await vision(w.id, 3, people, { retired: true }),
		await vision(w.id, 4, people, { voided: true }),
		await vision(w.id, -3, people),
	];

	const metrics = ok(await dashboardReader.readMetrics(db, owner));
	assert.equal(metrics.visionMeetings, 6);

	const tile = METRICS.find((m) => m.key === "visionMeetings") ?? assert.fail("no Vision Meetings tile");
	assert.equal(tile.href, METRIC_HREF.visionMeetings);
	const query = meetingsList.parseQuery(hrefOf("visionMeetings").searchParams);
	const listed = ok(await meetingsReader.list(db, owner, meetingsList.listRequest(query)));
	assert.equal(listed.total, 6);
	assert.deepEqual(new Set(listed.items.map((m) => m.id)), new Set(held));
	assert.equal(listed.items[0]!.id, latest, "newest held first");

	const report = ok(await attendanceReader.summaryStats(db, owner, { types: ["vision_meeting"] }));
	assert.equal(report.held, 6);

	const facts = ok(await createFacts().readFacts(db, owner, {}));
	const lastOn = await run(
		sql`SELECT local_date::text AS on, ((clock_timestamp() AT TIME ZONE ${ZONE})::date - local_date) AS days
			FROM meeting WHERE id=${latest}`,
	);
	const last = lastOn.rows[0] as { on: string; days: number };
	assert.equal(facts.vision.reason, null);
	assert.equal(facts.vision.lastHeldOn, last.on);
	assert.equal(facts.vision.daysSince, last.days);
	assert.deepEqual(facts.vision.lastAttendance, [4, 3]);

	for (const id of nowhere) assert.ok(!listed.items.some((m) => m.id === id));
	await run(sql`UPDATE meeting SET status='completed' WHERE id IN (${sql.join(nowhere.slice(1), sql`,`)})`);
	assert.equal(ok(await dashboardReader.readMetrics(db, owner)).visionMeetings, 6, "Completed does not revive them");
	assert.equal(ok(await meetingsReader.list(db, owner, meetingsList.listRequest(query))).total, 6);
	assert.equal(ok(await attendanceReader.summaryStats(db, owner, { types: ["vision_meeting"] })).held, 6);
	assert.equal(ok(await createFacts().readFacts(db, owner, {})).vision.lastHeldOn, last.on);
});

test("INV-counts: Recruited opens a People list of the same number, leaving out the team's own logins, and Evry's Overview counts match with the same links", async () => {
	const w = await database.plant({ name: "Recruiting Church", timezone: ZONE });
	const ownerActor = await database.actor(w, "owner");
	const adminActor = await database.actor(w, "admin");
	const former = await database.actor(w, "member");
	await run(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${former.id}`);
	await person(w.id, "core_group", ownerActor.id);
	await person(w.id, "leader", adminActor.id);
	await person(w.id, "launch_team", former.id);
	for (let i = 0; i < 7; i++) await person(w.id, ["core_group", "launch_team", "leader"][i % 3]);
	for (let i = 0; i < 4; i++) await person(w.id, "prospect");
	await vision(w.id, 10, []);
	const owner = await authority(ownerActor);

	const metrics = ok(await dashboardReader.readMetrics(db, owner));
	assert.equal(metrics.recruited, 8);
	const tile = METRICS.find((m) => m.key === "recruited") ?? assert.fail("no Recruited tile");
	assert.equal(tile.href, METRIC_HREF.recruited);
	const query = peopleList.parseQuery(hrefOf("recruited").searchParams);
	assert.equal(peopleList.isFiltered(query), true);
	const list = ok(
		await gatedTransaction(db, (t) =>
			peopleReader.listPeople(
				t as never,
				new PeopleReadContext(owner),
				listPeopleRequest.parse(peopleList.listRequest(query)),
			),
		),
	);
	assert.equal(list.total, metrics.recruited);
	const everyone = ok(
		await gatedTransaction(db, (t) =>
			peopleReader.listPeople(
				t as never,
				new PeopleReadContext(owner),
				listPeopleRequest.parse(peopleList.listRequest({ ...query, withoutLogins: false })),
			),
		),
	);
	assert.equal(everyone.total, 10, "the two team logins come back when the filter is removed");

	const evry = await invokeRead(db as never, evryActor(owner), DASHBOARD_READS[1], {});
	assert.equal(evry.operation, "dashboard.metrics");
	assert.deepEqual(
		evry.rows.map((r) => [r.id, r.fields.count, r.fields.href]),
		METRICS.map((m) => [m.key, metrics[m.key], m.href]),
	);
});
