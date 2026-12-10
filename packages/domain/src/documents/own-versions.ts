import * as c from "@everyfield/contracts/documents";
import type { Database } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { deny, parse, settle } from "./access.ts";
import { NEUTRAL_EXPORT_THEME } from "./church-theme.ts";
import { renderDocFile } from "./doc-render.ts";
import { RenderFailed } from "./render.ts";
import { MEDIA, gateSql, iso, ownScope, rowsOf } from "./scope.ts";

const PAGE_MARGIN = { top: 54, right: 66, bottom: 54, left: 66 };
const NAME_BYTES_MAX = 180;

const plain = (text: string) => text.replace(/\s+/gu, " ").trim().toLocaleLowerCase("en-US");

function showsTitle(body: c.DocNode, title: string) {
	return (body.content ?? []).some(
		(node) =>
			node.type === "heading" &&
			node.attrs?.level === 1 &&
			plain(c.nativeText({ type: "doc", content: [node] })) === plain(title),
	);
}

export function printedOwn(id: string, version: number, title: string, body: c.DocNode): c.DocDocument {
	const heading: c.BlockNode = { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: title }] };
	return {
		format: "everyfield.doc/1",
		kind: "document",
		id,
		version,
		title,
		class: "operational",
		exports: ["pdf", "docx"],
		fields: [],
		origin: null,
		page: { size: "letter", orientation: "portrait", margin: PAGE_MARGIN },
		body: showsTitle(body, title) ? body : { ...body, content: [heading, ...(body.content ?? [])] },
	};
}

export function ownFileName(title: string, format: "pdf" | "docx", earlier: number | null) {
	const safe = title
		.replace(/[\p{Cc}\p{Bidi_Control}\\/:*?"<>|]+/gu, " ")
		.replace(/\s+/gu, " ")
		.replace(/^[. ]+|[. ]+$/g, "");
	let name = "";
	for (const { segment } of new Intl.Segmenter("en-US").segment(safe)) {
		if (Buffer.byteLength(name + segment) > NAME_BYTES_MAX) break;
		name += segment;
	}
	return `${name.trim() || "Document"}${earlier === null ? "" : ` (version ${earlier})`}.${format}`;
}

async function readVersion(db: Database, authority: RequestActor, documentId: string, version: number | undefined) {
	const scope = ownScope(authority);
	if (!scope) deny("unavailable");
	const found = await rowsOf<{
		ok: boolean;
		id: string | null;
		title: string;
		version_number: number | null;
		recorded_at: Date | string;
		body: string | null;
		current: boolean;
	}>(
		db,
		sql`SELECT g.ok, d.id, d.title, r.version_number, r.recorded_at, r.body, r.id = d.current_revision_id AS current
		FROM (SELECT ${gateSql(scope, false)} AS ok) g
		LEFT JOIN document d ON g.ok AND d.id = ${documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid
			AND d.kind IN ('native', 'core_values')
		LEFT JOIN document_revision r ON r.document_id = d.id AND r.tenant_id = d.tenant_id
			AND ${version === undefined ? sql`r.id = d.current_revision_id` : sql`r.version_number = ${version}`}`,
	);
	const row = found[0];
	if (!row?.ok || !row.id || row.version_number === null || row.body === null) deny("unavailable");
	const stored = c.readNative(row.body);
	return c.ownedVersion.parse({
		documentId: row.id,
		title: row.title,
		number: row.version_number,
		recordedAt: iso(row.recorded_at),
		current: row.current,
		body: stored.body,
		textRevision: stored.text,
	});
}

export const ownVersions = {
	async listMineVersions(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.ownedDocumentRequest, raw);
			const scope = ownScope(authority);
			if (!scope) deny("unavailable");
			const found = await rowsOf<{
				ok: boolean;
				current: number | null;
				version_number: number | null;
				recorded_at: Date | string;
			}>(
				db,
				sql`SELECT g.ok, cr.version_number AS current, r.version_number, r.recorded_at
				FROM (SELECT ${gateSql(scope, false)} AS ok) g
				LEFT JOIN document d ON g.ok AND d.id = ${input.documentId}::uuid AND d.tenant_id = ${scope.tenantId}::uuid
					AND d.kind IN ('native', 'core_values')
				LEFT JOIN document_revision cr ON cr.id = d.current_revision_id AND cr.tenant_id = d.tenant_id
				LEFT JOIN document_revision r ON cr.id IS NOT NULL AND r.document_id = d.id AND r.tenant_id = d.tenant_id
				ORDER BY r.version_number DESC
				LIMIT ${c.OWNED_VERSION_LIST_MAX + 1}`,
			);
			if (!found[0]?.ok || found[0].current === null) deny("unavailable");
			return c.ownedVersionList.parse({
				documentId: input.documentId,
				current: found[0].current,
				truncated: found.length > c.OWNED_VERSION_LIST_MAX,
				versions: found
					.slice(0, c.OWNED_VERSION_LIST_MAX)
					.map((row) => ({ number: row.version_number, recordedAt: iso(row.recorded_at) })),
			});
		});
	},

	async readMineVersion(db: Database, authority: RequestActor, raw: unknown) {
		return settle(() => {
			const input = parse(c.ownedVersionRequest, raw);
			return readVersion(db, authority, input.documentId, input.version);
		});
	},

	async readMineFile(db: Database, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.ownedFileRequest, raw);
			const saved = await readVersion(db, authority, input.documentId, input.version);
			const doc = printedOwn(saved.documentId, saved.number, saved.title, saved.body);
			try {
				const bytes = await renderDocFile(doc, input.format, NEUTRAL_EXPORT_THEME, new Date(saved.recordedAt));
				return c.ownedFile.parse({
					documentId: saved.documentId,
					version: saved.number,
					format: input.format,
					mediaType: MEDIA[input.format],
					downloadName: ownFileName(saved.title, input.format, saved.current ? null : saved.number),
					bytes: bytes.toString("base64"),
				});
			} catch (error) {
				if (error instanceof RenderFailed) deny("render_failed");
				throw error;
			}
		});
	},
};
