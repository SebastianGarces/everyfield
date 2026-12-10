import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { FontId } from "@everyfield/contracts/branding";
import { FONT, type ThemeFonts } from "./theme.ts";

type Face = { file: string; family: string; fontWeight: number; fontStyle: "normal" | "italic" };
const face = (file: string, family: string, fontWeight: number, fontStyle: Face["fontStyle"] = "normal"): Face => ({
	file,
	family,
	fontWeight,
	fontStyle,
});
const fourFaces = (stem: string, family: FontId) => [
	face(`${stem}-Regular.ttf`, family, 400),
	face(`${stem}-Bold.ttf`, family, 700),
	face(`${stem}-Italic.ttf`, family, 400, "italic"),
	face(`${stem}-BoldItalic.ttf`, family, 700, "italic"),
];

const BRAND_FACES: Record<FontId, Face[]> = {
	"DM Sans": [
		face("DMSans-Regular.ttf", "DM Sans", 400),
		face("DMSans-Medium.ttf", "DM Sans", 500),
		face("DMSans-Bold.ttf", "DM Sans", 700),
		face("DMSans-Italic.ttf", "DM Sans", 400, "italic"),
		face("DMSans-BoldItalic.ttf", "DM Sans", 700, "italic"),
	],
	"DM Serif Display": [face("DMSerifDisplay-Regular.ttf", "DM Serif Display", 400)],
	"Playfair Display": fourFaces("PlayfairDisplay", "Playfair Display"),
	Lora: fourFaces("Lora", "Lora"),
	Merriweather: fourFaces("Merriweather", "Merriweather"),
	"Source Serif 4": fourFaces("SourceSerif4", "Source Serif 4"),
	Inter: fourFaces("Inter", "Inter"),
	"Source Sans 3": fourFaces("SourceSans3", "Source Sans 3"),
	"Work Sans": fourFaces("WorkSans", "Work Sans"),
	"Nunito Sans": fourFaces("NunitoSans", "Nunito Sans"),
};
const SERIF_DISPLAY_ITALIC = face("DMSerifDisplay-Italic.ttf", "DM Serif Display", 400, "italic");
const FIGURES = [
	face("EFFigures-Regular.ttf", FONT.figures, 400),
	face("EFFigures-Medium.ttf", FONT.figures, 500),
	face("EFFigures-Bold.ttf", FONT.figures, 700),
];
const NOTO = [
	face("NotoSansHebrew-Regular.ttf", "Noto Sans Hebrew", 400),
	face("NotoSansHebrew-Medium.ttf", "Noto Sans Hebrew", 500),
	face("NotoSansHebrew-Bold.ttf", "Noto Sans Hebrew", 700),
	face("NotoEmoji-Regular.ttf", "Noto Emoji", 400),
];

function fontFile(name: string) {
	return fileURLToPath(new URL(name, import.meta.url).href);
}
const readFont = (file: string) => new Uint8Array(readFileSync(fontFile(`fonts/${file}`)));

export const svgFontConfig = () => fontFile("fonts/fonts.conf");

const sources = new Map<string, Uint8Array>();
function source(file: string) {
	const known = sources.get(file) ?? readFont(file);
	sources.set(file, known);
	return known;
}

export function documentFonts({ display, body }: Pick<ThemeFonts, "display" | "body">) {
	const heading = display === FONT.body || display === body ? [] : BRAND_FACES[display];
	return [
		...BRAND_FACES[FONT.body],
		...(body === FONT.body ? [] : BRAND_FACES[body]),
		...(body === FONT.display ? [SERIF_DISPLAY_ITALIC] : []),
		...FIGURES,
		...heading,
		...NOTO,
	].map((font) => ({ ...font, src: source(font.file) }));
}

let digests: { file: string; sha256: string }[] | undefined;

export function fontDigests() {
	digests ??= [...Object.values(BRAND_FACES).flat(), SERIF_DISPLAY_ITALIC, ...FIGURES, ...NOTO].map(({ file }) => ({
		file,
		sha256: createHash("sha256").update(readFont(file)).digest("hex"),
	}));
	return digests;
}

function cmapCodes(src: Uint8Array) {
	const view = new DataView(src.buffer, src.byteOffset, src.byteLength);
	const tables = view.getUint16(4);
	let cmap = -1;
	for (let i = 0; i < tables; i++) {
		const record = 12 + i * 16;
		if (String.fromCharCode(...src.subarray(record, record + 4)) === "cmap") cmap = view.getUint32(record + 8);
	}
	if (cmap < 0) throw new Error("a document font has no cmap table");
	let sub = -1;
	for (let i = 0; i < view.getUint16(cmap + 2); i++) {
		const record = cmap + 4 + i * 8;
		const windowsUnicode = view.getUint16(record) === 3 && view.getUint16(record + 2) === 1;
		if (windowsUnicode && view.getUint16(cmap + view.getUint32(record + 4)) === 4)
			sub = cmap + view.getUint32(record + 4);
	}
	if (sub < 0) throw new Error("a document font has no format 4 Unicode cmap");
	const segments = view.getUint16(sub + 6) / 2;
	const ends = sub + 14;
	const starts = ends + segments * 2 + 2;
	const deltas = starts + segments * 2;
	const ranges = deltas + segments * 2;
	const codes = new Set<number>();
	for (let i = 0; i < segments; i++) {
		const end = view.getUint16(ends + i * 2);
		const delta = view.getUint16(deltas + i * 2);
		const rangeAt = ranges + i * 2;
		const range = view.getUint16(rangeAt);
		for (let code = view.getUint16(starts + i * 2); code <= end && code !== 0xffff; code++) {
			const glyph = range === 0 ? code : view.getUint16(rangeAt + range + (code - view.getUint16(starts + i * 2)) * 2);
			if (glyph !== 0 && ((glyph + delta) & 0xffff) !== 0) codes.add(code);
		}
	}
	return codes;
}

const covered = new Map<string, Set<number>>();

function coverage(family: string) {
	const known = covered.get(family);
	if (known) return known;
	const regular = [...FIGURES, ...Object.values(BRAND_FACES).flat()].find((font) => font.family === family);
	if (!regular) throw new Error(`no document font is named ${family}`);
	const codes = cmapCodes(source(regular.file));
	covered.set(family, codes);
	return codes;
}

export function fontLacks(family: string, text: string) {
	const codes = coverage(family);
	for (const char of text) {
		const code = char.codePointAt(0) ?? 0;
		if (code > 0x20 && !/\s/u.test(char) && !codes.has(code)) return true;
	}
	return false;
}
