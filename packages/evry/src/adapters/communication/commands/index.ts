import type { Database } from "@everyfield/db/client";
import type { WriteTx } from "@everyfield/domain/access";
import { sql, type SQL } from "@everyfield/db/query";
import { RequestActor } from "@everyfield/domain/access";
import {
	audiencePeople,
	communicationWriter,
	recipientsDigest,
	type CommunicationContext,
	type CommunicationReply,
} from "@everyfield/domain/communication";
import {
	escapeHtml,
	recipientOutcome,
	renderBody,
	sanitizeHtml,
	systemTemplate,
	templateCategories,
	usesRsvpLink,
	type MailReport,
} from "@everyfield/contracts/communication";
import { meetingOpenSql } from "@everyfield/domain/meetings";
import { z } from "zod";
import type { PeopleContext } from "@everyfield/contracts/people";
import type { EvryActor } from "../../../context/actor.ts";
import {
	savedInput,
	savedRevision,
	type EffectResult,
	type MailPort,
	type ReviewContext,
	type ReviewedWrite,
} from "../../../proposals/types.ts";
import { held, resendCandidates, unanswered, untouchedMail } from "../reads/index.ts";
import {
	audienceAddresses,
	audienceInput,
	audienceRefusal,
	classifiedPeople,
	getsItCount,
	heldCount,
	leftOutCount,
	leftOutIds,
	leftOutPeople,
	recipientNames,
	type AudienceValue,
} from "../audience.ts";
import { gatedTransaction } from "@everyfield/domain/operations";
import { present } from "../../../runtime/captured.ts";
import { EvryRefusal } from "../../../context/errors.ts";
import { localTime as localStamp, ownerZone } from "../../clock.ts";

const ownerOrAdmin = (actor: EvryActor) =>
	actor.owner.kind === "plant" && (actor.role === "owner" || actor.role === "admin");

const zone = sql`(SELECT pl.timezone FROM plant pl WHERE pl.id=c.plant_id)`;
const iso = (column: SQL) => sql`to_char(${column} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const message = sql`jsonb_build_object('kind','message','id',c.id,'label',coalesce(nullif(c.subject,''),'Untitled draft'))`;
const change = (field: string, before: SQL | null, after: SQL) =>
	sql`jsonb_build_object('field',${field}::text,'before',${before ?? sql`NULL::jsonb`},'after',${after})`;
const instantAt = (at: SQL) => sql`jsonb_build_object('at',${iso(at)},'zone',${zone})`;
const audienceShape = (plantId: string, audience: AudienceValue, hashes: Record<string, string> | null) =>
	sql`(WITH ${classifiedPeople(plantId, audience, hashes)}
		SELECT jsonb_build_object('groups',${JSON.stringify(audience.groups)}::jsonb,'teamIds',${JSON.stringify(audience.teamIds)}::jsonb,
		'personIds',${JSON.stringify(audience.personIds)}::jsonb,
		'recipients',(SELECT count(*) FROM people WHERE btrim(coalesce(email,''))<>''),
		'noAddress',(SELECT count(*) FROM people WHERE btrim(coalesce(email,''))=''),
		'getsIt',${getsItCount},'leftOut',${leftOutCount}))`;
const hashesOf = async (context: ReviewContext, plantId: string, audience: AudienceValue) =>
	context.mail ? (await audienceAddresses(context.db, plantId, audience, context.mail.keys.addressKey)).hashes : null;

const localTime = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
	.describe("The church's local date and time, like 2026-11-06T09:00, never a zone or offset");
const messageId = z.uuid().describe("A message id from communication.list");

export const readable = (html: string) =>
	sanitizeHtml(html)
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
		.replace(/<[^>]+>/g, "")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">")
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&amp;", "&")
		.trim();

export const paragraphs = (text: string) =>
	text
		.split(/\n{2,}/)
		.map((block) => block.trim())
		.filter(Boolean)
		.map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br>")}</p>`)
		.join("");

const acceptedWindow = (at: SQL): SQL =>
	sql`CASE WHEN ${at} < clock_timestamp() THEN 'That time has already passed. Pick a time from now on.'
		WHEN ${at} > clock_timestamp() + interval '30 days' THEN 'Everyfield can hold an email for up to 30 days. Pick a time within the next 30 days.' END`;
const withRefusal = (refusal: SQL, review: SQL): SQL =>
	sql`${review} || CASE WHEN ${refusal} IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('refusal',${refusal}) END`;

const savedDelete = z.strictObject({
	expectedRevision: z.string(),
	input: z.strictObject({ communicationId: z.uuid() }),
});
const savedCancel = savedDelete.extend({ untouched: z.int() });
const savedTime = savedCancel.extend({ input: z.strictObject({ communicationId: z.uuid(), scheduledAt: z.string() }) });
const savedSchedule = savedCancel.extend({
	leftOut: z.array(z.uuid()),
	input: z.strictObject({ communicationId: z.uuid(), scheduledAt: z.string(), recipientsDigest: z.string() }),
});
const untouched = sql.raw(untouchedMail("c"));

const done = (reply: CommunicationReply<{ communicationId: string; revision: string }>): EffectResult =>
	reply.status === "ok"
		? { receiptId: reply.value.communicationId, revision: reply.value.revision }
		: { refused: reply.error.code };

async function recipientOutcomes(db: Database, authority: RequestActor, communicationId: string) {
	const plantId = authority.actor.context.owner.id;
	const r = await db.execute(
		sql`SELECT coalesce(p.display_name,'Unknown') AS name,
				CASE m.state WHEN 'cancelled' THEN 'cancelled' WHEN 'sent' THEN 'sent' ELSE 'open' END AS outcome
			FROM mail m LEFT JOIN person p ON p.id=m.recipient_person_id
			WHERE m.tenant_id=${plantId}::uuid AND m.logical_key LIKE ${"communication/" + communicationId + "/%"}
				AND m.state NOT IN ('refused','failed')
			ORDER BY lower(p.display_name) COLLATE "C",p.id`,
	);
	return z.array(z.strictObject({ name: z.string(), outcome: recipientOutcome })).parse(r.rows);
}

const draftInput = z.strictObject({
	subject: z.string().trim().min(1).max(200),
	body: z.string().trim().min(1).max(20_000).describe("Plain text. A blank line starts a new paragraph."),
	audience: audienceInput,
});
export const saveDraft: ReviewedWrite<z.infer<typeof draftInput>> = {
	operation: "communication.saveDraft",
	description:
		"Propose saving a new email draft with its subject, audience and body. The draft is saved in Messages and nothing is sent. Nothing changes until the user approves the exact review.",
	input: draftInput,
	allowed: ownerOrAdmin,
	async review(actor, value, context) {
		const html = paragraphs(value.body);
		const hashes = await hashesOf(context, actor.owner.id, value.audience);
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
				${change("subject", null, sql`${JSON.stringify(value.subject)}::jsonb`)},
				${change("audience", null, audienceShape(actor.owner.id, value.audience, hashes))},
				${change("body", null, sql`${JSON.stringify(readable(html))}::jsonb`)})) AS review,
			jsonb_build_object('input',jsonb_build_object('subject',${value.subject}::text,'bodyHtml',${html}::text,'audience',${JSON.stringify(value.audience)}::jsonb)) AS args`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const { input } = savedInput.parse(args);
		return done(await communicationWriter.saveDraft(tx, context, { requestKey: `${effectKey}:draft`, input }));
	},
};

const scheduleInput = z.strictObject({
	communicationId: messageId,
	sendAt: localTime,
	sendAtOffset: z
		.string()
		.regex(/^[+-]\d{2}:\d{2}$/)
		.optional()
		.describe("Only when the time happens twice that day (calendar.resolve said ambiguous): the offset the user chose"),
});
type SendTime = z.infer<typeof scheduleInput>;
function sendInstant(value: SendTime) {
	const local = sql`${value.sendAt}::timestamp`;
	const at = value.sendAtOffset
		? sql`(${value.sendAt + ":00" + value.sendAtOffset}::timestamptz)`
		: sql`(${local} AT TIME ZONE ${zone})`;
	const twice = sql`(((${at}-interval '1 hour') AT TIME ZONE ${zone})=${local} OR ((${at}+interval '1 hour') AT TIME ZONE ${zone})=${local}
		OR ((${at}-interval '30 minutes') AT TIME ZONE ${zone})=${local} OR ((${at}+interval '30 minutes') AT TIME ZONE ${zone})=${local})`;
	const refusal = sql`CASE WHEN (${at} AT TIME ZONE ${zone})<>${local} THEN ${
		value.sendAtOffset
			? "That time doesn't have that offset in the church's time zone. Check the time again."
			: "That time doesn't exist in the church's time zone that day: the clocks skip it. Pick another time."
	}::text
		WHEN ${value.sendAtOffset ?? null}::text IS NULL AND ${twice} THEN 'That time happens twice that day as the clocks fall back. Say which one you mean.' END`;
	return { at, refusal };
}
const SAMPLE_NAME = "RECIPIENT_NAME_TOKEN_7F3A";

export async function audienceFacts(context: ReviewContext, plantId: string, audience: AudienceValue) {
	const { mail } = context;
	if (!mail) return null;
	const { people, hashes } = await audienceAddresses(context.db, plantId, audience, mail.keys.addressKey);
	return { audience, hashes, digest: recipientsDigest(people) };
}

type Handoff = Awaited<ReturnType<typeof communicationWriter.handOffScheduled>>;
function scheduleReport(sent: Handoff, scheduledAt: string, leftOut?: number): MailReport {
	if (sent.status !== "ok")
		return {
			kind: "schedule",
			confirmation: "refused",
			scheduledAt,
			accepted: 0,
			refused: 0,
			unknown: 0,
			code: sent.error.code,
		};
	const v = sent.value;
	return {
		kind: "schedule",
		confirmation: v.acceptedCount > 0 ? "confirmed" : v.unknownCount > 0 ? "not_confirmed" : "refused",
		scheduledAt,
		accepted: v.acceptedCount,
		refused: v.rejectedCount,
		unknown: v.unknownCount,
		...(leftOut === undefined ? {} : { waiting: v.acceptedCount, leftOut }),
	};
}

export const schedule: ReviewedWrite<z.infer<typeof scheduleInput>> = {
	operation: "communication.scheduleReviewed",
	description:
		"Propose scheduling a saved draft for a send time in the church's time zone, within the next 30 days. The review lists who gets it, who is left out and why, and the exact content. Nothing is sent until the user approves.",
	input: scheduleInput,
	allowed: ownerOrAdmin,
	sendsMail: true,
	async review(actor, value, context): Promise<SQL | null> {
		const found = await context.db.execute(
			sql`SELECT c.audience,c.body_html,c.revision::text AS revision FROM communication c
				WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid AND c.state IN ('draft','reviewed')`,
		);
		if (!found.rows.length) return null;
		const draft = z
			.strictObject({ audience: z.unknown(), body_html: z.string().nullable(), revision: z.string() })
			.parse(found.rows[0]);
		const facts = await audienceFacts(context, actor.owner.id, audienceInput.parse(draft.audience ?? {}));
		if (!facts) return null;
		const content = draft.body_html ? readable(renderBody(draft.body_html, { name: SAMPLE_NAME, rsvp_link: "" })) : "";
		const { at, refusal: clock } = sendInstant(value);
		const refusal = sql`coalesce(${clock},${acceptedWindow(at)},
			CASE WHEN coalesce(c.subject,'')='' OR coalesce(c.body_html,'')='' THEN 'The draft needs a subject and a body before it can be scheduled.' END,
			${audienceRefusal})`;
		return sql`WITH c AS (
				SELECT * FROM communication WHERE id=${value.communicationId}::uuid AND plant_id=${actor.owner.id}::uuid
					AND state IN ('draft','reviewed') AND revision=${draft.revision}::bigint
			), ${classifiedPeople(actor.owner.id, facts.audience, facts.hashes)}
			SELECT ${withRefusal(
				refusal,
				sql`jsonb_build_object('target',${message},'changes',jsonb_build_array(
					${change("subject", null, sql`to_jsonb(c.subject)`)},
					${change("recipients", null, recipientNames)},
					${change("leftOut", null, leftOutPeople)},
					${change("content", null, sql`to_jsonb(replace(${content}::text, ${SAMPLE_NAME}::text, coalesce((SELECT name FROM classified WHERE reason IS NULL ORDER BY lower(name) COLLATE "C", id LIMIT 1), '')))`)},
					${change("sendAt", null, instantAt(at))}))`,
			)} AS review,
			jsonb_build_object('expectedRevision',c.revision::text,'untouched',${untouched},'leftOut',${leftOutIds},
				'input',jsonb_build_object('communicationId',c.id,'scheduledAt',${iso(at)},'recipientsDigest',${facts.digest}::text)) AS args
			FROM c`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedSchedule.parse(args);
		return done(
			await communicationWriter.scheduleReviewed(tx, context, {
				requestKey: `${effectKey}:schedule`,
				expectedRevision: saved.expectedRevision,
				input: saved.input,
			}),
		);
	},
	async reach(db, authority, args, effectKey, first, mail): Promise<EffectResult> {
		const saved = savedSchedule.parse(args);
		const { communicationId, scheduledAt } = saved.input;
		const sent = await communicationWriter.handOffScheduled(
			db,
			authority,
			{
				requestKey: `${effectKey}:send`,
				expectedRevision: first.revision,
				input: { communicationId, leftOut: saved.leftOut },
			},
			mail.transport,
			mail.keys,
		);
		return { ...first, report: scheduleReport(sent, scheduledAt, saved.leftOut.length) };
	},
	async check(db, authority, args, keys, mail): Promise<EffectResult> {
		const saved = savedSchedule.parse(args);
		const { communicationId, scheduledAt } = saved.input;
		const asked = await communicationWriter.reconcileProviderOutcome(
			db,
			authority,
			{ requestKey: `${keys.checkKey}:send`, expectedRevision: keys.revision, input: { communicationId } },
			mail.transport,
			mail.keys,
		);
		if (asked.status !== "ok") return { refused: asked.error.code };
		return { receiptId: communicationId, revision: keys.revision, report: scheduleReport(asked, scheduledAt) };
	},
};

async function moveTime(
	db: Database,
	authority: RequestActor,
	args: unknown,
	requestKey: string,
	mail: MailPort,
): Promise<EffectResult> {
	const saved = savedTime.parse(args);
	const { communicationId, scheduledAt } = saved.input;
	const found = await db.execute(
		sql`SELECT c.revision::text AS revision,${iso(sql`c.scheduled_at`)} AS scheduled_at FROM communication c
			WHERE c.id=${communicationId}::uuid AND c.plant_id=${authority.actor.context.owner.id}::uuid`,
	);
	const now = z
		.strictObject({ revision: z.string(), scheduled_at: z.string().nullable() })
		.optional()
		.parse(found.rows[0]);
	const expectedRevision = now?.scheduled_at === scheduledAt ? now.revision : saved.expectedRevision;
	const moved = await communicationWriter.rescheduleDispatched(
		db,
		authority,
		{ requestKey, expectedRevision, input: { communicationId, scheduledAt } },
		mail.transport,
	);
	if (moved.status !== "ok") return { refused: moved.error.code };
	const v = moved.value;
	return {
		receiptId: communicationId,
		revision: expectedRevision,
		report: {
			kind: "reschedule",
			confirmation: v.rescheduleStatus !== "accepted" ? "not_confirmed" : v.confirmedCount > 0 ? "confirmed" : "none",
			scheduledAt: v.scheduledAt,
			open: v.openCount,
			sent: v.sentCount,
		},
	};
}
const checkedOnly =
	(saved: z.ZodType<{ expectedRevision: string; input: { communicationId: string } }>) =>
	async (_tx: WriteTx, _context: unknown, args: unknown): Promise<EffectResult> => {
		const { expectedRevision, input } = saved.parse(args);
		return { receiptId: input.communicationId, revision: expectedRevision };
	};

export const reschedule: ReviewedWrite<z.infer<typeof scheduleInput>> = {
	operation: "communication.rescheduleReviewed",
	description:
		"Propose moving a scheduled email to a new send time in the church's time zone, within the next 30 days. Recipients and content stay the same. The new time is shown only after the email service confirms it. Nothing changes until the user approves.",
	input: scheduleInput,
	allowed: ownerOrAdmin,
	review(actor, value) {
		const { at, refusal: clock } = sendInstant(value);
		const refusal = sql`coalesce(CASE WHEN ${unanswered}>0 THEN 'The email service has not answered about every recipient of this message, so the send time can''t change.' END,
			${clock},${acceptedWindow(at)})`;
		return sql`SELECT ${withRefusal(
			refusal,
			sql`jsonb_build_object('target',${message},'changes',jsonb_build_array(
					${change("subject", null, sql`to_jsonb(c.subject)`)},
					${change("recipientCount", null, sql`to_jsonb(${held})`)},
					${change("sendAt", instantAt(sql`c.scheduled_at`), instantAt(at))}))`,
		)} AS review,
			jsonb_build_object('expectedRevision',c.revision::text,'untouched',${untouched},'input',jsonb_build_object('communicationId',c.id,'scheduledAt',${iso(at)})) AS args
			FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid
				AND c.state='scheduled' AND ${held}>0`;
	},
	execute: checkedOnly(savedTime),
	reach: (db, authority, args, effectKey, _first, mail) => moveTime(db, authority, args, `${effectKey}:move`, mail),
	check: (db, authority, args, keys, mail) => moveTime(db, authority, args, `${keys.checkKey}:move`, mail),
};

const cancelInput = z.strictObject({ communicationId: messageId });
async function cancelStep(
	db: Database,
	authority: RequestActor,
	args: unknown,
	requestKey: string,
	mail: MailPort,
): Promise<EffectResult> {
	const saved = savedCancel.parse(args);
	const { communicationId } = saved.input;
	const cancelled = await communicationWriter.cancelScheduledReviewed(
		db,
		authority,
		{ requestKey, expectedRevision: saved.expectedRevision, input: { communicationId } },
		mail.transport,
	);
	if (cancelled.status !== "ok") return { refused: cancelled.error.code };
	const v = cancelled.value;
	const open = v.scheduledCancel === "reconcile";
	return {
		receiptId: communicationId,
		revision: saved.expectedRevision,
		report: {
			kind: "cancel",
			confirmation: v.scheduledCancel === "confirmed" ? "confirmed" : open ? "not_confirmed" : "none",
			cancelled: v.confirmedCount,
			sent: v.sentCount,
			open: v.openCount,
			...(open ? { people: await recipientOutcomes(db, authority, communicationId) } : {}),
		},
	};
}

export const cancel: ReviewedWrite<z.infer<typeof cancelInput>> = {
	operation: "communication.cancelScheduledReviewed",
	description:
		"Propose cancelling a scheduled email with the email service. The result says Cancelled only after the email service confirms. Nothing changes until the user approves.",
	input: cancelInput,
	allowed: ownerOrAdmin,
	review(actor, value) {
		return sql`SELECT jsonb_build_object('target',${message},'changes',jsonb_build_array(
					${change("subject", null, sql`to_jsonb(c.subject)`)},
					${change("sendAt", instantAt(sql`c.scheduled_at`), sql`NULL::jsonb`)},
					${change("recipientCount", null, sql`to_jsonb(${held})`)})) AS review,
			jsonb_build_object('expectedRevision',c.revision::text,'untouched',${untouched},'input',jsonb_build_object('communicationId',c.id)) AS args
			FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid
				AND c.state='scheduled' AND ${held}>0`;
	},
	execute: checkedOnly(savedCancel),
	reach: (db, authority, args, effectKey, _first, mail) => cancelStep(db, authority, args, `${effectKey}:cancel`, mail),
	check: (db, authority, args, keys, mail) => cancelStep(db, authority, args, `${keys.checkKey}:cancel`, mail),
};

const replaceInput = z.strictObject({
	communicationId: messageId,
	body: z
		.string()
		.trim()
		.min(1)
		.max(20_000)
		.optional()
		.describe("The new body as plain text, when the content changes"),
	audience: audienceInput.optional().describe("The new audience, when the recipients change"),
});

const savedReplace = savedCancel.extend({
	leftOut: z.array(z.uuid()),
	recipientsDigest: z.string(),
	input: z.strictObject({
		communicationId: z.uuid(),
		subject: z.string(),
		bodyHtml: z.string(),
		audience: audienceInput,
		meetingId: z.uuid().nullable(),
		scheduledAt: z.string(),
	}),
});

async function replaceStep(
	db: Database,
	authority: RequestActor,
	args: unknown,
	keys: { cancelKey: string; buildKey: string },
	mail: MailPort,
): Promise<EffectResult> {
	const saved = savedReplace.parse(args);
	const { input } = saved;
	const old = await communicationWriter.cancelScheduledReviewed(
		db,
		authority,
		{
			requestKey: keys.cancelKey,
			expectedRevision: saved.expectedRevision,
			input: { communicationId: input.communicationId },
		},
		mail.transport,
	);
	if (old.status !== "ok") return { refused: old.error.code };
	const counts = { cancelled: old.value.confirmedCount, sent: old.value.sentCount, open: old.value.openCount };
	const stopped = async (
		confirmation: "not_confirmed" | "blocked" | "refused",
		code?: string,
	): Promise<EffectResult> => ({
		receiptId: input.communicationId,
		revision: saved.expectedRevision,
		report: {
			kind: "replace_stopped",
			confirmation,
			...counts,
			people: await recipientOutcomes(db, authority, input.communicationId),
			...(code ? { code } : {}),
		},
	});
	const gate = await communicationWriter.replaceScheduledReviewed(db, authority, {
		requestKey: `${keys.cancelKey}:gate`,
		expectedRevision: saved.expectedRevision,
		input: { communicationId: input.communicationId },
	});
	if (gate.status !== "ok") return stopped("refused", gate.error.code);
	if (!gate.value.replacementAllowed) return stopped(counts.open > 0 ? "not_confirmed" : "blocked");
	const session = authority.session;
	const owner = authority.actor.context.owner;
	const scheduled = await gatedTransaction(db, async (tx) => {
		if (!(await RequestActor.claimWrite(tx, session, owner))) return null;
		const context: CommunicationContext = { session, selected: owner };
		const draft = await communicationWriter.saveDraft(tx, context, {
			requestKey: `${keys.buildKey}:draft`,
			input: {
				subject: input.subject,
				bodyHtml: input.bodyHtml,
				audience: input.audience,
				...(input.meetingId ? { meetingId: input.meetingId } : {}),
			},
		});
		if (draft.status !== "ok") return draft;
		return communicationWriter.scheduleReviewed(tx, context, {
			requestKey: `${keys.buildKey}:schedule`,
			expectedRevision: draft.value.revision,
			input: {
				communicationId: draft.value.communicationId,
				scheduledAt: input.scheduledAt,
				recipientsDigest: saved.recipientsDigest,
			},
		});
	});
	if (!scheduled) return stopped("refused", "access_denied");
	if (scheduled.status !== "ok") return stopped("refused", scheduled.error.code);
	const replacement = scheduled.value;
	const sent = await communicationWriter.handOffScheduled(
		db,
		authority,
		{
			requestKey: `${keys.buildKey}:send`,
			expectedRevision: replacement.revision,
			input: { communicationId: replacement.communicationId, leftOut: saved.leftOut },
		},
		mail.transport,
		mail.keys,
	);
	if (sent.status !== "ok") return stopped("refused", sent.error.code);
	const v = sent.value;
	if (v.acceptedCount === 0 && v.unknownCount === 0) return stopped("refused", "provider_refused");
	return {
		receiptId: replacement.communicationId,
		revision: replacement.revision,
		report: {
			kind: "replace",
			confirmation: v.acceptedCount > 0 ? "confirmed" : "not_confirmed",
			scheduledAt: input.scheduledAt,
			accepted: v.acceptedCount,
			refused: v.rejectedCount,
			unknown: v.unknownCount,
			waiting: v.acceptedCount,
			leftOut: saved.leftOut.length,
		},
	};
}

export const replace: ReviewedWrite<z.infer<typeof replaceInput>> = {
	operation: "communication.replaceScheduledReviewed",
	description:
		"Propose replacing the body or the audience of a scheduled email. The old send is cancelled first; the new one is scheduled at the same time only after the email service confirms every cancel. Nothing changes until the user approves.",
	input: replaceInput.refine(
		(v) => v.body !== undefined || v.audience !== undefined,
		"Change the body or the audience",
	),
	allowed: ownerOrAdmin,
	sendsMail: true,
	async review(actor, value, context): Promise<SQL | null> {
		const found = await context.db.execute(
			sql`SELECT c.body_html,c.audience FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid AND c.state='scheduled'`,
		);
		if (!found.rows.length) return null;
		const before = z.strictObject({ body_html: z.string().nullable(), audience: z.unknown() }).parse(found.rows[0]);
		const html = value.body === undefined ? null : paragraphs(value.body);
		const oldAudience = audienceInput.parse(before.audience ?? {});
		const facts = await audienceFacts(context, actor.owner.id, value.audience ?? oldAudience);
		if (!facts) return null;
		const changes: SQL[] = [
			change("subject", null, sql`to_jsonb(c.subject)`),
			change("sendAt", null, instantAt(sql`c.scheduled_at`)),
			change("recipientCount", null, sql`to_jsonb(${held})`),
			change("leftOut", null, leftOutPeople),
		];
		if (html !== null)
			changes.push(
				change(
					"body",
					sql`${JSON.stringify(readable(before.body_html ?? ""))}::jsonb`,
					sql`${JSON.stringify(readable(html))}::jsonb`,
				),
			);
		if (value.audience)
			changes.push(
				change(
					"audience",
					audienceShape(actor.owner.id, oldAudience, await hashesOf(context, actor.owner.id, oldAudience)),
					audienceShape(actor.owner.id, value.audience, facts.hashes),
				),
			);
		const needsMeeting = usesRsvpLink(html ?? before.body_html);
		const refusal = sql`coalesce(${acceptedWindow(sql`c.scheduled_at`)},
			CASE WHEN ${needsMeeting}::boolean AND NOT coalesce((SELECT ${meetingOpenSql("mt")} FROM meeting mt WHERE mt.id=c.meeting_id AND mt.plant_id=c.plant_id),false)
				THEN 'This email has an RSVP link, and its meeting is no longer open.' END,
			${audienceRefusal})`;
		return sql`WITH c AS (
				SELECT c.* FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid
					AND c.state='scheduled' AND ${held}>0
			), ${classifiedPeople(actor.owner.id, facts.audience, facts.hashes)}
			SELECT ${withRefusal(
				refusal,
				sql`jsonb_build_object('target',${message},'changes',jsonb_build_array(${sql.join(changes, sql`,`)}))`,
			)} AS review,
			jsonb_build_object('expectedRevision',c.revision::text,'untouched',${untouched},'leftOut',${leftOutIds},'recipientsDigest',${facts.digest}::text,
				'input',jsonb_build_object('communicationId',c.id,'subject',coalesce(c.subject,''),
				'bodyHtml',${html === null ? sql`coalesce(c.body_html,'')` : sql`${html}::text`},
				'audience',${value.audience ? sql`${JSON.stringify(value.audience)}::jsonb` : sql`coalesce(c.audience,'{}'::jsonb)`},
				'meetingId',c.meeting_id,'scheduledAt',${iso(sql`c.scheduled_at`)})) AS args
			FROM c`;
	},
	async recheck(tx, context, args) {
		const saved = savedReplace.parse(args);
		const now = await tx.execute(sql`SELECT ${audiencePeople(context.selected.id, saved.input.audience)} AS people`);
		const [row] = now.rows;
		if (!row) throw new Error("The audience query returned no row");
		return recipientsDigest(row.people) === saved.recipientsDigest ? null : "stale_review";
	},
	execute: checkedOnly(savedReplace),
	reach: (db, authority, args, effectKey, _first, mail) =>
		replaceStep(db, authority, args, { cancelKey: `${effectKey}:cancel`, buildKey: effectKey }, mail),
	check: (db, authority, args, keys, mail) =>
		replaceStep(db, authority, args, { cancelKey: `${keys.checkKey}:cancel`, buildKey: keys.effectKey }, mail),
};

const earliestSendAt = (now = Date.now()) => new Date(Math.ceil((now + 60_000) / 60_000) * 60_000).toISOString();

export async function scheduleNow(
	tx: WriteTx,
	context: PeopleContext,
	communicationId: string,
	revision: string,
	requestKey: string,
	recipients?: string,
): Promise<EffectResult> {
	const now = await tx.execute(
		sql`SELECT state,revision::text AS revision FROM communication WHERE id=${communicationId}::uuid AND plant_id=${context.selected.id}::uuid`,
	);
	const found = z.strictObject({ state: z.string(), revision: z.string() }).optional().parse(now.rows[0]);
	if (found?.state === "scheduled") return { receiptId: communicationId, revision: found.revision };
	return done(
		await communicationWriter.scheduleReviewed(tx, context, {
			requestKey,
			expectedRevision: revision,
			input: {
				communicationId,
				scheduledAt: earliestSendAt(),
				...(recipients ? { recipientsDigest: recipients } : {}),
			},
		}),
	);
}

export async function sendNow(
	db: Database,
	authority: RequestActor,
	first: { receiptId?: string; revision: string },
	requestKey: string,
	leftOut: string[],
	held: number,
	mail: MailPort,
): Promise<EffectResult> {
	if (!first.receiptId) return { refused: "not_found" };
	const sent = await communicationWriter.sendReviewed(
		db,
		authority,
		{ requestKey, expectedRevision: first.revision, input: { communicationId: first.receiptId, leftOut } },
		mail.transport,
		mail.keys,
	);
	return { ...first, report: sendReport(sent, leftOut.length, held) };
}
function sendReport(sent: Handoff, leftOut: number, held: number): MailReport {
	if (sent.status !== "ok")
		return {
			kind: "send",
			confirmation: "refused",
			accepted: 0,
			refused: 0,
			unknown: 0,
			leftOut,
			code: sent.error.code,
		};
	const v = sent.value;
	return {
		kind: "send",
		confirmation: v.acceptedCount > 0 ? "confirmed" : v.unknownCount > 0 ? "not_confirmed" : "refused",
		accepted: v.acceptedCount,
		refused: Math.max(0, v.rejectedCount + v.unsubscribedCount - held),
		unknown: v.unknownCount,
		leftOut,
	};
}
export async function checkSend(
	db: Database,
	authority: RequestActor,
	communicationId: string,
	keys: { checkKey: string; revision: string },
	leftOut: number,
	held: number,
	mail: MailPort,
): Promise<EffectResult> {
	const asked = await communicationWriter.reconcileProviderOutcome(
		db,
		authority,
		{ requestKey: `${keys.checkKey}:send`, expectedRevision: keys.revision, input: { communicationId } },
		mail.transport,
		mail.keys,
	);
	if (asked.status !== "ok") return { refused: asked.error.code };
	return { receiptId: communicationId, revision: keys.revision, report: sendReport(asked, leftOut, held) };
}

const sendInput = z.strictObject({
	communicationId: messageId.optional().describe("A saved draft to send. Leave it out to send a new email."),
	subject: z.string().trim().min(1).max(200).optional(),
	body: z.string().trim().min(1).max(20_000).optional().describe("Plain text. A blank line starts a new paragraph."),
	audience: audienceInput.optional(),
	meetingId: z.uuid().optional().describe("The meeting the email is about, from communication.preview"),
});
const savedSend = z.strictObject({
	expectedRevision: z.string().nullable(),
	untouched: z.int().optional(),
	leftOut: z.array(z.uuid()),
	held: z.number().int(),
	recipientsDigest: z.string(),
	input: z.union([
		z.strictObject({ communicationId: z.uuid() }),
		z.strictObject({
			subject: z.string(),
			bodyHtml: z.string(),
			audience: audienceInput,
			meetingId: z.uuid().nullable(),
		}),
	]),
});
const contentFor = (html: string) => readable(renderBody(html, { name: SAMPLE_NAME, rsvp_link: "" }));
const firstName = sql`coalesce((SELECT name FROM classified WHERE reason IS NULL ORDER BY lower(name) COLLATE "C",id LIMIT 1),'')`;
const meetingFact = (meetingId: SQL) =>
	sql`(SELECT jsonb_build_object('title',mt.title,'at',${iso(sql`mt.starts_at`)},'zone',mt.timezone) FROM meeting mt
		WHERE mt.id=${meetingId} AND mt.plant_id=c.plant_id)`;

export const send: ReviewedWrite<z.infer<typeof sendInput>> = {
	operation: "communication.sendReviewed",
	description:
		"Propose sending an email now: a new one (subject, body, audience and the meeting it is about) or a saved draft by id. The review lists exactly who gets it, who is left out and why, and the exact content. A chat yes is never approval: nothing is sent until the user approves the review.",
	input: sendInput.refine(
		(v) =>
			v.communicationId !== undefined || (v.subject !== undefined && v.body !== undefined && v.audience !== undefined),
		"Give a saved draft id, or a subject, body and audience",
	),
	allowed: ownerOrAdmin,
	sendsMail: true,
	async review(actor, value, context): Promise<SQL | null> {
		const plant = actor.owner.id;
		let draft: {
			subject: string;
			html: string;
			audience: AudienceValue;
			meetingId: string | null;
			revision: string | null;
		};
		if (value.communicationId) {
			const found = await context.db.execute(
				sql`SELECT c.subject,c.body_html,c.audience,c.meeting_id,c.revision::text AS revision FROM communication c
					WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${plant}::uuid AND c.state='draft'`,
			);
			if (!found.rows.length) return null;
			const row = z
				.strictObject({
					subject: z.string().nullable(),
					body_html: z.string().nullable(),
					audience: z.unknown(),
					meeting_id: z.uuid().nullable(),
					revision: z.string(),
				})
				.parse(found.rows[0]);
			draft = {
				subject: row.subject ?? "",
				html: row.body_html ?? "",
				audience: audienceInput.parse(row.audience ?? {}),
				meetingId: row.meeting_id,
				revision: row.revision,
			};
		} else
			draft = {
				subject: present(value.subject),
				html: paragraphs(present(value.body)),
				audience: present(value.audience),
				meetingId: value.meetingId ?? null,
				revision: null,
			};
		const facts = await audienceFacts(context, plant, draft.audience);
		if (!facts) return null;
		const target = draft.revision
			? sql`(SELECT ${message} FROM communication c WHERE c.id=${present(value.communicationId)}::uuid)`
			: sql`'null'::jsonb`;
		const meeting = draft.meetingId ? meetingFact(sql`${draft.meetingId}::uuid`) : sql`NULL::jsonb`;
		const refusal = sql`coalesce(CASE WHEN ${draft.subject}::text='' OR ${draft.html}::text='' THEN 'The email needs a subject and a body before it can be sent.' END,
			CASE WHEN ${draft.meetingId}::uuid IS NOT NULL AND ${meeting} IS NULL THEN 'That meeting is not in this church.' END,
			CASE WHEN ${usesRsvpLink(draft.html)}::boolean AND NOT coalesce((SELECT ${meetingOpenSql("mt")} FROM meeting mt WHERE mt.id=${draft.meetingId}::uuid AND mt.plant_id=c.plant_id),false)
				THEN 'This email has an RSVP link, and its meeting is no longer open.' END,
			${audienceRefusal})`;
		const input = draft.revision
			? sql`jsonb_build_object('communicationId',${present(value.communicationId)}::uuid)`
			: sql`jsonb_build_object('subject',${draft.subject}::text,'bodyHtml',${draft.html}::text,'audience',${JSON.stringify(draft.audience)}::jsonb,'meetingId',${draft.meetingId}::uuid)`;
		return sql`WITH c AS (SELECT ${plant}::uuid AS plant_id), ${classifiedPeople(plant, facts.audience, facts.hashes)}
			SELECT ${withRefusal(
				refusal,
				sql`jsonb_build_object('target',${target},'changes',jsonb_build_array(
					${change("subject", null, sql`to_jsonb(${draft.subject}::text)`)},
					${change("meeting", null, sql`coalesce(${meeting},'null'::jsonb)`)},
					${change("recipients", null, recipientNames)},
					${change("leftOut", null, leftOutPeople)},
					${change("content", null, sql`to_jsonb(replace(${contentFor(draft.html)}::text,${SAMPLE_NAME}::text,${firstName}))`)}))`,
			)} AS review,
			jsonb_build_object('expectedRevision',${draft.revision}::text,'leftOut',${leftOutIds},'recipientsDigest',${facts.digest}::text,
				'held',${heldCount},
				${draft.revision ? sql`'untouched',0,` : sql``}'input',${input}) AS args
			FROM c`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedSend.parse(args);
		let id: string;
		let revision: string;
		if ("communicationId" in saved.input) {
			id = saved.input.communicationId;
			revision = present(saved.expectedRevision);
		} else {
			const { meetingId, ...rest } = saved.input;
			const draft = await communicationWriter.saveDraft(tx, context, {
				requestKey: `${effectKey}:draft`,
				input: { ...rest, ...(meetingId ? { meetingId } : {}) },
			});
			if (draft.status !== "ok") return { refused: draft.error.code };
			id = draft.value.communicationId;
			revision = draft.value.revision;
		}
		return scheduleNow(tx, context, id, revision, `${effectKey}:schedule`, saved.recipientsDigest);
	},
	reach: (db, authority, args, effectKey, first, mail) => {
		const saved = savedSend.parse(args);
		return sendNow(db, authority, first, `${effectKey}:send`, saved.leftOut, saved.held, mail);
	},
	check: async (db, authority, args, keys, mail) => {
		const saved = savedSend.parse(args);
		const id = "communicationId" in saved.input ? saved.input.communicationId : await readReceipt(db, authority, keys);
		return id ? checkSend(db, authority, id, keys, saved.leftOut.length, saved.held, mail) : { refused: "not_found" };
	},
};

export async function readReceipt(db: Database, authority: RequestActor, keys: { effectKey: string }) {
	const [, proposalId] = keys.effectKey.split(":");
	const r = await db.execute(
		sql`SELECT receipt->>'receiptId' AS id FROM proposal WHERE id=${proposalId}::uuid AND tenant_id=${authority.actor.context.owner.id}::uuid`,
	);
	return z.uuid().nullable().optional().parse(r.rows[0]?.id) ?? null;
}

async function personsDigest(db: Pick<Database, "execute">, plantId: string, personIds: string[]) {
	const r = await db.execute(sql`SELECT ${audiencePeople(plantId, { groups: [], teamIds: [], personIds })} AS people`);
	return recipientsDigest(r.rows[0]?.people);
}
const resendInput = z.strictObject({ communicationId: messageId.describe("A sent message id from communication.get") });
const savedResend = z.strictObject({
	expectedRevision: z.string(),
	untouched: z.int(),
	eligible: z.array(z.uuid()),
	excluded: z.array(z.uuid()),
	recipientsDigest: z.string(),
	input: z.strictObject({ communicationId: z.uuid(), selection: z.string() }),
});
type Selection = "delivered_nonopeners" | "proven_failed";

function resendWrite({
	selection,
	operation,
	description,
}: {
	selection: Selection;
	operation: string;
	description: string;
}): ReviewedWrite<z.infer<typeof resendInput>> {
	return {
		operation,
		description,
		input: resendInput,
		allowed: ownerOrAdmin,
		sendsMail: true,
		async review(actor, value, context) {
			const read = await gatedTransaction(context.db, (tx) =>
				resendCandidates.invoke(tx, actor, { communicationId: value.communicationId, selection }, context.native),
			);
			const people = read.rows.filter((r) => r.kind === "person");
			const eligible = people.filter((r) => r.fields.leftOut === null);
			if (!eligible.length) return null;
			const found = await context.db.execute(
				sql`SELECT c.body_html FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid`,
			);
			const html =
				z.strictObject({ body_html: z.string().nullable() }).optional().parse(found.rows[0])?.body_html ?? "";
			const content = contentFor(html).replaceAll(SAMPLE_NAME, present(eligible[0]).label);
			const eligibleIds = eligible.map((r) => r.id).sort();
			const digest = await personsDigest(context.db, actor.owner.id, eligibleIds);
			const names = (rows: typeof people, reason: boolean) =>
				sql`${JSON.stringify(rows.map((r) => (reason ? { name: r.label, reason: r.fields.leftOut } : { name: r.label })))}::jsonb`;
			return sql`SELECT jsonb_build_object('target',${message},'changes',jsonb_build_array(
					${change("subject", null, sql`to_jsonb(c.subject)`)},
					${change("recipients", null, names(eligible, false))},
					${change(
						"leftOut",
						null,
						names(
							people.filter((r) => r.fields.leftOut !== null),
							true,
						),
					)},
					${change("content", null, sql`to_jsonb(${content}::text)`)})) AS review,
				jsonb_build_object('expectedRevision',c.revision::text,'untouched',${untouched},
					'eligible',${JSON.stringify(eligibleIds)}::jsonb,'recipientsDigest',${digest}::text,
					'excluded',${JSON.stringify(people.filter((r) => r.fields.leftOut !== null).map((r) => r.id))}::jsonb,
					'input',jsonb_build_object('communicationId',c.id,'selection',${selection}::text)) AS args
				FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid`;
		},
		async recheck(tx, context, args) {
			const saved = savedResend.parse(args);
			const digest = await personsDigest(tx, context.selected.id, saved.eligible);
			return digest === saved.recipientsDigest ? null : "stale_review";
		},
		async execute(tx, context, args, effectKey): Promise<EffectResult> {
			const saved = savedResend.parse(args);
			const made = await communicationWriter.executeResend(tx, context, {
				requestKey: `${effectKey}:resend`,
				input: { communicationId: saved.input.communicationId, selection },
			});
			if (made.status !== "ok")
				return { refused: made.error.code === "invalid_subject" ? "stale_review" : made.error.code };
			const picked = new Set<string>(made.value.eligibleIds);
			const shown = new Set([...saved.eligible, ...saved.excluded]);
			if (saved.eligible.some((id) => !picked.has(id)) || [...picked].some((id) => !shown.has(id)))
				return { refused: "stale_review" };
			return scheduleNow(tx, context, made.value.communicationId, "1", `${effectKey}:schedule`);
		},
		reach: (db, authority, args, effectKey, first, mail) =>
			sendNow(db, authority, first, `${effectKey}:send`, savedResend.parse(args).excluded, 0, mail),
		check: async (db, authority, _args, keys, mail) => {
			const id = await readReceipt(db, authority, keys);
			return id ? checkSend(db, authority, id, keys, 0, 0, mail) : { refused: "not_found" };
		},
	};
}

export const resend = resendWrite({
	selection: "delivered_nonopeners",
	operation: "communication.executeResend",
	description:
		"Propose resending a sent email to the people it was delivered to who have no open recorded, once 24 hours have passed since it was sent and a delivery is confirmed. Open tracking is not reliable. Nothing is sent until the user approves the review.",
});
export const retryFailed = resendWrite({
	selection: "proven_failed",
	operation: "communication.retryProvenFailed",
	description:
		"Propose sending a sent email again to only the recipients the email service refused or bounced. A recipient whose result is still being checked is never sent again. Nothing is sent until the user approves the review.",
});

const draftId = z.strictObject({ communicationId: messageId.describe("A draft id from communication.list") });
export const deleteDraft: ReviewedWrite<z.infer<typeof draftId>> = {
	operation: "communication.deleteDraft",
	description:
		"Propose deleting a saved email draft. Nothing is sent. The draft stays until the user approves the review.",
	input: draftId,
	allowed: ownerOrAdmin,
	async review(actor, value, context) {
		const found = await context.db.execute(
			sql`SELECT c.audience FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid AND c.state='draft'`,
		);
		if (!found.rows.length) return null;
		const audience = audienceInput.parse(z.strictObject({ audience: z.unknown() }).parse(found.rows[0]).audience ?? {});
		const hashes = await hashesOf(context, actor.owner.id, audience);
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
				${change("draft", sql`to_jsonb(coalesce(nullif(c.subject,''),'Untitled draft'))`, sql`NULL::jsonb`)},
				${change("audience", null, audienceShape(actor.owner.id, audience, hashes))})) AS review,
			jsonb_build_object('expectedRevision',c.revision::text,'input',jsonb_build_object('communicationId',c.id)) AS args
			FROM communication c WHERE c.id=${value.communicationId}::uuid AND c.plant_id=${actor.owner.id}::uuid AND c.state='draft'`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedDelete.parse(args);
		return done(
			await communicationWriter.deleteDraft(tx, context, {
				requestKey: `${effectKey}:delete`,
				expectedRevision: saved.expectedRevision,
				input: saved.input,
			}),
		);
	},
};

const category = z.enum(templateCategories);
const createInput = z.strictObject({
	name: z.string().trim().min(1).max(255),
	category,
	subject: z.string().trim().min(1).max(500),
	body: z
		.string()
		.trim()
		.min(1)
		.max(20_000)
		.describe("Plain text, like a draft's body. {{name}} is the recipient's name."),
});
const templateDone = (reply: CommunicationReply<{ templateId: string; revision: string }>): EffectResult =>
	reply.status === "ok"
		? { receiptId: reply.value.templateId, revision: reply.value.revision }
		: { refused: reply.error.code };

export const createTemplate: ReviewedWrite<z.infer<typeof createInput>> = {
	operation: "communication.templates.create",
	description:
		"Propose saving a new church email template, for example from a draft: its name, kind, subject and body. Nothing is sent. Nothing is saved until the user approves the review.",
	input: createInput,
	allowed: ownerOrAdmin,
	review(_actor, value) {
		const html = paragraphs(value.body);
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
				${change("name", null, sql`to_jsonb(${value.name}::text)`)},
				${change("category", null, sql`to_jsonb(${value.category}::text)`)},
				${change("subject", null, sql`to_jsonb(${value.subject}::text)`)},
				${change("body", null, sql`to_jsonb(${readable(html)}::text)`)})) AS review,
			jsonb_build_object('input',jsonb_build_object('name',${value.name}::text,'category',${value.category}::text,
				'subject',${value.subject}::text,'bodyHtml',${html}::text)) AS args`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const { input } = savedInput.parse(args);
		return templateDone(
			await communicationWriter.createTemplate(tx, context, { requestKey: `${effectKey}:template`, input }),
		);
	},
};

const forkInput = z.strictObject({
	sourceKey: z.string().trim().min(1).max(80).describe("A system template's sourceKey"),
});
export const forkTemplate: ReviewedWrite<z.infer<typeof forkInput>> = {
	operation: "communication.templates.fork",
	description:
		"Propose copying a system template into a church template the church can edit. The system template stays as it is. Nothing changes until the user approves the review.",
	input: forkInput,
	allowed: ownerOrAdmin,
	async review(_actor, value) {
		const source = systemTemplate(value.sourceKey);
		if (!source) return null;
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
				${change("copyOf", null, sql`to_jsonb(${source.name}::text)`)},
				${change("name", null, sql`to_jsonb(${source.name}::text)`)},
				${change("subject", null, sql`to_jsonb(${source.subject}::text)`)})) AS review,
			jsonb_build_object('input',jsonb_build_object('sourceKey',${source.sourceKey}::text)) AS args`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const { input } = savedInput.parse(args);
		return templateDone(
			await communicationWriter.forkTemplate(tx, context, { requestKey: `${effectKey}:fork`, input }),
		);
	},
};

const updateInput = z.strictObject({
	templateId: z.uuid().describe("A template id from communication.templates.list"),
	name: z.string().trim().min(1).max(255).optional(),
	subject: z.string().trim().min(1).max(500).optional(),
	body: z.string().trim().min(1).max(20_000).optional().describe("The new body as plain text"),
});
const templateRow = z.strictObject({
	revision: z.string(),
	name: z.string(),
	description: z.string().nullable(),
	category: category,
	meeting_type: z.string().nullable(),
	subject: z.string(),
	body_html: z.string(),
});
export const updateTemplate: ReviewedWrite<z.infer<typeof updateInput>> = {
	operation: "communication.templates.update",
	description:
		"Propose changing a church template's name, subject or body. A system template can't be edited: the review refuses and offers to copy it first. Nothing changes until the user approves the review.",
	input: updateInput.refine(
		(v) => v.name !== undefined || v.subject !== undefined || v.body !== undefined,
		"Change the name, subject or body",
	),
	allowed: ownerOrAdmin,
	async review(actor, value, context) {
		const listed = await gatedTransaction(context.db, (tx) => communicationWriter.listTemplates(tx, actor.authority));
		if (listed.status !== "ok") return null;
		const found = listed.value.templates.find((t) => t.templateId === value.templateId && !t.archived);
		if (!found) return null;
		if (found.origin === "system")
			return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(
					${change("name", null, sql`to_jsonb(${found.name}::text)`)}),
				'refusal','System templates can''t be edited. Copy it into a church template first, then edit the copy.') AS review,
				'{}'::jsonb AS args`;
		const r = await context.db.execute(
			sql`SELECT revision::text AS revision,name,description,category,meeting_type,subject,body_html FROM message_template
				WHERE id=${value.templateId}::uuid AND plant_id=${actor.owner.id}::uuid AND archived_at IS NULL`,
		);
		if (!r.rows.length) return null;
		const t = templateRow.parse(r.rows[0]);
		const html = value.body === undefined ? t.body_html : paragraphs(value.body);
		const patch = {
			name: value.name ?? t.name,
			description: t.description,
			category: t.category,
			meetingType: t.meeting_type,
			subject: value.subject ?? t.subject,
			bodyHtml: html,
		};
		const changes = [
			change("name", sql`to_jsonb(${t.name}::text)`, sql`to_jsonb(${patch.name}::text)`),
			change("subject", sql`to_jsonb(${t.subject}::text)`, sql`to_jsonb(${patch.subject}::text)`),
			...(value.body === undefined
				? []
				: [change("body", sql`to_jsonb(${readable(t.body_html)}::text)`, sql`to_jsonb(${readable(html)}::text)`)]),
		];
		return sql`SELECT jsonb_build_object('target','null'::jsonb,'changes',jsonb_build_array(${sql.join(changes, sql`,`)})) AS review,
			jsonb_build_object('expectedRevision',${t.revision}::text,'input',jsonb_build_object('templateId',${value.templateId}::uuid,'patch',${JSON.stringify(patch)}::jsonb)) AS args`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedRevision.parse(args);
		return templateDone(
			await communicationWriter.updateTemplate(tx, context, {
				requestKey: `${effectKey}:template`,
				expectedRevision: saved.expectedRevision,
				input: saved.input,
			}),
		);
	},
};

const removeInput = z.strictObject({
	templateId: z.uuid().describe("A church template id from communication.templates.list"),
});
const savedRemove = z.strictObject({
	expectedRevision: z.string(),
	action: z.enum(["delete", "archive"]),
	input: z.strictObject({ templateId: z.uuid() }),
});
export const archiveOrDeleteTemplate: ReviewedWrite<z.infer<typeof removeInput>> = {
	operation: "communication.templates.archiveOrDelete",
	description:
		"Propose removing a church template. One no email has used is deleted; one an email used is archived instead: hidden from the template list but kept on the emails that used it. A system template can't be removed. Nothing changes until the user approves the review.",
	input: removeInput,
	allowed: ownerOrAdmin,
	async review(actor, value, context) {
		const listed = await gatedTransaction(context.db, (tx) => communicationWriter.listTemplates(tx, actor.authority));
		if (listed.status !== "ok") return null;
		const found = listed.value.templates.find((t) => t.templateId === value.templateId && !t.archived);
		if (!found) return null;
		if (found.origin === "system")
			throw new EvryRefusal(
				"invalid_subject",
				"System templates are part of Everyfield, so they can't be deleted or archived. Only the church's own templates can.",
			);
		return sql`WITH t AS (
				SELECT t.id,t.name,t.revision,(SELECT count(*)::int FROM communication c WHERE c.template_id=t.id AND c.plant_id=t.plant_id) AS used
				FROM message_template t WHERE t.id=${value.templateId}::uuid AND t.plant_id=${actor.owner.id}::uuid AND t.archived_at IS NULL
			)
			SELECT jsonb_build_object('target',jsonb_build_object('kind','template','id',t.id,'label',t.name),'changes',jsonb_build_array(
					${change("template", sql`to_jsonb(t.name)`, sql`to_jsonb(CASE WHEN t.used=0 THEN 'deleted' ELSE 'archived' END)`)},
					${change("usedBy", null, sql`to_jsonb(t.used)`)})) AS review,
				jsonb_build_object('expectedRevision',t.revision::text,'action',CASE WHEN t.used=0 THEN 'delete' ELSE 'archive' END,
					'input',jsonb_build_object('templateId',t.id)) AS args
			FROM t`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedRemove.parse(args);
		const request = {
			requestKey: `${effectKey}:template`,
			expectedRevision: saved.expectedRevision,
			input: saved.input,
		};
		const removed =
			saved.action === "delete"
				? await communicationWriter.deleteTemplate(tx, context, request)
				: await communicationWriter.archiveTemplate(tx, context, request);
		if (removed.status !== "ok")
			return { refused: removed.error.code === "referenced" ? "stale_review" : removed.error.code };
		return { receiptId: removed.value.templateId, revision: removed.value.revision };
	},
};

const contactOutcome = z.enum(["contacted", "attempted_no_contact", "administrative_completion", "no_longer_needed"]);
const correctInput = z.strictObject({
	outcomeId: z.uuid().describe("A contact log entry id from followups.listContactHistory"),
	outcome: contactOutcome.describe(
		"The outcome the entry should have had: contacted only when a conversation happened; attempted_no_contact for a try with no conversation",
	),
	occurredAt: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
		.optional()
		.describe(
			"Only when the outcome is contacted and the time was wrong too: the church's local date and time, like 2026-11-03T18:30. Any other outcome keeps the entry's time",
		),
	reason: z.string().trim().min(1).max(500).describe("Why it is corrected, in the user's words"),
});
const savedCorrection = z.strictObject({
	expectedRevision: z.string(),
	input: z.strictObject({
		outcomeId: z.uuid(),
		outcome: contactOutcome,
		occurredAt: z.string().optional(),
		reason: z.string(),
	}),
});
export const correctContactLog: ReviewedWrite<z.infer<typeof correctInput>> = {
	operation: "communication.correctContactLog",
	description:
		"Propose correcting one contact log entry's outcome, with the reason (and its time, only when the corrected outcome is contacted). The old entry is kept as superseded, not deleted. An Owner or Admin can correct any entry; a Member only one they recorded on a follow-up they still own. To withdraw an entry, use followups.correctOutcome.",
	input: correctInput,
	allowed: (actor) => actor.owner.kind === "plant" && actor.role !== null,
	async review(actor, value, context) {
		if (value.occurredAt && value.outcome !== "contacted")
			throw new EvryRefusal(
				"invalid_input",
				"Only an entry corrected to contacted can take a new time. Any other correction keeps the entry's time.",
			);
		const plant = actor.owner.id;
		const zone = await ownerZone(context.db, actor);
		const at = value.occurredAt ? sql`(${value.occurredAt}::timestamp AT TIME ZONE ${zone})` : sql`o.occurred_at`;
		if (actor.role === "member") {
			const own = await context.db.execute(sql`SELECT FROM contact_outcome o
				JOIN task t ON t.id=o.task_id AND t.plant_id=o.plant_id AND t.deleted_at IS NULL AND t.parent_id IS NULL
				WHERE o.id=${value.outcomeId}::uuid AND o.plant_id=${plant}::uuid
					AND EXISTS(SELECT FROM task_assignee ta WHERE ta.task_id=t.id AND ta.account_id=${actor.accountId}::uuid)
					AND (SELECT a.actor_id FROM audit_event a WHERE a.tenant_id=o.plant_id AND a.subject_id=o.id AND a.action='followup.recorded'
						ORDER BY a.occurred_at,a.id LIMIT 1)=${actor.accountId}::uuid`);
			if (!own.rows.length) throw new EvryRefusal("not_assigned");
		}
		const times = value.occurredAt
			? z
					.strictObject({ before: z.iso.datetime(), after: z.iso.datetime() })
					.optional()
					.parse(
						(
							await context.db.execute(sql`SELECT ${iso(sql`o.occurred_at`)} AS before,${iso(at)} AS after
								FROM contact_outcome o WHERE o.id=${value.outcomeId}::uuid AND o.plant_id=${plant}::uuid`)
						).rows[0],
					)
			: undefined;
		const local = (when: string) => sql`to_jsonb(${localStamp(when, zone)}::text)`;
		const refusal = sql`CASE WHEN ${at}>clock_timestamp() THEN 'That time is in the future. Pick a time that has passed.'
			WHEN o.outcome=${value.outcome}::text AND ${at}=o.occurred_at THEN 'The entry already says that.' END`;
		return sql`SELECT ${withRefusal(
			refusal,
			sql`jsonb_build_object('target',jsonb_build_object('kind','person','id',p.id,'label',p.display_name),
				'changes',jsonb_build_array(${sql.join(
					[
						change("outcome", sql`to_jsonb(o.outcome)`, sql`to_jsonb(${value.outcome}::text)`),
						...(times ? [change("occurredAt", local(times.before), local(times.after))] : []),
						change("reason", null, sql`to_jsonb(${value.reason}::text)`),
					],
					sql`,`,
				)}))`,
		)} AS review,
			jsonb_build_object('expectedRevision',o.revision::text,'input',jsonb_strip_nulls(jsonb_build_object('outcomeId',o.id,'outcome',${value.outcome}::text,
				'occurredAt',CASE WHEN ${value.outcome}::text='contacted' THEN ${iso(at)} END,'reason',${value.reason}::text))) AS args
			FROM contact_outcome o JOIN person p ON p.id=o.person_id AND p.tenant_id=o.plant_id
			WHERE o.id=${value.outcomeId}::uuid AND o.plant_id=${plant}::uuid AND o.voided_at IS NULL`;
	},
	async execute(tx, context, args, effectKey): Promise<EffectResult> {
		const saved = savedCorrection.parse(args);
		const reply = await communicationWriter.correctContactLog(tx, context, {
			requestKey: `${effectKey}:correct`,
			expectedRevision: saved.expectedRevision,
			input: saved.input,
		});
		return reply.status === "ok"
			? { receiptId: reply.value.correction.outcomeId, revision: "1" }
			: { refused: reply.error.code === "conflict" ? "stale_review" : reply.error.code };
	},
};

export const COMMUNICATION_COMMANDS = {
	"communication.saveDraft": saveDraft,
	"communication.scheduleReviewed": schedule,
	"communication.rescheduleReviewed": reschedule,
	"communication.cancelScheduledReviewed": cancel,
	"communication.replaceScheduledReviewed": replace,
	"communication.sendReviewed": send,
	"communication.executeResend": resend,
	"communication.retryProvenFailed": retryFailed,
	"communication.deleteDraft": deleteDraft,
	"communication.templates.create": createTemplate,
	"communication.templates.fork": forkTemplate,
	"communication.templates.update": updateTemplate,
	"communication.templates.archiveOrDelete": archiveOrDeleteTemplate,
	"communication.correctContactLog": correctContactLog,
} as const;
