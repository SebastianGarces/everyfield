import { sql, type SQL, type SqlLiteral } from "@everyfield/db/query";
import { liveAccess, liveRead } from "@everyfield/domain/access";
import { selectCodes, signupCodeRow, usableCode } from "@everyfield/domain/organizations";
import { invitationDeliveryOf, latestInvitationMail, latestInvitationMailOf } from "@everyfield/domain/identity";
import { z } from "zod";
import type { EvryActor } from "../context/actor.ts";
import { discoveryRead, fromDiscovery } from "../context/authority.ts";
import { liveJob } from "../runtime/job.ts";
import { mailReport } from "@everyfield/contracts/communication";
import { invitationCode } from "@everyfield/contracts/identity";
import { COMMUNICATION_COMMANDS } from "../adapters/communication/commands/index.ts";
import { MEETINGS_COMMANDS } from "../adapters/meetings/commands/index.ts";
import { INVITATION_COMMANDS } from "../adapters/meetings/commands/invitation.ts";
import { NOTIFICATION_COMMANDS } from "../adapters/notifications/commands/index.ts";
import { untouchedMail } from "../adapters/communication/reads/index.ts";
import { FOLLOWUP_COMMANDS } from "../adapters/followups/commands/index.ts";
import { ASSESSMENT_INTELLIGENCE_COMMANDS, INTELLIGENCE_COMMANDS } from "../adapters/intelligence/commands/index.ts";
import { organizationAdmin } from "../adapters/native.ts";
import { SIGNUP_CODES } from "../adapters/relationships/reads/index.ts";
import { PEOPLE_COMMANDS } from "../adapters/people/commands/index.ts";
import { ASSESSMENT_COMMANDS } from "../adapters/people-assessments/commands/index.ts";
import { SETTINGS_COMMANDS } from "../adapters/settings/index.ts";
import { TASK_COMMANDS } from "../adapters/tasks/commands/index.ts";
import { UP_NEXT_COMMANDS } from "../adapters/tasks/commands/upnext.ts";
import { DOCUMENTS_COMMANDS } from "../adapters/documents/commands/index.ts";
import { ORGANIZATION_COMMANDS } from "../adapters/people-organization/commands/index.ts";
import { TEAMS_COMMANDS } from "../adapters/teams/commands/index.ts";
import { ONBOARDING_COMMANDS } from "../adapters/onboarding/commands/index.ts";
import { FEEDBACK_COMMANDS } from "../adapters/feedback/commands/index.ts";
import { PIPELINE_COMMANDS } from "../adapters/pipeline/commands/index.ts";
import { OVERSIGHT_COMMANDS } from "../adapters/oversight/commands/index.ts";
import { LAUNCH_COMMANDS } from "../adapters/launch/commands/index.ts";
import { currentPerson, importOutcome, personOutcome, type ReviewedWrite } from "./types.ts";
import { WIKI_COMMANDS } from "../adapters/wiki/commands/index.ts";
import { worded } from "../catalog/types.ts";
import { articleLive } from "../conversations/liveness.ts";

export const refusalCode = (code: string) =>
	code === "conflict" ? "revision_conflict" : code === "unavailable" ? "access_denied" : code;

export const REVIEWED_WRITES = {
	...PEOPLE_COMMANDS,
	...ASSESSMENT_COMMANDS,
	...ORGANIZATION_COMMANDS,
	...COMMUNICATION_COMMANDS,
	...NOTIFICATION_COMMANDS,
	...TEAMS_COMMANDS,
	...INTELLIGENCE_COMMANDS,
	...MEETINGS_COMMANDS,
	...INVITATION_COMMANDS,
	...SETTINGS_COMMANDS,
	...ONBOARDING_COMMANDS,
	...FEEDBACK_COMMANDS,
	...PIPELINE_COMMANDS,
	...ASSESSMENT_INTELLIGENCE_COMMANDS,
	...TASK_COMMANDS,
	...UP_NEXT_COMMANDS,
	...FOLLOWUP_COMMANDS,
	...WIKI_COMMANDS,
	...DOCUMENTS_COMMANDS,
	...LAUNCH_COMMANDS,
	...OVERSIGHT_COMMANDS,
} as const;
export type Operation = keyof typeof REVIEWED_WRITES;
export const operation = z.enum(Object.keys(REVIEWED_WRITES) as [Operation]);

export type Offered = (operation: string) => boolean;
export const everyOperation: Offered = () => true;

export const NOW_WRITES = (Object.values(REVIEWED_WRITES) as ReviewedWrite<unknown>[]).flatMap((w) =>
	w.approveNow ? [w.operation] : [],
);
export const REASON_WRITES = (Object.values(REVIEWED_WRITES) as ReviewedWrite<unknown>[]).flatMap((w) =>
	w.approveNow?.reason ? [w.operation] : [],
);

export function allowedWrites(actor: EvryActor, offered: Offered = everyOperation) {
	return (Object.values(REVIEWED_WRITES) as ReviewedWrite<unknown>[])
		.filter((w) => offered(w.operation) && w.allowed(actor) && (w.offered?.(actor) ?? true))
		.map((w) => worded(actor, w));
}
const visibleWrites = (actor: EvryActor) =>
	(Object.values(REVIEWED_WRITES) as ReviewedWrite<unknown>[]).filter((w) => w.allowed(actor)).map((w) => w.operation);

export const mine = (actor: EvryActor) =>
	sql`p.account_id=${actor.accountId}::uuid AND p.tenant_id=${actor.owner.id}::uuid
		AND p.operation=ANY(${sql.param(visibleWrites(actor))}::text[])`;
export const readable = (actor: EvryActor) =>
	sql`((${mine(actor)} AND ${liveRead({ session: actor.session, owner: actor.owner, seatId: actor.seatId ?? undefined })})
		OR (${ownSeating(actor)}) OR EXISTS(SELECT FROM conversation pc WHERE pc.id=p.conversation_id AND ${discoveryRead(actor, "pc")}))`;
export const inDiscoveryChat = <A extends string>(alias: SqlLiteral<A>) =>
	`EXISTS(SELECT FROM conversation pc WHERE pc.id=${alias}.conversation_id AND ${fromDiscovery("pc")})`;
const SEATING = ["onboarding.createPlant", "discovery.convertToPlant"];
const ownSeating = (actor: EvryActor) =>
	sql`p.account_id=${actor.accountId}::uuid AND p.tenant_id=${actor.accountId}::uuid AND p.operation=ANY(${sql.param(SEATING)}::text[])
		AND ${liveRead({ session: actor.session, owner: { kind: "account", id: actor.accountId } as never })}`;
export const REVIEW_MINUTES = 15;
export const staleMessage = (alias: string) =>
	`coalesce(${alias}.review->'target'->>'kind'='message' AND NOT EXISTS(SELECT FROM communication t WHERE t.id=(${alias}.review->'target'->>'id')::uuid
		AND t.plant_id=${alias}.tenant_id AND t.revision=(${alias}.input->>'expectedRevision')::bigint
		AND ${untouchedMail("t")}=(${alias}.input->>'untouched')::int),false)`;
export const staleMerge = (alias: string) =>
	`EXISTS(SELECT FROM person_merge pm WHERE pm.tenant_id=${alias}.tenant_id
		AND greatest(pm.merged_at,pm.unmerged_at)>${alias}.expires_at-interval '${REVIEW_MINUTES} minutes'
		AND (strpos(${alias}.input::text,pm.source_id::text)>0 OR strpos(${alias}.input::text,pm.survivor_id::text)>0
			OR ${alias}.review->'target'->>'id' IN (pm.source_id::text,pm.survivor_id::text)))`;
export const stale = (alias: string) => `(${staleMessage(alias)} OR ${staleMerge(alias)})`;
const staleCause = (alias: string) =>
	`CASE WHEN ${alias}.state='pending' THEN CASE WHEN ${staleMessage(alias)} THEN 'message' WHEN ${staleMerge(alias)} THEN 'merge' END END`;
export const projection = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql`${sql.raw(`jsonb_build_object('id',${alias}.id,'conversationId',${alias}.conversation_id,'operation',${alias}.operation,
		'revision',${alias}.revision,'digest',${alias}.digest,'expiresAt',${alias}.expires_at,'approvedAt',${alias}.approved_at,
		'status',CASE WHEN ${alias}.state='pending' AND ${alias}.expires_at<=clock_timestamp() THEN 'expired' ELSE ${alias}.state END,
		'review',CASE WHEN ${alias}.review->'target'='null'::jsonb
			OR ${alias}.review->'target'->>'kind' NOT IN ('person','retired_person','message','team','role','training','responsibility','household','tag')
			OR (${alias}.review->'target'->>'kind'='person' AND EXISTS(SELECT FROM person t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.tenant_id=${alias}.tenant_id AND t.state='live'))
			OR (${alias}.review->'target'->>'kind'='retired_person' AND EXISTS(SELECT FROM person t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.tenant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='message' AND EXISTS(SELECT FROM communication t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='task' AND EXISTS(SELECT FROM task t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id AND t.deleted_at IS NULL))
			OR (${alias}.review->'target'->>'kind'='household' AND EXISTS(SELECT FROM household t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='tag' AND EXISTS(SELECT FROM tag t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='team' AND EXISTS(SELECT FROM team t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='role' AND EXISTS(SELECT FROM team_role t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='training' AND EXISTS(SELECT FROM training_program t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='responsibility' AND EXISTS(SELECT FROM responsibility t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id AND t.removed_at IS NULL))
			OR (${alias}.review->'target'->>'kind'='article' AND `)}${articleLive(sql.raw(`(${alias}.review->'target'->>'id')::uuid`), sql.raw(`${alias}.tenant_id`))}${sql.raw(`)
			OR (${alias}.review->'target'->>'kind'='plant' AND (${alias}.review->'target'->>'id')::uuid=${alias}.tenant_id)
			OR (${alias}.review->'target'->>'kind'='meeting' AND EXISTS(SELECT FROM meeting t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id AND t.retired_at IS NULL))
			OR (${alias}.review->'target'->>'kind'='venue' AND EXISTS(SELECT FROM venue t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.plant_id=${alias}.tenant_id))
			OR (${alias}.review->'target'->>'kind'='document' AND EXISTS(SELECT FROM document t WHERE t.id=(${alias}.review->'target'->>'id')::uuid AND t.tenant_id=${alias}.tenant_id
				AND (t.kind<>'church_document' OR t.archived_at IS NULL)))
			OR ${alias}.review->'target'->>'kind'='template'
			THEN ${alias}.review ELSE jsonb_build_object('target',NULL,'changes','[]'::jsonb,'withheld',true) END,
		'outcome',coalesce(${alias}.outcome,(SELECT 'unknown' FROM job j WHERE j.id=${alias}.job_id AND ${alias}.state='approved'
			AND NOT ${liveJob("j")}),CASE WHEN ${alias}.state='approved' AND ${alias}.job_id IS NULL
			AND ${alias}.approved_at<clock_timestamp()-interval '2 minutes' THEN 'unknown' END),
		'executing',${alias}.state='approved' AND ${alias}.outcome IS NULL AND EXISTS(SELECT FROM job j WHERE j.id=${alias}.job_id
			AND ${liveJob("j")}),
		'stale',${staleCause(alias)},
		'receipt',${alias}.receipt,'now',clock_timestamp())
		||CASE WHEN ${alias}.state='pending' AND ${inDiscoveryChat(alias)} THEN '{"closed":true}'::jsonb ELSE '{}'::jsonb END`)}
		||${invitationDeliveryRow(alias)}`;

const DELIVERED_INVITES = ["seats.invite", "seats.resendInvitation"] as const;
const invitationDeliveryRow = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql`${sql.raw(`CASE WHEN ${alias}.outcome='completed' AND ${alias}.operation IN ('${DELIVERED_INVITES.join("','")}')
		AND ${alias}.receipt->>'receiptId' IS NOT NULL AND ${alias}.receipt->>'revision' IS NOT NULL
		THEN jsonb_build_object('invitationDelivery',(SELECT to_jsonb(x) FROM (SELECT ${alias}.approved_at AS queued_at,clock_timestamp() AS read_at,latest.*
			FROM (SELECT ${alias}.tenant_id,(${alias}.receipt->>'receiptId')::uuid AS id,${alias}.receipt->>'revision' AS revision) inv `)}${latestInvitationMailOf(sql`inv`)}${sql.raw(`) x))
		ELSE '{}'::jsonb END`)}`;

const targetKind = z.enum([
	"person",
	"retired_person",
	"message",
	"task",
	"team",
	"role",
	"training",
	"responsibility",
	"household",
	"tag",
	"meeting",
	"venue",
	"church",
	"plant",
	"seat",
	"invitation",
	"signup_code",
	"connection",
	"organization",
	"account",
	"article",
	"document",
	"template",
	"program",
]);
export const change = z.strictObject({ field: z.string(), before: z.unknown(), after: z.unknown() });
export const reviewedPerson = z.strictObject({
	id: z.uuid(),
	label: z.string(),
	changes: z.array(change),
	unchanged: z.string().optional(),
});
export const reviewedRow = z.strictObject({
	row: z.int(),
	outcome: z.enum(["create", "create_and_review", "skip", "fail"]),
	label: z.string().nullable(),
	reason: z.string().nullable(),
});
const review = z.strictObject({
	target: z
		.strictObject({
			kind: targetKind,
			id: z.string(),
			label: z.string(),
			articleId: z.uuid().optional(),
			href: z.string().optional(),
			when: z.string().optional(),
		})
		.nullable(),
	changes: z.array(change),
	people: z.array(reviewedPerson).optional(),
	rows: z.array(reviewedRow).optional(),
	notes: z.array(z.string()).optional(),
	earlier: z.array(change).optional(),
	refusal: z.string().optional(),
	private: z.literal(true).optional(),
	withheld: z.literal(true).optional(),
});
export const proposalRow = z.strictObject({
	id: z.uuid(),
	conversationId: z.uuid(),
	operation,
	revision: z.number().int(),
	digest: z.string(),
	expiresAt: z.coerce.date(),
	approvedAt: z.coerce.date().nullable(),
	status: z.enum(["pending", "approved", "cancelled", "expired"]),
	review,
	outcome: z.enum(["completed", "failed", "refused", "unknown"]).nullable(),
	executing: z.boolean(),
	stale: z.enum(["message", "merge"]).nullable(),
	receipt: z
		.strictObject({
			receiptId: z.uuid().optional(),
			meetingId: z.uuid().optional(),
			revision: z.string().optional(),
			code: z.string().optional(),
			report: mailReport.optional(),
			people: z.array(personOutcome).optional(),
			import: importOutcome.optional(),
			current: z.array(currentPerson).optional(),
			reached: z.literal(true).optional(),
			own: z.literal(true).optional(),
		})
		.nullable(),
	now: z.coerce.date(),
	closed: z.literal(true).optional(),
	invitationDelivery: latestInvitationMail.transform(invitationDeliveryOf).optional(),
	invitationShare: z.strictObject({ code: invitationCode }).optional(),
	signupCode: signupCodeRow.optional(),
});
export type Proposal = z.infer<typeof proposalRow>;

const seesInvitations = (actor: EvryActor) =>
	actor.contextKind === "plant" && (actor.role === "owner" || actor.role === "admin");
const sharable = (actor: EvryActor) =>
	sql`inv.tenant_id=${actor.owner.id}::uuid AND inv.purpose='seat' AND inv.state='pending'
		AND inv.code IS NOT NULL AND inv.created_at>clock_timestamp()-interval '720 hours'
		AND ${liveRead(liveAccess(actor.authority), true)}`;
const invitationShareRow = (actor: EvryActor) =>
	seesInvitations(actor)
		? sql`CASE WHEN p.outcome='completed' AND p.operation IN ('seats.invite','seats.resendInvitation') AND p.tenant_id=${actor.owner.id}::uuid
			THEN coalesce((SELECT jsonb_build_object('invitationShare',jsonb_build_object('code',inv.code)) FROM invitation inv
				WHERE inv.id=(p.receipt->>'receiptId')::uuid AND ${sharable(actor)}),'{}'::jsonb)
			ELSE '{}'::jsonb END`
		: sql`'{}'::jsonb`;

export const invitationCodesOf = (actor: EvryActor, ids: SQL) =>
	seesInvitations(actor)
		? sql`coalesce((SELECT jsonb_object_agg(inv.id,inv.code) FROM invitation inv WHERE inv.id IN (${ids}) AND ${sharable(actor)}),'{}'::jsonb)`
		: sql`'{}'::jsonb`;
export const invitationCodes = z.record(z.uuid(), invitationCode);

const ownCodes = (actor: EvryActor) =>
	sql`i.organization_id=${actor.owner.id}::uuid AND ${liveRead(liveAccess(actor.authority), true)}`;
const signupCodeOf = <AliasName extends string>(actor: EvryActor, alias: SqlLiteral<AliasName>) => {
	if (!organizationAdmin(actor)) return sql`'{}'::jsonb`;
	const p = sql.raw(alias);
	const made = sql`${p}.operation='associations.createCode' AND ${p}.outcome='completed'
		AND i.id=(${p}.receipt->>'receiptId')::uuid AND ${usableCode(sql`i`)}`;
	const revoked = sql`${p}.operation='associations.revokeCode' AND i.id=(${p}.review->'target'->>'id')::uuid`;
	return sql`CASE WHEN ${p}.operation IN ('associations.createCode','associations.revokeCode')
		THEN coalesce((SELECT jsonb_build_object('signupCode',to_jsonb(x)) FROM (${selectCodes(sql`((${made}) OR (${revoked})) AND ${ownCodes(actor)}`, 0)}) x),'{}'::jsonb)
		ELSE '{}'::jsonb END`;
};
export const signupCodesOf = (actor: EvryActor, ids: SQL) =>
	organizationAdmin(actor)
		? sql`coalesce((SELECT jsonb_object_agg(x.id,to_jsonb(x)) FROM (${selectCodes(sql`i.id IN (${ids}) AND ${ownCodes(actor)}`, SIGNUP_CODES.latest)}) x),'{}'::jsonb)`
		: sql`'{}'::jsonb`;
export const signupCodes = z.record(z.uuid(), signupCodeRow);

export const shownProjection = <AliasName extends string>(actor: EvryActor, alias: SqlLiteral<AliasName>) =>
	sql`${projection(alias)}||${signupCodeOf(actor, alias)}`;

export const currentReview = (actor: EvryActor, id: SQL) =>
	sql`SELECT ${shownProjection(actor, "p")}||${invitationShareRow(actor)} AS proposal FROM proposal p WHERE p.id=${id} AND ${readable(actor)}`;

export const reviewsOf = (actor: EvryActor, ids: SQL) =>
	sql`coalesce((SELECT jsonb_object_agg(x.id,(${currentReview(actor, sql`x.id`)})) FROM (${ids}) x(id)),'{}'::jsonb)`;
export const reviewMap = z.record(z.uuid(), proposalRow.nullable());
