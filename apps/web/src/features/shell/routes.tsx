import { ownResidencyLinks } from "../organizations/mount";
import { evryAvailable } from "@everyfield/db/provider";
import { serverEnv } from "@/server/config";
import type { Metadata } from "next";
import { RealRespond, WithdrawnOrganizationRequest } from "../organizations/RealRespond";
import { getViewer, organizationSeat } from "@/server/request-context";
import { avatarRoute } from "@everyfield/contracts/settings";
import type { ReactNode } from "react";
import { settingsViewerOf } from "../settings/server";
import { ProductFrame } from "./ProductFrame.tsx";

export async function ProductFrameLayout({
	children,
	settings: settingsDialog,
}: {
	children: ReactNode;
	settings?: ReactNode;
}) {
	const v = await getViewer();
	const settings = settingsViewerOf(v);
	const live =
		v.status === "active" && v.authority?.actor.context.kind === "account"
			? (await ownResidencyLinks()).find((l) => l.sharing.status === "active")
			: undefined;
	const residency = live ? { organizationName: live.organizationName } : null;
	return (
		<ProductFrame
			name={v.displayName ?? "You"}
			photo={v.avatar ? avatarRoute(v.avatar) : undefined}
			settings={settings}
			settingsDialog={settingsDialog}
			residency={residency}
			churchZone={v.status === "active" ? v.zone : "UTC"}
			discovery={v.discovery}
			evryAvailable={evryAvailable(serverEnv())}
			unconfirmedEmail={v.verified ? null : v.email}
		>
			{children}
		</ProductFrame>
	);
}

export const respondMetadata: Metadata = { title: "Connection request", robots: { index: false, follow: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function RespondPage({ searchParams }: { searchParams: Search }) {
	const raw = (await searchParams).invitation;
	const seat = await organizationSeat();
	return (
		<RealRespond
			invitationId={typeof raw === "string" ? raw : null}
			withdrawnPage={
				seat ? (
					<ProductFrameLayout>
						<WithdrawnOrganizationRequest />
					</ProductFrameLayout>
				) : null
			}
		/>
	);
}
