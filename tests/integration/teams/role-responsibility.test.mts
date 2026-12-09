import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { fixture, type Fixture } from "../identity/invitations-support.mts";
import { createFacts } from "../../../packages/domain/src/intelligence/index.ts";
import { peopleWriter } from "../../../packages/domain/src/people/index.ts";
import { teamsReader, teamsWriter } from "../../../packages/domain/src/teams/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import type { WriteTx } from "../../../packages/domain/src/access/session.ts";
import { ok, refused } from "../../support/fixture.mts";

let f: Fixture;
let facts: ReturnType<typeof createFacts>;
before(async () => {
	f = await fixture();
	facts = createFacts();
});
after(() => f?.close());

type Plant = Awaited<ReturnType<typeof plant>>;
type Context = Plant["ctx"];
async function plant() {
	const w = await f.workspace();
	assert.ok(w.kind === "plant");
	const a = await f.account();
	await f.seat(a, w, "owner");
	return { w, actor: await f.actor(a.session), ctx: { session: a.session, selected: w } };
}
const run = <V,>(o: Plant, op: (t: WriteTx, c: Context, raw: unknown) => Promise<V>, input: unknown) =>
	gatedTransaction(f.db, (t) => op(t, o.ctx, input));
const one = async (q: SQL) => (await f.admin.execute(q)).rows[0]!;
const rev = async (table: string, id: string) =>
	String((await one(sql.raw(`SELECT revision::text AS r FROM ${table} WHERE id='${id}'`))).r);
const stored = async (roleId: string) =>
	(await one(sql`SELECT responsibility_key AS k FROM team_role WHERE id=${roleId}`)).k;
const lastAudit = async (roleId: string) =>
	await one(sql`SELECT kind, before_value AS before, after_value AS after FROM audit_event
		WHERE subject_id=${roleId} AND subject_type='team_role' ORDER BY occurred_at DESC, id DESC LIMIT 1`);

async function person(o: Plant, displayName: string) {
	return ok(
		await run(o, peopleWriter.createPerson, {
			requestKey: randomUUID(),
			input: { displayName, adultClassification: "adult" },
		}),
	).person;
}
const ministry = async (o: Plant, name: string) =>
	ok(await run(o, teamsWriter.create, { requestKey: randomUUID(), input: { name } })).team;
const createRole = (o: Plant, teamId: string, name: string, extra: Record<string, unknown> = {}) =>
	run(o, teamsWriter.createRole, { requestKey: randomUUID(), input: { teamId, name, ...extra } });
const editRole = async (o: Plant, roleId: string, patch: Record<string, unknown>) =>
	run(o, teamsWriter.editRole, {
		requestKey: randomUUID(),
		expectedRevision: await rev("team_role", roleId),
		input: { roleId, ...patch },
	});
async function fill(o: Plant, teamId: string, roleId: string, personId: string) {
	ok(
		await run(o, teamsWriter.assignRole, {
			requestKey: randomUUID(),
			expectedRevision: await rev("team_role", roleId),
			input: { roleId, teamId, personId },
		}),
	);
}
async function coverage(o: Plant) {
	const c = ok(await facts.readFacts(f.db, o.actor, {})).coverage;
	return {
		filled: c.filled,
		by: Object.fromEntries(c.responsibilities.map((r) => [r.key, r.people.map((p) => p.name)])),
	};
}

test("a hand-made role stores, changes and clears its Playbook responsibility, and each change is audited", async () => {
	const o = await plant();
	const kids = await ministry(o, "Kids");
	const made = ok(await createRole(o, kids.id, "Kids lead", { responsibilityKey: "children" })).role;
	assert.equal(made.responsibilityKey, "children");
	assert.equal(await stored(made.id), "children");
	const created = await lastAudit(made.id);
	assert.equal(created.kind, "create");
	assert.deepEqual(created.after, {
		name: "Kids lead",
		desiredSkills: null,
		leadership: false,
		responsibilityKey: "children",
	});

	const reopened = ok(await teamsReader.get(f.db, o.actor, { teamId: kids.id })).roles.find((r) => r.id === made.id);
	assert.equal(reopened?.responsibilityKey, "children", "reopening the ministry shows the choice");

	const changed = ok(await editRole(o, made.id, { responsibilityKey: "worship" })).role;
	assert.equal(changed.responsibilityKey, "worship");
	assert.equal(await stored(made.id), "worship");
	const edit = await lastAudit(made.id);
	assert.deepEqual(
		[edit.kind, edit.before, edit.after],
		["edit", { responsibilityKey: "children" }, { responsibilityKey: "worship" }],
	);

	ok(await editRole(o, made.id, { name: "Kids director" }));
	assert.equal(await stored(made.id), "worship", "an edit that leaves the choice out keeps it");

	const cleared = ok(await editRole(o, made.id, { responsibilityKey: null })).role;
	assert.equal(cleared.responsibilityKey, null);
	assert.equal(await stored(made.id), null);
	const clear = await lastAudit(made.id);
	assert.deepEqual([clear.before, clear.after], [{ responsibilityKey: "worship" }, { responsibilityKey: null }]);

	const plain = ok(await createRole(o, kids.id, "Helper")).role;
	assert.equal(await stored(plain.id), null, "a role made without a choice has none");
});

test("create and edit role refuse a responsibility outside the eight and store nothing", async () => {
	const o = await plant();
	const team = await ministry(o, "Prayer team");
	const roles = async () =>
		Number((await one(sql`SELECT count(*)::int AS n FROM team_role WHERE team_id=${team.id}`)).n);
	for (const key of ["prayer", "unknown_key"]) {
		refused(await createRole(o, team.id, "Prayer lead", { responsibilityKey: key }), "invalid_input");
		assert.equal(await roles(), 0);
	}
	const role = ok(await createRole(o, team.id, "Prayer lead", { responsibilityKey: "worship" })).role;
	const revision = await rev("team_role", role.id);
	for (const key of ["prayer", "unknown_key"]) {
		refused(await editRole(o, role.id, { responsibilityKey: key }), "invalid_input");
		assert.equal(await stored(role.id), "worship");
		assert.equal(await rev("team_role", role.id), revision);
	}
});

test("the holder of a role tied to a responsibility fills it; no holder, a retired role or an archived ministry fills nothing", async () => {
	const o = await plant();
	const maria = await person(o, "Maria Kids");
	const devon = await person(o, "Devon Admin");
	const sam = await person(o, "Sam Retired");
	const ana = await person(o, "Ana Archived");
	const empty = await coverage(o);
	assert.equal(empty.filled, 0);

	const kids = await ministry(o, "Kids");
	const lead = ok(await createRole(o, kids.id, "Kids lead", { responsibilityKey: "children" })).role;
	const open = ok(await createRole(o, kids.id, "Nursery", { responsibilityKey: "facilities" })).role;
	assert.equal((await coverage(o)).filled, 0, "roles with no holder fill nothing");
	await fill(o, kids.id, lead.id, maria.id);
	const filled = await coverage(o);
	assert.equal(filled.filled, 1);
	assert.deepEqual(filled.by.children, ["Maria Kids"]);
	assert.deepEqual(filled.by.facilities, []);
	void open;

	const office = await ministry(o, "Office");
	const books = ok(await createRole(o, office.id, "Bookkeeper", { responsibilityKey: "administration_finance" })).role;
	await fill(o, office.id, books.id, devon.id);
	const admin = await coverage(o);
	assert.deepEqual([admin.filled, admin.by.administration_finance], [2, ["Devon Admin"]]);

	const retiring = ok(await createRole(o, office.id, "Sound", { responsibilityKey: "technology" })).role;
	await fill(o, office.id, retiring.id, sam.id);
	assert.deepEqual((await coverage(o)).by.technology, ["Sam Retired"]);
	ok(
		await run(o, teamsWriter.retireRole, {
			requestKey: randomUUID(),
			expectedRevision: await rev("team_role", retiring.id),
			input: { roleId: retiring.id },
		}),
	);
	const retired = await coverage(o);
	assert.deepEqual([retired.filled, retired.by.technology], [2, []], "a retired role fills nothing");

	const outreach = await ministry(o, "Outreach");
	const promo = ok(await createRole(o, outreach.id, "Promo lead", { responsibilityKey: "promotion" })).role;
	await fill(o, outreach.id, promo.id, ana.id);
	assert.deepEqual((await coverage(o)).by.promotion, ["Ana Archived"]);
	ok(
		await run(o, teamsWriter.archive, {
			requestKey: randomUUID(),
			expectedRevision: await rev("team", outreach.id),
			input: { teamId: outreach.id },
		}),
	);
	const archived = await coverage(o);
	assert.deepEqual([archived.filled, archived.by.promotion], [2, []], "a role in an archived ministry fills nothing");
});

test("two roles tied to one responsibility count it once and list both holders", async () => {
	const o = await plant();
	const a = await person(o, "Alex Worship");
	const b = await person(o, "Blake Worship");
	const team = await ministry(o, "Worship");
	const first = ok(await createRole(o, team.id, "Worship lead", { responsibilityKey: "worship" })).role;
	const second = ok(await createRole(o, team.id, "Band lead", { responsibilityKey: "worship" })).role;
	await fill(o, team.id, first.id, a.id);
	await fill(o, team.id, second.id, b.id);
	const read = await coverage(o);
	assert.equal(read.filled, 1);
	assert.deepEqual(read.by.worship, ["Alex Worship", "Blake Worship"]);
});

test("choosing None on a template role clears its responsibility and its holder stops counting", async () => {
	const o = await plant();
	const holder = await person(o, "Template Holder");
	ok(
		await run(o, teamsWriter.initialize, {
			requestKey: randomUUID(),
			input: {
				expectedVersion: "2",
				mode: "import",
				selections: [{ teamKey: "worship", roleKeys: ["worship_lead"] }],
			},
		}),
	);
	const role = (await one(sql`SELECT r.id, r.team_id AS team, r.responsibility_key AS k FROM team_role r
		WHERE r.plant_id=${o.w.id} AND r.template_key='worship_lead'`)) as { id: string; team: string; k: string };
	assert.equal(role.k, "worship");
	await fill(o, role.team, role.id, holder.id);
	assert.deepEqual((await coverage(o)).by.worship, ["Template Holder"]);
	ok(await editRole(o, role.id, { responsibilityKey: null }));
	assert.equal(await stored(role.id), null);
	const read = await coverage(o);
	assert.deepEqual([read.filled, read.by.worship], [0, []]);
});
