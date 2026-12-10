import type { Database } from "@everyfield/db/client";
import { evryAvailable } from "@everyfield/db/provider";
import { readSwitches, switchedOff } from "@everyfield/domain/flags";
import { sql, type SQL, type SqlLiteral } from "@everyfield/db/query";
import { queueJobsFor } from "@everyfield/domain/jobs";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { EvryActor } from "../context/actor.ts";
import {
	currentAuthority,
	discoveryChat,
	discoveryHeld,
	discoveryRead,
	fromDiscovery,
	liveAuthority,
	movedChurch,
	refusedFor,
} from "../context/authority.ts";
import { retainedEvents } from "./retained.ts";
import { EvryRefusal, projectError } from "../context/errors.ts";
import { liveJob } from "../runtime/job.ts";
import { discoveryDailyQuestions } from "../runtime/model.ts";
import {
	invitationCodes,
	invitationCodesOf,
	projection,
	proposalRow,
	readable,
	reviewMap,
	reviewsOf,
	signupCodes,
	signupCodesOf,
} from "../proposals/review.ts";
import { attachment, attachmentsOf, attachmentState, ATTACHMENTS, stagedIn } from "../attachments/store.ts";

const PAGE_SIZE = 24;
const EVENT_PAGE = 200;
const TERMINAL_JOB = sql`('succeeded','failed','cancelled','superseded')`;
const liveRun = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql`EXISTS(SELECT FROM job j WHERE j.id=${sql.raw(alias)}.active_turn_id AND ${sql.raw(liveJob("j"))})`;

const uuid = z.uuid();
const UUID_TEXT = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$";
const text = z.string().trim().min(1).max(8_000);
const requestKey = z.string().min(8).max(200);
export const reference = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("person"), id: z.uuid() }),
	z.strictObject({ kind: z.literal("photo"), id: z.uuid() }),
	z.strictObject({ kind: z.literal("meeting"), id: z.uuid() }),
	z.strictObject({ kind: z.literal("article"), slug: z.string().min(1).max(300) }),
	z.strictObject({ kind: z.literal("page"), route: z.string().min(1).max(200) }),
]);
export type Reference = z.infer<typeof reference>;
export const userMessageBody = z.strictObject({
	text: z.string(),
	references: z.array(reference).default([]),
	attachments: z.array(attachment).default([]),
	retryOf: z.int().optional(),
	browserZone: z.string().optional(),
});
const submitInput = z.strictObject({
	requestKey,
	text,
	references: z.array(reference).max(64).default([]),
	attachments: z.array(attachment).max(ATTACHMENTS.perTurn).default([]),
});
const createInput = z.strictObject({ requestKey, title: z.string().trim().min(1).max(120).optional() });
const listInput = z.strictObject({
	search: z.string().trim().min(1).max(200).optional(),
	page: z.int().min(1).max(100_000).default(1),
});

async function admitTurn(db: Database, action: "evry.createConversation" | "evry.submitTurn" | "evry.retryTurn") {
	if (!evryAvailable()) throw new EvryRefusal("evry_unavailable");
	if (switchedOff(await readSwitches(db), "evry-model-calls", action)) throw new EvryRefusal("model_paused");
}

function parse<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
	const r = schema.safeParse(raw);
	if (!r.success) throw new EvryRefusal("invalid_input");
	return r.data;
}

const owned = <AliasName extends string>(actor: EvryActor, alias: SqlLiteral<AliasName>) =>
	sql`${sql.raw(alias)}.account_id=${actor.accountId}::uuid AND ${sql.raw(alias)}.tenant_id=${actor.owner.id}::uuid`;

const own = <AliasName extends string>(actor: EvryActor, alias: SqlLiteral<AliasName>) =>
	sql`${owned(actor, alias)} AND NOT ${discoveryChat(alias)}`;
const visible = <AliasName extends string>(actor: EvryActor, alias: SqlLiteral<AliasName>) =>
	sql`((${own(actor, alias)} AND ${liveAuthority(actor)}) OR ${discoveryRead(actor, alias)})`;

const today = sql`(clock_timestamp() AT TIME ZONE coalesce(qa.personal_timezone,'UTC'))::date`;
const openDiscovery = (account: SQL) =>
	sql`EXISTS(SELECT FROM discovery qd WHERE qd.account_id=${account} AND qd.converted_at IS NULL)`;

async function reserveQuestion(db: Database, actor: EvryActor, conversationId: string, requestKey: string) {
	const limit = discoveryDailyQuestions();
	const r = await db.execute(sql`
		WITH asked AS (
			SELECT c.account_id,${today} AS day FROM conversation c JOIN account qa ON qa.id=c.account_id
			WHERE c.id=${conversationId}::uuid AND ${owned(actor, "c")} AND c.context_kind='account' AND c.tenant_id=c.account_id
				AND ${openDiscovery(sql`c.account_id`)}
				AND NOT EXISTS(SELECT FROM conversation_event e WHERE e.conversation_id=c.id AND e.request_key=${requestKey})
		), reserved AS (
			INSERT INTO evry_question_day(account_id,day,questions)
			SELECT account_id,day,1 FROM asked WHERE ${limit}::int>0
			ON CONFLICT (account_id,day) DO UPDATE SET questions=evry_question_day.questions+1
				WHERE evry_question_day.questions<${limit}::int
			RETURNING id
		)
		SELECT EXISTS(SELECT FROM asked) AS counted,(SELECT id FROM reserved) AS reserved`);
	const row = z.strictObject({ counted: z.boolean(), reserved: z.uuid().nullable() }).parse(r.rows[0]);
	if (row.counted && !row.reserved) throw new EvryRefusal("question_limit");
	return row.reserved;
}

const returnQuestion = (db: Database, reserved: string) =>
	db.execute(sql`UPDATE evry_question_day SET questions=questions-1 WHERE id=${reserved}::uuid AND questions>0`);

const conversationRow = z.strictObject({
	id: z.uuid(),
	title: z.string(),
	context: z.enum(["account", "plant", "sending_church", "sending_network"]),
	lastSequence: z.coerce.number(),
	activeTurnId: z.uuid().nullable(),
	updatedAt: z.coerce.date(),
	discovery: z.boolean(),
});
export type Conversation = z.infer<typeof conversationRow>;
const conversationJson = <AliasName extends string>(alias: SqlLiteral<AliasName>) =>
	sql.raw(
		`jsonb_build_object('id',${alias}.id,'title',${alias}.title,'context',${alias}.context_kind,'lastSequence',${alias}.last_sequence,'activeTurnId',${alias}.active_turn_id,'updatedAt',${alias}.updated_at,'discovery',${fromDiscovery(alias)})`,
	);

export const eventRow = z.strictObject({
	sequence: z.coerce.number(),
	turnId: z.uuid().nullable(),
	kind: z.enum(["user_message", "assistant_text", "tool_result", "status"]),
	body: z.record(z.string(), z.unknown()),
	createdAt: z.coerce.date(),
});
export type ConversationEvent = z.infer<typeof eventRow>;

const titleOf = (value: string) => {
	const line = value.replace(/\s+/g, " ").trim();
	return line.length > 80 ? line.slice(0, 79) + "…" : line;
};

export async function createConversation(db: Database, actor: EvryActor, raw: unknown): Promise<Conversation> {
	const input = parse(createInput, raw);
	await admitTurn(db, "evry.createConversation");
	const r = await db.execute(sql`
		WITH known AS (
			SELECT a.subject_id FROM audit_event a
			WHERE a.tenant_id=${actor.owner.id}::uuid AND a.request_key=${input.requestKey} AND a.actor_id=${actor.accountId}::uuid AND a.action='evry.conversation_created'
		), limited AS (
			SELECT FROM account qa WHERE qa.id=${actor.accountId}::uuid AND ${actor.contextKind === "account"}::boolean
				AND qa.id=${actor.owner.id}::uuid AND ${openDiscovery(sql`qa.id`)}
				AND coalesce((SELECT q.questions FROM evry_question_day q WHERE q.account_id=qa.id AND q.day=${today}),0)>=${discoveryDailyQuestions()}::int
		), c AS (
			INSERT INTO conversation(tenant_id,account_id,context_kind,title)
			SELECT ${actor.owner.id}::uuid,${actor.accountId}::uuid,${actor.contextKind},${input.title ?? "New conversation"}
			WHERE NOT EXISTS(SELECT FROM known) AND NOT EXISTS(SELECT FROM limited) AND ${currentAuthority(actor)}
			RETURNING *
		), audit AS (
			INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,request_key)
			SELECT tenant_id,account_id,'evry.conversation_created','create','conversation',id,${input.requestKey} FROM c
		)
		SELECT coalesce((SELECT ${conversationJson("c")} FROM c),
			(SELECT ${conversationJson("k")} FROM conversation k JOIN known ON known.subject_id=k.id WHERE ${owned(actor, "k")})) AS conversation,
			EXISTS(SELECT FROM limited) AS limited`);
	const row = r.rows[0];
	if (!row?.conversation) throw new EvryRefusal(row?.limited === true ? "question_limit" : "access_denied");
	return conversationRow.parse(row.conversation);
}

export async function listConversations(db: Database, actor: EvryActor, raw: unknown) {
	const input = parse(listInput, raw);
	const pattern = input.search ? "%" + input.search.replace(/[\\%_]/g, (c) => "\\" + c) + "%" : null;
	const r = await db.execute(sql`
		WITH matched AS (
			SELECT c.*,${discoveryChat("c")} AS from_discovery FROM conversation c
			WHERE ${visible(actor, "c")} AND (${pattern}::text IS NULL OR c.title ILIKE ${pattern} OR EXISTS(
				SELECT FROM conversation_event e WHERE e.conversation_id=c.id AND e.kind='user_message' AND e.body->>'text' ILIKE ${pattern}))
		)
		SELECT (SELECT count(*)::int FROM matched) AS total,
			coalesce((SELECT jsonb_agg(${conversationJson("p")} ORDER BY p.from_discovery, p.updated_at DESC, p.id DESC) FROM (
				SELECT * FROM matched ORDER BY from_discovery, updated_at DESC, id DESC LIMIT ${PAGE_SIZE} OFFSET ${(input.page - 1) * PAGE_SIZE}
			) p), '[]'::jsonb) AS items`);
	const row = z.strictObject({ total: z.number(), items: z.array(conversationRow) }).parse(r.rows[0]);
	return {
		items: row.items,
		total: row.total,
		page: input.page,
		next: input.page * PAGE_SIZE < row.total ? input.page + 1 : null,
	};
}

export async function readConversation(db: Database, actor: EvryActor, id: string, after = 0) {
	const conversationId = parse(uuid, id);
	const read = await conversationPage(db, actor, sql`${conversationId}::uuid`, parse(z.int().min(0), after));
	if (!read) throw await refusedFor(db, actor, sql`${conversationId}::uuid`);
	return read;
}

export async function openLatestConversation(db: Database, actor: EvryActor) {
	return conversationPage(
		db,
		actor,
		sql`(SELECT l.id FROM conversation l WHERE ${own(actor, "l")} ORDER BY l.updated_at DESC, l.id DESC LIMIT 1)`,
		0,
	);
}

const listedIn = (page: SQL, operation: string, kind: string) =>
	sql`SELECT (r->>'id')::uuid FROM (${page}) e CROSS JOIN jsonb_array_elements(coalesce(e.body->'result'->'rows','[]'::jsonb)) r
		WHERE e.kind='tool_result' AND e.body->>'operation'=${operation} AND r->>'kind'=${kind} AND r->>'id' ~ ${UUID_TEXT}`;

async function conversationPage(db: Database, actor: EvryActor, id: SQL, cursor: number) {
	const page = sql`SELECT * FROM conversation_event WHERE conversation_id=c.id AND sequence>${cursor} ORDER BY sequence LIMIT ${EVENT_PAGE}`;
	const r = await db.execute(sql`
		SELECT ${conversationJson("c")} AS conversation,
			${liveRun("c")} AS run_live,
			coalesce((SELECT jsonb_agg(jsonb_build_object('sequence',e.sequence,'turnId',e.turn_id,'kind',e.kind,'body',e.body,'createdAt',e.created_at) ORDER BY e.sequence)
				FROM (${retainedEvents(page)}) e), '[]'::jsonb) AS events,
			${reviewsOf(actor, sql`SELECT DISTINCT (e.body->'result'->>'proposalId')::uuid FROM (${page}) e WHERE e.kind='tool_result' AND e.body->'result'->>'proposalId' IS NOT NULL`)} AS reviews,
			${invitationCodesOf(actor, listedIn(page, "seats.listInvitations", "invitation"))} AS invitation_codes,
			${signupCodesOf(actor, listedIn(page, "associations.listCodes", "signup_code"))} AS signup_codes
		FROM conversation c WHERE c.id=${id} AND ${visible(actor, "c")}`);
	if (!r.rows.length) return null;
	const row = z
		.strictObject({
			conversation: conversationRow,
			run_live: z.boolean(),
			events: z.array(eventRow),
			reviews: reviewMap,
			invitation_codes: invitationCodes,
			signup_codes: signupCodes,
		})
		.parse(r.rows[0]);
	return {
		conversation: row.conversation,
		run: row.conversation.activeTurnId
			? { turnId: row.conversation.activeTurnId, state: row.run_live ? ("running" as const) : ("lost" as const) }
			: null,
		events: row.events,
		reviews: row.reviews,
		invitationCodes: row.invitation_codes,
		signupCodes: row.signup_codes,
		more: row.events.length === EVENT_PAGE,
	};
}

const submitted = z.strictObject({ turnId: z.uuid(), sequence: z.coerce.number() });
export type Submitted = z.infer<typeof submitted> & { replayed: boolean };

export async function submitTurn(
	db: Database,
	actor: EvryActor,
	conversationId: string,
	raw: unknown,
	retryOf?: number,
): Promise<Submitted> {
	const id = parse(uuid, conversationId);
	const input = parse(submitInput, raw);
	await admitTurn(db, retryOf ? "evry.retryTurn" : "evry.submitTurn");
	const reserved = actor.discovery && !retryOf ? await reserveQuestion(db, actor, id, input.requestKey) : null;
	try {
		const sent = await submitStatement(db, actor, id, input, retryOf);
		if (sent.replayed && reserved) await returnQuestion(db, reserved);
		return sent;
	} catch (error) {
		if (reserved) await returnQuestion(db, reserved);
		throw error;
	}
}

async function submitStatement(
	db: Database,
	actor: EvryActor,
	id: string,
	input: z.output<typeof submitInput>,
	retryOf: number | undefined,
): Promise<Submitted> {
	const turnId = randomUUID();
	const body = {
		text: input.text,
		references: input.references,
		...(input.attachments.length ? { attachments: input.attachments } : {}),
		...(retryOf ? { retryOf } : {}),
		...(actor.contextKind === "account" && actor.browserZone ? { browserZone: actor.browserZone } : {}),
	};
	const attached = input.attachments.map((a) => a.id);
	const r = await db.execute(sql`
		WITH known AS (
			SELECT e.turn_id AS "turnId", e.sequence FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id
			WHERE e.conversation_id=${id}::uuid AND e.request_key=${input.requestKey} AND ${owned(actor, "c")}
		), conv AS (
			UPDATE conversation c SET last_sequence=c.last_sequence+1,active_turn_id=${turnId}::uuid,active_session_id=${actor.session}::uuid,
				updated_at=clock_timestamp(),title=CASE WHEN c.last_sequence=0 THEN ${titleOf(input.text)} ELSE c.title END
			WHERE c.id=${id}::uuid AND ${own(actor, "c")} AND NOT EXISTS(SELECT FROM known)
				AND NOT ${liveRun("c")}
				AND ${currentAuthority(actor)}
				AND (SELECT count(*) FROM file_object f WHERE f.id=ANY(${sql.param(attached)}::uuid[]) AND f.tenant_id=c.tenant_id
					AND ${stagedIn("f", "c")} AND f.state='pending' AND f.expires_at>clock_timestamp())=${attached.length}
			RETURNING c.id,c.tenant_id,c.account_id,c.last_sequence
		), run AS (${queueJobsFor(sql`FROM conv`, {
			kind: "assistant_turn",
			id: sql`${turnId}::uuid`,
			tenant: sql`tenant_id`,
			subject: sql`id`,
			key: sql`${turnId}::text`,
			maxAttempts: 1,
			conflict: "fail",
		})}
		), message AS (
			INSERT INTO conversation_event(conversation_id,sequence,turn_id,kind,body,request_key)
			SELECT id,last_sequence,${turnId}::uuid,'user_message',${JSON.stringify(body)}::jsonb,${input.requestKey} FROM conv
		), audit AS (
			INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
			SELECT tenant_id,account_id,${retryOf ? "evry.turn_retried" : "evry.turn_submitted"},${retryOf ? "reopen" : "progress"},'conversation',id,
				jsonb_build_object('turnId',${turnId}::uuid,'sequence',last_sequence) FROM conv
		)
		SELECT (SELECT jsonb_build_object('turnId',${turnId}::uuid,'sequence',last_sequence) FROM conv) AS submitted,
			(SELECT to_jsonb(known) FROM known) AS known,
			(SELECT ${liveRun("c")} FROM conversation c WHERE c.id=${id}::uuid AND ${owned(actor, "c")}) AS active,
			${movedChurch(actor, sql`${id}::uuid`)} AS moved,
			${discoveryHeld(actor, sql`${id}::uuid`)} AS discovery`);
	const row = r.rows[0] as {
		submitted: unknown;
		known: unknown;
		active: boolean | null;
		moved: boolean;
		discovery: boolean;
	};
	if (row.submitted) return { ...submitted.parse(row.submitted), replayed: false };
	if (row.known) return { ...submitted.parse(row.known), replayed: true };
	if (row.discovery) throw new EvryRefusal("discovery_read_only");
	if (row.moved) throw new EvryRefusal("church_changed");
	if (row.active === null) throw new EvryRefusal("not_found");
	if (!row.active && attached.length) throw new EvryRefusal("attachment_gone");
	throw new EvryRefusal(row.active ? "run_active" : "access_denied");
}

const interrupted = () => ({
	state: "failed",
	reason: "failed",
	text: "",
	error: projectError(new EvryRefusal("interrupted")),
});

export async function closeLostRun(db: Database, actor: EvryActor, conversationId: string, turnId: string) {
	const r = await db.execute(sql`
		WITH ended AS (
			UPDATE job j SET state='failed',error_code='interrupted',lease_owner=NULL,lease_until=NULL,finished_at=clock_timestamp(),
				claim_generation=j.claim_generation+1,revision=j.revision+1
			WHERE j.id=${turnId}::uuid AND j.state IN ('ready','claimed') AND NOT ${sql.raw(liveJob("j"))}
				AND EXISTS(SELECT FROM conversation c WHERE c.id=${conversationId}::uuid AND c.active_turn_id=j.id AND ${owned(actor, "c")})
			RETURNING j.id
		), conv AS (
			UPDATE conversation c SET active_turn_id=NULL,active_session_id=NULL,last_sequence=c.last_sequence+1,updated_at=clock_timestamp()
			WHERE c.id=${conversationId}::uuid AND c.active_turn_id=${turnId}::uuid AND ${owned(actor, "c")}
				AND (EXISTS(SELECT FROM ended) OR EXISTS(SELECT FROM job j WHERE j.id=${turnId}::uuid AND j.state IN ${TERMINAL_JOB}))
			RETURNING c.id,c.last_sequence
		)
		INSERT INTO conversation_event(conversation_id,sequence,turn_id,kind,body)
		SELECT id,last_sequence,${turnId}::uuid,'status',${JSON.stringify(interrupted())}::jsonb FROM conv RETURNING sequence`);
	return r.rows.length > 0;
}

export async function closeLostJobs(db: Pick<Database, "execute">, limit = 100) {
	const n = z.int().min(1).max(100).parse(limit);
	const r = await db.execute(sql`
		WITH lost AS (
			SELECT j.id FROM job j WHERE j.kind IN ('assistant_turn','evry_effect') AND j.state IN ('ready','claimed')
				AND NOT ${sql.raw(liveJob("j"))} ORDER BY j.eligible_at,j.id LIMIT ${n} FOR UPDATE SKIP LOCKED
		), ended AS (
			UPDATE job j SET state='failed',error_code=CASE WHEN j.kind='assistant_turn' THEN 'interrupted' ELSE 'lost' END,
				lease_owner=NULL,lease_until=NULL,finished_at=clock_timestamp(),claim_generation=j.claim_generation+1,revision=j.revision+1
			FROM lost WHERE j.id=lost.id RETURNING j.id
		), runs AS (
			SELECT c.id,c.active_turn_id FROM conversation c JOIN job j ON j.id=c.active_turn_id
			WHERE j.id IN (SELECT id FROM ended) OR j.state IN ${TERMINAL_JOB} LIMIT ${n}
		), conv AS (
			UPDATE conversation c SET active_turn_id=NULL,active_session_id=NULL,last_sequence=c.last_sequence+1,updated_at=clock_timestamp()
			FROM runs WHERE c.id=runs.id AND c.active_turn_id=runs.active_turn_id
			RETURNING c.id,c.last_sequence,runs.active_turn_id AS turn_id
		), saved AS (
			INSERT INTO conversation_event(conversation_id,sequence,turn_id,kind,body)
			SELECT id,last_sequence,turn_id,'status',${JSON.stringify(interrupted())}::jsonb FROM conv RETURNING 1
		)
		SELECT (SELECT count(*) FROM ended)::int AS jobs,(SELECT count(*) FROM saved)::int AS runs`);
	return z.strictObject({ jobs: z.number(), runs: z.number() }).parse(r.rows[0]);
}

export async function cancelTurn(db: Database, actor: EvryActor, conversationId: string) {
	const id = parse(uuid, conversationId);
	const r = await db.execute(sql`
		WITH conv AS (
			SELECT c.id,c.active_turn_id FROM conversation c
			WHERE c.id=${id}::uuid AND ${own(actor, "c")} AND c.active_turn_id IS NOT NULL AND ${currentAuthority(actor)} FOR UPDATE
		), run AS (
			UPDATE job j SET state='cancelled',lease_owner=NULL,lease_until=NULL,error_code='cancelled',finished_at=clock_timestamp(),revision=j.revision+1
			FROM conv WHERE j.id=conv.active_turn_id AND j.state NOT IN ${TERMINAL_JOB}
		), updated AS (
			UPDATE conversation c SET active_turn_id=NULL,active_session_id=NULL,last_sequence=c.last_sequence+1,updated_at=clock_timestamp()
			FROM conv WHERE c.id=conv.id RETURNING c.id,c.tenant_id,c.account_id,c.last_sequence,conv.active_turn_id AS turn_id
		), status AS (
			INSERT INTO conversation_event(conversation_id,sequence,turn_id,kind,body)
			SELECT id,last_sequence,turn_id,'status',jsonb_build_object('state','stopped','reason','cancelled') FROM updated
		), audit AS (
			INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
			SELECT tenant_id,account_id,'evry.turn_cancelled','supersede','conversation',id,jsonb_build_object('turnId',turn_id) FROM updated
		)
		SELECT (SELECT turn_id FROM updated) AS cancelled,
			EXISTS(SELECT FROM conversation c WHERE c.id=${id}::uuid AND ${owned(actor, "c")}) AS owned,
			${discoveryHeld(actor, sql`${id}::uuid`)} AS discovery`);
	const row = r.rows[0] as { cancelled: string | null; owned: boolean; discovery: boolean };
	if (row.discovery) throw new EvryRefusal("discovery_read_only");
	if (!row.owned) throw new EvryRefusal("not_found");
	return { cancelled: row.cancelled !== null, turnId: row.cancelled };
}

export async function retryTurn(db: Database, actor: EvryActor, conversationId: string, raw: unknown) {
	const id = parse(uuid, conversationId);
	const { requestKey: key } = parse(z.strictObject({ requestKey }), raw);
	const r = await db.execute(sql`
		SELECT m.sequence,m.body,
			EXISTS(SELECT FROM conversation_event s WHERE s.conversation_id=c.id AND s.turn_id=m.turn_id AND s.kind='status' AND s.body->>'state'='completed') AS completed,
			(SELECT jsonb_build_object('turnId',k.turn_id,'sequence',k.sequence) FROM conversation_event k WHERE k.conversation_id=c.id AND k.request_key=${key}) AS known
		FROM conversation c
		JOIN LATERAL (SELECT * FROM conversation_event e WHERE e.conversation_id=c.id AND e.kind='user_message' ORDER BY e.sequence DESC LIMIT 1) m ON true
		WHERE c.id=${id}::uuid AND ${own(actor, "c")} AND ${liveAuthority(actor)}`);
	if (!r.rows.length) throw await refusedFor(db, actor, sql`${id}::uuid`);
	const last = z
		.strictObject({
			sequence: z.coerce.number(),
			body: userMessageBody,
			completed: z.boolean(),
			known: submitted.nullable(),
		})
		.parse(r.rows[0]);
	if (last.known) return { ...last.known, replayed: true };
	if (last.completed) throw new EvryRefusal("invalid_input");
	return submitTurn(
		db,
		actor,
		id,
		{ requestKey: key, text: last.body.text, references: last.body.references, attachments: last.body.attachments },
		last.sequence,
	);
}

const REVIEW_PAGE = 24;
const reviewRow = proposalRow.omit({ invitationShare: true, signupCode: true }).extend({
	delivery: z.strictObject({ delivered: z.number(), total: z.number() }).nullable(),
});
export type ReviewOutcome = z.infer<typeof reviewRow>;
const stateRow = z.strictObject({ attachments: z.array(attachmentState), reviews: z.array(reviewRow) });
export type ConversationState = z.infer<typeof stateRow>;
const ownReviews = (actor: EvryActor, only: string | null) =>
	sql`proposal p WHERE p.conversation_id=c.id AND ${readable(actor)} AND (${only}::uuid IS NULL OR p.id=${only}::uuid)`;
const reviewsJson = (actor: EvryActor, only: string | null) =>
	sql`coalesce((SELECT jsonb_agg(x.proposal || jsonb_build_object('delivery',x.delivery) ORDER BY x.created_at,x.id) FROM (
				SELECT p.id,p.created_at,${projection("p")} AS proposal,
					CASE WHEN p.review->'target'->>'kind'='message' THEN (SELECT jsonb_build_object('delivered',count(*) FILTER (WHERE m.delivered_at IS NOT NULL),'total',count(*))
						FROM mail m WHERE m.tenant_id=p.tenant_id AND m.logical_key LIKE 'communication/'||(p.review->'target'->>'id')||'/%'
							AND m.state NOT IN ('refused','failed','cancelled')) END AS delivery
				FROM ${ownReviews(actor, only)} ORDER BY p.created_at DESC,p.id DESC LIMIT ${REVIEW_PAGE}) x),'[]'::jsonb)`;
export async function conversationState(db: Database, actor: EvryActor, conversationId: string) {
	const r = await db.execute(sql`
		SELECT ${attachmentsOf("c")} AS attachments,${reviewsJson(actor, null)} AS reviews
		FROM conversation c WHERE c.id=${conversationId}::uuid AND ${owned(actor, "c")} AND ${liveAuthority(actor)}`);
	return r.rows.length ? stateRow.parse(r.rows[0]) : null;
}

export async function readReviews(db: Database, actor: EvryActor, conversationId: string, only: string | null) {
	const r = await db.execute(sql`
		SELECT (SELECT count(*)::int FROM ${ownReviews(actor, only)}) AS total,${reviewsJson(actor, only)} AS reviews
		FROM conversation c WHERE c.id=${conversationId}::uuid AND ${owned(actor, "c")} AND ${liveAuthority(actor)}`);
	return r.rows.length ? z.strictObject({ total: z.int(), reviews: z.array(reviewRow) }).parse(r.rows[0]) : null;
}
