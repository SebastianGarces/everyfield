import { readsFrom, refusalAs } from "../../components/get-reads.ts";
import { exportResult, writtenOutcome, type ExportResult, type Format, type WrittenView } from "./model.ts";
import type { DocumentOutcome } from "./outcome.ts";
import type { GET } from "./read.ts";
import { lost } from "@everyfield/contracts/common";

const get = readsFrom<typeof GET>("/documents/read");

export const resolveDocument = (templateId: string, format: Format) => get("resolved", { templateId, format });
export const loadMeetingChoices = (templateId: string) => get("meetings", { templateId });
export const listSavedDocuments = () => get("saved");
export const loadWrittenDocuments = () => get("written");
export const loadMyDocuments = () => get("mine");
export const loadCopySources = () => get("sources");
export const loadVersions = (documentId: string) => get("versions", { documentId });
export const loadVersion = (documentId: string, version: number) => get("version", { documentId, version });
export const listChurchTemplates = () => get("templates");
export const compareWithTemplate = (documentId: string) => refusalAs(get("compare", { documentId }), () => lost);
export const downloadSavedDocument = (documentId: string) => get("download", { documentId });

export async function requestExport(
	documentId: string,
	body: { revision: string; format: string; requestKey: string },
): Promise<ExportResult> {
	try {
		const response = await fetch(`/documents/church/${documentId}/exports`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify(body),
		});
		if (!response.ok) return lost;
		const parsed = exportResult.safeParse(await response.json());
		return parsed.success ? parsed.data : lost;
	} catch {
		return lost;
	}
}

export async function importWritten(file: File, params: Record<string, string>): Promise<DocumentOutcome<WrittenView>> {
	try {
		const response = await fetch(`/documents/written/import?${new URLSearchParams(params)}`, {
			method: "POST",
			headers: { "content-type": "application/octet-stream" },
			body: file,
		});
		if (!response.ok) return lost;
		const parsed = writtenOutcome.safeParse(await response.json());
		return parsed.success ? parsed.data : lost;
	} catch {
		return lost;
	}
}
