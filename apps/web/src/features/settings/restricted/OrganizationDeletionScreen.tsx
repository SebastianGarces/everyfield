"use client";

import { cancelOrganizationDeletion, getOrganizationDeletionStatus, openOrganizationDeletion } from "../actions";
import type { DeletionPort, DeletionStatus, Reply } from "../port";
import { useBrowserZone } from "@everyfield/ui/foundations";
import { DeletionStatusScreen } from "./DeletionStatusScreen";

const PORT: DeletionPort = {
	open: openOrganizationDeletion,
	getStatus: getOrganizationDeletionStatus,
	cancel: cancelOrganizationDeletion,
};

export function OrganizationDeletionScreen({
	initial,
	requestedUntil,
}: {
	initial: Promise<Reply<DeletionStatus>>;
	requestedUntil: string | null;
}) {
	return (
		<DeletionStatusScreen
			subject={{ kind: "organization" }}
			port={PORT}
			initial={initial}
			requestedUntil={requestedUntil}
			now={Date.now}
			zone={useBrowserZone() ?? "UTC"}
			signInHref="/signin"
		/>
	);
}
