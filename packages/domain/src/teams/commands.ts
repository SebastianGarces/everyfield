import * as c from "@everyfield/contracts/teams";
import { nextRevision } from "@everyfield/contracts/common";
import { sql, type SQL } from "@everyfield/db/query";
import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import type { AuditWrite } from "../operations/writes.ts";
import { columnsChanged, freshPosition, sameColumn } from "../people/people.ts";
import {
	churchDate,
	command,
	deny,
	parse,
	reply,
	type TeamOwned,
	type TeamsContext,
	type Tx,
	type Writer,
} from "./core.ts";
import { catalogRole, catalogTeam, offerRemains, TEMPLATE_VERSION, unknownSelection } from "./templates.ts";

const text = z.string().nullable();
const id = z.string().uuid();
const teamRow = z.object({
	id,
	revision: z.string(),
	name: z.string(),
	description: text,
	icon: text,
	templateKey: text,
	state: c.teamState,
	archived: z.boolean(),
	sortOrder: z.coerce.number().int(),
	leaderPersonId: id.nullable(),
	leaderSource: c.leaderSource.nullable(),
	leaderRoleId: id.nullable(),
	activeCount: z.coerce.number().int(),
});
type TeamRow = z.infer<typeof teamRow>;
type TeamPatch = {
	teamId: string;
	reason?: string;
	name?: string;
	description?: string | null;
	icon?: string | null;
	state?: TeamRow["state"];
};
const roleRow = z.object({
	id,
	revision: z.string(),
	teamId: id,
	name: z.string(),
	description: text,
	leadership: z.boolean(),
	timeCommitment: text,
	desiredSkills: text,
	templateKey: text,
	responsibilityKey: c.roleResponsibility.nullable(),
	retired: z.boolean(),
	occupantPersonId: id.nullable(),
	occupantName: z.string().nullable(),
	previousTenureId: id.nullable(),
	teamArchived: z.boolean(),
	leaderPersonId: id.nullable(),
	leaderSource: c.leaderSource.nullable(),
	teamRevision: z.string(),
	stage: z.string().nullable(),
	personState: z.string().nullable(),
	personRevision: z.string().nullable(),
	pipelinePosition: z.string().nullable(),
	teamCount: z.coerce.number().int(),
});
type RoleRow = z.infer<typeof roleRow>;

const keep = <T>(nextValue: T | undefined, previous: T) => (nextValue === undefined ? previous : nextValue);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const tuples = (rows: SQL[]) => sql.join(rows, sql`, `);

async function oneRow(tx: Tx, query: SQL) {
	const found = await tx.execute(query);
	return found.rows[0] as Record<string, unknown> | undefined;
}
function teamLock(w: Writer, teamId: string) {
	return sql`SELECT t.id, t.plant_id AS "plantId", t.revision::text AS revision, t.name, t.description, t.icon,
			t.template_key AS "templateKey", t.state, (t.archived_at IS NOT NULL) AS archived,
			t.sort_order AS "sortOrder", t.leader_person_id AS "leaderPersonId",
			t.leader_source AS "leaderSource", t.leader_role_id AS "leaderRoleId",
			(SELECT count(*)::int FROM team_tenure tn
				JOIN team_role r ON r.id = tn.role_id
				JOIN person p ON p.id = tn.person_id AND p.state = 'live'
				WHERE r.team_id = t.id AND tn.ended_on IS NULL AND r.retired_at IS NULL) AS "activeCount"
			FROM team t WHERE t.id = ${teamId}::uuid AND t.plant_id = ${w.plant.id}::uuid FOR UPDATE`;
}
async function lockTeam(tx: Tx, w: Writer, teamId: string): Promise<TeamRow> {
	const row = await oneRow(tx, teamLock(w, teamId));
	if (!row) deny("unavailable");
	return teamRow.parse(row);
}
const appointee = z.object({
	stage: z.string().nullable(),
	state: z.literal("live"),
	revision: z.string(),
	pipelinePosition: z.string().nullable(),
});
async function lockTeamAndOpen(tx: Tx, w: Writer, teamId: string, personId: string) {
	const row = await oneRow(
		tx,
		sql`WITH t AS MATERIALIZED (${teamLock(w, teamId)})
			SELECT t.*, open.n AS "openCount", open.stage AS "openStage", open.ids AS "openIds"
			FROM t
			CROSS JOIN LATERAL (
				SELECT count(*)::int AS n, min(p.stage) AS stage, coalesce(json_agg(tn.id ORDER BY tn.id), '[]') AS ids
				FROM team_tenure tn
				JOIN team_role r ON r.id = tn.role_id
				JOIN person p ON p.id = tn.person_id
				WHERE r.team_id = t.id AND tn.person_id = ${personId}::uuid
					AND tn.ended_on IS NULL AND tn.plant_id = t."plantId"
			) open`,
	);
	if (!row) deny("unavailable");
	const open = z.object({ n: z.coerce.number().int(), stage: z.string().nullable(), ids: z.array(id) });
	return {
		team: teamRow.parse(row),
		open: open.parse({ n: row.openCount, stage: row.openStage, ids: row.openIds }),
	};
}
async function lockTeamAndPerson(tx: Tx, w: Writer, teamId: string, personId: string) {
	const row = await oneRow(
		tx,
		sql`WITH t AS MATERIALIZED (${teamLock(w, teamId)})
			SELECT t.*, to_jsonb(who) AS person
			FROM t
			LEFT JOIN LATERAL (
				SELECT stage, state, revision::text AS revision, pipeline_position::text AS "pipelinePosition"
				FROM person WHERE person.id = ${personId}::uuid AND person.tenant_id = t."plantId"
				FOR UPDATE
			) who ON true`,
	);
	if (!row) deny("unavailable");
	return { team: teamRow.parse(row), person: row.person };
}
async function lockRole(tx: Tx, w: Writer, roleId: string, personId: string | null): Promise<RoleRow> {
	const person = personId ?? "00000000-0000-0000-0000-000000000000";
	const row = await oneRow(
		tx,
		sql`SELECT r.id, r.revision::text AS revision, r.team_id AS "teamId", r.name, r.description, r.leadership,
			r.time_commitment AS "timeCommitment", r.desired_skills AS "desiredSkills",
			r.template_key AS "templateKey", r.responsibility_key AS "responsibilityKey", (r.retired_at IS NOT NULL) AS retired,
			holder.person_id AS "occupantPersonId", holder.name AS "occupantName",
			prev.id AS "previousTenureId", (t.archived_at IS NOT NULL) AS "teamArchived",
			t.leader_person_id AS "leaderPersonId", t.leader_source AS "leaderSource",
			t.revision::text AS "teamRevision", person.stage, person.state AS "personState",
			person.revision AS "personRevision", person.position AS "pipelinePosition",
			(SELECT count(DISTINCT team_id)::int FROM (
				SELECT r2.team_id FROM team_tenure tn
				JOIN team_role r2 ON r2.id = tn.role_id
				JOIN team t2 ON t2.id = r2.team_id AND t2.plant_id = tn.plant_id AND t2.archived_at IS NULL
				WHERE tn.person_id = ${person}::uuid AND tn.ended_on IS NULL AND tn.plant_id = r.plant_id
				UNION SELECT r.team_id
			) counted) AS "teamCount"
			FROM team_role r
			JOIN team t ON t.id = r.team_id AND t.plant_id = r.plant_id
			LEFT JOIN LATERAL (
				SELECT tn.person_id, p.display_name AS name FROM team_tenure tn
				JOIN person p ON p.id = tn.person_id
				WHERE tn.role_id = r.id AND tn.ended_on IS NULL
			) holder ON true
			LEFT JOIN LATERAL (
				SELECT tn.id FROM team_tenure tn
				WHERE tn.role_id = r.id AND tn.person_id = ${person}::uuid AND tn.ended_on IS NOT NULL
				ORDER BY tn.ended_on DESC, tn.id DESC LIMIT 1
			) prev ON true
			LEFT JOIN LATERAL (
				SELECT stage, state, revision::text AS revision, pipeline_position::text AS position
				FROM person
				WHERE person.id = ${person}::uuid AND person.tenant_id = r.plant_id
				FOR UPDATE
			) person ON true
			WHERE r.id = ${roleId}::uuid AND r.plant_id = ${w.plant.id}::uuid
			FOR UPDATE OF r, t`,
	);
	if (!row) deny("unavailable");
	return roleRow.parse(row);
}
function teamValue(row: TeamRow, revision = row.revision) {
	return c.team.parse({ ...row, revision, activeCount: row.activeCount });
}
function roleValue(row: RoleRow, revision = row.revision) {
	return c.teamRole.parse({
		id: row.id,
		teamId: row.teamId,
		revision,
		name: row.name,
		description: row.description,
		leadership: row.leadership,
		timeCommitment: row.timeCommitment,
		desiredSkills: row.desiredSkills,
		templateKey: row.templateKey,
		responsibilityKey: row.responsibilityKey,
		retired: row.retired,
		occupantPersonId: row.occupantPersonId,
		occupantName: row.occupantName,
	});
}
function teamFacts(row: TeamRow) {
	return {
		name: row.name,
		description: row.description,
		icon: row.icon,
		state: row.state,
		archived: row.archived,
		templateKey: row.templateKey,
	};
}
const teamResult = (receiptId: string, outcome: "changed" | "noop", row: TeamRow) =>
	c.teamMutationResult.parse({
		receiptId,
		outcome,
		team: teamValue(row),
		stableKey: row.templateKey,
	});
const roleResult = (
	receiptId: string,
	outcome: "changed" | "noop",
	row: RoleRow,
	slots: number,
	historical: string | null,
) =>
	c.roleMutationResult.parse({
		receiptId,
		outcome,
		role: roleValue(row),
		activeStaffingSlots: slots,
		historicalOccupant: historical,
	});

function saveTeam(w: Writer, before: TeamRow, after: TeamRow) {
	return sql`UPDATE team SET name = ${after.name}, description = ${after.description}, icon = ${after.icon},
		state = ${after.state}, archived_at = CASE WHEN ${after.archived} THEN coalesce(archived_at, clock_timestamp()) ELSE NULL END,
		revision = revision + 1
		WHERE id = ${before.id}::uuid AND plant_id = ${w.plant.id}::uuid AND revision = ${before.revision}::bigint`;
}
function expectRevision(actual: string, expected: string) {
	if (actual !== expected) deny("conflict");
}
function stageAfter(stage: string | null, leadership: boolean) {
	if (leadership && stage === "launch_team") return "leader";
	if (!leadership && stage === "core_group") return "launch_team";
	return stage ?? "prospect";
}
type StageMove = {
	id: string;
	from: string;
	to: string;
	revision: string;
	position: string;
	cross: boolean;
};
function stageMove(
	personId: string,
	stage: string | null,
	revision: string | null,
	pipelinePosition: string | null,
	leadership: boolean,
): StageMove | null {
	if (!stage || !revision) return null;
	const to =
		leadership && stage === "launch_team" ? "leader" : !leadership && stage === "core_group" ? "launch_team" : null;
	if (!to) return null;
	const cross = !sameColumn(stage, to);
	return {
		id: personId,
		from: stage,
		to,
		revision,
		position: cross || pipelinePosition === null ? freshPosition(personId) : pipelinePosition,
		cross,
	};
}
function queueStageMoves(audit: AuditWrite, plantId: string, actorId: string, moves: StageMove[], cause: string) {
	if (!moves.length) return;
	audit.writes
		.push(sql`UPDATE person AS p SET stage = v.stage, pipeline_position = v.position, revision = p.revision + 1
		FROM (VALUES ${tuples(
			moves.map((move) => sql`(${move.id}::uuid, ${move.to}, ${move.position}::numeric, ${move.revision}::bigint)`),
		)}) AS v(id, stage, position, revision)
		WHERE p.id = v.id AND p.tenant_id = ${plantId}::uuid AND p.revision = v.revision
			AND p.stage IS DISTINCT FROM v.stage`);
	const crossed = moves.filter((move) => move.cross);
	if (crossed.length)
		audit.writes.push(
			columnsChanged(
				plantId,
				crossed.flatMap((move) => [move.from, move.to]),
			),
		);
	for (const move of moves)
		audit.events.push({
			id: randomUUID(),
			tenant_id: plantId,
			actor_id: actorId,
			subject_type: "person",
			subject_id: move.id,
			action: "people.stage_changed",
			kind: "stage_change",
			before_value: { stage: move.from },
			after_value: { stage: move.to },
			before_revision: move.revision,
			after_revision: nextRevision(move.revision),
			metadata: { cause },
		});
}

const loadedShape = z.object({
	phase: z.coerce.number().int(),
	teams: z.array(z.object({ id, key: z.string() })),
	teamIds: z.array(id),
	roles: z.array(z.object({ teamId: id, key: z.string() })),
});
async function loadPlant(tx: Tx, plantId: string) {
	const row = await oneRow(
		tx,
		sql`WITH locked_plant AS (
			SELECT phase::int AS phase FROM plant WHERE id = ${plantId}::uuid FOR UPDATE
		), locked_teams AS (
			SELECT id, template_key AS key FROM team WHERE plant_id = ${plantId}::uuid FOR UPDATE
		), locked_roles AS (
			SELECT team_id, template_key AS key FROM team_role WHERE plant_id = ${plantId}::uuid FOR UPDATE
		)
		SELECT (SELECT phase FROM locked_plant) AS phase,
			coalesce((SELECT json_agg(json_build_object('id', id, 'key', key))
				FROM locked_teams WHERE key IS NOT NULL), '[]'::json) AS teams,
			coalesce((SELECT json_agg(id) FROM locked_teams), '[]'::json) AS "teamIds",
			coalesce((SELECT json_agg(json_build_object('teamId', team_id, 'key', key))
				FROM locked_roles WHERE key IS NOT NULL), '[]'::json) AS roles`,
	);
	return loadedShape.parse(row);
}
type Selection = { teamKey: string; roleKeys: string[]; destinationTeamId?: string };
function planImport(plantId: string, loaded: z.infer<typeof loadedShape>, selections: Selection[]) {
	const teams = loaded.teams.map((team) => ({ ...team }));
	const roles = loaded.roles.map((role) => ({ ...role }));
	const teamInserts: { id: string; name: string; key: string; ord: number }[] = [];
	const roleInserts: {
		id: string;
		teamId: string;
		name: string;
		key: string;
		leadership: boolean;
		responsibility: string | null;
		ord: number;
	}[] = [];
	let ord = 1;
	for (const selection of selections) {
		const catalog = catalogTeam(selection.teamKey);
		if (!catalog) deny("access_denied");
		if (selection.destinationTeamId && !loaded.teamIds.includes(selection.destinationTeamId)) deny("access_denied");
		let teamId = selection.destinationTeamId ?? teams.find((team) => team.key === selection.teamKey)?.id;
		if (!teamId) {
			teamId = randomUUID();
			teamInserts.push({ id: teamId, name: catalog.name, key: selection.teamKey, ord: ord++ });
			teams.push({ id: teamId, key: selection.teamKey });
		}
		let roleOrd = 1;
		for (const roleKey of selection.roleKeys) {
			const spec = catalogRole(selection.teamKey, roleKey);
			if (!spec) deny("access_denied");
			if (roles.some((item) => item.teamId === teamId && item.key === roleKey)) continue;
			roleInserts.push({
				id: randomUUID(),
				teamId,
				name: spec.name,
				key: roleKey,
				leadership: spec.leadership,
				responsibility: spec.responsibilityKey,
				ord: roleOrd++,
			});
			roles.push({ teamId, key: roleKey });
		}
	}
	const present = roles
		.filter((role) => teams.some((team) => team.id === role.teamId))
		.map((role) => ({ teamKey: teams.find((item) => item.id === role.teamId)?.key ?? "", roleKey: role.key }));
	const writes: SQL[] = [];
	if (teamInserts.length)
		writes.push(sql`INSERT INTO team (id, plant_id, name, template_key, state, sort_order)
			SELECT v.id, ${plantId}::uuid, v.name, v.key, 'forming',
				(SELECT coalesce(max(sort_order), 0) FROM team WHERE plant_id = ${plantId}::uuid) + v.ord
			FROM (VALUES ${tuples(
				teamInserts.map((row) => sql`(${row.id}::uuid, ${row.name}, ${row.key}, ${row.ord}::int)`),
			)}) AS v(id, name, key, ord)
			ON CONFLICT (plant_id, template_key) WHERE template_key IS NOT NULL DO NOTHING`);
	if (roleInserts.length)
		writes.push(sql`INSERT INTO team_role
			(id, plant_id, team_id, name, leadership, sort_order, template_key, responsibility_key)
			SELECT v.id, ${plantId}::uuid, v.team_id, v.name, v.leadership, v.ord, v.key, v.responsibility
			FROM (VALUES ${tuples(
				roleInserts.map(
					(row) =>
						sql`(${row.id}::uuid, ${row.teamId}::uuid, ${row.name}, ${row.leadership}::boolean, ${row.ord}::int, ${row.key}, ${row.responsibility}::text)`,
				),
			)}) AS v(id, team_id, name, leadership, ord, key, responsibility)
			ON CONFLICT (team_id, template_key) WHERE template_key IS NOT NULL DO NOTHING`);
	const first = selections[0];
	const newTenantRows = teamInserts.length + roleInserts.length;
	return {
		writes,
		changed: newTenantRows > 0,
		subject: teamInserts[0]?.id ?? roleInserts[0]?.id ?? plantId,
		subjectType: (teamInserts.length ? "team" : roleInserts.length ? "team_role" : "record") as
			"team" | "team_role" | "record",
		value: {
			teamKeys: [...new Set(selections.map((selection) => selection.teamKey))],
			roleKeys: selections.flatMap((selection) => selection.roleKeys),
			newTenantRows,
			newTeams: teamInserts.length,
			newSelectedRoles: roleInserts.length,
			createdResponsibilities: 0,
			importedRows: newTenantRows,
			newRows: newTenantRows,
			importOfferAvailable: offerRemains(present),
			stableKey: first?.teamKey ?? null,
			label: first ? (catalogTeam(first.teamKey)?.name ?? null) : null,
			phase: loaded.phase,
		},
	};
}
const baseResult = (receiptId: string, outcome: "changed" | "noop", value: ReturnType<typeof planImport>["value"]) =>
	c.initializeResult.parse({
		receiptId,
		outcome,
		...value,
	});

export const teamsWriter = {
	async create(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.createTeamRequest, raw);
			return command(tx, ctx, "teams.create", input, async (w, audit) => {
				const id = randomUUID();
				const sortOrder = z.coerce
					.number()
					.int()
					.parse(
						(
							await oneRow(
								tx,
								sql`SELECT coalesce(max(sort_order), 0) + 1 AS n FROM team WHERE plant_id = ${w.plant.id}::uuid`,
							)
						)?.n,
					);
				const row = {
					id,
					revision: "1",
					name: input.input.name,
					description: input.input.description ?? null,
					icon: input.input.icon ?? null,
					templateKey: null,
					state: input.input.state ?? "forming",
					archived: false,
					sortOrder,
					leaderPersonId: null,
					leaderSource: null,
					leaderRoleId: null,
					activeCount: 0,
				} satisfies z.output<typeof teamRow>;
				audit.writes.push(sql`INSERT INTO team (id, plant_id, name, description, icon, state, sort_order)
					SELECT ${id}::uuid, ${w.plant.id}::uuid, ${row.name}, ${row.description}, ${row.icon}, ${row.state},
						${sortOrder}::int`);
				return {
					value: teamResult(audit.id, "changed", row),
					subject: id,
					subjectType: "team",
					kind: "create",
					before: null,
					after: teamFacts(row),
				};
			});
		});
	},
	async edit(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return changeTeam(tx, ctx, c.editTeamRequest, "teams.edit", "edit", raw);
	},
	async archive(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return changeTeam(tx, ctx, c.archiveTeamRequest, "teams.archive", "archive", raw, (row) => ({
			...row,
			archived: true,
		}));
	},
	async restore(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return changeTeam(tx, ctx, c.restoreTeamRequest, "teams.restore", "restore", raw, (row) => ({
			...row,
			archived: false,
		}));
	},
	async createRole(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.createRoleRequest, raw);
			return command(
				tx,
				ctx,
				"teams.createRole",
				input,
				async (w, audit) => {
					const team = await lockTeam(tx, w, input.input.teamId);
					if (team.archived) deny("unavailable");
					const id = randomUUID();
					const row = {
						id,
						revision: "1",
						teamId: team.id,
						name: input.input.name,
						description: input.input.description ?? null,
						leadership: input.input.leadership ?? false,
						timeCommitment: input.input.timeCommitment ?? null,
						desiredSkills: input.input.desiredSkills ?? null,
						templateKey: null,
						responsibilityKey: input.input.responsibilityKey ?? null,
						retired: false,
						occupantPersonId: null,
						occupantName: null,
						previousTenureId: null,
						teamArchived: false,
						leaderPersonId: team.leaderPersonId,
						leaderSource: team.leaderSource,
						teamRevision: team.revision,
						stage: null,
						personState: null,
						personRevision: null,
						pipelinePosition: null,
						teamCount: 0,
					} satisfies z.output<typeof roleRow>;
					audit.writes.push(sql`INSERT INTO team_role
						(id, plant_id, team_id, name, description, leadership, time_commitment, desired_skills, sort_order, template_key,
							responsibility_key)
						SELECT ${id}::uuid, ${w.plant.id}::uuid, ${team.id}::uuid, ${row.name}, ${row.description},
							${row.leadership}, ${row.timeCommitment}, ${row.desiredSkills},
							(SELECT coalesce(max(sort_order), 0) + 1 FROM team_role WHERE team_id = ${team.id}::uuid),
							${row.templateKey}, ${row.responsibilityKey}`);
					return {
						value: roleResult(audit.id, "changed", row, 0, null),
						subject: id,
						subjectType: "team_role",
						kind: "create",
						before: null,
						after: {
							name: row.name,
							desiredSkills: row.desiredSkills,
							leadership: row.leadership,
							responsibilityKey: row.responsibilityKey,
						},
					};
				},
				input.input.teamId,
			);
		});
	},
	async editRole(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.editRoleRequest, raw);
			return command(
				tx,
				ctx,
				"teams.editRole",
				input,
				async (w, audit) => {
					const before = await lockRole(tx, w, input.input.roleId, null);
					expectRevision(before.revision, input.expectedRevision);
					if (before.retired || before.teamArchived) deny("unavailable");
					const after = roleRow.parse({
						...before,
						name: keep(input.input.name, before.name),
						description: keep(input.input.description, before.description),
						leadership: keep(input.input.leadership, before.leadership),
						timeCommitment: keep(input.input.timeCommitment, before.timeCommitment),
						desiredSkills: keep(input.input.desiredSkills, before.desiredSkills),
						responsibilityKey: keep(input.input.responsibilityKey, before.responsibilityKey),
						revision: nextRevision(before.revision),
					});
					const noop = same(roleValue(before), roleValue({ ...after, revision: before.revision }));
					if (!noop)
						audit.writes.push(sql`UPDATE team_role SET name = ${after.name}, description = ${after.description},
						leadership = ${after.leadership}, time_commitment = ${after.timeCommitment},
						desired_skills = ${after.desiredSkills}, responsibility_key = ${after.responsibilityKey}, revision = revision + 1
						WHERE id = ${before.id}::uuid AND plant_id = ${w.plant.id}::uuid`);
					if (before.leadership && !after.leadership)
						audit.writes.push(sql`UPDATE team SET leader_person_id = NULL, leader_source = NULL, leader_role_id = NULL,
						revision = revision + 1
						WHERE id = ${before.teamId}::uuid AND plant_id = ${w.plant.id}::uuid
							AND leader_source = 'role_derived' AND leader_role_id = ${before.id}::uuid`);
					const promoted =
						!before.leadership && after.leadership && before.leaderPersonId === null ? before.occupantPersonId : null;
					if (promoted)
						audit.writes.push(sql`UPDATE team SET leader_person_id = ${promoted}::uuid,
						leader_source = 'role_derived', leader_role_id = ${before.id}::uuid, revision = revision + 1
						WHERE id = ${before.teamId}::uuid AND plant_id = ${w.plant.id}::uuid AND leader_person_id IS NULL`);
					const leader = promoted ? { leaderPersonId: promoted } : {};
					return {
						value: roleResult(
							audit.id,
							noop ? "noop" : "changed",
							noop ? before : after,
							before.occupantPersonId ? 1 : 0,
							null,
						),
						subject: before.id,
						subjectType: "team_role",
						kind: "edit",
						outcome: noop ? "noop" : "changed",
						before: {
							name: before.name,
							desiredSkills: before.desiredSkills,
							leadership: before.leadership,
							responsibilityKey: before.responsibilityKey,
						},
						after: {
							name: after.name,
							desiredSkills: after.desiredSkills,
							leadership: after.leadership,
							responsibilityKey: after.responsibilityKey,
							...leader,
						},
						revision: { before: before.revision, after: noop ? before.revision : after.revision },
					};
				},
				roleTeam(input.input.roleId),
			);
		});
	},
	async retireRole(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.retireRoleRequest, raw);
			return command(
				tx,
				ctx,
				"teams.retireRole",
				input,
				async (w, audit) => {
					const before = await lockRole(tx, w, input.input.roleId, null);
					expectRevision(before.revision, input.expectedRevision);
					const noop = before.retired;
					if (!noop) {
						audit.writes.push(sql`UPDATE team_tenure SET ended_on = ${churchDate(w.plant.id)}, revision = revision + 1
						WHERE role_id = ${before.id}::uuid AND ended_on IS NULL AND plant_id = ${w.plant.id}::uuid`);
						audit.writes.push(sql`UPDATE team_role SET retired_at = clock_timestamp(), revision = revision + 1
						WHERE id = ${before.id}::uuid AND plant_id = ${w.plant.id}::uuid AND retired_at IS NULL`);
						audit.writes.push(sql`UPDATE team SET leader_person_id = NULL, leader_source = NULL, leader_role_id = NULL,
						revision = revision + 1
						WHERE id = ${before.teamId}::uuid AND plant_id = ${w.plant.id}::uuid
							AND leader_source = 'role_derived' AND leader_role_id = ${before.id}::uuid`);
					}
					const after = roleRow.parse({
						...before,
						retired: true,
						revision: noop ? before.revision : nextRevision(before.revision),
						occupantPersonId: null,
					});
					return {
						value: roleResult(audit.id, noop ? "noop" : "changed", after, 0, before.occupantName),
						subject: before.id,
						subjectType: "team_role",
						kind: "retire",
						outcome: noop ? "noop" : "changed",
						before: { retired: before.retired, occupantPersonId: before.occupantPersonId },
						after: { retired: true, occupantPersonId: null },
						revision: { before: before.revision, after: after.revision },
					};
				},
				roleTeam(input.input.roleId),
			);
		});
	},
	async assignRole(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.assignRoleRequest, raw);
			return command(
				tx,
				ctx,
				"teams.assignRole",
				input,
				async (w, audit) => {
					const before = await lockRole(tx, w, input.input.roleId, input.input.personId);
					expectRevision(before.revision, input.expectedRevision);
					if (before.teamId !== input.input.teamId) deny("invalid_subject");
					if (before.retired || before.teamArchived) deny("unavailable");
					if (!before.personState) deny("invalid_subject");
					if (before.personState !== "live") deny("invalid_subject");
					if (before.occupantPersonId && before.occupantPersonId !== input.input.personId)
						deny("occupied", { roleId: before.id });
					const already = before.occupantPersonId === input.input.personId;
					const tenureId = already ? null : randomUUID();
					const stage = stageAfter(before.stage, before.leadership);
					const teamCount = before.teamCount;
					if (!already) {
						audit.writes.push(sql`INSERT INTO team_tenure (id, plant_id, role_id, person_id, started_on)
							VALUES (${tenureId}::uuid, ${w.plant.id}::uuid, ${before.id}::uuid, ${input.input.personId}::uuid,
								${churchDate(w.plant.id)})`);
						const move = stageMove(
							input.input.personId,
							before.stage,
							before.personRevision,
							before.pipelinePosition,
							before.leadership,
						);
						if (move) queueStageMoves(audit, w.plant.id, w.accountId, [move], "team_membership");
						if (before.leadership)
							audit.writes.push(sql`UPDATE team SET leader_person_id = ${input.input.personId}::uuid,
								leader_source = 'role_derived', leader_role_id = ${before.id}::uuid, revision = revision + 1
								WHERE id = ${before.teamId}::uuid AND plant_id = ${w.plant.id}::uuid AND leader_person_id IS NULL`);
					}
					return {
						value: c.membershipResult.parse({
							receiptId: audit.id,
							outcome: already ? "noop" : "changed",
							tenureId,
							roleId: before.id,
							personId: input.input.personId,
							stage,
							warning: teamCount >= 2 ? "overload" : null,
							teamCount,
						}),
						subject: tenureId ?? before.id,
						subjectType: tenureId ? "team_tenure" : "team_role",
						kind: "assign",
						outcome: already ? "noop" : "changed",
						before: { occupantPersonId: before.occupantPersonId },
						after: { occupantPersonId: input.input.personId, stage },
					};
				},
				input.input.teamId,
			);
		});
	},
	async endMembership(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.endMembershipRequest, raw);
			return command(
				tx,
				ctx,
				"teams.endMembership",
				input,
				async (w, audit) => {
					const { team, open: count } = await lockTeamAndOpen(tx, w, input.input.teamId, input.input.personId);
					expectRevision(team.revision, input.expectedRevision);
					if (!count.n) {
						return membershipNoop(audit, input.input.personId, count.stage ?? "prospect", team.id);
					}
					audit.writes
						.push(sql`UPDATE team_tenure tn SET ended_on = ${churchDate(w.plant.id)}, revision = tn.revision + 1
						FROM team_role r WHERE r.id = tn.role_id AND r.team_id = ${team.id}::uuid
							AND tn.person_id = ${input.input.personId}::uuid AND tn.ended_on IS NULL
							AND tn.plant_id = ${w.plant.id}::uuid`);
					audit.writes.push(sql`UPDATE team SET leader_person_id = NULL, leader_source = NULL, leader_role_id = NULL,
						revision = revision + 1
						WHERE id = ${team.id}::uuid AND leader_person_id = ${input.input.personId}::uuid
							AND leader_source = 'role_derived'`);
					return {
						value: c.membershipResult.parse({
							receiptId: audit.id,
							outcome: "changed",
							tenureId: null,
							roleId: null,
							personId: input.input.personId,
							stage: count.stage ?? "prospect",
							warning: null,
							teamCount: 0,
						}),
						subject: team.id,
						subjectType: "team",
						kind: "remove",
						before: { open: count.n },
						after: { open: 0 },
						metadata: { personId: input.input.personId, tenureIds: count.ids },
					};
				},
				input.input.teamId,
			);
		});
	},
	async removeRole(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.removeRoleRequest, raw);
			return command(
				tx,
				ctx,
				"teams.removeRole",
				input,
				async (w, audit) => {
					const before = await lockRole(tx, w, input.input.roleId, input.input.personId);
					expectRevision(before.revision, input.expectedRevision);
					if (before.occupantPersonId !== input.input.personId)
						return membershipNoop(audit, input.input.personId, before.stage ?? "prospect", before.teamId);
					audit.writes.push(sql`UPDATE team_tenure SET ended_on = ${churchDate(w.plant.id)}, revision = revision + 1
						WHERE role_id = ${before.id}::uuid AND person_id = ${input.input.personId}::uuid AND ended_on IS NULL
							AND plant_id = ${w.plant.id}::uuid`);
					audit.writes.push(sql`UPDATE team SET leader_person_id = NULL, leader_source = NULL, leader_role_id = NULL,
						revision = revision + 1
						WHERE id = ${before.teamId}::uuid AND leader_person_id = ${input.input.personId}::uuid
							AND leader_source = 'role_derived' AND leader_role_id = ${before.id}::uuid`);
					return {
						value: c.membershipResult.parse({
							receiptId: audit.id,
							outcome: "changed",
							tenureId: null,
							roleId: before.id,
							personId: input.input.personId,
							stage: before.stage ?? "prospect",
							warning: null,
							teamCount: Math.max(before.teamCount - 1, 0),
						}),
						subject: before.id,
						subjectType: "team_role",
						kind: "remove",
						before: { occupantPersonId: input.input.personId },
						after: { occupantPersonId: null },
					};
				},
				roleTeam(input.input.roleId),
			);
		});
	},
	async reactivateMembership(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.reactivateMembershipRequest, raw);
			return command(
				tx,
				ctx,
				"teams.reactivateMembership",
				input,
				async (w, audit) => {
					const before = await lockRole(tx, w, input.input.roleId, input.input.personId);
					expectRevision(before.revision, input.expectedRevision);
					if (before.retired || before.teamArchived) deny("unavailable");
					if (before.personState !== "live") deny("invalid_subject");
					if (!before.previousTenureId) deny("invalid_subject");
					if (before.occupantPersonId && before.occupantPersonId !== input.input.personId)
						deny("occupied", { roleId: before.id });
					const already = before.occupantPersonId === input.input.personId;
					const tenureId = already ? null : randomUUID();
					const stage = stageAfter(before.stage, before.leadership);
					if (!already) {
						audit.writes
							.push(sql`INSERT INTO team_tenure (id, plant_id, role_id, person_id, started_on, previous_tenure_id)
						VALUES (${tenureId}::uuid, ${w.plant.id}::uuid, ${before.id}::uuid, ${input.input.personId}::uuid,
							${churchDate(w.plant.id)}, ${before.previousTenureId}::uuid)`);
						const move = stageMove(
							input.input.personId,
							before.stage,
							before.personRevision,
							before.pipelinePosition,
							before.leadership,
						);
						if (move) queueStageMoves(audit, w.plant.id, w.accountId, [move], "team_membership");
						if (before.leadership)
							audit.writes.push(sql`UPDATE team SET leader_person_id = ${input.input.personId}::uuid,
								leader_source = 'role_derived', leader_role_id = ${before.id}::uuid, revision = revision + 1
								WHERE id = ${before.teamId}::uuid AND plant_id = ${w.plant.id}::uuid AND leader_person_id IS NULL`);
					}
					return {
						value: c.membershipResult.parse({
							receiptId: audit.id,
							outcome: already ? "noop" : "changed",
							tenureId,
							roleId: before.id,
							personId: input.input.personId,
							stage,
							warning: before.teamCount >= 2 ? "overload" : null,
							teamCount: before.teamCount,
						}),
						subject: tenureId ?? before.previousTenureId,
						subjectType: "team_tenure",
						kind: "assign",
						outcome: already ? "noop" : "changed",
						before: { ended: true },
						after: { tenureId, previousTenureId: before.previousTenureId },
					};
				},
				roleTeam(input.input.roleId),
			);
		});
	},
	async appointLeader(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.appointLeaderRequest, raw);
			return command(tx, ctx, "teams.appointLeader", input, async (w, audit) => {
				const { team: before, person } = await lockTeamAndPerson(tx, w, input.input.teamId, input.input.personId);
				expectRevision(before.revision, input.expectedRevision);
				if (before.archived) deny("unavailable");
				const who = appointee.safeParse(person);
				if (!who.success) deny("invalid_subject");
				const noop = before.leaderPersonId === input.input.personId && before.leaderSource === "explicit";
				if (!noop) {
					audit.writes
						.push(sql`UPDATE team SET leader_person_id = ${input.input.personId}::uuid, leader_source = 'explicit',
						leader_role_id = NULL, revision = revision + 1
						WHERE id = ${before.id}::uuid AND plant_id = ${w.plant.id}::uuid`);
					const move = stageMove(
						input.input.personId,
						who.data.stage,
						who.data.revision,
						who.data.pipelinePosition,
						true,
					);
					if (move) queueStageMoves(audit, w.plant.id, w.accountId, [move], "team_leader");
				}
				const after = teamRow.parse({
					...before,
					revision: noop ? before.revision : nextRevision(before.revision),
					leaderPersonId: input.input.personId,
					leaderSource: "explicit",
					leaderRoleId: null,
				});
				return {
					value: teamResult(audit.id, noop ? "noop" : "changed", after),
					subject: before.id,
					subjectType: "team",
					kind: "leader_change",
					outcome: noop ? "noop" : "changed",
					before: { leaderPersonId: before.leaderPersonId, leaderSource: before.leaderSource },
					after: { leaderPersonId: after.leaderPersonId, leaderSource: "explicit" },
					revision: { before: before.revision, after: after.revision },
				};
			});
		});
	},
	async correctTenure(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.correctTenureRequest, raw);
			return command(tx, ctx, "teams.correctTenure", input, async (w, audit) => {
				const i = input.input;
				const found = await oneRow(
					tx,
					sql`SELECT tn.id AS "tenureId", tn.revision::text AS revision, tn.started_on::text AS "startedOn",
						tn.ended_on::text AS "endedOn", t.id AS "teamId", t.name AS "teamName", r.id AS "roleId",
						r.name AS "roleName", r.desired_skills AS "desiredSkills"
						FROM team_tenure tn
						JOIN team_role r ON r.id = tn.role_id AND r.plant_id = tn.plant_id
						JOIN team t ON t.id = r.team_id AND t.plant_id = r.plant_id
						WHERE tn.id = ${i.tenureId}::uuid AND tn.plant_id = ${w.plant.id}::uuid FOR UPDATE OF tn`,
				);
				if (!found) deny("unavailable");
				const before = z
					.object({
						tenureId: id,
						revision: z.string(),
						startedOn: z.string(),
						endedOn: z.string().nullable(),
						teamId: id,
						teamName: z.string(),
						roleId: id,
						roleName: z.string(),
						desiredSkills: text,
					})
					.parse(found);
				expectRevision(before.revision, input.expectedRevision);
				if (before.endedOn === null && i.endedOn !== null)
					deny("invalid_input", { issues: [{ path: "endedOn", problem: "held_now_has_no_end" }] });
				if (before.endedOn !== null && i.endedOn === null)
					deny("invalid_input", { issues: [{ path: "endedOn", problem: "end_required" }] });
				const noop = before.startedOn === i.startedOn && before.endedOn === i.endedOn;
				if (!noop)
					audit.writes.push(sql`UPDATE team_tenure SET started_on = ${i.startedOn}::date, ended_on = ${i.endedOn}::date,
						revision = revision + 1
						WHERE id = ${before.tenureId}::uuid AND plant_id = ${w.plant.id}::uuid AND revision = ${before.revision}::bigint`);
				const after = { ...before, startedOn: i.startedOn, endedOn: i.endedOn };
				return {
					value: c.tenureMutationResult.parse({
						receiptId: audit.id,
						outcome: noop ? "noop" : "changed",
						assignment: {
							...after,
							revision: noop ? before.revision : nextRevision(before.revision),
							active: after.endedOn === null,
						},
					}),
					subject: before.teamId,
					subjectType: "team",
					kind: "correct",
					outcome: noop ? "noop" : "changed",
					reason: i.reason,
					before: { startedOn: before.startedOn, endedOn: before.endedOn },
					after: { startedOn: after.startedOn, endedOn: after.endedOn },
					metadata: { tenureId: before.tenureId },
				};
			});
		});
	},
	async initialize(tx: Tx, ctx: TeamsContext, raw: unknown) {
		return reply(tx, async () => {
			const input = parse(c.initializeRequest, raw);
			return command(tx, ctx, "teams.initialize", input, async (w, audit) => {
				if (input.input.expectedVersion !== TEMPLATE_VERSION) deny("stale_template_version");
				if (input.input.mode === "import" && unknownSelection(input.input.selections)) deny("access_denied");
				const loaded = await loadPlant(tx, w.plant.id);
				const planned = planImport(w.plant.id, loaded, input.input.mode === "import" ? input.input.selections : []);
				for (const query of planned.writes) audit.writes.push(query);
				return {
					value: baseResult(audit.id, planned.changed ? "changed" : "noop", planned.value),
					subject: planned.subject,
					subjectType: planned.subjectType,
					kind: planned.changed ? "create" : "noop",
					outcome: planned.changed ? "changed" : "noop",
					before: null,
					after: { newTeams: planned.value.newTeams, newSelectedRoles: planned.value.newSelectedRoles },
				};
			});
		});
	},
};

function roleTeam(roleId: string): TeamOwned {
	return { table: "team_role", id: roleId };
}
function membershipNoop(audit: AuditWrite, personId: string, stage: string, teamId: string) {
	return {
		value: c.membershipResult.parse({
			receiptId: audit.id,
			outcome: "noop" as const,
			tenureId: null,
			roleId: null,
			personId,
			stage,
			warning: null,
			teamCount: 0,
		}),
		subject: teamId,
		subjectType: "team" as const,
		kind: "remove" as const,
		outcome: "noop" as const,
	};
}
async function changeTeam(
	tx: Tx,
	ctx: TeamsContext,
	schema: z.ZodType<{ requestKey: string; expectedRevision: string; input: TeamPatch }>,
	operation: "teams.edit" | "teams.archive" | "teams.restore",
	kind: "edit" | "archive" | "restore",
	raw: unknown,
	apply?: (row: TeamRow) => TeamRow,
) {
	return reply(tx, async () => {
		const input = parse(schema, raw);
		return command(tx, ctx, operation, input, async (w, audit) => {
			const before = await lockTeam(tx, w, input.input.teamId);
			expectRevision(before.revision, input.expectedRevision);
			const patch = input.input;
			const target = apply
				? apply(before)
				: teamRow.parse({
						...before,
						name: keep(patch.name, before.name),
						description: keep(patch.description, before.description),
						icon: keep(patch.icon, before.icon),
						state: keep(patch.state, before.state),
					});
			const noop = same(teamFacts(before), teamFacts(target));
			const after = teamRow.parse({ ...target, revision: noop ? before.revision : nextRevision(before.revision) });
			if (!noop) audit.writes.push(saveTeam(w, before, after));
			return {
				value: teamResult(audit.id, noop ? "noop" : "changed", after),
				subject: before.id,
				subjectType: "team",
				kind,
				outcome: noop ? "noop" : "changed",
				reason: input.input.reason ?? null,
				before: teamFacts(before),
				after: teamFacts(after),
				revision: { before: before.revision, after: after.revision },
			};
		});
	});
}
