"use client";

import { cancelWorkspaceDeletion, getWorkspaceDeletionStatus, openWorkspaceDeletion } from "../actions";
import type { DeletionPort, DeletionStatus, Reply } from "../port";
import { useBrowserZone } from "@everyfield/ui/foundations";
import { DeletionStatusScreen } from "./DeletionStatusScreen";

const PORT: DeletionPort = {
	open: openWorkspaceDeletion,
	getStatus: getWorkspaceDeletionStatus,
	cancel: cancelWorkspaceDeletion,
};

export function WorkspaceDeletionScreen({
	initial,
	requestedZone,
	requestedUntil,
}: {
	initial: Promise<Reply<DeletionStatus>>;
	requestedZone: string;
	requestedUntil: string | null;
}) {
	return (
		<DeletionStatusScreen
			subject={{ kind: "workspace" }}
			port={PORT}
			initial={initial}
			requestedZone={requestedZone}
			requestedUntil={requestedUntil}
			now={Date.now}
			zone={useBrowserZone() ?? "UTC"}
			signInHref="/signin"
		/>
	);
}
