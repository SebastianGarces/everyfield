import {
	addCivilDays,
	calendarContext,
	frozenClock,
	instant,
	tenantId,
	timeZone,
	type LocalDate,
	type TimeZone,
} from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/tasks";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import { liveRead, type RequestActor } from "../access/session.ts";
import { actorToken } from "../operations/canonical.ts";
import { selectedOwner } from "../wiki/core.ts";
import type { CorpusAccess } from "../wiki/corpus.ts";
import { getArticle, pickedSteps } from "../wiki/reads.ts";
import { CATALOG, type Catalog, type Checklist } from "./catalog.ts";
import { STEPS, stepsOf, type SuggestedStep } from "./steps.ts";
import {
	administers,
	command,
	deny,
	parse,
	readerOf,
	readReply,
	reply,
	type Command,
	type Reader,
	type TaskContext,
	type Tx,
} from "./core.ts";
import { itemOf, type TaskRow } from "./queries.ts";
import {
	assigneeFacts,
	auditCreated,
	checkAssignees,
	dueColumns,
	insertTasks,
	newTask,
	reminderChange,
	syncAll,
	type TaskReminders,
} from "./writes.ts";

const now = () => instant.parse(new Date().toISOString());
const localDateAt = (at: string, zone: TimeZone) => calendarContext(zone, frozenClock(instant.parse(at))).localDate;
export const stepsInTasks = (plant: SQL) =>
	sql`(SELECT coalesce(jsonb_agg(s.step_key ORDER BY s.step_key),'[]') FROM task s
	WHERE s.plant_id=${plant} AND s.step_key IS NOT NULL AND s.deleted_at IS NULL)`;
const stepKeys = z.array(c.templateKey).transform((keys) => new Set(keys));

const summary = (k: Checklist) =>
	({
		key: k.key,
		name: k.name,
		description: k.description,
		phase: k.phase,
		category: k.category,
		taskCount: k.items.length,
	}) satisfies z.output<typeof c.checklistSummary>;
const preview = (k: Checklist, anchor: LocalDate, inTasks: ReadonlySet<string>) =>
	c.checklistPreview.parse({
		...summary(k),
		tasks: k.items.map((i) => ({
			key: i.key,
			title: i.title,
			description: c.normalizeDescription(i.description ?? ""),
			priority: i.priority,
			due: addCivilDays(anchor, i.offsetDays),
			inTasks: inTasks.has(i.key),
		})),
	});

async function plantFacts(tx: Pick<Database, "execute">, viewer: Reader) {
	const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
	const r = await tx.execute(sql`SELECT g.live, pl.timezone, pl.phase, ${stepsInTasks(sql`pl.id`)} AS in_tasks
	FROM (SELECT ${live} AS live) g LEFT JOIN plant pl ON g.live AND pl.id=${viewer.plantId}::uuid`);
	const row = z
		.object({
			live: z.boolean(),
			timezone: timeZone.nullable(),
			phase: c.checklistSummary.shape.phase.nullable(),
			in_tasks: stepKeys,
		})
		.parse(r.rows[0]);
	if (!row.live || row.timezone === null || row.phase === null) deny("unavailable");
	return { ...row, zone: row.timezone, phase: row.phase };
}
function adminReader(authority: RequestActor) {
	const viewer = readerOf(authority);
	if (!administers(viewer)) deny("unavailable");
	return viewer;
}

const everyfieldRows = (articleId: string): c.ListedStep[] =>
	stepsOf(articleId).map((s) => ({
		key: s.key,
		title: s.title,
		description: s.description,
		reason: s.reason,
		subtasks: [...(s.subtasks ?? [])],
	}));
const suggested = (s: c.ListedStep): z.output<typeof c.suggestedStep> => ({
	key: s.key,
	title: s.title,
	reason: s.reason,
	subtasks: [...s.subtasks],
});
export const articleSteps = (articleId: string): z.output<typeof c.suggestedStep>[] =>
	everyfieldRows(articleId).map(suggested);
export { everyfieldRows };

type StepList = { source: z.output<typeof c.namedStepSource>; steps: c.ListedStep[] };
async function sourceList(
	tx: Pick<Database, "execute">,
	access: CorpusAccess,
	articleId: string,
	source: z.output<typeof c.stepSource> | { kind: "current" },
): Promise<StepList | null> {
	const picked = await pickedSteps(tx, access, articleId, source);
	if (!picked) return null;
	if (picked.source.kind === "global" || picked.steps === null)
		return { source: { kind: "global" }, steps: everyfieldRows(articleId) };
	return { source: picked.source, steps: c.stepList.parse(picked.steps) };
}
const plantAccess = (plantId: string): CorpusAccess => ({
	job: "steps",
	owner: { kind: "plant", id: tenantId.parse(plantId) },
});

export function plantArticleSteps(tx: Pick<Database, "execute">, plantId: string, articleId: string) {
	return sourceList(tx, plantAccess(plantId), articleId, { kind: "current" });
}

export function createTemplateReader(catalog: Catalog = CATALOG) {
	return {
		async readArticleSteps(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return readReply(async () => {
				const input = parse(c.articleStepsRequest, raw);
				const list = await sourceList(
					tx,
					{ authority, owner: selectedOwner(authority) },
					input.articleId,
					input.source,
				);
				return list ? c.articleStepList.parse({ source: list.source, steps: list.steps.map(suggested) }) : null;
			});
		},
		async readStepStates(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return readReply(async () => {
				const viewer = adminReader(authority);
				const input = parse(c.stepStatesRequest, raw);
				const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
				const r = await tx.execute(sql`SELECT g.live, (SELECT coalesce(jsonb_agg(jsonb_build_object('key',t.step_key,
					'taskId',t.id,'done',t.status='complete') ORDER BY t.step_key),'[]') FROM task t
					WHERE g.live AND t.plant_id=${viewer.plantId}::uuid AND t.step_key=ANY(${sql.param(input.stepKeys)}::text[])
					AND t.deleted_at IS NULL) AS states FROM (SELECT ${live} AS live) g`);
				const row = z.object({ live: z.boolean(), states: z.unknown() }).parse(r.rows[0]);
				if (!row.live) deny("unavailable");
				return c.stepStates.parse({ states: row.states });
			});
		},
		async readStepOrigin(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return readReply(async () => {
				const viewer = readerOf(authority);
				const input = parse(c.stepOriginRequest, raw);
				const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId });
				const r = await tx.execute(sql`SELECT g.live, t.step_key, t.step_organization_id,
					(SELECT rv.article_id FROM article_editor_state e JOIN article_revision rv ON rv.id=e.current_revision_id
						WHERE e.organization_id=t.step_organization_id AND e.state='published'
						AND rv.steps @> jsonb_build_array(jsonb_build_object('key',t.step_key)) LIMIT 1) AS listed_on
					FROM (SELECT ${live} AS live) g
					LEFT JOIN task t ON g.live AND t.id=${input.taskId}::uuid AND t.plant_id=${viewer.plantId}::uuid`);
				const row = z
					.object({
						live: z.boolean(),
						step_key: z.string().nullish(),
						step_organization_id: z.uuid().nullish(),
						listed_on: z.uuid().nullish(),
					})
					.parse(r.rows[0]);
				if (!row.live) deny("unavailable");
				if (!row.step_key) return null;
				const organizationId = row.step_organization_id ?? null;
				const articleId = STEPS.byKey.get(row.step_key)?.articleId ?? row.listed_on ?? null;
				if (!articleId) return null;
				if (organizationId) {
					const picked = await pickedSteps(tx, { authority, owner: viewer.owner }, articleId, {
						kind: "organization",
						organizationId,
					});
					return picked?.source.kind === "organization" && picked.source.organizationId === organizationId
						? c.stepOrigin.parse({ slug: picked.slug, title: picked.title, source: picked.source })
						: null;
				}
				const found = await getArticle(tx as Database, authority, { articleId, source: { kind: "global" } });
				const article = found.status === "ok" ? found.value.article : null;
				return c.stepOrigin.parse(
					article ? { slug: article.slug, title: article.title, source: { kind: "global" } } : null,
				);
			});
		},
		async listTemplates(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return readReply(async () => {
				const viewer = adminReader(authority);
				parse(c.listTemplatesRequest, raw);
				const plant = await plantFacts(tx, viewer);
				return {
					catalogVersion: catalog.version,
					currentPhase: plant.phase,
					checklists: catalog.checklists.map(summary),
				} satisfies z.output<typeof c.templateCatalog>;
			});
		},
		async previewTemplate(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown) {
			return readReply(async () => {
				const viewer = adminReader(authority);
				const input = parse(c.previewTemplateRequest, raw);
				const checklist = catalog.checklists.find((k) => k.key === input.checklistKey) ?? deny("invalid_input");
				const plant = await plantFacts(tx, viewer);
				const anchor = localDateAt(now(), plant.zone);
				return {
					catalogVersion: catalog.version,
					anchorDate: anchor,
					checklist: preview(checklist, anchor, plant.in_tasks),
				} satisfies z.output<typeof c.templatePreview>;
			});
		},
	};
}

type StepTask = Pick<SuggestedStep, "key" | "title" | "description" | "subtasks">;
export function stepTasks(
	zone: TimeZone,
	step: StepTask,
	fields: Pick<TaskRow, "category" | "priority" | "assignees"> & Partial<TaskRow>,
): TaskRow[] {
	const parent = newTask(zone, {
		...fields,
		title: step.title,
		description: c.normalizeDescription(step.description),
		status: "not_started",
		step_key: step.key,
	});
	const children = (step.subtasks ?? []).map((title, n) =>
		newTask(zone, {
			title,
			category: fields.category,
			priority: fields.priority,
			status: "not_started",
			assignees: fields.assignees,
			parent_id: parent.id,
			created_at: new Date(parent.created_at.getTime() + n + 1),
		}),
	);
	return [
		{
			...parent,
			child_total: children.length,
			checklist: children.map((k) => ({
				id: k.id,
				revision: k.revision,
				title: k.title,
				status: k.status,
				assignees: k.assignees,
			})),
		},
		...children,
	];
}
function taskRows(
	cmd: Command,
	checklist: Checklist,
	items: Checklist["items"],
	anchor: LocalDate,
	assignees: TaskRow["assignees"],
) {
	return items.flatMap((i) =>
		stepTasks(cmd.actor.zone, i, {
			category: checklist.category,
			priority: i.priority,
			assignees,
			...dueColumns({ kind: "local_date", date: addCivilDays(anchor, i.offsetDays) }, cmd.actor.zone),
		}),
	);
}
const topLevel = (rows: readonly TaskRow[]) => rows.filter((r) => r.parent_id === null);
function commandRow(
	cmd: Command,
	entry: { kind: "create"; subjectType: string; subjectId: string; after: Record<string, unknown> },
) {
	cmd.events.unshift({
		id: cmd.id,
		tenant_id: cmd.actor.plantId,
		actor_id: cmd.actor.accountId,
		actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
		action: "tasks.changed",
		kind: entry.kind,
		subject_type: entry.subjectType,
		subject_id: entry.subjectId,
		before_value: null,
		after_value: entry.after,
		metadata: { source: "person" },
	});
}

export function templateWriter(reminders: TaskReminders, catalog: Catalog = CATALOG) {
	const remind = (tx: Tx, cmd: Command, rows: TaskRow[]) =>
		syncAll(
			reminders,
			tx,
			rows.map((r) => reminderChange(cmd.actor.plantId, null, r)),
		);
	return {
		async importTemplate(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.importTemplateRequest, raw);
				return command(tx, context, "tasks.importTemplate", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const v = input.input;
					if (v.catalogVersion !== catalog.version) deny("stale_catalog");
					const checklist = catalog.checklists.find((k) => k.key === v.checklistKey) ?? deny("invalid_input");
					const items = v.itemKeys.map((key) => checklist.items.find((i) => i.key === key) ?? deny("invalid_input"));
					const facts = await tx.execute(
						sql`SELECT ${assigneeFacts(cmd.actor.plantId, [cmd.actor.accountId])} AS importer,
						${stepsInTasks(sql`${cmd.actor.plantId}::uuid`)} AS in_tasks`,
					);
					const inTasks = stepKeys.parse(facts.rows[0]?.in_tasks);
					const missing = items.filter((i) => !inTasks.has(i.key));
					const rows = taskRows(
						cmd,
						checklist,
						missing,
						localDateAt(now(), cmd.actor.zone),
						checkAssignees(facts.rows[0]?.importer, false),
					);
					const created = topLevel(rows);
					if (rows.length) cmd.writes.push(...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows));
					commandRow(cmd, {
						kind: "create",
						subjectType: "checklist_import",
						subjectId: cmd.actor.plantId,
						after: { checklistKey: checklist.key, catalogVersion: catalog.version, taskIds: created.map((r) => r.id) },
					});
					auditCreated(cmd, rows);
					const asOf = now();
					return {
						value: c.templateImport.parse({
							receiptId: cmd.id,
							checklistKey: checklist.key,
							catalogVersion: catalog.version,
							tasks: created.map((r) => itemOf(r, asOf)),
							skipped: items.length - missing.length,
						}),
						after: remind(tx, cmd, created),
					};
				});
			});
		},
		async addSteps(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.addStepsRequest, raw);
				return command(tx, context, "tasks.addSteps", input, async (cmd) => {
					if (!administers(cmd.actor)) deny("unavailable");
					const v = input.input;
					const from = v.from
						? await sourceList(tx, plantAccess(cmd.actor.plantId), v.from.articleId, {
								kind: "organization",
								organizationId: v.from.organizationId,
							})
						: null;
					if (v.from && from?.source.kind !== "organization") deny("invalid_input");
					const listed = new Map(from?.steps.map((s) => [s.key, s]));
					const steps = v.stepKeys.map(
						(key) => (from ? listed.get(key) : STEPS.byKey.get(key)) ?? deny("invalid_input"),
					);
					const facts = await tx.execute(
						sql`SELECT ${assigneeFacts(cmd.actor.plantId, [v.assigneeId])} AS assignee,
						${stepsInTasks(sql`${cmd.actor.plantId}::uuid`)} AS in_tasks`,
					);
					const [assignee] = checkAssignees(facts.rows[0]?.assignee, false);
					if (!assignee) deny("invalid_subject");
					const inTasks = stepKeys.parse(facts.rows[0]?.in_tasks);
					const missing = steps.filter((s) => !inTasks.has(s.key));
					const rows = missing.flatMap((s) =>
						stepTasks(cmd.actor.zone, s, { category: "general", priority: "medium", assignees: [assignee] }),
					);
					if (rows.length)
						cmd.writes.push(
							...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows, undefined, v.from?.organizationId),
						);
					auditCreated(cmd, rows);
					const asOf = now();
					return {
						value: c.stepsAdded.parse({
							receiptId: cmd.id,
							assignee: { accountId: assignee.accountId, displayName: assignee.displayName },
							added: topLevel(rows).map((r) => ({ stepKey: r.step_key, task: itemOf(r, asOf) })),
							skipped: steps.filter((s) => inTasks.has(s.key)).map((s) => s.key),
						}),
					};
				});
			});
		},
	};
}
