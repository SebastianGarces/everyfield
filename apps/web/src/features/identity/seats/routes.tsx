import { requireActor } from "@/server/sign-in";
import { LockKeyIcon } from "@hugeicons/core-free-icons";
import { Card, PageHeader, StatePanel } from "@everyfield/ui/controls";
import type { Metadata } from "next";
import { NotAvailable } from "../../access/AccessStates";
import { AFTER_SIGN_IN } from "../SignInScreen";
import { loadSeats, workspaceViewer } from "./server";
import { parseSeats } from "./model";
import { SettingsPageDialog } from "../../settings/SettingsDialogSlot";
import { SeatsScreen } from "./SeatsScreen";

export const seatsMetadata: Metadata = { title: "Seats and invitations", robots: { index: false, follow: false } };

export async function SeatsPage() {
	await requireActor("/settings/seats");
	const workspace = await workspaceViewer();
	if (workspace && !workspace.viewer.canManage)
		return (
			<div className="mx-auto flex max-w-[880px] flex-col gap-6">
				<PageHeader title="Seats and invitations" />
				<Card>
					<StatePanel
						tone="lock"
						icon={LockKeyIcon}
						title="Your seat can't see Seats and invitations"
						headingLevel="h2"
					>
						Your Member seat does not include the list of seats and invitations. Ask an Owner or Admin if you need to
						know who has access.
					</StatePanel>
				</Card>
			</div>
		);
	const read = await loadSeats(workspace);
	if (read.status !== "ready")
		return (
			<div className="py-12">
				<Card className="mx-auto max-w-[560px]">
					<NotAvailable scope="page" homeHref={AFTER_SIGN_IN} />
				</Card>
			</div>
		);
	const data = parseSeats(read);
	return (
		<SettingsPageDialog
			section="seats"
			description={
				data.canManage
					? `People who can sign in to ${data.workspaceName}. People in your directory do not need a seat.`
					: `People who can sign in to ${data.workspaceName}. Owners and Admins manage seats.`
			}
		>
			<SeatsScreen initial={data} />
		</SettingsPageDialog>
	);
}
