import { BAD_FILE } from "./refusal.ts";
import { churchUploadProblem, checkChurchUpload } from "@everyfield/contracts/documents";
import { sendTwice } from "../../../components/save/model.ts";
import { putFile, type SignedPut } from "../../../components/save/put-file.ts";
import { saveChurchUpload, signChurchUpload } from "./actions.ts";

export type ChosenFile = {
	file: File;
	requestKey: string;
	signed: SignedPut | null;
	signedAt: number;
	stored: boolean;
};
export type UploadStep = { at: "sending"; share: number } | { at: "saving" };
export type UploadResult = { status: "uploaded" } | { status: "refused"; message: string; badFile: boolean };

const NOTHING_SAVED =
	"The upload did not finish, so nothing was saved. Your file and its name are still here. Try again.";
const UNCONFIRMED =
	"The connection dropped before Everyfield could confirm the upload. Try again: the file is added only once.";
const refused = (message: string, code?: string): UploadResult => ({
	status: "refused",
	message,
	badFile: code === BAD_FILE,
});
const PUT_MARGIN_MS = 30_000;
const STORED_FOR_MS = 10 * 60_000;

export const chosenFile = (file: File): ChosenFile => ({
	file,
	requestKey: crypto.randomUUID(),
	signed: null,
	signedAt: 0,
	stored: false,
});

export function fileProblem(file: File) {
	const checked = checkChurchUpload(file);
	return "fault" in checked ? churchUploadProblem(checked.fault) : null;
}

export const suggestedName = (file: File) =>
	file.name
		.replace(/\.[^.]+$/, "")
		.trim()
		.slice(0, 200)
		.trim();

const usable = (chosen: ChosenFile): chosen is ChosenFile & { signed: SignedPut } =>
	!!chosen.signed &&
	(chosen.stored
		? Date.now() - chosen.signedAt < STORED_FOR_MS
		: Date.parse(chosen.signed.expiresAt) - Date.now() > PUT_MARGIN_MS);

export async function uploadFile(
	chosen: ChosenFile,
	title: string,
	onStep: (step: UploadStep) => void,
): Promise<UploadResult> {
	const { file, requestKey } = chosen;
	onStep({ at: "sending", share: 0 });
	let signed = usable(chosen) ? chosen.signed : null;
	if (!signed) {
		const issued = await sendTwice(() => signChurchUpload({ fileName: file.name, byteLength: file.size }));
		if (issued.status === "lost") return refused(NOTHING_SAVED);
		if (issued.status === "refused") return refused(issued.reason ?? NOTHING_SAVED, issued.code);
		signed = issued.value;
		Object.assign(chosen, { signed, signedAt: Date.now(), stored: false });
	}
	const { uploadId } = signed;
	if (!chosen.stored) {
		const put = await putFile(signed, file, (share) => onStep({ at: "sending", share }));
		if (put === "refused") chosen.signed = null;
		if (put !== "stored") return refused(NOTHING_SAVED);
		chosen.stored = true;
	}
	onStep({ at: "saving" });
	const saved = await sendTwice(() => saveChurchUpload({ uploadId, title, requestKey }));
	if (saved.status === "ok") return { status: "uploaded" };
	if (saved.status === "lost") return refused(UNCONFIRMED);
	chosen.signed = null;
	return refused(saved.reason ?? NOTHING_SAVED, saved.code);
}
