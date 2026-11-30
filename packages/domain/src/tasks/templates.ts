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
import { getArticle, pickedSteps, recommendForPhase } from "../wiki/reads.ts";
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
const iso = (value: SQL) => sql`to_char(${value} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const answeredKeys = (plant: SQL) =>
	sql`(SELECT coalesce(jsonb_agg(DISTINCT k),'[]') FROM audit_event a
	CROSS JOIN LATERAL jsonb_array_elements_text((a.after_value->'accepted') || (a.after_value->'declined')) k
	WHERE a.tenant_id=${plant} AND a.subject_type='phase_transition' AND a.kind='offer_answer')`;
const isLatest = (t: SQL) =>
	sql`${t}.id=(SELECT l.id FROM phase_transition l WHERE l.plant_id=${t}.plant_id AND l.kind='movement'
	ORDER BY l.occurred_at DESC, l.id DESC LIMIT 1)`;
const transitionJson = (t: SQL) =>
	sql`jsonb_build_object('id',${t}.id,'fromPhase',${t}.from_phase,'toPhase',${t}.to_phase,'occurredAt',${iso(sql`${t}.occurred_at`)},
	'answer',${t}.offer_answer,'answeredAt',${iso(sql`${t}.answered_at`)},'latest',${isLatest(t)})`;
const transitionRow = z.object({
	id: z.uuid(),
	fromPhase: c.checklistSummary.shape.phase,
	toPhase: c.checklistSummary.shape.phase,
	occurredAt: instant,
	answer: z.enum(["accepted", "declined"]).nullable(),
	answeredAt: instant.nullable(),
	latest: z.boolean(),
});
type TransitionRow = z.infer<typeof transitionRow>;
const offerTransition = (t: TransitionRow, zone: TimeZone) =>
	c.offerTransition.parse({
		id: t.id,
		fromPhase: t.fromPhase,
		toPhase: t.toPhase,
		occurredAt: t.occurredAt,
		anchorDate: localDateAt(t.occurredAt, zone),
	});
export const stepsInTasks = (plant: SQL) =>
	sql`(SELECT coalesce(jsonb_agg(s.step_key ORDER BY s.step_key),'[]') FROM task s
	WHERE s.plant_id=${plant} AND s.step_key IS NOT NULL AND s.deleted_at IS NULL)`;
const stepKeys = z.array(c.templateKey).transform((keys) => new Set(keys));
const answerRecord = z.object({
	answer: z.enum(["accepted", "declined"]),
	accepted: z.array(c.templateKey),
	declined: z.array(c.templateKey),
	taskIds: z.array(z.uuid()),
});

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

async function plantFacts(tx: Pick<Database, "execute">, viewer: Reader, offer?: { named: string | null }) {
	const live = liveRead({ session: viewer.session, owner: viewer.owner, seatId: viewer.seatId }, true);
	const named = offer?.named ?? null;
	const r = await tx.execute(sql`SELECT g.live, pl.timezone, pl.phase, ${stepsInTasks(sql`pl.id`)} AS in_tasks${
		offer
			? sql`,
	(SELECT ${transitionJson(sql`t`)} FROM phase_transition t WHERE t.plant_id=pl.id AND t.kind='movement'
		ORDER BY t.occurred_at DESC, t.id DESC LIMIT 1) AS latest,
	${answeredKeys(sql`pl.id`)} AS answered,
	(SELECT jsonb_build_object('transition',${transitionJson(sql`t`)},'record',a.after_value,
		'tasks',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',k.id,'title',k.title) ORDER BY x.n),'[]')
			FROM jsonb_array_elements_text(a.after_value->'taskIds') WITH ORDINALITY x(id,n)
			JOIN task k ON k.id=x.id::uuid AND k.plant_id=pl.id))
		FROM phase_transition t LEFT JOIN audit_event a ON a.tenant_id=pl.id AND a.subject_type='phase_transition'
			AND a.subject_id=t.id AND a.kind='offer_answer'
		WHERE ${named}::uuid IS NOT NULL AND t.id=${named}::uuid AND t.plant_id=pl.id AND t.kind='movement') AS named`
			: sql``
	}
	FROM (SELECT ${live} AS live) g LEFT JOIN plant pl ON g.live AND pl.id=${viewer.plantId}::uuid`);
	const row = z
		.object({
			live: z.boolean(),
			timezone: timeZone.nullable(),
			phase: c.checklistSummary.shape.phase.nullable(),
			in_tasks: stepKeys,
			latest: transitionRow.nullish(),
			answered: z.array(c.templateKey).optional(),
			named: z
				.object({
					transition: transitionRow,
					record: answerRecord.nullable(),
					tasks: z.array(z.object({ id: z.uuid(), title: z.string() })),
				})
				.nullish(),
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
					const list = await sourceList(tx, { authority, owner: viewer.owner }, articleId, {
						kind: "organization",
						organizationId,
					});
					if (list?.source.kind !== "organization" || list.source.organizationId !== organizationId) return null;
					const found = await getArticle(tx as Database, authority, {
						articleId,
						source: { kind: "organization", organizationId },
					});
					const article = found.status === "ok" ? found.value.article : null;
					return c.stepOrigin.parse(article ? { slug: article.slug, title: article.title, source: list.source } : null);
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
		async readPhaseOffer(tx: Pick<Database, "execute">, authority: RequestActor, raw: unknown = {}) {
			return readReply(async () => {
				const viewer = adminReader(authority);
				const input = parse(c.readPhaseOfferRequest, raw);
				const plant = await plantFacts(tx, viewer, { named: input.transitionId ?? null });
				if (input.transitionId) {
					const named = plant.named;
					if (!named) return c.phaseOffer.parse({ status: "none" });
					if (named.record && named.transition.answeredAt)
						return c.phaseOffer.parse({
							status: "answered",
							transition: offerTransition(named.transition, plant.zone),
							answer: {
								answer: named.record.answer,
								answeredAt: named.transition.answeredAt,
								accepted: named.record.accepted,
								declined: named.record.declined,
								tasks: named.tasks,
							},
						});
				}
				const latest = plant.latest;
				if (!latest || latest.answer !== null || (input.transitionId && latest.id !== input.transitionId))
					return { status: "none" } satisfies z.output<typeof c.phaseOffer>;
				const transition = offerTransition(latest, plant.zone);
				const settled = new Set(plant.answered ?? []);
				const checklists = catalog.checklists
					.filter((k) => k.phase === latest.toPhase && !settled.has(k.key))
					.map((k) => preview(k, transition.anchorDate, plant.in_tasks));
				if (!checklists.length) return { status: "none" } satisfies z.output<typeof c.phaseOffer>;
				const wiki = await recommendForPhase(tx as Database, authority, { phase: latest.toPhase });
				return c.phaseOffer.parse({
					status: "open",
					transition,
					catalogVersion: catalog.version,
					checklists,
					recommendations:
						wiki.status === "ok"
							? wiki.value.articles.slice(0, 50).map((a) => ({ slug: a.slug, title: a.title, excerpt: a.excerpt }))
							: [],
				});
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
	entry: { kind: "create" | "offer_answer"; subjectType: string; subjectId: string; after: Record<string, unknown> },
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

async function lockOffer(tx: Tx, cmd: Command, transitionId: string, importer: boolean) {
	const r =
		await tx.execute(sql`SELECT ${transitionJson(sql`t`)} AS transition, ${answeredKeys(sql`t.plant_id`)} AS answered,
		${importer ? assigneeFacts(cmd.actor.plantId, [cmd.actor.accountId]) : sql`'[]'::jsonb`} AS importer,
		${stepsInTasks(sql`t.plant_id`)} AS in_tasks
	FROM phase_transition t WHERE t.id=${transitionId}::uuid AND t.plant_id=${cmd.actor.plantId}::uuid AND t.kind='movement'
	FOR UPDATE OF t`);
	const row = r.rows[0]
		? z
				.object({
					transition: transitionRow,
					answered: z.array(c.templateKey),
					importer: z.unknown(),
					in_tasks: stepKeys,
				})
				.parse(r.rows[0])
		: null;
	if (!row) deny("unavailable");
	if (row.transition.answer !== null) deny("offer_answered");
	if (!row.transition.latest) deny("conflict");
	return row;
}

export function templateWriter(reminders: TaskReminders, catalog: Catalog = CATALOG) {
	const remind = (tx: Tx, cmd: Command, rows: TaskRow[]) =>
		syncAll(
			reminders,
			tx,
			rows.map((r) => reminderChange(cmd.actor.plantId, null, r)),
		);
	async function answer(
		tx: Tx,
		cmd: Command,
		input: { transitionId: string; checklistKeys: readonly string[] | null },
	) {
		if (!administers(cmd.actor)) deny("unavailable");
		const offer = await lockOffer(tx, cmd, input.transitionId, input.checklistKeys !== null);
		const settled = new Set(offer.answered);
		const offered = catalog.checklists.filter((k) => k.phase === offer.transition.toPhase && !settled.has(k.key));
		const chosen = input.checklistKeys ?? [];
		if (chosen.some((key) => !offered.some((k) => k.key === key))) deny("invalid_input");
		const anchor = localDateAt(offer.transition.occurredAt, cmd.actor.zone);
		const assignees = input.checklistKeys ? checkAssignees(offer.importer, false) : [];
		const picked = offered.filter((k) => chosen.includes(k.key));
		const items = picked.flatMap((k) => k.items.map((i) => ({ k, i })));
		const missing = items.filter(({ i }) => !offer.in_tasks.has(i.key));
		const rows = missing.flatMap(({ k, i }) => taskRows(cmd, k, [i], anchor, assignees));
		const created = topLevel(rows);
		const at = new Date();
		const decided = {
			answer: chosen.length ? ("accepted" as const) : ("declined" as const),
			accepted: picked.map((k) => k.key),
			declined: offered.filter((k) => !chosen.includes(k.key)).map((k) => k.key),
		};
		cmd.writes
			.push(sql`UPDATE phase_transition SET offer_answer=${decided.answer}, answered_at=${at.toISOString()}::timestamptz
			WHERE plant_id=${cmd.actor.plantId}::uuid AND kind='movement' AND offer_answer IS NULL
			AND (occurred_at,id)<=(SELECT occurred_at,id FROM phase_transition WHERE id=${input.transitionId}::uuid)`);
		if (rows.length) cmd.writes.push(...insertTasks(cmd.actor.plantId, cmd.actor.accountId, rows));
		commandRow(cmd, {
			kind: "offer_answer",
			subjectType: "phase_transition",
			subjectId: input.transitionId,
			after: { ...decided, catalogVersion: catalog.version, taskIds: created.map((r) => r.id) },
		});
		auditCreated(cmd, rows);
		const asOf = now();
		return {
			value: c.offerAnswered.parse({
				receiptId: cmd.id,
				transitionId: input.transitionId,
				answer: {
					...decided,
					answeredAt: at.toISOString(),
					tasks: created.map((r) => ({ id: r.id, title: r.title })),
				},
				created: created.map((r) => itemOf(r, asOf)),
				skipped: items.length - missing.length,
			}),
			after: remind(tx, cmd, created),
		};
	}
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
		async acceptPhaseOffer(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.acceptPhaseOfferRequest, raw);
				return command(tx, context, "tasks.acceptPhaseOffer", input, async (cmd) => {
					if (input.input.catalogVersion !== catalog.version) deny("stale_catalog");
					return answer(tx, cmd, input.input);
				});
			});
		},
		async declinePhaseOffer(tx: Tx, context: TaskContext, raw: unknown) {
			return reply(tx, async () => {
				const input = parse(c.declinePhaseOfferRequest, raw);
				return command(tx, context, "tasks.declinePhaseOffer", input, async (cmd) =>
					answer(tx, cmd, { transitionId: input.input.transitionId, checklistKeys: null }),
				);
			});
		},
	};
}
