import "../../support/check-local.mts";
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
import { FONTS, type FontId } from "../../../packages/contracts/src/branding/values.ts";
import { forkTemplate, type DocDocument, type Mark } from "../../../packages/contracts/src/documents/format/index.ts";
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

function tablesOf(program: Uint8Array) {
	const view = new DataView(program.buffer, program.byteOffset, program.byteLength);
	const tables = new Map<string, number>();
	for (let i = 0; i < view.getUint16(4); i++) {
		const record = 12 + i * 16;
		tables.set(String.fromCharCode(...program.subarray(record, record + 4)), view.getUint32(record + 8));
	}
	return { view, tables };
}

function faceOf(program: Uint8Array) {
	const { view, tables } = tablesOf(program);
	const name = tables.get("name")!;
	const names = new Map<number, string>();
	for (let i = 0; i < view.getUint16(name + 2); i++) {
		const record = name + 6 + i * 12;
		if (view.getUint16(record) !== 3) continue;
		const start = name + view.getUint16(name + 4) + view.getUint16(record + 10);
		const text = Buffer.from(program.slice(start, start + view.getUint16(record + 8)));
		names.set(view.getUint16(record + 6), text.swap16().toString("utf16le"));
	}
	return `${names.get(16) ?? names.get(1)} ${names.get(2)}`;
}

function outlined(program: Uint8Array) {
	const { view, tables } = tablesOf(program);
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

const MARKS: Record<string, Mark[]> = {
	Bold: [{ type: "bold" }],
	Italic: [{ type: "italic" }],
	"Bold Italic": [{ type: "bold" }, { type: "italic" }],
};

async function brandedDocument(heading: FontId, body: FontId, title: string, text: string) {
	const doc = await forkTemplate(docTemplateById("prayer-letter")!, {
		data: { church_name: "Harbor City Church", church_tagline: "A new church plant." },
	});
	doc.title = title;
	doc.body.content = [
		{ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: title }] },
		{
			type: "paragraph",
			content: [
				{ type: "text", text },
				...Object.values(MARKS).map((marks) => ({ type: "text" as const, text: " marked", marks })),
			],
		},
		{ type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [] }] }] },
	];
	return renderDocPdf(doc, {
		name: "church",
		primary: "#1E3A5F",
		accent: "#C8102E",
		headingFont: heading,
		bodyFont: body,
	});
}

test("every brand kit font prints as the heading font and as the body font, with its own bold and italic faces", async () => {
	for (const { id } of FONTS) {
		const other = id === "Inter" ? "Lora" : "Inter";
		const heading = await embeddedFonts((await brandedDocument(id, other, "Xylophone", "Grace")).bytes);
		const title = heading.filter((font) => faceOf(font.file) === `${id} Regular`);
		assert.equal(title.length, 1, `${id} prints the title; embedded: ${heading.map((f) => faceOf(f.file)).join(", ")}`);
		assertPrintedWith(title, title[0]!.name.slice(1), [..."Xylophone"]);

		const body = await embeddedFonts((await brandedDocument(other, id, "Xylophone", "Grace")).bytes);
		const faces = new Set(body.map((font) => faceOf(font.file)));
		const own = id === "DM Serif Display" ? ["Regular", "Italic"] : ["Regular", ...Object.keys(MARKS)];
		assert.deepEqual(
			[...faces].filter((face) => !face.startsWith("EF Figures")).sort(),
			[...own.map((style) => `${id} ${style}`), `${other} Regular`].sort(),
		);
	}
});

test("a church document and an agenda in brand fonts print nothing in the default fonts but table figures", async () => {
	const theme = { ...sampleKit(), headingFont: "Playfair Display", bodyFont: "Inter" } as const;
	for (const id of ["prayer-letter", "vision-meeting-agenda", "response-card", "launch-sunday-checklists"]) {
		const pdf = await renderTemplatePdf(
			{ id },
			{ church_name: "Harbor City Church", pastor_name: "Pastor Ada" },
			theme,
		);
		const families = new Set((await embeddedFonts(pdf.bytes)).map((font) => font.name.split("-")[0]));
		assert.ok(families.has("/PlayfairDisplay") && families.has("/Inter"), `${id}: ${[...families].join(", ")}`);
		assert.deepEqual(
			[...families].filter((name) => /DM|Helvetica/.test(name!)),
			[],
			id,
		);
	}
});

test("a character the brand font lacks prints from a font that has it", async () => {
	const pdf = await brandedDocument("Playfair Display", "Lora", `Ǽlfric ${SHALOM}`, `Ǽ ${SHALOM} ${PRAY}`);
	const printed = (await pdfPages(pdf.bytes)).join(" ");
	assert.ok(!printed.includes("?"), printed);
	const fonts = await embeddedFonts(pdf.bytes);
	assertPrintedWith(fonts, "DMSans", ["Ǽ"]);
	assertPrintedWith(fonts, "NotoSansHebrew", [...SHALOM]);
	assertPrintedWith(fonts, "NotoEmoji", [PRAY]);

	const title = await brandedDocument("DM Serif Display", "Inter", "Ŵales", "Grace");
	assertPrintedWith(await embeddedFonts(title.bytes), "DMSans", ["Ŵ"]);
});
