import "../platform/setup.mts";
import test, { after, before, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { owner, sessionId, tenantId } from "../../../packages/contracts/src/common/index.ts";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { RequestActor, readViewer } from "../../../packages/domain/src/access/session.ts";
import { readPlantSharing } from "../../../packages/domain/src/organizations/sharing.ts";
import { queueJobs } from "../../../packages/domain/src/jobs/queue.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import {
	createLifecycleCleanup,
	deletionOperations,
	type WorkspaceDeletionNotice,
} from "../../../packages/domain/src/settings/index.ts";
import { issueRestrictedDeletionSession } from "../../../packages/domain/src/settings/deletion.ts";
import { openedDeletion } from "../../support/deletion-cookie.mts";
import { ok, refused, seeds, type Actor, type Workspace } from "../../support/fixture.mts";
import { testDatabase } from "../../support/test-database.mts";
import { freezeClock } from "../target/sql/knowledge/support.mts";

const DAY = 86_400_000;
const REQUESTED = new Date("2026-12-01T15:00:00.000Z");

const database = await testDatabase({
	prefix: "orgdeletion",
	roles: { runtime: ["runtime"], cleanup: ["cleanup"] },
	clock: REQUESTED,
});
const { admin, schema } = database;
const { runtime: db, cleanup } = database.pools;
const seed = seeds(admin);
const notices: WorkspaceDeletionNotice[] = [];
const api = deletionOperations({
	queue: (tx, i) =>
		queueJobs(tx, [
			{
				tenant: i.subject.id,
				kind: "lifecycle_purge",
				subject: i.witnessId,
				key: "purge/" + i.requestId,
				revision: i.revision,
				eligibleAt: i.eligibleAt,
			},
		]),
	workspaceNotice: async (_tx, notice) => void notices.push(notice),
});

async function at(when: Date) {
	await freezeClock(admin, schema, when);
	mock.timers.setTime(when.getTime());
}
before(() => mock.timers.enable({ apis: ["Date"], now: REQUESTED.getTime() }));
after(async () => {
	mock.timers.reset();
	await database.close();
});

const one = async (query: SQL) => (await admin.execute(query)).rows[0] ?? assert.fail("the query returned no row");
const count = async (query: SQL) => Number((await one(query)).n);
const command = (input: object, expectedRevision: string) => ({ input, expectedRevision, requestKey: randomUUID() });
async function fresh(who: Actor) {
	const session = sessionId.parse(randomUUID());
	await admin.execute(sql`INSERT INTO auth_session(id,user_id,token,expires_at)
		VALUES(${session},${who.user},${randomUUID()},clock_timestamp()+interval '60 days')`);
	return session;
}
const contextOf = async (who: Actor) => {
	const actor = await RequestActor.resolve(db, await fresh(who));
	assert.ok(actor instanceof RequestActor, JSON.stringify(actor));
	return actor.actor.context;
};
type Organization = Workspace & { kind: "organization" };

async function world() {
	const organization: Organization = await seed.organization("sending_network", { name: "Gulf Network" });
	const O = await seed.actor(organization, "owner", { user: { name: "Olivia Park" } });
	const A = await seed.actor(organization, "admin");
	const M = await seed.actor(organization, "member");
	const plant = await seed.plant({ name: "Harvest Point" });
	const P = await seed.actor(plant, "owner");
	await admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
			share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${plant.id},${organization.id},clock_timestamp(),true,true,true,true,true,true,true)`);
	return { organization, O, A, M, plant, P };
}
const revisionOf = async (o: Organization) =>
	String((await one(sql`SELECT revision::text AS revision FROM organization WHERE id=${o.id}`)).revision);
const ask = async (who: Actor, o: Organization) => {
	const revision = await revisionOf(o);
	const session = await fresh(who);
	return gatedTransaction(db, (tx) =>
		api.requestOrganizationDeletion(
			tx,
			{ session, selected: owner.parse(o) },
			command({ organization: o, confirmed: true }, revision),
		),
	);
};
const subjectOf = (o: Organization) => ({ kind: "organization" as const, id: tenantId.parse(o.id) });
async function proofFor(who: Actor, o: Organization) {
	const { request_id } = await one(sql`SELECT request_id FROM lifecycle_witness WHERE opaque_subject_id=${o.id}`);
	const request = { subject: subjectOf(o), requestId: String(request_id) };
	const proof = await openedDeletion(
		gatedTransaction(admin, (tx) =>
			issueRestrictedDeletionSession(tx, request, async () => ({ accountId: who.id, provenAt: new Date() })),
		),
		request,
	);
	return { proof, request };
}
const connections = async (x: Awaited<ReturnType<typeof world>>) => {
	const actor = await RequestActor.resolve(db, await fresh(x.P));
	assert.ok(actor instanceof RequestActor);
	return Object.values(await readPlantSharing(db, actor)).map((c) =>
		"organizationDisplayName" in c.sharing ? c.sharing.organizationDisplayName : c.sharing.status,
	);
};

test("only the Owner of an organization can ask to delete it; an Admin and a Member are refused", async () => {
	await at(REQUESTED);
	const x = await world();
	refused(await ask(x.A, x.organization));
	refused(await ask(x.M, x.organization));
	refused(await ask(x.P, x.organization));
	assert.equal(
		await count(sql`SELECT count(*) AS n FROM lifecycle_witness WHERE opaque_subject_id=${x.organization.id}`),
		0,
	);
	const pending = ok(await ask(x.O, x.organization));
	assert.deepEqual([pending.status, pending.subject], ["pending_deletion", subjectOf(x.organization)]);
	assert.equal(Date.parse(pending.cancelUntil) - Date.parse(pending.requestedAt), 30 * DAY);
});

test("during the window every seat loses the organization, connected church plants stop seeing it, and every seat holder gets the requested and cancelled notices", async () => {
	await at(REQUESTED);
	notices.length = 0;
	const x = await world();
	assert.deepEqual(await connections(x), ["Gulf Network"]);
	for (const who of [x.O, x.A, x.M]) assert.equal((await contextOf(who)).kind, "seat");
	const pending = ok(await ask(x.O, x.organization));

	assert.equal(
		await count(sql`SELECT count(*) AS n FROM auth_session s JOIN account a ON a.auth_user_id=s.user_id
			WHERE a.id IN (${x.O.id},${x.A.id},${x.M.id})`),
		0,
		"every open session of the organization's seats ended",
	);
	for (const who of [x.O, x.A, x.M]) {
		const context = await contextOf(who);
		assert.deepEqual(context, { kind: "account", owner: { kind: "account", id: who.id } });
		const viewer = await readViewer(db, await fresh(who));
		assert.notEqual(viewer?.authority?.actor.context.owner.kind, "organization");
	}
	assert.deepEqual(await connections(x), [], "the connected church plant no longer sees the organization");
	assert.equal((await contextOf(x.P)).kind, "seat", "the church plant keeps its own access");

	const requested = notices.find((n) => n.kind === "requested") ?? assert.fail("no requested notice");
	assert.deepEqual(
		[requested.workspace, requested.plant.name, requested.requester, requested.cancelUntil],
		["organization", "Gulf Network", { accountId: x.O.id, name: "Olivia Park" }, pending.cancelUntil],
	);
	assert.deepEqual(requested.recipients.map((r) => r.accountId).sort(), [x.O.id, x.A.id, x.M.id].sort());

	await at(new Date(REQUESTED.getTime() + 10 * DAY));
	const { proof, request } = await proofFor(x.O, x.organization);
	const kept = ok(
		await gatedTransaction(db, (tx) => api.cancelOrganizationDeletion(tx, proof, command(request, pending.revision))),
	);
	assert.equal(kept.status, "cancelled");
	const cancelled = notices.find((n) => n.kind === "cancelled") ?? assert.fail("no cancelled notice");
	assert.deepEqual(cancelled.recipients.map((r) => r.accountId).sort(), [x.O.id, x.A.id, x.M.id].sort());
	for (const who of [x.O, x.A, x.M]) {
		const context = await contextOf(who);
		assert.ok(context.kind === "seat" && context.owner.id === x.organization.id);
	}
	assert.deepEqual(await connections(x), ["Gulf Network"], "the connection comes back");
});

test("an Admin cannot keep the organization, and after the 30 days nobody can", async () => {
	await at(REQUESTED);
	const x = await world();
	const pending = ok(await ask(x.O, x.organization));
	const { request_id } = await one(
		sql`SELECT request_id FROM lifecycle_witness WHERE opaque_subject_id=${x.organization.id}`,
	);
	await assert.rejects(
		gatedTransaction(admin, (tx) =>
			issueRestrictedDeletionSession(
				tx,
				{ subject: subjectOf(x.organization), requestId: String(request_id) },
				async () => ({ accountId: x.A.id, provenAt: new Date() }),
			),
		),
	);
	await at(new Date(REQUESTED.getTime() + 31 * DAY));
	const { proof, request } = await proofFor(x.O, x.organization);
	refused(
		await gatedTransaction(db, (tx) => api.cancelOrganizationDeletion(tx, proof, command(request, pending.revision))),
		"deadline_passed",
	);
});

test("after the window the purge removes the organization's own data and leaves the connected church plant's data", async () => {
	await at(REQUESTED);
	const x = await world();
	const { id: seat } = await one(sql`SELECT id FROM seat WHERE organization_id=${x.organization.id} AND role='owner'`);
	await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		VALUES(${randomUUID()},${x.organization.id},'residency','Residency',${seat},1)`);
	await admin.execute(sql`INSERT INTO pipeline_stage(id,organization_id,stable_kind,label,position,revision)
		VALUES(${randomUUID()},${x.organization.id},'resident','Residents',0,1)`);
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
			commitment_state,pipeline_position,state,created_at)
		VALUES(${randomUUID()},${x.plant.id},${x.plant.id},'Jordan','other','leader','adult','unknown',1,'live',clock_timestamp())`);
	const pending = ok(await ask(x.O, x.organization));

	await at(new Date(REQUESTED.getTime() + 31 * DAY));
	const purge = createLifecycleCleanup(cleanup, {
		authorize: async () => true,
		removeOwnedResources: async () => true,
	});
	const done = await purge({
		subject: subjectOf(x.organization),
		requestId: pending.requestId,
		revision: pending.revision,
	});
	assert.equal(done.status, "purged");
	const left = await one(sql`SELECT
		(SELECT count(*)::int FROM seat WHERE organization_id=${x.organization.id}) AS seats,
		(SELECT count(*)::int FROM affiliation WHERE organization_id=${x.organization.id}) AS connections,
		(SELECT count(*)::int FROM development_program WHERE organization_id=${x.organization.id}) AS programs,
		(SELECT count(*)::int FROM pipeline_stage WHERE organization_id=${x.organization.id}) AS stages,
		(SELECT name FROM organization WHERE id=${x.organization.id}) AS name,
		(SELECT name FROM plant WHERE id=${x.plant.id}) AS plant,
		(SELECT count(*)::int FROM person WHERE plant_id=${x.plant.id}) AS people,
		(SELECT count(*)::int FROM seat WHERE plant_id=${x.plant.id} AND ended_at IS NULL) AS plant_seats`);
	assert.deepEqual(left, {
		seats: 0,
		connections: 0,
		programs: 0,
		stages: 0,
		name: "Removed organization",
		plant: "Harvest Point",
		people: 1,
		plant_seats: 1,
	});
	assert.equal((await contextOf(x.P)).kind, "seat");
	assert.ok((await contextOf(x.O)).kind === "account", "the Owner keeps their own login");
});
