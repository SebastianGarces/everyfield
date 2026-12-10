import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { nativeFromText } from "../../../packages/contracts/src/documents/index.ts";
import {
	documentsReader,
	documentsWriter as docs,
	readMinistryDocuments,
} from "../../../packages/domain/src/documents/index.ts";
import { templateFill } from "../../../packages/domain/src/documents/template-fill.ts";
import { casesFor, seedStorage, stubStorage, tenancyCase, type Tenancy, type TenancyOwner } from "./tenancy-case.mts";

const seeding = seedStorage("tenancy-seed");
const PDF = Buffer.from("%PDF-1.7 church A lease");
const uploading = stubStorage("tenancy-seed", (operation) =>
	operation === "GetBucketAclCommand"
		? { Grants: [{ Grantee: { ID: "private-owner" }, Permission: "FULL_CONTROL" }] }
		: {
				ContentLength: PDF.length,
				ContentType: "application/pdf",
				Body: { transformToByteArray: async () => PDF },
			},
);
const POLICY = "conflict-of-interest-policy";
const AGENDA = "vision-meeting-agenda";

export async function seedDocuments(t: Tenancy) {
	const { a, MARK, key, ok } = t;
	const owner = t.ownerA.actor;
	const db = t.f.db;
	const church = ok(await docs.createFromTemplate(db, owner, { templateId: POLICY, requestKey: key() }));
	a.churchDoc = church.id;
	const saved = ok(
		await docs.saveNative(db, owner, {
			documentId: church.id,
			expectedRevision: church.revision,
			body: { ...church.body, title: `${MARK} policy` },
		}),
	);
	a.exportKey = key();
	a.export = ok(
		await docs.exportNative(
			db,
			owner,
			{ documentId: church.id, revision: 2, format: "pdf", requestKey: a.exportKey },
			seeding,
		),
	).id;
	const gone = ok(await docs.createFromTemplate(db, owner, { templateId: POLICY, requestKey: key() }));
	a.deletedDoc = gone.id;
	a.deletedExport = ok(
		await docs.exportNative(db, owner, { documentId: gone.id, revision: 1, format: "pdf", requestKey: key() }, seeding),
	).id;
	ok(await docs.deleteChurch(db, owner, { documentId: gone.id, expectedRevision: gone.revision }));
	const shelved = ok(await docs.createFromTemplate(db, owner, { templateId: POLICY, requestKey: key() }));
	ok(await docs.archiveChurch(db, owner, { documentId: shelved.id, expectedRevision: shelved.revision }));
	ok(
		await docs.saveChurchTemplate(db, owner, {
			documentId: church.id,
			revision: Number(saved.revision),
			name: `${MARK} template`,
			requestKey: key(),
		}),
	);
	const signed = ok(
		await docs.signChurchUpload(db, owner, { fileName: "lease.pdf", byteLength: PDF.length }, uploading),
	);
	a.upload = ok(
		await docs.saveChurchUpload(
			db,
			owner,
			{ uploadId: signed.uploadId, title: `${MARK} lease`, requestKey: key() },
			uploading,
		),
	).documentId;
	const values = ok(
		await docs.saveNative(db, owner, {
			title: `${MARK} core values`,
			body: nativeFromText(`${MARK} we love our city`),
			expectedRevision: "0",
		}),
	);
	a.native = ok(
		await docs.designateCoreValues(db, owner, { documentId: values.id, expectedRevision: values.revision }),
	).id;
	a.generated = ok(
		await docs.generate(db, owner, { templateId: "commitment-card", format: "pdf", requestKey: key() }, seeding),
	).id;
	await t.f.admin.execute(sql`UPDATE seat SET ended_at = clock_timestamp() WHERE account_id = ${t.ownerA.id}`);
	a.personalDoc = ok(
		await docs.saveNative(db, await t.f.actor(t.ownerA.session), {
			title: `${MARK} personal plan`,
			body: nativeFromText(`${MARK} my own notes`),
			expectedRevision: "0",
		}),
	).id;
	await t.f.admin.execute(sql`UPDATE seat SET ended_at = NULL WHERE account_id = ${t.ownerA.id}`);
}

export function documentsCases(t: Tenancy, who: TenancyOwner) {
	const { a, storage } = t;
	const db = t.f.db;
	const r = casesFor("documents:documentsReader.");
	const w = casesFor("documents:documentsWriter.");
	const unavailable = { refused: "unavailable" };
	const gone = (...ids: string[]) => ({ ...unavailable, echo: ids });
	const doc = { documentId: a.churchDoc };
	const agenda = { templateId: AGENDA, format: "pdf", meetingId: a.vision };
	const listed = (value: { templateCount: number }) => assert.ok(value.templateCount > 0);
	const library = { check: listed, control: listed };
	const exports = async () =>
		(
			await t.rows<{ n: number }>(
				sql`SELECT count(*)::int AS n FROM generated_document WHERE tenant_id = ${t.plantA.id}`,
			)
		)[0]!.n;
	return [
		r("templates.list", () => documentsReader["templates.list"](db, who.actor, {}), library),
		r("templates.get", () => documentsReader["templates.get"](db, who.actor, { templateId: AGENDA }), {
			check: (value) => assert.equal(value.id, AGENDA),
			control: (value) => assert.equal(value.id, AGENDA),
		}),
		r("templates.contextual", () => documentsReader["templates.contextual"](db, who.actor, { meetingId: a.vision }), {
			partial: { templateCount: 0, formatCount: 0, templates: [] },
			control: (value) =>
				assert.deepEqual(
					value.templates.map((x) => x.id),
					[AGENDA],
				),
		}),
		tenancyCase("documents:readMinistryDocuments", () => readMinistryDocuments(db, who.actor, a.ministry), {
			value: { templates: [], documents: [] },
			control: (value) =>
				assert.deepEqual(
					value.templates.map((x) => x.id),
					["launch-sunday-checklists"],
				),
		}),
		r("resolveContext", () => documentsReader.resolveContext(db, who.actor, agenda), {
			refused: "invalid_subject",
		}),
		r("preview", () => documentsReader.preview(db, who.actor, agenda), { refused: "invalid_subject" }),
		r("printAgenda", () => documentsReader.printAgenda(db, who.actor, { meetingId: a.vision }), {
			refused: "invalid_subject",
			control: (value) => assert.deepEqual([value.templateId, value.artifact.length > 0], [AGENDA, true]),
		}),
		r("meetingChoices", () => documentsReader.meetingChoices(db, who.actor, { templateId: AGENDA }), {
			check: (value) =>
				assert.equal(
					value.meetings.some((m) => m.id === a.vision),
					false,
				),
			control: (value) => assert.ok(value.meetings.some((m) => m.id === a.vision)),
		}),

		w("download", () => docs.download(db, who.actor, { documentId: a.generated }, storage), {
			refused: "unavailable",
			control: null,
		}),
		w(
			"exportNative",
			async () => {
				const before = await exports();
				const reply = await docs.exportNative(
					db,
					who.actor,
					{ documentId: a.churchDoc, revision: 2, format: "pdf", requestKey: a.exportKey },
					storage,
				);
				assert.equal(await exports(), before, "exportNative saved a generated document in church A");
				return reply;
			},
			gone(a.churchDoc),
		),
		w("getAuthorized", () => docs.getAuthorized(db, who.actor, { documentId: a.native }), gone(a.native)),
		w("read", () => docs.read(db, who.actor, { documentId: a.native }), gone(a.native)),
		w("history.list", () => docs["history.list"](db, who.actor, {}), { value: { entries: [] } }),
		w("history.get", () => docs["history.get"](db, who.actor, { ...doc, revision: 1 }), gone(a.churchDoc)),
		w("listChurch", () => docs.listChurch(db, who.actor, {}), { value: { documents: [], uploads: [], templates: [] } }),
		w("listArchivedChurch", () => docs.listArchivedChurch(db, who.actor, {}), {
			value: { documents: [], uploads: [] },
		}),
		w("listCopySources", () => docs.listCopySources(db, who.actor, {}), { value: { documents: [] } }),
		w("listExports", () => docs.listExports(db, who.actor, doc), gone(a.churchDoc)),
		w("listOwned", () => docs.listOwned(db, who.actor, {}), { value: { documents: [] } }),
		w("listMine", () => docs.listMine(db, who.actor, {}), { value: { documents: [] } }),
		w("readMine", () => docs.readMine(db, who.actor, { documentId: a.personalDoc }), gone(a.personalDoc)),
		w("listMineVersions", () => docs.listMineVersions(db, who.actor, { documentId: a.personalDoc }), {
			...gone(a.personalDoc),
			control: (value) => assert.equal(value.versions.length, 1),
		}),
		w(
			"readMineVersion",
			() => docs.readMineVersion(db, who.actor, { documentId: a.personalDoc, version: 1 }),
			gone(a.personalDoc),
		),
		w(
			"readMineFile",
			() => docs.readMineFile(db, who.actor, { documentId: a.personalDoc, format: "pdf" }),
			gone(a.personalDoc),
		),
		w("readChurch", () => docs.readChurch(db, who.actor, doc), gone(a.churchDoc)),
		w("readChurchUpload", () => docs.readChurchUpload(db, who.actor, { documentId: a.upload }), gone(a.upload)),
		w("downloadChurchUpload", () => docs.downloadChurchUpload(db, who.actor, { documentId: a.upload }, storage), {
			...gone(a.upload),
			control: (value) => assert.match(value.url, new RegExp(`/private/${t.plantA.id}/`)),
		}),
		w("readChurchFile", () => docs.readChurchFile(db, who.actor, { ...doc, format: "pdf" }, storage), {
			...gone(a.churchDoc),
			control: (value) => assert.deepEqual([value.revision, value.bytes.length > 0], [2, true]),
		}),
		w("readChurchForEdit", () => docs.readChurchForEdit(db, who.actor, doc), gone(a.churchDoc)),
		w("readCoreValuesEvidence", () => docs.readCoreValuesEvidence(db, who.actor, {}), {
			value: { documentId: null, text: null },
		}),
		w("readExportFile", () => docs.readExportFile(db, who.actor, { ...doc, exportId: a.export }, storage), {
			refused: "unavailable",
			control: null,
		}),
		w("readTemplateCompare", () => docs.readTemplateCompare(db, who.actor, doc), gone(a.churchDoc)),
		tenancyCase("documents/fill:templateFill", () => templateFill(db, who.actor, { templateId: POLICY }), {
			partial: { templateId: POLICY },
			check: (value) => assert.ok(value.fields.some((field) => field.value === "Synthetic plant")),
		}),
	];
}

export function deletedDocumentCases(t: Tenancy, who: TenancyOwner) {
	const { a, storage } = t;
	const db = t.f.db;
	const gone = { documentId: a.deletedDoc, exportId: a.deletedExport };
	const unknown = () => ({ documentId: randomUUID(), exportId: randomUUID() });
	const deletedCase = (
		name: string,
		run: (ids: typeof gone) => Promise<{ status: string; error?: { code?: string } }>,
	) => ({ name, deleted: () => run(gone), unknown: () => run(unknown()) });
	return [
		deletedCase("readExportFile", (ids) => docs.readExportFile(db, who.actor, ids, storage)),
		deletedCase("listExports", ({ documentId }) => docs.listExports(db, who.actor, { documentId })),
		deletedCase("readChurch", ({ documentId }) => docs.readChurch(db, who.actor, { documentId })),
	];
}
