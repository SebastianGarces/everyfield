import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from "node:crypto";
import { sql, type SQL } from "@everyfield/db/query";
import type { Database, Transaction } from "@everyfield/db/client";
import type { ProviderKey } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/communication";
import {
	guardianNote,
	plainText,
	renderBody,
	renderEmailHtml,
	renderEmailText,
	renderTransactional,
	scheduleAccepted,
	usesRsvpLink,
	type MergeKey,
} from "@everyfield/contracts/communication";
import type { RequestActor } from "../access/session.ts";
import { logRefusal } from "../flags/index.ts";
import { communicationAccess } from "./access.ts";
import { churchAddressSql, churchMailingAddress, hasMailingAddressSql } from "./address.ts";
import {
	byGuardian,
	childSql,
	guardianRow,
	linksOf,
	optedOutAtSql,
	optedOutSinceSql,
	optedOutSql,
	personRow,
	reviewedParts,
	routeChildren,
	routedSql,
	storedAudiencePeople,
	usable,
	type BlockReason,
	type Guardian,
} from "./audience.ts";
import { z } from "zod";
import { administers, deny, hash, parse, readReply, readerOf } from "./core.ts";
import {
	meetingOpenSql,
	newRsvpToken,
	rsvpLink,
	rsvpTokenDigest,
	rsvpTokenIssue,
	type MintedRsvpToken,
} from "../meetings/tokens.ts";
import type { OptOutKeyRing } from "../notifications/opt-out.ts";
import { messagesOptOutToken } from "./opt-out.ts";

const CALL_TIMEOUT_MS = 10_000;

export type DeliveryKeys = {
	encryptionKey: Uint8Array;
	addressKey: Uint8Array;
	from: string;
	origin: string;
	optOutKeys?: OptOutKeyRing | null;
};
export type DeliveryMessage = {
	to: string;
	subject: string;
	html: string;
	text: string;
	headers?: Readonly<Record<string, string>>;
};
export type DeliveryBatch =
	| { outcome: "ids"; ids: readonly (string | null)[]; afterRecord?: (db: Database) => Promise<void> }
	| { outcome: "unknown" }
	| { outcome: "refused" };
export type ProviderAnswer = { outcome: "done" | "sent" | "unknown" };
export type DeliveryTransport = {
	send(
		batch: { key: ProviderKey; messages: readonly DeliveryMessage[]; scheduledAt: string | null },
		signal: AbortSignal,
	): Promise<DeliveryBatch>;
	cancel(providerIds: readonly string[], signal: AbortSignal): Promise<ProviderAnswer[]>;
	reschedule(providerIds: readonly string[], at: string, signal: AbortSignal): Promise<ProviderAnswer[]>;
	readonly paused: boolean;
};

type Actor = ReturnType<typeof readerOf>;
type Member = {
	id: string;
	position: number;
	state: string;
	personId: string | null;
	provider: string | null;
	scheduledAt: string | null;
	cancelRequested: boolean;
	leftOut: LeftOut;
};
type LeftOut = "unsubscribed" | "child" | "guardian" | null;
const leftOutValue = z.enum(["unsubscribed", "child", "guardian"]).nullable();
type Mode = "now" | "scheduled" | "lookup";
type Batch = {
	requestId: string;
	attemptId: string;
	providerKey: ProviderKey;
	expired: boolean;
	members: Member[];
	messages: ReadonlyMap<number, DeliveryMessage | null>;
};
type Update = { id: string; outcome: "accepted" | "refused" | "unknown"; providerId: string | null };
const holding = (row: Member) => row.state === "accepted" || row.state === "unknown" || row.state === "dispatched";
const waiting = (row: Member) => row.state === "scheduled";

const one = (result: { rows: unknown[] }) => result.rows[0];
const asJson = (value: unknown) => (typeof value === "string" ? JSON.parse(value) : value);
const signal = () => AbortSignal.timeout(CALL_TIMEOUT_MS);

function keysOf(keys: DeliveryKeys) {
	const encryptionKey = Buffer.from(keys.encryptionKey);
	const addressKey = Buffer.from(keys.addressKey);
	if (encryptionKey.length !== 32 || addressKey.length !== 32 || encryptionKey.equals(addressKey))
		throw new Error("mail_keys_required");
	const from = z.email().parse(keys.from);
	const origin = new URL(keys.origin).origin;
	return { encryptionKey, addressKey, from, origin, optOutKeys: keys.optOutKeys ?? null };
}
function seal(key: Buffer, value: string, aad: string) {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	cipher.setAAD(Buffer.from(aad));
	const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
	return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}
function addressHash(addressKey: Buffer, address: string) {
	return createHmac("sha256", addressKey).update(address).digest("hex");
}
export function addressAad(plantId: string, mailId: string) {
	return `${plantId}/${mailId}/address`;
}
export function openText(key: Uint8Array, sealed: string, aad: string): string | null {
	try {
		const buf = Buffer.from(key);
		if (buf.length !== 32) return null;
		const raw = Buffer.from(sealed, "base64url");
		const iv = raw.subarray(0, 12);
		const tag = raw.subarray(12, 28);
		const data = raw.subarray(28);
		const decipher = createDecipheriv("aes-256-gcm", buf, iv);
		decipher.setAAD(Buffer.from(aad));
		decipher.setAuthTag(tag);
		return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
	} catch {
		return null;
	}
}
export function mailAddressHash(key: Uint8Array, address: string) {
	const addressKey = Buffer.from(key);
	if (addressKey.length !== 32) throw new Error("mail_keys_required");
	return addressHash(addressKey, address);
}
export async function blockedAddresses(
	db: Pick<Database, "execute">,
	people: unknown,
	key: Uint8Array,
): Promise<Map<string, BlockReason>> {
	const emails = [
		...new Set(
			z
				.array(personRow)
				.parse(people ?? [])
				.flatMap((row) => [row.email, ...row.guardians.map((guardian) => guardian.email)])
				.flatMap((email) => (email?.trim() ? [email.trim().toLowerCase()] : [])),
		),
	];
	if (!emails.length) return new Map();
	const byHash = new Map(emails.map((email) => [mailAddressHash(key, email), email]));
	const found = await db.execute(sql`SELECT s.address_hash, s.reason FROM suppression s
		WHERE s.address_hash = ANY(${sql.param([...byHash.keys()])}::text[]) AND s.cleared_at IS NULL`);
	return new Map(
		z
			.array(z.object({ address_hash: z.string(), reason: z.enum(["hard_bounce", "complaint"]) }))
			.parse(found.rows)
			.flatMap((row) => {
				const email = byHash.get(row.address_hash);
				return email ? [[email, row.reason] as const] : [];
			}),
	);
}
function adminGate(actor: Actor) {
	return communicationAccess(actor, actor.session, true);
}
function requireActor(authority: RequestActor) {
	const actor = readerOf(authority);
	if (!administers(actor)) deny("access_denied");
	return actor;
}
function counts(members: readonly Member[]) {
	const accepted = members.filter(
		(row) => !row.leftOut && (row.state === "accepted" || row.state === "sent" || row.state === "scheduled"),
	);
	const rejected = members.filter(
		(row) => !row.leftOut && (row.state === "refused" || row.state === "failed" || row.state === "cancelled"),
	);
	const unknown = members.filter((row) => row.state === "unknown" || row.state === "dispatched");
	return {
		acceptedCount: accepted.length,
		rejectedCount: rejected.length,
		unknownCount: unknown.length,
		unsubscribedCount: members.filter((row) => row.leftOut === "unsubscribed").length,
		childCount: members.filter((row) => row.leftOut === "child").length,
		guardianCount: members.filter((row) => row.leftOut === "guardian").length,
		confirmedRecipientIds: accepted.map((row) => row.personId).filter((id): id is string => id !== null),
	};
}
function dispatchValue(
	communicationId: string,
	members: readonly Member[],
	providerCalls: number,
	status: "accepted" | "partial" | "uncertain" | "failed" | "accepted_unknown",
) {
	const tally = counts(members);
	const failed = tally.acceptedCount === 0 && tally.unknownCount === 0;
	const uncertain = status !== "accepted_unknown" && tally.acceptedCount === 0 && tally.unknownCount > 0;
	const resolved =
		status === "accepted_unknown"
			? "accepted_unknown"
			: failed
				? "failed"
				: uncertain
					? "uncertain"
					: tally.unknownCount > 0 || tally.rejectedCount > 0
						? "partial"
						: "accepted";
	return c.dispatchResult.parse({
		communicationId,
		sentAt: null,
		...tally,
		uncertain,
		failed,
		providerCalls,
		replayedWithNewKeys: 0,
		automaticReplayAllowed: false,
		negativeEvidenceRequired: tally.unknownCount > 0 || status === "accepted_unknown",
		firstDispatchClockReset: false,
		crossScopeBatchAllowed: false,
		status: resolved,
		confirmedRecipientIds: tally.confirmedRecipientIds,
	});
}

const loadedSchema = z.object({
	allowed: z.boolean(),
	id: z.uuid().nullable(),
	revision: z.string().nullable(),
	state: z.string().nullable(),
	subject: z.string().nullable(),
	body_html: z.string().nullable(),
	body_text: z.string().nullable(),
	audience: z.unknown().nullable(),
	review_digest: z.string().nullable(),
	scheduled_at: z.string().nullable(),
	people: z.unknown().nullable(),
	foreign_people: z.coerce.number().int().nullable(),
	batches: z.unknown().nullable(),
	meeting_id: z.uuid().nullable(),
	meeting_open: z.boolean().nullable(),
	guests: z.unknown().nullable(),
	church_name: z.string().nullable(),
	church_address: z.unknown().nullable(),
});

type Loaded = z.infer<typeof loadedSchema>;

async function loadAudience(db: Database, actor: Actor, communicationId: string, resolve = false): Promise<Loaded> {
	const gate = adminGate(actor);
	const raw = one(
		await db.execute(sql`SELECT g.allowed, c.id, c.revision::text AS revision, c.state, c.subject, c.body_html, c.body_text,
			c.audience, c.review_digest, c.meeting_id,
			(SELECT pl.name FROM plant pl WHERE pl.id = c.plant_id) AS church_name,
			${churchAddressSql(sql`c.plant_id`)} AS church_address,
			CASE WHEN c.meeting_id IS NULL THEN false ELSE EXISTS (
				SELECT 1 FROM meeting mt WHERE mt.id = c.meeting_id AND mt.plant_id = c.plant_id AND ${meetingOpenSql("mt")}
			) END AS meeting_open,
			CASE WHEN c.meeting_id IS NULL THEN '[]'::jsonb ELSE (
				SELECT coalesce(jsonb_agg(pt.person_id), '[]'::jsonb) FROM participation pt
				WHERE pt.meeting_id = c.meeting_id AND pt.plant_id = c.plant_id AND pt.removed_at IS NULL
			) END AS guests,
			to_char(c.scheduled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS scheduled_at,
			${resolve ? sql`CASE WHEN c.id IS NULL THEN '[]'::jsonb ELSE ${storedAudiencePeople(actor.plantId, sql`c.audience`)} END` : sql`'[]'::jsonb`} AS people,
			CASE WHEN c.id IS NULL THEN 0 ELSE (
				SELECT count(*)::int FROM jsonb_array_elements_text(coalesce(c.audience->'personIds', '[]'::jsonb)) e(value)
				WHERE NOT EXISTS (
					SELECT 1 FROM person p
					WHERE p.id = e.value::uuid AND p.plant_id = c.plant_id AND p.tenant_id = c.plant_id AND p.state = 'live'
				)
			) END AS foreign_people,
			CASE WHEN c.id IS NULL THEN '[]'::jsonb ELSE coalesce((
				SELECT jsonb_agg(jsonb_build_object('requestId', b.id, 'providerKey', b.provider_key, 'attemptId', b.attempt_id,
					'expired', b.expired, 'members', b.members) ORDER BY b.first_person, b.id)
				FROM (
					SELECT r.id, r.provider_key, a.id AS attempt_id, min(m.recipient_person_id::text) AS first_person,
						coalesce(r.first_dispatched_at + interval '23 hours 55 minutes' <= clock_timestamp(), false) AS expired,
						jsonb_agg(jsonb_build_object(
							'id', m.id, 'position', mem.position, 'state', m.state, 'personId', m.recipient_person_id,
							'provider', m.provider_message_id,
							'scheduledAt', to_char(m.scheduled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
							'cancelRequested', m.cancel_requested_at IS NOT NULL,
							'leftOut', CASE WHEN m.refusal IS NOT NULL THEN m.refusal
								WHEN m.state = 'scheduled' AND ${childSql(sql`m.tenant_id`, sql`m.recipient_person_id`)}
								THEN CASE WHEN ${routedSql(sql`m.tenant_id`, sql`m.recipient_person_id`)} THEN 'guardian' ELSE 'child' END END,
							'payload', CASE WHEN m.state IN ('dispatched', 'unknown') THEN m.frozen_payload END,
							'address', CASE WHEN m.state IN ('dispatched', 'unknown') THEN m.recipient_address_encrypted END
						) ORDER BY mem.position) AS members
					FROM mail m
					JOIN mail_request_member mem ON mem.mail_id = m.id AND mem.tenant_id = m.tenant_id
					JOIN mail_request r ON r.id = mem.request_id AND r.tenant_id = mem.tenant_id
					JOIN mail_attempt a ON a.request_id = r.id AND a.attempt_number = 1
					WHERE m.tenant_id = c.plant_id AND m.communication_id = c.id
					GROUP BY r.id, r.provider_key, a.id, r.first_dispatched_at
				) b
			), '[]'::jsonb) END AS batches
		FROM (SELECT ${gate} AS allowed) g
		LEFT JOIN LATERAL (
			SELECT * FROM communication c
			WHERE g.allowed AND c.id = ${communicationId}::uuid AND c.plant_id = ${actor.plantId}::uuid
		) c ON true`),
	);
	return loadedSchema.parse(raw ?? { allowed: false });
}

const providerKey = z.string().transform((key) => key as ProviderKey);
const sealedPayload = z.object({ v: z.literal(1), sealed: z.string() });
const storedBatches = z.array(
	z.object({
		requestId: z.uuid(),
		providerKey,
		attemptId: z.uuid(),
		expired: z.boolean(),
		members: z.array(
			z.object({
				id: z.uuid(),
				position: z.number().int(),
				state: z.string(),
				personId: z.uuid().nullable(),
				provider: z.string().nullable(),
				scheduledAt: z.string().nullable(),
				cancelRequested: z.boolean(),
				leftOut: leftOutValue,
				payload: sealedPayload.nullable(),
				address: z.string().nullable(),
			}),
		),
	}),
);
const sealedMessage = z.object({
	subject: z.string(),
	text: z.string(),
	html: z.string(),
	headers: z.record(z.string(), z.string()).optional(),
});

function openFrozen(
	encryptionKey: Uint8Array,
	tenantId: string,
	row: { id: string; payload: z.infer<typeof sealedPayload> | null; address: string | null },
): DeliveryMessage | null {
	const json = row.payload && openText(encryptionKey, row.payload.sealed, `${tenantId}/${row.id}/communication`);
	const to = row.address && openText(encryptionKey, row.address, addressAad(tenantId, row.id));
	const message = json ? sealedMessage.safeParse(JSON.parse(json)) : null;
	return message?.success && to ? { ...message.data, to } : null;
}

function batchesOf(raw: unknown, tenantId: string, encryptionKey?: Uint8Array): Batch[] {
	return storedBatches.parse(asJson(raw) ?? []).map(({ members, ...batch }) => ({
		...batch,
		members,
		messages: new Map(
			encryptionKey
				? members
						.filter((row) => row.state === "dispatched" || row.state === "unknown")
						.map((row) => [row.position, openFrozen(encryptionKey, tenantId, row)])
				: [],
		),
	}));
}

async function openLoaded(db: Database, actor: Actor, communicationId: string, expectedRevision: string) {
	const found = await loadAudience(db, actor, communicationId, true);
	if (found.allowed !== true) deny("access_denied");
	if (!found.id) deny("not_found");
	if (found.revision !== expectedRevision || found.state !== "scheduled") deny("conflict");
	if (!found.subject || !found.body_html) deny("invalid_input");
	if ((found.foreign_people ?? 0) > 0) deny("access_denied");
	const audience = c.audienceInput.parse(asJson(found.audience) ?? { groups: [], teamIds: [], personIds: [] });
	const people = found.people ?? [];
	const parts = reviewedParts(people);
	if (!parts.people.length) deny("invalid_input");
	const digest = hash({ subject: found.subject, body: found.body_html, people: parts.people, emails: parts.emails });
	if (found.review_digest !== digest)
		deny("stale_review", { previewBody: found.body_html, scriptExecution: false, providerCalls: 0 });
	return {
		found: { ...found, id: found.id, subject: found.subject, body_html: found.body_html, people },
		audience,
		parts,
		digest,
	};
}

type Content = { id: string; subject: string; body: string; churchName: string; mailingAddress: string | null };

function renderCopy(
	keys: ReturnType<typeof keysOf>,
	plantId: string,
	content: Content,
	person: { id: string; displayName: string; email: string },
	options: { token: MintedRsvpToken | null; guardianOf: readonly string[] | null },
) {
	const to = person.email.toLowerCase();
	const id = randomUUID();
	const merge: Record<MergeKey, string> = {
		name: person.displayName,
		rsvp_link: options.token ? rsvpLink(keys.origin, options.token) : "",
	};
	const optOut = keys.optOutKeys ? messagesOptOutToken(keys.optOutKeys, { plantId, personId: person.id }) : null;
	const links = optOut
		? {
				unsubscribeUrl: `${keys.origin}/unsubscribe/${optOut}`,
				preferencesUrl: `${keys.origin}/email-preferences/church/${optOut}`,
			}
		: null;
	const unsubscribe = links ? links.unsubscribeUrl : null;
	const context = { churchName: content.churchName, mailingAddress: content.mailingAddress, ...links };
	const html = renderEmailHtml(content.body, merge, {
		...context,
		...(options.guardianOf ? { guardianOf: options.guardianOf } : {}),
	});
	const rendered = plainText(renderBody(content.body, merge)) || content.subject;
	const body = options.guardianOf ? `${guardianNote(options.guardianOf)}\n\n${rendered}` : rendered;
	const text = renderEmailText(body, context);
	const headers = unsubscribe
		? { "List-Unsubscribe": `<${unsubscribe}/one-click>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
		: undefined;
	const payloadHash = hash({
		purpose: "communication",
		personId: person.id,
		address: to,
		subject: content.subject,
		body: html,
		from: keys.from,
		...(headers ? { headers } : {}),
	});
	const message: DeliveryMessage = { to, subject: content.subject, html, text, ...(headers ? { headers } : {}) };
	return {
		id,
		person: person.id,
		logical_key: `communication/${content.id}/${person.id}`,
		payload_hash: payloadHash,
		token_hash: options.token ? rsvpTokenDigest(options.token) : null,
		address_hash: addressHash(keys.addressKey, to) as string | null,
		payload: {
			v: 1,
			sealed: seal(
				keys.encryptionKey,
				JSON.stringify({ subject: content.subject, text, html, from: keys.from, ...(headers ? { headers } : {}) }),
				`${plantId}/${id}/communication`,
			),
		} as { v: 1; sealed: string } | null,
		address: seal(keys.encryptionKey, to, `${plantId}/${id}/address`) as string | null,
		message: message as DeliveryMessage | null,
	};
}

function blankCopy(content: Content, personId: string): ReturnType<typeof renderCopy> {
	return {
		id: randomUUID(),
		person: personId,
		logical_key: `communication/${content.id}/${personId}`,
		payload_hash: hash({ purpose: "communication", personId, subject: content.subject, held: true }),
		token_hash: null,
		address_hash: null,
		payload: null,
		address: null,
		message: null,
	};
}

async function prepare(
	db: Database,
	actor: Actor,
	loaded: Awaited<ReturnType<typeof openLoaded>>,
	keys: ReturnType<typeof keysOf>,
	mode: Mode,
	heldUntil: string | null,
	leftOut: readonly string[],
): Promise<Batch[]> {
	const { found } = loaded;
	const frozen = batchesOf(found.batches, actor.plantId, keys.encryptionKey);
	if (frozen.length) return frozen;
	if (mode === "lookup") deny("not_found");
	const mailingAddress = churchMailingAddress(found.church_address);
	if (mailingAddress === null) deny("mailing_address_missing");
	const linked = usesRsvpLink(found.body_html);
	const canLink = linked && new URL(keys.origin).protocol === "https:";
	if (linked && (!found.meeting_id || !found.meeting_open)) deny("rsvp_needs_meeting");
	const guests = new Set(z.array(z.uuid()).parse(asJson(found.guests) ?? []));
	const people = z
		.array(personRow)
		.parse(asJson(found.people) ?? [])
		.sort((a, b) => a.id.localeCompare(b.id));
	const address = (row: { email: string }) => row.email.toLowerCase();
	const out = new Set(leftOut);
	const addressed = people.flatMap((row) => {
		const email = row.email?.trim();
		return email && !row.child ? [{ ...row, email }] : [];
	});
	const seen = new Set<string>();
	const reached = new Set(addressed.filter((row) => !out.has(row.id)).map(address));
	const own = addressed.filter((row) =>
		seen.has(row.id) || (out.has(row.id) && reached.has(address(row))) ? false : (seen.add(row.id), true),
	);
	const children = people.filter((row) => row.child);
	const childIds = new Set(children.map((row) => row.id));
	const routing = routeChildren(children, (guardian) => !out.has(guardian.id));
	const routedTo = new Map(routing.routed.map((route) => [route.child.id, route.guardians]));
	const content = {
		id: found.id,
		subject: found.subject,
		body: found.body_html,
		churchName: found.church_name ?? "",
		mailingAddress,
	};
	const copy = (person: { id: string; displayName: string; email: string }, guardianOf: readonly string[] | null) =>
		renderCopy(keys, actor.plantId, content, person, {
			token: !guardianOf && canLink && (guests.has(person.id) || !childIds.has(person.id)) ? newRsvpToken() : null,
			guardianOf,
		});
	const ownRows = own.map((person) => ({
		...copy(person, null),
		child: false,
		routable: false,
		refusal: null,
		guardians: null,
		guardianCopy: false,
	}));
	const copyOf = new Map(ownRows.filter((row) => !out.has(row.person)).map((row) => [row.person, row.id]));
	const extra = mode === "scheduled" ? [] : byGuardian(routing.routed, (guardian) => copyOf.has(guardian.id));
	const guardianRows = extra.map(({ guardian, children: names }) => {
		const row = copy(guardian, names);
		copyOf.set(guardian.id, row.id);
		return { ...row, child: false, routable: false, refusal: null, guardians: null, guardianCopy: true };
	});
	const childRows = children.map((child) => {
		const email = child.email?.trim();
		const routes = routedTo.get(child.id);
		if (mode === "scheduled")
			return {
				...(email ? copy({ ...child, email }, null) : blankCopy(content, child.id)),
				child: true,
				routable: !!routes,
				refusal: null,
				guardians: null,
				guardianCopy: false,
			};
		return {
			...blankCopy(content, child.id),
			child: true,
			routable: !!routes,
			refusal: routes ? ("guardian" as const) : ("child" as const),
			guardians: routes?.flatMap((guardian) => copyOf.get(guardian.id) ?? []) ?? null,
			guardianCopy: false,
		};
	});
	const rows = [...ownRows, ...guardianRows, ...childRows].map((row, index) => ({
		...row,
		batch: Math.floor(index / c.MAIL_BATCH_LIMIT),
		position: index % c.MAIL_BATCH_LIMIT,
	}));
	const groups = batchGroups(found.id, rows);
	const meetingId = found.meeting_id;
	const minted = meetingId !== null && rows.some((row) => row.token_hash !== null);
	const waiting = mode === "scheduled" ? "scheduled" : "dispatched";
	const tokens = minted
		? sql`,
			ins_tok AS (${rsvpTokenIssue(
				actor.plantId,
				meetingId,
				sql`(SELECT i.person AS person_id, i.token_hash FROM input i JOIN ins_mail m ON m.id = i.id AND m.state IN ('dispatched', 'scheduled')
					WHERE i.token_hash IS NOT NULL)`,
			)}),
			prior AS (
				SELECT g.person_id, g.removed_at IS NULL AS listed FROM participation g
				WHERE g.meeting_id = ${meetingId}::uuid AND g.plant_id = ${actor.plantId}::uuid
			),
			joined AS (
				SELECT t.person_id, p.person_id IS NOT NULL AS restored FROM ins_tok t
				LEFT JOIN prior p ON p.person_id = t.person_id WHERE p.listed IS NOT TRUE
			),
			ins_guests AS (
				INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, before_value, after_value)
				SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'meetings.changed', 'edit', 'meeting', ${meetingId}::uuid,
					${"guests/communication/" + found.id}, jsonb_build_object('communicationId', ${found.id}::uuid),
					jsonb_build_object('guestsInvited', '[]'::jsonb, 'guestsRestored', '[]'::jsonb),
					jsonb_build_object(
						'guestsInvited', coalesce(jsonb_agg(j.person_id ORDER BY j.person_id) FILTER (WHERE NOT j.restored), '[]'::jsonb),
						'guestsRestored', coalesce(jsonb_agg(j.person_id ORDER BY j.person_id) FILTER (WHERE j.restored), '[]'::jsonb))
				FROM joined j
				HAVING count(*) > 0
				ON CONFLICT (subject_id, event_key) DO NOTHING
				RETURNING id
			)`
		: sql``;
	const issued = minted ? sql`(SELECT count(*) FROM ins_tok)` : sql`0`;
	const firstGroup = groups[0];
	if (!firstGroup) throw Error(`Communication ${found.id} reached dispatch with no recipient`);
	const stored = one(
		await db.execute(sql`WITH gate AS (SELECT ${adminGate(actor)} AS allowed),
			input AS (
				SELECT * FROM jsonb_to_recordset(${JSON.stringify(rows.map(({ id, person, child, refusal, guardians, guardianCopy, logical_key, payload_hash, token_hash, address_hash, payload, address, batch, position }) => ({ id, person, child, refusal, guardians, guardian_copy: guardianCopy, logical_key, payload_hash, token_hash, address_hash, payload, address, batch, position })))}::jsonb) AS i(
					id uuid, person uuid, child boolean, refusal text, guardians uuid[], guardian_copy boolean, logical_key text, payload_hash text, token_hash text, address_hash text,
					payload jsonb, address text, batch int, position int
				)
			),
			requests AS (
				SELECT * FROM jsonb_to_recordset(${JSON.stringify(groups)}::jsonb) AS q(
					batch int, id uuid, attempt uuid, provider_key text, request_hash text
				)
			),
			ins_mail AS (
				INSERT INTO mail (id, tenant_id, recipient_person_id, purpose, communication_id, logical_key, payload_hash, audience_hash,
					frozen_payload, recipient_address_encrypted, address_hash, state, created_at, scheduled_at, refusal, guardian_mail_ids, guardian_copy)
				SELECT i.id, ${actor.plantId}::uuid, i.person, 'communication', ${found.id}::uuid, i.logical_key, i.payload_hash, ${loaded.digest},
					i.payload, i.address, i.address_hash,
					CASE WHEN i.refusal IS NOT NULL OR (NOT i.child AND (i.unsubscribed OR EXISTS (
						SELECT 1 FROM suppression s WHERE s.address_hash = i.address_hash AND s.cleared_at IS NULL
					))) OR (i.person = ANY(${sql.param(leftOut)}::uuid[]) AND NOT (i.child AND i.unsubscribed))
					THEN 'refused' ELSE ${waiting} END,
					clock_timestamp(), ${heldUntil}::timestamptz,
					CASE WHEN i.refusal IS NOT NULL THEN i.refusal WHEN i.unsubscribed AND NOT i.child THEN 'unsubscribed' END,
					CASE WHEN i.refusal = 'guardian' THEN i.guardians END, i.guardian_copy
				FROM (SELECT i.*, ${optedOutSql(sql`${actor.plantId}::uuid`, sql`i.person`)} AS unsubscribed FROM input i) i
				JOIN gate g ON g.allowed
				WHERE EXISTS (
					SELECT 1 FROM communication c
					WHERE c.id = ${found.id}::uuid AND c.plant_id = ${actor.plantId}::uuid AND c.state = 'scheduled'
					AND c.revision = ${found.revision}::bigint AND c.review_digest = ${loaded.digest}
				)
				RETURNING id, state, refusal
			)${tokens},
			ins_req AS (
				INSERT INTO mail_request (id, tenant_id, provider_key, request_hash, first_dispatched_at)
				SELECT q.id, ${actor.plantId}::uuid, q.provider_key, q.request_hash, clock_timestamp()
				FROM requests q
				JOIN gate g ON g.allowed
				WHERE EXISTS (SELECT 1 FROM ins_mail)
				RETURNING id
			),
			ins_mem AS (
				INSERT INTO mail_request_member (request_id, tenant_id, mail_id, position)
				SELECT r.id, ${actor.plantId}::uuid, m.id, i.position
				FROM ins_req r
				JOIN requests q ON q.id = r.id
				JOIN input i ON i.batch = q.batch
				JOIN ins_mail m ON m.id = i.id
				RETURNING mail_id
			),
			ins_attempt AS (
				INSERT INTO mail_attempt (id, tenant_id, request_id, attempt_number, claim_generation, started_at, outcome, completed_at)
				SELECT q.attempt, ${actor.plantId}::uuid, r.id, 1, 1, clock_timestamp(),
					CASE WHEN bool_or(m.state IN ('dispatched', 'scheduled')) THEN 'in_flight' ELSE 'refused' END,
					CASE WHEN bool_or(m.state IN ('dispatched', 'scheduled')) THEN NULL ELSE clock_timestamp() END
				FROM ins_req r
				JOIN requests q ON q.id = r.id
				JOIN input i ON i.batch = q.batch
				JOIN ins_mail m ON m.id = i.id
				GROUP BY q.attempt, r.id
				RETURNING outcome
			),
			ins_audit AS (
				INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, after_value)
				SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'communication.send_intended', 'outcome', 'record',
					${found.id}::uuid, ${"dispatch/" + firstGroup.provider_key}, '{}'::jsonb,
					jsonb_build_object('recipients', (SELECT count(*) FROM ins_mail), 'rsvpLinks', ${issued})
				WHERE EXISTS (SELECT 1 FROM ins_mail)
				ON CONFLICT (subject_id, event_key) DO NOTHING
				RETURNING id
			)
			SELECT (SELECT allowed FROM gate) AS allowed,
				(SELECT count(*)::int FROM ins_attempt) AS attempts,
				coalesce((SELECT jsonb_agg(jsonb_build_object('id', m.id, 'state', m.state, 'refusal', m.refusal))
					FROM ins_mail m), '[]'::jsonb) AS members,
				(SELECT count(*) FROM ins_mem) AS members_written,
				(SELECT count(*) FROM ins_audit) AS audits`),
	) as { allowed: boolean; attempts: number | null; members: unknown };
	if (stored?.allowed !== true) deny("access_denied");
	const written = new Map(
		z
			.array(z.object({ id: z.uuid(), state: z.string(), refusal: leftOutValue }))
			.parse(asJson(stored.members) ?? [])
			.map((row) => [row.id, row]),
	);
	if (written.size !== rows.length || stored.attempts !== groups.length) deny("conflict");
	return groups.map((group) => {
		const members = rows.filter((row) => row.batch === group.batch);
		const writtenOf = (id: string) => {
			const row = written.get(id);
			if (!row) throw Error(`Mail ${id} was counted as written but not returned`);
			return row;
		};
		const state = (id: string) => writtenOf(id).state;
		return {
			requestId: group.id,
			attemptId: group.attempt,
			providerKey: group.provider_key,
			expired: false,
			members: members.map((row) => ({
				id: row.id,
				position: row.position,
				state: state(row.id),
				personId: row.person,
				provider: null,
				scheduledAt: heldUntil,
				cancelRequested: false,
				leftOut:
					writtenOf(row.id).refusal ??
					(state(row.id) === "scheduled" && row.child ? (row.routable ? "guardian" : "child") : null),
			})),
			messages: new Map(
				members.flatMap((row) =>
					state(row.id) === "dispatched" && row.message ? [[row.position, row.message] as const] : [],
				),
			),
		};
	});
}

type Recorder = { plantId: string; gate: SQL; actorId: string | null };
const staff = (actor: Actor): Recorder => ({
	plantId: actor.plantId,
	gate: adminGate(actor),
	actorId: actor.accountId,
});

type Answered = { batch: Pick<Batch, "requestId" | "attemptId" | "members">; updates: readonly Update[] };

async function record(db: Database, who: Recorder, communicationId: string, answered: readonly Answered[]) {
	const mails = answered.flatMap(({ batch, updates }) =>
		updates.map((row) => ({ id: row.id, request: batch.requestId, outcome: row.outcome, provider_id: row.providerId })),
	);
	const attempts = answered.map(({ batch, updates }) => {
		const outcome = combined(batch.members, updates);
		const action =
			outcome === "accepted" ? "mail.accepted" : outcome === "refused" ? "mail.refused" : "mail.reconciled";
		return { id: batch.attemptId, request: batch.requestId, outcome, action };
	});
	await db.execute(sql`WITH input AS (
		SELECT * FROM jsonb_to_recordset(${JSON.stringify(mails)}::jsonb) AS x(id uuid, request uuid, outcome text, provider_id text)
	), attempts AS (
		SELECT * FROM jsonb_to_recordset(${JSON.stringify(attempts)}::jsonb) AS y(id uuid, request uuid, outcome text, action text)
	), updated AS (
		UPDATE mail m SET
			state = CASE x.outcome WHEN 'accepted' THEN 'accepted' WHEN 'refused' THEN 'refused' ELSE 'unknown' END,
			provider_message_id = CASE WHEN x.outcome = 'accepted' THEN x.provider_id ELSE m.provider_message_id END,
			accepted_at = CASE WHEN x.outcome = 'accepted' AND m.accepted_at IS NULL THEN clock_timestamp() ELSE m.accepted_at END
		FROM input x
		JOIN mail_request_member mem ON mem.mail_id = x.id AND mem.request_id = x.request
		WHERE mem.tenant_id = ${who.plantId}::uuid AND m.id = mem.mail_id AND m.tenant_id = mem.tenant_id
			AND m.state IN ('dispatched', 'unknown')
			AND ${who.gate}
		RETURNING x.request
	), attempted AS (
		UPDATE mail_attempt a SET outcome = y.outcome, completed_at = clock_timestamp()
		FROM attempts y
		WHERE a.id = y.id AND a.request_id = y.request AND a.tenant_id = ${who.plantId}::uuid AND ${who.gate}
		AND (EXISTS (SELECT 1 FROM updated u WHERE u.request = y.request)
			OR NOT EXISTS (SELECT 1 FROM input x WHERE x.request = y.request))
		RETURNING y.request, y.outcome, y.action
	)
	INSERT INTO audit_event (tenant_id, actor_id, system_cause, action, kind, subject_type, subject_id, event_key, metadata, after_value)
	SELECT ${who.plantId}::uuid, ${who.actorId}::uuid, CASE WHEN ${who.actorId}::uuid IS NULL THEN 'mail_transport' END, t.action, 'outcome', 'record', ${communicationId}::uuid,
		'outcome/' || t.request::text || '/' || t.outcome, '{}'::jsonb, jsonb_build_object('outcome', t.outcome)
	FROM attempted t
	ON CONFLICT (subject_id, event_key) DO NOTHING`);
}

function combined(base: readonly Member[], updates: readonly Update[]) {
	const next = new Map(updates.map((row) => [row.id, row.outcome]));
	const states = base.map((row) => next.get(row.id) ?? row.state);
	if (states.length && states.every((state) => state === "accepted" || state === "sent")) return "accepted";
	if (states.length && states.every((state) => state === "refused" || state === "failed" || state === "cancelled"))
		return "refused";
	if (states.some((state) => state === "accepted" || state === "sent")) return "partial";
	return "unknown";
}

function applyIds(batch: DeliveryBatch, rows: readonly Pick<Member, "id">[]): Update[] {
	if (batch.outcome === "unknown") return rows.map((row) => ({ id: row.id, outcome: "unknown", providerId: null }));
	if (batch.outcome === "refused") return rows.map((row) => ({ id: row.id, outcome: "refused", providerId: null }));
	return rows.map((row, index) => {
		const id = batch.ids[index];
		return id
			? { id: row.id, outcome: "accepted", providerId: id }
			: { id: row.id, outcome: "unknown", providerId: null };
	});
}

async function handOffBatch(transport: DeliveryTransport, batch: Batch) {
	const open = batch.members.filter((row) => row.state === "dispatched" || row.state === "unknown");
	if (!open.length) return null;
	if (batch.expired) return { sent: false, lost: false, updates: applyIds({ outcome: "unknown" }, open) };
	const ready = open.flatMap((row) => {
		const message = batch.messages.get(row.position);
		return message ? [{ ...row, message }] : [];
	});
	const updates: Update[] = open
		.filter((row) => !batch.messages.get(row.position))
		.map((row) => ({ id: row.id, outcome: row.state === "unknown" ? "unknown" : "refused", providerId: null }));
	const [first] = ready;
	if (!first) return { sent: false, lost: false, updates };
	const sent = !open.some((row) => row.state === "unknown");
	let answer: DeliveryBatch;
	let lost = false;
	try {
		answer = await transport.send(
			{
				key: batch.providerKey,
				messages: ready.map((row) => row.message),
				scheduledAt: first.scheduledAt,
			},
			signal(),
		);
	} catch {
		lost = true;
		answer = { outcome: "unknown" };
	}
	const afterRecord = answer.outcome === "ids" ? answer.afterRecord : undefined;
	return { sent, lost, updates: [...updates, ...applyIds(answer, ready)], afterRecord };
}

async function handoff(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
	mode: Mode,
) {
	const input = parse(c.dispatchRequest, raw);
	if (mode !== "lookup" && transport.paused) {
		logRefusal("outbound-mail", mode === "now" ? "communication.sendReviewed" : "communication.handOffScheduled");
		deny("mail_paused", { providerCalls: 0 });
	}
	const actor = requireActor(authority);
	const opened = await openLoaded(db, actor, input.input.communicationId, input.expectedRevision);
	const ready = keysOf(keys);
	const heldUntil = mode === "scheduled" ? opened.found.scheduled_at : null;
	if (mode === "scheduled" && (!heldUntil || !scheduleAccepted(new Date(), new Date(heldUntil))))
		deny("schedule_window_exceeded", { providerHandoffs: 0 });
	const batches = await prepare(db, actor, opened, ready, mode, heldUntil, input.input.leftOut ?? []);
	const answered: Answered[] = [];
	const afterRecord: ((db: Database) => Promise<void>)[] = [];
	let providerCalls = 0;
	let lost = false;
	for (const batch of batches) {
		const result = await handOffBatch(transport, batch);
		if (!result) continue;
		if (result.sent) providerCalls += 1;
		lost ||= result.lost;
		if (result.updates) answered.push({ batch, updates: result.updates });
		if (result.afterRecord) afterRecord.push(result.afterRecord);
	}
	if (answered.length) await record(db, staff(actor), input.input.communicationId, answered);
	for (const settle of afterRecord) await settle(db);
	const next = new Map(answered.flatMap(({ updates }) => updates.map((row) => [row.id, row])));
	const members = batches.flatMap((batch) =>
		batch.members.map((row) => {
			const update = next.get(row.id);
			return update ? { ...row, state: update.outcome, provider: update.providerId } : row;
		}),
	);
	return dispatchValue(input.input.communicationId, members, providerCalls, lost ? "accepted_unknown" : "accepted");
}

export function dispatchReviewed(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
) {
	return readReply(() => handoff(db, authority, raw, transport, keys, "now"));
}
export function handOffScheduled(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
) {
	return readReply(() => handoff(db, authority, raw, transport, keys, "scheduled"));
}
export function reconcileReviewed(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
) {
	return readReply(() => handoff(db, authority, raw, transport, keys, "lookup"));
}

type Answer = { id: string; outcome: Exclude<ProviderAnswer["outcome"], "unknown"> };

async function loadHandoff(db: Database, actor: Actor, communicationId: string, expectedRevision: string) {
	const found = await loadAudience(db, actor, communicationId);
	if (found.allowed !== true) deny("access_denied");
	if (!found.id) deny("not_found");
	if (found.revision !== expectedRevision) deny("conflict");
	return {
		found: { ...found, id: found.id },
		members: batchesOf(found.batches, actor.plantId).flatMap((batch) => batch.members),
	};
}

async function askEach(
	open: readonly Member[],
	ask: (providerIds: readonly string[]) => Promise<readonly ProviderAnswer[]>,
): Promise<Answer[]> {
	const asked = open.flatMap((row) => (row.provider === null ? [] : [{ id: row.id, provider: row.provider }]));
	if (!asked.length) return [];
	let replies: readonly ProviderAnswer[];
	try {
		replies = await ask(asked.map((row) => row.provider));
	} catch {
		return [];
	}
	return asked.flatMap((row, index): Answer[] => {
		const outcome = replies[index]?.outcome ?? "unknown";
		return outcome === "unknown" ? [] : [{ id: row.id, outcome }];
	});
}

async function recordAnswers(
	db: Database,
	actor: Actor,
	communicationId: string,
	answers: readonly Answer[],
	movedTo: string | null,
	audit: { eventKey: string; after: Record<string, number | string> },
) {
	const cancel = movedTo === null;
	await db.execute(sql`WITH input AS (
			SELECT * FROM jsonb_to_recordset(${JSON.stringify(answers)}::jsonb) AS x(id uuid, outcome text)
		), updated AS (
			UPDATE mail m SET
				state = CASE WHEN x.outcome = 'sent' THEN 'sent' WHEN ${cancel}::boolean THEN 'cancelled' ELSE m.state END,
				cancel_confirmed_at = CASE WHEN x.outcome = 'done' AND ${cancel}::boolean
					THEN coalesce(m.cancel_confirmed_at, clock_timestamp()) ELSE m.cancel_confirmed_at END,
				scheduled_at = CASE WHEN x.outcome = 'done' AND NOT ${cancel}::boolean
					THEN ${movedTo}::timestamptz ELSE m.scheduled_at END,
				sent_at = CASE WHEN x.outcome = 'sent' THEN coalesce(m.sent_at, clock_timestamp()) ELSE m.sent_at END
			FROM input x
			WHERE m.id = x.id AND m.tenant_id = ${actor.plantId}::uuid AND m.communication_id = ${communicationId}::uuid
				AND m.state IN ('accepted', 'unknown', 'dispatched') AND ${adminGate(actor)}
			RETURNING m.id
		)
		INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, after_value)
		SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'mail.reconciled', 'outcome', 'record', ${communicationId}::uuid,
			${audit.eventKey}, '{}'::jsonb, ${JSON.stringify(audit.after)}::jsonb
		WHERE EXISTS (SELECT 1 FROM updated)
		ON CONFLICT (subject_id, event_key) DO NOTHING`);
}

function answered(members: readonly Member[], answers: readonly Answer[], done: (row: Member) => Member) {
	const byId = new Map(answers.map((answer) => [answer.id, answer.outcome]));
	return members.map((row) => {
		const outcome = byId.get(row.id);
		if (!outcome) return row;
		return outcome === "sent" ? { ...row, state: "sent" } : done(row);
	});
}

export function cancelScheduled(db: Database, authority: RequestActor, raw: unknown, transport: DeliveryTransport) {
	return readReply(async () => {
		const input = parse(c.cancelScheduledRequest, raw);
		const actor = requireActor(authority);
		const { found, members } = await loadHandoff(db, actor, input.input.communicationId, input.expectedRevision);
		const open = members.filter(holding);
		let next = members;
		const local = members.filter(waiting);
		if (local.length || open.some((row) => !row.cancelRequested)) {
			await db.execute(sql`WITH local AS (
					UPDATE mail m SET state = 'cancelled', cancel_requested_at = coalesce(m.cancel_requested_at, clock_timestamp()),
						cancel_confirmed_at = clock_timestamp()
					WHERE m.tenant_id = ${actor.plantId}::uuid AND m.communication_id = ${found.id}::uuid
						AND m.state = 'scheduled' AND ${adminGate(actor)}
					RETURNING m.id
				), requested AS (
					UPDATE mail m SET cancel_requested_at = clock_timestamp()
					WHERE m.tenant_id = ${actor.plantId}::uuid AND m.communication_id = ${found.id}::uuid
						AND m.state IN ('accepted', 'unknown', 'dispatched')
						AND m.cancel_requested_at IS NULL AND ${adminGate(actor)}
					RETURNING m.id
				)
				INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, after_value)
				SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'mail.cancelled', 'outcome', 'record', ${found.id}::uuid,
					${"cancel-waiting/" + found.id}, '{}'::jsonb, jsonb_build_object('cancelled', (SELECT count(*) FROM local))
				WHERE EXISTS (SELECT 1 FROM local)
				UNION ALL
				SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'mail.cancelled', 'outcome', 'record', ${found.id}::uuid,
					${"cancel-request/" + found.id}, '{}'::jsonb, jsonb_build_object('requested', (SELECT count(*) FROM requested))
				WHERE EXISTS (SELECT 1 FROM requested)
				ON CONFLICT (subject_id, event_key) DO NOTHING`);
			next = next.map((row) => (waiting(row) ? { ...row, state: "cancelled" } : row));
		}
		if (open.length) {
			const answers = await askEach(open, (providerIds) => transport.cancel(providerIds, signal()));
			next = answered(next, answers, (row) => ({ ...row, state: "cancelled" }));
			if (answers.length) {
				const openCount = next.filter(holding).length;
				await recordAnswers(db, actor, found.id, answers, null, {
					eventKey: openCount === 0 ? `cancel-confirmed/${found.id}` : `cancel-check/${input.requestKey}`,
					after: {
						cancelled: answers.filter((answer) => answer.outcome === "done").length,
						sent: answers.filter((answer) => answer.outcome === "sent").length,
						open: openCount,
					},
				});
			}
		}
		const held = local.length > 0 || next.some((row) => row.provider !== null || holding(row));
		const openCount = next.filter(holding).length;
		return {
			newHandoffs: 0,
			scheduledCancel: !held ? "none" : openCount > 0 ? "reconcile" : "confirmed",
			sentRecalled: false,
			cancelRequested: open.length + local.length > 0,
			recallGuaranteed: false,
			newSend: false,
			existingUrlMayWorkUntil: input.input.signedUrlExpires ?? null,
			confirmedCount: next.filter((row) => row.state === "cancelled").length,
			sentCount: next.filter((row) => row.state === "sent").length,
			openCount,
		} satisfies z.output<typeof c.cancelScheduledResult>;
	});
}

export function replaceScheduled(db: Database, authority: RequestActor, raw: unknown) {
	return readReply(async () => {
		const input = parse(c.replaceScheduledRequest, raw);
		const actor = requireActor(authority);
		const found = await loadAudience(db, actor, input.input.communicationId);
		if (found.allowed !== true) deny("access_denied");
		if (!found.id) deny("not_found");
		const members = batchesOf(found.batches, actor.plantId).flatMap((batch) => batch.members);
		const replacementAllowed =
			members.some((row) => row.state === "cancelled") &&
			members.every((row) => row.state === "cancelled" || row.state === "refused" || row.state === "failed");
		return { replacementAllowed, replacementIntents: 0, blindResends: 0 } satisfies z.output<
			typeof c.replaceScheduledResult
		>;
	});
}

export function rescheduleDispatched(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
) {
	return readReply(async () => {
		const input = parse(c.scheduleRequest, raw);
		const actor = requireActor(authority);
		const at = new Date(input.input.scheduledAt);
		if (!scheduleAccepted(new Date(), at)) deny("schedule_window_exceeded", { providerHandoffs: 0 });
		const { found, members } = await loadHandoff(db, actor, input.input.communicationId, input.expectedRevision);
		if (!found.body_html) deny("not_found");
		if (found.state !== "scheduled") deny("conflict");
		const requested = at.toISOString();
		if (found.scheduled_at !== requested)
			await db.execute(sql`WITH updated AS (
					UPDATE communication SET scheduled_at = ${requested}::timestamptz,
						revision = revision + 1, updated_at = clock_timestamp()
					WHERE id = ${found.id}::uuid AND plant_id = ${actor.plantId}::uuid AND state = 'scheduled'
					AND revision = ${found.revision}::bigint AND ${adminGate(actor)}
					RETURNING id
				), waiting AS (
					UPDATE mail m SET scheduled_at = ${requested}::timestamptz
					WHERE m.tenant_id = ${actor.plantId}::uuid AND m.communication_id = ${found.id}::uuid
						AND m.state = 'scheduled' AND EXISTS (SELECT 1 FROM updated)
					RETURNING m.id
				)
				INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, before_value, after_value)
				SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'communication.rescheduled', 'edit', 'record', ${found.id}::uuid,
					${"reschedule/" + input.requestKey}, '{}'::jsonb, jsonb_build_object('scheduled_at', ${found.scheduled_at}::text),
					jsonb_build_object('scheduled_at', ${requested}::text)
				FROM updated
				ON CONFLICT (subject_id, event_key) DO NOTHING`);
		const holdsOther = (row: Member) =>
			row.state === "accepted" && row.scheduledAt !== null && row.scheduledAt !== requested;
		const open = members.filter(holdsOther);
		let next = members;
		if (open.length) {
			const answers = await askEach(open, (providerIds) => transport.reschedule(providerIds, requested, signal()));
			next = answered(members, answers, (row) => ({ ...row, scheduledAt: requested }));
			if (answers.length) {
				const left = open.length - answers.length;
				await recordAnswers(db, actor, found.id, answers, requested, {
					eventKey: left === 0 ? `time-confirmed/${found.id}/${requested}` : `time-check/${input.requestKey}`,
					after: {
						scheduled_at: requested,
						moved: answers.filter((answer) => answer.outcome === "done").length,
						sent: answers.filter((answer) => answer.outcome === "sent").length,
						open: left,
					},
				});
			}
		}
		const still = next.filter(holdsOther);
		return c.rescheduleDispatchedResult.parse({
			body: found.body_text ?? found.body_html,
			rescheduleStatus: still.length ? "unknown" : "accepted",
			newCommunications: 0,
			scheduledAt: requested,
			heldAt: still.flatMap((row) => (row.scheduledAt === null ? [] : [row.scheduledAt])).sort()[0] ?? null,
			confirmedCount: next.filter((row) => waiting(row) || (row.state === "accepted" && row.scheduledAt === requested))
				.length,
			sentCount: next.filter((row) => row.state === "sent").length,
			openCount: still.length,
		});
	});
}

async function accountEmail(db: Database | Transaction, actor: Actor, admin: boolean) {
	const row = one(
		await db.execute(sql`SELECT g.allowed, u.email
			FROM (SELECT ${communicationAccess(actor, actor.session, admin)} AS allowed) g
			LEFT JOIN LATERAL (
				SELECT c.email FROM access_account_contact(${actor.accountId}::uuid) c
				WHERE g.allowed AND c.verified
			) u ON true`),
	) as { allowed?: boolean; email?: string | null };
	if (row?.allowed !== true || !row.email) deny("access_denied");
	return row.email.trim().toLowerCase();
}

const ownPerson = (actor: Actor) =>
	sql`p.linked_account_id = ${actor.accountId}::uuid AND p.tenant_id = ${actor.plantId}::uuid AND p.state = 'live'`;

export function listOwnSuppression(
	db: Database | Transaction,
	authority: RequestActor,
	raw: unknown,
	keys: DeliveryKeys,
) {
	return readReply(async () => {
		const input = parse(c.listSuppressionRequest, raw);
		const actor = readerOf(authority);
		const ready = keysOf(keys);
		const email = await accountEmail(db, actor, false);
		if (input.address.trim().toLowerCase() !== email) deny("access_denied");
		const hashValue = addressHash(ready.addressKey, email);
		const row = one(
			await db.execute(sql`SELECT s.id IS NOT NULL AND s.cleared_at IS NULL AS active,
				CASE WHEN s.cleared_at IS NULL THEN s.reason END AS reason,
				(SELECT min(${optedOutAtSql(sql`p.tenant_id`, sql`p.id`)}) FROM person p WHERE ${ownPerson(actor)}) AS opted_out_at,
				coalesce((
					SELECT jsonb_agg(jsonb_build_object(
						'at', to_char(a.occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
						'actorName', (SELECT p.display_name FROM person p
							WHERE p.linked_account_id = a.actor_id AND p.tenant_id = a.tenant_id AND p.state = 'live'
							ORDER BY p.id LIMIT 1),
						'reason', a.reason
					) ORDER BY a.occurred_at DESC, a.id DESC)
					FROM audit_event a WHERE a.subject_id = s.id AND a.kind = 'suppression_clear' AND a.reason IS NOT NULL
				), '[]'::jsonb) AS restores
				FROM (SELECT 1) seed LEFT JOIN suppression s ON s.address_hash = ${hashValue}`),
		) as { active: boolean; reason: string | null; opted_out_at: string | null; restores: unknown };
		return c.suppressionListResult.parse({
			address: email,
			active: row.active,
			reason: row.reason,
			optedOutAt: row.opted_out_at,
			restores: asJson(row.restores),
			suppressionClears: 0,
			newSends: 0,
		});
	});
}

export function restoreOwnSuppression(db: Database, authority: RequestActor, raw: unknown, keys: DeliveryKeys) {
	return readReply(async () => {
		const input = parse(c.restoreSuppressionRequest, raw);
		const actor = readerOf(authority);
		const ready = keysOf(keys);
		const email = await accountEmail(db, actor, false);
		const address = input.input.address.trim().toLowerCase();
		if (address !== email) deny("access_denied");
		const hashValue = addressHash(ready.addressKey, address);
		const auditId = randomUUID();
		const gate = communicationAccess(actor, actor.session, false);
		const updated = one(
			await db.execute(sql`WITH updated AS (
					UPDATE suppression SET cleared_at = clock_timestamp(), clear_operation_id = ${auditId}::uuid, revision = revision + 1
					WHERE address_hash = ${hashValue} AND cleared_at IS NULL
					AND ${gate}
					RETURNING id
				), audited AS (
					INSERT INTO audit_event (id, tenant_id, actor_id, action, kind, subject_type, subject_id, reason, event_key, metadata)
					SELECT ${auditId}::uuid, ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'mail.reconciled', 'suppression_clear', 'record',
						updated.id, ${input.input.reason}, ${"suppress/" + input.requestKey}, '{}'::jsonb
					FROM updated
					ON CONFLICT (subject_id, event_key) DO NOTHING
					RETURNING id
				), lifted AS (
					UPDATE person_email_opt_out o SET undone_at = clock_timestamp()
					WHERE o.plant_id = ${actor.plantId}::uuid AND o.undone_at IS NULL AND ${gate}
						AND o.person_id IN (
							SELECT p.id FROM person p WHERE ${ownPerson(actor)}
							UNION ALL
							SELECT q.id FROM person q JOIN person p ON q.merged_into_person_id = p.id AND q.tenant_id = p.tenant_id
							WHERE ${ownPerson(actor)}
						)
					RETURNING o.id
				)
				SELECT (SELECT count(*)::int FROM updated) AS clears, (SELECT count(*)::int FROM lifted) AS lifted`),
		) as { clears?: number; lifted?: number };
		return {
			suppressionClears: updated?.clears ?? 0,
			optOutsLifted: updated?.lifted ?? 0,
			newSends: 0,
		} satisfies z.output<typeof c.restoreSuppressionResult>;
	});
}

export function sendTransactionalMail(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
) {
	return readReply(async () => {
		const input = parse(c.sendTransactionalRequest, raw);
		const actor = requireActor(authority);
		const ready = keysOf(keys);
		const rendered = renderTransactional(input.input.purpose, input.input.token);
		const address = input.input.address.trim().toLowerCase();
		const id = randomUUID();
		const requestId = randomUUID();
		const attemptId = randomUUID();
		const logical = `password_reset/${actor.accountId}/${input.requestKey}`;
		const payloadHash = hash({ purpose: "password_reset", accountId: actor.accountId, address, from: ready.from });
		const resetKey = providerKey.parse(`password_reset/${payloadHash}/${input.requestKey}`);
		const sealed = seal(
			ready.encryptionKey,
			JSON.stringify({ subject: rendered.subject, text: rendered.text, html: rendered.html, from: ready.from }),
			`${actor.plantId}/${id}/password_reset`,
		);
		const sealedAddress = seal(ready.encryptionKey, address, `${actor.plantId}/${id}/address`);
		const hashValue = addressHash(ready.addressKey, address);
		const stored = one(
			await db.execute(sql`WITH gate AS (SELECT ${adminGate(actor)} AS allowed),
				ins AS (
					INSERT INTO mail (id, tenant_id, recipient_account_id, purpose, logical_key, payload_hash, audience_hash,
						frozen_payload, recipient_address_encrypted, address_hash, state, created_at)
					SELECT ${id}::uuid, ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'password_reset', ${logical}, ${payloadHash}, ${hashValue},
						${JSON.stringify({ v: 1, sealed })}::jsonb, ${sealedAddress}, ${hashValue},
						CASE WHEN EXISTS (SELECT 1 FROM suppression s WHERE s.address_hash = ${hashValue} AND s.cleared_at IS NULL)
							THEN 'refused' ELSE 'dispatched' END, clock_timestamp()
					FROM gate g WHERE g.allowed
					ON CONFLICT (tenant_id, logical_key) DO NOTHING
					RETURNING id, state
				), req AS (
					INSERT INTO mail_request (id, tenant_id, provider_key, request_hash, first_dispatched_at)
					SELECT ${requestId}::uuid, ${actor.plantId}::uuid, ${resetKey}, ${payloadHash}, clock_timestamp()
					FROM ins RETURNING id
				), mem AS (
					INSERT INTO mail_request_member (request_id, tenant_id, mail_id, position)
					SELECT r.id, ${actor.plantId}::uuid, i.id, 0 FROM req r JOIN ins i ON true RETURNING mail_id
				), attempt AS (
					INSERT INTO mail_attempt (id, tenant_id, request_id, attempt_number, claim_generation, started_at, outcome, completed_at)
					SELECT ${attemptId}::uuid, ${actor.plantId}::uuid, r.id, 1, 1, clock_timestamp(),
						CASE i.state WHEN 'refused' THEN 'refused' ELSE 'in_flight' END,
						CASE i.state WHEN 'refused' THEN clock_timestamp() END
					FROM req r JOIN ins i ON true RETURNING id
				), audited AS (
					INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, event_key, metadata, after_value)
					SELECT ${actor.plantId}::uuid, ${actor.accountId}::uuid, 'communication.send_intended', 'outcome', 'record', i.id,
						${"transactional/" + input.requestKey}, '{}'::jsonb, jsonb_build_object('purpose', 'password_reset')
					FROM ins i
					ON CONFLICT (subject_id, event_key) DO NOTHING
					RETURNING id
				)
				SELECT (SELECT allowed FROM gate) AS allowed, (SELECT state FROM ins) AS state`),
		) as { allowed?: boolean; state?: string | null };
		if (stored?.allowed !== true) deny("access_denied");
		let deliveryStatus: "unknown" | "accepted" | "refused" = stored.state === "refused" ? "refused" : "unknown";
		if (stored.state === "dispatched") {
			try {
				const batch = await transport.send(
					{
						key: resetKey,
						messages: [{ to: address, subject: rendered.subject, html: rendered.html, text: rendered.text }],
						scheduledAt: null,
					},
					signal(),
				);
				deliveryStatus =
					batch.outcome === "ids" && batch.ids[0] ? "accepted" : batch.outcome === "refused" ? "refused" : "unknown";
			} catch {
				deliveryStatus = "unknown";
			}
			const mailState =
				deliveryStatus === "accepted" ? "accepted" : deliveryStatus === "refused" ? "refused" : "unknown";
			await db.execute(sql`UPDATE mail SET state = ${mailState},
				accepted_at = CASE WHEN ${mailState} = 'accepted' THEN clock_timestamp() ELSE accepted_at END
				WHERE id = ${id}::uuid AND tenant_id = ${actor.plantId}::uuid`);
			await db.execute(sql`UPDATE mail_attempt SET outcome = ${deliveryStatus === "accepted" ? "accepted" : deliveryStatus === "refused" ? "refused" : "unknown"},
				completed_at = clock_timestamp() WHERE id = ${attemptId}::uuid`);
		}
		return { purposeMailAttempted: true, deliveryStatus, sentAt: null } satisfies z.output<
			typeof c.transactionalResult
		>;
	});
}

const churchClosing = (tenant: SQL) => sql`EXISTS (SELECT 1 FROM lifecycle_witness w
	WHERE w.opaque_subject_id = ${tenant} AND w.state IN ('pending_deletion', 'purging', 'purged'))`;

const claimedSchema = z.object({
	request_id: z.uuid(),
	tenant_id: z.uuid(),
	provider_key: providerKey,
	attempt_id: z.uuid(),
	communication_id: z.uuid(),
	members: z.array(
		z.object({
			position: z.number().int(),
			id: z.uuid(),
			state: z.string(),
			personId: z.uuid().nullable(),
			name: z.string().nullable(),
			leftOut: leftOutValue,
			payload: sealedPayload.nullable(),
			address: z.string().nullable(),
			guardians: z.array(guardianRow.extend({ copy: z.uuid().nullable(), copyState: z.string().nullable() })),
		}),
	),
});
type Claimed = z.infer<typeof claimedSchema>;

async function claimDue(db: Database) {
	const raw = one(
		await db.execute(sql`WITH pick AS MATERIALIZED (
				SELECT mem.request_id FROM mail m
				JOIN mail_request_member mem ON mem.mail_id = m.id AND mem.tenant_id = m.tenant_id
				WHERE m.purpose = 'communication' AND m.state = 'scheduled' AND m.scheduled_at IS NOT NULL
					AND m.scheduled_at <= clock_timestamp() AND NOT ${churchClosing(sql`m.tenant_id`)}
					AND ${hasMailingAddressSql(sql`m.tenant_id`)}
				ORDER BY m.scheduled_at, mem.request_id
				LIMIT 1
			), locked AS MATERIALIZED (
				SELECT r.id, r.tenant_id, r.provider_key FROM mail_request r
				WHERE r.id IN (SELECT request_id FROM pick)
				FOR UPDATE SKIP LOCKED
			), decided AS MATERIALIZED (
				SELECT m.id, mem.position,
					(${optedOutSql(sql`m.tenant_id`, sql`m.recipient_person_id`)}
						OR ${optedOutSinceSql(sql`m.tenant_id`, sql`m.recipient_person_id`, sql`m.created_at`)}) AS unsubscribed,
					${childSql(sql`m.tenant_id`, sql`m.recipient_person_id`)} AS child,
					(SELECT p.display_name FROM person p WHERE p.id = m.recipient_person_id AND p.tenant_id = m.tenant_id) AS name,
					coalesce((SELECT jsonb_agg(jsonb_build_object('id', gad.id, 'displayName', gad.display_name, 'email', gad.email,
						'optedOut', ${optedOutSql(sql`m.tenant_id`, sql`gad.id`)}, 'copy', gm.id, 'copyState', gm.state)
						ORDER BY gad.display_name, gad.id)
						FROM ${linksOf(
							sql`m.tenant_id`,
							sql`m.recipient_person_id`,
							sql`true`,
							sql`LEFT JOIN mail gm ON gm.tenant_id = gcx.plant_id AND gm.communication_id = m.communication_id
								AND gm.recipient_person_id = gad.id`,
						)}), '[]'::jsonb) AS guardians,
					EXISTS (SELECT 1 FROM suppression s WHERE s.address_hash = m.address_hash AND s.cleared_at IS NULL) AS blocked
				FROM locked r
				JOIN mail_request_member mem ON mem.request_id = r.id AND mem.tenant_id = r.tenant_id
				JOIN mail m ON m.id = mem.mail_id AND m.tenant_id = mem.tenant_id
				WHERE m.state = 'scheduled'
			), flipped AS (
				UPDATE mail m SET
					state = CASE WHEN d.child OR d.unsubscribed OR d.blocked THEN 'refused' ELSE 'dispatched' END,
					refusal = CASE WHEN d.child THEN 'child' WHEN d.unsubscribed THEN 'unsubscribed' END,
					scheduled_at = NULL
				FROM decided d
				WHERE m.id = d.id AND m.state = 'scheduled'
				RETURNING m.id, m.state, m.refusal, m.recipient_person_id, m.frozen_payload, m.recipient_address_encrypted,
					m.logical_key, d.position, d.name, d.guardians
			)
			SELECT r.id AS request_id, r.tenant_id, r.provider_key,
				(SELECT a.id FROM mail_attempt a WHERE a.request_id = r.id AND a.attempt_number = 1) AS attempt_id,
				(SELECT split_part(f.logical_key, '/', 2) FROM flipped f LIMIT 1) AS communication_id,
				coalesce((SELECT jsonb_agg(jsonb_build_object('position', f.position, 'id', f.id, 'state', f.state,
					'personId', f.recipient_person_id, 'leftOut', f.refusal, 'name', f.name, 'guardians', f.guardians,
					'payload', f.frozen_payload, 'address', f.recipient_address_encrypted) ORDER BY f.position)
					FROM flipped f), '[]'::jsonb) AS members
			FROM locked r
			WHERE EXISTS (SELECT 1 FROM flipped)`),
	);
	return raw
		? claimedSchema.parse({ ...(raw as object), members: asJson((raw as { members: unknown }).members) })
		: null;
}

const closedCopy = new Set(["refused", "failed", "cancelled"]);

function batchGroups(communicationId: string, rows: readonly { batch: number; payload_hash: string }[]) {
	return Array.from({ length: Math.ceil(rows.length / c.MAIL_BATCH_LIMIT) }, (_, batch) => {
		const requestHash = hash(rows.filter((row) => row.batch === batch).map((row) => row.payload_hash));
		return {
			batch,
			id: randomUUID(),
			attempt: randomUUID(),
			provider_key: providerKey.parse(`communication/${communicationId}/${requestHash}`),
			request_hash: requestHash,
		};
	});
}

async function routeClaimed(db: Database, keys: ReturnType<typeof keysOf>, claimed: Claimed): Promise<Batch[]> {
	const routes = claimed.members.flatMap((row) => {
		if (row.leftOut !== "child") return [];
		const guardians = row.guardians.filter(
			(guardian): guardian is Guardian & typeof guardian =>
				usable(guardian) && (!guardian.copyState || !closedCopy.has(guardian.copyState)),
		);
		return guardians.length ? [{ row, child: { displayName: row.name ?? "" }, guardians }] : [];
	});
	const [first] = routes;
	if (!first) return [];
	const tenant = claimed.tenant_id;
	const found = z
		.object({
			subject: z.string(),
			body_html: z.string(),
			church_name: z.string().nullable(),
			church_address: z.unknown().nullable(),
		})
		.parse(
			one(
				await db.execute(sql`SELECT c.subject, c.body_html, (SELECT pl.name FROM plant pl WHERE pl.id = c.plant_id) AS church_name,
					${churchAddressSql(sql`c.plant_id`)} AS church_address
					FROM communication c WHERE c.id = ${claimed.communication_id}::uuid AND c.plant_id = ${tenant}::uuid`),
			),
		);
	const content = {
		id: claimed.communication_id,
		subject: found.subject,
		body: found.body_html,
		churchName: found.church_name ?? "",
		mailingAddress: churchMailingAddress(found.church_address),
	};
	const rows = byGuardian(routes, (guardian) => !!guardian.copy).map(({ guardian, children }, index) => ({
		...renderCopy(keys, tenant, content, guardian, { token: null, guardianOf: children }),
		batch: Math.floor(index / c.MAIL_BATCH_LIMIT),
		position: index % c.MAIL_BATCH_LIMIT,
	}));
	const copyOf = new Map<string, string>(rows.map((row) => [row.person, row.id]));
	for (const { guardians } of routes)
		for (const guardian of guardians) if (guardian.copy) copyOf.set(guardian.id, guardian.copy);
	const links = routes.map(({ row, guardians }) => ({
		child: row.id,
		guardians: guardians.flatMap((guardian) => copyOf.get(guardian.id) ?? []),
	}));
	const groups = batchGroups(claimed.communication_id, rows);
	const stored = z.object({ written: z.array(z.object({ id: z.uuid(), state: z.string() })) }).parse(
		one(
			await db.execute(sql`WITH gate AS (SELECT NOT ${churchClosing(sql`${tenant}::uuid`)} AS allowed),
			input AS (
				SELECT * FROM jsonb_to_recordset(${JSON.stringify(rows.map(({ id, person, logical_key, payload_hash, address_hash, payload, address, batch, position }) => ({ id, person, logical_key, payload_hash, address_hash, payload, address, batch, position })))}::jsonb) AS i(
					id uuid, person uuid, logical_key text, payload_hash text, address_hash text, payload jsonb, address text, batch int, position int
				)
			),
			requests AS (
				SELECT * FROM jsonb_to_recordset(${JSON.stringify(groups)}::jsonb) AS q(
					batch int, id uuid, attempt uuid, provider_key text, request_hash text
				)
			),
			ins_mail AS (
				INSERT INTO mail (id, tenant_id, recipient_person_id, purpose, communication_id, logical_key, payload_hash, audience_hash,
					frozen_payload, recipient_address_encrypted, address_hash, state, created_at, guardian_copy)
				SELECT i.id, ${tenant}::uuid, i.person, 'communication', ${claimed.communication_id}::uuid, i.logical_key, i.payload_hash,
					(SELECT cm.audience_hash FROM mail cm WHERE cm.id = ${first.row.id}::uuid AND cm.tenant_id = ${tenant}::uuid),
					i.payload, i.address, i.address_hash,
					CASE WHEN EXISTS (
						SELECT 1 FROM suppression s WHERE s.address_hash = i.address_hash AND s.cleared_at IS NULL
					) THEN 'refused' ELSE 'dispatched' END,
					clock_timestamp(), true
				FROM input i
				JOIN gate g ON g.allowed
				ON CONFLICT (tenant_id, logical_key) DO NOTHING
				RETURNING id, state
			),
			ins_req AS (
				INSERT INTO mail_request (id, tenant_id, provider_key, request_hash, first_dispatched_at)
				SELECT q.id, ${tenant}::uuid, q.provider_key, q.request_hash, clock_timestamp()
				FROM requests q
				WHERE EXISTS (SELECT 1 FROM input i JOIN ins_mail m ON m.id = i.id WHERE i.batch = q.batch)
				RETURNING id
			),
			ins_mem AS (
				INSERT INTO mail_request_member (request_id, tenant_id, mail_id, position)
				SELECT r.id, ${tenant}::uuid, m.id, i.position
				FROM ins_req r
				JOIN requests q ON q.id = r.id
				JOIN input i ON i.batch = q.batch
				JOIN ins_mail m ON m.id = i.id
				RETURNING mail_id
			),
			ins_attempt AS (
				INSERT INTO mail_attempt (id, tenant_id, request_id, attempt_number, claim_generation, started_at, outcome, completed_at)
				SELECT q.attempt, ${tenant}::uuid, r.id, 1, 1, clock_timestamp(),
					CASE WHEN bool_or(m.state = 'dispatched') THEN 'in_flight' ELSE 'refused' END,
					CASE WHEN bool_or(m.state = 'dispatched') THEN NULL ELSE clock_timestamp() END
				FROM ins_req r
				JOIN requests q ON q.id = r.id
				JOIN input i ON i.batch = q.batch
				JOIN ins_mail m ON m.id = i.id
				GROUP BY q.attempt, r.id
				RETURNING outcome
			),
			links AS (
				SELECT l.child, array(
					SELECT g FROM unnest(l.guardians) g
					WHERE g IN (SELECT id FROM ins_mail) OR g NOT IN (SELECT id FROM input)
				) AS kept
				FROM jsonb_to_recordset(${JSON.stringify(links)}::jsonb) AS l(child uuid, guardians uuid[])
			),
			routed AS (
				UPDATE mail m SET refusal = 'guardian', guardian_mail_ids = l.kept
				FROM links l
				JOIN gate g ON g.allowed
				WHERE m.id = l.child AND m.tenant_id = ${tenant}::uuid AND m.state = 'refused' AND m.refusal = 'child'
					AND cardinality(l.kept) > 0
				RETURNING m.id
			)
			SELECT coalesce((SELECT jsonb_agg(jsonb_build_object('id', m.id, 'state', m.state)) FROM ins_mail m), '[]'::jsonb) AS written,
				(SELECT count(*) FROM ins_mem) AS members_written,
				(SELECT count(*) FROM ins_attempt) AS attempts,
				(SELECT count(*) FROM routed) AS routed`),
		),
	);
	const written = new Map(stored.written.map((row) => [row.id, row.state]));
	return groups.flatMap((group) => {
		const members = rows.filter((row) => row.batch === group.batch && written.has(row.id));
		if (!members.length) return [];
		return [
			{
				requestId: group.id,
				attemptId: group.attempt,
				providerKey: group.provider_key,
				expired: false,
				members: members.map((row) => ({
					id: row.id,
					position: row.position,
					state: written.get(row.id) ?? "refused",
					personId: row.person,
					provider: null,
					scheduledAt: null,
					cancelRequested: false,
					leftOut: null,
				})),
				messages: new Map(
					members.flatMap((row) =>
						written.get(row.id) === "dispatched" && row.message ? [[row.position, row.message] as const] : [],
					),
				),
			},
		];
	});
}

export async function runDueScheduled(
	db: Database,
	transport: DeliveryTransport,
	keys: DeliveryKeys,
	limit: number,
	until: number,
): Promise<number> {
	const ready = keysOf(keys);
	let handled = 0;
	while (handled < limit && Date.now() < until) {
		const claimed = await claimDue(db);
		if (!claimed) break;
		handled += 1;
		const who: Recorder = {
			plantId: claimed.tenant_id,
			gate: sql`NOT ${churchClosing(sql`${claimed.tenant_id}::uuid`)}`,
			actorId: null,
		};
		const members: Member[] = claimed.members.map((row) => ({
			id: row.id,
			position: row.position,
			state: row.state,
			personId: row.personId,
			provider: null,
			scheduledAt: null,
			cancelRequested: false,
			leftOut: row.leftOut,
		}));
		const batch: Batch = {
			requestId: claimed.request_id,
			attemptId: claimed.attempt_id,
			providerKey: claimed.provider_key,
			expired: false,
			members,
			messages: new Map(
				claimed.members
					.filter((row) => row.state === "dispatched")
					.map((row) => [row.position, openFrozen(ready.encryptionKey, claimed.tenant_id, row)]),
			),
		};
		const copies = await routeClaimed(db, ready, claimed);
		const answered: Answered[] = [];
		const settle: ((db: Database) => Promise<void>)[] = [];
		for (const next of [batch, ...copies]) {
			const result = await handOffBatch(transport, next);
			if (next === batch || result) answered.push({ batch: next, updates: result?.updates ?? [] });
			if (result?.afterRecord) settle.push(result.afterRecord);
		}
		await record(db, who, claimed.communication_id, answered);
		for (const after of settle) await after(db);
	}
	return handled;
}

const heldSchema = z.array(
	z.object({ id: z.uuid(), tenant_id: z.uuid(), provider_message_id: z.string(), communication_id: z.uuid() }),
);

export async function cancelUnsubscribedHeld(db: Database, transport: DeliveryTransport, limit: number) {
	const held = heldSchema.parse(
		(
			await db.execute(sql`SELECT m.id, m.tenant_id, m.provider_message_id, split_part(m.logical_key, '/', 2) AS communication_id
				FROM mail m
				WHERE m.purpose = 'communication' AND m.state = 'accepted' AND m.provider_message_id IS NOT NULL
					AND m.scheduled_at IS NOT NULL AND m.scheduled_at > clock_timestamp()
					AND m.sent_at IS NULL AND m.delivered_at IS NULL
					AND ${optedOutSql(sql`m.tenant_id`, sql`m.recipient_person_id`)}
					AND NOT ${churchClosing(sql`m.tenant_id`)}
				ORDER BY m.scheduled_at, m.id
				LIMIT ${limit}`)
		).rows,
	);
	if (!held.length) return 0;
	let replies: readonly ProviderAnswer[];
	try {
		replies = await transport.cancel(
			held.map((row) => row.provider_message_id),
			signal(),
		);
	} catch {
		return 0;
	}
	const answers = held.flatMap((row, index) => {
		const outcome = replies[index]?.outcome ?? "unknown";
		return outcome === "unknown"
			? []
			: [{ id: row.id, tenant: row.tenant_id, communication: row.communication_id, outcome }];
	});
	if (!answers.length) return 0;
	await db.execute(sql`WITH input AS (
			SELECT * FROM jsonb_to_recordset(${JSON.stringify(answers)}::jsonb) AS x(id uuid, tenant uuid, communication uuid, outcome text)
		), updated AS (
			UPDATE mail m SET
				state = CASE WHEN x.outcome = 'sent' THEN 'sent' ELSE 'refused' END,
				refusal = CASE WHEN x.outcome = 'sent' THEN NULL ELSE 'unsubscribed' END,
				cancel_confirmed_at = CASE WHEN x.outcome = 'done' THEN clock_timestamp() ELSE m.cancel_confirmed_at END,
				sent_at = CASE WHEN x.outcome = 'sent' THEN coalesce(m.sent_at, clock_timestamp()) ELSE m.sent_at END
			FROM input x
			WHERE m.id = x.id AND m.tenant_id = x.tenant AND m.state = 'accepted'
			RETURNING m.id, m.tenant_id, x.communication, x.outcome
		)
		INSERT INTO audit_event (tenant_id, system_cause, action, kind, subject_type, subject_id, event_key, metadata, after_value)
		SELECT u.tenant_id, 'mail_transport', 'mail.cancelled', 'outcome', 'record', u.communication,
			'unsubscribed-cancel/' || u.id::text, '{}'::jsonb, jsonb_build_object('outcome', u.outcome)
		FROM updated u
		ON CONFLICT (subject_id, event_key) DO NOTHING`);
	return answers.length;
}
