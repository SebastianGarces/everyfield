import type { ReactElement } from "react";
import type { SitePath } from "@everyfield/contracts/identity";
import type { viewerOf } from "./mount.ts";
import { Card } from "@everyfield/ui/controls";
import { NotAvailable } from "../access/AccessStates";

type Entry = Awaited<ReturnType<typeof viewerOf>>;
export type SharingViewer = Extract<Entry, { kind: "viewer" }>;

export async function sharingEntry(
	who: Entry,
	signIn: (returnTo: SitePath) => ReactElement,
	load: (viewer: SharingViewer) => Promise<{ residencies: unknown[]; content: ReactElement }>,
) {
	if (who.kind === "signed_out") return signIn("/settings/sharing");
	const refused = (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<NotAvailable scope="page" homeHref="/onboarding" />
			</Card>
		</div>
	);
	if (who.kind !== "viewer") return refused;
	const { residencies, content } = await load(who);
	return who.viewer.kind === "account" && residencies.length === 0 ? refused : content;
}
