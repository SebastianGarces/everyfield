import { signIn } from "@/server/sign-in";
import { earlyAccessInvitationList } from "@everyfield/contracts/identity";
import { Card, PageHeader, StatePanel } from "@everyfield/ui/controls";
import { LockKeyIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { EarlyAccessScreen } from "./EarlyAccessScreen";
import { loadEarlyAccess } from "./server";

export const earlyAccessMetadata: Metadata = { title: "Early access", robots: { index: false, follow: false } };

export async function EarlyAccessPage() {
	const read = await loadEarlyAccess();
	if (read.status === "signed_out") signIn("/early-access");
	if (read.status === "closed")
		return (
			<div className="mx-auto flex max-w-[880px] flex-col gap-6">
				<PageHeader title="Early access" />
				<Card>
					<StatePanel tone="lock" icon={LockKeyIcon} title="Early access is for the Everyfield team" headingLevel="h2">
						Only Everyfield staff create early-access invitations. A church role does not give that access.
					</StatePanel>
				</Card>
			</div>
		);
	return <EarlyAccessScreen initial={earlyAccessInvitationList.parse(read.list)} origin={read.origin} />;
}
