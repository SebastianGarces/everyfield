import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, before } from "node:test";
import { tenantId } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor, type WriteTx } from "../../../packages/domain/src/access/session.ts";
import { library } from "../../../packages/domain/src/documents/catalog.ts";
import { docTemplateById } from "../../../packages/domain/src/documents/doc-templates.ts";
import {
	documentsReader,
	documentsWriter,
	readMinistryDocuments,
} from "../../../packages/domain/src/documents/index.ts";
import { MINISTRY_TEMPLATES } from "../../../packages/domain/src/documents/ministry-templates.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { teamsReader, teamsWriter } from "../../../packages/domain/src/teams/index.ts";
import { fixture, ok, refused, type Actor } from "../../support/fixture.mts";
import { present } from "./support.mts";

const database = await fixture({ prefix: "mindocs", plant: { name: "Harvest Point" } });
const db = database.pools.runtime;
const P = database.tenant.id;
const Q = (await database.plant({ name: "Other Plant" })).id;
const { owner, admin, member } = database.actors;
const stranger = await database.actor({ kind: "plant", id: Q }, "owner");
after(() => database.close());

const authority = async (who: Actor) => {
	const actor = await RequestActor.resolve(db, who.session);
	assert.ok(actor instanceof RequestActor);
	return actor;
};
type Op<V> = (tx: WriteTx, context: never, raw: never) => Promise<V>;
const change = <V,>(op: Op<V>, plant: string, who: Actor, command: object) =>
	gatedTransaction(db, (tx) =>
		op(
			tx,
			{ session: who.session, selected: { kind: "plant", id: tenantId.parse(plant) } } as never,
			{ requestKey: randomUUID(), ...command } as never,
		),
	);
const setUp = async (plant: string, who: Actor) => {
	const selections = Object.keys(MINISTRY_TEMPLATES).map((teamKey) => ({ teamKey, roleKeys: [] }));
	ok(await change(teamsWriter.initialize, plant, who, { input: { expectedVersion: "2", mode: "import", selections } }));
	const { items } = ok(await teamsReader.list(db, await authority(who), {}));
	return (key: string) => present(items.find((team) => team.templateKey === key));
};
const contextual = async (who: Actor, teamId: string) =>
	ok(await documentsReader["templates.contextual"](db, await authority(who), { teamId })).templates.map((t) => t.id);
const shown = async (who: Actor, teamId: string) => ok(await readMinistryDocuments(db, await authority(who), teamId));
const make = async (who: Actor, templateId: string) =>
	ok(await documentsWriter.createFromTemplate(db, await authority(who), { templateId, requestKey: randomUUID() }));

let ours: Awaited<ReturnType<typeof setUp>>;
let theirs: Awaited<ReturnType<typeof setUp>>;
before(async () => {
	ours = await setUp(P, owner);
	theirs = await setUp(Q, stranger);
});

test("AC:CASE-DOC-001 a ministry of the caller's church offers its mapped library templates, and any other id offers none", async () => {
	const { templates } = await library();
	const listed = new Set(templates.map((template) => template.id));
	for (const [key, ids] of Object.entries(MINISTRY_TEMPLATES)) {
		for (const id of ids) assert.ok(listed.has(id) || docTemplateById(id), `${key} maps ${id}, which does not exist`);
		assert.deepEqual(
			await contextual(member, ours(key).id),
			ids.filter((id) => listed.has(id)),
			key,
		);
	}
	assert.deepEqual(await contextual(owner, ours("assimilation").id), [
		"response-card",
		"guest-sign-in-sheet",
		"follow-up-letter",
		"launch-sunday-checklists",
	]);
	for (const id of [randomUUID(), theirs("worship").id, ours("promotion").id])
		assert.deepEqual(await contextual(owner, id), []);
	assert.deepEqual(await contextual(stranger, ours("worship").id), []);
});

test("AC:CASE-DOC-001 a renamed ministry keeps its templates, and a ministry the church made with a predefined name gets none", async () => {
	const worship = ours("worship");
	ok(
		await change(teamsWriter.edit, P, owner, {
			expectedRevision: worship.revision,
			input: { teamId: worship.id, name: "Sunday music" },
		}),
	);
	assert.deepEqual(await contextual(owner, worship.id), ["launch-sunday-checklists"]);
	const { team } = ok(await change(teamsWriter.create, P, owner, { input: { name: "Worship" } }));
	assert.deepEqual(await shown(owner, team.id), { templates: [], documents: [] });
});

test("AC:CASE-DOC-001 a template only Owners and Admins can open is listed for them, not for a Member", async () => {
	const kids = ours("childrens_ministry").id;
	const checklists = { id: "launch-sunday-checklists", name: "Launch Sunday Checklists", opensIn: "library" };
	const policy = { id: "child-protection-policy", name: "Child Protection Policy", opensIn: "church" };
	for (const who of [owner, admin]) assert.deepEqual((await shown(who, kids)).templates, [policy, checklists]);
	assert.deepEqual((await shown(member, kids)).templates, [checklists]);
});

test("INV-tenancy: a ministry lists only its own church's live documents made from its templates", async () => {
	const kids = ours("childrens_ministry").id;
	const policy = await make(owner, "child-protection-policy");
	const gone = await make(owner, "child-protection-policy");
	await make(owner, "bylaws");
	const foreign = await make(stranger, "child-protection-policy");
	ok(
		await documentsWriter.deleteChurch(db, await authority(owner), {
			documentId: gone.id,
			expectedRevision: gone.revision,
		}),
	);
	const mine = [{ id: policy.id, title: policy.title }];
	for (const who of [owner, admin, member]) assert.deepEqual((await shown(who, kids)).documents, mine);
	assert.deepEqual((await shown(stranger, theirs("childrens_ministry").id)).documents, [
		{ id: foreign.id, title: foreign.title },
	]);
	assert.deepEqual((await shown(stranger, kids)).documents, []);
	ok(
		await documentsWriter.archiveChurch(db, await authority(owner), {
			documentId: policy.id,
			expectedRevision: policy.revision,
		}),
	);
	assert.deepEqual((await shown(owner, kids)).documents, []);
	await database.admin.execute(sql`UPDATE seat SET ended_at = now() WHERE account_id = ${stranger.id}`);
	const ended = RequestActor.of(stranger.session, (await authority(owner)).actor);
	refused(await readMinistryDocuments(db, ended, kids), "unavailable");
});
