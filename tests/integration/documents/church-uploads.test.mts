import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test, { after, beforeEach } from "node:test";
import { tenantId } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { documentsWriter, readMinistryDocuments } from "../../../packages/domain/src/documents/index.ts";
import { zip } from "../../../packages/domain/src/documents/zip.ts";
import { runDuePurges } from "../../../packages/domain/src/jobs/lifecycle-purge.ts";
import { deleteTenantObjects } from "../../../packages/db/src/schema/storage.ts";
import { runDueObjectCleanup } from "../../../packages/domain/src/jobs/object-cleanup.ts";
import { queueJobs } from "../../../packages/domain/src/jobs/queue.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { deletionOperations } from "../../../packages/domain/src/settings/index.ts";
import { fixture, ok, raced, refused, type Actor } from "../../support/fixture.mts";
import { freezeClock } from "../target/sql/knowledge/support.mts";
import { MemoryClient } from "./storage.mts";
import { present } from "./support.mts";

const database = await fixture({
	prefix: "chupload",
	plant: { name: "Harvest Point" },
	roles: { runtime: ["runtime"], cleanup: ["cleanup"] },
});
const { admin, schema } = database;
const { runtime: db, cleanup } = database.pools as Record<"runtime" | "cleanup", typeof database.admin>;
const { owner, admin: planterAdmin, member } = database.actors;
const other = await database.plant({ name: "Other Church" });
const stranger = await database.actor(other, "owner");
const seatless = await database.actor(null);
after(() => database.close());

class UploadClient extends MemoryClient {
	types = new Map<string, string>();
	down = false;
	override async send(command: { input?: { Key?: string; Body?: Uint8Array } }) {
		if (this.down) throw Object.assign(new Error("down"), { name: "TimeoutError" });
		const found = await super.send(command);
		return command.constructor.name === "GetObjectCommand"
			? { ...found, ContentType: this.types.get(String(command.input?.Key)) }
			: found;
	}
}
const client = new UploadClient();
const storage = { bucket: "synthetic-only", client };
beforeEach(() => {
	client.down = false;
});

const TYPES = (main: string, extra = "") =>
	Buffer.from(
		`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
		<Override PartName="/main.xml" ContentType="${main}"/>${extra}</Types>`,
	);
const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";
const SHEET = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml";
const office = (main: string, parts: { name: string; data: Uint8Array }[] = []) =>
	zip([{ name: "[Content_Types].xml", data: TYPES(main) }, { name: "main.xml", data: Buffer.from("<x/>") }, ...parts]);
const FILES = {
	"Lease agreement.pdf": Buffer.from("%PDF-1.7\nlease\n%%EOF"),
	"Volunteer handbook.docx": office(WORD),
	"Giving.xlsx": office(SHEET),
	"Building.jpeg": Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]),
	"Map.png": Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9]),
};
const PDF = FILES["Lease agreement.pdf"];

const authority = async (who: Actor) => {
	const actor = await RequestActor.resolve(db, who.session);
	assert.ok(actor instanceof RequestActor);
	return actor;
};
const sign = async (who: Actor, fileName: string, byteLength: number) =>
	documentsWriter.signChurchUpload(db, await authority(who), { fileName, byteLength }, storage);
const keyOf = (uploadId: string, plant = database.tenant.id) => `private/${plant}/${uploadId}`;
const put = (signed: { uploadId: string; headers: Record<string, string> }, bytes: Buffer) => {
	client.objects.set(keyOf(signed.uploadId), bytes);
	client.types.set(keyOf(signed.uploadId), present(signed.headers["content-type"]));
};
const sent = async (fileName: string, bytes: Buffer) => {
	const signed = ok(await sign(owner, fileName, bytes.length));
	put(signed, bytes);
	return signed.uploadId;
};
const save = async (who: Actor, input: { uploadId: string; title?: string; requestKey?: string }) =>
	documentsWriter.saveChurchUpload(
		db,
		await authority(who),
		{ title: "Lease", requestKey: randomUUID(), ...input },
		storage,
	);
const upload = async (fileName = "Lease agreement.pdf", title = "Lease", bytes: Buffer = PDF) =>
	ok(await save(owner, { uploadId: await sent(fileName, bytes), title })).documentId;
const read = async (who: Actor, documentId: string) =>
	documentsWriter.readChurchUpload(db, await authority(who), { documentId });
const download = async (who: Actor, documentId: string) =>
	documentsWriter.downloadChurchUpload(db, await authority(who), { documentId }, storage);
const library = async (who: Actor) => ok(await documentsWriter.listChurch(db, await authority(who), {}));
const archivedLibrary = async () =>
	ok(await documentsWriter.listArchivedChurch(db, await authority(owner), {})).uploads.map((file) => file.id);
const listed = async (who: Actor) => (await library(who)).uploads.map((file) => file.id);
const change = async (operation: "archiveChurch" | "deleteChurch", who: Actor, documentId: string) =>
	documentsWriter[operation](db, await authority(who), { documentId, expectedRevision: "1" });
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const bytesAt = (url: string) =>
	present(client.objects.get(decodeURIComponent(new URL(url).pathname).replace("/synthetic-only/", "")));
const counts = async () =>
	(
		await admin.execute(sql`SELECT (SELECT count(*)::int FROM document) AS documents,
			(SELECT count(*)::int FROM document_revision) AS revisions,
			(SELECT count(*)::int FROM audit_event WHERE action = 'documents.uploaded') AS audits`)
	).rows[0];
const objectOf = async (documentId: string) =>
	present(
		(
			await admin.execute<{ id: string | null }>(
				sql`SELECT import_object_id AS id FROM document_revision WHERE document_id = ${documentId}::uuid`,
			)
		).rows[0],
	).id;
const fileState = async (id: string) =>
	(await admin.execute<{ state: string }>(sql`SELECT state FROM file_object WHERE id = ${id}::uuid`)).rows[0]?.state;

test("AC:DOC-016 an Owner or Admin uploads each accepted type, and every seat downloads the same bytes under the document's name", async () => {
	const endings = ["pdf", "docx", "xlsx", "jpg", "png"];
	for (const [index, [fileName, bytes]] of Object.entries(FILES).entries()) {
		const who = index % 2 ? planterAdmin : owner;
		const signed = ok(await sign(who, fileName, bytes.length));
		put(signed, bytes);
		const title = `Upload ${index}`;
		const { documentId } = ok(await save(who, { uploadId: signed.uploadId, title }));
		const row = present((await library(member)).uploads.find((file) => file.id === documentId));
		assert.deepEqual([row.title, row.type], [title, endings[index]]);
		for (const reader of [owner, planterAdmin, member]) {
			const record = ok(await read(reader, documentId));
			assert.deepEqual([record.title, record.byteCount, record.uploadedBy], [title, bytes.length, "Synthetic"]);
			const { url } = ok(await download(reader, documentId));
			assert.equal(sha256(bytesAt(url)), sha256(bytes));
			assert.match(
				new URL(url).searchParams.get("response-content-disposition") ?? "",
				new RegExp(`filename="${title}\\.${endings[index]}"`),
			);
		}
		const audit = await admin.execute(sql`SELECT action, actor_id::text AS actor FROM audit_event
			WHERE subject_id = ${documentId}::uuid`);
		assert.deepEqual(audit.rows, [{ action: "documents.uploaded", actor: who.id }]);
	}
});

test("AC:DOC-016 the browser sends the bytes straight to private storage, and the download name never doubles its extension", async () => {
	const signed = ok(await sign(owner, "Large.pdf", 10 * 1024 * 1024));
	const url = new URL(signed.url);
	assert.equal(url.host, "example.invalid");
	assert.ok(url.searchParams.get("X-Amz-SignedHeaders")?.split(";").includes("content-length"));
	const id = await upload("Lease.pdf", "Lease: 2026.pdf");
	const name = new URL(ok(await download(member, id)).url).searchParams.get("response-content-disposition");
	assert.match(name ?? "", /filename="Lease- 2026\.pdf"/);
});

test("AC:DOC-016 a file that is empty, too large, unsupported, with macros or not what its name says is refused, and nothing is added", async () => {
	const before = await counts();
	const problem = (result: Parameters<typeof refused>[0]) => refused(result, "invalid_input").details.issues[0].problem;
	for (const [name, size, says] of [
		["Empty.pdf", 0, /is empty/],
		["Large.pdf", 10 * 1024 * 1024 + 1, /over 10 MB/],
		["Notes.txt", 10, /cannot take this type/],
		["Old.doc", 10, /cannot take this type/],
		["Budget.xlsm", 10, /can run macros/],
	] as const) {
		const text = problem(await sign(owner, name, size));
		assert.match(text, says);
		assert.match(text, /PDF, Word \(\.docx\), Excel \(\.xlsx\), JPEG or PNG file up to 10 MB/);
	}
	const macroWord = "application/vnd.ms-word.document.macroEnabled.main+xml";
	for (const [name, bytes, says] of [
		["Lease.pdf", FILES["Map.png"], /not the type its name says/],
		["Map.png", PDF, /not the type its name says/],
		["Photo.jpg", PDF, /not the type its name says/],
		["Book.docx", FILES["Giving.xlsx"], /not the type its name says/],
		["Book.docx", zip([{ name: "readme.txt", data: PDF }]), /not the type its name says/],
		["Cut.docx", office(WORD).subarray(0, -30), /not the type its name says/],
		["Macro.docx", office(macroWord), /can run macros/],
		["Macro.xlsx", office(SHEET, [{ name: "xl/vbaProject.bin", data: PDF }]), /can run macros/],
	] as const) {
		assert.match(problem(await save(owner, { uploadId: await sent(name, bytes) })), says, name);
	}
	assert.deepEqual(await counts(), before);
});

test("AC:DOC-016 an upload that did not arrive or cannot be read saves nothing, and the same request saves one document", async () => {
	const before = present(await counts());
	const requestKey = randomUUID();
	const signed = ok(await sign(owner, "Lease.pdf", PDF.length));
	const input = { uploadId: signed.uploadId, requestKey };
	refused(await save(owner, input));
	refused(
		await documentsWriter.saveChurchUpload(db, await authority(owner), { title: "Lease", ...input }, null),
		"unavailable",
	);
	put(signed, PDF);
	client.down = true;
	refused(await save(owner, input));
	assert.deepEqual(await counts(), before);
	client.down = false;
	const pressed = () => save(owner, input);
	const lock = sql`SELECT FROM file_object WHERE id = ${signed.uploadId}::uuid FOR UPDATE`;
	const twice = (await raced(admin, db, lock, [pressed, pressed])).map(ok);
	const again = ok(await save(owner, { uploadId: await sent("Lease.pdf", PDF), requestKey }));
	assert.equal(new Set([...twice, again].map((saved) => saved.documentId)).size, 1);
	refused(await save(owner, { ...input, title: "Another name" }), "conflict");
	assert.deepEqual(await counts(), {
		documents: Number(before.documents) + 1,
		revisions: Number(before.revisions) + 1,
		audits: Number(before.audits) + 1,
	});
});

test("INV-tenancy: only an Owner or Admin of the church plant uploads, and another church plant cannot tell an upload from an unknown id", async () => {
	const uploadId = await sent("Lease.pdf", PDF);
	const before = await counts();
	for (const who of [member, seatless]) {
		refused(await sign(who, "Lease.pdf", PDF.length), "access_denied");
		refused(await save(who, { uploadId }), "access_denied");
	}
	refused(await save(stranger, { uploadId }));
	assert.deepEqual(await counts(), before);
	const { documentId } = ok(await save(owner, { uploadId }));
	const unknown = randomUUID();
	const asked = async (id: string) =>
		[
			await read(stranger, id),
			await download(stranger, id),
			await change("archiveChurch", stranger, id),
			await change("deleteChurch", stranger, id),
		].map((reply) => {
			const { correlationId: _, ...answer } = refused(reply);
			return answer;
		});
	assert.deepEqual(await asked(documentId), await asked(unknown));
	assert.deepEqual(await listed(stranger), []);
	refused(await read(seatless, documentId), "access_denied");
	refused(await download(seatless, documentId), "access_denied");
	for (const operation of ["archiveChurch", "deleteChurch"] as const)
		refused(await change(operation, member, documentId), "access_denied");
});

test("AC:DOC-016 an archived upload leaves the library and still downloads, a restored one comes back, and a deleted one opens for no one", async () => {
	const id = await upload();
	ok(await change("archiveChurch", planterAdmin, id));
	assert.ok(!(await listed(owner)).includes(id));
	assert.ok((await archivedLibrary()).includes(id));
	assert.equal(ok(await read(member, id)).archived?.by, "Synthetic");
	assert.equal(sha256(bytesAt(ok(await download(member, id)).url)), sha256(PDF));
	ok(await documentsWriter.restoreChurch(db, await authority(owner), { documentId: id }));
	assert.ok((await listed(member)).includes(id));
	assert.ok(!(await archivedLibrary()).includes(id));
	ok(await change("deleteChurch", owner, id));
	for (const who of [owner, member]) {
		refused(await read(who, id), "deleted");
		refused(await download(who, id), "deleted");
	}
	assert.ok(!(await listed(owner)).includes(id));
	refused(await documentsWriter.restoreChurch(db, await authority(owner), { documentId: id }));
});

test("AC:DOC-016 template documents and ministry documents read as before beside an upload", async () => {
	const id = await upload();
	const actor = await authority(owner);
	const made = ok(
		await documentsWriter.createFromTemplate(db, actor, { templateId: "bylaws", requestKey: randomUUID() }),
	);
	assert.deepEqual(
		(await library(owner)).documents.map((document) => document.id),
		[made.id],
	);
	ok(await documentsWriter.readChurch(db, actor, { documentId: made.id }));
	refused(await read(owner, made.id));
	refused(await documentsWriter.readChurch(db, actor, { documentId: id }));
	refused(await documentsWriter.read(db, actor, { documentId: id }));
	refused(await documentsWriter.archive(db, actor, { documentId: id, expectedRevision: "1" }));
	refused(await documentsWriter.designateCoreValues(db, actor, { documentId: id, expectedRevision: "1" }));
	assert.deepEqual(ok(await documentsWriter.listOwned(db, actor, {})).documents, []);
	assert.deepEqual(ok(await readMinistryDocuments(db, actor, randomUUID())), { templates: [], documents: [] });
});

test("INV-storage: cleanup keeps the file of a live or archived upload and removes the file of a deleted or abandoned one", async () => {
	const [live, archived, deleted] = [await upload(), await upload(), await upload()];
	const abandoned = await sent("Lease.pdf", PDF);
	const objects = { live: await objectOf(live), archived: await objectOf(archived), deleted: await objectOf(deleted) };
	ok(await change("archiveChurch", owner, archived));
	ok(await change("deleteChurch", owner, deleted));
	await freezeClock(admin, schema, new Date(Date.now() + 16 * 60_000));
	await runDueObjectCleanup(db, storage, 100);
	ok(await documentsWriter.reconcileOrphans(db, storage));
	for (const id of [objects.live, objects.archived]) {
		assert.equal(await fileState(present(id)), "ready");
		assert.ok(client.objects.has(keyOf(present(id))));
	}
	for (const id of [objects.deleted, abandoned]) {
		assert.equal(await fileState(present(id)), "purged");
		assert.ok(!client.objects.has(keyOf(present(id))));
	}
});

test("INV-storage: a tenant's files go together, but one a document still uses stays, and nothing goes without authority", async () => {
	const live = present(await objectOf(await upload()));
	const loose = [await sent("Lease.pdf", PDF), await sent("Lease.pdf", PDF)];
	const remove = (allowed: boolean) =>
		deleteTenantObjects(cleanup, storage, async () => allowed, database.tenant.id, Infinity);
	const states = () => Promise.all([live, ...loose].map(fileState));
	await assert.rejects(remove(false), /unavailable/);
	assert.deepEqual(await states(), ["ready", "pending", "pending"]);
	client.down = true;
	assert.equal(await remove(true), false);
	assert.deepEqual(await states(), ["ready", "cleanup", "cleanup"]);
	client.down = false;
	assert.equal(await remove(true), false);
	assert.deepEqual(await states(), ["ready", "purged", "purged"]);
	assert.deepEqual(
		[live, ...loose].map((id) => client.objects.has(keyOf(id))),
		[true, false, false],
	);
});

test("INV-storage: deleting the church plant removes its uploads and their files", async () => {
	const object = present(await objectOf(await upload()));
	const api = deletionOperations({
		queue: (tx, due) =>
			queueJobs(tx, [
				{
					tenant: due.subject.id,
					kind: "lifecycle_purge",
					subject: due.witnessId,
					key: `purge/${due.requestId}`,
					revision: due.revision,
					eligibleAt: due.eligibleAt,
				},
			]),
		workspaceNotice: async () => {},
	});
	const subject = { kind: "plant" as const, id: tenantId.parse(database.tenant.id) };
	const { revision } = present(
		(await admin.execute<{ revision: string }>(sql`SELECT revision::text FROM plant WHERE id = ${subject.id}::uuid`))
			.rows[0],
	);
	ok(
		await gatedTransaction(db, (tx) =>
			api.requestWorkspaceDeletion(
				tx,
				{ session: owner.session, selected: subject },
				{ input: { plant: database.tenant, confirmed: true }, expectedRevision: revision, requestKey: randomUUID() },
			),
		),
	);
	await freezeClock(admin, schema, new Date(Date.now() + 31 * 86_400_000));
	assert.equal(await runDuePurges(db, cleanup, storage, 10), 1);
	const left =
		await admin.execute(sql`SELECT (SELECT count(*)::int FROM document WHERE tenant_id = ${subject.id}::uuid) AS documents,
		(SELECT count(*)::int FROM file_object WHERE tenant_id = ${subject.id}::uuid AND state <> 'purged') AS files`);
	assert.deepEqual(left.rows, [{ documents: 0, files: 0 }]);
	assert.ok(!client.objects.has(keyOf(object)));
});
