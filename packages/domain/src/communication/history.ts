import { randomUUID } from "node:crypto";
import { sql, type SQL } from "@everyfield/db/query";
import * as c from "@everyfield/contracts/communication";
import type { RequestActor } from "../access/session.ts";
import { communicationAccess } from "./access.ts";
import { addressAad, openText, type DeliveryKeys } from "./delivery.ts";
import { hasMailingAddressSql } from "./address.ts";
import { currentPersonJoin, lineageOf } from "../people/lineage.ts";
import { childSql, optedOutAtSql, routedIdsSql, routedNamesSql, routedSql } from "./audience.ts";
import {
	administers,
	command,
	deny,
	actorToken,
	parse,
	readerOf,
	type Command,
	type CommunicationContext,
	type Tx,
} from "./core.ts";
import { PeopleReadContext, missingEmailCount } from "../people/index.ts";
import { z } from "zod";

const one = (result: { rows: unknown[] }) => result.rows[0];
const asJson = (value: unknown) => (typeof value === "string" ? JSON.parse(value) : value);
const STAMP = 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"';

function requireAllowed(value: boolean) {
	if (value !== true) deny("access_denied");
}
function whenLive(live: SQL, query: SQL) {
	return sql`SELECT g.allowed, q.* FROM (SELECT ${live} AS allowed) g LEFT JOIN LATERAL (${query}) q ON g.allowed`;
}
function limitOf(value: unknown, fallback = 50) {
	const n = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
	if (!Number.isInteger(n) || n < 1) return fallback;
	return Math.min(n, 100);
}
function textOrNull(value: unknown) {
	if (typeof value !== "string") return null;
	const text = value.trim();
	return text ? text.slice(0, 200) : null;
}
function stateOrNull(value: unknown) {
	return typeof value === "string" && (c.hubStates as readonly string[]).includes(value) ? value : null;
}
function uuidOrNull(value: unknown) {
	return typeof value === "string" && z.uuid().safeParse(value).success ? value : null;
}
function channelIncludes(value: unknown) {
	if (value == null || value === "") return true;
	return typeof value === "string" && value.trim().toLowerCase() === "email";
}
function decodeCursor(value: unknown) {
	if (typeof value !== "string" || value.length < 1 || value.length > 200) return { epoch: null, id: null };
	let text = "";
	try {
		text = Buffer.from(value, "base64url").toString("utf8");
	} catch {
		return { epoch: null, id: null };
	}
	const cut = text.lastIndexOf("|");
	if (cut <= 0) return { epoch: null, id: null };
	const epoch = text.slice(0, cut);
	const id = text.slice(cut + 1);
	if (!/^\d+(\.\d+)?$/.test(epoch) || !z.uuid().safeParse(id).success) return { epoch: null, id: null };
	return { epoch, id };
}
function encodeCursor(epoch: string, id: string) {
	return Buffer.from(`${epoch}|${id}`).toString("base64url");
}
function stamp(column: SQL) {
	return sql`to_char(${column} AT TIME ZONE 'UTC', ${STAMP})`;
}
const heldMinor = sql`(m.state = 'scheduled' AND ${childSql(sql`m.tenant_id`, sql`m.recipient_person_id`)})`;
const heldRouted = sql`(${heldMinor} AND ${routedSql(sql`m.tenant_id`, sql`m.recipient_person_id`)})`;
const heldChild = sql`(${heldMinor} AND NOT ${routedSql(sql`m.tenant_id`, sql`m.recipient_person_id`)})`;
const childLeftOut = sql`(m.refusal = 'child' OR ${heldChild})`;
const guardianSent = sql`(m.refusal = 'guardian' OR ${heldRouted})`;
const statusSql = sql`CASE WHEN m.delivered_at IS NOT NULL THEN 'delivered' WHEN m.refusal = 'unsubscribed' THEN 'unsubscribed'
	WHEN ${guardianSent} THEN 'guardian' WHEN ${childLeftOut} THEN 'child' ELSE m.state END`;
const sentToSql = sql`CASE WHEN m.refusal = 'guardian' THEN (
		SELECT string_agg(gp.display_name, ', ' ORDER BY gp.display_name, gp.id) FROM mail gm
		JOIN person gp ON gp.id = gm.recipient_person_id AND gp.tenant_id = gm.tenant_id
		WHERE gm.tenant_id = m.tenant_id AND gm.id = ANY(m.guardian_mail_ids))
	WHEN ${heldRouted} THEN ${routedNamesSql(sql`m.tenant_id`, sql`m.recipient_person_id`)} END`;
function mailOn(plantId: string) {
	return sql`m.tenant_id = ${plantId}::uuid AND m.communication_id = c.id`;
}
const sentMail = sql`(m.sent_at IS NOT NULL OR m.delivered_at IS NOT NULL OR m.state = 'sent')`;
const sentTime = sql`min(coalesce(m.sent_at, m.delivered_at, CASE WHEN m.scheduled_at IS NULL THEN m.accepted_at END))`;
function hubState(plantId: string) {
	const on = mailOn(plantId);
	const any = (where: SQL) => sql`EXISTS (SELECT 1 FROM mail m WHERE ${on} AND ${where})`;
	return sql`CASE
		WHEN c.state = 'draft' THEN 'draft'
		WHEN ${any(sentMail)} THEN 'sent'
		WHEN ${any(sql`m.state = 'dispatched'`)} THEN 'sending'
		WHEN ${any(sql`true`)} AND NOT ${any(sql`m.refusal IS DISTINCT FROM 'unsubscribed'`)} THEN 'unsubscribed'
		WHEN ${any(sql`true`)} AND NOT ${any(sql`m.refusal IS NULL AND NOT ${heldChild}`)} AND NOT ${any(sql`m.refusal = 'guardian'`)} THEN 'child'
		WHEN ${any(sql`m.state = 'cancelled'`)} AND NOT ${any(sql`m.state NOT IN ('cancelled', 'refused', 'failed')`)} THEN 'cancelled'
		WHEN ${any(sql`m.cancel_requested_at IS NOT NULL AND m.state IN ('accepted', 'unknown')`)} THEN 'cancel_unconfirmed'
		WHEN ${any(sql`m.state = 'accepted' AND m.scheduled_at IS NOT NULL AND m.scheduled_at IS DISTINCT FROM c.scheduled_at`)} THEN 'time_unconfirmed'
		WHEN ${any(sql`m.state = 'scheduled' AND m.scheduled_at <= clock_timestamp()`)}
			AND NOT ${hasMailingAddressSql(sql`${plantId}::uuid`)} THEN 'held'
		WHEN ${any(sql`m.state = 'scheduled'`)} THEN 'scheduled'
		WHEN ${any(sql`m.state = 'accepted' AND m.scheduled_at IS NOT NULL`)} THEN 'scheduled'
		WHEN ${any(sql`m.state = 'accepted'`)} THEN 'sending'
		WHEN ${any(sql`m.state IN ('unknown', 'pending')`)} THEN 'unknown'
		WHEN ${any(sql`m.scheduled_at IS NOT NULL`)} THEN 'not_scheduled'
		WHEN ${any(sql`true`)} THEN 'failed'
		WHEN c.state = 'scheduled' THEN 'not_scheduled'
		ELSE 'unknown'
	END`;
}
function staleHeldSql(plantId: string) {
	return sql`(SELECT min(m.scheduled_at) FROM mail m WHERE ${mailOn(plantId)} AND m.state = 'accepted'
		AND m.scheduled_at IS NOT NULL AND m.scheduled_at IS DISTINCT FROM c.scheduled_at)`;
}
function shownTimeSql(plantId: string) {
	return stamp(sql`coalesce(${staleHeldSql(plantId)}, c.scheduled_at)`);
}
function reachableSql(plantId: string) {
	return sql`(SELECT count(*)::int FROM (
		SELECT p.id FROM mail m
		${currentPersonJoin(sql`m.recipient_person_id`, sql`m.tenant_id`)}
		WHERE ${mailOn(plantId)} AND p.state = 'live' AND p.email IS NOT NULL AND btrim(p.email) <> ''
			AND m.refusal IS NULL AND NOT ${heldMinor}
			AND NOT EXISTS (SELECT 1 FROM suppression s WHERE s.address_hash = m.address_hash AND s.cleared_at IS NULL)
		UNION
		SELECT routed.id FROM mail m
		CROSS JOIN LATERAL ${routedIdsSql(sql`m.tenant_id`, sql`m.recipient_person_id`)} routed
		WHERE ${mailOn(plantId)} AND ${heldMinor}
	) reached)`;
}
function sentAtSql(plantId: string) {
	return stamp(
		sql`(SELECT ${sentTime}
			FROM mail m WHERE ${mailOn(plantId)})`,
	);
}
function senderSql() {
	return sql`(SELECT p.display_name FROM person p WHERE p.linked_account_id = c.author_id AND p.tenant_id = c.plant_id AND p.state = 'live' ORDER BY p.id LIMIT 1)`;
}
function deliveredSql(plantId: string) {
	return sql`(SELECT count(*)::int FROM mail m WHERE ${mailOn(plantId)} AND m.delivered_at IS NOT NULL)`;
}

const rawItem = z.object({
	id: z.uuid(),
	subject: z.string().nullable(),
	meetingId: z.uuid().nullable(),
	createdAt: z.string(),
	epoch: z.string(),
	hubState: z.enum(c.hubStates),
	reachable: z.number().int(),
	delivered: z.number().int(),
	scheduledAt: z.string().nullable(),
	sentAt: z.string().nullable(),
	senderName: z.string().nullable(),
});
const rawPage = z.object({ asOf: z.string(), items: z.array(rawItem) });

function pageValue(limit: number, payload: z.infer<typeof rawPage>) {
	const extra = payload.items.length > limit;
	const kept = payload.items.slice(0, limit);
	const items = kept.map((row) => ({
		id: row.id,
		subject: row.subject,
		state: row.hubState,
		channel: "email" as const,
		meetingId: row.meetingId,
		createdAt: row.createdAt,
		countsAsSent: row.hubState === "sent",
		rate: row.reachable > 0 ? row.delivered / row.reachable : null,
		reachable: row.reachable,
		delivered: row.delivered,
		scheduledAt: row.scheduledAt,
		sentAt: row.sentAt,
		senderName: row.senderName,
	}));
	const reachable = items.reduce((sum, row) => sum + row.reachable, 0);
	const delivered = items.reduce((sum, row) => sum + row.delivered, 0);
	const last = kept.at(-1);
	return {
		items,
		nextCursor: extra && last ? encodeCursor(last.epoch, last.id) : null,
		visibleCount: items.length,
		asOf: payload.asOf,
		complete: !extra,
		limit,
		rate: reachable > 0 ? delivered / reachable : null,
		draftCountsAsSent: false as const,
		unknownCountsAsSent: false as const,
		foreignRows: [] as string[],
	};
}

function itemsJson(
	plantId: string,
	extra: SQL,
	limit: number,
	state: string | null,
	query: string | null,
	epoch: string | null,
	cursorId: string | null,
) {
	const stateSql = hubState(plantId);
	return sql`coalesce((
		SELECT jsonb_agg((to_jsonb(s) - 'sort_at') ORDER BY s.sort_at DESC, s.id DESC)
		FROM (
			SELECT * FROM (
				SELECT c.id, c.subject, c.meeting_id AS "meetingId",
					${stamp(sql`c.created_at`)} AS "createdAt",
					extract(epoch FROM c.created_at)::text AS epoch,
					c.created_at AS sort_at,
					${stateSql} AS "hubState",
					${reachableSql(plantId)} AS reachable,
					${deliveredSql(plantId)} AS delivered,
					${shownTimeSql(plantId)} AS "scheduledAt",
					${sentAtSql(plantId)} AS "sentAt",
					${senderSql()} AS "senderName"
				FROM communication c
				WHERE c.plant_id = ${plantId}::uuid
					AND ${extra}
					AND (${query}::text IS NULL OR position(lower(${query}) in lower(coalesce(c.subject, '') || ' ' || coalesce(c.body_text, ''))) > 0)
					AND (${epoch}::text IS NULL OR c.created_at < to_timestamp(${epoch}::numeric)
						OR (c.created_at = to_timestamp(${epoch}::numeric) AND c.id < ${cursorId}::uuid))
			) raw
			WHERE ${state}::text IS NULL OR raw."hubState" = ${state}
			ORDER BY raw.sort_at DESC, raw.id DESC
			LIMIT ${limit + 1}
		) s
	), '[]'::jsonb)`;
}

async function readPage(
	tx: Tx,
	authority: RequestActor,
	limit: number,
	cursor: { epoch: string | null; id: string | null },
	state: string | null,
	query: string | null,
	include: boolean,
	found: SQL,
	extra: SQL,
) {
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT ${found} AS found,
					CASE WHEN ${found} THEN jsonb_build_object(
						'asOf', ${stamp(sql`clock_timestamp()`)},
						'items', CASE WHEN ${include}::boolean THEN ${itemsJson(reader.plantId, extra, limit, state, query, cursor.epoch, cursor.id)} ELSE '[]'::jsonb END
					) ELSE NULL END AS payload`,
			),
		),
	) as { allowed: boolean; found: boolean | null; payload: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	return pageValue(limit, rawPage.parse(asJson(raw.payload)));
}

const namesOrReached = (plantId: string, personId: SQL) => {
	const lineage = lineageOf(personId, sql`${plantId}::uuid`);
	return sql`EXISTS (SELECT 1 FROM ${lineage} reached(id) WHERE jsonb_exists(c.audience->'personIds', reached.id::text))
		OR EXISTS (SELECT 1 FROM mail m WHERE ${mailOn(plantId)} AND m.recipient_person_id IN ${lineage})`;
};
export async function listHistory(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.historyQuery, request ?? {});
	const reader = readerOf(authority);
	const meetingId = uuidOrNull(input.meetingId);
	const personId = uuidOrNull(input.personId);
	const page = await readPage(
		tx,
		authority,
		limitOf(input.limit),
		decodeCursor(input.cursor),
		stateOrNull(input.state),
		textOrNull(input.query),
		channelIncludes(input.channel),
		sql`true`,
		sql`(${meetingId}::uuid IS NULL OR c.meeting_id = ${meetingId}::uuid)
			AND (${personId}::uuid IS NULL OR ${namesOrReached(reader.plantId, sql`${personId}::uuid`)})`,
	);
	return c.historyPage.parse(page);
}

export async function listForMeeting(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.meetingHistoryRequest, request);
	const plantId = readerOf(authority).plantId;
	const page = await readPage(
		tx,
		authority,
		limitOf(input.limit),
		decodeCursor(input.cursor),
		null,
		null,
		true,
		sql`EXISTS (SELECT 1 FROM meeting parent WHERE parent.id = ${input.meetingId}::uuid AND parent.plant_id = ${plantId}::uuid)`,
		sql`c.meeting_id = ${input.meetingId}::uuid`,
	);
	return c.meetingHistoryResult.parse({ ...page, meetingId: input.meetingId });
}

const contactRow = z.object({
	outcomeId: z.uuid(),
	outcome: z.enum(["contacted", "attempted_no_contact", "administrative_completion", "no_longer_needed"]),
	occurredAt: z.string(),
	voided: z.boolean(),
	taskId: z.uuid().nullable(),
});

export async function listForPerson(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.personHistoryRequest, request);
	const reader = readerOf(authority);
	const limit = limitOf(input.limit);
	const cursor = decodeCursor(input.cursor);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT
					EXISTS (SELECT 1 FROM person parent WHERE parent.id = ${input.personId}::uuid AND parent.tenant_id = ${reader.plantId}::uuid) AS found,
					CASE WHEN EXISTS (SELECT 1 FROM person parent WHERE parent.id = ${input.personId}::uuid AND parent.tenant_id = ${reader.plantId}::uuid)
					THEN jsonb_build_object(
						'asOf', ${stamp(sql`clock_timestamp()`)},
						'items', ${itemsJson(
							reader.plantId,
							sql`(${namesOrReached(reader.plantId, sql`${input.personId}::uuid`)})`,
							limit,
							null,
							null,
							cursor.epoch,
							cursor.id,
						)},
						'emailOptOutAt', CASE WHEN ${reader.role} <> 'member' THEN ${optedOutAtSql(sql`${reader.plantId}::uuid`, sql`${input.personId}::uuid`)} END,
						'emailOptOuts', CASE WHEN ${reader.role} <> 'member' THEN coalesce((
							SELECT jsonb_agg(jsonb_build_object(
								'optedOutAt', ${stamp(sql`o.opted_out_at`)}, 'undoneAt', ${stamp(sql`o.undone_at`)}
							) ORDER BY o.opted_out_at, o.id)
							FROM person_email_opt_out o
							WHERE o.plant_id = ${reader.plantId}::uuid AND (o.person_id = ${input.personId}::uuid OR o.person_id IN (
								SELECT q.id FROM person q WHERE q.merged_into_person_id = ${input.personId}::uuid AND q.tenant_id = ${reader.plantId}::uuid))
						), '[]'::jsonb) ELSE '[]'::jsonb END,
						'lastConfirmedContactAt', (
							SELECT ${stamp(sql`max(o.occurred_at)`)} FROM contact_outcome o
							WHERE o.plant_id = ${reader.plantId}::uuid AND o.person_id = ${input.personId}::uuid
								AND o.voided_at IS NULL AND o.outcome = 'contacted'
						),
						'contacts', coalesce((
							SELECT jsonb_agg(jsonb_build_object(
								'outcomeId', o.id, 'outcome', o.outcome, 'occurredAt', ${stamp(sql`o.occurred_at`)},
								'voided', o.voided_at IS NOT NULL, 'taskId', o.task_id
							) ORDER BY o.recorded_at DESC, o.id DESC)
							FROM contact_outcome o
							WHERE o.plant_id = ${reader.plantId}::uuid AND o.person_id = ${input.personId}::uuid
						), '[]'::jsonb)
					) ELSE NULL END AS payload`,
			),
		),
	) as { allowed: boolean; found: boolean | null; payload: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	const payload = z
		.object({
			asOf: z.string(),
			items: z.array(rawItem),
			lastConfirmedContactAt: z.string().nullable(),
			emailOptOutAt: z.string().nullable(),
			emailOptOuts: z.array(z.object({ optedOutAt: z.string(), undoneAt: z.string().nullable() })),
			contacts: z.array(contactRow),
		})
		.parse(asJson(raw.payload));
	return c.personHistoryResult.parse({
		...pageValue(limit, payload),
		personId: input.personId,
		lastConfirmedContactAt: payload.lastConfirmedContactAt,
		emailOptOutAt: payload.emailOptOutAt,
		emailOptOuts: payload.emailOptOuts,
		contacts: payload.contacts,
	});
}

const totalsShape = z.object({
	state: z.enum(c.hubStates),
	selected: z.number().int(),
	reachable: z.number().int(),
	attempted: z.number().int(),
	accepted: z.number().int(),
	sent: z.number().int(),
	delivered: z.number().int(),
	opened: z.number().int(),
	clicked: z.number().int(),
	bounced: z.number().int(),
	failed: z.number().int(),
	suppressed: z.number().int(),
	unsubscribed: z.number().int(),
	child: z.number().int(),
	guardian: z.number().int(),
	unknown: z.number().int(),
	cancelled: z.number().int(),
	cancelOpen: z.number().int(),
	asOf: z.string(),
	outcomes: z.array(z.enum(["accepted", "unknown", "rejected"])),
	sentForAll: z.boolean(),
});

const deliveryCounts = sql`
	count(*) FILTER (WHERE m.state = 'sent' OR m.sent_at IS NOT NULL)::int AS sent,
	count(*) FILTER (WHERE m.delivered_at IS NOT NULL)::int AS delivered,
	count(*) FILTER (WHERE m.opened_at IS NOT NULL)::int AS opened,
	count(*) FILTER (WHERE m.bounced_at IS NOT NULL)::int AS bounced`;
const rowCounts = z.record(z.string(), totalsShape.pick({ opened: true, delivered: true, bounced: true }));
const visibleCounts = (
	visible: string[],
) => sql`coalesce(jsonb_object_agg(id, jsonb_build_object('opened', opened, 'delivered', delivered, 'bounced', bounced))
	FILTER (WHERE id = ANY(${sql.param(visible)}::uuid[])), '{}'::jsonb)`;

export async function readHistoryRows(tx: Tx, authority: RequestActor, visible: string[]) {
	const reader = readerOf(authority);
	const plant = reader.plantId;
	const result = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT ${visibleCounts(visible)} AS payload FROM (
					SELECT c.id, ${deliveryCounts}
					FROM communication c JOIN mail m ON ${mailOn(plant)}
					WHERE c.plant_id = ${plant}::uuid AND c.id = ANY(${sql.param(visible)}::uuid[]) AND c.state <> 'draft'
					GROUP BY c.id HAVING bool_or(${sentMail}) AND ${sentTime} IS NOT NULL
				) totals`,
			),
		),
	) as { allowed: boolean; payload: unknown };
	requireAllowed(result.allowed);
	return rowCounts.parse(asJson(result.payload));
}

const summaryShape = z.object({
	messages: z.number(),
	sent: z.number(),
	delivered: z.number(),
	reachable: z.number(),
	opened: z.number(),
	bounced: z.number(),
	previousOpened: z.number(),
	previousDelivered: z.number(),
	audience: z.number(),
	missing: z.number().nullable(),
	latest: z.object({ id: z.string(), subject: z.string().nullable(), sentAt: z.string() }).nullable(),
	rows: rowCounts,
});

export async function readHistoryMetrics(tx: Tx, authority: RequestActor, asOf: string, visible: string[]) {
	const reader = readerOf(authority);
	const plant = reader.plantId;
	const result = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`
				WITH sends AS (
					SELECT c.id, c.subject, date_trunc('milliseconds', ${sentTime}) AS at
					FROM communication c JOIN mail m ON ${mailOn(plant)}
					WHERE c.plant_id = ${plant}::uuid AND c.state <> 'draft'
					GROUP BY c.id HAVING bool_or(${sentMail}) AND ${sentTime} IS NOT NULL
				), periods AS (
					SELECT id, at >= ${asOf}::timestamptz - interval '720 hours' AS recent
					FROM sends WHERE at BETWEEN ${asOf}::timestamptz - interval '1440 hours' AND ${asOf}::timestamptz
				), totals AS (
					SELECT c.id, p.recent, ${deliveryCounts},
					CASE WHEN p.recent THEN ${reachableSql(plant)} END AS reachable
					FROM sends c LEFT JOIN periods p USING (id) JOIN mail m ON ${mailOn(plant)}
					WHERE p.recent IS NOT NULL OR c.id = ANY(${sql.param(visible)}::uuid[])
					GROUP BY c.id, p.recent
				)
				SELECT jsonb_build_object(
					'messages', count(*) FILTER (WHERE recent),
					'sent', coalesce(sum(sent) FILTER (WHERE recent), 0),
					'opened', coalesce(sum(opened) FILTER (WHERE recent), 0),
					'delivered', coalesce(sum(delivered) FILTER (WHERE recent), 0),
					'reachable', coalesce(sum(reachable), 0),
					'bounced', coalesce(sum(bounced) FILTER (WHERE recent), 0),
					'previousOpened', coalesce(sum(opened) FILTER (WHERE NOT recent), 0),
					'previousDelivered', coalesce(sum(delivered) FILTER (WHERE NOT recent), 0),
					'audience', (SELECT count(DISTINCT m.recipient_person_id) FROM periods c JOIN mail m ON ${mailOn(plant)} WHERE c.recent),
					'missing', ${missingEmailCount(new PeopleReadContext(authority))},
					'latest', (SELECT jsonb_build_object('id', id, 'subject', subject, 'sentAt', ${stamp(sql`at`)}) FROM sends ORDER BY at DESC, id DESC LIMIT 1),
					'rows', ${visibleCounts(visible)}
				) AS payload FROM totals`,
			),
		),
	) as { allowed: boolean; payload: unknown };
	requireAllowed(result.allowed);
	return summaryShape.parse(asJson(result.payload));
}

export async function getDeliveryTotals(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.deliveryTotalsRequest, request);
	const reader = readerOf(authority);
	const on = mailOn(reader.plantId);
	const word = sql`CASE
		WHEN m.bounced_at IS NOT NULL OR m.state IN ('refused', 'failed', 'cancelled') THEN 'rejected'
		WHEN m.state IN ('accepted', 'sent') OR m.delivered_at IS NOT NULL OR m.sent_at IS NOT NULL OR m.accepted_at IS NOT NULL THEN 'accepted'
		ELSE 'unknown'
	END`;
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT (c.id IS NOT NULL) AS found,
					CASE WHEN c.id IS NULL THEN NULL ELSE jsonb_build_object(
						'state', ${hubState(reader.plantId)},
						'selected', GREATEST(t.selected, jsonb_array_length(coalesce(c.audience->'personIds', '[]'::jsonb))),
						'reachable', CASE WHEN t.total > 0 THEN ${reachableSql(reader.plantId)}
							ELSE (SELECT count(*)::int FROM person p
								WHERE p.tenant_id = c.plant_id AND p.state = 'live' AND p.email IS NOT NULL AND btrim(p.email) <> ''
									AND jsonb_exists(c.audience->'personIds', p.id::text)) END,
						'attempted', t.attempted, 'accepted', t.accepted, 'sent', t.sent, 'delivered', t.delivered,
						'opened', t.opened, 'clicked', t.clicked, 'bounced', t.bounced, 'failed', t.failed,
						'unsubscribed', t.unsubscribed, 'child', t.child, 'guardian', t.guardian, 'suppressed', t.suppressed, 'unknown', t.unknown,
						'cancelled', t.cancelled, 'cancelOpen', t.cancel_open,
						'asOf', ${stamp(sql`clock_timestamp()`)},
						'outcomes', (SELECT coalesce(jsonb_agg(o.word ORDER BY o.ord), '[]'::jsonb)
							FROM (VALUES ('accepted', 1, t.word_accepted), ('unknown', 2, t.word_unknown), ('rejected', 3, t.word_rejected)) o(word, ord, n)
							WHERE o.n > 0),
						'sentForAll', t.total > 0 AND t.not_sent = 0
					) END AS payload
				FROM (SELECT 1) seed
				LEFT JOIN communication c ON c.id = ${input.communicationId}::uuid AND c.plant_id = ${reader.plantId}::uuid
				LEFT JOIN LATERAL (
					SELECT count(*)::int AS total,
						count(*) FILTER (WHERE NOT m.guardian_copy)::int AS selected,
						count(*) FILTER (WHERE m.state NOT IN ('pending', 'scheduled') AND m.refusal IS NULL)::int AS attempted,
						count(*) FILTER (WHERE m.bounced_at IS NULL AND m.state NOT IN ('refused', 'failed')
							AND (m.state IN ('accepted', 'sent') OR m.accepted_at IS NOT NULL))::int AS accepted,
						${deliveryCounts},
						count(*) FILTER (WHERE m.clicked_at IS NOT NULL)::int AS clicked,
						count(*) FILTER (WHERE m.state IN ('refused', 'failed') AND m.refusal IS NULL)::int AS failed,
						count(*) FILTER (WHERE m.refusal = 'unsubscribed')::int AS unsubscribed,
						count(*) FILTER (WHERE ${childLeftOut})::int AS child,
						count(*) FILTER (WHERE ${guardianSent})::int AS guardian,
						count(*) FILTER (WHERE ${childLeftOut} IS NOT TRUE AND ${guardianSent} IS NOT TRUE AND EXISTS (
							SELECT 1 FROM suppression s WHERE s.address_hash = m.address_hash AND s.cleared_at IS NULL))::int AS suppressed,
						count(*) FILTER (WHERE m.state IN ('unknown', 'dispatched')
							AND m.sent_at IS NULL AND m.delivered_at IS NULL AND m.accepted_at IS NULL)::int AS unknown,
						count(*) FILTER (WHERE m.state = 'cancelled')::int AS cancelled,
						count(*) FILTER (WHERE m.cancel_requested_at IS NOT NULL
							AND m.state IN ('accepted', 'unknown', 'dispatched'))::int AS cancel_open,
						count(*) FILTER (WHERE m.state <> 'sent' AND m.delivered_at IS NULL)::int AS not_sent,
						count(*) FILTER (WHERE m.state <> 'scheduled' AND m.refusal IS NULL AND ${word} = 'accepted')::int AS word_accepted,
						count(*) FILTER (WHERE m.state <> 'scheduled' AND m.refusal IS NULL AND ${word} = 'unknown')::int AS word_unknown,
						count(*) FILTER (WHERE m.state <> 'scheduled' AND m.refusal IS NULL AND ${word} = 'rejected')::int AS word_rejected
					FROM mail m WHERE ${on}
				) t ON c.id IS NOT NULL`,
			),
		),
	) as { allowed: boolean; found: boolean | null; payload: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	const totals = totalsShape.parse(asJson(raw.payload));
	return c.deliveryTotalsResult.parse({
		communicationId: input.communicationId,
		...totals,
		rate: totals.reachable > 0 ? totals.delivered / totals.reachable : null,
	});
}

const detailShape = z.object({
	id: z.uuid(),
	revision: z.string(),
	state: z.enum(c.communicationStates),
	subject: z.string().nullable(),
	bodyHtml: z.string().nullable(),
	bodyText: z.string().nullable(),
	meetingId: z.uuid().nullable(),
	scheduledAt: z.string().nullable(),
	requestedAt: z.string().nullable(),
	sentAt: z.string().nullable(),
	senderName: z.string().nullable(),
	recipients: z.array(
		z.object({
			personId: z.uuid().nullable(),
			mailId: z.uuid(),
			sealedAddress: z.string().nullable(),
			currentEmail: z.string().nullable(),
			deliveryStatus: z.string(),
			sentTo: z.string().nullable(),
			sentAt: z.string().nullable(),
			deliveredAt: z.string().nullable(),
			openedAt: z.string().nullable(),
			clickedAt: z.string().nullable(),
		}),
	),
});

export async function getDetail(tx: Tx, authority: RequestActor, request: unknown, keys?: DeliveryKeys) {
	const input = parse(c.recordRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT (c.id IS NOT NULL) AS found,
					CASE WHEN c.id IS NULL THEN NULL ELSE jsonb_build_object(
						'id', c.id, 'revision', c.revision::text, 'state', c.state, 'subject', c.subject,
						'bodyHtml', c.body_html, 'bodyText', c.body_text, 'meetingId', c.meeting_id,
						'scheduledAt', ${shownTimeSql(reader.plantId)},
						'requestedAt', CASE WHEN ${staleHeldSql(reader.plantId)} IS NULL THEN NULL ELSE ${stamp(sql`c.scheduled_at`)} END,
						'sentAt', ${sentAtSql(reader.plantId)}, 'senderName', ${senderSql()},
						'recipients', coalesce((
							SELECT jsonb_agg(jsonb_build_object(
								'personId', m.recipient_person_id, 'mailId', m.id,
								'sealedAddress', m.recipient_address_encrypted, 'currentEmail', p.email,
								'deliveryStatus', ${statusSql}, 'sentTo', ${sentToSql},
								'sentAt', ${stamp(sql`m.sent_at`)}, 'deliveredAt', ${stamp(sql`m.delivered_at`)},
								'openedAt', ${stamp(sql`m.opened_at`)}, 'clickedAt', ${stamp(sql`m.clicked_at`)}
							) ORDER BY m.created_at, m.id)
							FROM mail m
							LEFT JOIN person p ON p.id = m.recipient_person_id AND p.tenant_id = m.tenant_id
							WHERE m.tenant_id = c.plant_id AND m.communication_id = c.id
						), '[]'::jsonb)
					) END AS payload
				FROM (SELECT 1) seed
				LEFT JOIN communication c ON c.id = ${input.id}::uuid AND c.plant_id = ${reader.plantId}::uuid`,
			),
		),
	) as { allowed: boolean; found: boolean | null; payload: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	const row = detailShape.parse(asJson(raw.payload));
	const recipients = row.recipients.map((item) => ({
		personId: item.personId,
		deliveryAddress:
			keys && item.sealedAddress
				? openText(keys.encryptionKey, item.sealedAddress, addressAad(reader.plantId, item.mailId))
				: null,
		currentPersonAddress: item.currentEmail,
		deliveryStatus: item.deliveryStatus,
		sentTo: item.sentTo,
		sentAt: item.sentAt,
		deliveredAt: item.deliveredAt,
		openedAt: item.openedAt,
		clickedAt: item.clickedAt,
	}));
	const first = recipients[0];
	return c.detailResult.parse({
		communicationId: row.id,
		revision: row.revision,
		state: row.state,
		subject: row.subject,
		bodyHtml: row.bodyHtml,
		bodyText: row.bodyText,
		meetingId: row.meetingId,
		scheduledAt: row.scheduledAt,
		requestedAt: row.requestedAt,
		sentAt: row.sentAt,
		senderName: row.senderName,
		deliveryAddress: first?.deliveryAddress ?? null,
		currentPersonAddress: first?.currentPersonAddress ?? null,
		deliveryStatus: first?.deliveryStatus ?? null,
		recipients,
	});
}

export async function listHistoryRecipients(tx: Tx, authority: RequestActor, request: unknown, keys?: DeliveryKeys) {
	const input = parse(c.recipientHistoryRequest, request);
	const reader = readerOf(authority);
	const limit = limitOf(input.limit);
	const cursor = decodeCursor(input.cursor);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT
					EXISTS (SELECT 1 FROM communication c WHERE c.id = ${input.communicationId}::uuid AND c.plant_id = ${reader.plantId}::uuid) AS found,
					coalesce((
						SELECT jsonb_agg(to_jsonb(s) ORDER BY s.epoch, s."mailId")
						FROM (
							SELECT m.recipient_person_id AS "personId", p.display_name AS name, m.id AS "mailId",
								${statusSql} AS "deliveryStatus",
								m.recipient_address_encrypted AS sealed,
								extract(epoch FROM m.created_at)::text AS epoch
							FROM mail m
							LEFT JOIN person p ON p.id = m.recipient_person_id AND p.tenant_id = m.tenant_id
							WHERE m.tenant_id = ${reader.plantId}::uuid AND m.communication_id = ${input.communicationId}::uuid
								AND (${cursor.epoch}::text IS NULL OR m.created_at > to_timestamp(${cursor.epoch}::numeric)
									OR (m.created_at = to_timestamp(${cursor.epoch}::numeric) AND m.id > ${cursor.id}::uuid))
							ORDER BY m.created_at, m.id
							LIMIT ${limit + 1}
						) s
					), '[]'::jsonb) AS items`,
			),
		),
	) as { allowed: boolean; found: boolean | null; items: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	const rows = z
		.array(
			z.object({
				personId: z.uuid().nullable(),
				name: z.string().nullable(),
				mailId: z.uuid(),
				deliveryStatus: z.string(),
				sealed: z.string().nullable(),
				epoch: z.string(),
			}),
		)
		.parse(asJson(raw.items));
	const extra = rows.length > limit;
	const kept = rows.slice(0, limit);
	const last = kept.at(-1);
	return c.recipientHistoryResult.parse({
		communicationId: input.communicationId,
		items: kept.map((row) => ({
			personId: row.personId,
			name: row.name,
			deliveryStatus: row.deliveryStatus,
			deliveryAddress:
				keys && row.sealed ? openText(keys.encryptionKey, row.sealed, addressAad(reader.plantId, row.mailId)) : null,
		})),
		nextCursor: extra && last ? encodeCursor(last.epoch, last.mailId) : null,
		complete: !extra,
	});
}

export async function listMeetingTracking(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.meetingHistoryRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT
					EXISTS (SELECT 1 FROM meeting parent WHERE parent.id = ${input.meetingId}::uuid AND parent.plant_id = ${reader.plantId}::uuid) AS found,
					coalesce((
						SELECT jsonb_agg(jsonb_build_object('personId', t.id, 'name', t.display_name, 'deliveryStatus', t.status)
							ORDER BY t.display_name, t.id)
						FROM (
							SELECT DISTINCT ON (p.id) p.id, p.display_name,
								${statusSql} AS status
							FROM communication c
							JOIN mail m ON m.tenant_id = c.plant_id AND m.communication_id = c.id
							${currentPersonJoin(sql`m.recipient_person_id`, sql`m.tenant_id`)}
							WHERE c.plant_id = ${reader.plantId}::uuid AND c.meeting_id = ${input.meetingId}::uuid
							ORDER BY p.id, m.created_at DESC, m.id DESC
						) t
					), '[]'::jsonb) AS items`,
			),
		),
	) as { allowed: boolean; found: boolean | null; items: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	return c.meetingTrackingResult.parse({ meetingId: input.meetingId, items: asJson(raw.items), complete: true });
}

export async function getExecutionResult(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.executionRequest, request);
	const reader = readerOf(authority);
	const bucket = sql`CASE
		WHEN m.bounced_at IS NOT NULL OR m.state IN ('refused', 'failed', 'cancelled') THEN 'refused'
		WHEN m.state IN ('unknown', 'dispatched', 'pending') AND m.accepted_at IS NULL AND m.sent_at IS NULL AND m.delivered_at IS NULL THEN 'unknown'
		WHEN m.state IN ('accepted', 'sent') OR m.accepted_at IS NOT NULL OR m.sent_at IS NOT NULL OR m.delivered_at IS NOT NULL THEN 'accepted'
		ELSE 'unknown'
	END`;
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT (c.id IS NOT NULL) AS found,
					CASE WHEN c.id IS NULL THEN NULL ELSE jsonb_build_object(
						'accepted', (SELECT count(*)::int FROM mail m WHERE ${mailOn(reader.plantId)} AND ${bucket} = 'accepted'),
						'refused', (SELECT count(*)::int FROM mail m WHERE ${mailOn(reader.plantId)} AND ${bucket} = 'refused'),
						'unknown', (SELECT count(*)::int FROM mail m WHERE ${mailOn(reader.plantId)} AND ${bucket} = 'unknown')
					) END AS payload
				FROM (SELECT 1) seed
				LEFT JOIN communication c ON c.id = ${input.communicationId}::uuid AND c.plant_id = ${reader.plantId}::uuid`,
			),
		),
	) as { allowed: boolean; found: boolean | null; payload: unknown };
	requireAllowed(raw.allowed);
	if (raw.found !== true) deny("not_found");
	const counts = z
		.object({ accepted: z.number().int(), refused: z.number().int(), unknown: z.number().int() })
		.parse(asJson(raw.payload));
	const status =
		counts.accepted === 0 && counts.unknown === 0 && counts.refused > 0
			? "failed"
			: counts.accepted === 0 && counts.refused === 0
				? "unknown"
				: counts.refused === 0 && counts.unknown === 0
					? "accepted"
					: "partial";
	return c.executionResult.parse({ communicationId: input.communicationId, status, ...counts });
}

const resendPerson = z.object({
	id: z.uuid(),
	name: z.string(),
	reason: z.enum(c.resendExclusions).nullable(),
	eligibleAt: z.string().nullable(),
});
const resendLoad = z.object({
	communication: z
		.object({
			id: z.uuid(),
			subject: z.string().nullable(),
			body_html: z.string().nullable(),
			body_text: z.string().nullable(),
			meeting_id: z.uuid().nullable(),
		})
		.nullable(),
	people: z.array(resendPerson),
	confirmed: z.boolean(),
});

function resendDoc(plantId: string, communicationId: string, selection: string) {
	const sentAt = sql`coalesce(m.sent_at, m.delivered_at)`;
	const reason = sql`CASE
		WHEN p.state <> 'live' OR p.email IS NULL OR btrim(p.email) = '' THEN 'no_address'
		WHEN ${optedOutAtSql(sql`m.tenant_id`, sql`p.id`)} IS NOT NULL THEN 'opted_out'
		WHEN EXISTS (SELECT 1 FROM suppression s WHERE s.address_hash = m.address_hash AND s.cleared_at IS NULL) THEN 'suppressed'
		WHEN ${selection} = 'proven_failed' THEN CASE
			WHEN m.delivered_at IS NULL AND m.state <> 'unknown' AND (m.state IN ('refused', 'failed') OR m.bounced_at IS NOT NULL)
			THEN NULL ELSE 'not_failed' END
		WHEN m.opened_at IS NOT NULL OR m.clicked_at IS NOT NULL THEN 'opened'
		WHEN m.delivered_at IS NULL THEN 'not_delivered'
		WHEN ${sentAt} > clock_timestamp() - interval '24 hours' THEN 'too_soon'
	END`;
	return sql`jsonb_build_object(
		'communication', jsonb_build_object(
			'id', c.id, 'subject', c.subject, 'body_html', c.body_html, 'body_text', c.body_text, 'meeting_id', c.meeting_id
		),
		'confirmed', EXISTS (
			SELECT 1 FROM mail d
			WHERE d.tenant_id = c.plant_id AND d.communication_id = c.id AND d.delivered_at IS NOT NULL
		),
		'people', coalesce((
			SELECT jsonb_agg(jsonb_build_object('id', picked.id, 'name', picked.name, 'reason', picked.reason,
				'eligibleAt', CASE WHEN picked.reason = 'too_soon' THEN ${stamp(sql`(picked.sent_at + interval '24 hours')`)} END)
				ORDER BY picked.name, picked.id)
			FROM (
				SELECT DISTINCT ON (p.id) p.id, p.display_name AS name, ${reason} AS reason, ${sentAt} AS sent_at
				FROM mail m
				${currentPersonJoin(sql`m.recipient_person_id`, sql`m.tenant_id`)}
				WHERE m.tenant_id = c.plant_id AND m.communication_id = c.id
				ORDER BY p.id, m.created_at DESC
			) picked
		), '[]'::jsonb)
	)`;
}

async function loadResend(
	tx: Tx,
	live: SQL,
	plantId: string,
	communicationId: string,
	selection: string,
	lock: boolean,
) {
	const raw = one(
		await tx.execute(
			whenLive(
				live,
				sql`SELECT ${resendDoc(plantId, communicationId, selection)} AS doc
					FROM communication c
					WHERE c.id = ${communicationId}::uuid AND c.plant_id = ${plantId}::uuid
					${lock ? sql`FOR UPDATE OF c` : sql``}`,
			),
		),
	) as { allowed: boolean; doc: unknown };
	requireAllowed(raw.allowed);
	if (raw.doc == null) deny("not_found");
	const loaded = resendLoad.parse(asJson(raw.doc));
	if (!loaded.communication) deny("not_found");
	return loaded;
}

function eligibleOf(people: z.infer<typeof resendPerson>[]) {
	return people.filter((person) => person.reason === null);
}

export async function listResendCandidates(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.resendCandidatesRequest, request);
	const reader = readerOf(authority);
	const loaded = await loadResend(
		tx,
		communicationAccess(reader, reader.session, true),
		reader.plantId,
		input.communicationId,
		input.selection,
		false,
	);
	const eligible = eligibleOf(loaded.people);
	return c.resendCandidatesResult.parse({
		communicationId: input.communicationId,
		selection: input.selection,
		eligibleIds: eligible.map((person) => person.id),
		eligibleNames: eligible.map((person) => person.name),
		excluded: loaded.people.flatMap(({ name, reason, eligibleAt }) => (reason ? [{ name, reason, eligibleAt }] : [])),
		openTrackingIsCertain: false,
		confirmedDelivery: loaded.confirmed,
	});
}

function pushEvent(
	cmd: Command,
	event: {
		id?: string;
		action: string;
		kind: string;
		subjectId: string;
		subjectType: string;
		before: Record<string, unknown> | null;
		after: Record<string, unknown> | null;
		reason?: string | null;
	},
) {
	cmd.events.push({
		id: event.id ?? randomUUID(),
		tenant_id: cmd.actor.plantId,
		actor_id: cmd.actor.accountId,
		actor_token: actorToken(cmd.actor.plantId, cmd.actor.accountId),
		action: event.action,
		kind: event.kind,
		subject_type: event.subjectType,
		subject_id: event.subjectId,
		before_value: event.before,
		after_value: event.after,
		reason: event.reason ?? null,
		metadata: {},
	});
}

export async function executeResend(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.executeResendRequest, raw);
	return command(tx, context, "communication.executeResend", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const loaded = await loadResend(
			tx,
			communicationAccess(cmd.actor, context.session, true),
			cmd.actor.plantId,
			input.input.communicationId,
			input.input.selection,
			true,
		);
		const source = loaded.communication;
		if (!source) deny("not_found");
		const eligible = eligibleOf(loaded.people);
		if (eligible.length === 0) deny("invalid_subject");
		const id = randomUUID();
		const audience = { groups: [], teamIds: [], personIds: eligible.map((person) => person.id) };
		cmd.writes.push(
			sql`INSERT INTO communication (id, plant_id, author_id, revision, state, subject, body_html, body_text, template_source, meeting_id, audience)
				SELECT ${id}::uuid, ${cmd.actor.plantId}::uuid, ${cmd.actor.accountId}::uuid, 1, 'reviewed', ${source.subject},
					${source.body_html}, ${source.body_text}, ${`lineage:${source.id}`}, ${source.meeting_id}::uuid,
					${JSON.stringify(audience)}::jsonb
				WHERE ${communicationAccess(cmd.actor, context.session, true)}`,
		);
		pushEvent(cmd, {
			id: cmd.id,
			action: "communication.send_intended",
			kind: "resend",
			subjectType: "communication",
			subjectId: id,
			before: null,
			after: { state: "reviewed", template_source: `lineage:${source.id}`, audience },
		});
		return c.resendResult.parse({
			communicationId: id,
			newCommunications: 1,
			originalMutated: false,
			replayNewIntents: 0,
			openTrackingIsCertain: false,
			eligibleIds: audience.personIds,
			eligibleNames: eligible.map((person) => person.name),
		});
	});
}

const contactRead = z.object({
	found: z.boolean().nullable(),
	task_ok: z.boolean().nullable(),
	outcome_id: z.uuid().nullable(),
	outcome: z.string().nullable(),
	revision: z.string().nullable(),
	occurred_at: z.string().nullable(),
	db_now: z.string().nullable(),
	last_contact: z.string().nullable(),
});

export async function recordContactFromTask(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.recordContactFromTaskRequest, raw);
	return command(tx, context, "communication.recordContactFromTask", input, async (cmd) => {
		const rawRow = one(
			await tx.execute(
				whenLive(
					communicationAccess(cmd.actor, context.session, false),
					sql`SELECT (t.id IS NOT NULL) AS found,
						(t.id IS NOT NULL AND t.status = 'complete' AND t.person_id IS NOT NULL AND t.deleted_at IS NULL AND t.parent_id IS NULL) AS task_ok,
						o.id AS outcome_id, o.outcome, o.revision::text AS revision,
						${stamp(sql`o.occurred_at`)} AS occurred_at,
						${stamp(sql`clock_timestamp()`)} AS db_now,
						(
							SELECT ${stamp(sql`max(x.occurred_at)`)} FROM contact_outcome x
							WHERE t.person_id IS NOT NULL AND x.plant_id = t.plant_id AND x.person_id = t.person_id
								AND x.voided_at IS NULL AND x.outcome = 'contacted'
						) AS last_contact
					FROM (SELECT 1) seed
					LEFT JOIN task t ON t.id = ${input.input.taskId}::uuid AND t.plant_id = ${cmd.actor.plantId}::uuid
					LEFT JOIN LATERAL (
						SELECT o.id, o.outcome, o.revision, o.occurred_at
						FROM contact_outcome o
						WHERE o.task_id = t.id AND o.plant_id = t.plant_id AND o.voided_at IS NULL
						ORDER BY o.recorded_at DESC, o.id DESC
						LIMIT 1
					) o ON true`,
				),
			),
		) as { allowed: boolean } & Record<string, unknown>;
		requireAllowed(rawRow.allowed);
		const row = contactRead.parse(rawRow);
		if (row.found !== true) deny("not_found");
		if (row.task_ok !== true || row.outcome_id == null || row.outcome !== "contacted") deny("invalid_subject");
		if (!row.occurred_at || !row.db_now || row.occurred_at > row.db_now) deny("invalid_input");
		pushEvent(cmd, {
			id: cmd.id,
			action: "followup.recorded",
			kind: "outcome",
			subjectType: "contact_outcome",
			subjectId: row.outcome_id,
			before: null,
			after: { outcome: "contacted", occurred_at: row.occurred_at, task_id: input.input.taskId },
		});
		return c.recordContactResult.parse({
			projectionRevision: row.revision,
			outcomeId: row.outcome_id,
			outcome: "contacted",
			lastConfirmedContactAt: row.last_contact ?? row.occurred_at,
		});
	});
}

const correctionRead = z.object({
	id: z.uuid(),
	revision: z.string(),
	person_id: z.uuid(),
	task_id: z.uuid().nullable(),
	outcome: z.enum(["contacted", "attempted_no_contact", "administrative_completion", "no_longer_needed"]),
	occurred_at: z.string(),
	voided: z.boolean(),
	author_id: z.uuid().nullable(),
	actor_assigned: z.boolean().nullable(),
	task_live: z.boolean().nullable(),
	db_now: z.string(),
	others_contact: z.string().nullable(),
});

function laterContact(current: string | null, next: string | null) {
	return (
		[current, next]
			.filter((value): value is string => value != null)
			.sort()
			.at(-1) ?? null
	);
}

export async function correctContactLog(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.correctContactLogRequest, raw);
	return command(tx, context, "communication.correctContactLog", input, async (cmd) => {
		const rawRow = one(
			await tx.execute(
				whenLive(
					communicationAccess(cmd.actor, context.session, false),
					sql`SELECT o.id, o.revision::text AS revision, o.person_id, o.task_id, o.outcome,
						${stamp(sql`o.occurred_at`)} AS occurred_at,
						o.voided_at IS NOT NULL AS voided,
						(
							SELECT a.actor_id FROM audit_event a
							WHERE a.tenant_id = o.plant_id AND a.subject_id = o.id AND a.action = 'followup.recorded'
							ORDER BY a.occurred_at, a.id
							LIMIT 1
						) AS author_id,
						EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id = t.id AND ta.account_id = ${cmd.actor.accountId}::uuid) AS actor_assigned,
						(t.id IS NOT NULL AND t.deleted_at IS NULL AND t.parent_id IS NULL) AS task_live,
						${stamp(sql`clock_timestamp()`)} AS db_now,
						(
							SELECT ${stamp(sql`max(x.occurred_at)`)} FROM contact_outcome x
							WHERE x.plant_id = o.plant_id AND x.person_id = o.person_id AND x.voided_at IS NULL
								AND x.outcome = 'contacted' AND x.id <> o.id
						) AS others_contact
					FROM contact_outcome o
					LEFT JOIN task t ON t.id = o.task_id AND t.plant_id = o.plant_id
					WHERE o.id = ${input.input.outcomeId}::uuid AND o.plant_id = ${cmd.actor.plantId}::uuid
					FOR UPDATE OF o`,
				),
			),
		) as { allowed: boolean; id?: string | null };
		requireAllowed(rawRow.allowed);
		if (rawRow.id == null) deny("not_found");
		const old = correctionRead.parse(rawRow);
		const own =
			old.task_id !== null &&
			old.task_live === true &&
			old.actor_assigned === true &&
			old.author_id === cmd.actor.accountId;
		if (!administers(cmd.actor) && !own) deny("access_denied");
		if (old.voided || old.revision !== input.expectedRevision) deny("conflict");
		const nextOutcome = input.input.outcome;
		const occurred = nextOutcome === "contacted" ? input.input.occurredAt : old.occurred_at;
		if (!occurred) deny("invalid_input");
		if (nextOutcome === "contacted" && !input.input.occurredAt) deny("invalid_input");
		if (occurred > old.db_now) deny("invalid_input");
		const nextId = randomUUID();
		const plant = cmd.actor.plantId;
		cmd.writes.push(
			sql`UPDATE contact_outcome SET voided_at = ${old.db_now}::timestamptz, revision = revision + 1
				WHERE id = ${old.id}::uuid AND plant_id = ${plant}::uuid AND revision = ${old.revision}::bigint
					AND ${communicationAccess(cmd.actor, context.session, false)}`,
		);
		cmd.writes.push(
			sql`INSERT INTO contact_outcome (id, plant_id, person_id, task_id, outcome, occurred_at, recorded_at, supersedes_id, revision, completes_task)
				SELECT ${nextId}::uuid, ${plant}::uuid, ${old.person_id}::uuid, ${old.task_id}::uuid, ${nextOutcome},
					${occurred}::timestamptz, ${old.db_now}::timestamptz, ${old.id}::uuid, 1, false
				WHERE ${occurred}::timestamptz <= ${old.db_now}::timestamptz AND ${communicationAccess(cmd.actor, context.session, false)}`,
		);
		if (old.outcome === "contacted" || nextOutcome === "contacted") {
			cmd.writes.push(
				sql`UPDATE plant SET material_revision = material_revision + 1
					WHERE id = ${plant}::uuid AND ${communicationAccess(cmd.actor, context.session, false)}`,
			);
		}
		pushEvent(cmd, {
			id: cmd.id,
			action: "followup.corrected",
			kind: "correct",
			subjectType: "contact_outcome",
			subjectId: nextId,
			before: { outcome: old.outcome, occurred_at: old.occurred_at },
			after: { outcome: nextOutcome, occurred_at: occurred, supersedes_id: old.id },
			reason: input.input.reason,
		});
		pushEvent(cmd, {
			action: "followup.corrected",
			kind: "supersede",
			subjectType: "contact_outcome",
			subjectId: old.id,
			before: { voided_at: null },
			after: { voided_at: old.db_now },
			reason: input.input.reason,
		});
		return c.contactCorrectionResult.parse({
			executionId: cmd.id,
			status: "corrected",
			affected: 1,
			excluded: 0,
			results: [
				{ outcomeId: old.id, outcome: old.outcome, voided: true },
				{ outcomeId: nextId, outcome: nextOutcome, voided: false },
			],
			correction: { supersedesId: old.id, outcomeId: nextId, outcome: nextOutcome, occurredAt: occurred },
			correlationId: cmd.id,
			lastConfirmedContactAt: laterContact(old.others_contact, nextOutcome === "contacted" ? occurred : null),
		});
	});
}
