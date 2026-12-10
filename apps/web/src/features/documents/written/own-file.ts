import { saveFile } from "../preview-client.ts";

export type OwnFormat = "pdf" | "docx";

export const ownFileHref = (documentId: string, format: OwnFormat, version: number | null = null) =>
	`/documents/written/${documentId}/file?format=${format}${version === null ? "" : `&version=${version}`}`;

function nameIn(disposition: string | null) {
	const found = /filename\*=UTF-8''([^;]+)/.exec(disposition ?? "")?.[1];
	return found ? decodeURIComponent(found) : null;
}

export async function downloadOwnFile(documentId: string, format: OwnFormat, version: number | null) {
	try {
		const response = await fetch(ownFileHref(documentId, format, version), { cache: "no-store" });
		if (!response.ok || response.redirected) return false;
		saveFile(await response.blob(), nameIn(response.headers.get("content-disposition")) ?? `document.${format}`);
		return true;
	} catch {
		return false;
	}
}
