"use client";

import { MailValidation01Icon } from "@hugeicons/core-free-icons";
import { createDebouncer, EvryBot, useHydrated } from "@everyfield/ui/foundations";
import { Sheet, StatePanel } from "@everyfield/ui/controls";
import { Suspense, useState, type ReactNode } from "react";
import { lazyModule, LoadFailed, Opened, useLazyModule, type Failure } from "@/components/lazy";
import { storeContext, useLocalStore, useStore } from "@/components/store";
import * as api from "./api.ts";
import { createEvryPanelStore, type EvryPanelState, type EvryPort } from "./EvryPanel.store.ts";
import { stageAvatar } from "./PhotoAttach.tsx";
import { putFile, type Attaches } from "./attachments.ts";

const HELD = "ef-evry-held-draft";

function heldDraft() {
	if (typeof window === "undefined") return null;
	try {
		return window.sessionStorage.getItem(HELD);
	} catch {
		return null;
	}
}

function holdDraft(draft: string | null) {
	try {
		if (draft === null) window.sessionStorage.removeItem(HELD);
		else window.sessionStorage.setItem(HELD, draft);
	} catch {
		return;
	}
}

const PORT: EvryPort = {
	...api,
	scheduleLive: (publish) => createDebouncer(1000 / 60).run(publish),
	stageAvatar,
	putFile,
	heldDraft,
	holdDraft,
	reloadPage: () => window.location.reload(),
};
export const Panel = storeContext<EvryPanelState>("EvryPanel");

const panel = lazyModule(() => import("./EvryPanel.tsx"));

type PanelProps = { inPlant: boolean; attaches: Attaches; context: string; available: boolean };

export function useEvryPanel({
	inPlant,
	canAttach = false,
	off = false,
	available,
	context,
	unconfirmed = null,
}: Omit<PanelProps, "attaches"> & { canAttach?: boolean; off?: boolean; unconfirmed?: string | null }) {
	const store = useLocalStore(() => createEvryPanelStore({ context, port: PORT }));
	const [noteOpen, setNoteOpen] = useState(false);
	const attaches = canAttach ? "church" : context === "account" ? "documents" : "photo";
	const hydrated = useHydrated();
	const open = useStore(store, (s) => s.open) && hydrated;
	if (unconfirmed !== null)
		return {
			open: noteOpen && hydrated,
			toggle: () => setNoteOpen((was) => !was),
			element: off ? null : (
				<EvrySheet open={noteOpen} onOpenChange={setNoteOpen}>
					<StatePanel icon={MailValidation01Icon} title="Confirm your email first" headingLevel="h3">
						Evry opens once your email is confirmed. Open the link we sent to{" "}
						<span className="font-medium text-ink">{unconfirmed}</span>, then come back here.
					</StatePanel>
				</EvrySheet>
			),
		};
	return {
		open,
		toggle: () => {
			if (store.getState().open) store.getState().actions.toggle();
			else panel.whenLoaded(() => store.getState().actions.show(true));
		},
		element: off ? null : (
			<Panel.Provider value={store}>
				<Opened open={open}>
					<Suspense fallback={null}>
						<Loaded inPlant={inPlant} attaches={attaches} context={context} available={available} />
					</Suspense>
				</Opened>
			</Panel.Provider>
		),
	};
}

function Loaded(props: PanelProps) {
	const loaded = useLazyModule(panel);
	if (loaded.module) return <loaded.module.EvryPanel {...props} />;
	return <Failed failure={loaded} />;
}

function EvrySheet({
	open,
	onOpenChange,
	onCloseAutoFocus,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCloseAutoFocus?: (event: Event) => void;
	children: ReactNode;
}) {
	return (
		<Sheet
			open={open}
			onOpenChange={onOpenChange}
			modal={false}
			onCloseAutoFocus={onCloseAutoFocus}
			size="xl"
			title={
				<span className="flex items-center gap-3">
					<EvryBot size="md" mood="idle" />
					Evry
				</span>
			}
			description="Reads and drafts. You approve every change."
		>
			{children}
		</Sheet>
	);
}

function Failed({ failure }: { failure: Failure }) {
	const open = Panel.useSelect((s) => s.open);
	const show = Panel.useSelect((s) => s.actions.show);
	return (
		<EvrySheet open={open} onOpenChange={show} onCloseAutoFocus={failure.keepFocusOnRetry}>
			<LoadFailed what="Evry" retry={failure.retry} />
		</EvrySheet>
	);
}
