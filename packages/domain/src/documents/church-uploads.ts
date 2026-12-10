import * as c from "@everyfield/contracts/documents";
import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import {
	createAuthorizedDownload,
	privateObjectPath,
	readPrivateObject,
	signPrivatePut,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "@everyfield/db/schema";
import { createHash, randomUUID } from "node:crypto";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { queueJobsFor } from "../jobs/queue.ts";
import { deny, parse, rejectInput, settle } from "./access.ts";
import { adminScope, readerScope, seatedName, stableId } from "./church-scope.ts";
import { gateSql, iso, postgresCode, refuseStorage, rerun, rowsOf, type Scope } from "./scope.ts";
import { uploadFault } from "./upload-check.ts";

const refuseFile = (fault: c.ChurchUploadFault): never => rejectInput("file", c.churchUploadProblem(fault));

const UPLOADED_FILE = sql`document_revision r ON r.document_id = d.id AND r.tenant_id = d.tenant_id AND r.version_number = 1
	LEFT JOIN file_object f ON f.id = r.import_object_id AND f.tenant_id = r.tenant_id AND f.state = 'ready'`;

export const typeOfUpload = (mediaType: string) => c.churchUploadTypeOf(mediaType) ?? deny("unavailable");

export const uploadsListed = (scope: Scope, archived: boolean) => sql`SELECT d.id, d.title, f.media_type,
		r.recorded_at AS uploaded_at, d.church_archived_at AS archived_at,
		${archived ? seatedName(sql`d.church_archived_by`) : sql`NULL::text`} AS archived_by
	FROM document d
	JOIN document_revision r ON r.document_id = d.id AND r.tenant_id = d.tenant_id AND r.version_number = 1
	JOIN file_object f ON f.id = r.import_object_id AND f.tenant_id = r.tenant_id AND f.state = 'ready'
	WHERE g.ok AND d.tenant_id = ${scope.tenantId}::uuid AND d.kind = 'church_file' AND d.archived_at IS NULL
		AND (d.church_archived_at IS NOT NULL) = ${archived}
	ORDER BY coalesce(d.church_archived_at, r.recorded_at) DESC, d.id
	LIMIT 200`;

async function storeUpload(
	db: Database,
	scope: Scope,
	input: { uploadId: string; title: string; requestKey: string },
	file: { mediaType: string; byteCount: number; sha256: string },
) {
	const documentId = stableId(scope.tenantId, "church-upload", input.requestKey);
	const found = await rowsOf<{
		ok: boolean;
		id: string | null;
		prior_title: string | null;
		prior_sha256: string | null;
		prior_deleted: boolean | null;
	}>(
		db,
		sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
		prior AS (
			SELECT d.title, d.archived_at IS NOT NULL AS deleted, f.sha256
			FROM gate JOIN document d ON gate.ok AND d.id = ${documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid
			LEFT JOIN ${UPLOADED_FILE}
		),
		stored AS (
			UPDATE file_object f SET state = 'ready', byte_count = ${String(file.byteCount)}::bigint, sha256 = ${file.sha256},
				revision = f.revision + 1
			FROM gate
			WHERE gate.ok AND NOT EXISTS (SELECT FROM prior) AND f.id = ${input.uploadId}::uuid
				AND f.tenant_id = ${scope.tenantId}::uuid AND f.purpose = 'native_import' AND f.state = 'pending'
				AND f.opaque_key = ${privateObjectPath(scope.tenantId, input.uploadId)} AND f.media_type = ${file.mediaType}
				AND f.max_bytes = ${String(file.byteCount)}::bigint AND f.expires_at > clock_timestamp()
			RETURNING f.id
		),
		doc AS (
			INSERT INTO document (id, tenant_id, kind, title, revision)
			SELECT ${documentId}::uuid, ${scope.tenantId}::uuid, 'church_file', ${input.title}, 1 FROM stored
			RETURNING id, tenant_id
		),
		rev AS (
			INSERT INTO document_revision (
				id, tenant_id, document_id, version_number, body, content_hash, import_object_id, import_state, recorded_at,
				author_account_id
			)
			SELECT gen_random_uuid(), doc.tenant_id, doc.id, 1, '', ${file.sha256}, stored.id, 'ready', clock_timestamp(),
				${scope.accountId}::uuid
			FROM doc, stored
			RETURNING id
		),
		aud AS (
			INSERT INTO audit_event (
				tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, metadata
			)
			SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, 'documents.uploaded', 'create', doc.id,
				clock_timestamp(), clock_timestamp(), 'document:' || doc.id::text || ':1', '{}'::jsonb
			FROM doc
			RETURNING id
		)
		SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM doc) AS id, (SELECT title FROM prior) AS prior_title,
			(SELECT sha256 FROM prior) AS prior_sha256, (SELECT deleted FROM prior) AS prior_deleted,
			(SELECT count(*) FROM rev) AS written, (SELECT count(*) FROM aud) AS audited`,
	);
	const row = found[0];
	if (!row?.ok) deny("access_denied");
	if (row.id) return row.id;
	if (row.prior_title === null) return null;
	if (row.prior_deleted) deny("deleted");
	if (row.prior_title !== input.title || row.prior_sha256 !== file.sha256) deny("conflict");
	return documentId;
}

async function readUpload(db: Database, scope: Scope, documentId: string) {
	const found = await rowsOf<{
		ok: boolean;
		id: string | null;
		title: string;
		revision: string;
		deleted: boolean;
		archived_at: string | null;
		archived_by: string | null;
		uploaded_at: string;
		uploaded_by: string | null;
		object_id: string | null;
		media_type: string;
		byte_count: string;
	}>(
		db,
		sql`SELECT g.ok, d.id, d.title, d.revision::text AS revision, d.archived_at IS NOT NULL AS deleted,
			d.church_archived_at AS archived_at, ${seatedName(sql`d.church_archived_by`)} AS archived_by,
			r.recorded_at AS uploaded_at, ${seatedName(sql`r.author_account_id`)} AS uploaded_by,
			f.id AS object_id, f.media_type, f.byte_count
		FROM (SELECT ${gateSql(scope, false)} AS ok) g
		LEFT JOIN document d ON g.ok AND d.id = ${documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid
			AND d.kind = 'church_file'
		LEFT JOIN ${UPLOADED_FILE}`,
	);
	const row = found[0];
	if (!row?.ok) deny("access_denied");
	if (row.deleted) deny("deleted");
	const { id, object_id: objectId } = row;
	if (!id || !objectId) deny("unavailable");
	return { ...row, id, objectId, type: typeOfUpload(row.media_type) };
}

export const churchUploads = {
	async signChurchUpload(db: Database, authority: RequestActor, raw: unknown, storage: PrivateStorage | null) {
		return settle(async () => {
			const input = parse(c.signChurchUploadRequest, raw);
			const scope = adminScope(authority);
			const checked = c.checkChurchUpload({ name: input.fileName, size: input.byteLength });
			if ("fault" in checked) return refuseFile(checked.fault);
			if (!storage) deny("unavailable");
			const { mediaType } = c.CHURCH_UPLOAD_TYPES[checked.type];
			const id = randomUUID();
			const key = privateObjectPath(scope.tenantId, id);
			const found = await rowsOf<{ ok: boolean }>(
				db,
				sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
				upload AS (
					INSERT INTO file_object (
						id, tenant_id, purpose, opaque_key, media_type, max_bytes, state, upload_key, claim_generation, expires_at
					)
					SELECT ${id}::uuid, ${scope.tenantId}::uuid, 'native_import', ${key}::text, ${mediaType}::text,
						${String(input.byteLength)}::bigint, 'pending', ${id}::text, 0, clock_timestamp() + interval '15 minutes'
					FROM gate WHERE ok
					RETURNING id, expires_at
				),
				cleanup AS (${queueJobsFor(sql`FROM upload`, {
					kind: "object_cleanup",
					tenant: sql`${scope.tenantId}::uuid`,
					subject: sql`upload.id`,
					key: sql`'church-upload/' || upload.id::text`,
					eligibleAt: sql`upload.expires_at`,
					conflict: "skip",
				})})
				SELECT ok FROM gate`,
			);
			if (!found[0]?.ok) deny("access_denied");
			const signed = await signPrivatePut(storage, key, mediaType, input.byteLength).catch(refuseStorage);
			return c.signedChurchUpload.parse({ uploadId: id, ...signed });
		});
	},

	async saveChurchUpload(db: Database, authority: RequestActor, raw: unknown, storage: PrivateStorage | null) {
		return settle(async () => {
			const input = parse(c.saveChurchUploadRequest, raw);
			const scope = adminScope(authority);
			if (!storage) deny("unavailable");
			const object = await readPrivateObject(
				storage,
				privateObjectPath(scope.tenantId, input.uploadId),
				c.CHURCH_UPLOAD_MAX_BYTES,
			);
			const type = object && c.churchUploadTypeOf(object.mediaType);
			if (!object || !type) deny("unavailable");
			const fault = uploadFault(object.bytes, type);
			if (fault) return refuseFile(fault);
			const file = {
				mediaType: object.mediaType,
				byteCount: object.bytes.length,
				sha256: createHash("sha256").update(object.bytes).digest("hex"),
			};
			const saved = await storeUpload(db, scope, input, file).catch((error: unknown) => {
				if (postgresCode(error) === "23505") return null;
				throw error;
			});
			const documentId = saved ?? (await rerun(db, (bound) => storeUpload(bound, scope, input, file)));
			return c.savedChurchUpload.parse({ documentId: documentId ?? deny("unavailable") });
		});
	},

	async readChurchUpload(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.churchUploadRequest, raw);
			const scope = readerScope(authority);
			const row = await readUpload(db, scope, input.documentId);
			return c.churchUploadRecord.parse({
				id: row.id,
				tenantId: scope.tenantId,
				title: row.title,
				type: row.type,
				uploadedAt: iso(row.uploaded_at),
				uploadedBy: row.uploaded_by || null,
				byteCount: Number(row.byte_count),
				revision: row.revision,
				archived: row.archived_at ? { at: iso(row.archived_at), by: row.archived_by || null } : null,
			});
		});
	},

	async downloadChurchUpload(db: Database, authority: RequestActor, raw: unknown, storage: PrivateStorage | null) {
		return settle(async () => {
			const input = parse(c.churchUploadRequest, raw);
			const scope = readerScope(authority);
			const row = await readUpload(db, scope, input.documentId);
			if (!storage) deny("unavailable");
			const authorize: ResourceAuthorizer = async (tx, file, intent) => {
				if (intent !== "read") return null;
				const allowed = await rowsOf<{ ok: boolean }>(
					tx,
					sql`SELECT ${gateSql(scope, false)} AS ok FROM document d
					JOIN document_revision r ON r.document_id = d.id AND r.tenant_id = d.tenant_id
					WHERE d.id = ${input.documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid AND d.kind = 'church_file'
						AND d.archived_at IS NULL AND r.import_object_id = ${file.id}::uuid`,
				);
				return allowed[0]?.ok === true ? { kind: "account", actorId: scope.accountId } : null;
			};
			const name = c.churchUploadDownloadName(row.title, row.type);
			return c.downloadResult.parse(
				await createAuthorizedDownload(db, storage, authorize, row.objectId, name).catch(refuseStorage),
			);
		});
	},
};
