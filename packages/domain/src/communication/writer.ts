import { createHash, randomUUID } from "node:crypto";
import { nextRevision } from "@everyfield/contracts/common";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import * as c from "@everyfield/contracts/communication";
import {
	scheduleAccepted,
	plainText,
	mergeVariables,
	renderBody,
	renderEmailHtml,
	sanitizeHtml,
	systemInvitation,
	systemTemplate,
	systemTemplates,
	usesRsvpLink,
} from "@everyfield/contracts/communication";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { communicationAccess } from "./access.ts";
import { churchAddressSql, churchMailingAddress } from "./address.ts";
import { meetingOpenSql } from "../meetings/tokens.ts";
import {
	audiencePeople,
	onlyChildren,
	optedOutAtSql,
	recipientsDigest,
	reviewedParts,
	childSql,
	routedNameListSql,
	storedAudiencePeople,
	summarizeAudience,
} from "./audience.ts";
import { personSearchMatch } from "../people/search.ts";
import {
	correctContactLog as correctContactLogCommand,
	executeResend as executeResendCommand,
	getDeliveryTotals,
	getDetail,
	getExecutionResult,
	listForMeeting,
	listForPerson,
	readHistoryRows,
	readHistoryMetrics,
	listHistory,
	listHistoryRecipients,
	listMeetingTracking,
	listResendCandidates,
	recordContactFromTask as recordContactFromTaskCommand,
} from "./history.ts";
import {
	blockedAddresses,
	cancelScheduled,
	dispatchReviewed,
	handOffScheduled,
	listOwnSuppression,
	reconcileReviewed,
	replaceScheduled,
	rescheduleDispatched,
	restoreOwnSuppression,
	sendTransactionalMail,
	type DeliveryKeys,
	type DeliveryTransport,
} from "./delivery.ts";
import {
	administers,
	audit,
	command,
	deny,
	hash,
	parse,
	readReply,
	readerOf,
	reply,
	type Command,
	type CommunicationContext,
	type Tx,
} from "./core.ts";

const emptyAudience = { groups: [] as string[], teamIds: [] as string[], personIds: [] as string[] };

function forkId(plantId: string, sourceKey: string): string {
	const bytes = createHash("sha256").update(`${plantId}\0${sourceKey}`).digest();
	bytes[6] = (bytes.readUInt8(6) & 0x0f) | 0x50;
	bytes[8] = (bytes.readUInt8(8) & 0x3f) | 0x80;
	const hex = bytes.subarray(0, 16).toString("hex");
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const one = (result: { rows: unknown[] }) => result.rows[0];

const draftRow = z.object({
	id: z.uuid(),
	revision: z.string(),
	state: z.enum(c.communicationStates),
	subject: z.string().nullable(),
	body_html: z.string().nullable(),
	body_text: z.string().nullable(),
	template_id: z.uuid().nullable(),
	template_source: z.string().nullable(),
	meeting_id: z.uuid().nullable(),
	audience: c.audienceInput,
	scheduled_at: z.string().nullable(),
	review_digest: z.string().nullable(),
});
type DraftRow = z.infer<typeof draftRow>;
const schedulingRow = draftRow.extend({ people: z.unknown(), meeting_open: z.boolean(), church_address: z.unknown() });
const templateRow = z.object({
	id: z.uuid(),
	revision: z.string(),
	source_key: z.string().nullable(),
	name: z.string(),
	description: z.string().nullable(),
	category: c.templateCategory,
	meeting_type: c.meetingTemplateType.nullable(),
	subject: z.string(),
	body_html: z.string(),
	archived_at: z.string().nullable(),
});
type TemplateRow = z.infer<typeof templateRow>;
const deletingRow = templateRow.extend({ referenced: z.boolean() });

function asDraft(row: DraftRow) {
	return c.draftResult.parse({
		communicationId: row.id,
		revision: row.revision,
		state: row.state,
		subject: row.subject,
		bodyHtml: row.body_html,
		bodyText: row.body_text,
		audience: row.audience,
		meetingId: row.meeting_id,
		templateId: row.template_id,
		templateSource: row.template_source,
	});
}
function asTemplate(row: TemplateRow) {
	return c.templateResult.parse({
		templateId: row.id,
		revision: row.revision,
		sourceKey: row.source_key,
		name: row.name,
		description: row.description,
		category: row.category,
		meetingType: row.meeting_type,
		subject: row.subject,
		bodyHtml: row.body_html,
		archived: row.archived_at !== null,
		origin: "plant",
	});
}
function asSystem(template: c.SystemTemplate) {
	return c.templateResult.parse({
		templateId: forkId("00000000-0000-0000-0000-000000000000", template.sourceKey),
		revision: "1",
		sourceKey: template.sourceKey,
		name: template.name,
		description: template.description,
		category: template.category,
		meetingType: template.meetingType,
		subject: template.subject,
		bodyHtml: template.bodyHtml,
		archived: false,
		origin: "system",
	});
}
function draftSelect(actor: Command["actor"], session: string, id: string) {
	return sql`SELECT id, revision::text AS revision, state, subject, body_html, body_text, template_id, template_source,
		meeting_id, audience, to_char(scheduled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS scheduled_at,
		review_digest
		FROM communication WHERE id = ${id}::uuid AND plant_id = ${actor.plantId}::uuid AND ${communicationAccess(actor, session, true)} FOR UPDATE`;
}
function templateSelect(actor: Command["actor"], session: string, id: string) {
	return sql`SELECT id, revision::text AS revision, source_key, name, description, category, meeting_type, subject, body_html,
		to_char(archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS archived_at
		FROM message_template WHERE id = ${id}::uuid AND plant_id = ${actor.plantId}::uuid AND ${communicationAccess(actor, session, true)} FOR UPDATE`;
}
function schedulingSelect(actor: Command["actor"], session: string, id: string) {
	return sql`WITH d AS (${draftSelect(actor, session, id)})
		SELECT d.*, ${storedAudiencePeople(actor.plantId, sql`d.audience`)} AS people,
			${meetingOpen(sql`d.meeting_id`, actor.plantId)} AS meeting_open,
			${churchAddressSql(sql`${actor.plantId}::uuid`)} AS church_address
		FROM d`;
}
function lockedDraft<T extends DraftRow>(
	row: z.ZodSafeParseResult<T>,
	revision: string,
	states: readonly DraftRow["state"][],
) {
	if (!row.success) deny("not_found");
	if (row.data.revision !== revision || !states.includes(row.data.state)) deny("conflict");
	return row.data;
}
async function lockDraft(
	tx: Tx,
	actor: Command["actor"],
	session: string,
	id: string,
	revision: string,
	states: readonly DraftRow["state"][],
) {
	return lockedDraft(draftRow.safeParse(one(await tx.execute(draftSelect(actor, session, id)))), revision, states);
}
function lockedTemplate<T extends TemplateRow>(row: z.ZodSafeParseResult<T>, revision: string) {
	if (!row.success) deny("not_found");
	if (row.data.revision !== revision) deny("conflict");
	return row.data;
}
async function lockTemplate(tx: Tx, actor: Command["actor"], session: string, id: string, revision: string) {
	return lockedTemplate(templateRow.safeParse(one(await tx.execute(templateSelect(actor, session, id)))), revision);
}
async function subjects(
	tx: Tx,
	actor: Command["actor"],
	session: string,
	meetingId: string | null,
	templateId: string | null,
) {
	if (!meetingId && !templateId) return;
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(actor, session, true),
				sql`SELECT
					(${meetingId}::uuid IS NULL OR EXISTS (SELECT 1 FROM meeting m WHERE m.id = ${meetingId}::uuid AND m.plant_id = ${actor.plantId}::uuid)) AS meeting_ok,
					(${templateId}::uuid IS NULL OR EXISTS (SELECT 1 FROM message_template t WHERE t.id = ${templateId}::uuid AND t.plant_id = ${actor.plantId}::uuid)) AS template_ok`,
			),
		),
	) as { allowed: boolean; meeting_ok: boolean | null; template_ok: boolean | null };
	if (raw.allowed !== true) deny("access_denied");
	if (!raw.meeting_ok || !raw.template_ok) deny("invalid_subject");
}
function meetingOpen(meetingId: SQL, plantId: string) {
	return sql`(${meetingId} IS NOT NULL AND EXISTS (SELECT 1 FROM meeting m WHERE m.id = ${meetingId}
		AND m.plant_id = ${plantId}::uuid AND ${meetingOpenSql("m")}))`;
}
function storedBody(value: string | null | undefined): string | null {
	if (value == null) return null;
	const html = sanitizeHtml(value);
	return html ? html : null;
}
function templateBody(input: c.TemplateDraft) {
	const bodyHtml = sanitizeHtml(input.bodyHtml);
	if (!bodyHtml) deny("invalid_input");
	const meetingType = input.meetingType ?? null;
	if (meetingType && input.category !== "meeting_invitation") deny("invalid_input");
	return {
		name: input.name,
		description: input.description ?? null,
		category: input.category,
		meetingType,
		subject: input.subject,
		bodyHtml,
		bodyText: plainText(bodyHtml),
	};
}
function requireAllowed(allowed: boolean) {
	if (allowed !== true) deny("access_denied");
}
function whenLive(live: SQL, query: SQL) {
	return sql`SELECT g.allowed, q.* FROM (SELECT ${live} AS allowed) g LEFT JOIN LATERAL (${query}) q ON g.allowed`;
}
function reviewedDigest(
	subject: string | null,
	body: string | null,
	people: readonly string[],
	emails: readonly string[],
) {
	return hash({ subject, body, people, emails });
}
const draftFields = [
	"state",
	"subject",
	"audience",
	"meeting_id",
	"template_id",
	"template_source",
	"scheduled_at",
	"review_digest",
] as const;
const templateFields = ["name", "category", "meeting_type", "source_key", "subject", "archived_at"] as const;
function permitted(row: object | null, keys: readonly string[]) {
	if (!row) return null;
	const source = row as Record<string, unknown>;
	const value: Record<string, unknown> = {};
	for (const key of keys) if (Object.hasOwn(source, key)) value[key] = source[key];
	if (Object.hasOwn(source, "body_html")) value.body_sha256 = source.body_html == null ? null : hash(source.body_html);
	return value;
}
function changed(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
	const keys = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].filter(
		(key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]),
	);
	return {
		before: before ? Object.fromEntries(keys.map((key) => [key, before[key] ?? null])) : null,
		after: after ? Object.fromEntries(keys.map((key) => [key, after[key] ?? null])) : null,
	};
}

export const communicationWriter = {
	async saveDraft(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => saveDraft(tx, context, raw));
	},
	async deleteDraft(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => mutateDraft(tx, context, raw, "communication.deleteDraft"));
	},
	async scheduleReviewed(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => schedule(tx, context, raw, false));
	},
	async rescheduleReviewed(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => schedule(tx, context, raw, true));
	},
	async createTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => createTemplate(tx, context, raw));
	},
	async forkTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => forkTemplate(tx, context, raw));
	},
	async updateTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => updateTemplate(tx, context, raw));
	},
	async archiveTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => archiveTemplate(tx, context, raw));
	},
	async deleteTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => deleteTemplate(tx, context, raw));
	},
	readPreview: (tx: Tx, authority: RequestActor, raw: unknown, previewOrigin?: string) =>
		readReply(() => preview(tx, authority, raw, previewOrigin)),
	readAudience: (tx: Tx, authority: RequestActor, raw: unknown, keys?: DeliveryKeys) =>
		readReply(() => audience(tx, authority, raw, keys)),
	readRecipients: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => recipients(tx, authority, raw)),
	readMergeFields: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => merge(tx, authority, raw)),
	readMeetingTemplate: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => meetingTemplate(tx, authority, raw)),
	get: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => getDraft(tx, authority, raw)),
	getDraft: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => getDraft(tx, authority, raw)),
	listDrafts: (tx: Tx, authority: RequestActor) => readReply(() => listDrafts(tx, authority)),
	readChurchName: (tx: Tx, authority: RequestActor) => readReply(() => churchName(tx, authority)),
	listAudienceTeams: (tx: Tx, authority: RequestActor) => readReply(() => teams(tx, authority)),
	listTemplates: (tx: Tx, authority: RequestActor) => readReply(() => templates(tx, authority)),
	getTemplate: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => template(tx, authority, raw)),
	dispatchAttempt: (
		db: Database,
		authority: RequestActor,
		raw: unknown,
		transport: DeliveryTransport,
		keys: DeliveryKeys,
	) => dispatchReviewed(db, authority, raw, transport, keys),
	sendReviewed: (
		db: Database,
		authority: RequestActor,
		raw: unknown,
		transport: DeliveryTransport,
		keys: DeliveryKeys,
	) => dispatchReviewed(db, authority, raw, transport, keys),
	handOffScheduled: (
		db: Database,
		authority: RequestActor,
		raw: unknown,
		transport: DeliveryTransport,
		keys: DeliveryKeys,
	) => handOffScheduled(db, authority, raw, transport, keys),
	reconcileProviderOutcome: (
		db: Database,
		authority: RequestActor,
		raw: unknown,
		transport: DeliveryTransport,
		keys: DeliveryKeys,
	) => reconcileReviewed(db, authority, raw, transport, keys),
	cancelScheduledReviewed: (db: Database, authority: RequestActor, raw: unknown, transport: DeliveryTransport) =>
		cancelScheduled(db, authority, raw, transport),
	replaceScheduledReviewed: (db: Database, authority: RequestActor, raw: unknown) =>
		replaceScheduled(db, authority, raw),
	rescheduleDispatched: (db: Database, authority: RequestActor, raw: unknown, transport: DeliveryTransport) =>
		rescheduleDispatched(db, authority, raw, transport),
	listForSelf: (db: Database | Transaction, authority: RequestActor, raw: unknown, keys: DeliveryKeys) =>
		listOwnSuppression(db, authority, raw, keys),
	requestRestore: (db: Database, authority: RequestActor, raw: unknown, keys: DeliveryKeys) =>
		restoreOwnSuppression(db, authority, raw, keys),
	sendTransactional: (
		db: Database,
		authority: RequestActor,
		raw: unknown,
		transport: DeliveryTransport,
		keys: DeliveryKeys,
	) => sendTransactionalMail(db, authority, raw, transport, keys),
	readHistoryRows: (tx: Tx, authority: RequestActor, visible: string[]) =>
		readReply(() => readHistoryRows(tx, authority, visible)),
	readHistoryMetrics: (tx: Tx, authority: RequestActor, asOf: string, visible: string[]) =>
		readReply(() => readHistoryMetrics(tx, authority, asOf, visible)),
	listHistory: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => listHistory(tx, authority, raw)),
	getDetail: (tx: Tx, authority: RequestActor, raw: unknown, keys?: DeliveryKeys) =>
		readReply(() => getDetail(tx, authority, raw, keys)),
	getDeliveryTotals: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => getDeliveryTotals(tx, authority, raw)),
	listForPerson: (tx: Tx, authority: RequestActor, raw: unknown) => readReply(() => listForPerson(tx, authority, raw)),
	listForMeeting: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => listForMeeting(tx, authority, raw)),
	listHistoryRecipients: (tx: Tx, authority: RequestActor, raw: unknown, keys?: DeliveryKeys) =>
		readReply(() => listHistoryRecipients(tx, authority, raw, keys)),
	listMeetingTracking: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => listMeetingTracking(tx, authority, raw)),
	getExecutionResult: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => getExecutionResult(tx, authority, raw)),
	listResendCandidates: (tx: Tx, authority: RequestActor, raw: unknown) =>
		readReply(() => listResendCandidates(tx, authority, raw)),
	async executeResend(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => executeResendCommand(tx, context, raw));
	},
	async correctContactLog(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => correctContactLogCommand(tx, context, raw));
	},
	async recordContactFromTask(tx: Tx, context: CommunicationContext, raw: unknown) {
		return reply(tx, () => recordContactFromTaskCommand(tx, context, raw));
	},
};

type DraftValue = z.infer<typeof c.draftResult>;
async function saveDraft(tx: Tx, context: CommunicationContext, raw: unknown): Promise<DraftValue> {
	const input = parse(c.saveDraftRequest, raw);
	const editing = input.input.communicationId
		? { id: input.input.communicationId, expectedRevision: input.expectedRevision ?? deny("invalid_input") }
		: null;
	return command(tx, context, "communication.saveDraft", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const meetingId = input.input.meetingId ?? null;
		const templateId = input.input.templateId ?? null;
		await subjects(tx, cmd.actor, context.session, meetingId, templateId);
		const body = storedBody(input.input.bodyHtml);
		if (editing) {
			const current = await lockDraft(tx, cmd.actor, context.session, editing.id, editing.expectedRevision, ["draft"]);
			const next = {
				subject: input.input.subject === undefined ? current.subject : input.input.subject,
				body_html: input.input.bodyHtml === undefined ? current.body_html : body,
				body_text: input.input.bodyHtml === undefined ? current.body_text : body ? plainText(body) : null,
				audience: input.input.audience ?? current.audience,
				meeting_id: input.input.meetingId === undefined ? current.meeting_id : meetingId,
				template_id: input.input.templateId === undefined ? current.template_id : templateId,
				template_source:
					input.input.templateSource === undefined ? current.template_source : (input.input.templateSource ?? null),
				revision: nextRevision(current.revision),
			};
			cmd.writes
				.push(sql`UPDATE communication SET subject = ${next.subject}, body_html = ${next.body_html}, body_text = ${next.body_text},
				audience = ${JSON.stringify(next.audience)}::jsonb, meeting_id = ${next.meeting_id}::uuid, template_id = ${next.template_id}::uuid,
				template_source = ${next.template_source}, revision = ${next.revision}::bigint, updated_at = clock_timestamp()
				WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND state = 'draft'
				AND ${communicationAccess(cmd.actor, context.session, true)}`);
			audit(
				cmd,
				fact(
					cmd,
					"communication",
					"edit",
					current.id,
					current.revision,
					next.revision,
					"communication.saveDraft",
					current,
					{ ...current, ...next },
				),
			);
			return asDraft({ ...current, ...next, state: "draft" });
		}
		const id = randomUUID();
		const created: DraftRow = {
			id,
			revision: "1",
			state: "draft",
			subject: input.input.subject ?? null,
			body_html: body,
			body_text: body ? plainText(body) : null,
			template_id: templateId,
			template_source: input.input.templateSource ?? null,
			meeting_id: meetingId,
			audience: input.input.audience ?? emptyAudience,
			scheduled_at: null,
			review_digest: null,
		};
		cmd.writes
			.push(sql`INSERT INTO communication (id, plant_id, author_id, revision, state, subject, body_html, body_text, template_id, template_source, meeting_id, audience)
			SELECT ${id}::uuid, ${cmd.actor.plantId}::uuid, ${cmd.actor.accountId}::uuid, 1, 'draft', ${created.subject}, ${created.body_html}, ${created.body_text},
				${created.template_id}::uuid, ${created.template_source}, ${created.meeting_id}::uuid, ${JSON.stringify(created.audience)}::jsonb
			WHERE ${communicationAccess(cmd.actor, context.session, true)}`);
		audit(cmd, fact(cmd, "communication", "create", id, null, "1", "communication.saveDraft", null, created));
		return asDraft(created);
	});
}
function fact(
	_cmd: Command,
	subjectType: "communication" | "message_template",
	kind: "create" | "edit" | "remove",
	subjectId: string,
	beforeRevision: string | null,
	afterRevision: string,
	operation: string,
	beforeRow: object | null,
	afterRow: object | null,
) {
	const values = changed(
		permitted(beforeRow, subjectType === "communication" ? draftFields : templateFields),
		permitted(afterRow, subjectType === "communication" ? draftFields : templateFields),
	);
	return {
		subjectId,
		subjectType,
		kind,
		before: values.before,
		after: values.after,
		beforeRevision,
		afterRevision,
		operation,
	};
}
async function mutateDraft(tx: Tx, context: CommunicationContext, raw: unknown, operation: string) {
	const input = parse(c.deleteDraftRequest, raw);
	return command(tx, context, operation, input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const current = await lockDraft(
			tx,
			cmd.actor,
			context.session,
			input.input.communicationId,
			input.expectedRevision,
			["draft"],
		);
		cmd.writes.push(
			sql`DELETE FROM communication WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND state = 'draft' AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`,
		);
		audit(
			cmd,
			fact(cmd, "communication", "remove", current.id, current.revision, current.revision, operation, current, null),
		);
		return asDraft(current);
	});
}
async function schedule(tx: Tx, context: CommunicationContext, raw: unknown, onlyTime: boolean) {
	const input = parse(c.scheduleRequest, raw);
	const operation = onlyTime ? "communication.rescheduleReviewed" : "communication.scheduleReviewed";
	return command(tx, context, operation, input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const at = new Date(input.input.scheduledAt);
		if (!scheduleAccepted(new Date(), at)) deny("schedule_window_exceeded", { providerHandoffs: 0 });
		const id = input.input.communicationId;
		if (!onlyTime) {
			const { people, meeting_open, church_address, ...current } = lockedDraft(
				schedulingRow.safeParse(one(await tx.execute(schedulingSelect(cmd.actor, context.session, id)))),
				input.expectedRevision,
				["draft", "reviewed"],
			);
			if (!current.subject || !current.body_html) deny("invalid_input");
			if (churchMailingAddress(church_address) === null) deny("mailing_address_missing");
			if (usesRsvpLink(current.body_html) && !meeting_open) deny("rsvp_needs_meeting");
			if (onlyChildren(people)) deny("children_only", { providerCalls: 0 });
			const parts = reviewedParts(people);
			if (!parts.people.length) deny("invalid_input");
			const shown = input.input.recipientsDigest;
			if (shown && shown !== recipientsDigest(people))
				deny("stale_review", { previewBody: current.body_html, scriptExecution: false, providerCalls: 0 });
			const digest = reviewedDigest(current.subject, current.body_html, parts.people, parts.emails);
			const revision = nextRevision(current.revision);
			const scheduled = {
				...current,
				revision,
				state: "scheduled" as const,
				scheduled_at: at.toISOString(),
				review_digest: digest,
			};
			cmd.writes.push(sql`UPDATE communication SET state = 'scheduled', scheduled_at = ${at.toISOString()}::timestamptz,
				review_digest = ${digest}, revision = ${revision}::bigint, updated_at = clock_timestamp()
				WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`);
			audit(
				cmd,
				fact(cmd, "communication", "edit", current.id, current.revision, revision, operation, current, scheduled),
			);
			return c.scheduleResult.parse({
				...asDraft(scheduled),
				scheduleStatus: "accepted",
				scheduleSent: false,
				draftIntents: 0,
				replacementIntents: 0,
				scheduledAt: at.toISOString(),
			});
		}
		const current = await lockDraft(tx, cmd.actor, context.session, id, input.expectedRevision, ["scheduled"]);
		const revision = nextRevision(current.revision);
		const moved = { ...current, revision, scheduled_at: at.toISOString() };
		cmd.writes
			.push(sql`UPDATE communication SET scheduled_at = ${at.toISOString()}::timestamptz, revision = ${revision}::bigint, updated_at = clock_timestamp()
			WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND state = 'scheduled' AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`);
		audit(cmd, fact(cmd, "communication", "edit", current.id, current.revision, revision, operation, current, moved));
		return c.scheduleResult.parse({
			...asDraft(moved),
			scheduleStatus: "accepted",
			scheduleSent: false,
			draftIntents: 0,
			replacementIntents: 0,
			scheduledAt: at.toISOString(),
		});
	});
}
async function createTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.createTemplateRequest, raw);
	return command(tx, context, "communication.templates.create", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const body = templateBody(input.input);
		const id = randomUUID();
		cmd.writes
			.push(sql`INSERT INTO message_template (id, plant_id, name, description, category, meeting_type, subject, body_html, body_text)
			SELECT ${id}::uuid, ${cmd.actor.plantId}::uuid, ${body.name}, ${body.description}, ${body.category}, ${body.meetingType}, ${body.subject}, ${body.bodyHtml}, ${body.bodyText}
			WHERE ${communicationAccess(cmd.actor, context.session, true)}`);
		const created = {
			id,
			revision: "1",
			source_key: null,
			name: body.name,
			description: body.description,
			category: body.category,
			meeting_type: body.meetingType,
			subject: body.subject,
			body_html: body.bodyHtml,
			archived_at: null,
		};
		audit(cmd, fact(cmd, "message_template", "create", id, null, "1", "communication.templates.create", null, created));
		return asTemplate(created);
	});
}
async function forkTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.forkTemplateRequest, raw);
	const source = systemTemplate(input.input.sourceKey);
	if (!source) deny("invalid_subject");
	return command(tx, context, "communication.templates.fork", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const existing = templateRow.safeParse(
			one(
				await tx.execute(sql`WITH l AS MATERIALIZED (
						SELECT true AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${cmd.actor.plantId}), hashtext(${source.sourceKey}))) x
						WHERE ${communicationAccess(cmd.actor, context.session, true)}
					)
					SELECT t.* FROM l CROSS JOIN LATERAL (
						SELECT id, revision::text AS revision, source_key, name, description, category, meeting_type, subject, body_html,
						to_char(archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS archived_at
						FROM message_template WHERE l.locked AND plant_id = ${cmd.actor.plantId}::uuid AND source_key = ${source.sourceKey}
						AND ${communicationAccess(cmd.actor, context.session, true)}
					) t`),
			),
		);
		if (existing.success && !existing.data.archived_at) return asTemplate(existing.data);
		if (existing.success) {
			const current = existing.data;
			const revision = nextRevision(current.revision);
			cmd.writes.push(sql`UPDATE message_template SET archived_at = NULL, revision = ${revision}::bigint
				WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`);
			const next = { ...current, revision, archived_at: null };
			audit(
				cmd,
				fact(
					cmd,
					"message_template",
					"edit",
					current.id,
					current.revision,
					revision,
					"communication.templates.fork",
					current,
					next,
				),
			);
			return asTemplate(next);
		}
		const id = forkId(cmd.actor.plantId, source.sourceKey);
		const bodyText = plainText(source.bodyHtml);
		cmd.writes
			.push(sql`INSERT INTO message_template (id, plant_id, source_key, name, description, category, meeting_type, subject, body_html, body_text)
			SELECT ${id}::uuid, ${cmd.actor.plantId}::uuid, ${source.sourceKey}, ${source.name}, ${source.description}, ${source.category}, ${source.meetingType},
				${source.subject}, ${source.bodyHtml}, ${bodyText}
			WHERE ${communicationAccess(cmd.actor, context.session, true)}
			ON CONFLICT (id) DO NOTHING`);
		const created = {
			id,
			revision: "1",
			source_key: source.sourceKey,
			name: source.name,
			description: source.description,
			category: source.category,
			meeting_type: source.meetingType,
			subject: source.subject,
			body_html: source.bodyHtml,
			archived_at: null,
		};
		audit(cmd, fact(cmd, "message_template", "create", id, null, "1", "communication.templates.fork", null, created));
		return asTemplate(created);
	});
}
async function updateTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.updateTemplateRequest, raw);
	return command(tx, context, "communication.templates.update", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const current = await lockTemplate(tx, cmd.actor, context.session, input.input.templateId, input.expectedRevision);
		const body = templateBody(input.input.patch);
		const revision = nextRevision(current.revision);
		cmd.writes
			.push(sql`UPDATE message_template SET name = ${body.name}, description = ${body.description}, category = ${body.category},
			meeting_type = ${body.meetingType}, subject = ${body.subject}, body_html = ${body.bodyHtml}, body_text = ${body.bodyText}, revision = ${revision}::bigint
			WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`);
		const next = {
			...current,
			revision,
			name: body.name,
			description: body.description,
			category: body.category,
			meeting_type: body.meetingType,
			subject: body.subject,
			body_html: body.bodyHtml,
		};
		audit(
			cmd,
			fact(
				cmd,
				"message_template",
				"edit",
				current.id,
				current.revision,
				revision,
				"communication.templates.update",
				current,
				next,
			),
		);
		return asTemplate(next);
	});
}
async function archiveTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.templateIdRequest, raw);
	return command(tx, context, "communication.templates.archive", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const current = await lockTemplate(tx, cmd.actor, context.session, input.input.templateId, input.expectedRevision);
		const revision = nextRevision(current.revision);
		cmd.writes
			.push(sql`UPDATE message_template SET archived_at = coalesce(archived_at, clock_timestamp()), revision = ${revision}::bigint
			WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`);
		const next = { ...current, revision, archived_at: current.archived_at ?? new Date().toISOString() };
		audit(
			cmd,
			fact(
				cmd,
				"message_template",
				"edit",
				current.id,
				current.revision,
				revision,
				"communication.templates.archive",
				current,
				next,
			),
		);
		return asTemplate(next);
	});
}
async function deleteTemplate(tx: Tx, context: CommunicationContext, raw: unknown) {
	const input = parse(c.templateIdRequest, raw);
	return command(tx, context, "communication.templates.delete", input, async (cmd) => {
		if (!administers(cmd.actor)) deny("access_denied");
		const { referenced, ...current } = lockedTemplate(
			deletingRow.safeParse(
				one(
					await tx.execute(sql`WITH t AS (${templateSelect(cmd.actor, context.session, input.input.templateId)})
						SELECT t.*, EXISTS (SELECT 1 FROM communication c WHERE c.template_id = t.id AND c.plant_id = ${cmd.actor.plantId}::uuid) AS referenced
						FROM t`),
				),
			),
			input.expectedRevision,
		);
		if (referenced) deny("referenced");
		cmd.writes.push(
			sql`DELETE FROM message_template WHERE id = ${current.id}::uuid AND plant_id = ${cmd.actor.plantId}::uuid AND revision = ${current.revision}::bigint AND ${communicationAccess(cmd.actor, context.session, true)}`,
		);
		audit(
			cmd,
			fact(
				cmd,
				"message_template",
				"remove",
				current.id,
				current.revision,
				current.revision,
				"communication.templates.delete",
				current,
				null,
			),
		);
		return asTemplate(current);
	});
}

async function preview(tx: Tx, authority: RequestActor, request: unknown, previewOrigin?: string) {
	const input = parse(c.previewRequest, request);
	const reader = readerOf(authority);
	const audience = input.audience ?? emptyAudience;
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT
					(${input.meetingId ?? null}::uuid IS NULL OR EXISTS (SELECT 1 FROM meeting m WHERE m.id = ${input.meetingId ?? null}::uuid AND m.plant_id = ${reader.plantId}::uuid)) AS meeting_ok,
					${meetingOpen(sql`${input.meetingId ?? null}::uuid`, reader.plantId)} AS meeting_open,
					(SELECT pl.name FROM plant pl WHERE pl.id = ${reader.plantId}::uuid) AS church_name,
					${churchAddressSql(sql`${reader.plantId}::uuid`)} AS church_address,
					(${input.templateId ?? null}::uuid IS NULL OR EXISTS (SELECT 1 FROM message_template t WHERE t.id = ${input.templateId ?? null}::uuid AND t.plant_id = ${reader.plantId}::uuid)) AS template_ok,
					(${input.communicationId ?? null}::uuid IS NULL OR EXISTS (SELECT 1 FROM communication c WHERE c.id = ${input.communicationId ?? null}::uuid AND c.plant_id = ${reader.plantId}::uuid)) AS known,
					(SELECT c.subject FROM communication c WHERE c.id = ${input.communicationId ?? null}::uuid AND c.plant_id = ${reader.plantId}::uuid) AS subject,
					(SELECT c.review_digest FROM communication c WHERE c.id = ${input.communicationId ?? null}::uuid AND c.plant_id = ${reader.plantId}::uuid) AS review_digest,
					${audiencePeople(reader.plantId, audience)} AS people`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z
		.object({
			meeting_ok: z.boolean(),
			meeting_open: z.boolean(),
			church_name: z.string().nullable(),
			church_address: z.unknown(),
			template_ok: z.boolean(),
			known: z.boolean(),
			subject: z.string().nullable(),
			review_digest: z.string().nullable(),
			people: z.unknown(),
		})
		.parse(raw);
	if (!found.meeting_ok || !found.template_ok || !found.known) deny("invalid_subject");
	if (usesRsvpLink(input.bodyHtml) && !found.meeting_open) deny("rsvp_needs_meeting");
	const summary = summarizeAudience(found.people);
	const merge = previewOrigin ? { ...input.merge, rsvp_link: `${previewOrigin}/rsvp/preview` } : input.merge;
	const missing = mergeVariables(input.bodyHtml).filter((key) => merge[key] === undefined);
	if (missing.length) deny("missing_merge_variable", { missing, providerCalls: 0 });
	const previewBody = renderBody(input.bodyHtml, merge, "preview");
	const sourceBody = sanitizeHtml(input.bodyHtml);
	const parts = reviewedParts(found.people);
	const digest = reviewedDigest(found.subject, sourceBody ? sourceBody : null, parts.people, parts.emails);
	if (input.audienceChangedAfterReview || (found.review_digest !== null && found.review_digest !== digest))
		deny("stale_review", { previewBody, scriptExecution: false, providerCalls: 0 });
	return {
		previewBody,
		previewHtml: renderEmailHtml(
			input.bodyHtml,
			merge,
			{ churchName: found.church_name ?? "", mailingAddress: churchMailingAddress(found.church_address) },
			"preview",
		),
		scriptExecution: false,
		providerCalls: 0,
		eligibleEmails: summary.eligibleEmails,
		excludedMissingEmail: summary.missingEmailExclusions,
		duplicateAddressesRemoved: summary.duplicateAddressesRemoved,
	} satisfies z.output<typeof c.previewResult>;
}
async function audience(tx: Tx, authority: RequestActor, request: unknown, keys?: DeliveryKeys) {
	const input = parse(c.resolveAudienceRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT ${audiencePeople(reader.plantId, input)} AS people`,
			),
		),
	) as { allowed: boolean; people: unknown };
	requireAllowed(raw.allowed);
	return summarizeAudience(raw.people, keys ? await blockedAddresses(tx, raw.people, keys.addressKey) : undefined);
}
async function recipients(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.searchRecipientsRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT coalesce((
					SELECT jsonb_agg(jsonb_build_object('id', id, 'displayName', display_name, 'email', nullif(btrim(email), ''),
						'unsubscribedAt', ${optedOutAtSql(sql`${reader.plantId}::uuid`, sql`found.id`)},
						'child', ${childSql(sql`${reader.plantId}::uuid`, sql`found.id`)},
						'guardians', ${routedNameListSql(sql`${reader.plantId}::uuid`, sql`found.id`)}))
					FROM (
						SELECT id, display_name, email FROM person
						WHERE plant_id = ${reader.plantId}::uuid AND tenant_id = ${reader.plantId}::uuid AND state = 'live'
						AND ${personSearchMatch(input.query)}
						ORDER BY display_name, id LIMIT 20
					) found
				), '[]'::jsonb) AS people`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z
		.object({
			people: z.array(
				z.object({
					id: z.uuid(),
					displayName: z.string(),
					email: z.string().nullable(),
					unsubscribedAt: z.string().nullable(),
					child: z.boolean(),
					guardians: z.array(z.string()),
				}),
			),
		})
		.parse(raw);
	return c.recipientResult.parse({ people: found.people, limit: 20 });
}
async function merge(tx: Tx, authority: RequestActor, raw: unknown) {
	const input = parse(c.resolveMergeRequest, raw);
	const reader = readerOf(authority);
	const found = z
		.object({ allowed: z.boolean() })
		.parse(one(await tx.execute(sql`SELECT ${communicationAccess(reader, reader.session, true)} AS allowed`)));
	requireAllowed(found.allowed);
	const bodyHtml = renderBody(input.bodyHtml, input.merge);
	return { bodyHtml, bodyText: plainText(bodyHtml) } satisfies z.output<typeof c.mergeResult>;
}
async function templates(tx: Tx, authority: RequestActor) {
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, false),
				sql`SELECT coalesce((
					SELECT jsonb_agg(jsonb_build_object(
						'id', id, 'revision', revision::text, 'source_key', source_key, 'name', name, 'description', description,
						'category', category, 'meeting_type', meeting_type, 'subject', subject, 'body_html', body_html,
						'archived_at', to_char(archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
					))
					FROM message_template WHERE plant_id = ${reader.plantId}::uuid
				), '[]'::jsonb) AS rows`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z.object({ rows: z.array(templateRow) }).parse(raw);
	const forks = new Map(
		found.rows.filter((row) => row.source_key && !row.archived_at).map((row) => [row.source_key, row]),
	);
	const listed = [
		...systemTemplates.map((template) => {
			const fork = forks.get(template.sourceKey);
			return fork ? asTemplate(fork) : asSystem(template);
		}),
		...found.rows.filter((row) => !row.source_key && !row.archived_at).map(asTemplate),
	];
	return c.templateListResult.parse({ templates: listed });
}
async function template(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.recordRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, false),
				sql`SELECT (
					SELECT jsonb_build_object(
						'id', id, 'revision', revision::text, 'source_key', source_key, 'name', name, 'description', description,
						'category', category, 'meeting_type', meeting_type, 'subject', subject, 'body_html', body_html,
						'archived_at', to_char(archived_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
					)
					FROM message_template WHERE id = ${input.id}::uuid AND plant_id = ${reader.plantId}::uuid
				) AS row`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z.object({ row: templateRow.nullable() }).parse(raw);
	if (!found.row) deny("not_found");
	return asTemplate(found.row);
}
async function meetingTemplate(tx: Tx, authority: RequestActor, raw: unknown) {
	const input = parse(c.meetingTemplateRequest, raw);
	const listed = await templates(tx, authority);
	const fork = listed.templates.find(
		(template) =>
			template.origin === "plant" &&
			template.category === "meeting_invitation" &&
			template.meetingType === input.meetingType &&
			!template.archived,
	);
	if (fork) return fork;
	const system = systemInvitation(input.meetingType);
	if (!system) throw Error(`No system invitation for ${input.meetingType} meetings`);
	return asSystem(system);
}
async function getDraft(tx: Tx, authority: RequestActor, request: unknown) {
	const input = parse(c.recordRequest, request);
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT (
					SELECT jsonb_build_object(
						'id', id, 'revision', revision::text, 'state', state, 'subject', subject, 'body_html', body_html, 'body_text', body_text,
						'template_id', template_id, 'template_source', template_source, 'meeting_id', meeting_id, 'audience', audience,
						'scheduled_at', to_char(scheduled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'review_digest', review_digest
					)
					FROM communication WHERE id = ${input.id}::uuid AND plant_id = ${reader.plantId}::uuid
				) AS row`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z.object({ row: draftRow.nullable() }).parse(raw);
	if (!found.row) deny("not_found");
	return asDraft(found.row);
}
async function listDrafts(tx: Tx, authority: RequestActor) {
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT coalesce((
					SELECT jsonb_agg(jsonb_build_object(
						'id', id, 'revision', revision::text, 'state', state, 'subject', subject, 'body_html', body_html, 'body_text', body_text,
						'template_id', template_id, 'template_source', template_source, 'meeting_id', meeting_id, 'audience', audience,
						'scheduled_at', to_char(scheduled_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'review_digest', review_digest
					) ORDER BY created_at, id)
					FROM communication WHERE plant_id = ${reader.plantId}::uuid AND state = 'draft'
				), '[]'::jsonb) AS rows`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z.object({ rows: z.array(draftRow) }).parse(raw);
	return c.draftListResult.parse({ drafts: found.rows.map(asDraft) });
}
async function churchName(tx: Tx, authority: RequestActor) {
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, false),
				sql`SELECT (SELECT name FROM plant WHERE id = ${reader.plantId}::uuid) AS name,
					${churchAddressSql(sql`${reader.plantId}::uuid`)} AS address`,
			),
		),
	) as { allowed: boolean; name: string | null; address: unknown };
	requireAllowed(raw.allowed);
	return c.churchNameResult.parse({ churchName: raw.name, mailingAddress: churchMailingAddress(raw.address) });
}
async function teams(tx: Tx, authority: RequestActor) {
	const reader = readerOf(authority);
	const raw = one(
		await tx.execute(
			whenLive(
				communicationAccess(reader, reader.session, true),
				sql`SELECT coalesce((
					SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY sort_order, name)
					FROM team WHERE plant_id = ${reader.plantId}::uuid AND state IN ('active', 'forming') AND archived_at IS NULL
				), '[]'::jsonb) AS teams`,
			),
		),
	) as { allowed: boolean };
	requireAllowed(raw.allowed);
	const found = z.object({ teams: z.array(z.object({ id: z.uuid(), name: z.string() })) }).parse(raw);
	return c.teamListResult.parse({ teams: found.teams });
}
