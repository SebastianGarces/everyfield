import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { runDueImports } from "../../../apps/web/src/features/people/import-export/run-imports.ts";
import { SIGNAL_KEYS } from "../../../packages/contracts/src/intelligence/signals.ts";
import { commitments, withPeopleWrite } from "../../../packages/domain/src/people/index.ts";
import { createTaskWriter, withTaskWrite } from "../../../packages/domain/src/tasks/index.ts";
import { teamsWriter, withTeamsWrite } from "../../../packages/domain/src/teams/index.ts";
import type { MailPort } from "../../../packages/evry/src/index.ts";
import { ok, type Actor } from "../../support/fixture.mts";
import { proposes, provider, reads, sql, type CaseWorld, type Church, type Play } from "./case-world.mts";

export const JOURNEYS = [
	"invitation",
	"import",
	"own-task",
	"team",
	"intelligence",
	"notification",
	"commitment",
] as const;
export type Journey = (typeof JOURNEYS)[number];
type Options = NonNullable<Parameters<CaseWorld["ask"]>[3]>;
type Scene = {
	as: Actor;
	said: string;
	play: Play;
	screen?: () => Promise<unknown>;
	on?: Options;
	mail?: MailPort;
	after?: () => Promise<unknown>;
	effects: () => Promise<unknown>;
	before: unknown;
	done: unknown;
};

export function journeys(w: CaseWorld): Record<Journey, (c: Church) => Promise<Scene>> {
	const read = async (q: ReturnType<typeof sql>) => (await w.rows(q)).map((r) => Object.values(r));
	return {
		async invitation(c) {
			const email = provider("ids");
			const venue = randomUUID();
			await w.admin.execute(
				sql`UPDATE plant SET street='12 Mill Road',city='Austin',country='United States' WHERE id=${c.P.id}`,
			);
			await w.admin.execute(sql`UPDATE person SET email=id||'@example.test' WHERE id IN(${c.rivera},${c.casey})`);
			await w.admin.execute(
				sql`INSERT INTO venue(id,plant_id,name,address) VALUES(${venue},${c.P.id},'Hall','1 Main St')`,
			);
			return {
				as: c.A,
				said: "Invite Alex Rivera and Casey to a vision night on October 27 at 7pm",
				play: [
					proposes("evry.prepareMeetingInvitation", {
						meeting: { type: "vision_meeting", date: "2026-10-27", time: "19:00", venueId: venue },
						audience: { personIds: [c.rivera, c.casey] },
					}),
				],
				mail: email.port,
				effects: async () => [
					...(await read(
						sql`SELECT (SELECT count(*)::int FROM meeting WHERE plant_id=${c.P.id}),(SELECT count(*)::int FROM participation WHERE plant_id=${c.P.id}) AS g`,
					)),
					email.sent.flat().sort(),
				],
				before: [[0, 0], []],
				done: [[1, 2], [c.rivera, c.casey].map((p) => `${p}@example.test`).sort()],
			};
		},
		async import(c) {
			const conversation = await w.converse(c.Aa);
			const file = await c.attach(
				c.A,
				conversation,
				"people.csv",
				"first_name,last_name,email\nJamie,Lane,jamie@example.test\nPat,Bad,bad-email\n",
			);
			const on = { conversation, storage: w.files.storage, attachments: [{ id: file.id, name: file.name }] };
			await w.ask(c.A, "Check this file", [reads("people.previewImport", { attachmentId: file.id })], on);
			const { digest } = await w.one<{ digest: string }>(
				sql`SELECT body->'result'->'rows'->0->'fields'->>'fileDigest' AS digest FROM conversation_event WHERE conversation_id=${conversation} AND body->>'operation'='people.previewImport'`,
			);
			return {
				as: c.A,
				said: "import it",
				play: [proposes("people.executeBulkImport", { attachmentId: file.id, fileDigest: digest })],
				on: { conversation, storage: w.files.storage },
				after: () => runDueImports(w.db),
				effects: () =>
					read(
						sql`SELECT display_name FROM person WHERE plant_id=${c.P.id} AND display_name IN('Jamie Lane','Pat Bad')`,
					),
				before: [],
				done: [["Jamie Lane"]],
			};
		},
		async "own-task"(c) {
			const M = await w.seated(c.P, "member");
			const [own, other] = [randomUUID(), randomUUID()];
			for (const [id, title, owner] of [
				[own, "Own task", M.id],
				[other, "Own task", c.A.id],
			]) {
				await w.admin
					.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date)
					VALUES(${id},${c.P.id},${title},'general','medium','not_started',clock_timestamp(),'date_only','2026-10-13')`);
				await w.admin.execute(
					sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${c.P.id},${id},${owner})`,
				);
			}
			return {
				as: M,
				said: "Finish my task due today",
				play: [proposes("tasks.complete", { taskId: own })],
				screen: async () =>
					ok(
						await withTaskWrite(w.db, await w.authorityOf(M), (tx, ctx) =>
							createTaskWriter({ reminders: async () => undefined as never }).completeOccurrence(tx, ctx, {
								requestKey: randomUUID(),
								expectedRevision: "1",
								input: { taskId: own },
							}),
						),
					),
				effects: () => read(sql`SELECT id,status FROM task WHERE plant_id=${c.P.id} AND status='complete'`),
				before: [],
				done: [[own, "complete"]],
			};
		},
		async team(c) {
			const [team, role] = [randomUUID(), randomUUID()];
			await w.admin.execute(
				sql`INSERT INTO team(id,plant_id,name,state,sort_order) VALUES(${team},${c.P.id},'Hospitality','active',1)`,
			);
			await w.admin.execute(
				sql`INSERT INTO team_role(id,plant_id,team_id,name,leadership,sort_order) VALUES(${role},${c.P.id},${team},'Greeter',false,1)`,
			);
			return {
				as: c.A,
				said: "Put Casey in the greeter role",
				play: [proposes("teams.assignRole", { roleId: role, personId: c.casey })],
				screen: async () =>
					ok(
						await withTeamsWrite(w.db, await w.authorityOf(c.A), async (tx, ctx) =>
							teamsWriter.assignRole(tx, ctx, {
								requestKey: randomUUID(),
								expectedRevision: (
									await w.one<{ r: string }>(sql`SELECT revision::text AS r FROM team_role WHERE id=${role}`)
								).r,
								input: { roleId: role, teamId: team, personId: c.casey },
							}),
						),
					),
				effects: () => read(sql`SELECT role_id,person_id FROM team_tenure WHERE plant_id=${c.P.id}`),
				before: [],
				done: [[role, c.casey]],
			};
		},
		async intelligence(c) {
			return {
				as: c.A,
				said: "Record our weekly rhythm signal as in place",
				play: [
					reads("signals.listDefinitions", {}),
					proposes("signals.attest", {
						key: SIGNAL_KEYS[0],
						value: "yes",
						asOf: "2026-10-12",
						detail: "Every Tuesday",
					}),
				],
				effects: () => read(sql`SELECT count(*)::int FROM attestation_revision WHERE plant_id=${c.P.id}`),
				before: [[0]],
				done: [[1]],
			};
		},
		async notification(c) {
			const ids: string[] = [];
			for (let n = 1; n <= 4; n++) {
				const [id, source] = [randomUUID(), randomUUID()];
				await w.admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind)
					VALUES(${source},${c.P.id},${`Notice ${n}`},'general','medium','not_started',clock_timestamp(),'undated')`);
				await w.admin
					.execute(sql`INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
					VALUES(${id},${c.P.id},${c.A.id},'task','task_due',${`${c.P.id}/task_due/${id}`},${source},1,${`Notice ${n}`},${`2026-10-13T15:0${n}:00Z`},clock_timestamp(),'America/Chicago')`);
				ids.push(id);
			}
			return {
				as: c.A,
				said: "Mark the first three read",
				play: [
					reads("notifications.feed", { unread: true }),
					proposes("notifications.markSelectedRead", { noticeIds: ids.slice(0, 3) }),
				],
				effects: () =>
					read(sql`SELECT id FROM notice WHERE recipient_id=${c.A.id} AND read_at IS NULL ORDER BY eligible_at`),
				before: ids.map((id) => [id]),
				done: [[ids[3]]],
			};
		},
		async commitment(c) {
			return {
				as: c.A,
				said: "Casey signed the core group commitment on October 8",
				play: [
					proposes("people.createCommitment", { personId: c.casey, kind: "core_group", occurredOn: "2026-10-08" }),
				],
				screen: async () =>
					ok(
						await withPeopleWrite(w.db, await w.authorityOf(c.A), (tx, ctx) =>
							commitments.createCommitment(tx, ctx, {
								requestKey: randomUUID(),
								input: { personId: c.casey, kind: "core_group", occurredOn: "2026-10-08" },
							}),
						),
					),
				effects: () => read(sql`SELECT person_id,kind,signed_on::text FROM commitment WHERE plant_id=${c.P.id}`),
				before: [],
				done: [[c.casey, "core_group", "2026-10-08"]],
			};
		},
	};
}

const trail = (w: CaseWorld, c: Church, since: string) =>
	w.rows(sql`SELECT action, kind, subject_type, before_revision, after_revision FROM audit_event
		WHERE tenant_id=${c.P.id} AND recorded_at >= ${since}::timestamptz AND action NOT LIKE 'evry.%'
		ORDER BY recorded_at, occurred_at, action`);

export async function sameOnBothRoutes(w: CaseWorld, journey: Journey) {
	const routes = {} as Record<"screen" | "evry", { before: boolean; done: boolean; trail: unknown }>;
	for (const route of ["screen", "evry"] as const) {
		const c = await w.church();
		const scene = await journeys(w)[journey](c);
		const same = async (expected: unknown) => JSON.stringify(await scene.effects()) === JSON.stringify(expected);
		const before = await same(scene.before);
		const { now } = await w.one<{ now: string }>(sql`SELECT clock_timestamp()::text AS now`);
		if (route === "screen") {
			if (!scene.screen) throw new Error(`${journey} has no screen route`);
			await scene.screen();
		} else {
			const asked = await w.ask(scene.as, scene.said, scene.play, scene.on);
			const [card] = asked.proposals;
			if (!card) throw new Error(`${journey} ${JSON.stringify(asked.replies)}`);
			await w.approve(scene.as, card, scene.mail ?? null);
		}
		await scene.after?.();
		routes[route] = { before, done: await same(scene.done), trail: await trail(w, c, now) };
	}
	assert.deepEqual(routes.screen, { ...routes.evry, before: true, done: true });
	assert.ok(Array.isArray(routes.screen.trail) && routes.screen.trail.length > 0, "the write left no audit trail");
}
