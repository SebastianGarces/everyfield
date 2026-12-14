import type { Database } from "@everyfield/db/client";
import { sql, type SQL, type SqlLiteral } from "@everyfield/db/query";
import {
	readAuthorizedObject,
	readPrivateUpload,
	type ObjectPath,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "@everyfield/db/schema";
import { queueJobsFor } from "@everyfield/domain/jobs";
import { photoMediaType } from "@everyfield/domain/people";
import { fromStates, proposalMachine, type ProposalSubject } from "@everyfield/contracts/machines";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { EvryActor } from "../context/actor.ts";
import { currentAuthority, refusedFor } from "../context/authority.ts";
import { EvryRefusal } from "../context/errors.ts";
import { logRefusal } from "@everyfield/domain/flags";
import { ATTACHMENTS, stagedPhotoIn } from "../attachments/store.ts";
import { liveJob } from "../runtime/job.ts";
import { fence, type RunLease } from "../runtime/run-store.ts";
import type { MailPort, NativePorts, ReviewContext, ReviewedWrite } from "./types.ts";
import {
	currentReview,
	inDiscoveryChat,
	mine,
	NOW_WRITES,
	REASON_WRITES,
	refusalCode,
	operation,
	projection,
	proposalRow,
	readable,
	REVIEWED_WRITES,
	REVIEW_MINUTES,
	shownProjection,
	stale,
	type Operation,
	type Proposal,
} from "./review.ts";

export { allowedWrites, everyOperation, REVIEWED_WRITES, stale, type Offered, type Proposal } from "./review.ts";

function parse<S extends z.ZodType>(schema: S, raw: unknown): z.output<S> {
	const r = schema.safeParse(raw);
	if (!r.success) throw new EvryRefusal("invalid_input");
	return r.data;
}
function adapter(actor: EvryActor, op: Operation): ReviewedWrite<unknown> {
	const write = REVIEWED_WRITES[op] as ReviewedWrite<unknown>;
	if (!write.allowed(actor)) throw new EvryRefusal("access_denied");
	return write;
}
const queued: ProposalSubject = { now: false, lapsed: false, jobLive: false };
const now: ProposalSubject = { ...queued, now: true };
export const owned = (actor: EvryActor) =>
	sql`${mine(actor)} AND ${currentAuthority(actor)} AND NOT ${sql.raw(inDiscoveryChat("p"))}`;
export const digest = (revision: SQL, review: SQL = sql`r.review`) =>
	sql`encode(sha256(convert_to(jsonb_build_object('operation',p.operation,'revision',${revision},'args',r.args,'review',${review})::text,'UTF8')),'hex')`;
const expiresFrom = (at: SQL) => sql`${at}+make_interval(mins=>${REVIEW_MINUTES})`;
export const expiry = expiresFrom(sql`clock_timestamp()`);
const effectJob = <AliasName extends string>(job: string, alias: SqlLiteral<AliasName>) =>
	queueJobsFor(sql`FROM ${sql.raw(alias)}`, {
		kind: "evry_effect",
		id: sql`${job}::uuid`,
		tenant: sql`tenant_id`,
		subject: sql`conversation_id`,
		key: sql`id||':'||revision||':'||${job}`,
		maxAttempts: 1,
		conflict: "fail",
	});
export const audit = <AliasName extends string>(action: string, kind: string, alias: SqlLiteral<AliasName>) =>
	sql`INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
		SELECT tenant_id,account_id,${action},${kind},'conversation',conversation_id,
			jsonb_build_object('proposalId',id,'revision',revision,'digest',digest) FROM ${sql.raw(alias)}`;

export async function readReview(db: Database, actor: EvryActor, id: string): Promise<Proposal> {
	return reviewed(db, actor, parse(z.uuid(), id));
}

async function reviewed(db: Database, actor: EvryActor, proposalId: string, moved = false): Promise<Proposal> {
	const [row] = (await db.execute(currentReview(actor, sql`${proposalId}::uuid`))).rows;
	if (row) return proposalRow.parse(row.proposal);
	if (!moved) throw new EvryRefusal("not_found");
	throw await refusedFor(db, actor, sql`(SELECT q.conversation_id FROM proposal q WHERE q.id=${proposalId}::uuid)`);
}

function refuseWhileMailPaused(
	write: Pick<ReviewedWrite<unknown>, "sendsMail">,
	mail: MailPort | null,
	action: "evry.prepareProposal" | "evry.approveProposal",
) {
	if (!write.sendsMail || !mail?.transport.paused) return;
	logRefusal("outbound-mail", action);
	throw new EvryRefusal("mail_paused");
}

const proposeInput = z.strictObject({ operation, input: z.unknown() });
export async function prepareProposal(
	db: Database,
	actor: EvryActor,
	lease: RunLease,
	conversationId: string,
	raw: unknown,
	mail: MailPort | null = null,
	native: NativePorts | null = null,
	files: ReviewContext["files"] = null,
	dueOffset?: number,
): Promise<Proposal | null> {
	const call = parse(proposeInput, raw);
	const write = adapter(actor, call.operation);
	const input = parse(write.input, call.input);
	refuseWhileMailPaused(write, mail, "evry.prepareProposal");
	const reviewSql = await write.review(actor, input, { db, mail, native, conversationId, files, dueOffset });
	if (!reviewSql) return null;
	const r = await db.execute(sql`
		WITH r AS (${reviewSql}),
		c AS (
			SELECT c.id,c.tenant_id,c.account_id FROM conversation c
			WHERE c.id=${conversationId}::uuid AND c.account_id=${actor.accountId}::uuid AND c.tenant_id=${actor.owner.id}::uuid
				AND c.active_turn_id=${lease.turnId}::uuid AND ${fence(lease)} AND ${currentAuthority(actor)}
		), applied AS (
			SELECT FROM c,r JOIN proposal q ON true WHERE q.conversation_id=c.id AND q.operation=${write.operation}
				AND q.outcome='completed' AND coalesce(q.input->'input',q.input)=coalesce(r.args->'input',r.args)
		), kept AS (
			SELECT q.* FROM c,r JOIN proposal q ON true WHERE q.conversation_id=c.id AND q.operation=${write.operation}
				AND q.state='pending' AND q.expires_at>clock_timestamp() AND NOT ${sql.raw(stale("q"))}
				AND q.input=r.args AND q.review=r.review
			ORDER BY q.created_at DESC,q.id LIMIT 1
		), t AS MATERIALIZED (SELECT clock_timestamp() AS at),
		p AS (
			INSERT INTO proposal(tenant_id,account_id,conversation_id,operation,revision,input,review,digest,state,created_at,updated_at,expires_at)
			SELECT c.tenant_id,c.account_id,c.id,${write.operation},1,r.args,r.review,
				encode(sha256(convert_to(jsonb_build_object('operation',${write.operation}::text,'revision',1,'args',r.args,'review',r.review)::text,'UTF8')),'hex'),
				'pending',t.at,t.at,${expiresFrom(sql`t.at`)} FROM c,r,t WHERE NOT EXISTS(SELECT FROM applied) AND NOT EXISTS(SELECT FROM kept)
			RETURNING *
		), audit AS (${audit("evry.proposal_prepared", "create", "p")})
		SELECT coalesce((SELECT ${projection("p")} FROM p),(SELECT ${projection("kept")} FROM kept)) AS proposal,
			EXISTS(SELECT FROM applied) AS applied`);
	const [row] = r.rows as { proposal: unknown; applied: boolean }[];
	if (row?.applied) throw new EvryRefusal("already_applied");
	return row?.proposal ? proposalRow.parse(row.proposal) : null;
}

const reviseInput = z.strictObject({ operation, revision: z.int().min(1), input: z.unknown() });
export async function reviseProposal(
	db: Database,
	actor: EvryActor,
	id: string,
	raw: unknown,
	mail: MailPort | null = null,
	native: NativePorts | null = null,
): Promise<Proposal> {
	const proposalId = parse(z.uuid(), id);
	const change = parse(reviseInput, raw);
	const write = adapter(actor, change.operation);
	const input = parse(write.input, change.input);
	const reviewSql = await write.review(actor, input, { db, mail, native, conversationId: null });
	if (!reviewSql) throw new EvryRefusal("not_found");
	const r = await db.execute(sql`
		WITH r AS (${reviewSql}),
		x AS (
			UPDATE proposal p SET revision=p.revision+1,input=r.args,review=r.review,digest=${digest(sql`p.revision+1`)},
				state='pending',approved_at=NULL,approved_session_id=NULL,job_id=NULL,expires_at=${expiry},updated_at=clock_timestamp()
			FROM r WHERE p.id=${proposalId}::uuid AND ${owned(actor)} AND p.operation=${write.operation} AND p.revision=${change.revision}
				AND concat_ws('_',p.state,p.outcome) = ANY(${sql.param(fromStates(proposalMachine, "evry.reviseProposal", "pending", queued))}::text[])
			RETURNING p.*
		), superseded AS (
			UPDATE job j SET state='superseded',finished_at=clock_timestamp(),revision=j.revision+1 FROM x
			WHERE j.kind='evry_effect' AND j.subject_record_id=x.conversation_id AND j.producer_key LIKE x.id||':%' AND j.state='ready'
		), audit AS (${audit("evry.proposal_revised", "edit", "x")})
		SELECT ${shownProjection(actor, "x")} AS proposal FROM x`);
	const [row] = r.rows;
	if (row) return proposalRow.parse(row.proposal);
	const current = await readReview(db, actor, proposalId);
	if (current.revision === change.revision && current.stale) throw new EvryRefusal("not_found");
	throw new EvryRefusal(current.revision !== change.revision ? "review_changed" : "review_closed");
}

const PHOTO_WRITES = ["people.setPersonPhoto", "account.finalizeAvatar"] as const;
const staged = (actor: EvryActor, proposalId: string, uploadId: SQL) =>
	sql`p.id=${proposalId}::uuid AND ${readable(actor)} AND p.operation=ANY(${sql.param([...PHOTO_WRITES])}::text[])
		AND p.state IN ('pending','approved') AND p.outcome IS NULL AND p.expires_at>clock_timestamp()
		AND (p.input->'input'->>'uploadId')::uuid=${uploadId}
		AND (p.operation<>'people.setPersonPhoto' OR (
			EXISTS(SELECT FROM person t WHERE t.id=(p.input->'input'->>'personId')::uuid AND t.tenant_id=p.tenant_id AND t.state='live')
			AND EXISTS(SELECT FROM file_object f WHERE f.id=${uploadId} AND f.tenant_id=p.tenant_id AND ${stagedPhotoIn("f", sql`p.conversation_id::text`)})))
		AND (p.operation<>'account.finalizeAvatar' OR EXISTS(SELECT FROM file_object f WHERE f.id=${uploadId}
			AND f.tenant_id=p.account_id AND f.purpose='avatar' AND f.state='ready' AND f.expires_at>clock_timestamp()
			AND NOT EXISTS(SELECT FROM account o WHERE o.avatar_object_id=f.id)))`;

async function stagedBytes(
	db: Database,
	storage: PrivateStorage | null,
	actor: EvryActor,
	proposalId: string,
	upload: string,
) {
	if (!storage) throw new EvryRefusal("not_found");
	const r = await db.execute(sql`SELECT f.opaque_key AS key,f.media_type AS "mediaType" FROM proposal p
		JOIN file_object f ON f.id=${upload}::uuid AND f.purpose='assistant_staging'
		WHERE ${staged(actor, proposalId, sql`${upload}::uuid`)}`);
	const attached = r.rows[0] as { key: ObjectPath; mediaType: string } | undefined;
	const bytes = attached
		? await readPrivateUpload(storage, attached.key, ATTACHMENTS.photoBytes).then((o) =>
				typeof o === "string" ? null : o.bytes,
			)
		: await readAuthorizedObject(db, storage, account(actor, proposalId), upload).catch(() => null);
	const mediaType = bytes && photoMediaType(bytes);
	if (!bytes || !mediaType || (attached && attached.mediaType !== mediaType)) throw new EvryRefusal("not_found");
	return { bytes, mediaType, attached: attached !== undefined };
}
const account =
	(actor: EvryActor, proposalId: string): ResourceAuthorizer =>
	async (tx, file, intent) => {
		if (intent !== "read") return null;
		const r = await tx.execute(
			sql`SELECT p.account_id FROM proposal p WHERE ${staged(actor, proposalId, sql`${file.id}::uuid`)}`,
		);
		const accountId = r.rows[0]?.account_id as string | undefined;
		return accountId ? { kind: "account", actorId: accountId } : null;
	};

export async function readStagedPhoto(db: Database, storage: PrivateStorage | null, actor: EvryActor, id: string) {
	const proposalId = parse(z.uuid(), id);
	const upload = sql`(p.input->'input'->>'uploadId')::uuid`;
	const r = await db.execute(
		sql`SELECT ${upload} AS upload FROM proposal p WHERE ${staged(actor, proposalId, upload)}`,
	);
	const found = r.rows[0]?.upload as string | undefined;
	if (!found) throw new EvryRefusal("not_found");
	return stagedBytes(db, storage, actor, proposalId, found);
}

const approval = z.strictObject({
	revision: z.int().min(1),
	digest: z.string().regex(/^[0-9a-f]{64}$/),
	reason: z.string().max(1000).optional(),
});
export async function approveProposal(
	db: Database,
	actor: EvryActor,
	id: string,
	raw: unknown,
	storage: PrivateStorage | null,
	mail: MailPort | null = null,
) {
	const proposalId = parse(z.uuid(), id);
	const witness = parse(approval, raw);
	if (mail?.transport.paused) {
		const shown = await readReview(db, actor, proposalId);
		if (shown.status === "pending")
			refuseWhileMailPaused(REVIEWED_WRITES[shown.operation as Operation], mail, "evry.approveProposal");
	}
	const reason = witness.reason?.trim() || null;
	const approve = async (shownUpload: string | null, shown: { sha256: string; bytes: number } | null = null) => {
		const job = randomUUID();
		const r = await db.execute(sql`
			WITH a AS (
				UPDATE proposal p SET state='approved',approved_at=clock_timestamp(),approved_session_id=${actor.session}::uuid,
					job_id=CASE WHEN p.operation=ANY(${sql.param(NOW_WRITES)}::text[]) THEN NULL ELSE ${job}::uuid END,updated_at=clock_timestamp()
				WHERE p.id=${proposalId}::uuid AND ${owned(actor)} AND p.revision=${witness.revision}
					AND concat_ws('_',p.state,p.outcome) = ANY(${sql.param(fromStates(proposalMachine, "evry.approveProposal", "approved", queued))}::text[])
					AND p.digest=${witness.digest} AND p.expires_at>clock_timestamp() AND NOT (p.review ? 'refusal') AND NOT ${sql.raw(stale("p"))}
					AND (p.operation<>ALL(${sql.param([...PHOTO_WRITES])}::text[]) OR p.input->'input'->>'uploadId'=${shownUpload}::text)
					AND (p.operation<>ALL(${sql.param(REASON_WRITES)}::text[]) OR ${reason !== null})
				RETURNING p.*
			), queued AS (SELECT * FROM a WHERE a.job_id IS NOT NULL),
			run AS (${effectJob(job, "queued")}),
			bytes AS (UPDATE file_object f SET sha256=${shown?.sha256 ?? null}::text,byte_count=${shown?.bytes ?? null}::bigint,revision=f.revision+1
				FROM a WHERE ${shown !== null} AND f.id=${shownUpload}::uuid AND f.tenant_id=a.tenant_id AND f.purpose='assistant_staging' AND f.state='pending'),
			audit AS (${audit("evry.proposal_approved", "accept", "a")})
			SELECT ${shownProjection(actor, "a")} AS proposal,a.input AS args FROM a`);
		const [row] = r.rows;
		if (!row) return null;
		const proposal = proposalRow.parse(row.proposal);
		if (NOW_WRITES.includes(proposal.operation)) return runNow(db, actor, proposal, row.args, reason);
		return { proposal, replayed: false };
	};
	const settled = (current: Proposal) => {
		if (current.revision !== witness.revision || current.digest !== witness.digest || current.stale)
			throw new EvryRefusal("review_changed");
		if (current.status === "approved") return { proposal: current, replayed: true };
		throw new EvryRefusal(current.status === "expired" ? "review_expired" : "review_closed");
	};
	const approved = await approve(null);
	if (approved) return approved;
	const current = await reviewed(db, actor, proposalId, true);
	if (REASON_WRITES.includes(current.operation) && reason === null && current.status === "pending")
		throw new EvryRefusal("invalid_input");
	if (!(PHOTO_WRITES as readonly string[]).includes(current.operation) || current.status !== "pending")
		return settled(current);
	if (current.revision !== witness.revision || current.digest !== witness.digest) return settled(current);
	const upload = z.uuid().safeParse(current.review.changes.find((c) => c.field === "photo")?.after);
	const shown = upload.success && (await stagedBytes(db, storage, actor, proposalId, upload.data).catch(() => null));
	if (!shown) throw new EvryRefusal("photo_unavailable");
	const digest = shown.attached
		? { sha256: createHash("sha256").update(shown.bytes).digest("hex"), bytes: shown.bytes.length }
		: null;
	return (await approve(upload.data, digest)) ?? settled(await readReview(db, actor, proposalId));
}

async function runNow(db: Database, actor: EvryActor, proposal: Proposal, args: unknown, reason: string | null) {
	const write = REVIEWED_WRITES[proposal.operation] as ReviewedWrite<unknown>;
	if (!write.approveNow) throw new Error(`${proposal.operation} is an approve-now write without an approveNow step`);
	const result = await write.approveNow.run(db, actor.authority, args, reason);
	const refused = "refused" in result ? refusalCode(result.refused) : null;
	const current = write.current?.(sql`p`) ?? sql`NULL::jsonb`;
	await db.execute(sql`
		UPDATE proposal p SET outcome=${refused ? "refused" : "completed"},updated_at=clock_timestamp(),
			receipt=CASE WHEN ${refused}::text IS NULL THEN ${refused ? null : JSON.stringify(result)}::jsonb
				ELSE jsonb_strip_nulls(jsonb_build_object('code',${refused}::text,'current',CASE WHEN ${refused}::text IN ('revision_conflict','stale_review') THEN ${current} END)) END
		WHERE p.id=${proposal.id}::uuid AND p.tenant_id=${actor.owner.id}::uuid
			AND concat_ws('_',p.state,p.outcome) = ANY(${sql.param(fromStates(proposalMachine, "evry.approveProposal", refused ? "approved_refused" : "approved_completed", now))}::text[])`);
	return { proposal: await readReview(db, actor, proposal.id), replayed: false };
}

export async function cancelProposal(db: Database, actor: EvryActor, id: string) {
	const proposalId = parse(z.uuid(), id);
	const r = await db.execute(sql`
		WITH x AS (
			UPDATE proposal p SET state='cancelled',approved_at=NULL,approved_session_id=NULL,updated_at=clock_timestamp()
			WHERE p.id=${proposalId}::uuid AND ${owned(actor)}
				AND concat_ws('_',p.state,p.outcome) = ANY(${sql.param(fromStates(proposalMachine, "evry.cancelProposal", "cancelled", queued))}::text[])
			RETURNING p.*
		), run AS (
			UPDATE job j SET state='cancelled',error_code='cancelled',finished_at=clock_timestamp(),revision=j.revision+1
			FROM x WHERE j.id=x.job_id AND j.state='ready'
		), audit AS (${audit("evry.proposal_cancelled", "revoke", "x")})
		SELECT ${shownProjection(actor, "x")} AS proposal FROM x`);
	const [row] = r.rows;
	if (row) return { proposal: proposalRow.parse(row.proposal), cancelled: true };
	return { proposal: await readReview(db, actor, proposalId), cancelled: false };
}

export async function retryUnresolvedEffects(db: Database, actor: EvryActor, id: string) {
	const proposalId = parse(z.uuid(), id);
	const job = randomUUID();
	const r = await db.execute(sql`
		WITH x AS (
			UPDATE proposal p SET outcome=NULL,receipt=CASE WHEN p.receipt ? 'reached' THEN p.receipt END,job_id=${job}::uuid,approved_session_id=${actor.session}::uuid,updated_at=clock_timestamp()
			FROM (SELECT id,job_id FROM proposal WHERE id=${proposalId}::uuid) old
			WHERE p.id=old.id AND ${owned(actor)} AND p.expires_at>clock_timestamp()
				AND p.operation<>ALL(${sql.param(NOW_WRITES)}::text[])
				AND concat_ws('_',p.state,p.outcome) = ANY(${sql.param(fromStates(proposalMachine, "evry.retryUnresolvedEffects", "approved", queued))}::text[])
				AND (p.outcome='failed' OR NOT EXISTS(SELECT FROM job j WHERE j.id=p.job_id AND ${sql.raw(liveJob("j"))}))
			RETURNING p.*,old.job_id AS old_job_id
		), run AS (${effectJob(job, "x")}),
		superseded AS (
			UPDATE job j SET state='superseded',error_code='retried',finished_at=clock_timestamp(),revision=j.revision+1
			FROM x WHERE j.id=x.old_job_id AND j.state='ready'
		),
		audit AS (${audit("evry.proposal_retried", "reopen", "x")})
		SELECT ${shownProjection(actor, "x")} AS proposal FROM x`);
	const [row] = r.rows;
	if (row) return { proposal: proposalRow.parse(row.proposal), retried: true };
	const current = await readReview(db, actor, proposalId);
	if (current.outcome === "completed" || current.executing) return { proposal: current, retried: false };
	throw new EvryRefusal(
		current.status === "expired" || current.expiresAt <= new Date() ? "review_expired" : "review_closed",
	);
}

export async function checkProposal(db: Database, actor: EvryActor, id: string, mail: MailPort | null) {
	const proposalId = parse(z.uuid(), id);
	const current = await readReview(db, actor, proposalId);
	const write = REVIEWED_WRITES[current.operation] as ReviewedWrite<unknown>;
	const open = current.outcome === "completed" && current.receipt?.report?.confirmation === "not_confirmed";
	if (!open || !write.check) return { proposal: current };
	if (!mail) throw new EvryRefusal("source_unavailable");
	const stored = await db.execute(
		sql`SELECT p.input FROM proposal p WHERE p.id=${proposalId}::uuid AND ${readable(actor)} AND p.outcome='completed'`,
	);
	const [row] = stored.rows;
	if (!row) throw new EvryRefusal("not_found");
	const revision = current.receipt?.revision;
	if (revision === undefined) throw new Error("A completed mail receipt carries no revision");
	const result = await write.check(
		db,
		actor.authority,
		row.input,
		{
			effectKey: `evry:${proposalId}:${current.revision}`,
			checkKey: `evry:${proposalId}:check:${randomUUID()}`,
			revision,
		},
		mail,
	);
	if ("refused" in result) throw new EvryRefusal("review_closed");
	await db.execute(sql`
		UPDATE proposal p SET receipt=p.receipt||${JSON.stringify(result)}::jsonb,updated_at=clock_timestamp()
		WHERE p.id=${proposalId}::uuid AND ${owned(actor)} AND p.outcome='completed'
			AND p.receipt->'report'->>'confirmation'='not_confirmed'`);
	return { proposal: await readReview(db, actor, proposalId) };
}
