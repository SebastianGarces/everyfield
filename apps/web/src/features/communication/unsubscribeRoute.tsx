import { describeMessagesOptOut } from "@everyfield/domain/communication";
import type { Metadata } from "next";
import { UnsubscribeScreen, type UnsubscribeView } from "./UnsubscribeScreen.tsx";
import { unsubscribeCall } from "./unsubscribe.ts";

export const unsubscribeMetadata: Metadata = {
	title: "Unsubscribe",
	robots: { index: false, follow: false },
	referrer: "no-referrer",
};

export const churchEmailPreferencesMetadata: Metadata = { ...unsubscribeMetadata, title: "Email preferences" };

export async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
	const token = (await params).token;
	return <UnsubscribeScreen token={token} view={await describe(token)} />;
}

export async function ChurchEmailPreferencesPage({ params }: { params: Promise<{ token: string }> }) {
	const token = (await params).token;
	return <UnsubscribeScreen token={token} view={await describe(token)} preferences />;
}

async function describe(token: string): Promise<UnsubscribeView> {
	const r = await unsubscribeCall(({ db, ring }) => describeMessagesOptOut(db, ring, () => new Date(), { token }));
	if (r.status === "lost") return { state: "unavailable" };
	if (r.status === "refused") return r.code === "unavailable" ? { state: "unavailable" } : { state: "invalid" };
	return { state: "open", ...r.value };
}
