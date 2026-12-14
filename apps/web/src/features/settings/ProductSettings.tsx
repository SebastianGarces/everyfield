"use client";

import { brandAssetPath } from "@everyfield/contracts/common";
import { DASHBOARD_HOME } from "@everyfield/contracts/identity";
import { avatarRoute } from "@everyfield/contracts/settings";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { currentAddress, onTraversal, usePath, writeAddress } from "../../components/location.ts";
import { loadPage } from "../identity/api";
import { saveDefaultSource, saveSourceOrder } from "../wiki/actions";
import { readDefaultSource, readSourceOrder } from "../wiki/fetch.ts";
import { saveRegion } from "./region";
import { SettingsGuide } from "../wiki/chrome.tsx";
import { finalizeAssetUpload, requestAssetUpload, resetBrand, saveBrand } from "./brand/actions";
import { uploadBytes } from "./brand/bytes";
import {
	changePassword,
	finalizeAvatar,
	previewPersonalTimezone,
	previewPlantTimezone,
	removeAvatar,
	requestAccountDeletion,
	requestAvatarUpload,
	requestEmailChange,
	requestOrganizationDeletion,
	requestWorkspaceDeletion,
	saveChurch,
	saveSection,
	setPersonalTimezone,
	setLeadPlanter,
	setPlantTimezone,
} from "./actions";
import { getSection, getBrand, suggestColors, readLead, readRegion, suggestRegion } from "./fetch.ts";
import { uploadAvatarBytes } from "./flows/avatarBytes";
import { sectionAt, type DialogSection } from "./model";
import type { DeletionStatus, SectionKey, SectionSeed, SettingsPort, SettingsViewer } from "./port";
import { settingsDialog } from "./LazySettingsDialog";
import type { SettingsDialogParts } from "./SettingsDialogSlot";
import { createSettingsStore, type SettingsStore } from "./settings.store";

const PORT: SettingsPort = {
	getSection,
	saveSection,
	saveChurch,
	previewPlantTimezone,
	setPlantTimezone,
	brand: {
		get: getBrand,
		save: saveBrand,
		reset: resetBrand,
		requestUpload: requestAssetUpload,
		uploadBytes,
		finalizeUpload: finalizeAssetUpload,
		suggestColors,
		assetSrc: brandAssetPath,
	},
	wiki: { read: readSourceOrder, save: saveSourceOrder },
	wikiDefault: { read: readDefaultSource, save: saveDefaultSource },
	region: { read: readRegion, suggest: suggestRegion, save: saveRegion },
	lead: { read: readLead, save: setLeadPlanter },
	flows: {
		avatar: { requestAvatarUpload, uploadAvatarBytes, finalizeAvatar, removeAvatar, avatarSrc: avatarRoute },
		requestEmailChange,
		changePassword,
		previewPersonalTimezone,
		setPersonalTimezone,
		requestAccountDeletion,
		requestWorkspaceDeletion,
		requestOrganizationDeletion,
	},
};
const hrefFor = (key: SectionKey) => `/settings/${key}`;

const pathOf = (href: string | null) => href?.split("?")[0] ?? null;

export function useProductSettings(viewer: SettingsViewer | null, seedFits: boolean) {
	const path = usePath();
	const router = useRouter();
	const section = sectionAt(path, viewer);
	const [underneath, setUnderneath] = useState<string | null>(null);
	// Seats owns a routed dialog. Its page cannot be restored with a history-only write.
	const page = path === "/settings/seats" ? null : path;
	if (!section && pathOf(underneath) !== page) setUnderneath(page);

	const refreshAfterClose = useRef<(() => void) | null>(null);
	const refreshUnderneath = useCallback(() => {
		const refresh = refreshAfterClose.current;
		refreshAfterClose.current = null;
		refresh?.();
	}, []);
	const refreshOnClose =
		<A extends unknown[], R extends { status: string }>(save: (...args: A) => Promise<R>) =>
		async (...args: A) => {
			const reply = await save(...args);
			if (reply.status === "ok" && !refreshAfterClose.current) {
				const stop = onTraversal(() => {
					if (!sectionAt(window.location.pathname, viewer)) refreshUnderneath();
				});
				refreshAfterClose.current = () => {
					stop();
					router.refresh();
				};
			}
			return reply;
		};
	const [port] = useState<SettingsPort>(() => ({
		...PORT,
		saveChurch: refreshOnClose(PORT.saveChurch),
		wiki: { ...PORT.wiki, save: refreshOnClose(PORT.wiki.save) },
		wikiDefault: { ...PORT.wikiDefault, save: refreshOnClose(PORT.wikiDefault.save) },
	}));

	const navigate = useCallback(
		(key: SectionKey | null) => {
			if (key)
				settingsDialog.whenLoaded(() => {
					if (!section) setUnderneath(currentAddress());
					writeAddress(hrefFor(key));
				});
			else if (underneath) {
				writeAddress(underneath);
				refreshUnderneath();
			} else router.push(viewer?.context === "plant" ? DASHBOARD_HOME : "/settings/sharing");
		},
		[section, underneath, refreshUnderneath, router, viewer],
	);

	const held = useRef<{ key: string; store: SettingsStore } | null>(null);
	const storeFor = useCallback(
		(seed: SectionSeed | null) => {
			const key = viewer ? `${viewer.accountId}-${viewer.context}` : "";
			if (held.current?.key !== key)
				held.current = { key, store: createSettingsStore({ port, seed: seedFits ? seed : null }) };
			return held.current.store;
		},
		[viewer, port, seedFits],
	);

	const parts = useMemo<SettingsDialogParts | null>(
		() =>
			viewer
				? {
						viewer,
						section,
						navigate,
						storeFor,
						dialog: {
							hrefFor,
							pages: { sections: ["seats", "sharing"], open: (key: SectionKey) => router.push(hrefFor(key)) },
							headerActions: <SettingsGuide />,
							onDeletionRequested: (status: DeletionStatus | null) => loadPage(deletionPage(status)),
						},
					}
				: null,
		[viewer, section, navigate, router, storeFor],
	);
	return { parts, open: (key: DialogSection) => navigate(key) };
}

function deletionPage(status: DeletionStatus | null): string {
	const page =
		status?.subject.kind === "plant"
			? "/workspace-deletion"
			: status?.subject.kind === "organization"
				? "/organization-deletion"
				: "/account-deletion";
	if (status?.status !== "pending_deletion") return page;
	const query = new URLSearchParams({ until: status.cancelUntil });
	if (status.organizationZone) query.set("zone", status.organizationZone);
	return `${page}?${query}`;
}
