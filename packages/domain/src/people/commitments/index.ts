import * as c from "@everyfield/contracts/people";
import type { PeopleContext } from "@everyfield/contracts/people";
import type { Database } from "@everyfield/db/client";
import { and, eq, sql, type SQL } from "@everyfield/db/query";
import {
	createAuthorizedDownload,
	privateObjectPath,
	readPrivateObject,
	signPrivatePut,
	validateCommitment,
	warmCommitmentParser,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "@everyfield/db/schema";
import * as tables from "@everyfield/db/tables";
import { createHash, randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import { writeVisibility, type RequestActor } from "../../access/session.ts";
import { queueJobsFor } from "../../jobs/queue.ts";
import { lastWrite } from "../../operations/writes.ts";
import {
	authorizeCachedWrite,
	deny,
	mutation,
	parse,
	PeopleReadContext,
	readReply,
	reply,
	withPeopleWrite,
	type Context,
	type Tx,
	type WriteContext,
} from "../core.ts";
import { expectRevision, plantId } from "../fields/shared.ts";
import { commitmentInputs, commitmentInputsJson, commitmentOf, type CurrentCommitment } from "./lifecycle.ts";
import {
	adminRead,
	advance,
	attribution,
	churchToday,
	historyJson,
	nextRevision,
	notFuture,
	personUpdate,
	readHistory,
	type History,
	type HistoryPage,
	recordEvent,
	recorderSql,
	subject,
	type Subject,
	receiptOf,
	replayed,
} from "../assessments/shared.ts";

const commitmentRow = z.object({
	id: z.uuid(),
	person_id: z.uuid(),
	occurred_on: z.string(),
	recorded_at: z.coerce.date(),
	actor_id: z.uuid().nullable(),
	revision: z.string(),
	kind: c.commitmentKind,
	witness_id: z.uuid().nullable(),
	external_witness: z.string().nullable(),
	notes: z.string().nullable(),
	media_type: c.commitmentMime.nullable(),
	byte_count: z.coerce.number().nullable(),
	voided_at: z.coerce.date().nullable(),
});
type CommitmentRow = z.infer<typeof commitmentRow>;
function commitmentView(plant: string, raw: unknown) {
	const r: CommitmentRow = commitmentRow.parse(raw);
	return c.commitment.parse({
		id: r.id,
		personId: r.person_id,
		occurredOn: r.occurred_on,
		recordedAt: r.recorded_at.toISOString(),
		actor: attribution(plant, r.id, r.actor_id),
		revision: r.revision,
		kind: r.kind,
		witness: r.witness_id
			? { kind: "person", personId: r.witness_id }
			: r.external_witness
				? { kind: "external", text: r.external_witness }
				: null,
		notes: r.notes,
		document: r.media_type
			? { status: "attached", mediaType: r.media_type, byteCount: r.byte_count }
			: { status: "none" },
		voidedAt: r.voided_at?.toISOString() ?? null,
	});
}
const commitmentJson = sql`jsonb_build_object('id',r.id,'person_id',r.person_id,'occurred_on',r.signed_on::text,
 'recorded_at',r.recorded_at,'actor_id',${recorderSql("r")},'revision',r.revision::text,'kind',r.kind,
 'witness_id',r.witness_person_id,
 'external_witness',r.external_witness,'notes',r.notes,
 'media_type',(SELECT f.media_type FROM file_object f WHERE f.id=r.object_id),
 'byte_count',(SELECT f.byte_count FROM file_object f WHERE f.id=r.object_id),'voided_at',r.voided_at)`;
const latestFirst = sql`r.signed_on DESC,r.recorded_at DESC,r.id DESC`;

function asSaved(replay: Record<string, unknown>) {
	const { card, ...rest } = z
		.looseObject({ card: z.object({ occurredOn: z.string(), kind: c.commitmentKind }), commitment: z.looseObject({}) })
		.parse(replay);
	return { ...rest, commitment: { ...rest.commitment, ...card, revision: "1", voidedAt: null } };
}
type State = Subject["commitment_state"];
const status = (state: State, effectiveOn: string | null, personRevision: string) =>
	c.commitmentStatus.parse({ state, effectiveOn, personRevision });
const currentOf = (p: Subject) => ({ state: p.commitment_state, effectiveOn: p.commitment_effective_on });
const cacheOf = (p: Subject, next: CurrentCommitment) =>
	next.state !== p.commitment_state || next.effectiveOn !== p.commitment_effective_on
		? { commitment_state: next.state, commitment_effective_on: next.effectiveOn }
		: {};
const cardRow = z.object({
	id: z.uuid(),
	person_id: z.uuid(),
	kind: c.commitmentKind,
	signed_on: z.string(),
	revision: z.string(),
	voided: z.boolean(),
	inputs: commitmentInputs,
});
const inputsOf = (person: SQL, plant: string) => commitmentInputsJson(person, sql`${plant}::uuid`);

async function lifecycle(tx: Tx, ctx: WriteContext, raw: unknown, to: "withdrawn" | "active") {
	return reply(tx, async () => {
		const plant = plantId(ctx);
		const name = to === "withdrawn" ? "people.withdrawCommitment" : "people.reactivateCommitment";
		const input = parse(to === "withdrawn" ? c.withdrawCommitmentRequest : c.reactivateCommitmentRequest, raw);
		return c.commitmentLifecycleResult.parse(
			await mutation<unknown>(tx, ctx, name, input, async (actor, receiptId, audit) => {
				const { personId, effectiveOn, reason } = input.input;
				const p = await subject(tx, ctx, personId, inputsOf(sql`${personId}::uuid`, plant));
				expectRevision(p.revision, input.expectedRevision);
				const inputs = commitmentInputs.parse(p.extra);
				const current = commitmentOf(inputs);
				const from = to === "withdrawn" ? "active" : "withdrawn";
				if (current.state === to) {
					const value = { personId, current: status(to, current.effectiveOn, p.revision), outcome: "noop", receiptId };
					return { value, subject: p.id, action: "people.updated", outcome: "noop" };
				}
				if (current.state !== from) deny("invalid_subject");
				notFuture(p, effectiveOn);
				if (effectiveOn < (current.effectiveOn ?? "")) deny("invalid_input");
				const kind = to === "withdrawn" ? "withdrawn" : "reactivated";
				const next = commitmentOf({
					...inputs,
					changes: [...inputs.changes, { id: receiptId, kind, on: effectiveOn, at: Number.POSITIVE_INFINITY }],
				});
				if (next.state !== to) deny("invalid_input");
				const set = cacheOf(p, next);
				audit.writes.push(
					tx.insert(tables.commitment_change).values({
						id: receiptId,
						plant_id: plant,
						person_id: p.id,
						kind,
						effective_on: effectiveOn,
						actor_id: actor,
					}),
					...personUpdate(tx, plant, p, set),
				);
				const revision = nextRevision(p, set);
				return {
					value: { personId, current: status(next.state, next.effectiveOn, revision), outcome: "changed", receiptId },
					subject: p.id,
					action: "people.updated",
					before: { revision: p.revision, commitment: currentOf(p) },
					after: { revision, commitment: next },
					reason,
					metadata: recordEvent(to === "withdrawn" ? "commitment_withdrawn" : "commitment_reactivated"),
				};
			}),
		);
	});
}

export type CheckedDocument = {
	uploadId: string;
	mediaType: z.infer<typeof c.commitmentMime>;
	byteCount: number;
	sha256: string;
};
export async function checkCommitmentDocument(
	uploadId: string,
	bytes: Uint8Array,
	mediaType: z.infer<typeof c.commitmentMime>,
): Promise<CheckedDocument | null> {
	const readable = await validateCommitment(bytes, mediaType).then(
		() => true,
		() => false,
	);
	if (!readable) return null;
	return { uploadId, mediaType, byteCount: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}

type CardInput = z.output<typeof c.createCommitmentRequest>["input"];
const witnessOf = (k: CardInput) => (k.witness && "personId" in k.witness ? k.witness.personId : null);
const liveWitness = (witnessId: string | null, plant: string) =>
	sql`(SELECT w.display_name FROM person w WHERE w.id=${witnessId}::uuid AND w.tenant_id=${plant}::uuid AND w.plant_id=${plant}::uuid AND w.state='live')`;
function checkCard(k: CardInput, today: string, witness: string | null) {
	const witnessId = witnessOf(k);
	if (witnessId === k.personId) deny("invalid_subject");
	notFuture({ today }, k.occurredOn);
	if (witnessId && witness === null) deny("unavailable");
}

export const commitments = {
	async createCommitment(tx: Tx, ctx: WriteContext, raw: unknown, document: CheckedDocument | null = null) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(document ? c.saveCommitmentDocumentRequest : c.createCommitmentRequest, raw);
			let fresh: unknown;
			const stored = await mutation<unknown>(
				tx,
				ctx,
				"people.createCommitment",
				input,
				async (actor, receiptId, audit) => {
					const k = input.input;
					const witnessId = witnessOf(k);
					const external = k.witness && "external" in k.witness ? k.witness.external : null;
					const p = await subject(
						tx,
						ctx,
						k.personId,
						sql`jsonb_build_object(
 'witness',${liveWitness(witnessId, plant)},
 'upload',${
		document
			? sql`(SELECT f.id FROM file_object f WHERE f.id=${document.uploadId}::uuid AND f.tenant_id=${plant}::uuid
   AND f.purpose='commitment' AND f.state='pending' AND f.opaque_key=${privateObjectPath(plant, document.uploadId)}::text
   AND f.expires_at>clock_timestamp() AND f.max_bytes=${String(document.byteCount)}::bigint
   AND f.media_type=${document.mediaType}::text AND NOT file_is_referenced(f.id) FOR UPDATE OF f)`
			: sql`NULL`
 },'commitment',${inputsOf(sql`${k.personId}::uuid`, plant)})`,
					);
					const found = z
						.object({ witness: z.string().nullable(), upload: z.uuid().nullable(), commitment: commitmentInputs })
						.parse(p.extra);
					checkCard(k, p.today, found.witness);
					if (document && !found.upload) deny("unavailable");
					const id = randomUUID();
					const step = advance(p, "core_group");
					const inputs = found.commitment;
					const current = commitmentOf({ ...inputs, cards: [...inputs.cards, { id, on: k.occurredOn }] });
					const set = { ...step.set, ...cacheOf(p, current) };
					if (document)
						audit.writes.push(sql`UPDATE file_object SET state='ready',byte_count=${String(document.byteCount)}::bigint,
 sha256=${document.sha256}::text,revision=revision+1 WHERE id=${document.uploadId}::uuid AND tenant_id=${plant}::uuid`);
					audit.writes.push(
						sql`INSERT INTO commitment(id,plant_id,person_id,kind,signed_on,recorded_at,witness_person_id,external_witness,object_id,notes)
 SELECT ${id}::uuid,${plant}::uuid,${p.id}::uuid,${k.kind}::text,${k.occurredOn}::date,${p.now.toISOString()}::timestamptz,
 ${witnessId}::uuid,${external}::text,${document?.uploadId ?? null}::uuid,${k.notes}::text
 ${document ? sql`WHERE EXISTS(SELECT FROM ${lastWrite(audit)})` : sql``}`,
						...personUpdate(tx, plant, p, set),
					);
					const revision = nextRevision(p, set);
					const stage = step.change?.to ?? p.stage;
					const value = {
						commitment: commitmentView(plant, {
							id,
							person_id: p.id,
							occurred_on: k.occurredOn,
							recorded_at: p.now,
							actor_id: actor,
							revision: "1",
							kind: k.kind,
							witness_id: witnessId,
							external_witness: external,
							notes: k.notes,
							media_type: document?.mediaType ?? null,
							byte_count: document?.byteCount ?? null,
							voided_at: null,
						}),
						person: { personId: p.id, stage, revision, stageChange: step.change },
						current: status(current.state, current.effectiveOn, revision),
						outcome: "changed",
						receiptId,
					};
					fresh = value;
					return {
						value: { ...receiptOf(value, "commitment", id), card: { occurredOn: k.occurredOn, kind: k.kind } },
						subject: p.id,
						action: "people.recorded",
						before: { revision: p.revision, stage: p.stage, commitment: currentOf(p) },
						after: { revision, stage, commitment: current },
						metadata: recordEvent("commitment_recorded", id),
					};
				},
			);
			return c.commitmentMutationResult.parse(
				fresh ??
					asSaved(await replayed(tx, plant, stored, "commitment", sql`commitment`, commitmentJson, commitmentView)),
			);
		});
	},
	async withdrawCommitment(tx: Tx, ctx: WriteContext, raw: unknown) {
		return lifecycle(tx, ctx, raw, "withdrawn");
	},
	async reactivateCommitment(tx: Tx, ctx: WriteContext, raw: unknown) {
		return lifecycle(tx, ctx, raw, "active");
	},
	async correctCommitmentLifecycle(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(c.correctCommitmentRequest, raw);
			return c.commitmentLifecycleResult.parse(
				await mutation<unknown>(tx, ctx, "people.correctCommitmentLifecycle", input, async (_a, receiptId, audit) => {
					const { commitmentId, correction, reason } = input.input;
					const card = sql`(SELECT k.person_id FROM commitment k WHERE k.id=${commitmentId}::uuid AND k.plant_id=${plant}::uuid)`;
					const p = await subject(
						tx,
						ctx,
						card,
						sql`(SELECT jsonb_build_object('id',k.id,'person_id',k.person_id,'kind',k.kind,'signed_on',k.signed_on::text,
 'revision',k.revision::text,'voided',k.voided_at IS NOT NULL,'inputs',${commitmentInputsJson(sql`k.person_id`, sql`k.plant_id`)})
 FROM commitment k WHERE k.id=${commitmentId}::uuid AND k.plant_id=${plant}::uuid)`,
					);
					const k = cardRow.parse(p.extra);
					expectRevision(k.revision, input.expectedRevision);
					if (k.voided) deny("invalid_subject");
					const before = { id: k.id, occurredOn: k.signed_on, kind: k.kind, voided: false };
					const after =
						correction.action === "void"
							? { ...before, voided: true }
							: { ...before, occurredOn: correction.occurredOn ?? k.signed_on, kind: correction.kind ?? k.kind };
					if (correction.action === "correct") notFuture(p, after.occurredOn);
					if (!after.voided && after.occurredOn === before.occurredOn && after.kind === before.kind) {
						const value = {
							personId: p.id,
							current: status(p.commitment_state, p.commitment_effective_on, p.revision),
							outcome: "noop",
							receiptId,
						};
						return { value, subject: p.id, action: "people.corrected", outcome: "noop" };
					}
					audit.writes.push(
						tx
							.update(tables.commitment)
							.set({
								signed_on: after.occurredOn,
								kind: after.kind,
								...(after.voided ? { voided_at: p.now } : {}),
								revision: sql`${tables.commitment.revision}+1`,
							})
							.where(and(eq(tables.commitment.id, k.id), eq(tables.commitment.plant_id, plant))),
					);
					const others = k.inputs.cards.filter((x) => x.id !== k.id);
					const current = commitmentOf({
						...k.inputs,
						cards: after.voided ? others : [...others, { id: k.id, on: after.occurredOn }],
					});
					const set = cacheOf(p, current);
					audit.writes.push(...personUpdate(tx, plant, p, set));
					const revision = nextRevision(p, set);
					return {
						value: {
							personId: p.id,
							current: status(current.state, current.effectiveOn, revision),
							outcome: "changed",
							receiptId,
						},
						subject: p.id,
						action: "people.corrected",
						before: { revision: p.revision, commitment: before, current: currentOf(p) },
						after: { revision, commitment: after, current },
						reason,
						metadata: recordEvent("commitment_corrected", k.id),
					};
				}),
			);
		});
	},
	async getCommitments(tx: Tx, ctx: Context, raw: unknown) {
		return readReply(async () => {
			const input = parse(c.personRecordsRequest, raw);
			return commitmentsOf(input.personId, await readHistory(tx, ctx, input, (plant) => commitmentsJson(plant, input)));
		});
	},
};

export const commitmentsJson = (plant: string, input: HistoryPage) =>
	historyJson(
		plant,
		input,
		sql`commitment`,
		commitmentJson,
		latestFirst,
		sql`jsonb_build_object('state',p.commitment_state,'effective_on',p.commitment_effective_on::text,'revision',p.revision::text,
 'first',(SELECT jsonb_build_object('id',k.id,'on',k.signed_on::text) FROM commitment k WHERE k.person_id=p.id
   AND k.plant_id=p.plant_id AND k.voided_at IS NULL ORDER BY k.signed_on,k.recorded_at,k.id LIMIT 1),
 'witnesses',(SELECT coalesce(jsonb_object_agg(w.id,w.display_name),'{}') FROM person w WHERE w.tenant_id=p.plant_id
   AND w.id IN (SELECT k.witness_person_id FROM commitment k WHERE k.person_id=p.id AND k.plant_id=p.plant_id)))`,
	);
const currentRow = z.object({
	state: z.enum(["active", "withdrawn", "unknown"]),
	effective_on: z.string().nullable(),
	revision: z.string(),
	first: z.object({ id: z.uuid(), on: z.string() }).nullable(),
	witnesses: z.record(z.string(), z.string()),
});
export function commitmentsOf(personId: string, h: History) {
	const extra = currentRow.parse(h.extra);
	return c.commitmentsResult.parse({
		personId,
		current: status(extra.state, extra.effective_on, extra.revision),
		firstAcquisition: extra.first
			? { status: "known", occurredOn: extra.first.on, evidenceId: extra.first.id }
			: { status: "none" },
		latest: h.latest ? commitmentView(h.plant, h.latest) : null,
		items: h.items.map((r) => commitmentView(h.plant, r)),
		witnessNames: extra.witnesses,
		next: h.next,
		total: h.total,
	});
}

function documentAuthority(ctx: PeopleContext, commitmentId: string): ResourceAuthorizer {
	return async (tx, file, intent) => {
		if (intent !== "read" || file.purpose !== "commitment" || file.tenant_id !== ctx.selected.id) return null;
		const [current] = await tx
			.select({ actorId: sql<string>`(SELECT i.account_id FROM live_session(${ctx.session}::uuid) i)` })
			.from(tables.commitment)
			.where(
				and(
					eq(tables.commitment.id, commitmentId),
					eq(tables.commitment.plant_id, file.tenant_id),
					eq(tables.commitment.object_id, file.id),
					adminRead(ctx),
				),
			);
		return current ? { kind: "account", actorId: current.actorId } : null;
	};
}

const SIGNED_CARD_EXTENSION = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" } as const;

export async function getCommitmentDownload(db: Database, storage: PrivateStorage, ctx: PeopleContext, raw: unknown) {
	return readReply(async () => {
		const plant = plantId(ctx);
		const input = parse(c.commitmentDownloadRequest, raw);
		const [card] = await db
			.select({
				objectId: tables.commitment.object_id,
				mediaType: sql<
					string | null
				>`(SELECT f.media_type FROM file_object f WHERE f.id=${tables.commitment.object_id} AND f.tenant_id=${tables.commitment.plant_id})`,
			})
			.from(tables.commitment)
			.where(and(eq(tables.commitment.id, input.commitmentId), eq(tables.commitment.plant_id, plant), adminRead(ctx)));
		if (!card?.objectId) deny("unavailable");
		const link = await createAuthorizedDownload(
			db,
			storage,
			documentAuthority(ctx, input.commitmentId),
			card.objectId,
			`signed-card.${SIGNED_CARD_EXTENSION[c.commitmentMime.parse(card.mediaType)]}`,
		).catch(() => deny("unavailable"));
		return c.commitmentDownloadResult.parse(link);
	});
}

const documentWriter = (ctx: PeopleContext, actorId: string, plant: string) =>
	sql`EXISTS(SELECT FROM access_session(${ctx.session}::uuid) i JOIN seat s ON s.account_id=i.account_id
 WHERE i.account_id=${actorId}::uuid AND i.registration_state='active' AND s.plant_id=${plant}::uuid AND s.ended_at IS NULL
 AND s.accepted_at<=clock_timestamp() AND s.role<>'member' AND ${writeVisibility(sql`i.account_id`, ctx.selected)})`;

export async function signCommitmentDocument(
	db: Database,
	storage: PrivateStorage,
	ctx: PeopleContext,
	actorId: string,
	raw: unknown,
) {
	return readReply(async () => {
		const plant = plantId(ctx);
		const input = parse(c.signCommitmentDocumentRequest, raw);
		const id = randomUUID();
		const key = privateObjectPath(plant, id);
		const result = await db.execute(sql`WITH upload AS (
 INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,max_bytes,state,upload_key,claim_generation,expires_at)
 SELECT ${id}::uuid,${plant}::uuid,'commitment',${key}::text,${input.mime}::text,${String(input.byteLength)}::bigint,
  'pending',${id}::text,0,clock_timestamp()+interval '15 minutes'
 FROM person p WHERE p.id=${input.personId}::uuid AND p.tenant_id=${plant}::uuid AND p.plant_id=${plant}::uuid
 AND p.state='live' AND ${documentWriter(ctx, actorId, plant)}
 RETURNING id,expires_at), cleanup AS (${queueJobsFor(sql`FROM upload u`, {
		kind: "object_cleanup",
		tenant: sql`${plant}::uuid`,
		subject: sql`u.id`,
		key: sql`'commitment-upload/'||u.id`,
		eligibleAt: sql`u.expires_at`,
		conflict: "skip",
 })})
 SELECT id FROM upload`);
		if (!result.rows[0]) deny("unavailable");
		if (input.mime === "application/pdf") warmCommitmentParser();
		const signed = await signPrivatePut(storage, key, input.mime, input.byteLength).catch(() => deny("unavailable"));
		return c.commitmentDocumentUpload.parse({ uploadId: id, ...signed });
	});
}

const earlyRow = z.object({ today: z.string(), witness: z.string().nullable(), attached: z.boolean() });
export async function saveCommitmentDocument(
	db: Database,
	storage: PrivateStorage,
	authority: RequestActor,
	raw: unknown,
) {
	const checked = await readReply(async () => {
		const request = parse(c.saveCommitmentDocumentRequest, raw);
		const ctx = new PeopleReadContext(authority);
		authorizeCachedWrite(ctx);
		const plant = plantId(ctx);
		const uploadId = request.input.documentUploadId;
		const [early] = (
			await db.execute(sql`SELECT ${churchToday} AS today,${liveWitness(witnessOf(request.input), plant)} AS witness,
 EXISTS(SELECT FROM file_object f WHERE f.id=${uploadId}::uuid AND f.tenant_id=${plant}::uuid AND file_is_referenced(f.id)) AS attached
 FROM plant pl WHERE pl.id=${plant}::uuid`)
		).rows.map((r) => earlyRow.parse(r));
		if (!early) deny("unavailable");
		if (!early.attached) checkCard(request.input, early.today, early.witness);
		const object = await readPrivateObject(storage, privateObjectPath(plant, uploadId), c.COMMITMENT_MAX_BYTES);
		const mime = c.commitmentMime.safeParse(object?.mediaType);
		if (!object || !mime.success) deny("unavailable");
		const document = await checkCommitmentDocument(uploadId, object.bytes, mime.data);
		if (!document) deny("invalid_input", { reason: "unreadable_document" });
		return { request, document };
	});
	if (checked.status !== "ok") return checked;
	const { request, document } = checked.value;
	return withPeopleWrite(db, authority, (tx, ctx) => commitments.createCommitment(tx, ctx, request, document));
}
