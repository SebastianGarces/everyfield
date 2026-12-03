import { testDatabase } from "../../support/test-database.mts";
import { seeds } from "../../support/fixture.mts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { migrate, migrationArtifact } from "../../../packages/db/src/schema/migrate.ts";

const TARGET = "20261203130633_participation_walk_in.sql";
const source = (name: string) => new URL("../../../packages/db/migrations/" + name, import.meta.url);

const database = await testDatabase({ prefix: "walk_in_test", migrate: false, max: 2 });
const { admin, schema } = database;
const names = (await migrationArtifact()).map(({ name }) => name);
let directory = "";
after(async () => {
	if (directory) await rm(directory, { recursive: true, force: true });
	await database.close();
});

async function before() {
	directory = await mkdtemp(tmpdir() + "/evf-walk-in-");
	const url = pathToFileURL(directory + "/");
	for (const name of names.filter((n) => n < TARGET)) await copyFile(source(name), new URL(name, url));
	return url;
}

test("walk-ins recorded before the walk-in marker existed are marked from their audit history, and invited guests are not", async () => {
	await migrate(admin, schema, await before());
	const plant = (await seeds(admin).plant()).id;
	const meeting = randomUUID();
	await admin.execute(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,
		resolver_version,status,attendance_revision) VALUES(${meeting},${plant},'vision_meeting',NULL,'2026-10-01','18:00',
		'America/Chicago','2026-10-01T23:00:00Z','1','in_progress',1)`);
	const guest = async (name: string, presence: string) => {
		const person = randomUUID(),
			id = randomUUID();
		await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
			commitment_state,pipeline_position,state,created_at) VALUES(${person},${plant},${plant},${name},'other','prospect',
			'unknown','unknown',0,'live',clock_timestamp())`);
		await admin.execute(sql`INSERT INTO participation(id,plant_id,meeting_id,person_id,roster_member,rsvp,presence)
			VALUES(${id},${plant},${meeting},${person},false,'pending',${presence})`);
		return { id, person };
	};
	const audit = (
		subject: string,
		columns: { identity?: unknown; result?: unknown; before?: unknown; event?: string },
	) =>
		admin.execute(sql`INSERT INTO audit_event(tenant_id,system_cause,action,kind,subject_type,subject_id,
			request_identity,result,before_value,metadata)
			VALUES(${plant},'test','meetings.changed','edit','record',${subject},${json(columns.identity)}::jsonb,
			${json(columns.result)}::jsonb,${json(columns.before)}::jsonb,${JSON.stringify(columns.event ? { event: columns.event } : {})}::jsonb)`);
	const ana = await guest("Ana invited, checked in", "attended");
	const dana = await guest("Dana invited, not here", "absent");
	const priya = await guest("Priya walk-in", "attended");
	const bo = await guest("Bo checked in from off the list", "attended");
	await audit(plant, {
		identity: { operation: "meetings.createWalkInContact" },
		result: { guest: { id: priya.id } },
	});
	await audit(plant, { identity: { operation: "meetings.createGuestContact" }, result: { guest: { id: dana.id } } });
	await audit(meeting, {
		before: { presence: { [ana.person]: "absent", [bo.person]: null } },
		event: "attendance_changed",
	});

	assert.deepEqual(
		await migrate(admin, schema),
		names.filter((name) => name >= TARGET),
	);
	const marked = (
		await admin.execute<{ id: string; walk_in: boolean }>(
			sql`SELECT id, walk_in FROM participation WHERE meeting_id = ${meeting}`,
		)
	).rows;
	assert.deepEqual(Object.fromEntries(marked.map((r) => [r.id, r.walk_in])), {
		[ana.id]: false,
		[dana.id]: false,
		[priya.id]: true,
		[bo.id]: true,
	});
});

const json = (value: unknown) => (value === undefined ? null : JSON.stringify(value));
