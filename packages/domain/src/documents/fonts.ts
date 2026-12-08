import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FALLBACK, FONT } from "./theme.ts";

const FILES: [file: string, family: string, weight: number, style: "normal" | "italic"][] = [
	["DMSans-Regular.ttf", FONT.body, 400, "normal"],
	["DMSans-Medium.ttf", FONT.body, 500, "normal"],
	["DMSans-Bold.ttf", FONT.body, 700, "normal"],
	["DMSans-Italic.ttf", FONT.body, 400, "italic"],
	["DMSans-BoldItalic.ttf", FONT.body, 700, "italic"],
	["EFFigures-Regular.ttf", FONT.figures, 400, "normal"],
	["EFFigures-Medium.ttf", FONT.figures, 500, "normal"],
	["EFFigures-Bold.ttf", FONT.figures, 700, "normal"],
	["DMSerifDisplay-Regular.ttf", FONT.display, 400, "normal"],
	["NotoSansHebrew-Regular.ttf", FALLBACK[0], 400, "normal"],
	["NotoSansHebrew-Medium.ttf", FALLBACK[0], 500, "normal"],
	["NotoSansHebrew-Bold.ttf", FALLBACK[0], 700, "normal"],
	["NotoEmoji-Regular.ttf", FALLBACK[1], 400, "normal"],
];

function fontFile(name: string) {
	return fileURLToPath(new URL(name, import.meta.url).href);
}

type Loaded = { family: string; src: Uint8Array; fontWeight: number; fontStyle: "normal" | "italic"; file: string };
let loaded: Loaded[] | undefined;

export function documentFonts() {
	loaded ??= FILES.map(([file, family, fontWeight, fontStyle]) => ({
		file,
		family,
		fontWeight,
		fontStyle,
		src: new Uint8Array(readFileSync(fontFile(`fonts/${file}`))),
	}));
	return loaded;
}

let digests: { file: string; sha256: string }[] | undefined;

export function fontDigests() {
	digests ??= documentFonts().map((font) => ({
		file: font.file,
		sha256: createHash("sha256").update(font.src).digest("hex"),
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

const PRIMARY = new Set(["DMSans-Regular.ttf", "DMSerifDisplay-Regular.ttf"]);
let covered: Set<number> | undefined;

export function brandFontsLack(text: string) {
	covered ??= new Set(documentFonts().flatMap((font) => (PRIMARY.has(font.file) ? [...cmapCodes(font.src)] : [])));
	for (const char of text) {
		const code = char.codePointAt(0) ?? 0;
		if (code > 0x20 && !/\s/u.test(char) && !covered.has(code)) return true;
	}
	return false;
}
