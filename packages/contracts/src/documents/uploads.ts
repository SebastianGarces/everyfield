import { z } from "zod";

export const CHURCH_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const churchUploadType = z.enum(["pdf", "docx", "xlsx", "jpg", "png"]);
export type ChurchUploadType = z.infer<typeof churchUploadType>;

export const CHURCH_UPLOAD_TYPES: Record<ChurchUploadType, { label: string; mediaType: string; endings: string[] }> = {
	pdf: { label: "PDF", mediaType: "application/pdf", endings: ["pdf"] },
	docx: {
		label: "Word",
		mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		endings: ["docx"],
	},
	xlsx: {
		label: "Excel",
		mediaType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		endings: ["xlsx"],
	},
	jpg: { label: "JPEG", mediaType: "image/jpeg", endings: ["jpg", "jpeg"] },
	png: { label: "PNG", mediaType: "image/png", endings: ["png"] },
};

const MACRO_ENDINGS = new Set(["docm", "dotm", "xlsm", "xltm", "xlam", "xlsb", "pptm", "potm", "ppsm", "ppam"]);

const endingOf = (name: string) => /\.([^.]+)$/.exec(name.trim())?.[1]?.toLowerCase() ?? "";

export const churchUploadTypeOf = (mediaType: string) =>
	churchUploadType.options.find((type) => CHURCH_UPLOAD_TYPES[type].mediaType === mediaType) ?? null;
const typeOfName = (name: string) =>
	churchUploadType.options.find((type) => CHURCH_UPLOAD_TYPES[type].endings.includes(endingOf(name))) ?? null;

export const churchUploadFault = z.enum(["empty", "too_large", "type", "macros", "content"]);
export type ChurchUploadFault = z.infer<typeof churchUploadFault>;

const KINDS = "PDF, Word (.docx), Excel (.xlsx), JPEG or PNG";
export const CHURCH_UPLOAD_ACCEPTS = `${KINDS}, up to 10 MB`;
const FAULT_TEXT: Record<ChurchUploadFault, string> = {
	empty: "This file is empty.",
	too_large: "This file is over 10 MB.",
	type: "Everyfield cannot take this type of file.",
	macros: "This Office file can run macros, so Everyfield cannot take it.",
	content: "This file is damaged, locked with a password, or not the type its name says.",
};
export const churchUploadProblem = (fault: ChurchUploadFault) =>
	`${FAULT_TEXT[fault]} Choose a ${KINDS} file up to 10 MB.`;

export function checkChurchUpload(file: {
	name: string;
	size: number;
}): { type: ChurchUploadType } | { fault: ChurchUploadFault } {
	if (MACRO_ENDINGS.has(endingOf(file.name))) return { fault: "macros" };
	const type = typeOfName(file.name);
	if (!type) return { fault: "type" };
	if (file.size < 1) return { fault: "empty" };
	if (file.size > CHURCH_UPLOAD_MAX_BYTES) return { fault: "too_large" };
	return { type };
}

export function churchUploadDownloadName(title: string, type: ChurchUploadType) {
	const name = title.replace(/[\\/:*?"<>|\p{Cc}]/gu, "-").trim();
	return CHURCH_UPLOAD_TYPES[type].endings.includes(endingOf(name)) ? name : `${name}.${type}`;
}
