"use client";

import { DASHBOARD_HOME, ORGANIZATION_HOME } from "@everyfield/contracts/identity";
import { useRouter } from "next/navigation";
import { leavePage } from "../../components/save/leave.ts";
import { createContext, use, type ReactNode } from "react";
import { LazySettingsDialog } from "./LazySettingsDialog";
import type { DialogSection } from "./model";
import type { SectionKey, SectionSeed, SettingsViewer } from "./port";
import type { SettingsDialogProps } from "./SettingsDialog";
import type { SettingsStore } from "./settings.store";
import { SettingsProvider } from "./store";

export type SettingsDialogParts = {
	viewer: SettingsViewer;
	section: DialogSection | null;
	navigate: (key: SectionKey | null) => void;
	storeFor: (seed: SectionSeed | null) => SettingsStore;
	dialog: Pick<SettingsDialogProps, "hrefFor" | "pages" | "headerActions" | "onDeletionRequested">;
};

export const SettingsDialogContext = createContext<SettingsDialogParts | null>(null);

export function ProductSettingsDialog({ seed }: { seed: SectionSeed | null }) {
	const parts = use(SettingsDialogContext);
	if (!parts) return null;
	const { viewer, section, navigate, storeFor, dialog } = parts;
	return (
		<SettingsProvider key={`${viewer.accountId}-${viewer.context}`} store={storeFor(seed)} viewer={viewer}>
			<LazySettingsDialog section={section} onNavigate={navigate} {...dialog} />
		</SettingsProvider>
	);
}

export function SeatsDialog({ children, description }: { children: ReactNode; description: string | null }) {
	const parts = use(SettingsDialogContext);
	if (!parts) return children;
	return (
		<SeatsPanel parts={parts} description={description}>
			{children}
		</SeatsPanel>
	);
}

function SeatsPanel({
	parts,
	children,
	description,
}: {
	parts: SettingsDialogParts;
	children: ReactNode;
	description: string | null;
}) {
	const router = useRouter();
	const { viewer, storeFor, dialog } = parts;
	const home = viewer.context === "organization" ? ORGANIZATION_HOME : DASHBOARD_HOME;
	return (
		<SettingsProvider store={storeFor(null)} viewer={viewer}>
			<LazySettingsDialog
				{...dialog}
				section="seats"
				seatsDescription={description}
				slots={{ seats: children, sharing: null }}
				pages={undefined}
				onNavigate={(key) => leavePage(() => router.push(key ? dialog.hrefFor(key) : home))}
			/>
		</SettingsProvider>
	);
}
