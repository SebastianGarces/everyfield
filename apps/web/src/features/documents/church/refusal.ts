const MESSAGES: Record<string, string> = {
	access_denied: "Only an Owner or Admin of the church plant can do this.",
	unavailable: "This is not available any more. Reload the page.",
	conflict: "The document changed after this page opened. Reload the page and try again.",
	invalid_input: "That request is not valid.",
};
export const refusedWith = (code: string): { status: "refused"; message: string } => ({
	status: "refused",
	message: MESSAGES[code] ?? "Something went wrong. Nothing was changed.",
});

export const EXPORT_UNAVAILABLE =
	"This file could not be saved, so nothing was downloaded. Reload the page and try again.";
export const EXPORT_MESSAGES: Record<string, string> = {
	render_failed: "Everyfield could not make this file, so nothing was saved or downloaded. Try again in a moment.",
	unavailable: EXPORT_UNAVAILABLE,
	conflict: "The document changed after this page opened, so nothing was saved. Reload the page and try again.",
	access_denied: "You no longer have access to this document, so nothing was saved.",
	invalid_input: "That format is not offered for this document, so nothing was saved.",
	exports_paused:
		"Saving exports is paused for now, so nothing was saved or downloaded. Exports you saved earlier still download. Try again later.",
};

const UPLOAD_MESSAGES: Record<string, string> = {
	access_denied: "Only an Owner or Admin of the church plant can upload a file, so nothing was saved.",
	conflict:
		"This file is already in the library from your earlier try, under the name it had then. Close this to see it there.",
	deleted: "This file was uploaded and then deleted. Choose the file again to upload it once more.",
};
export const BAD_FILE = "bad_file";
export function refusedUpload(error: { code: string; details?: object }) {
	const issues =
		error.details && "issues" in error.details ? (error.details.issues as { path: string; problem: string }[]) : [];
	const problem = issues.find((issue) => issue.path === "file")?.problem;
	if (problem) return { status: "refused", code: BAD_FILE, reason: problem } as const;
	const reason =
		UPLOAD_MESSAGES[error.code] ??
		"Everyfield could not store this file, so nothing was saved. Your file and its name are still here. Try again.";
	return { status: "refused", code: error.code, reason } as const;
}
