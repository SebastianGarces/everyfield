import { instant } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/tasks";
import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, type RequestActor } from "../access/session.ts";
import { actorToken } from "../operations/canonical.ts";
import { readCatalog } from "../phases/catalog.ts";
import { corpusCtes } from "../wiki/corpus.ts";
import { administers, command, deny, parse, readerOf, readReply, reply, type Command, type Tx } from "./core.ts";
import type { TaskContext } from "./core.ts";
import { itemOf } from "./queries.ts";
import { STEPS } from "./steps.ts";
import { stepTasks } from "./templates.ts";
import {
	articleSources,
	earlierPhases,
	openCatchUp,
	phaseRefOf,
	sourceRow,
	sourcesOf,
	startedPhase,
	stepsOfPhase,
} from "./upnext.ts";
import { assigneeFacts, auditCreated, checkAssignees, insertTasks } from "./writes.ts";

const readRow = z.object({
	live: z.boolean(),
	name: z.string().nullable(),
	started: z.number().int().nullable(),
	earlier: z.array(z.number().int()).nullable(),
	open: z.array(z.string()).nullable(),
	articles: z.array(z.unknown()),
});

export const catchUpReader = {
	async readCatchUp(db: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
		return readReply(async () => {
			const viewer = readerOf(authority);
			if (!administers(viewer)) deny("unavailable");
			parse(c.readCatchUpRequest, raw);
			const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
			const sources = articleSources(sql`(SELECT key AS step_key FROM open)`);
			const r = await db.execute(sql`WITH ${corpusCtes({ authority, owner: viewer.owner }, { kind: "current" })},
	g AS (SELECT ${live} AS live),
	pl AS (SELECT p.id,p.name,${earlierPhases(sql`p.id`)} AS earlier,${startedPhase(sql`p.id`)} AS started
		FROM plant p,g WHERE g.live AND p.id=${viewer.plantId}::uuid),
	open AS (${openCatchUp(sql`(SELECT id FROM pl)`, sql`(SELECT earlier FROM pl)`)}),
	${sources.best}
	SELECT g.live,pl.name,pl.started,pl.earlier,(SELECT jsonb_agg(key ORDER BY ord) FROM open) AS open,
	${sources.json} AS articles
	FROM g LEFT JOIN pl ON true`);
			const row = readRow.parse(r.rows[0]);
			if (!row.live || row.name === null || !row.earlier?.length) deny("unavailable");
			const open = new Set(row.open ?? []);
			const articles = sourcesOf(z.array(sourceRow).parse(row.articles));
			const catalog = await readCatalog();
			return c.catchUp.parse({
				plantName: row.name,
				started: phaseRefOf(catalog, row.started ?? 1),
				groups: row.earlier.flatMap((phase) => {
					const steps = stepsOfPhase(phase).filter((s) => open.has(s.key));
					return steps.length
						? [
								{
									phase: phaseRefOf(catalog, phase),
									steps: steps.map((s) => ({
										key: s.key,
										title: s.title,
										reason: s.reason,
										article: articles.get(s.articleId) ?? null,
									})),
								},
							]
						: [];
				}),
			});
		});
	},
};

const answerRow = z.object({
	open: z.array(z.string()).nullable(),
	answered: z.array(z.string()).nullable(),
	assignee: z.unknown(),
});

export function catchUpWriter() {
	return {
		async answerCatchUp(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.answerCatchUpRequest, raw);
				return command(tx, context, "tasks.answerCatchUp", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const { stepKeys, answer } = input.input;
					const steps = stepKeys.map((key) => STEPS.byKey.get(key) ?? deny("invalid_input"));
					const plant = sql`${cmd.actor.plantId}::uuid`;
					const r = await tx.execute(sql`WITH open AS (${openCatchUp(plant, earlierPhases(plant))}
		AND s.key=ANY(${sql.param([...stepKeys])}::text[]))
	SELECT (SELECT jsonb_agg(key) FROM open) AS open,
	(SELECT jsonb_agg(c.step_key) FROM catch_up_step c WHERE c.plant_id=${plant}
		AND c.step_key=ANY(${sql.param([...stepKeys])}::text[])) AS answered,
	${answer === "add" ? assigneeFacts(cmd.actor.plantId, [cmd.actor.accountId]) : sql`NULL`} AS assignee`);
					const row = answerRow.parse(r.rows[0]);
					const done = (tasks: unknown[]) =>
						c.catchUpAnswered.parse({ receiptId: cmd.id, stepKeys, answer, tasks });
					if (answer === "restore") {
						if ((row.answered ?? []).length !== stepKeys.length) deny("conflict");
						cmd.writes.push(sql`DELETE FROM catch_up_step WHERE plant_id=${plant}
						AND step_key=ANY(${sql.param([...stepKeys])}::text[])`);
						auditAnswer(cmd, stepKeys, "restore");
						return { value: done([]) };
					}
					if ((row.open ?? []).length !== stepKeys.length) deny("conflict");
					if (answer === "add") {
						const [assignee] = checkAssignees(row.assignee, false);
						if (!assignee) deny("unavailable");
						const now = instant.parse(new Date().toISOString());
						const made = steps.map((step) =>
							stepTasks(cmd.actor.zone, step, { category: "general", priority: "medium", assignees: [assignee] }),
						);
						const rows = made.flat();
						cmd.writes.push(...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows));
						auditCreated(cmd, rows);
						return { value: done(made.flatMap(([task]) => (task ? [itemOf(task, now)] : []))) };
					}
					const stored = answer === "done" ? "done" : "declined";
					cmd.writes.push(sql`INSERT INTO catch_up_step(plant_id,step_key,answer,answered_at)
					SELECT ${plant},k,${stored},clock_timestamp() FROM unnest(${sql.param([...stepKeys])}::text[]) k
					ON CONFLICT DO NOTHING`);
					auditAnswer(cmd, stepKeys, stored);
					return { value: done([]) };
				});
			});
		},
		async dismissCatchUp(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.dismissCatchUpRequest, raw);
				return command(tx, context, "tasks.dismissCatchUp", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					cmd.writes.push(sql`INSERT INTO up_next_plant(plant_id,releases,catch_up_dismissed_at)
					VALUES (${cmd.actor.plantId}::uuid,0,clock_timestamp())
					ON CONFLICT (plant_id) DO UPDATE SET catch_up_dismissed_at=coalesce(up_next_plant.catch_up_dismissed_at,
						excluded.catch_up_dismissed_at)`);
					cmd.events.unshift({
						id: cmd.id,
						tenant_id: cmd.actor.plantId,
						actor_id: cmd.actor.accountId,
						actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
						action: "tasks.changed",
						kind: "edit",
						subject_type: "up_next_plant",
						subject_id: cmd.actor.plantId,
						before_value: null,
						after_value: { catchUpDismissed: true },
						metadata: { source: "person" },
					});
					return { value: c.catchUpDismissed.parse({ receiptId: cmd.id }) };
				});
			});
		},
	};
}

function auditAnswer(cmd: Command, stepKeys: readonly string[], answer: "done" | "declined" | "restore") {
	cmd.events.unshift({
		id: cmd.id,
		tenant_id: cmd.actor.plantId,
		actor_id: cmd.actor.accountId,
		actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
		action: "tasks.changed",
		kind: answer === "restore" ? "remove" : "create",
		subject_type: "catch_up_step",
		subject_id: cmd.actor.plantId,
		before_value: answer === "restore" ? { stepKeys } : null,
		after_value: answer === "restore" ? null : { stepKeys, answer },
		metadata: { source: "person" },
	});
}
