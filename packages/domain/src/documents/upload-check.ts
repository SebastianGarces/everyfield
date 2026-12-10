import type { ChurchUploadFault, ChurchUploadType } from "@everyfield/contracts/documents";
import { inflateRawSync } from "node:zlib";

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
const COMMENT_MAX = 0xffff;
const CONTENT_TYPES = "[content_types].xml";
const CONTENT_TYPES_MAX = 4 * 1024 * 1024;
const MAIN_PART = { docx: "wordprocessingml.document.main+xml", xlsx: "spreadsheetml.sheet.main+xml" } as const;
const MACRO_PART = /(^|\/)(vbaproject[^/]*\.bin|vbadata\.xml)$|(^|\/)macrosheets\//;
const MACRO_TYPE = /macroenabled|vnd\.ms-office\.vba|macrosheet/;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff]);

export function uploadFault(source: Uint8Array, type: ChurchUploadType): ChurchUploadFault | null {
	const bytes = Buffer.from(source.buffer, source.byteOffset, source.byteLength);
	if (bytes.length === 0) return "empty";
	switch (type) {
		case "pdf":
			return bytes.subarray(0, 1024).includes("%PDF-") ? null : "content";
		case "png":
			return bytes.subarray(0, PNG.length).equals(PNG) ? null : "content";
		case "jpg":
			return bytes.subarray(0, JPEG.length).equals(JPEG) ? null : "content";
		case "docx":
		case "xlsx":
			return officeFault(bytes, MAIN_PART[type]);
	}
}

function officeFault(bytes: Buffer, mainPart: string): ChurchUploadFault | null {
	try {
		const parts = centralParts(bytes);
		const types = parts.find((part) => part.name === CONTENT_TYPES);
		if (!types) return "content";
		const xml = partText(bytes, types).toLowerCase();
		if (MACRO_TYPE.test(xml) || parts.some((part) => MACRO_PART.test(part.name))) return "macros";
		return xml.includes(mainPart) ? null : "content";
	} catch {
		return "content";
	}
}

type Part = { name: string; method: number; compressed: number; at: number };

function centralParts(bytes: Buffer): Part[] {
	let end = bytes.length - 22;
	const first = Math.max(0, end - COMMENT_MAX);
	while (end >= first && bytes.readUInt32LE(end) !== EOCD) end--;
	if (end < first) throw new Error("no zip directory");
	const count = bytes.readUInt16LE(end + 10);
	let at = bytes.readUInt32LE(end + 16);
	const parts: Part[] = [];
	for (let i = 0; i < count; i++) {
		if (bytes.readUInt32LE(at) !== CENTRAL) throw new Error("broken zip directory");
		const nameEnd = at + 46 + bytes.readUInt16LE(at + 28);
		parts.push({
			name: bytes
				.toString("utf8", at + 46, nameEnd)
				.replaceAll("\\", "/")
				.toLowerCase(),
			method: bytes.readUInt16LE(at + 10),
			compressed: bytes.readUInt32LE(at + 20),
			at: bytes.readUInt32LE(at + 42),
		});
		at = nameEnd + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
	}
	return parts;
}

function partText(bytes: Buffer, part: Part) {
	if (bytes.readUInt32LE(part.at) !== LOCAL) throw new Error("broken zip part");
	const from = part.at + 30 + bytes.readUInt16LE(part.at + 26) + bytes.readUInt16LE(part.at + 28);
	const raw = bytes.subarray(from, from + part.compressed);
	return (part.method === 0 ? raw : inflateRawSync(raw, { maxOutputLength: CONTENT_TYPES_MAX })).toString("utf8");
}
