import type { AppAssetPath } from "@everyfield/contracts/common";
import { readsFrom } from "../../../components/get-reads.ts";
import type { GET as Reminder } from "./reminder-read.ts";
import type { GET } from "./read.ts";

const get = readsFrom<typeof GET>("/api/evry/photos");

export async function readOwnPhoto(): Promise<{ src: AppAssetPath | null }> {
	const r = await get("ownPhoto");
	return { src: r.status === "ok" ? r.value : null };
}

export async function readRowPhotos(personIds: string[]): Promise<Record<string, AppAssetPath>> {
	const r = await get("photos", { personIds });
	return r.status === "ok" ? r.value : {};
}

const reminder = readsFrom<typeof Reminder>("/api/evry/reminder");

export async function readReminder(context: string) {
	const reply = await reminder("leaders", context);
	return reply.status === "ok" ? reply.value : null;
}
