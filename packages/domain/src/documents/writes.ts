import * as c from "@everyfield/contracts/documents";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import {
	createAuthorizedDownload,
	deleteUnreferencedObject,
	StorageError,
	type PrivateStorage,
	type ResourceAuthorizer,
} from "@everyfield/db/schema";
import { createHash, randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import "server-only";
import type { z } from "zod";
import { type RequestActor } from "../access/session.ts";
import { deny, parse, plantViewer, readPlant, rejectInput, settle } from "./access.ts";
import { churchUploads } from "./church-uploads.ts";
import { stableId } from "./church-scope.ts";
import { churchWriter } from "./church-writes.ts";
import { discoveryTemplate, ownTemplateBody } from "./own-templates.ts";
import { library } from "./catalog.ts";
import { cleanOverrides } from "./merge.ts";
import { forSubject } from "./reads.ts";
import { ARTIFACT_MAX, digestOf, renderEngineVersion } from "./render.ts";
import {
	MEDIA,
	PAGE,
	gateSql,
	generatedFrom,
	historyRows,
	iso,
	plantScope,
	postgresCode,
	refuseStorage,
	rerun,
	rowsOf,
	sameRevision,
	storeBytes,
	type Scope,
} from "./scope.ts";
import { parseImport } from "./unpack.ts";

type OwnedRow = {
	id: string;
	tenant_id?: string;
	kind: "native" | "core_values" | "launch_summary";
	title: string;
	body: string;
	revision: string;
	content_hash: string;
	archived: boolean;
	copied_from_revision_id: string | null;
	copied_from_hash: string | null;
	revision_id: string;
};

const hasText = (body: ReturnType<typeof sql.raw>) =>
	sql`(CASE WHEN left(${body}, 1) = '{' AND pg_input_is_valid(${body}, 'jsonb')
		THEN jsonb_path_exists(${body}::jsonb, '$.**.text ? (@ like_regex "[^[:space:]]")')
		ELSE length(btrim(${body})) > 0 END)`;

function hashOf(body: string) {
	return createHash("sha256").update(body, "utf8").digest("hex");
}

function accountScope(authority: RequestActor): Scope | null {
	if (authority.actor.context.kind !== "account") return null;
	const accountId = authority.actor.accountId;
	return {
		kind: "account",
		tenantId: accountId,
		accountId,
		access: { session: authority.session, owner: { kind: "account", id: accountId } },
	};
}

function viewScope(authority: RequestActor) {
	const viewer = plantViewer(authority);
	return accountScope(authority) ?? (viewer ? plantScope(viewer) : null);
}

function editScope(authority: RequestActor) {
	const account = accountScope(authority);
	if (account) return account;
	const viewer = plantViewer(authority);
	if (!viewer || viewer.access.role === "member") return null;
	return plantScope(viewer);
}

function ownScope(authority: RequestActor): Scope | null {
	const account = accountScope(authority);
	if (account) return account;
	const viewer = plantViewer(authority);
	if (!viewer) return null;
	return { kind: "account", tenantId: viewer.accountId, accountId: viewer.accountId, access: viewer.access };
}

function generateScope(authority: RequestActor) {
	const viewer = plantViewer(authority);
	return viewer ? plantScope(viewer) : null;
}

function copyScope(authority: RequestActor) {
	const viewer = plantViewer(authority);
	if (!viewer || viewer.access.role === "member") return null;
	return plantScope(viewer);
}

function ownedFrom(row: OwnedRow, tenantId: string) {
	const stored = c.readNative(row.body);
	return c.ownedDocument.parse({
		id: row.id,
		tenantId: row.tenant_id ?? tenantId,
		kind: row.kind,
		title: row.title,
		body: stored.body,
		textRevision: stored.text,
		revision: row.revision,
		revisionId: row.revision_id,
		contentHash: row.content_hash,
		archived: row.archived,
		copiedFromRevisionId: row.copied_from_revision_id,
		copiedFromHash: row.copied_from_hash,
	});
}

type ScopeOf = (authority: RequestActor) => Scope | null;

function ownedOperations(view: ScopeOf, edit: ScopeOf) {
	return {
		async listOwned(db: Database, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				parse(c.listOwnedRequest, raw);
				const scope = view(authority);
				if (!scope) deny("unavailable");
				const found = await rowsOf<Omit<OwnedRow, "body"> & { ok: boolean }>(
					db,
					sql`SELECT g.ok, d.id, d.tenant_id, d.kind, d.title, d.revision::text AS revision,
						d.archived_at IS NOT NULL AS archived, d.copied_from_revision_id, d.copied_from_hash, r.content_hash,
						r.id AS revision_id
					FROM (SELECT ${gateSql(scope, false)} AS ok) g
					LEFT JOIN document d ON g.ok AND d.tenant_id = ${scope.tenantId}::uuid AND d.current_revision_id IS NOT NULL
						AND d.kind NOT IN ('church_document', 'church_template', 'church_file') AND d.archived_at IS NULL
					LEFT JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
					ORDER BY r.recorded_at DESC NULLS LAST
					LIMIT ${PAGE}`,
				);
				if (found[0]?.ok !== true && found.length > 0) deny("unavailable");
				if (found.length === 0) deny("unavailable");
				return c.ownedDocumentPage.parse({
					documents: found
						.filter((row) => row.id)
						.map((row) => ({
							id: row.id,
							tenantId: row.tenant_id ?? scope.tenantId,
							kind: row.kind,
							title: row.title,
							revision: row.revision,
							revisionId: row.revision_id,
							contentHash: row.content_hash,
							archived: row.archived,
							copiedFromRevisionId: row.copied_from_revision_id,
							copiedFromHash: row.copied_from_hash,
						})),
				});
			});
		},

		read: (db: Database, authority: RequestActor, raw: unknown) => settle(() => readOwned(db, authority, raw, view)),
		getAuthorized: (db: Database, authority: RequestActor, raw: unknown) =>
			settle(() => readOwned(db, authority, raw, view)),
		async saveNative(db: Database | Transaction, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const input = parse(c.saveNativeRequest, raw);
				if (!c.nativeText(input.body)) rejectInput("body", "Enter the document text.");
				const scope = edit(authority);
				if (!scope) deny("unavailable");
				const body = JSON.stringify(input.body);
				const hash = hashOf(body);
				if (input.expectedRevision === "0") {
					if (input.documentId) rejectInput("documentId", "A new document has no id.");
					return createNative(db, scope, input.title, body, hash);
				}
				if (!input.documentId) rejectInput("documentId", "Name the document to replace.");
				return appendNative(db, scope, input.documentId, input.expectedRevision, input.title, body, hash, null);
			});
		},

		async archive(db: Database | Transaction, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const input = parse(c.documentRevisionRequest, raw);
				const scope = edit(authority);
				if (!scope) deny("unavailable");
				const row = await mutateOwned(db, scope, input.documentId, input.expectedRevision, "archive");
				if (row === "conflict") deny("conflict");
				if (row === "deny" || !row) deny("unavailable");
				return row;
			});
		},

		async designateCoreValues(db: Database | Transaction, authority: RequestActor, raw: unknown) {
			return settle(async () => {
				const input = parse(c.documentRevisionRequest, raw);
				const scope = edit(authority);
				if (!scope) deny("unavailable");
				const row = await mutateOwned(db, scope, input.documentId, input.expectedRevision, "designate");
				if (row === "conflict") deny("conflict");
				if (row === "deny" || !row) deny("unavailable");
				return row;
			});
		},

		async importTextOrWord(
			db: Database | Transaction,
			authority: RequestActor,
			raw: unknown,
			storage: PrivateStorage | null,
		) {
			return settle(async () => {
				const input = parse(c.importDocumentRequest, raw);
				const scope = edit(authority);
				if (!scope) deny("unavailable");
				const read = parseImport(input.bytes, input.format);
				if ("problem" in read) rejectInput("bytes", read.problem);
				const body = JSON.stringify(read.body);
				const hash = hashOf(body);
				const replay = await rowsOf<OwnedRow & { ok: boolean; stored_hash: string | null }>(
					db,
					sql`SELECT g.ok, d.id, d.tenant_id, d.kind, d.title, d.revision::text AS revision,
						d.archived_at IS NOT NULL AS archived, d.copied_from_revision_id, d.copied_from_hash,
						r.body, r.content_hash, r.id AS revision_id, a.after_value->>'hash' AS stored_hash
					FROM (SELECT ${gateSql(scope, true)} AS ok) g
					LEFT JOIN audit_event a ON g.ok AND a.tenant_id = ${scope.tenantId}::uuid AND a.request_key = ${input.requestKey}
						AND a.action = 'documents.imported'
					LEFT JOIN document d ON d.id = a.subject_id AND d.tenant_id = a.tenant_id
					LEFT JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id`,
				);
				if (replay[0]?.ok !== true) deny("unavailable");
				if (replay[0]?.stored_hash) {
					if (replay[0].content_hash === hash && replay[0].id) return ownedFrom(replay[0], scope.tenantId);
					deny("conflict");
				}
				const file = await storeBytes(
					db,
					storage,
					scope,
					"native_import",
					input.format === "text" ? "text/plain" : MEDIA.docx,
					input.bytes,
					`import:${scope.tenantId}:${input.requestKey}`,
				);
				const imported = { objectId: file.id, format: input.format, hash, requestKey: input.requestKey };
				if (input.expectedRevision === "0") {
					if (input.documentId) rejectInput("documentId", "A new document has no id.");
					return createNative(db, scope, input.title, body, hash, imported);
				}
				if (!input.documentId) rejectInput("documentId", "Name the document to replace.");
				return appendNative(db, scope, input.documentId, input.expectedRevision, input.title, body, hash, imported);
			});
		},
	};
}

const generatedWriter = {
	...ownedOperations(viewScope, editScope),
	async generate(db: Database | Transaction, authority: RequestActor, raw: unknown, storage: PrivateStorage | null) {
		return settle(async () => {
			const input = parse(c.generateRequest, raw);
			const cleaned = cleanOverrides(input.overrides);
			if (!cleaned.ok) rejectInput(cleaned.path, cleaned.problem);
			const scope = generateScope(authority);
			if (!scope) deny("unavailable");
			const loaded = await library();
			const template = loaded.templates.find((item) => item.id === input.templateId);
			if (!template) deny("unavailable");
			if (!template.formats.includes(input.format)) rejectInput("format", "Format is not on this template.");
			if (template.name.length > 200) deny("unavailable");
			const plant = await readPlant(
				db,
				{ ...scope, plantId: scope.tenantId },
				{
					personId: input.personId ?? null,
					meetingId: input.meetingId ?? null,
					teamId: input.teamId ?? null,
				},
				sql`(SELECT json_build_object('id', gd.id, 'template_id', gd.template_id, 'template_version', gd.template_version,
					'saved_template_name', gd.saved_template_name, 'format', gd.format, 'download_name', gd.download_name,
					'generated_at', gd.generated_at, 'creator_account_id', gd.creator_account_id, 'revision', gd.revision::text,
					'sha256', f.sha256, 'byte_count', f.byte_count, 'inputs', gd.inputs)
				FROM generated_document gd
				JOIN file_object f ON f.id = gd.object_id AND f.tenant_id = gd.tenant_id AND f.state = 'ready'
				WHERE gd.tenant_id = ${scope.tenantId}::uuid AND gd.request_key = ${input.requestKey}
					AND ${gateSql(scope, false)})`,
			);
			if (!plant.open) deny("unavailable");
			if (!plant.subjectOk) deny("invalid_subject");
			const done = forSubject(loaded, template, input.format, cleaned.values, scope.tenantId, plant, input.meetingId);
			const resolved = done.merge;
			const inputs = resolved.fields.map((field) => ({ key: field.key, value: field.value, source: field.source }));
			const prior = plant.extra as
				(Parameters<typeof generatedFrom>[0] & { template_id: string; inputs: unknown }) | null;
			if (prior) {
				const same =
					prior.template_id === template.id &&
					prior.template_version === loaded.version &&
					prior.format === input.format &&
					isDeepStrictEqual(prior.inputs, JSON.parse(JSON.stringify(inputs)));
				if (!same) deny("conflict");
				return generatedFrom(prior, scope.tenantId, template.id);
			}
			if (!resolved.complete) rejectInput("overrides", "A required merge field is empty.");
			const bytes = await done.render(db, storage, authority);
			if (!bytes) rejectInput("overrides", "A required merge field is empty.");
			if (bytes.length > ARTIFACT_MAX) deny("render_failed");
			const file = await storeBytes(
				db,
				storage,
				scope,
				"generated",
				MEDIA[input.format],
				bytes,
				`generated:${scope.tenantId}:${input.requestKey}`,
			);
			const id = randomUUID();
			try {
				const inserted = await rowsOf<{
					ok: boolean;
					id: string | null;
					generated_at: Date | string | null;
					revision: string | null;
				}>(
					db,
					sql`WITH gate AS (SELECT ${gateSql(scope, false)} AS ok),
					ins AS (
						INSERT INTO generated_document (
							id, tenant_id, creator_account_id, template_id, template_version, saved_template_name,
							renderer_version, format, object_id, inputs, download_name, generated_at, request_key
						)
						SELECT ${id}::uuid, ${scope.tenantId}::uuid, ${scope.accountId}::uuid, ${template.id}, ${loaded.version},
							${template.name}, ${renderEngineVersion()}, ${input.format}, ${file.id}::uuid,
							${JSON.stringify(inputs)}::jsonb, ${`${template.id}.${input.format}`}, clock_timestamp(), ${input.requestKey}
						FROM gate
						WHERE ok AND NOT EXISTS (
							SELECT FROM generated_document WHERE tenant_id = ${scope.tenantId}::uuid AND request_key = ${input.requestKey}
						)
						RETURNING id, generated_at, revision::text AS revision
					),
					aud AS (
						INSERT INTO audit_event (
							tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, request_key, metadata
						)
						SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, 'documents.generated', 'create', ins.id,
							clock_timestamp(), clock_timestamp(), 'generated:' || ins.id::text, ${input.requestKey}, '{}'::jsonb
						FROM ins
						RETURNING id
					)
					SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM ins) AS id,
						(SELECT generated_at FROM ins) AS generated_at, (SELECT revision FROM ins) AS revision,
						(SELECT count(*) FROM aud) AS audited`,
				);
				const row = inserted[0];
				if (!row?.ok) deny("unavailable");
				if (row.id && row.generated_at && row.revision)
					return c.generatedDocument.parse({
						id: row.id,
						plantId: scope.tenantId,
						templateId: template.id,
						templateVersion: loaded.version,
						savedTemplateName: template.name,
						format: input.format,
						digest: digestOf(bytes),
						byteCount: bytes.length,
						downloadName: `${template.id}.${input.format}`,
						generatedAt: iso(row.generated_at),
						creatorAccountId: scope.accountId,
						revision: row.revision,
						source: null,
						theme: null,
					});
			} catch (error) {
				if (postgresCode(error) !== "23505") {
					if (postgresCode(error) === "42501" || postgresCode(error) === "23514") deny("unavailable");
					throw error;
				}
			}
			const raced = await rowsOf<{ same: boolean } & Parameters<typeof generatedFrom>[0]>(
				db,
				sql`SELECT gd.id, gd.template_id, gd.template_version, gd.saved_template_name, gd.format, gd.download_name,
					gd.generated_at, gd.creator_account_id, gd.revision::text AS revision, f.sha256, f.byte_count,
					(gd.template_id = ${template.id} AND gd.template_version = ${loaded.version} AND gd.format = ${input.format}
						AND gd.inputs = ${JSON.stringify(inputs)}::jsonb) AS same
				FROM generated_document gd
				JOIN file_object f ON f.id = gd.object_id AND f.state = 'ready'
				WHERE gd.tenant_id = ${scope.tenantId}::uuid AND gd.request_key = ${input.requestKey}`,
			);
			if (raced[0]?.same) return generatedFrom(raced[0], scope.tenantId, template.id);
			deny("conflict");
		});
	},

	async download(db: Database, authority: RequestActor, raw: unknown, storage: PrivateStorage | null) {
		return settle(async () => {
			const input = parse(c.generatedDocumentRequest, raw);
			if (!storage) deny("unavailable");
			const scope = generateScope(authority);
			if (!scope) deny("unavailable");
			const found = await rowsOf<{ object_id: string; download_name: string }>(
				db,
				sql`SELECT f.id AS object_id, gd.download_name
				FROM generated_document gd
				JOIN file_object f ON f.id = gd.object_id AND f.tenant_id = gd.tenant_id AND f.state = 'ready'
				WHERE gd.id = ${input.documentId}::uuid AND gd.tenant_id = ${scope.tenantId}::uuid
					AND ${gateSql(scope, false)}`,
			);
			if (!found[0]) deny("unavailable");
			const authorize: ResourceAuthorizer = async (tx, file, intent) => {
				if (intent !== "read") return null;
				const allowed = await rowsOf<{ ok: boolean }>(
					tx,
					sql`SELECT ${gateSql(scope, false)} AS ok
					FROM generated_document gd
					JOIN file_object f ON f.id = gd.object_id AND f.tenant_id = gd.tenant_id AND f.state = 'ready'
					WHERE gd.id = ${input.documentId}::uuid AND gd.tenant_id = ${scope.tenantId}::uuid AND f.id = ${file.id}::uuid`,
				);
				if (allowed[0]?.ok !== true) return null;
				return { kind: "account", actorId: scope.accountId };
			};
			try {
				return c.downloadResult.parse(
					await createAuthorizedDownload(db, storage, authorize, found[0].object_id, found[0].download_name),
				);
			} catch (error) {
				return refuseStorage(error);
			}
		});
	},

	async "history.list"(db: Database | Transaction, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			parse(c.listHistoryRequest, raw);
			const scope = generateScope(authority);
			if (!scope) deny("unavailable");
			const found = await historyRows(db, scope, null);
			return {
				entries: found.map((row) => generatedFrom(row, scope.tenantId, row.template_id)),
			} satisfies z.output<typeof c.generatedHistory>;
		});
	},

	async "history.get"(db: Database | Transaction, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.generatedDocumentRequest, raw);
			const scope = generateScope(authority);
			if (!scope) deny("unavailable");
			const found = await historyRows(db, scope, input.documentId);
			if (!found[0]) deny("unavailable");
			return generatedFrom(found[0], scope.tenantId, found[0].template_id);
		});
	},

	createFromTemplate: churchWriter.createFromTemplate,
	setBranding: churchWriter.setBranding,
	exportNative: churchWriter.exportNative,
	readChurch: churchWriter.readChurch,
	readChurchForEdit: churchWriter.readChurchForEdit,
	listChurch: churchWriter.listChurch,
	readChurchFile: churchWriter.readChurchFile,
	deleteChurch: churchWriter.deleteChurch,
	archiveChurch: churchWriter.archiveChurch,
	listArchivedChurch: churchWriter.listArchivedChurch,
	restoreChurch: churchWriter.restoreChurch,
	...churchUploads,
	saveChurchTemplate: churchWriter.saveTemplate,
	updateChurchTemplate: churchWriter.updateTemplate,
	editChurchTemplate: churchWriter.editTemplate,
	deleteChurchTemplate: churchWriter.deleteTemplate,
	listExports: churchWriter.listExports,
	readExportFile: churchWriter.readExportFile,
	deleteExport: churchWriter.deleteExport,
	readTemplateCompare: churchWriter.readTemplateCompare,
	acceptTemplateChanges: churchWriter.acceptTemplateChanges,

	async readCoreValuesEvidence(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			parse(c.readEvidenceRequest, raw);
			const scope = viewScope(authority);
			if (!scope) deny("unavailable");
			const found = await rowsOf<{ ok: boolean; id: string | null; body: string | null }>(
				db,
				sql`SELECT g.ok, d.id, r.body
				FROM (SELECT ${gateSql(scope, false)} AS ok) g
				LEFT JOIN document d ON g.ok AND d.tenant_id = ${scope.tenantId}::uuid AND d.kind = 'core_values'
					AND d.archived_at IS NULL AND d.current_revision_id IS NOT NULL
				LEFT JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
					AND (r.import_state IS NULL OR r.import_state = 'ready') AND length(btrim(r.body)) > 0
				ORDER BY r.recorded_at DESC NULLS LAST
				LIMIT 1`,
			);
			if (!found[0] || found[0].ok !== true) deny("unavailable");
			const text = found[0].body ? c.nativeText(c.readNative(found[0].body).body) : "";
			if (!found[0].id || !text)
				return { documentId: null, text: null } satisfies z.output<typeof c.coreValuesEvidence>;
			return c.coreValuesEvidence.parse({ documentId: found[0].id, text });
		});
	},

	async useForChurch(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.useForChurchRequest, raw);
			const scope = copyScope(authority);
			if (!scope) deny("unavailable");
			let row: Awaited<ReturnType<typeof copyForChurch>>;
			try {
				row = await copyForChurch(db, scope, input);
			} catch (error) {
				if (postgresCode(error) !== "23505") throw error;
				row = await rerun(db, (bound) => copyForChurch(bound, scope, input));
			}
			if (!row?.ok) deny("unavailable");
			if (row.prior_id) {
				if (row.prior_source !== input.documentId) deny("conflict");
				if (!row.prior_title || !row.prior_revision_id || row.prior_body === null) deny("unavailable");
				return ownedFrom(
					{
						id: row.prior_id,
						kind: row.prior_kind ?? "native",
						title: row.prior_title,
						body: row.prior_body,
						revision: row.prior_revision ?? "1",
						content_hash: row.prior_hash ?? "",
						archived: row.prior_archived === true,
						copied_from_revision_id: row.prior_copied_revision,
						copied_from_hash: row.prior_copied_hash,
						revision_id: row.prior_revision_id,
					},
					scope.tenantId,
				);
			}
			if (!row.id) deny("unavailable");
			return ownedFrom(row as OwnedRow, scope.tenantId);
		});
	},

	async listCopySources(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			parse(c.listCopySourcesRequest, raw);
			const scope = copyScope(authority);
			if (!scope) deny("unavailable");
			const found = await rowsOf<{
				ok: boolean;
				id: string | null;
				title: string;
				revision_id: string | null;
			}>(
				db,
				sql`SELECT g.ok, d.id, d.title, r.id AS revision_id
				FROM (SELECT ${gateSql(scope, true)} AS ok) g
				LEFT JOIN document d ON g.ok AND d.tenant_id = ${scope.accountId}::uuid AND d.current_revision_id IS NOT NULL
					AND d.kind IN ('native', 'core_values') AND d.archived_at IS NULL
				LEFT JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
					AND (r.import_state IS NULL OR r.import_state = 'ready') AND ${hasText(sql.raw("r.body"))}
				ORDER BY r.recorded_at DESC NULLS LAST
				LIMIT ${PAGE}`,
			);
			if (found[0]?.ok !== true) deny("unavailable");
			return c.copySourcePage.parse({
				documents: found
					.filter((row) => row.id && row.revision_id)
					.map((row) => ({ id: row.id, title: row.title, revisionId: row.revision_id })),
			});
		});
	},

	async purgeOwnedForDeletion(db: Database, raw: unknown) {
		return settle(async () => {
			const input = parse(c.purgeOwnedRequest, raw);
			try {
				const found = await rowsOf<{ removed: string | number }>(
					db,
					sql`SELECT documents_purge_owned(${input.witnessId}::uuid) AS removed`,
				);
				return { removed: Number(found[0]?.removed ?? 0) };
			} catch (error) {
				if (postgresCode(error) === "42501") deny("unavailable");
				throw error;
			}
		});
	},

	async reconcileOrphans(db: Database, storage: PrivateStorage | null) {
		return settle(async () => {
			if (!storage) deny("unavailable");
			const candidates = await rowsOf<{ id: string }>(
				db,
				sql`SELECT id FROM file_object
				WHERE state IN ('pending', 'failed', 'ready')
					AND NOT file_is_referenced(id)
					AND (expires_at IS NULL OR expires_at < clock_timestamp())
				ORDER BY id
				LIMIT 20`,
			);
			const authorize: ResourceAuthorizer = async (_tx, _file, intent) =>
				intent === "cleanup" ? { kind: "system", cause: "object_cleanup" } : null;
			let purged = 0;
			let unknown = 0;
			for (const candidate of candidates) {
				try {
					const result = await deleteUnreferencedObject(db, storage, authorize, candidate.id);
					if (result.status === "inaccessible") purged += 1;
					else unknown += 1;
				} catch (error) {
					if (error instanceof StorageError && error.code === "unavailable") continue;
					throw error;
				}
			}
			return { purged, unknown };
		});
	},
};

async function readOwned(db: Database | Transaction, authority: RequestActor, raw: unknown, view: ScopeOf) {
	const input = parse(c.ownedDocumentRequest, raw);
	const scope = view(authority);
	if (!scope) deny("unavailable");
	const found = await rowsOf<OwnedRow & { ok: boolean }>(
		db,
		sql`SELECT g.ok, d.id, d.tenant_id, d.kind, d.title, d.revision::text AS revision,
			d.archived_at IS NOT NULL AS archived, d.copied_from_revision_id, d.copied_from_hash, r.body, r.content_hash,
			r.id AS revision_id
		FROM (SELECT ${gateSql(scope, false)} AS ok) g
		LEFT JOIN document d ON g.ok AND d.id = ${input.documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid
			AND d.current_revision_id IS NOT NULL
			AND d.kind NOT IN ('church_document', 'church_template', 'church_file')
		LEFT JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id`,
	);
	if (!found[0]?.ok || !found[0].id) deny("unavailable");
	return ownedFrom(found[0], scope.tenantId);
}

async function copyForChurch(db: Database, scope: Scope, input: z.output<typeof c.useForChurchRequest>) {
	const docId = randomUUID();
	const revId = randomUUID();
	const found = await rowsOf<
		Partial<OwnedRow> & {
			ok: boolean;
			id: string | null;
			prior_id: string | null;
			prior_source: string | null;
			prior_kind: OwnedRow["kind"] | null;
			prior_title: string | null;
			prior_body: string | null;
			prior_revision: string | null;
			prior_hash: string | null;
			prior_archived: boolean | null;
			prior_copied_revision: string | null;
			prior_copied_hash: string | null;
			prior_revision_id: string | null;
		}
	>(
		db,
		sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
		prior AS (
			SELECT a.subject_id, a.after_value->>'source' AS source_id
			FROM audit_event a JOIN gate ON gate.ok
			WHERE a.tenant_id = ${scope.tenantId}::uuid AND a.request_key = ${input.requestKey} AND a.action = 'documents.copied'
		),
		earlier AS (
			SELECT pd.id, pd.kind, pd.title, pd.revision::text AS revision, pd.archived_at IS NOT NULL AS archived,
				pd.copied_from_revision_id, pd.copied_from_hash, pr.id AS revision_id, pr.body, pr.content_hash, prior.source_id
			FROM prior
			LEFT JOIN document pd ON pd.id = prior.subject_id AND pd.tenant_id = ${scope.tenantId}::uuid
			LEFT JOIN document_revision pr ON pr.id = pd.current_revision_id AND pr.tenant_id = pd.tenant_id
		),
		source AS (
			SELECT d.title, r.id AS revision_id, r.body, r.content_hash
			FROM document d
			JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
			JOIN gate ON gate.ok
			WHERE d.id = ${input.documentId}::uuid AND d.tenant_id = ${scope.accountId}::uuid
				AND r.id = ${input.revisionId}::uuid AND d.kind IN ('native', 'core_values') AND d.archived_at IS NULL
				AND ${hasText(sql.raw("r.body"))} AND (r.import_state IS NULL OR r.import_state = 'ready')
				AND NOT EXISTS (SELECT FROM prior)
		),
		inserted AS (
			INSERT INTO document (id, tenant_id, kind, title, current_revision_id, copied_from_revision_id, copied_from_hash, revision)
			SELECT ${docId}::uuid, ${scope.tenantId}::uuid, 'native', source.title, ${revId}::uuid, source.revision_id, source.content_hash, 1
			FROM source
			RETURNING id, tenant_id, kind, title, revision::text AS revision, copied_from_revision_id, copied_from_hash
		),
		added AS (
			INSERT INTO document_revision (id, tenant_id, document_id, version_number, body, content_hash, published_at, recorded_at)
			SELECT ${revId}::uuid, inserted.tenant_id, inserted.id, 1, source.body, source.content_hash, clock_timestamp(), clock_timestamp()
			FROM inserted JOIN source ON true
			RETURNING id
		),
		aud AS (
			INSERT INTO audit_event (
				tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, request_key, after_value, metadata
			)
			SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, 'documents.copied', 'create', inserted.id,
				clock_timestamp(), clock_timestamp(), 'copied:' || inserted.id::text, ${input.requestKey},
				jsonb_build_object('source', ${input.documentId}::text), '{}'::jsonb
			FROM inserted
			RETURNING id
		)
		SELECT (SELECT ok FROM gate) AS ok, i.id, i.tenant_id, i.kind, i.title, i.revision,
			false AS archived, i.copied_from_revision_id, i.copied_from_hash, s.body, s.content_hash, ${revId}::uuid AS revision_id,
			e.id AS prior_id, e.source_id AS prior_source, e.kind AS prior_kind, e.title AS prior_title, e.body AS prior_body,
			e.revision AS prior_revision, e.content_hash AS prior_hash, e.archived AS prior_archived,
			e.copied_from_revision_id AS prior_copied_revision, e.copied_from_hash AS prior_copied_hash,
			e.revision_id AS prior_revision_id,
			(SELECT count(*) FROM added) AS written, (SELECT count(*) FROM aud) AS audited
		FROM (SELECT 1) seed
		LEFT JOIN inserted i ON true
		LEFT JOIN source s ON true
		LEFT JOIN earlier e ON true`,
	);
	return found[0];
}

async function createOwnFromTemplate(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return settle(async () => {
		const input = parse(c.createOwnFromTemplateRequest, raw);
		const scope = accountScope(authority);
		if (!scope) deny("unavailable");
		const template = discoveryTemplate(input.templateId) ?? deny("unavailable");
		const docId = stableId(scope.tenantId, "own-template", input.requestKey);
		const open = sql`${gateSql(scope, true)} AND EXISTS(SELECT FROM discovery x
			WHERE x.account_id = ${scope.accountId}::uuid AND x.converted_at IS NULL)`;
		const prior = sql`(SELECT a.after_value->>'template' FROM audit_event a WHERE a.tenant_id = ${scope.tenantId}::uuid
			AND a.request_key = ${input.requestKey} AND a.action = 'documents.created_from_template')`;
		const replay = (chosen: string | null | undefined) =>
			chosen === template.id ? readOwned(db, authority, { documentId: docId }, ownScope) : deny("conflict");
		const [facts] = await rowsOf<{ ok: boolean; name: string | null; prior: string | null }>(
			db,
			sql`SELECT ${open} AS ok, (SELECT i.display_name FROM seat_identity(${scope.accountId}::uuid) i) AS name,
				${prior} AS prior`,
		);
		if (!facts?.ok) deny("unavailable");
		if (facts.prior !== null) return replay(facts.prior);
		const body = JSON.stringify(ownTemplateBody(template, facts.name));
		const hash = hashOf(body);
		const revId = stableId(scope.tenantId, "own-template-revision", input.requestKey);
		let found: { ok: boolean; id: string | null; revision: string | null }[];
		try {
			found = await rowsOf(
				db,
				sql`WITH gate AS (SELECT ${open} AS ok),
				inserted AS (
					INSERT INTO document (id, tenant_id, kind, title, current_revision_id, revision)
					SELECT ${docId}::uuid, ${scope.tenantId}::uuid, 'native', ${template.title}, ${revId}::uuid, 1
					FROM gate WHERE ok
					RETURNING id, tenant_id, revision::text AS revision
				),
				added AS (
					INSERT INTO document_revision (id, tenant_id, document_id, version_number, body, content_hash, published_at, recorded_at)
					SELECT ${revId}::uuid, inserted.tenant_id, inserted.id, 1, ${body}, ${hash}, clock_timestamp(), clock_timestamp()
					FROM inserted
					RETURNING id
				),
				aud AS (
					INSERT INTO audit_event (
						tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, request_key, after_value, metadata
					)
					SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, 'documents.created_from_template', 'create', inserted.id,
						clock_timestamp(), clock_timestamp(), 'document:' || inserted.id::text || ':1', ${input.requestKey},
						jsonb_build_object('template', ${template.id}::text), '{}'::jsonb
					FROM inserted
					RETURNING id
				)
				SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM inserted) AS id, (SELECT revision FROM inserted) AS revision`,
			);
		} catch (error) {
			if (postgresCode(error) !== "23505") throw error;
			const [raced] = await rowsOf<{ prior: string | null }>(db, sql`SELECT ${prior} AS prior`);
			return replay(raced?.prior);
		}
		const row = found[0];
		if (!row?.ok || !row.id || !row.revision) deny("unavailable");
		return ownedFrom(
			{
				id: row.id,
				kind: "native",
				title: template.title,
				body,
				revision: row.revision,
				content_hash: hash,
				archived: false,
				copied_from_revision_id: null,
				copied_from_hash: null,
				revision_id: revId,
			},
			scope.tenantId,
		);
	});
}

type ImportLink = { objectId: string; format: "text" | "docx"; hash: string; requestKey: string };

async function createNative(
	db: Database | Transaction,
	scope: Scope,
	title: string,
	body: string,
	hash: string,
	imported: ImportLink | null = null,
) {
	const docId = randomUUID();
	const revId = randomUUID();
	const action = imported ? "documents.imported" : "documents.saved";
	const found = await rowsOf<{ ok: boolean; id: string | null; revision: string | null }>(
		db,
		sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
		inserted AS (
			INSERT INTO document (id, tenant_id, kind, title, current_revision_id, revision)
			SELECT ${docId}::uuid, ${scope.tenantId}::uuid, 'native', ${title}, ${revId}::uuid, 1
			FROM gate WHERE ok
			RETURNING id, tenant_id, revision::text AS revision
		),
		added AS (
			INSERT INTO document_revision (
				id, tenant_id, document_id, version_number, body, content_hash, import_object_id, import_format, import_state,
				published_at, recorded_at
			)
			SELECT ${revId}::uuid, inserted.tenant_id, inserted.id, 1, ${body}, ${hash},
				${imported?.objectId ?? null}::uuid, ${imported?.format ?? null},
				CASE WHEN ${imported ? "ready" : null}::text IS NULL THEN NULL ELSE 'ready' END,
				clock_timestamp(), clock_timestamp()
			FROM inserted
			RETURNING id
		),
		aud AS (
			INSERT INTO audit_event (
				tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, request_key, after_value, metadata
			)
			SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, ${action}, 'create', inserted.id,
				clock_timestamp(), clock_timestamp(), 'document:' || inserted.id::text || ':' || inserted.revision,
				${imported?.requestKey ?? null}, CASE WHEN ${imported?.requestKey ?? null}::text IS NULL THEN NULL ELSE jsonb_build_object('hash', ${hash}::text) END,
				'{}'::jsonb
			FROM inserted
			RETURNING id
		)
		SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM inserted) AS id, (SELECT revision FROM inserted) AS revision,
			(SELECT count(*) FROM added) AS written, (SELECT count(*) FROM aud) AS audited`,
	);
	const row = found[0];
	if (!row?.ok || !row.id || !row.revision) deny("unavailable");
	return ownedFrom(
		{
			id: row.id,
			kind: "native",
			title,
			body,
			revision: row.revision,
			content_hash: hash,
			archived: false,
			copied_from_revision_id: null,
			copied_from_hash: null,
			revision_id: revId,
		},
		scope.tenantId,
	);
}

async function appendNative(
	db: Database | Transaction,
	scope: Scope,
	documentId: string,
	expected: string,
	title: string,
	body: string,
	hash: string,
	imported: ImportLink | null,
) {
	const revId = randomUUID();
	const action = imported ? "documents.imported" : "documents.saved";
	let found: Array<
		OwnedRow & {
			ok: boolean;
			found: string | null;
			prior_revision: string | null;
			stored: string | null;
			next_revision: string | null;
		}
	>;
	try {
		found = await rowsOf<
			OwnedRow & {
				ok: boolean;
				found: string | null;
				prior_revision: string | null;
				stored: string | null;
				next_revision: string | null;
			}
		>(
			db,
			sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
		existing AS (
			SELECT d.id, d.tenant_id, d.kind, d.title, d.revision::text AS revision, d.archived_at,
				d.copied_from_revision_id, d.copied_from_hash, r.body, r.content_hash
			FROM document d
			JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
			JOIN gate ON gate.ok
			WHERE d.id = ${documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid AND d.kind IN ('native', 'core_values')
		),
		updated AS (
			UPDATE document SET current_revision_id = ${revId}::uuid, title = ${title}, revision = document.revision + 1
			FROM existing
			WHERE document.id = existing.id AND existing.revision = ${expected}
				AND document.archived_at IS NULL AND document.revision::text = existing.revision
			RETURNING document.id, document.tenant_id, document.kind, document.title, document.revision::text AS revision,
				document.copied_from_revision_id, document.copied_from_hash
		),
		added AS (
			INSERT INTO document_revision (
				id, tenant_id, document_id, version_number, body, content_hash, import_object_id, import_format, import_state,
				published_at, recorded_at
			)
			SELECT ${revId}::uuid, updated.tenant_id, updated.id,
				(SELECT coalesce(max(version_number), 0) + 1 FROM document_revision prior WHERE prior.document_id = updated.id),
				${body}, ${hash}, ${imported?.objectId ?? null}::uuid, ${imported?.format ?? null},
				CASE WHEN ${imported ? "ready" : null}::text IS NULL THEN NULL ELSE 'ready' END,
				clock_timestamp(), clock_timestamp()
			FROM updated
			RETURNING id
		),
		aud AS (
			INSERT INTO audit_event (
				tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, request_key, after_value,
				after_revision, metadata
			)
			SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid, ${action}, 'edit', updated.id,
				clock_timestamp(), clock_timestamp(), 'document:' || updated.id::text || ':' || updated.revision,
				${imported?.requestKey ?? null}, CASE WHEN ${imported?.requestKey ?? null}::text IS NULL THEN NULL ELSE jsonb_build_object('hash', ${hash}::text) END,
				updated.revision::bigint, '{}'::jsonb
			FROM updated
			RETURNING id
		)
		SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM existing) AS found, (SELECT revision FROM existing) AS prior_revision,
			(SELECT id FROM updated) AS stored, (SELECT revision FROM updated) AS next_revision,
			(SELECT kind FROM existing) AS kind, (SELECT title FROM existing) AS title, (SELECT body FROM existing) AS body,
			(SELECT content_hash FROM existing) AS content_hash, (SELECT archived_at IS NOT NULL FROM existing) AS archived,
			(SELECT copied_from_revision_id FROM existing) AS copied_from_revision_id,
			(SELECT copied_from_hash FROM existing) AS copied_from_hash,
			(SELECT count(*) FROM aud) AS audited`,
		);
	} catch (error) {
		if (postgresCode(error) === "23505") deny("conflict");
		throw error;
	}
	const row = found[0];
	if (!row?.ok) deny("unavailable");
	if (!row.found || !row.prior_revision) deny("unavailable");
	if (!sameRevision(row.prior_revision, expected)) deny("conflict");
	if (row.archived) deny("unavailable");
	if (!row.stored || !row.next_revision) deny("conflict");
	return ownedFrom(
		{
			id: row.stored,
			kind: row.kind,
			title,
			body,
			revision: row.next_revision,
			content_hash: hash,
			archived: false,
			copied_from_revision_id: row.copied_from_revision_id,
			copied_from_hash: row.copied_from_hash,
			revision_id: revId,
		},
		scope.tenantId,
	);
}

const designationReplay = (
	scope: Scope,
	expected: string,
) => sql`(SELECT x.kind = 'core_values' AND x.revision <> ${expected}
	AND EXISTS (SELECT FROM audit_event e WHERE e.tenant_id = ${scope.tenantId}::uuid
		AND e.actor_id = ${scope.accountId}::uuid AND e.action = 'documents.designated' AND e.subject_id = x.id
		AND e.after_revision::text = x.revision AND e.after_revision = ${expected}::bigint + 1) FROM existing x)`;

async function mutateOwned(
	db: Database | Transaction,
	scope: Scope,
	documentId: string,
	expected: string,
	action: "archive" | "designate",
) {
	const found = await rowsOf<
		OwnedRow & {
			ok: boolean;
			found: string | null;
			prior_revision: string | null;
			stored: string | null;
			next_revision: string | null;
			eligible: boolean | null;
			prior_kind: OwnedRow["kind"] | null;
			retried: boolean | null;
		}
	>(
		db,
		sql`WITH gate AS (SELECT ${gateSql(scope, true)} AS ok),
		existing AS (
			SELECT d.id, d.tenant_id, d.kind, d.title, d.revision::text AS revision, d.archived_at,
				d.copied_from_revision_id, d.copied_from_hash, r.body, r.content_hash, r.import_state, r.id AS revision_id
			FROM document d
			JOIN document_revision r ON r.id = d.current_revision_id AND r.tenant_id = d.tenant_id
			JOIN gate ON gate.ok
			WHERE d.id = ${documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid AND d.kind NOT IN ('church_document', 'church_template', 'church_file')
		),
		updated AS (
			UPDATE document SET
				archived_at = CASE WHEN ${action} = 'archive' THEN clock_timestamp() ELSE document.archived_at END,
				kind = CASE WHEN ${action} = 'designate' THEN 'core_values' ELSE document.kind END,
				revision = document.revision + 1
			FROM existing
			WHERE document.id = existing.id AND document.archived_at IS NULL AND existing.revision = ${expected}
				AND document.revision::text = existing.revision
				AND (${action} <> 'designate' OR (
					existing.kind = 'native' AND ${hasText(sql.raw("existing.body"))}
					AND (existing.import_state IS NULL OR existing.import_state = 'ready')
				))
			RETURNING document.id, document.revision::text AS revision, document.kind, document.archived_at
		),
		aud AS (
			INSERT INTO audit_event (
				tenant_id, actor_id, action, kind, subject_id, occurred_at, recorded_at, event_key, after_revision, metadata
			)
			SELECT ${scope.tenantId}::uuid, ${scope.accountId}::uuid,
				CASE WHEN ${action} = 'archive' THEN 'documents.archived' ELSE 'documents.designated' END,
				CASE WHEN ${action} = 'archive' THEN 'archive' ELSE 'edit' END,
				updated.id, clock_timestamp(), clock_timestamp(), ${action} || ':' || updated.id::text || ':' || updated.revision,
				updated.revision::bigint, '{}'::jsonb
			FROM updated
			RETURNING id
		)
		SELECT (SELECT ok FROM gate) AS ok, (SELECT id FROM existing) AS found, (SELECT revision FROM existing) AS prior_revision,
			(SELECT kind FROM existing) AS prior_kind, (SELECT title FROM existing) AS title, (SELECT body FROM existing) AS body,
			(SELECT content_hash FROM existing) AS content_hash, (SELECT revision_id FROM existing) AS revision_id,
			(SELECT archived_at IS NOT NULL FROM existing) AS archived,
			(SELECT ${hasText(sql.raw("body"))} AND (import_state IS NULL OR import_state = 'ready') FROM existing) AS eligible,
			(SELECT copied_from_revision_id FROM existing) AS copied_from_revision_id,
			(SELECT copied_from_hash FROM existing) AS copied_from_hash,
			(SELECT id FROM updated) AS stored, (SELECT revision FROM updated) AS next_revision,
			(SELECT kind FROM updated) AS kind, (SELECT archived_at IS NOT NULL FROM updated) AS next_archived,
			(SELECT count(*) FROM aud) AS audited,
			${action === "designate" ? designationReplay(scope, expected) : sql`false`} AS retried`,
	);
	const row = found[0];
	if (!row?.ok || !row.found || !row.prior_revision) return "deny" as const;
	if (!sameRevision(row.prior_revision, expected) && !row.retried) return "conflict" as const;
	if (action === "archive" && row.archived)
		return ownedFrom(
			{ ...row, id: row.found, kind: row.prior_kind ?? row.kind, revision: row.prior_revision },
			scope.tenantId,
		);
	if (action === "designate" && row.prior_kind === "core_values" && row.eligible && !row.archived)
		return ownedFrom({ ...row, id: row.found, kind: "core_values", revision: row.prior_revision }, scope.tenantId);
	if (!row.stored || !row.next_revision) {
		const allowed = !row.archived && (action === "archive" || (row.prior_kind === "native" && row.eligible));
		return allowed ? ("conflict" as const) : ("deny" as const);
	}
	return ownedFrom(
		{
			...row,
			id: row.stored,
			kind: action === "designate" ? "core_values" : (row.prior_kind ?? row.kind),
			revision: row.next_revision,
			archived: action === "archive",
		},
		scope.tenantId,
	);
}

type Reply<T> = Promise<c.DocumentsReply<T>>;
type GeneratedDocument = z.infer<typeof c.generatedDocument>;
type GeneratedHistory = z.infer<typeof c.generatedHistory>;
type OwnedDocument = z.infer<typeof c.ownedDocument>;

function historyList(
	db: Database | Transaction,
	authority: RequestActor,
	raw: { documentId: string },
): Reply<c.ChurchRevisionList>;
function historyList(db: Database | Transaction, authority: RequestActor, raw: unknown): Reply<GeneratedHistory>;
function historyList(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	if (typeof raw === "object" && raw !== null && "documentId" in raw)
		return churchWriter["history.list.church"](db, authority, raw);
	return generatedWriter["history.list"](db, authority, raw);
}
function historyGet(
	db: Database | Transaction,
	authority: RequestActor,
	raw: { documentId: string; revision: number },
): Reply<c.ChurchRevision>;
function historyGet(db: Database | Transaction, authority: RequestActor, raw: unknown): Reply<GeneratedDocument>;
function historyGet(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	if (typeof raw === "object" && raw !== null && "revision" in raw)
		return churchWriter["history.get.church"](db, authority, raw);
	return generatedWriter["history.get"](db, authority, raw);
}

function saveNative(
	db: Database | Transaction,
	authority: RequestActor,
	raw: z.input<typeof c.saveChurchRequest>,
): Reply<c.ChurchDocument>;
function saveNative(db: Database | Transaction, authority: RequestActor, raw: unknown): Reply<OwnedDocument>;
function saveNative(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	if (typeof raw === "object" && raw !== null && !("title" in raw))
		return settle(() => churchWriter.saveChurch(db, authority, parse(c.saveChurchRequest, raw)));
	return generatedWriter.saveNative(db, authority, raw);
}

function mine(own: ReturnType<typeof ownedOperations>) {
	return {
		listMine: own.listOwned,
		readMine: own.read,
		saveMine: own.saveNative,
		archiveMine: own.archive,
		designateMine: own.designateCoreValues,
		importMine: own.importTextOrWord,
	};
}

export const documentsWriter = {
	...generatedWriter,
	...mine(ownedOperations(ownScope, ownScope)),
	createMineFromTemplate: createOwnFromTemplate,
	saveNative,
	"history.list": historyList,
	"history.get": historyGet,
};
