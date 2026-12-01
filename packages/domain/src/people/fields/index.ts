import * as f from "@everyfield/contracts/people";
import { nextRevision } from "@everyfield/contracts/common";
import type { PeopleContext } from "@everyfield/contracts/people";
import type { Database } from "@everyfield/db/client";
import { and, eq, inArray, sql } from "@everyfield/db/query";
import {
	putPrivateObject,
	toUploadKey,
	readAuthorizedObject,
	validateAvatar,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "@everyfield/db/schema";
import * as tables from "@everyfield/db/tables";
import { liveRead, writeTx } from "../../access/session.ts";
import { createHash, randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import {
	authorize,
	deny,
	lockOwner,
	mutation,
	parse,
	authorizeRead,
	readReply,
	Refusal,
	reply,
	type Context,
	type Tx,
	type WriteContext,
} from "../core.ts";
import { households } from "../households/index.ts";
import { tagsAndSkills } from "../tags-skills/index.ts";
import { expectRevision, livePerson, personFacts, plantId, queueObjectCleanup } from "./shared.ts";
import { gatedTransaction } from "../../operations/writes.ts";

const photo = {
	async requestPersonPhotoUpload(tx: Tx, ctx: WriteContext, raw: unknown) {
		return readReply(async () => {
			const plant = plantId(ctx);
			const input = parse(f.requestPhotoUploadRequest, raw);
			await lockOwner(tx, ctx);
			await authorize(tx, ctx, true);
			livePerson(await personFacts(tx, plant, input.personId));
			const id = uploadIdFor(plant, input.requestKey);
			const result = await tx.execute(sql`WITH upload AS (
 INSERT INTO file_object(id,tenant_id,purpose,opaque_key,media_type,max_bytes,state,upload_key,claim_generation,expires_at)
 VALUES (${id}::uuid,${plant}::uuid,'person_photo',${`private/${plant}/${randomUUID()}`},${input.mime},${input.byteLength},'pending',${id},0,clock_timestamp()+interval '15 minutes')
 ON CONFLICT (id) DO NOTHING
 RETURNING expires_at,media_type,max_bytes), cleanup AS (${queueObjectCleanup(plant, id, "upload", sql`COALESCE((SELECT expires_at FROM upload),clock_timestamp())`)})
 SELECT expires_at,media_type,max_bytes FROM upload
 UNION ALL SELECT expires_at,media_type,max_bytes FROM file_object
 WHERE id=${id}::uuid AND tenant_id=${plant}::uuid AND purpose='person_photo' AND NOT EXISTS(SELECT FROM upload)`);
			const row = result.rows[0];
			if (!row || row.media_type !== input.mime || Number(row.max_bytes) !== input.byteLength) deny("conflict");
			const expiresAt = z.coerce.date().parse(row.expires_at).toISOString();
			return f.photoUploadResult.parse({ uploadId: id, expiresAt });
		});
	},
	async setPersonPhoto(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.setPersonPhotoRequest, raw);
			return f.photoMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.setPersonPhoto", input, async (_actor, receiptId, audit) => {
					const { personId, uploadId } = input.input;
					const p = await personFacts(
						tx,
						plant,
						personId,
						sql`EXISTS(SELECT FROM file_object f WHERE f.id=${uploadId}::uuid AND f.tenant_id=${plant}::uuid
 AND f.purpose='person_photo' AND f.state='ready' AND f.expires_at>clock_timestamp()
 AND NOT EXISTS(SELECT FROM person o WHERE o.photo_object_id=f.id))`,
					);
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					const available = { status: "available", personId, versionId: uploadId };
					if (p.photo_object_id === uploadId) {
						const value = { photo: available, personRevision: p.revision, outcome: "noop", receiptId };
						return { value, subject: p.id, action: "people.updated", outcome: "noop" };
					}
					if (p.extra !== true) deny("unavailable");
					audit.writes.push(
						tx
							.update(tables.person)
							.set({ photo_object_id: uploadId, revision: sql`${tables.person.revision}+1` })
							.where(and(eq(tables.person.id, p.id), eq(tables.person.revision, p.revision))),
					);
					if (p.photo_object_id) audit.writes.push(queueObjectCleanup(plant, p.photo_object_id, "release"));
					return {
						value: { photo: available, personRevision: nextRevision(p.revision), outcome: "changed", receiptId },
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, photo: p.photo_object_id },
						after: { revision: nextRevision(p.revision), photo: uploadId },
					};
				}),
			);
		});
	},
	async removePersonPhoto(tx: Tx, ctx: WriteContext, raw: unknown) {
		return reply(tx, async () => {
			const plant = plantId(ctx);
			const input = parse(f.removePersonPhotoRequest, raw);
			return f.photoMutationResult.parse(
				await mutation<unknown>(tx, ctx, "people.removePersonPhoto", input, async (_actor, receiptId, audit) => {
					const p = await personFacts(tx, plant, input.input.personId);
					livePerson(p);
					expectRevision(p.revision, input.expectedRevision);
					if (!p.photo_object_id) {
						const value = { photo: { status: "absent" }, personRevision: p.revision, outcome: "noop", receiptId };
						return { value, subject: p.id, action: "people.updated", outcome: "noop" };
					}
					audit.writes.push(
						tx
							.update(tables.person)
							.set({ photo_object_id: null, revision: sql`${tables.person.revision}+1` })
							.where(and(eq(tables.person.id, p.id), eq(tables.person.revision, p.revision))),
						queueObjectCleanup(plant, p.photo_object_id, "release"),
					);
					return {
						value: {
							photo: { status: "absent" },
							personRevision: nextRevision(p.revision),
							outcome: "changed",
							receiptId,
						},
						subject: p.id,
						action: "people.updated",
						before: { revision: p.revision, photo: p.photo_object_id },
						after: { revision: nextRevision(p.revision), photo: null },
					};
				}),
			);
		});
	},
	async getPersonPhoto(tx: Tx, ctx: Context, raw: unknown) {
		return readReply(async () => {
			const plant = plantId(ctx);
			const input = parse(f.personFieldsRequest, raw);
			const { gate } = await authorizeRead(tx, ctx);
			const p = await personFacts(tx, plant, input.personId, undefined, gate);
			livePerson(p);
			return f.personPhotoResult.parse(
				p.photo_object_id
					? { status: "available", personId: p.id, versionId: p.photo_object_id }
					: { status: "absent" },
			);
		});
	},
};

function uploadIdFor(plant: string, requestKey: string) {
	const h = createHash("sha256").update(`person-photo-upload\0${plant}\0${requestKey}`).digest();
	h[6] = (h.readUInt8(6) & 0x0f) | 0x50;
	h[8] = (h.readUInt8(8) & 0x3f) | 0x80;
	const x = h.subarray(0, 16).toString("hex");
	return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

export const personFields = { ...households, ...tagsAndSkills, ...photo };

function photoAuthority(ctx: PeopleContext, read?: { personId: string }): ResourceAuthorizer {
	return async (raw, file, intent) => {
		const tx = writeTx(raw);
		if (intent === "cleanup" || file.purpose !== "person_photo" || file.tenant_id !== ctx.selected.id) return null;
		if (intent === "read") {
			const [current] = await tx
				.select({ actorId: sql<string>`(SELECT i.account_id FROM live_session(${ctx.session}::uuid) i)` })
				.from(tables.person)
				.where(
					and(
						eq(tables.person.id, read?.personId ?? ""),
						eq(tables.person.tenant_id, file.tenant_id),
						eq(tables.person.state, "live"),
						eq(tables.person.photo_object_id, file.id),
						liveRead({ session: ctx.session, owner: ctx.selected }),
					),
				);
			return current ? { kind: "account", actorId: current.actorId } : null;
		}
		try {
			return { kind: "account", actorId: (await authorize(tx, ctx, true)).accountId };
		} catch (error) {
			if (error instanceof Refusal) return null;
			throw error;
		}
	};
}

export async function uploadPersonPhoto(db: Database, storage: PrivateStorage, ctx: PeopleContext, raw: unknown) {
	return readReply(async () => {
		const plant = plantId(ctx);
		const input = parse(z.object({ uploadId: z.uuid(), bytes: z.instanceof(Uint8Array) }), raw);
		const sha256 = createHash("sha256").update(input.bytes).digest("hex");
		const file = await gatedTransaction(db, async (tx) => {
			await authorize(tx, ctx, true);
			const [current] = await tx
				.select()
				.from(tables.file_object)
				.where(
					and(
						eq(tables.file_object.id, input.uploadId),
						eq(tables.file_object.tenant_id, plant),
						eq(tables.file_object.purpose, "person_photo"),
						inArray(tables.file_object.state, ["pending", "ready"]),
					),
				)
				.for("update");
			if (!current) deny("unavailable");
			if (current.state === "ready") {
				if (current.sha256 !== sha256 || Number(current.byte_count) !== input.bytes.length) deny("conflict");
				return null;
			}
			if (input.bytes.length !== Number(current.max_bytes)) deny("invalid_input");
			await validateAvatar(input.bytes, current.media_type).catch(() => deny("invalid_input"));
			await tx
				.update(tables.file_object)
				.set({ byte_count: String(input.bytes.length), sha256 })
				.where(eq(tables.file_object.id, current.id));
			return current;
		});
		if (file)
			await putPrivateObject(db, storage, photoAuthority(ctx), {
				tenantId: plant,
				purpose: "person_photo",
				mediaType: file.media_type,
				bytes: input.bytes,
				uploadKey: toUploadKey(file.upload_key),
			}).catch(() => deny("unavailable"));
		return { uploadId: input.uploadId };
	});
}

const signatures = [
	["image/png", [0x89, 0x50, 0x4e, 0x47]],
	["image/jpeg", [0xff, 0xd8, 0xff]],
	["image/webp", [0x52, 0x49, 0x46, 0x46]],
] as const;
export const photoMediaType = (bytes: Uint8Array) =>
	signatures.find(([, magic]) => magic.every((b, i) => bytes[i] === b))?.[0];
export async function readPersonPhoto(db: Database, storage: PrivateStorage, ctx: PeopleContext, raw: unknown) {
	return readReply(async () => {
		plantId(ctx);
		const input = parse(z.object({ personId: z.uuid(), versionId: z.uuid() }), raw);
		const bytes = await readAuthorizedObject(db, storage, photoAuthority(ctx, input), input.versionId).catch(() =>
			deny("unavailable"),
		);
		const mediaType = photoMediaType(bytes);
		if (!mediaType) deny("unavailable");
		return { bytes, mediaType };
	});
}
