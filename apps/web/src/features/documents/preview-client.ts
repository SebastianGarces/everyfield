import { lost } from "@everyfield/contracts/common";
import { MIME, churchValues, fileName, previewReply, type Format, type PreviewReply } from "./model.ts";

export function bytesOf(encoded: string) {
	const binary = atob(encoded);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

export function downloadBytes(name: string, format: Format, encoded: string) {
	saveFile(new Blob([bytesOf(encoded)], { type: MIME[format] }), fileName(name, format));
}

export function saveFile(file: Blob, name: string) {
	const url = URL.createObjectURL(file);
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);
}

async function postPreview(
	templateId: string,
	format: Format,
	overrides: Record<string, string>,
	meetingId: string | null = null,
): Promise<PreviewReply> {
	try {
		const response = await fetch("/documents/preview", {
			method: "POST",
			headers: { accept: "application/json", "content-type": "application/json" },
			body: JSON.stringify({ templateId, format, overrides, ...(meetingId && { meetingId }) }),
		});
		const parsed = previewReply.safeParse(await response.json());
		return parsed.success ? parsed.data : lost;
	} catch {
		return lost;
	}
}

const renders = new Map<string, Promise<PreviewReply>>();
const KEPT = 24;

function remember(key: string, reply: Promise<PreviewReply>) {
	renders.set(key, reply);
	for (const old of renders.keys()) {
		if (renders.size <= KEPT) break;
		renders.delete(old);
	}
	void reply.then((settled) => {
		if (renders.get(key) === reply && (settled.status !== "ok" || !settled.value.artifact)) renders.delete(key);
	});
}

export type PreviewAlias = { key: string; church: Record<string, string> };

const sorted = (values: Record<string, string>) =>
	JSON.stringify(Object.entries(values).sort(([a], [b]) => (a < b ? -1 : 1)));

const printed = (reply: PreviewReply, church: Record<string, string>) =>
	reply.status === "ok" && sorted(churchValues(reply.value)) === sorted(church);

export function sharedPreview(
	key: string,
	templateId: string,
	format: Format,
	overrides: Record<string, string>,
	alias: PreviewAlias | null = null,
	meetingId: string | null = null,
): Promise<PreviewReply> {
	if (meetingId) return postPreview(templateId, format, overrides, meetingId);
	const known = renders.get(key);
	if (known) return known;
	const earlier = alias ? renders.get(alias.key) : undefined;
	const reply = earlier
		? earlier.then((settled) =>
				alias && printed(settled, alias.church) ? settled : postPreview(templateId, format, overrides),
			)
		: postPreview(templateId, format, overrides);
	remember(key, reply);
	if (alias && !earlier) remember(alias.key, reply);
	return reply;
}

export const RENDER_FAILED = "This file did not render. Nothing was saved.";
