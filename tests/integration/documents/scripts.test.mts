import assert from "node:assert/strict";
import test from "node:test";
import {
	decodePDFRawStream,
	PDFArray,
	PDFDict,
	PDFDocument,
	PDFName,
	PDFRawStream,
} from "../../../packages/domain/node_modules/pdf-lib/cjs/index.js";
import { forkTemplate, type DocDocument } from "../../../packages/contracts/src/documents/format/index.ts";
import { agendaMeetingOf } from "../../../packages/domain/src/documents/agenda-meeting.ts";
import { docTemplateById } from "../../../packages/domain/src/documents/doc-templates.ts";
import { renderDocPdf } from "../../../packages/domain/src/documents/doc-render.ts";
import { renderTemplatePdf } from "../../../packages/domain/src/documents/library-render.ts";
import { pdfPages } from "./fixtures/readers.mts";
import { sampleKit } from "./fixtures/sample-kit.ts";

const SHALOM = "שלום";
const PRAY = "🙏";
const HEART = "\u2764\uFE0F";
const visual = (rtl: string) => [...rtl].reverse().join("");

type EmbeddedFont = { name: string; file: Uint8Array; unicode: string; identity: boolean };

async function embeddedFonts(bytes: Uint8Array): Promise<EmbeddedFont[]> {
	const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
	const stream = (value: unknown) => {
		const found = value instanceof PDFRawStream ? value : null;
		return found ? decodePDFRawStream(found).decode() : new Uint8Array();
	};
	const fonts: EmbeddedFont[] = [];
	for (const [, object] of pdf.context.enumerateIndirectObjects()) {
		if (!(object instanceof PDFDict) || object.get(PDFName.of("Subtype")) !== PDFName.of("Type0")) continue;
		const descendant = object.lookup(PDFName.of("DescendantFonts"), PDFArray).lookup(0, PDFDict);
		const descriptor = descendant.lookup(PDFName.of("FontDescriptor"), PDFDict);
		fonts.push({
			name: object.get(PDFName.of("BaseFont"))!.toString(),
			file: stream(descriptor.lookup(PDFName.of("FontFile2"))),
			unicode: Buffer.from(stream(object.lookup(PDFName.of("ToUnicode")))).toString("latin1"),
			identity: descendant.get(PDFName.of("CIDToGIDMap")) === PDFName.of("Identity"),
		});
	}
	return fonts;
}

const utf16 = (text: string) =>
	Buffer.from(text, "utf16le").swap16().toString("hex").toUpperCase().match(/.{4}/g)!.join("");

function outlined(program: Uint8Array) {
	const view = new DataView(program.buffer, program.byteOffset, program.byteLength);
	const tables = new Map<string, number>();
	for (let i = 0; i < view.getUint16(4); i++) {
		const record = 12 + i * 16;
		tables.set(String.fromCharCode(...program.subarray(record, record + 4)), view.getUint32(record + 8));
	}
	const head = tables.get("head")!;
	const loca = tables.get("loca")!;
	const long = view.getInt16(head + 50) === 1;
	const at = (glyph: number) => (long ? view.getUint32(loca + glyph * 4) : view.getUint16(loca + glyph * 2) * 2);
	return (glyph: number) => at(glyph + 1) > at(glyph);
}

function assertPrintedWith(fonts: EmbeddedFont[], name: string, chars: string[]) {
	const font = fonts.find((f) => f.name === `/${name}`);
	assert.ok(font, `${name} is embedded; embedded: ${fonts.map((f) => f.name).join(", ")}`);
	assert.ok(font.identity, `${name} codes are its glyph ids`);
	const hasOutline = outlined(font.file);
	const glyphs = new Map<string, number>();
	for (const [, glyph, unicode] of font.unicode.matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g))
		glyphs.set(unicode!, parseInt(glyph!, 16));
	for (const char of chars) {
		const glyph = glyphs.get(utf16(char));
		assert.ok(glyph !== undefined, `${name} maps a glyph to ${char}`);
		assert.ok(hasOutline(glyph), `the embedded ${name} program draws an outline for ${char}`);
	}
}

async function churchDocument(): Promise<DocDocument> {
	const doc = await forkTemplate(docTemplateById("prayer-letter")!, {
		data: { church_name: "Harbor City Church", church_tagline: "A new church plant." },
	});
	const content = doc.body.content ?? [];
	const heading = content.find((node) => node.type === "heading");
	assert.ok(heading?.type === "heading");
	heading.content = [{ type: "text", text: `${SHALOM} ${PRAY} Letter` }];
	doc.title = `${SHALOM} ${PRAY} Letter`;
	doc.body.content = [
		...content,
		{
			type: "paragraph",
			content: [{ type: "text", text: `We say ${SHALOM} עליכם ${HEART} to every family.` }],
		},
	];
	return doc;
}

test("a church document with Hebrew and emoji prints those characters from fonts that have them, never ?", async () => {
	const pdf = await renderDocPdf(await churchDocument());
	const text = pdf.text.flat();
	assert.ok(text.includes(`${visual(SHALOM)} ${PRAY} Letter`), `the title, Hebrew laid out right to left: ${text}`);
	assert.ok(
		text.includes(`We say ${visual(`${SHALOM} עליכם`)} ❤ to every family.`),
		`the mixed English and Hebrew line keeps its order and drops the emoji presentation selector: ${text}`,
	);
	const printed = (await pdfPages(pdf.bytes)).join(" ");
	assert.ok(!printed.includes("?"), `no ? in the printed text: ${printed}`);
	for (const char of [...SHALOM, PRAY]) assert.ok(printed.includes(char), `${char} is in the printed text`);
	const fonts = await embeddedFonts(pdf.bytes);
	assertPrintedWith(fonts, "NotoSansHebrew", [...SHALOM, "ע", "י", "כ", "ם"]);
	assertPrintedWith(fonts, "NotoEmoji", [PRAY, "❤"]);
	assert.equal(fonts.filter((f) => f.name.includes("Helvetica")).length, 0, "no glyph falls back to Helvetica");
});

test("a branded meeting agenda prints a Hebrew and emoji letterhead and meeting title", async () => {
	const theme = { ...sampleKit(), letterhead: { legalName: `Kehilat ${SHALOM} ${PRAY}`, address: "12 Dock Street" } };
	const pdf = await renderTemplatePdf(
		{ id: "vision-meeting-agenda" },
		{ church_name: "Harbor City Church", pastor_name: "Pastor Ada" },
		theme,
		agendaMeetingOf(
			{
				type: "vision_meeting",
				title: `Evening of ${SHALOM}`,
				visionNumber: 3,
				localDate: "2026-11-10",
				startsAt: "2026-11-11T00:30:00+00:00",
				zone: "America/Chicago",
				venueName: "Harbor Hall",
				venueAddress: "12 Dock Street",
				agenda: [{ title: `Welcome ${PRAY}`, minutes: 10 }],
				leadership: false,
				attendees: [{ name: "Ada Brown", role: null }],
				attendeeTotal: 1,
			},
			2026,
		),
	);
	const printed = (await pdfPages(pdf.bytes)).join(" ");
	assert.ok(!printed.includes("?"), `no ? in the printed text: ${printed}`);
	const fonts = await embeddedFonts(pdf.bytes);
	assertPrintedWith(fonts, "NotoSansHebrew", [...SHALOM]);
	assertPrintedWith(fonts, "NotoEmoji", [PRAY]);
});

test("a Latin-only document embeds no fallback font", async () => {
	const doc = await forkTemplate(docTemplateById("prayer-letter")!, {
		data: { church_name: "Zoë's Café Church", church_tagline: "A new church plant." },
	});
	const fonts = await embeddedFonts((await renderDocPdf(doc)).bytes);
	assert.deepEqual(
		fonts.map((f) => f.name).filter((name) => /Noto/.test(name)),
		[],
	);
});
