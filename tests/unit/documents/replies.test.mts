import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { lost } from "../../../packages/contracts/src/common/index.ts";
import {
	IMPORT_TOO_LARGE,
	ownedDocument,
	previewResult,
	savedExport,
} from "../../../packages/contracts/src/documents/index.ts";
import { EXPORT_MESSAGES } from "../../../apps/web/src/features/documents/church/refusal.ts";
import { importWritten, requestExport } from "../../../apps/web/src/features/documents/fetch.ts";
import { writtenView } from "../../../apps/web/src/features/documents/model.ts";
import { sharedPreview } from "../../../apps/web/src/features/documents/preview-client.ts";
import type { PreviewOutcome } from "../../../apps/web/src/features/documents/server.ts";

const ID = "8d0f5f0e-3f43-4c43-9f0b-4d3f6c2f6a11";
const OTHER = "1f6b0c1e-8a52-4d0e-9a35-2b7c4e1f0d22";
const sent: { url: string; method: string }[] = [];
function serve(body: string, status = 200) {
	globalThis.fetch = (async (url: string, init?: RequestInit) => {
		sent.push({ url, method: init?.method ?? "GET" });
		return new Response(body, { status });
	}) as typeof fetch;
}

const previewed = previewResult.parse({
	templateId: "vision-card",
	templateVersion: "a".repeat(64),
	plantId: ID,
	format: "pdf",
	fields: [
		{ key: "church_name", label: "Church name", required: true, value: "Grace Church", source: "church_name" },
		{ key: "tagline", label: "Tagline", required: false, value: "Join us", source: "override" },
		{ key: "launch_date", label: "Launch date", required: false, value: null, source: "absent" },
	],
	missing: [],
	sources: ["Church profile"],
	complete: true,
	brandKit: true,
	artifact: "JVBERi0xLjQK",
	digest: "b".repeat(64),
	engineVersion: "c".repeat(64),
});
const previewOk = {
	status: "ok",
	value: {
		templateId: previewed.templateId,
		format: previewed.format,
		fields: previewed.fields,
		missing: previewed.missing,
		complete: previewed.complete,
		artifact: previewed.artifact,
		brandKit: previewed.brandKit,
	},
} satisfies PreviewOutcome;
const previewRefused = { status: "refused", code: "invalid_input", path: "overrides" } satisfies PreviewOutcome;
const previewDenied = { status: "refused", code: "access_denied" } satisfies PreviewOutcome;

const saved = {
	status: "saved",
	saved: savedExport.parse({
		id: OTHER,
		documentId: ID,
		revision: 3,
		format: "docx",
		generatedAt: "2026-11-30T15:04:05.000Z",
		creatorName: "Ana Ruiz",
		digest: "d".repeat(64),
		byteCount: 2048,
		downloadName: "vision-card.docx",
	}),
};
const exportRefused = { status: "refused", message: EXPORT_MESSAGES.exports_paused };

const imported = {
	status: "ok",
	value: writtenView(
		ownedDocument.parse({
			id: ID,
			tenantId: OTHER,
			kind: "native",
			title: "Welcome letter",
			body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hello" }] }] },
			textRevision: false,
			revision: "2",
			revisionId: OTHER,
			contentHash: "e".repeat(64),
			archived: false,
			copiedFromRevisionId: null,
			copiedFromHash: null,
		}),
	),
};
const importTooLarge = { status: "refused", code: "invalid_input", problem: IMPORT_TOO_LARGE };
const importDenied = { status: "refused", code: "access_denied" };

let keys = 0;
const preview = () => sharedPreview(`key-${++keys}`, "vision-card", "pdf", { tagline: "Join us" });
const file = () => new File(["Hello"], "letter.txt", { type: "text/plain" });

type Case = { name: string; run: () => Promise<unknown>; route: string; valid: unknown[]; wrong: unknown };
const CASES: Case[] = [
	{
		name: "the document preview",
		run: preview,
		route: "POST /documents/preview",
		valid: [previewOk, previewRefused, previewDenied],
		wrong: { ...previewOk, value: { ...previewOk.value, fields: "Grace Church" } },
	},
	{
		name: "a church document export",
		run: () => requestExport(ID, { revision: "3", format: "docx", requestKey: "export-1" }),
		route: `POST /documents/church/${ID}/exports`,
		valid: [saved, exportRefused],
		wrong: { status: "saved", saved: { ...saved.saved, byteCount: "2048" } },
	},
	{
		name: "a written document import",
		run: () => importWritten(file(), { title: "Welcome letter", format: "txt", requestKey: "import-1" }),
		route: "POST /documents/written/import?title=Welcome+letter&format=txt&requestKey=import-1",
		valid: [imported, importTooLarge, importDenied],
		wrong: { ...importDenied, code: "gone" },
	},
];

for (const c of CASES) {
	test(`${c.name} answers each body its route sends with that body, as on main`, async () => {
		for (const body of c.valid) {
			sent.length = 0;
			serve(JSON.stringify(body));
			assert.deepEqual(await c.run(), body);
			assert.deepEqual(
				sent.map((s) => `${s.method} ${s.url}`),
				[c.route],
			);
		}
	});

	test(`${c.name} answers lost for a body that is not JSON, of the wrong shape or the route's own lost`, async () => {
		for (const body of ["<html>Bad gateway</html>", "", JSON.stringify(c.wrong), "{}", JSON.stringify(lost)]) {
			serve(body);
			assert.deepEqual(await c.run(), lost, body);
		}
	});
}

test("a preview body of the wrong shape is not kept, so the next ask posts again", async () => {
	sent.length = 0;
	serve(JSON.stringify({ ...previewOk, value: { ...previewOk.value, brandKit: "yes" } }));
	assert.deepEqual(await sharedPreview("wrong-kept", "vision-card", "pdf", {}), lost);
	serve(JSON.stringify(previewOk));
	assert.deepEqual(await sharedPreview("wrong-kept", "vision-card", "pdf", {}), previewOk);
	assert.equal(sent.length, 2);
});
