import { toShown } from "../../../apps/web/src/features/teams/training/model.ts";
import { progressFor, trainingRate } from "../../../apps/web/src/features/teams/training/progress.ts";
import { fixture, ok, refused } from "../../support/fixture.mts";
import { sql, type SQL } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { tenantId } from "../../../packages/contracts/src/common/index.ts";
import { RequestActor, type WriteTx } from "../../../packages/domain/src/access/session.ts";
import { peopleWriter } from "../../../packages/domain/src/people/index.ts";
import { sectionOperations } from "../../../packages/domain/src/settings/index.ts";
import { createOrganizationAdapter } from "../../../packages/domain/src/organizations/index.ts";
import { drawingLines, drawingPdf, drawingSvg } from "../../../packages/domain/src/teams/chart.ts";
import {
	readTeamDirectory,
	readTeamTraining,
	teamsReader,
	teamsWriter,
	trainingReader,
} from "../../../packages/domain/src/teams/index.ts";
import { caseOf } from "../target/sql/core/support.mts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

const noReminders = async () => {
	throw Error("unexpected task reminder replan");
};
const database = await fixture({ prefix: "wp017", max: 6 });
const { admin } = database;
const db = database.pools.runtime;
const P = database.tenant.id;
const Q = (await database.plant({ timezone: "America/New_York" })).id;
const actors = [
	database.actors.owner,
	database.actors.member,
	database.actors.admin,
	await database.actor({ kind: "plant", id: Q }, "admin"),
];
const ctx = (who = 0) => ({
	session: actors[who]!.session,
	selected: { kind: "plant" as const, id: tenantId.parse(who === 3 ? Q : P) },
});
type Context = ReturnType<typeof ctx>;
const tx = <V,>(body: (t: WriteTx) => Promise<V>) => gatedTransaction(db, body);
const run = <V,>(op: (t: WriteTx, context: Context, raw: unknown) => Promise<V>, input: unknown, who = 0) =>
	tx((t) => op(t, ctx(who), input));
const key = () => randomUUID();
const viewer = async (who = 0) => {
	const actor = await RequestActor.resolve(db, actors[who]!.session);
	assert.ok(actor instanceof RequestActor);
	return actor;
};
const count = async (query: SQL) => Number((await admin.execute(query)).rows[0]!.n);
const rev = async (table: string, id: string) =>
	(await admin.execute<{ r: string }>(sql.raw(`SELECT revision::text AS r FROM ${table} WHERE id='${id}'`))).rows[0]!.r;

async function person(name: string, fields: { plant?: string; stage?: string; account?: string } = {}) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,created_at,linked_account_id) VALUES(${id},${fields.plant ?? P},${fields.plant ?? P},${name},'other',
		${fields.stage ?? "prospect"},'unknown','unknown',0,'live',clock_timestamp(),${fields.account ?? null})`);
	return id;
}
async function makeTeam(name: string, who = 0) {
	const team = ok(await run(teamsWriter.create, { requestKey: key(), input: { name } }, who)).team;
	const stored = Number(
		(await admin.execute(sql`SELECT sort_order FROM team WHERE id=${team.id}`)).rows[0]!.sort_order,
	);
	assert.equal(team.sortOrder, stored);
	return team;
}
async function makeRole(teamId: string, name: string, fields: { leadership?: boolean; desiredSkills?: string } = {}) {
	return ok(
		await run(teamsWriter.createRole, {
			requestKey: key(),
			input: { teamId, name, ...fields },
		}),
	).role;
}
type Init = {
	requestKey?: string;
	expectedVersion: string;
	mode: string;
	selections: { teamKey: string; roleKeys: string[]; destinationTeamId?: string }[];
};
function initInput(input: Init) {
	return {
		requestKey: input.requestKey ?? key(),
		input: { expectedVersion: input.expectedVersion, mode: input.mode, selections: input.selections },
	};
}
const init = (input: Init, who = 0) => run(teamsWriter.initialize, initInput(input), who);

after(async () => {
	await database.close();
});

test("AC:B01-004 AC:B01-011 AC:B01-032 skip, read and cancel add no teams and keep history", async () => {
	const team = await makeTeam("History desk");
	const slot = await makeRole(team.id, "Greeter");
	const alex = await person("Alex History");
	ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: alex },
		}),
	);
	ok(
		await run(teamsWriter.endMembership, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, personId: alex },
		}),
	);
	const ended = await count(
		sql`SELECT count(*)::int AS n FROM team_tenure WHERE person_id=${alex} AND ended_on IS NOT NULL`,
	);
	const rowsNow = () =>
		count(sql`SELECT ((SELECT count(*) FROM team WHERE plant_id=${P}) + (SELECT count(*) FROM team_role
			WHERE plant_id=${P}) + (SELECT count(*) FROM team_tenure WHERE plant_id=${P}))::int AS n`);
	const before = await rowsNow();
	const skipped = caseOf("intelligence", "B01-011");
	const resumed = caseOf("intelligence", "B01-032");
	for (const mode of skipped.action.arguments.actions as string[]) {
		const value = ok(await init({ expectedVersion: "2", mode, selections: [] }));
		assert.equal(value.newTenantRows, skipped.expected.result.new_tenant_rows);
		assert.equal(value.newTeams, resumed.expected.result.new_teams);
		assert.equal(value.phase, resumed.expected.result.phase);
	}
	assert.equal(await rowsNow(), before);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_tenure WHERE person_id=${alex} AND ended_on IS NOT NULL`),
		ended,
	);

	const k = caseOf("intelligence", "B01-004");
	const desk = await makeTeam("Participant states");
	const archivedTeam = await makeTeam("Archived participants");
	const people: Record<string, string> = {};
	for (const state of k.action.arguments.participants as string[]) {
		const where = state === "archived" ? archivedTeam : desk;
		const role = await makeRole(where.id, `${state} slot`);
		people[state] = await person(`Pat ${state}`);
		const placed = ok(
			await run(teamsWriter.assignRole, {
				requestKey: key(),
				expectedRevision: await rev("team_role", role.id),
				input: { roleId: role.id, teamId: where.id, personId: people[state] },
			}),
		);
		if (state === "pending")
			ok(
				await run(teamsWriter.correctTenure, {
					requestKey: key(),
					expectedRevision: await rev("team_tenure", placed.tenureId!),
					input: { tenureId: placed.tenureId, startedOn: "2099-01-04", endedOn: null, reason: "Starts later" },
				}),
			);
	}
	ok(
		await run(teamsWriter.endMembership, {
			requestKey: key(),
			expectedRevision: await rev("team", desk.id),
			input: { teamId: desk.id, personId: people.inactive },
		}),
	);
	ok(
		await run(teamsWriter.archive, {
			requestKey: key(),
			expectedRevision: await rev("team", archivedTeam.id),
			input: { teamId: archivedTeam.id },
		}),
	);
	const health = ok(await trainingReader.readAggregateHealth(db, await viewer(), {}));
	const current = health.teams.find((t) => t.teamId === desk.id)!;
	assert.deepEqual(
		[current.filledSlots, current.distinctPeople],
		[(k.expected.result.included_states as string[]).length, 1],
	);
	assert.equal(
		health.teams.some((t) => t.teamId === archivedTeam.id),
		false,
	);
	const kept = await admin.execute<{ person_id: string }>(
		sql`SELECT person_id FROM team_tenure WHERE plant_id=${P} AND person_id IN (${sql.join(
			(k.expected.result.historical_states_retained as string[]).map((state) => sql`${people[state]}`),
			sql`,`,
		)})`,
	);
	assert.equal(kept.rows.length, (k.expected.result.historical_states_retained as string[]).length);
	assert.equal(k.action.arguments.history_retained, true);
});

test("AC:B01-010 AC:B01-012 AC:B01-013 AC:B01-014 AC:B01-015 AC:B01-029 AC:B01-030 AC:B01-031 AC:TARGET-TEAM-001 AC:TARGET-TEAM-003 import keeps the chosen rows and the custom teams", async () => {
	const K = (id: string) => caseOf("intelligence", id);
	const custom = await makeTeam("Hospitality desk");
	const accounts = await count(sql`SELECT count(*)::int AS n FROM account`);
	const seats = await count(sql`SELECT count(*)::int AS n FROM seat`);
	const tenantRows = () =>
		count(sql`SELECT ((SELECT count(*) FROM team WHERE plant_id=${P}) + (SELECT count(*) FROM team_role
			WHERE plant_id=${P}))::int AS n`);
	const untouchedRows = await tenantRows();
	const stale = K("B01-015");
	assert.equal(
		refused(
			await init({
				expectedVersion: String(stale.action.arguments.expected_version),
				mode: "import",
				selections: [{ teamKey: "worship", roleKeys: ["worship_lead"] }],
			}),
			"stale_template_version",
		).code,
		stale.expected.result.error_code,
	);
	assert.equal(String(stale.action.arguments.current_version), "2");
	assert.equal((await tenantRows()) - untouchedRows, stale.expected.result.new_rows);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team WHERE id=${custom.id}`), 1);
	const unsent = [
		{ selections: [{ teamKey: "worship", roleKeys: [], label: "Music" }] },
		{ selections: [{ teamKey: "worship", roleKeys: [], personId: randomUUID() }] },
		{ selections: [], lines: [] },
		{ selections: [], reviewDigest: "0".repeat(64) },
	];
	for (const extra of unsent) {
		const sent = initInput({ expectedVersion: "2", mode: "import", selections: [] });
		Object.assign(sent.input, extra);
		refused(await run(teamsWriter.initialize, sent), "invalid_input");
	}
	const foreign = K("B01-029");
	assert.equal(
		refused(
			await init({
				expectedVersion: "2",
				mode: "import",
				selections: [
					{ teamKey: "facilities", roleKeys: ["facilities_lead"] },
					{ teamKey: "worship", roleKeys: [String(foreign.action.arguments.role_key)] },
				],
			}),
			"access_denied",
		).code,
		foreign.expected.result.error_code,
	);
	assert.equal((await tenantRows()) - untouchedRows, foreign.expected.result.imported_rows);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team WHERE id=${custom.id}`), 1);
	const beforePreview = await count(sql`SELECT count(*)::int AS n FROM team WHERE plant_id=${P}`);
	const catalog = ok(await teamsReader.listImportTemplates(db, await viewer(), {}));
	assert.equal(catalog.newTenantRows, 0);
	assert.equal(catalog.version, "2");
	assert.equal(catalog.teams.length, 10);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team WHERE plant_id=${P}`), beforePreview);
	const worship = {
		expectedVersion: "2",
		mode: "import",
		selections: [{ teamKey: "worship", roleKeys: ["worship_lead"] }],
	};
	const same = initInput({ ...worship, requestKey: key() });
	const chosen = K("B01-010");
	const [first, second] = await Promise.all([run(teamsWriter.initialize, same), run(teamsWriter.initialize, same)]);
	assert.equal(first.status, "ok", JSON.stringify(first));
	assert.equal(second.status, "ok", JSON.stringify(second));
	assert.deepEqual(first.value.teamKeys, chosen.expected.result.team_keys);
	assert.deepEqual(first.value.roleKeys, chosen.expected.result.role_keys);
	assert.equal(first.value.newTenantRows, 2);
	assert.equal((await tenantRows()) - untouchedRows, 2 + Number(chosen.expected.result.automatic_other_rows));
	assert.deepEqual(
		(
			await admin.execute(sql`SELECT r.template_key FROM team_role r JOIN team t ON t.id=r.team_id
			WHERE t.plant_id=${P} AND t.template_key='worship'`)
		).rows.map((r) => r.template_key),
		chosen.expected.result.role_keys,
	);
	assert.equal(second.value.receiptId, first.value.receiptId);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team WHERE plant_id=${P} AND template_key='worship'`), 1);
	const replay = ok(await run(teamsWriter.initialize, same));
	assert.equal(replay.receiptId, first.value.receiptId);
	const retried = K("B01-014");
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE request_key=${same.requestKey}`),
		retried.expected.result.receipts,
	);
	assert.equal(
		(await count(sql`SELECT count(*)::int AS n FROM team_role WHERE plant_id=${P} AND template_key='worship_lead'`)) -
			1,
		retried.expected.result.duplicate_rows,
	);
	const named = await makeTeam("Worship");
	const worshipId = (
		await admin.execute<{ id: string }>(sql`SELECT id FROM team WHERE plant_id=${P} AND template_key='worship'`)
	).rows[0]!.id;
	const renamed = ok(
		await run(teamsWriter.edit, {
			requestKey: key(),
			expectedRevision: await rev("team", worshipId),
			input: { teamId: worshipId, name: "Gathering music" },
		}),
	);
	const relabeled = K("B01-013");
	assert.equal(renamed.stableKey, relabeled.expected.result.stable_key);
	assert.equal(renamed.team.name, relabeled.expected.result.label);
	assert.equal(renamed.team.templateKey, relabeled.expected.result.stable_key);
	assert.equal((await admin.execute(sql`SELECT name FROM team WHERE id=${named.id}`)).rows[0]!.name, "Worship");
	assert.equal(
		(await admin.execute(sql`SELECT template_key FROM team WHERE id=${named.id}`)).rows[0]!.template_key,
		null,
	);
	refused(
		await run(
			teamsWriter.edit,
			{
				requestKey: key(),
				expectedRevision: await rev("team", worshipId),
				input: { teamId: worshipId, name: "Other" },
			},
			3,
		),
		"unavailable",
	);
	refused(
		await run(teamsWriter.edit, {
			requestKey: key(),
			expectedRevision: "1",
			input: { teamId: randomUUID(), name: "Missing" },
		}),
	);
	const destination = await makeTeam("Facilities");
	const other = await makeTeam("Facilities");
	const placed = ok(
		await init({
			expectedVersion: "2",
			mode: "import",
			selections: [{ teamKey: "facilities", roleKeys: ["facilities_lead"], destinationTeamId: destination.id }],
		}),
	);
	const placedCase = K("B01-030");
	assert.equal(placed.newSelectedRoles, (placedCase.expected.result.roles as string[]).length);
	assert.deepEqual(placed.roleKeys, ["facilities_lead"]);
	assert.equal(placed.newTeams, 0);
	const roleTeam = (
		await admin.execute(sql`SELECT team_id FROM team_role WHERE plant_id=${P} AND template_key='facilities_lead'`)
	).rows[0]!.team_id;
	assert.equal(roleTeam, destination.id);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team_role WHERE team_id=${other.id}`), 0);
	assert.deepEqual(
		{
			...(
				await admin.execute(sql`SELECT name, template_key, revision::text AS revision FROM team WHERE id=${other.id}`)
			).rows[0],
		},
		{ name: "Facilities", template_key: null, revision: "1" },
	);
	assert.equal(placedCase.expected.result.other_same_name_team_changed, false);
	const lead = ok(
		await init({
			expectedVersion: "2",
			mode: "import",
			selections: [{ teamKey: "leadership", roleKeys: ["senior_pastor"] }],
		}),
	);
	assert.deepEqual(lead.teamKeys, ["leadership"]);
	assert.deepEqual(lead.roleKeys, ["senior_pastor"]);
	assert.equal(lead.label, "Leadership");
	assert.equal(lead.createdResponsibilities, 0);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM team_role WHERE plant_id=${P} AND template_key='launch_coordinator'`,
		),
		0,
	);
	const pastorRole = (
		await admin.execute<{ id: string; team_id: string }>(
			sql`SELECT id, team_id FROM team_role WHERE plant_id=${P} AND template_key='senior_pastor'`,
		)
	).rows[0]!;
	const pastorCase = K("B01-031");
	assert.equal(pastorCase.expected.result.assigned_role, pastorCase.action.arguments.selected_role);
	assert.equal(pastorCase.action.arguments.selected_role, "senior_pastor");
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_tenure WHERE role_id=${pastorRole.id}`),
		pastorCase.action.arguments.occupant ?? 0,
	);
	const pastor = await person("Pastor Pat");
	const appointed = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", pastorRole.id),
			input: { roleId: pastorRole.id, teamId: pastorRole.team_id, personId: pastor },
		}),
	);
	assert.deepEqual([appointed.roleId, appointed.personId], [pastorRole.id, pastor]);
	assert.equal(
		(await count(sql`SELECT count(*)::int AS n FROM seat`)) - seats,
		pastorCase.expected.result.new_account_grants,
	);
	const occupied = ok(
		await init({
			expectedVersion: "2",
			mode: "import",
			selections: [{ teamKey: "leadership", roleKeys: ["senior_pastor"] }],
		}),
	);
	assert.equal(occupied.newTenantRows, 0);
	assert.equal(
		(
			await admin.execute(
				sql`SELECT tn.person_id FROM team_tenure tn JOIN team_role r ON r.id=tn.role_id
					WHERE r.template_key='senior_pastor' AND tn.ended_on IS NULL AND r.plant_id=${P}`,
			)
		).rows[0]!.person_id,
		pastor,
	);
	const again = ok(
		await init({
			expectedVersion: "2",
			mode: "import",
			selections: [{ teamKey: "worship", roleKeys: ["worship_lead"] }],
		}),
	);
	assert.equal(again.newTeams, 0);
	assert.equal(again.newSelectedRoles, 0);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team_role WHERE team_id=${named.id}`), 0);
	assert.equal(relabeled.expected.result.custom_matched_by_name, false);
	const later = ok(
		await init({
			expectedVersion: "2",
			mode: "import",
			selections: [{ teamKey: "prayer", roleKeys: ["prayer_lead"] }],
		}),
	);
	const partial = K("B01-012");
	assert.equal(later.newSelectedRoles, partial.expected.result.new_selected_roles);
	assert.equal(later.importOfferAvailable, partial.expected.result.import_offer_available);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM account`), accounts);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM seat`), seats);
});

test("AC:GAP-TEAM-002 AC:TARGET-TEAM-002 archive keeps history and the linked task", async () => {
	const team = await makeTeam("Archive desk");
	const slot = await makeRole(team.id, "Host");
	const alex = await person("Alex Archive");
	ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: alex },
		}),
	);
	const taskId = randomUUID();
	await admin.execute(
		sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,team_id)
			VALUES(${taskId},${P},'Staff the room','ministry_team','medium','not_started',clock_timestamp(),'undated',${team.id})`,
	);
	refused(
		await run(
			teamsWriter.archive,
			{ requestKey: key(), expectedRevision: await rev("team", team.id), input: { teamId: team.id } },
			1,
		),
		"access_denied",
	);
	const revision = await rev("team", team.id);
	const audits = await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${team.id}`);
	refused(
		await run(teamsWriter.archive, { requestKey: key(), expectedRevision: "9", input: { teamId: team.id } }),
		"conflict",
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${team.id}`), audits);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team WHERE id=${team.id} AND archived_at IS NULL`), 1);
	const archived = ok(
		await run(teamsWriter.archive, { requestKey: key(), expectedRevision: revision, input: { teamId: team.id } }),
	);
	assert.equal(archived.team.archived, true);
	const page = ok(await teamsReader.list(db, await viewer(), { includeArchived: true }));
	assert.equal(page.ordinaryIds.includes(team.id), false);
	assert.equal(page.archivedIds.includes(team.id), true);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team_tenure WHERE role_id=${slot.id}`), 1);
	assert.equal((await admin.execute(sql`SELECT team_id FROM task WHERE id=${taskId}`)).rows[0]!.team_id, team.id);
	const replay = ok(
		await run(teamsWriter.archive, {
			requestKey: archived.receiptId ? key() : key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id },
		}),
	);
	assert.equal(replay.outcome, "noop");
	const restored = ok(
		await run(teamsWriter.restore, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id },
		}),
	);
	assert.equal(restored.team.archived, false);
	const corrected = ok(
		await run(teamsWriter.edit, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, name: "Archive desk corrected", reason: "Spelling" },
		}),
	);
	assert.equal(corrected.team.name, "Archive desk corrected");
	const history = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id }));
	assert.equal(history.entries.length > 0, true);
	assert.equal(JSON.stringify(history).includes(actors[0]!.id), false);
});

test("AC:TARGET-TEAM-005 AC:TARGET-TEAM-006 AC:GAP-TEAM-014 AC:TARGET-TEAM-014 a role has one live person, and lists hide safety fields", async () => {
	const team = await makeTeam("Music");
	refused(
		await run(teamsWriter.createRole, {
			requestKey: key(),
			input: { teamId: team.id, name: "Fake lead", templateKey: "worship_lead" },
		}),
		"invalid_input",
	);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_role WHERE team_id=${team.id} AND template_key='worship_lead'`),
		0,
	);
	refused(await teamsReader.list(db, await viewer(), { background_check: "passed" }), "unsupported_filter");
	const other = await makeTeam("Welcome");
	const slot = await makeRole(team.id, "Player", { desiredSkills: "guitar" });
	const lead = await makeRole(team.id, "Director", { leadership: true });
	const away = await makeRole(other.id, "Door", { desiredSkills: "guitar" });
	const alex = await person("Alex Player", { stage: "core_group" });
	const casey = await person("Casey Player", { stage: "leader" });
	const first = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: alex },
		}),
	);
	assert.equal(first.stage, "launch_team");
	assert.equal(first.warning, null);
	assert.equal((await admin.execute(sql`SELECT stage FROM person WHERE id=${alex}`)).rows[0]!.stage, "launch_team");
	assert.equal(
		Number(
			(await admin.execute(sql`SELECT pipeline_position FROM person WHERE id=${alex}`)).rows[0]!.pipeline_position,
		),
		0,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${alex} AND action='people.stage_changed'`,
		),
		1,
	);
	const again = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: alex },
		}),
	);
	assert.equal(again.outcome, "noop");
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${alex} AND action='people.stage_changed'`,
		),
		1,
	);
	refused(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: casey },
		}),
		"occupied",
	);
	const raceRole = await makeRole(team.id, "Race");
	const raceRevision = await rev("team_role", raceRole.id);
	const raced = await Promise.all([
		run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: raceRevision,
			input: { roleId: raceRole.id, teamId: team.id, personId: alex },
		}),
		run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: raceRevision,
			input: { roleId: raceRole.id, teamId: team.id, personId: casey },
		}),
	]);
	assert.equal(raced.filter((result) => result.status === "ok").length, 1);
	assert.equal(raced.filter((result) => result.status === "refused" && result.error.code === "occupied").length, 1);
	const second = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", away.id),
			input: { roleId: away.id, teamId: other.id, personId: alex },
		}),
	);
	assert.equal(second.warning, "overload");
	assert.equal(second.stage, "launch_team");
	refused(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", away.id),
			input: { roleId: away.id, teamId: team.id, personId: alex },
		}),
		"invalid_subject",
	);
	const led = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", lead.id),
			input: { roleId: lead.id, teamId: team.id, personId: casey },
		}),
	);
	assert.equal(led.stage, "leader");
	const derived = (await admin.execute(sql`SELECT leader_person_id, leader_source FROM team WHERE id=${team.id}`))
		.rows[0]!;
	assert.equal(derived.leader_person_id, casey);
	assert.equal(derived.leader_source, "role_derived");
	ok(
		await run(teamsWriter.retireRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", lead.id),
			input: { roleId: lead.id },
		}),
	);
	assert.equal(
		(await admin.execute(sql`SELECT leader_person_id, leader_source FROM team WHERE id=${team.id}`)).rows[0]!
			.leader_source,
		null,
	);
	ok(
		await run(teamsWriter.endMembership, {
			requestKey: key(),
			expectedRevision: await rev("team", other.id),
			input: { teamId: other.id, personId: alex },
		}),
	);
	const ended = await count(
		sql`SELECT count(*)::int AS n FROM team_tenure WHERE person_id=${alex} AND role_id=${away.id} AND ended_on IS NOT NULL`,
	);
	assert.equal(ended, 1);
	const returned = ok(
		await run(teamsWriter.reactivateMembership, {
			requestKey: key(),
			expectedRevision: await rev("team_role", away.id),
			input: { roleId: away.id, personId: alex },
		}),
	);
	assert.notEqual(returned.tenureId, null);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM team_tenure WHERE id=${returned.tenureId} AND previous_tenure_id IS NOT NULL AND ended_on IS NULL`,
		),
		1,
	);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_tenure WHERE role_id=${away.id} AND ended_on IS NOT NULL`),
		1,
	);
	const roles = ok(await teamsReader.listRoles(db, await viewer(), { teamId: team.id }));
	assert.equal(roles.roles.find((item) => item.id === slot.id)!.desiredSkills, "guitar");
	assert.equal(JSON.stringify(roles).includes("background"), false);
	assert.equal(JSON.stringify(roles).includes("penalty"), false);
	const assignments = ok(await teamsReader.listPersonAssignments(db, await viewer(), { personId: alex }));
	assert.equal(JSON.stringify(assignments).includes("background"), false);
	assert.equal(
		assignments.assignments.some((item) => item.desiredSkills === "guitar"),
		true,
	);
	const retired = ok(
		await run(teamsWriter.retireRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id },
		}),
	);
	assert.equal(retired.activeStaffingSlots, 0);
	assert.equal(retired.historicalOccupant, "Alex Player");
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_tenure WHERE role_id=${slot.id} AND ended_on IS NULL`),
		0,
	);
	const explicit = await person("Explicit Lead", { stage: "launch_team" });
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, personId: explicit },
		}),
	);
	const leader = (await admin.execute(sql`SELECT leader_person_id, leader_source FROM team WHERE id=${team.id}`))
		.rows[0]!;
	assert.equal(leader.leader_person_id, explicit);
	assert.equal(leader.leader_source, "explicit");
	assert.equal((await admin.execute(sql`SELECT stage FROM person WHERE id=${explicit}`)).rows[0]!.stage, "leader");
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${explicit} AND action='people.stage_changed'`,
		),
		1,
	);
	assert.equal(
		Number(
			(await admin.execute(sql`SELECT pipeline_position FROM person WHERE id=${explicit}`)).rows[0]!.pipeline_position,
		),
		0,
	);
});

test("AC:TARGET-TEAM-006 a second role on the same team counts as one team", async () => {
	const team = await makeTeam("Kitchen");
	const cook = await makeRole(team.id, "Cook");
	const helper = await makeRole(team.id, "Helper");
	const sam = await person("Sam Cook", { stage: "launch_team" });
	const first = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", cook.id),
			input: { roleId: cook.id, teamId: team.id, personId: sam },
		}),
	);
	assert.equal(first.teamCount, 1);
	assert.equal(first.warning, null);
	const second = ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", helper.id),
			input: { roleId: helper.id, teamId: team.id, personId: sam },
		}),
	);
	assert.equal(second.teamCount, 1);
	assert.equal(second.warning, null);
	assert.equal(
		await count(
			sql`SELECT count(DISTINCT r.team_id)::int AS n FROM team_tenure tn JOIN team_role r ON r.id = tn.role_id WHERE tn.person_id=${sam} AND tn.ended_on IS NULL`,
		),
		1,
	);
	ok(
		await run(teamsWriter.endMembership, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, personId: sam },
		}),
	);
	const returned = ok(
		await run(teamsWriter.reactivateMembership, {
			requestKey: key(),
			expectedRevision: await rev("team_role", cook.id),
			input: { roleId: cook.id, personId: sam },
		}),
	);
	assert.equal(returned.teamCount, 1);
	assert.equal(returned.warning, null);
	const again = ok(
		await run(teamsWriter.reactivateMembership, {
			requestKey: key(),
			expectedRevision: await rev("team_role", helper.id),
			input: { roleId: helper.id, personId: sam },
		}),
	);
	assert.equal(again.teamCount, 1);
	assert.equal(again.warning, null);
});

test("AC:TARGET-TEAM-012 the org chart and its PDF use the same wrapped lines", async () => {
	const longName = "A".repeat(200);
	const root = (
		await admin.execute<{ id: string }>(sql`SELECT id FROM team WHERE plant_id=${P} AND template_key='leadership'`)
	).rows[0]!.id;
	const named = await makeTeam(longName);
	const hidden = await makeTeam("Hidden chart");
	await run(teamsWriter.archive, {
		requestKey: key(),
		expectedRevision: await rev("team", hidden.id),
		input: { teamId: hidden.id },
	});
	const foreign = randomUUID();
	await admin.execute(
		sql`INSERT INTO team(id,plant_id,name,state,sort_order) VALUES(${foreign},${Q},'Foreign team','forming',1)`,
	);
	const chart = ok(await teamsReader.readOrgChart(db, await viewer(), {}));
	assert.equal(
		chart.nodes.some((node) => node.id === foreign),
		false,
	);
	assert.equal(
		chart.nodes.some((node) => node.id === hidden.id),
		false,
	);
	assert.equal(
		chart.nodes.some((node) => node.id === named.id),
		true,
	);
	assert.equal(chart.nodes.find((node) => node.id === named.id)!.parentId, root);
	assert.equal(chart.nodes.find((node) => node.id === root)!.parentId, null);
	const withArchived = ok(await teamsReader.readOrgChart(db, await viewer(), { includeArchived: true }));
	assert.equal(
		withArchived.nodes.some((node) => node.id === hidden.id),
		true,
	);
	const exported = ok(await teamsReader.readOrgChartExport(db, await viewer(), {}));
	assert.equal(exported.format, "pdf");
	assert.equal(exported.pdf.startsWith("%PDF-1.4"), true);
	const chunks = [];
	for (let i = 0; i < longName.length; i += 42) chunks.push(longName.slice(i, i + 42));
	for (const chunk of chunks) assert.equal(exported.lines.includes(chunk), true, chunk);
	for (const line of exported.lines) {
		assert.equal(line.length <= 42, true, line);
		assert.equal(exported.pdf.includes(line), true);
		assert.equal(exported.svg.includes(line), true);
	}
	assert.equal(JSON.stringify(exported.nodes).includes("account"), false);
	assert.equal(Object.hasOwn(exported.nodes[0]!, "leaderName"), true);
});

test("AC:TARGET-TEAM-006 an archived ministry no longer counts toward how many ministries someone serves on", async () => {
	const old = await makeTeam("Archived choir");
	const pat = await person("Pat Archived", { stage: "launch_team" });
	const assign = async (team: { id: string }, role: { id: string }) =>
		ok(
			await run(teamsWriter.assignRole, {
				requestKey: key(),
				expectedRevision: await rev("team_role", role.id),
				input: { roleId: role.id, teamId: team.id, personId: pat },
			}),
		);
	await assign(old, await makeRole(old.id, "Alto"));
	ok(
		await run(teamsWriter.archive, {
			requestKey: key(),
			expectedRevision: await rev("team", old.id),
			input: { teamId: old.id },
		}),
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM team_tenure tn JOIN team_role r ON r.id = tn.role_id
				WHERE tn.person_id=${pat} AND r.team_id=${old.id} AND tn.ended_on IS NULL`,
		),
		1,
	);
	const next = await makeTeam("Current choir");
	const placed = await assign(next, await makeRole(next.id, "Tenor"));
	assert.equal(placed.teamCount, 1);
	assert.equal(placed.warning, null);
});

function assertXref(pdf: string) {
	const bytes = Buffer.from(pdf, "latin1");
	assert.equal(Buffer.byteLength(pdf), bytes.length, "the PDF is plain ASCII");
	const start = Number(/startxref\n(\d+)\n%%EOF$/.exec(pdf)![1]);
	assert.equal(bytes.subarray(start, start + 4).toString(), "xref");
	const [, size] = /^xref\n0 (\d+)\n/.exec(pdf.slice(start))!;
	const rows = pdf
		.slice(start)
		.split("\n")
		.slice(3, 2 + Number(size));
	assert.equal(rows.length, Number(size) - 1);
	rows.forEach((row, index) => {
		const offset = Number(row.slice(0, 10));
		assert.equal(
			bytes
				.subarray(offset)
				.toString()
				.startsWith(`${index + 1} 0 obj\n`),
			true,
			row,
		);
	});
	for (const [, length, stream] of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g))
		assert.equal(Buffer.byteLength(stream!), Number(length));
}
function pdfPages(pdf: string) {
	return [...pdf.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map(([, stream]) => {
		const [, top] = /50 (\d+) Td/.exec(stream!)!;
		const [, leading] = /(\d+) TL/.exec(stream!)!;
		const texts = [...stream!.matchAll(/^\((.*)\) Tj$/gm)].map((m) => m[1]);
		return texts.map((text, index) => ({ text, y: Number(top) - index * Number(leading) }));
	});
}

test("AC:TARGET-TEAM-012 the chart PDF writes Latin-1 names in WinAnsi and the export shows José", async () => {
	const team = await makeTeam("Ministerio de José");
	const lead = await makeRole(team.id, "Líder", { leadership: true });
	const zoe = await person("Zoë Núñez", { stage: "launch_team" });
	ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", lead.id),
			input: { roleId: lead.id, teamId: team.id, personId: zoe },
		}),
	);
	const exported = ok(await teamsReader.readOrgChartExport(db, await viewer(), {}));
	assert.equal(exported.lines.includes("Ministerio de José"), true);
	assert.match(exported.pdf, /\/BaseFont \/Helvetica \/Encoding \/WinAnsiEncoding/);
	assert.equal(exported.pdf.includes("(Ministerio de Jos\\351) Tj"), true);
	assert.equal(exported.pdf.includes("(Leader: Zo\\353 N\\372\\361ez) Tj"), true);
	assert.equal(/[^\x00-\x7f]/.test(exported.pdf), false, "no raw non-ASCII bytes");
	assert.equal(exported.svg.includes("Ministerio de José"), true);
	assertXref(exported.pdf);
	const pdf = drawingPdf(["“Café” – €5 (ok) \\ 漢 😀"]);
	assert.equal(pdf.includes("(\\223Caf\\351\\224 \\226 \\2005 \\(ok\\) \\\\ ? ?) Tj"), true, pdf);
	assertXref(pdf);
});

test("AC:TARGET-TEAM-012 a chart of 60 ministries fits every line inside the PDF pages and the SVG", () => {
	const nodes = Array.from({ length: 60 }, (_, i) => ({
		name: `Ministry ${i + 1}`,
		leaderName: `Leader ${i + 1}`,
		archived: false,
	}));
	const lines = drawingLines(nodes);
	assert.equal(lines.length, 121);
	const pdf = drawingPdf(lines);
	assertXref(pdf);
	const pages = pdfPages(pdf);
	assert.equal(pages.length > 1, true);
	assert.match(pdf, new RegExp(`/Count ${pages.length} >>`));
	assert.equal((pdf.match(/\/Type \/Page /g) ?? []).length, pages.length);
	const [, , width, height] = /\/MediaBox \[(\d+) (\d+) (\d+) (\d+)\]/.exec(pdf)!.slice(1).map(Number);
	assert.deepEqual([width, height], [612, 792]);
	assert.deepEqual(
		pages.flat().map((line) => line.text),
		lines,
	);
	for (const line of pages.flat())
		assert.equal(line.y >= 36 && line.y <= height! - 20, true, `${line.text} at ${line.y}`);
	const svg = drawingSvg(lines);
	const svgHeight = Number(/<svg [^>]*height="(\d+)"/.exec(svg)![1]);
	const ys = [...svg.matchAll(/<text x="50" y="(\d+)">/g)].map((m) => Number(m[1]));
	assert.equal(ys.length, 121);
	assert.equal(svgHeight > Math.max(...ys) + 11, true, `${svgHeight} vs ${Math.max(...ys)}`);
	assert.match(svg, new RegExp(`viewBox="0 0 612 ${svgHeight}"`));
	assert.equal(svg.includes("Leader 60"), true);
});

test("AC:TARGET-TEAM-012 an archived Leadership template ministry is never the root of the chart", async () => {
	ok(await init({ expectedVersion: "2", mode: "import", selections: [{ teamKey: "leadership", roleKeys: [] }] }));
	const root = (
		await admin.execute<{ id: string }>(sql`SELECT id FROM team WHERE plant_id=${P} AND template_key='leadership'`)
	).rows[0]!.id;
	const archiveRoot = ok(
		await run(teamsWriter.archive, {
			requestKey: key(),
			expectedRevision: await rev("team", root),
			input: { teamId: root },
		}),
	);
	try {
		const custom = await makeTeam("Leadership");
		const archivedRoot = ok(await teamsReader.readOrgChart(db, await viewer(), { includeArchived: true })).nodes;
		assert.equal(archivedRoot.find((node) => node.id === root)!.parentId, null);
		assert.equal(archivedRoot.find((node) => node.id === root)!.archived, true);
		assert.equal(archivedRoot.find((node) => node.id === custom.id)!.parentId, null);
		assert.equal(
			archivedRoot.some((node) => node.parentId === root),
			false,
		);
		const live = ok(await teamsReader.readOrgChart(db, await viewer(), {}));
		assert.equal(
			live.nodes.every((node) => node.parentId === null),
			true,
		);
		const exported = ok(await teamsReader.readOrgChartExport(db, await viewer(), { includeArchived: true }));
		assert.equal(
			exported.nodes.some((node) => node.parentId === root),
			false,
		);
	} finally {
		ok(
			await run(teamsWriter.restore, {
				requestKey: key(),
				expectedRevision: archiveRoot.team.revision,
				input: { teamId: root },
			}),
		);
	}
});

test("AC:TARGET-TEAM-002 one edit keeps an optional reason in the history", async () => {
	const team = await makeTeam("Reason desk");
	const edit = async (input: object) => {
		const at = await rev("team", team.id);
		ok(await run(teamsWriter.edit, { requestKey: key(), expectedRevision: at, input: { teamId: team.id, ...input } }));
	};
	const entries = async () => ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries;
	await edit({ name: "Reason desk one", reason: "  Spelling fix  " });
	await edit({ name: "Reason desk two", reason: "   " });
	await edit({ name: "Reason desk three" });
	await edit({ name: "Reason desk three" });
	const found = await entries();
	assert.deepEqual(
		found.map((entry) => entry.kind),
		["edit", "edit", "edit", "create"],
	);
	const [none, blank, withReason] = found;
	assert.deepEqual([withReason!.reason, blank!.reason, none!.reason], ["Spelling fix", null, null]);
	assert.deepEqual(
		found.slice(0, 3).map((entry) => entry.after!.name),
		["Reason desk three", "Reason desk two", "Reason desk one"],
	);
	assert.equal(withReason!.before!.name, "Reason desk");
	assert.equal(withReason!.after!.name, "Reason desk one");
	refused(
		await run(teamsWriter.edit, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, name: "Too long", reason: "x".repeat(501) },
		}),
		"invalid_input",
	);
});

test("AC:TARGET-TEAM-004 a team leader can edit a role and still cannot change the church profile", async () => {
	const team = await makeTeam("Leader desk");
	const slot = await makeRole(team.id, "Lead title");
	const linked = await person("Linked Lead", { account: actors[1]!.id, stage: "launch_team" });
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, personId: linked },
		}),
	);
	const edited = ok(
		await run(
			teamsWriter.editRole,
			{
				requestKey: key(),
				expectedRevision: await rev("team_role", slot.id),
				input: { roleId: slot.id, desiredSkills: "guitar" },
			},
			1,
		),
	);
	assert.equal(edited.role.desiredSkills, "guitar");
	const extra = await makeRole(team.id, "Extra title");
	const retired = ok(
		await run(
			teamsWriter.retireRole,
			{
				requestKey: key(),
				expectedRevision: await rev("team_role", extra.id),
				input: { roleId: extra.id },
			},
			1,
		),
	);
	assert.equal(retired.role.retired, true);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_role WHERE id=${extra.id} AND retired_at IS NOT NULL`),
		1,
	);
	const stranger = await makeTeam("Other desk");
	const strangerRole = await makeRole(stranger.id, "Stranger role");
	refused(
		await run(
			teamsWriter.retireRole,
			{
				requestKey: key(),
				expectedRevision: await rev("team_role", strangerRole.id),
				input: { roleId: strangerRole.id },
			},
			1,
		),
		"access_denied",
	);
	refused(
		await run(
			teamsWriter.archive,
			{ requestKey: key(), expectedRevision: await rev("team", team.id), input: { teamId: team.id } },
			1,
		),
		"access_denied",
	);
	const organizationEffects = { invitation: async () => {}, invalidate: () => sql`SELECT 1` };
	const settings = sectionOperations({
		organizations: createOrganizationAdapter(organizationEffects, {
			candidates: () => sql`SELECT NULL::uuid WHERE false`,
		}),
		organizationEffects,
		effects: { replan: async () => "1" },
	});
	const plantRevision = (await admin.execute(sql`SELECT revision::text AS r FROM plant WHERE id=${P}`)).rows[0]!.r;
	const profile = await tx((t) =>
		settings.updatePlantProfile(t, ctx(1), {
			requestKey: key(),
			expectedRevision: plantRevision,
			input: { plant: { kind: "plant", id: P }, patch: { name: "Not allowed" } },
		}),
	);
	refused(profile);
	assert.equal((await admin.execute(sql`SELECT name FROM plant WHERE id=${P}`)).rows[0]!.name, "Synthetic");
});

test("AC:PERSONREF-TEAM-ROLE-LEADER-RETIRE retirement ends the open role and keeps the history", async () => {
	const team = await makeTeam("Retire desk");
	const slot = await makeRole(team.id, "Retire role", { leadership: true });
	const alex = await person("Alex Retire", { stage: "launch_team" });
	ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", slot.id),
			input: { roleId: slot.id, teamId: team.id, personId: alex },
		}),
	);
	const personRevision = await rev("person", alex);
	const review = (await admin.execute(sql`SELECT material_revision::text AS r FROM plant WHERE id=${P}`)).rows[0]!.r;
	ok(
		await tx((t) =>
			peopleWriter.retirePerson(
				t,
				ctx(0),
				{
					requestKey: key(),
					expectedRevision: personRevision,
					input: { personId: alex, reason: "Moved away", reviewRevision: review, handoffs: [] },
				},
				noReminders,
			),
		),
	);
	const members = ok(await teamsReader.listMembers(db, await viewer(), { teamId: team.id }));
	assert.equal(
		members.members.some((item) => item.personId === alex),
		false,
	);
	assert.equal(
		members.history.some((item) => item.personId === alex),
		true,
	);
	const leader = (await admin.execute(sql`SELECT leader_person_id FROM team WHERE id=${team.id}`)).rows[0]!;
	assert.equal(leader.leader_person_id, null);
});

test("INV-tenancy a non-admin cannot edit or retire a missing, foreign or other team's role, or lead an archived team or as a retired person", async () => {
	const linked = await admin.execute(
		sql`SELECT id FROM person WHERE linked_account_id=${actors[1]!.id} AND tenant_id=${P} AND state='live'`,
	);
	const lead = linked.rows[0]?.id ?? (await person("Role gate lead", { account: actors[1]!.id }));
	const led = await makeTeam("Gate led desk");
	const other = await makeTeam("Gate other desk");
	const foreign = await makeTeam("Gate foreign desk", 3);
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", led.id),
			input: { teamId: led.id, personId: lead },
		}),
	);
	const mine = await makeRole(led.id, "Gate mine");
	const theirs = await makeRole(other.id, "Gate theirs");
	const abroad = ok(
		await run(teamsWriter.createRole, { requestKey: key(), input: { teamId: foreign.id, name: "Gate abroad" } }, 3),
	).role;
	const attempt = async (roleId: string, who: number, op: "edit" | "retire") =>
		run(
			op === "edit" ? teamsWriter.editRole : teamsWriter.retireRole,
			{
				requestKey: key(),
				expectedRevision:
					(await admin.execute(sql`SELECT revision::text AS r FROM team_role WHERE id=${roleId}`)).rows[0]?.r ?? "1",
				input: op === "edit" ? { roleId, name: "Gate renamed" } : { roleId },
			},
			who,
		);
	const denied = async (roleId: string) => {
		for (const op of ["edit", "retire"] as const) refused(await attempt(roleId, 1, op), "access_denied");
	};
	const stored = () =>
		admin.execute(sql`SELECT name, retired_at FROM team_role WHERE id IN (${mine.id}, ${theirs.id}, ${abroad.id})
			ORDER BY name`);
	const unchanged = (await stored()).rows;
	for (const roleId of [randomUUID(), abroad.id, theirs.id]) await denied(roleId);
	await admin.execute(sql`UPDATE team SET archived_at=clock_timestamp() WHERE id=${led.id}`);
	await denied(mine.id);
	await admin.execute(sql`UPDATE team SET archived_at=NULL WHERE id=${led.id}`);
	await admin.execute(sql`UPDATE person SET state='retired' WHERE id=${lead}`);
	try {
		await denied(mine.id);
	} finally {
		await admin.execute(sql`UPDATE person SET state='live' WHERE id=${lead}`);
	}
	assert.deepEqual((await stored()).rows, unchanged);
	assert.equal(ok(await attempt(mine.id, 1, "edit")).role.name, "Gate renamed");
	ok(await attempt(mine.id, 1, "retire"));
	assert.equal(ok(await attempt(theirs.id, 2, "edit")).role.name, "Gate renamed");
	ok(await attempt(theirs.id, 2, "retire"));
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM team_role WHERE id IN (${mine.id}, ${theirs.id})
			AND retired_at IS NOT NULL`),
		2,
	);
});

test("AC:TARGET-TEAM-004 a leader is appointed only from a live person of this church onto a live team", async () => {
	const team = await makeTeam("Appoint desk");
	const live = await person("Appoint live");
	const retired = await person("Appoint retired");
	await admin.execute(sql`UPDATE person SET state='retired' WHERE id=${retired}`);
	const abroad = await person("Appoint abroad", { plant: Q });
	const appoint = async (personId: string, teamId: string = team.id, expectedRevision?: string) =>
		run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision:
				expectedRevision ??
				(await admin.execute(sql`SELECT revision::text AS r FROM team WHERE id=${teamId}`)).rows[0]?.r ??
				"1",
			input: { teamId, personId },
		});
	const unchanged = await rev("team", team.id);
	for (const personId of [retired, abroad, randomUUID()]) refused(await appoint(personId), "invalid_subject");
	refused(await appoint(live, team.id, String(Number(unchanged) + 1)), "conflict");
	refused(await appoint(live, randomUUID()), "unavailable");
	assert.equal(await rev("team", team.id), unchanged);
	await admin.execute(sql`UPDATE team SET archived_at=clock_timestamp() WHERE id=${team.id}`);
	refused(await appoint(live), "unavailable");
	await admin.execute(sql`UPDATE team SET archived_at=NULL WHERE id=${team.id}`);
	const appointed = ok(await appoint(live));
	assert.equal(appointed.outcome, "changed");
	assert.equal(appointed.team.leaderPersonId, live);
	assert.equal(ok(await appoint(live)).outcome, "noop");
});

test("INV-training: the ministry directory preserves the seat's teams, health, training and skilled leader candidates", async () => {
	const team = await makeTeam("Directory team");
	const role = await makeRole(team.id, "Keys");
	const local = await person("Directory local");
	ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: role.revision,
			input: { roleId: role.id, teamId: team.id, personId: local },
		}),
	);
	const away = await person("Directory away", { plant: Q });
	await admin.execute(
		sql`insert into person_skill(plant_id,person_id,name,category) values (${P},${local},'Keys','worship'),(${Q},${away},'Bass','worship')`,
	);
	await admin.execute(sql`INSERT INTO training_program(plant_id,team_id,name,required,archived_at)
		SELECT ${P},${team.id},'Archived ' || n,true,now() FROM generate_series(1,100) n`);
	await admin.execute(sql`WITH programs AS (
		INSERT INTO training_program(plant_id,team_id,name,required) VALUES
			(${P},${team.id},'Practice',true), (${P},${team.id},'Sound',true),
			(${P},${team.id},'Z Optional',false), (${P},NULL,'Z Churchwide',true)
		RETURNING id,version,name
	), assignments AS (
		INSERT INTO training_assignment(plant_id,program_id,person_id,version,state,effective_on)
		SELECT ${P},id,${local},version,'active',current_date FROM programs RETURNING *
	)
	INSERT INTO training_credit(plant_id,person_id,program_id,kind,version,earned_on)
	SELECT plant_id,person_id,program_id,'earned',version,current_date FROM assignments
	WHERE program_id = (SELECT id FROM programs WHERE name = 'Practice')`);
	for (const seat of [0, 1, 3]) {
		const actor = await viewer(seat);
		const directory = ok(await readTeamDirectory(db, actor));
		assert.deepEqual(directory.items, ok(await teamsReader.list(db, actor, { includeArchived: true })).items);
		assert.deepEqual(directory.health, ok(await trainingReader.readAggregateHealth(db, actor, {})).teams);
		assert.deepEqual(
			directory.training,
			seat === 3 ? [] : [{ teamId: team.id, requiredPeople: 2, compatibleCredits: 1 }],
		);
		assert.deepEqual(directory.people, ok(await teamsReader.listLeaderCandidates(db, actor, {})).people);
		const ids = directory.matches.flatMap((m) => m.skills?.map((s) => s.name) ?? []);
		assert.equal(ids.includes("Keys"), seat !== 3);
		assert.equal(ids.includes("Bass"), seat === 3);
	}

	async function checkDetail(visible: string[]) {
		for (const seat of [0, 1]) {
			const actor = await viewer(seat);
			const load = ok(await readTeamTraining(db, actor, team.id));
			const shown = toShown(load, team.id);
			assert.deepEqual(
				shown.filter((p) => p.required).map((p) => p.name),
				visible,
			);
			assert.equal(trainingRate(shown, load.remaining), 0.5);
			assert.deepEqual(progressFor(shown, local, load.remaining), { done: 1, total: 3 });
		}
	}
	await checkDetail([]);
	await admin.execute(sql`UPDATE training_program SET archived_at=NULL, required=false
		WHERE team_id=${team.id} AND archived_at IS NOT NULL AND name <> 'Archived 100'`);
	await admin.execute(
		sql`UPDATE training_program SET name='Z Archived' WHERE team_id=${team.id} AND name='Archived 100'`,
	);
	await checkDetail(["Practice"]);
});
