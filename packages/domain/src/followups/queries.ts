import { instant, revision, timeZone, type Instant } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/followups";
import * as tc from "@everyfield/contracts/tasks";
import { followUpOwner } from "@everyfield/contracts/tasks";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { displayTitle } from "../meetings/rows.ts";
import { meetingType } from "@everyfield/contracts/meetings";
import { assignedTo, sortPeople } from "../tasks/assignees.ts";
import { administers, parse, readerOf, type Tx } from "../tasks/core.ts";
import { dueOf, storedKind } from "../tasks/queries.ts";
import { originJson, originOf, outcomeEvidence } from "../tasks/origin.ts";
import { COMMITTED, eligibleOwner, ownerView } from "../tasks/owner.ts";
import { followUpTask, gated, KEPT_PERSON, now, OPEN, readAnswer, refuse } from "./core.ts";

const at = (d: Date) => instant.parse(d.toISOString());
const lastPageAtMost = (v: { page: number; limit: number }, total: number) =>
	Math.max(1, Math.min(v.page, Math.ceil(total / v.limit)));
const clampedOffset = (v: { page: number; limit: number }, matched: SQL) =>
	sql`(greatest(least(${v.page}::int, ceil((${matched})::numeric / ${v.limit}::int)::int), 1) - 1) * ${v.limit}::int`;
const pageOf = (v: { page: number; limit: number }, total: number) => ({
	total,
	page: v.page,
	next: v.page * v.limit < total ? v.page + 1 : null,
});
function reader(authority: RequestActor, admin = false) {
	const viewer = readerOf(authority);
	if (admin && !administers(viewer)) refuse("unavailable");
	return viewer;
}
const duties = (plant: SQL, where: SQL = sql`true`, people: SQL = KEPT_PERSON) => sql`SELECT d.*,
	(SELECT coalesce(array_agg((o->>'accountId')::uuid),'{}') FROM jsonb_array_elements(d.owners) o) AS assignee_ids,
	(SELECT coalesce(array_agg((o->>'accountId')::uuid),'{}') FROM jsonb_array_elements(d.owners) o
		WHERE (o->>'eligible')='true') AS owner_ids FROM (SELECT t.id, t.revision::text AS revision,
	t.title, t.status, t.due_kind, t.due_date::text AS due_date, t.due_time::text AS due_time, t.timezone, t.due_at,
	t.obligation_id, t.person_id, p.display_name AS person_label, p.state='retired' AS person_retired,
	pl.timezone AS plant_zone,
	(SELECT coalesce(jsonb_agg(${ownerView(sql`a.account_id`, sql`t.plant_id`)}),'[]'::jsonb) FROM task_assignee a
		WHERE a.task_id=t.id) AS owners, ${originJson(sql`t`)} AS origin,
	coalesce(t.due_at, ((t.due_date + 1)::timestamp AT TIME ZONE pl.timezone)) AS due_key,
	(SELECT x.outcome FROM contact_outcome x WHERE x.task_id=t.id AND x.plant_id=t.plant_id AND x.voided_at IS NULL
		ORDER BY x.occurred_at DESC, x.recorded_at DESC, x.id DESC LIMIT 1) AS last_outcome,
	(SELECT jsonb_build_object('at', x.occurred_at, 'by', (SELECT i.display_name FROM audit_event a
		CROSS JOIN LATERAL seat_identity(a.actor_id) i WHERE a.tenant_id=x.plant_id AND a.subject_id=x.id
		ORDER BY a.occurred_at, a.id LIMIT 1)) FROM contact_outcome x WHERE x.plant_id=t.plant_id AND x.person_id=t.person_id
		AND x.voided_at IS NULL AND x.outcome='contacted' AND x.recorded_at>=t.created_at
		ORDER BY x.occurred_at DESC, x.id DESC LIMIT 1) AS contacted
	FROM task t JOIN plant pl ON pl.id=t.plant_id
	JOIN person p ON p.id=t.person_id AND p.tenant_id=t.plant_id AND p.state IN ${people}
	WHERE t.plant_id=${plant} AND ${followUpTask(sql`t`)} AND t.status IN ${OPEN} AND ${where}) d`;
const NETWORK_OBSERVED_PERSON = sql`('live')`;
export const overdueFollowUpsJson = (plant: SQL) => sql`(SELECT CASE WHEN EXISTS(SELECT FROM task t
	JOIN person p ON p.id=t.person_id AND p.tenant_id=t.plant_id AND p.state IN ${NETWORK_OBSERVED_PERSON}
	WHERE t.plant_id=${plant} AND ${followUpTask(sql`t`)}) THEN json_build_object('overdue', count(*)::int,
	'unowned', (count(*) FILTER (WHERE cardinality(d.owner_ids)=0))::int) END FROM (${duties(plant, sql`true`, NETWORK_OBSERVED_PERSON)}) d
	WHERE CASE d.due_kind WHEN 'timed' THEN clock_timestamp() > d.due_at
		WHEN 'date_only' THEN clock_timestamp() >= d.due_key ELSE false END)`;
const dutyJson = (d: SQL) => sql`to_jsonb(${d})`;
const dutyOrder = (d: SQL) => sql`${d}.due_key NULLS LAST, ${d}.id`;
const formerTally = sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('accountId',x.id,'displayName',
	coalesce(x.name,''),'open',x.n) ORDER BY lower(x.name), x.id),'[]') FROM (SELECT u.id,
	(SELECT display_name FROM seat_identity(u.id)) AS name, count(*)::int AS n FROM duty d
	CROSS JOIN LATERAL (SELECT (o->>'accountId')::uuid AS id FROM jsonb_array_elements(d.owners) o
		WHERE (o->>'eligible')='false') u GROUP BY u.id) x)`;
const ownerTally = sql`(SELECT coalesce(jsonb_agg(jsonb_build_object('accountId',x.id,'displayName',
	coalesce(x.name,''),'open',x.n) ORDER BY lower(x.name), x.id),'[]') FROM (SELECT u.id,
	(SELECT display_name FROM seat_identity(u.id)) AS name, count(*)::int AS n FROM duty d
	CROSS JOIN LATERAL unnest(d.owner_ids) u(id) GROUP BY u.id) x)`;
const dutyRow = z.object({
	id: z.uuid(),
	revision,
	title: z.string(),
	status: tc.taskStatus,
	due_kind: z.enum(["undated", "date_only", "timed"]),
	due_date: z.string().nullable(),
	due_time: z.string().nullable(),
	timezone: z.string().nullable(),
	due_at: z.coerce.date().nullable(),
	obligation_id: z.uuid().nullable(),
	person_id: z.uuid(),
	person_label: z.string(),
	person_retired: z.boolean(),
	plant_zone: timeZone,
	owners: z.array(followUpOwner),
	origin: z.unknown(),
	last_outcome: c.outcome.nullable(),
	contacted: z.object({ at: z.coerce.date(), by: z.string().nullable() }).nullable(),
});
function dutyOf(raw: unknown, asOf: Instant) {
	const d = dutyRow.parse(raw);
	const due = dueOf(d);
	return {
		taskId: d.id,
		revision: d.revision,
		title: d.title,
		status: d.status,
		due,
		overdue: due.kind === "undated" ? null : tc.overdueAt(due, d.plant_zone, asOf),
		obligationId: d.obligation_id,
		person: { id: d.person_id, label: d.person_label, retired: d.person_retired },
		owners: sortPeople(d.owners),
		origin: originOf(d.origin),
		lastOutcome: d.last_outcome,
		contacted: d.contacted ? { at: at(d.contacted.at), by: d.contacted.by } : null,
	};
}
const tallyRow = z.array(z.object({ accountId: z.uuid(), displayName: z.string(), open: z.int() }));

const historyRow = z.object({
	id: z.uuid(),
	revision,
	person_id: z.uuid(),
	outcome: c.outcome,
	occurred_at: z.coerce.date(),
	recorded_at: z.coerce.date(),
	contact_channel: c.channel.nullable(),
	notes: z.string().nullable(),
	completes_task: z.boolean(),
	task_id: z.uuid().nullable(),
	obligation_id: z.uuid().nullable(),
	meeting_id: z.uuid().nullable(),
	supersedes_id: z.uuid().nullable(),
	voided_at: z.coerce.date().nullable(),
	also: z.array(z.object({ task_id: z.uuid(), origin: z.unknown() })),
	corrected: z.boolean(),
	created: z
		.object({ actor_id: z.uuid().nullable(), name: z.string().nullable(), reason: z.string().nullable() })
		.nullable(),
	ended: z
		.object({ actor_id: z.uuid().nullable(), name: z.string().nullable(), reason: z.string().nullable() })
		.nullable(),
	corrects_reason: z.string().nullable(),
});
const actorOf = (a: { actor_id: string | null; name: string | null } | null) =>
	a?.actor_id
		? { kind: "account" as const, accountId: a.actor_id, displayName: a.name }
		: { kind: "former_account" as const };
const event = (row: SQL, where: SQL, order: SQL) => sql`(SELECT jsonb_build_object('actor_id',a.actor_id,'name',
	(SELECT display_name FROM seat_identity(a.actor_id)),'reason',a.reason) FROM audit_event a
	WHERE a.tenant_id=${row}.plant_id AND a.subject_id=${row}.id AND ${where} ORDER BY ${order} LIMIT 1)`;

const obligationRow = z.object({
	id: z.uuid(),
	kind: storedKind,
	meeting_id: z.uuid(),
	meeting_title: z.string().nullable(),
	meeting_type: meetingType,
	vision_number: z.int().nullable(),
	person_id: z.uuid().nullable(),
	person_label: z.string().nullable(),
	origin_at: z.coerce.date(),
	origin_date: z.string(),
	timezone: z.string(),
	due_date: z.string(),
	waived_at: z.coerce.date().nullable(),
	waiver_reason: z.string().nullable(),
	state: c.obligationState,
	task_id: z.uuid().nullable(),
	task_revision: revision.nullable(),
	task_status: tc.taskStatus.nullable(),
	task_deleted: z.boolean().nullable(),
	owners: z.array(followUpOwner),
	completion: z.object({ id: z.uuid(), outcome: c.outcome, at: z.coerce.date() }).nullable(),
	contacted: z.boolean(),
	total: z.coerce.number().int(),
});

export const followUpReader = {
	async listContactHistory(tx: Tx, authority: RequestActor, raw: unknown) {
		return readAnswer(async () => {
			const viewer = reader(authority),
				v = parse(c.listContactHistoryRequest, raw);
			const plant = sql`${viewer.plantId}::uuid`,
				person = sql`${v.personId}::uuid`;
			const onTask = (x: SQL) =>
				v.taskId ? sql`AND (${x}.task_id=${v.taskId}::uuid OR ${v.taskId}::uuid=ANY(${x}.also_task_ids))` : sql``;
			const found = await gated(
				tx,
				viewer,
				sql`SELECT 0::bigint AS ord, NULL::jsonb AS item,
					(SELECT max(x.occurred_at) FROM contact_outcome x WHERE x.plant_id=${plant} AND x.person_id=${person}
						AND x.voided_at IS NULL AND x.outcome='contacted') AS last_contact,
					(SELECT count(*)::int FROM contact_outcome x WHERE x.plant_id=${plant} AND x.person_id=${person}
						${onTask(sql`x`)}) AS total
				FROM person p WHERE p.id=${person} AND p.tenant_id=${plant} AND p.plant_id IS NOT NULL
				UNION ALL (SELECT row_number() OVER (ORDER BY o.occurred_at DESC, o.recorded_at DESC, o.id DESC),
					to_jsonb(o) || jsonb_build_object('revision', o.revision::text,
						'corrected', EXISTS(SELECT FROM contact_outcome n WHERE n.supersedes_id=o.id AND n.plant_id=o.plant_id),
						'created', ${event(sql`o`, sql`true`, sql`a.occurred_at, a.id`)},
						'ended', CASE WHEN o.voided_at IS NOT NULL THEN ${event(sql`o`, sql`a.kind IN ('supersede','remove')`, sql`a.occurred_at DESC, a.id DESC`)} END,
						'corrects_reason', CASE WHEN o.supersedes_id IS NOT NULL THEN ${event(sql`o`, sql`true`, sql`a.occurred_at, a.id`)}->>'reason' END,
						'also', (SELECT coalesce(jsonb_agg(jsonb_build_object('task_id', k.id, 'origin', ${originJson(sql`k`)})
							ORDER BY k.created_at, k.id),'[]') FROM task k WHERE k.plant_id=o.plant_id AND k.id=ANY(o.also_task_ids))),
					NULL, NULL
				FROM contact_outcome o WHERE o.plant_id=${plant} AND o.person_id=${person} ${onTask(sql`o`)}
				ORDER BY 1 LIMIT ${v.limit} OFFSET ${(v.page - 1) * v.limit})`,
			);
			const [head, ...rows] = found;
			if (!head || Number(head.ord) !== 0) refuse("unavailable");
			const total = z.int().parse(head.total);
			const last = z.coerce.date().nullable().parse(head.last_contact);
			return c.contactHistory.parse({
				personId: v.personId,
				lastConfirmedContactAt: last ? at(last) : null,
				items: rows.map((raw) => {
					const r = historyRow.parse(raw.item);
					const state = r.voided_at ? (r.corrected ? "corrected" : "voided") : "effective";
					return {
						id: r.id,
						revision: r.revision,
						personId: r.person_id,
						outcome: r.outcome,
						occurredAt: at(r.occurred_at),
						recordedAt: at(r.recorded_at),
						channel: r.contact_channel,
						notes: r.notes,
						completedTask: r.completes_task,
						taskId: r.task_id,
						alsoFinished: r.also.map((a) => ({ taskId: a.task_id, origin: originOf(a.origin) })),
						obligationId: r.obligation_id,
						meetingId: r.meeting_id,
						actor: actorOf(r.created),
						state,
						corrects: r.supersedes_id ? { id: r.supersedes_id, reason: r.corrects_reason } : null,
						voided: r.voided_at
							? { at: at(r.voided_at), actor: actorOf(r.ended), reason: r.ended?.reason ?? null }
							: null,
						contact: state === "effective" && r.outcome === "contacted",
					};
				}),
				...pageOf(v, total),
				completeness: "complete",
			});
		});
	},
	async readObligations(tx: Tx, authority: RequestActor, raw: unknown) {
		return readAnswer(async () => {
			const viewer = reader(authority),
				v = parse(c.readObligationsRequest, raw);
			const asOf = v.asOf ?? now();
			const evidence = outcomeEvidence(sql`x`, sql`o`);
			const filters = [
				v.personId ? sql`o.person_id=${v.personId}::uuid` : null,
				v.meetingId ? sql`o.meeting_id=${v.meetingId}::uuid` : null,
				v.state === "any" ? sql`o.superseded_at IS NULL` : null,
			].filter((f) => f !== null);
			const found = await gated(
				tx,
				viewer,
				sql`SELECT q.*, count(*) OVER () AS total, row_number() OVER (ORDER BY q.origin_at DESC, q.id) AS ord FROM (
					SELECT o.id, o.kind, o.meeting_id, m.title AS meeting_title, m.type AS meeting_type, m.vision_number,
						o.person_id, p.display_name AS person_label, o.origin_at, o.origin_date::text AS origin_date, o.timezone,
						o.due_date::text AS due_date, o.waived_at, o.waiver_reason,
						CASE WHEN o.superseded_at IS NOT NULL THEN 'superseded'
							WHEN o.waived_at IS NOT NULL OR (t.deleted_at IS NULL AND t.status='no_longer_needed') THEN 'no_longer_needed'
							WHEN t.deleted_at IS NULL AND t.status='complete' THEN 'complete' ELSE 'open' END AS state,
						t.id AS task_id, t.revision::text AS task_revision, t.status AS task_status,
						t.deleted_at IS NOT NULL AS task_deleted,
						CASE WHEN t.deleted_at IS NULL THEN (SELECT coalesce(jsonb_agg(CASE WHEN o.kind='follow_up'
							THEN ${ownerView(sql`a.account_id`, sql`o.plant_id`)}
							ELSE ${ownerView(sql`a.account_id`, sql`o.plant_id`, "seated")} END),'[]'::jsonb)
							FROM task_assignee a WHERE a.task_id=t.id) ELSE '[]'::jsonb END AS owners,
						(SELECT jsonb_build_object('id',x.id,'outcome',x.outcome,'at',x.occurred_at) FROM contact_outcome x
							WHERE x.plant_id=o.plant_id AND ${evidence} AND x.voided_at IS NULL AND x.completes_task
							ORDER BY x.occurred_at, x.id LIMIT 1) AS completion,
						EXISTS(SELECT FROM contact_outcome x WHERE x.plant_id=o.plant_id AND ${evidence}
							AND x.voided_at IS NULL AND x.outcome='contacted') AS contacted
					FROM obligation o JOIN meeting m ON m.id=o.meeting_id AND m.plant_id=o.plant_id
					LEFT JOIN person p ON p.id=o.person_id AND p.tenant_id=o.plant_id
					LEFT JOIN LATERAL (SELECT k.* FROM task k WHERE k.obligation_id=o.id AND k.plant_id=o.plant_id
						ORDER BY k.deleted_at NULLS FIRST, k.created_at DESC LIMIT 1) t ON true
					WHERE o.plant_id=${viewer.plantId}::uuid ${filters.length ? sql`AND ${sql.join(filters, sql` AND `)}` : sql``}) q
				${v.state === "any" ? sql`` : sql`WHERE q.state=${v.state}`}
				ORDER BY q.origin_at DESC, q.id LIMIT ${v.limit} OFFSET ${(v.page - 1) * v.limit}`,
			);
			const rows = z.array(obligationRow).parse(found);
			const total = rows[0]?.total ?? 0;
			return c.obligationPage.parse({
				asOf,
				items: rows.map((r) => {
					const completion =
						r.state === "complete" && r.completion
							? { outcomeId: r.completion.id, outcome: r.completion.outcome, occurredAt: at(r.completion.at) }
							: null;
					const originAt = at(r.origin_at);
					return {
						id: r.id,
						kind: r.kind,
						meeting: {
							id: r.meeting_id,
							label: displayTitle({ title: r.meeting_title, type: r.meeting_type, vision_number: r.vision_number }),
						},
						person: r.person_id ? { id: r.person_id, label: r.person_label ?? "" } : null,
						origin: { at: originAt, date: r.origin_date, zone: r.timezone },
						dueDate: r.due_date,
						state: r.state,
						waiver: r.waived_at ? { at: at(r.waived_at), reason: r.waiver_reason } : null,
						task: r.task_id
							? { id: r.task_id, revision: r.task_revision, status: r.task_status, deleted: r.task_deleted }
							: null,
						owners: sortPeople(r.owners),
						completion,
						contacted: r.contacted,
						measurement:
							r.kind === "first_vision_follow_up"
								? c.measure({ originAt, state: r.state, completion: completion?.occurredAt ?? null }, asOf)
								: null,
					};
				}),
				...pageOf(v, total),
				completeness: "complete",
			});
		});
	},
	async followUpCoverage(tx: Tx, authority: RequestActor, raw: unknown) {
		return readAnswer(async () => {
			const viewer = reader(authority, true),
				v = parse(c.followUpCoverageRequest, raw);
			const asOf = v.asOf ?? now();
			const plant = sql`${viewer.plantId}::uuid`;
			const onePerson = (column: SQL) => (v.personId ? sql`${column}=${v.personId}::uuid` : sql`true`);
			const found = await gated(
				tx,
				viewer,
				sql`WITH duty AS MATERIALIZED (${duties(sql`${viewer.plantId}::uuid`, onePerson(sql`t.person_id`))}),
				people AS MATERIALIZED (SELECT p.id, p.display_name, p.stage, p.state='retired' AS retired,
					CASE WHEN NOT EXISTS(SELECT FROM duty d WHERE d.person_id=p.id) THEN 'uncovered'
						WHEN EXISTS(SELECT FROM duty d WHERE d.person_id=p.id AND cardinality(d.owner_ids)=0) THEN 'needs_owner'
						ELSE 'owned' END AS coverage
					FROM person p WHERE p.tenant_id=${plant} AND p.plant_id IS NOT NULL
					AND (p.state='live' OR (p.state='retired' AND EXISTS(SELECT FROM duty d WHERE d.person_id=p.id)))
					AND ${onePerson(sql`p.id`)}
					${
						v.guestGaps
							? sql`AND EXISTS (SELECT FROM participation g JOIN meeting m ON m.id=g.meeting_id
						WHERE g.plant_id=${plant} AND m.plant_id=${plant} AND g.person_id=p.id
						AND m.retired_at IS NULL AND m.status='completed' AND g.removed_at IS NULL
						AND g.presence='attended' AND NOT g.roster_member AND g.classification IS DISTINCT FROM 'core_group')
					AND NOT EXISTS (SELECT FROM duty d WHERE d.person_id=p.id AND cardinality(d.owner_ids)>0)`
							: sql``
					}
					AND (p.stage IS NULL OR p.stage NOT IN ${COMMITTED} OR EXISTS(SELECT FROM duty d WHERE d.person_id=p.id))),
				matched AS MATERIALIZED (SELECT * FROM people ${v.coverage === "any" ? sql`` : sql`WHERE coverage=${v.coverage}`})
				SELECT 0::bigint AS ord, NULL::uuid AS id, NULL::text AS label, NULL::text AS stage, NULL::boolean AS retired,
					NULL::text AS coverage,
					NULL::jsonb AS duties, (SELECT count(*)::int FROM matched) AS total,
					(SELECT count(*)::int FROM people WHERE coverage='uncovered') AS uncovered,
					(SELECT count(*)::int FROM duty WHERE cardinality(owner_ids)=0) AS needs_owner, ${ownerTally} AS owners,
					${formerTally} AS former
				UNION ALL (SELECT row_number() OVER (ORDER BY array_position(ARRAY['needs_owner','uncovered','owned'], m.coverage),
					lower(m.display_name), m.id), m.id, m.display_name, m.stage, m.retired, m.coverage,
					(SELECT coalesce(jsonb_agg(${dutyJson(sql`d`)} ORDER BY ${dutyOrder(sql`d`)}),'[]') FROM
						(SELECT * FROM duty d WHERE d.person_id=m.id ORDER BY ${dutyOrder(sql`d`)} LIMIT 20) d),
					NULL, NULL, NULL, NULL, NULL
				FROM matched m ORDER BY 1 LIMIT ${v.limit} OFFSET ${clampedOffset(v, sql`SELECT count(*) FROM matched`)})`,
				true,
			);
			const [head, ...rows] = found;
			const totals = z
				.object({ total: z.int(), uncovered: z.int(), needs_owner: z.int(), owners: tallyRow, former: tallyRow })
				.parse(head);
			return c.followUpCoverage.parse({
				items: rows.map((r) => {
					const row = z
						.object({
							id: z.uuid(),
							label: z.string(),
							stage: z.string().nullable(),
							retired: z.boolean(),
							coverage: z.enum(["owned", "needs_owner", "uncovered"]),
							duties: z.array(z.unknown()),
						})
						.parse(r);
					return {
						person: { id: row.id, label: row.label, stage: row.stage, retired: row.retired },
						coverage: row.coverage,
						duties: row.duties.map((d) => dutyOf(d, asOf)),
					};
				}),
				owners: totals.owners,
				formerOwners: totals.former,
				needsOwner: totals.needs_owner,
				uncovered: totals.uncovered,
				...pageOf({ ...v, page: lastPageAtMost(v, totals.total) }, totals.total),
				completeness: "complete",
			});
		});
	},
	async listFollowUpOwners(tx: Tx, authority: RequestActor, raw: unknown) {
		return readAnswer(async () => {
			const viewer = reader(authority),
				v = parse(c.listFollowUpOwnersRequest, raw);
			const asOf = v.asOf ?? now();
			const person = v.personId ? sql`t.person_id=${v.personId}::uuid` : sql`true`;
			const owner =
				v.owner === undefined
					? sql`true`
					: v.owner === "needs_owner"
						? sql`cardinality(d.owner_ids)=0`
						: sql`${v.owner}::uuid=ANY(d.assignee_ids)`;
			const found = await gated(
				tx,
				viewer,
				sql`WITH duty AS MATERIALIZED (${duties(sql`${viewer.plantId}::uuid`, person)}),
				matched AS MATERIALIZED (SELECT * FROM duty d WHERE ${owner})
				SELECT 0::bigint AS ord, NULL::jsonb AS duty, (SELECT count(*)::int FROM matched) AS matched,
					(SELECT count(*)::int FROM duty WHERE cardinality(owner_ids)=0) AS unassigned, ${ownerTally} AS owners
				UNION ALL (SELECT row_number() OVER (ORDER BY ${dutyOrder(sql`d`)}), ${dutyJson(sql`d`)}, NULL, NULL, NULL
				FROM matched d ORDER BY 1 LIMIT ${v.limit} OFFSET ${clampedOffset(v, sql`SELECT count(*) FROM matched`)})`,
			);
			const [head, ...rows] = found;
			const totals = z.object({ matched: z.int(), unassigned: z.int(), owners: tallyRow }).parse(head);
			const page = lastPageAtMost(v, totals.matched);
			return c.followUpOwners.parse({
				items: rows.map((r) => dutyOf(r.duty, asOf)),
				owners: totals.owners,
				unassigned: totals.unassigned,
				matched: totals.matched,
				page,
				next: page * v.limit < totals.matched ? page + 1 : null,
				completeness: "complete",
			});
		});
	},
	async planHandoff(tx: Tx, authority: RequestActor, raw: unknown) {
		return readAnswer(async () => {
			const viewer = reader(authority, true),
				v = parse(c.planHandoffRequest, raw);
			const plant = sql`${viewer.plantId}::uuid`,
				from = sql`${v.fromAccountId}::uuid`;
			const found = await gated(
				tx,
				viewer,
				sql`WITH duty AS MATERIALIZED (${duties(sql`${viewer.plantId}::uuid`, assignedTo("t", from))})
				SELECT 0::bigint AS ord, NULL::jsonb AS duty,
					(SELECT display_name FROM seat_identity(${from})) AS name, ${eligibleOwner(from, plant)} AS eligible,
					EXISTS(SELECT FROM seat s WHERE s.account_id=${from} AND s.plant_id=${plant} AND s.role='owner'
						AND s.ended_at IS NULL) AS protected,
					(SELECT count(*)::int FROM duty) AS total,
					(SELECT coalesce(jsonb_agg(jsonb_build_object('accountId',r.account_id,'displayName',r.name)
						ORDER BY lower(r.name), r.account_id),'[]') FROM (SELECT s.account_id, i.display_name AS name FROM seat s
						CROSS JOIN LATERAL seat_identity(s.account_id) i WHERE s.plant_id=${plant} AND s.account_id<>${from}
						AND ${eligibleOwner(sql`s.account_id`, plant)} AND s.ended_at IS NULL LIMIT 500) r) AS recipients
				FROM (SELECT 1) seed WHERE EXISTS(SELECT FROM seat s WHERE s.account_id=${from} AND s.plant_id=${plant})
				UNION ALL (SELECT row_number() OVER (ORDER BY ${dutyOrder(sql`d`)}), ${dutyJson(sql`d`)}, NULL, NULL, NULL,
					NULL, NULL FROM duty d ORDER BY 1 LIMIT 1000)`,
				true,
			);
			const [head, ...rows] = found;
			if (!head || Number(head.ord) !== 0) refuse("unavailable");
			const plan = z
				.object({
					name: z.string().nullable(),
					eligible: z.boolean(),
					protected: z.boolean(),
					total: z.int(),
					recipients: z.array(z.object({ accountId: z.uuid(), displayName: z.string() })),
				})
				.parse(head);
			const asOf = now();
			return c.handoffPlan.parse({
				from: {
					accountId: v.fromAccountId,
					displayName: plan.name,
					eligible: plan.eligible,
					protectedOwner: plan.protected,
				},
				duties: rows.map((r) => dutyOf(r.duty, asOf)),
				total: plan.total,
				recipients: plan.recipients,
			});
		});
	},
};
