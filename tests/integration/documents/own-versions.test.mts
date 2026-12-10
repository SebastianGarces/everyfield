import { fixture, ok, refused, type Actor } from "../../support/fixture.mts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { documentsWriter } from "../../../packages/domain/src/documents/index.ts";
import {
	nativeFromText,
	nativeText,
	OWNED_VERSION_LIST_MAX,
	type DocNode,
} from "../../../packages/contracts/src/documents/index.ts";
import { docxParts, pdfInfo, pdfPages } from "./fixtures/readers.mts";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const database = await fixture({ prefix: "ownver", plant: { name: "Harvest Point" } });
const { admin } = database;
const db = database.pools.runtime;
const discoverer = async (name: string) => {
	const who = await database.actor(null, "owner", { user: { name } });
	await admin.execute(sql`INSERT INTO discovery(id,account_id,revision) VALUES(${randomUUID()},${who.id},1)`);
	return who;
};
const planter = await discoverer("Jo Planter");
const stranger = await discoverer("Nico Other");
const director = await database.actor(await database.organization("sending_church"), "owner");

after(() => database.close());

const authority = async (who: Actor) => {
	const actor = await RequestActor.resolve(db, who.session);
	assert.ok(actor instanceof RequestActor, JSON.stringify(actor));
	return actor;
};
const save = async (title: string, body: DocNode, before?: { id: string; revision: string }) => {
	const a = await authority(planter);
	return ok(
		before
			? await documentsWriter.saveMine(db, a, { documentId: before.id, title, body, expectedRevision: before.revision })
			: await documentsWriter.saveNative(db, a, { title, body, expectedRevision: "0" }),
	);
};
const history = async (who: Actor, documentId: string) =>
	documentsWriter.listMineVersions(db, await authority(who), { documentId });
const version = async (who: Actor, documentId: string, n: number) =>
	documentsWriter.readMineVersion(db, await authority(who), { documentId, version: n });
const file = async (who: Actor, documentId: string, format: "pdf" | "docx", n?: number) =>
	documentsWriter.readMineFile(db, await authority(who), {
		documentId,
		format,
		...(n === undefined ? {} : { version: n }),
	});
const pdf = async (documentId: string, n?: number) => {
	const f = ok(await file(planter, documentId, "pdf", n));
	const bytes = Buffer.from(f.bytes, "base64");
	return { name: f.downloadName, text: (await pdfPages(bytes)).join(" "), info: await pdfInfo(bytes) };
};
const word = async (documentId: string, n?: number) => {
	const f = ok(await file(planter, documentId, "docx", n));
	return { name: f.downloadName, parts: docxParts(Buffer.from(f.bytes, "base64")) };
};
const wordXml = async (documentId: string, n?: number) => (await word(documentId, n)).parts["word/document.xml"] ?? "";

const threeSaves = async (title: string) => {
	const first = await save(title, nativeFromText("Alpha wording"));
	const second = await save(title, nativeFromText("Bravo wording"), first);
	return save(title, nativeFromText("Charlie wording"), second);
};

test("a planter's own document lists every saved version, newest first, with the stored times", async () => {
	const doc = await threeSaves("Call notes");
	const listed = ok(await history(planter, doc.id));
	const stored = (
		await admin.execute<{ n: number; at: Date | string }>(
			sql`SELECT version_number AS n, recorded_at AS at FROM document_revision WHERE document_id=${doc.id}::uuid ORDER BY version_number DESC`,
		)
	).rows;
	assert.deepEqual(
		listed.versions,
		stored.map((r) => ({ number: r.n, recordedAt: new Date(r.at).toISOString() })),
	);
	assert.deepEqual(
		listed.versions.map((v) => v.number),
		[3, 2, 1],
	);
	assert.equal(listed.current, 3);
	assert.equal(listed.truncated, false);
});

test("an earlier version reads and downloads its own text and leaves the current document alone", async () => {
	const doc = await threeSaves("Vision draft");
	const earlier = ok(await version(planter, doc.id, 1));
	assert.equal(nativeText(earlier.body), "Alpha wording");
	assert.equal(earlier.current, false);
	assert.equal(ok(await version(planter, doc.id, 3)).current, true);

	const old = await pdf(doc.id, 1);
	assert.equal(old.name, "Vision draft (version 1).pdf");
	assert.match(old.text, /Vision draft.*Alpha wording/);
	assert.doesNotMatch(old.text, /Charlie/);
	const oldWord = await wordXml(doc.id, 1);
	assert.match(oldWord, /Alpha wording/);
	assert.doesNotMatch(oldWord, /Charlie/);

	const now = await pdf(doc.id);
	assert.equal(now.name, "Vision draft.pdf");
	assert.match(now.text, /Charlie wording/);
	assert.doesNotMatch(now.text, /Alpha/);
	assert.match(await wordXml(doc.id), /Charlie wording/);

	const after = ok(await documentsWriter.readMine(db, await authority(planter), { documentId: doc.id }));
	assert.equal(after.revision, doc.revision);
	assert.equal(nativeText(after.body), "Charlie wording");
	assert.equal(ok(await history(planter, doc.id)).versions.length, 3);
});

test("a template document prints its title once", async () => {
	const made = ok(
		await documentsWriter.createMineFromTemplate(db, await authority(planter), {
			templateId: "bylaws",
			requestKey: randomUUID(),
		}),
	);
	const printed = (await pdf(made.id)).text;
	assert.equal(printed.match(/\bBylaws\b/g)?.length, 1);
	assert.match(printed, /Template, not legal advice/);
});

test("headings, lists, links and tables, Hebrew and emoji reach both files", async () => {
	const t = (text: string) => ({ type: "text" as const, text });
	const p = (text: string) => ({ type: "paragraph" as const, content: [t(text)] });
	const body: DocNode = {
		type: "doc",
		content: [
			{ type: "heading", attrs: { level: 2 }, content: [t("Why now")] },
			{
				type: "paragraph",
				content: [
					t("שלום 🌱 "),
					{ ...t("our page"), marks: [{ type: "link", attrs: { href: "https://example.org/" } }] },
				],
			},
			{ type: "bulletList", content: [{ type: "listItem", content: [p("First step")] }] },
			{
				type: "table",
				attrs: { columns: [{ id: "a", label: "Item", type: "text", width: 1 }], style: "grid" },
				content: [{ type: "row", content: [{ type: "cell", content: [t("Chairs")] }] }],
			},
		],
	};
	const doc = await save("תוכנית 🌱", body);
	const printed = await pdf(doc.id);
	assert.equal(printed.name, "תוכנית 🌱.pdf");
	for (const part of ["תוכנית", "🌱", "שלום", "Why now", "our page", "First step", "Chairs"])
		assert.ok(printed.text.includes(part), `${part} in ${printed.text}`);
	assert.equal(printed.text.includes("?"), false);
	assert.deepEqual(printed.info, { title: "תוכנית 🌱", subject: "תוכנית 🌱", author: undefined });
	const { name, parts } = await word(doc.id);
	assert.equal(name, "תוכנית 🌱.docx");
	const xml = parts["word/document.xml"] ?? "";
	for (const part of ["תוכנית 🌱", "שלום", "Why now", "our page", "First step", "Chairs", "<w:tbl>", "<w:hyperlink"])
		assert.ok(xml.includes(part), part);
	assert.match(parts["docProps/core.xml"] ?? "", /<dc:title>תוכנית 🌱<\/dc:title>/);
});

test("a document with a title and no text still previews and downloads", async () => {
	const documentId = randomUUID();
	const revisionId = randomUUID();
	await admin.transaction(async (tx) => {
		await tx.execute(sql`SET CONSTRAINTS ALL DEFERRED`);
		await tx.execute(sql`INSERT INTO document(id,tenant_id,title,kind,current_revision_id)
			VALUES(${documentId}::uuid,${planter.id}::uuid,'Only a title','native',${revisionId}::uuid)`);
		await tx.execute(sql`INSERT INTO document_revision(id,tenant_id,document_id,version_number,body,content_hash,recorded_at)
			VALUES(${revisionId}::uuid,${planter.id}::uuid,${documentId}::uuid,1,'',${"0".repeat(64)},clock_timestamp())`);
	});
	assert.equal((await pdf(documentId)).text.trim(), "Only a title");
	assert.match(await wordXml(documentId), /Only a title/);
	assert.equal(nativeText(ok(await version(planter, documentId, 1)).body), "");
});

test("an archived own document keeps its versions and downloads, and counts no new version", async () => {
	const doc = await threeSaves("Old plan");
	ok(
		await documentsWriter.archiveMine(db, await authority(planter), {
			documentId: doc.id,
			expectedRevision: doc.revision,
		}),
	);
	const listed = ok(await history(planter, doc.id));
	assert.equal(listed.current, 3);
	assert.equal(listed.versions.length, 3);
	assert.equal(nativeText(ok(await version(planter, doc.id, 2)).body), "Bravo wording");
	assert.match((await pdf(doc.id)).text, /Charlie wording/);
	assert.match(await wordXml(doc.id, 1), /Alpha wording/);
});

test("a long history lists the newest versions and says it is cut short", async () => {
	const doc = await save("Busy notes", nativeFromText("First"));
	await admin.execute(sql`INSERT INTO document_revision(tenant_id,document_id,version_number,body,content_hash,recorded_at)
		SELECT tenant_id, document_id, n, body, content_hash, recorded_at FROM document_revision,
		generate_series(2, ${OWNED_VERSION_LIST_MAX + 1}::int) n WHERE document_id=${doc.id}::uuid AND version_number=1`);
	const listed = ok(await history(planter, doc.id));
	assert.equal(listed.truncated, true);
	assert.equal(listed.versions.length, OWNED_VERSION_LIST_MAX);
	assert.equal(listed.versions[0]?.number, OWNED_VERSION_LIST_MAX + 1);
	assert.equal(listed.versions.at(-1)?.number, 2);
	assert.equal(nativeText(ok(await version(planter, doc.id, 1)).body), "First");
});

test("INV-tenancy: every other account, and an unknown version, gets the answer of an unknown document", async () => {
	const doc = await threeSaves("Private notes");
	const answer = (result: unknown) => {
		const { correlationId: _, ...error } = refused(result);
		return error;
	};
	const unknown = answer(await history(planter, randomUUID()));
	assert.deepEqual(answer(await version(planter, doc.id, 4)), unknown);
	for (const format of ["pdf", "docx"] as const)
		assert.deepEqual(answer(await file(planter, doc.id, format, 4)), unknown);
	const { owner, member } = database.actors;
	for (const other of [stranger, owner, member, director]) {
		assert.deepEqual(answer(await history(other, doc.id)), unknown);
		assert.deepEqual(answer(await version(other, doc.id, 1)), unknown);
		for (const format of ["pdf", "docx"] as const) {
			assert.deepEqual(answer(await file(other, doc.id, format)), unknown);
			assert.deepEqual(answer(await file(other, doc.id, format, 1)), unknown);
		}
	}
});

test("INV-tenancy: a planter who takes a church seat keeps these reads, and the church does not gain them", async () => {
	const mover = await discoverer("Sam Mover");
	const own = await authority(mover);
	const doc = ok(
		await documentsWriter.saveNative(db, own, {
			title: "Before the church",
			body: nativeFromText("Mine"),
			expectedRevision: "0",
		}),
	);
	const church = await database.plant({ name: "New Hope" });
	await database.seat(mover, church, "owner");
	const teammate = await database.actor(church, "admin");
	assert.equal(ok(await history(mover, doc.id)).versions.length, 1);
	ok(await file(mover, doc.id, "docx"));
	refused(await history(teammate, doc.id));
	refused(await version(teammate, doc.id, 1));
	refused(await file(teammate, doc.id, "pdf"));
});

test("a session that ended reads no version and no file", async () => {
	const doc = await save("Session notes", nativeFromText("Mine"));
	const leaver = await authority(planter);
	await admin.execute(
		sql`DELETE FROM auth_session WHERE user_id=(SELECT auth_user_id FROM account WHERE id=${planter.id}::uuid)`,
	);
	refused(await documentsWriter.listMineVersions(db, leaver, { documentId: doc.id }));
	refused(await documentsWriter.readMineVersion(db, leaver, { documentId: doc.id, version: 1 }));
	refused(await documentsWriter.readMineFile(db, leaver, { documentId: doc.id, format: "pdf" }));
});
