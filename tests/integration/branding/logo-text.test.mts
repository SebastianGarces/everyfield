import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import sharp from "../../../packages/db/node_modules/sharp/dist/index.mjs";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { brandWriter, readBrandAsset, uploadBrandAsset } from "../../../packages/domain/src/branding/index.ts";
import { fixture, ok, refused } from "../../support/fixture.mts";
import { MemoryClient } from "../documents/storage.mts";

const noFonts = join(mkdtempSync(join(tmpdir(), "no-fonts-")), "fonts.conf");
writeFileSync(noFonts, "<fontconfig></fontconfig>");
process.env.FONTCONFIG_FILE = noFonts;
process.env.PANGOCAIRO_BACKEND = "fontconfig";

const database = await fixture({ prefix: "logotext", plant: { name: "Harvest Point" } });
const db = database.pools.runtime;
const storage = { bucket: "synthetic-only", client: new MemoryClient() };
after(() => database.close());

let revision = "0";
async function upload(inner: string) {
	const owner = await RequestActor.resolve(db, database.actors.owner.session);
	assert.ok(owner instanceof RequestActor);
	const bytes = Buffer.from(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 200" width="900" height="200">${inner}</svg>`,
	);
	const slot = "full_logo";
	const altText = "Harvest Point logo";
	const ticket = ok(
		await brandWriter.requestUpload(db, owner, { slot, mediaType: "image/svg+xml", byteLength: bytes.length, altText }),
	);
	const uploaded = await uploadBrandAsset(db, storage, owner, { uploadId: ticket.uploadId, bytes });
	if (uploaded.status !== "ok") return uploaded;
	const kit = ok(
		await brandWriter.finalizeUpload(db, owner, {
			uploadId: ticket.uploadId,
			slot,
			altText,
			expectedRevision: revision,
		}),
	);
	revision = kit.revision;
	return readBrandAsset(db, storage, owner, ticket.uploadId);
}
async function logo(inner: string) {
	const { data, info } = await sharp(ok(await upload(inner)).bytes)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	let ink = 0;
	const colors = new Set<string>();
	for (let at = 0; at < data.length; at += 4) {
		ink += data[at + 3]! / 255;
		if (data[at + 3] === 255) colors.add(`${data[at]},${data[at + 1]},${data[at + 2]}`);
	}
	return { data, width: info.width, ink, colors };
}
const text = (value: string, attributes = "") =>
	`<text x="20" y="120" font-size="80" fill="#8B1E3F" ${attributes}>${value}</text>`;

test("text in an SVG logo becomes real letters on a machine without fonts, in the logo's own color", async () => {
	const narrow = await logo(text("iiii"));
	const wide = await logo(text("MMMM"));
	assert.ok(wide.width > 2 * narrow.width, `boxes are all one width: ${narrow.width} and ${wide.width}`);
	assert.deepEqual([...wide.colors], ["139,30,63"]);
});

test("logo text keeps a brand kit family and its bold, and any other family prints in a bundled font", async () => {
	const plain = await logo(text("Grace"));
	const arial = await logo(text("Grace", 'font-family="Arial"'));
	const sans = await logo(text("Grace", 'font-family="DM Sans"'));
	const lora = await logo(text("Grace", 'font-family="Lora"'));
	const bold = await logo(text("Grace", 'font-family="Lora" font-weight="bold"'));
	assert.ok(arial.data.equals(sans.data) && plain.data.equals(sans.data), "Arial and no family print in DM Sans");
	assert.ok(!lora.data.equals(sans.data), "Lora prints in Lora");
	assert.ok(bold.ink > 1.2 * lora.ink, "bold stays bold");
});

test("an SVG logo with text that loads a file from outside is still refused", async () => {
	refused(
		await upload(`${text("Grace")}<image href="https://example.com/a.png" width="10" height="10"/>`),
		"invalid_file",
	);
});
