import { readsFrom } from "../../components/get-reads.ts";
import { WELCOME_FAILED, type Welcome } from "./model.ts";
import type { GET } from "./read.ts";

const get = readsFrom<typeof GET>("/onboarding/read");

export async function loadOnboardingEntry() {
	const r = await get("entry");
	if (r.status !== "ok") throw new Error(`onboarding entry read ${r.status}`);
	return r.value;
}

export async function loadWelcome(): Promise<Welcome> {
	const r = await get("welcome");
	return r.status === "ok" ? r.value : WELCOME_FAILED;
}
