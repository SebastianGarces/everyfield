"use client";

import type { AppAssetPath } from "@everyfield/contracts/common";
import { BookOpen02Icon, MessageEdit01Icon, Settings02Icon } from "@hugeicons/core-free-icons";
import { DASHBOARD_HOME, DISCOVERY_HOME, LANDING_ROUTE, ORGANIZATION_HOME } from "@everyfield/contracts/identity";
import { Toaster } from "@everyfield/ui/controls";
import { initials } from "@everyfield/ui/display";
import { useViewerZone } from "@everyfield/ui/foundations";
import { AppShell, RoleBanner, type ShellNav } from "@everyfield/ui/shell";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { FrameActionsContext } from "../../components/FrameActions.tsx";
import { ChurchZoneContext, frameZone } from "../../components/church-zone.ts";
import { EvryOpenerContext } from "../../components/evry-opener.ts";
import { useEvryPanel } from "../evry/conversation/panel.tsx";
import { FeedbackOverlay, whenFeedbackLoaded } from "../feedback/FeedbackOverlay.tsx";
import { OwnSeatContext } from "../identity/seat-context.ts";
import { evryOff, hasCheckIn } from "../intelligence/path.ts";
import { useNotificationBell } from "../notifications/Bell.tsx";
import { NotificationsProvider } from "../notifications/feed.tsx";
import { AccountMenu } from "../settings/AccountMenu";
import { firstSection } from "../settings/model";
import { SettingsOpenerContext } from "../settings/opener";
import { shellNav } from "./nav.ts";
import { ResidencyContext, useResidency, type ResidencyState } from "../residency/context.ts";
import type { SettingsViewer } from "../settings/port";
import { useProductSettings } from "../settings/ProductSettings";
import { ProductSettingsDialog, SettingsDialogContext } from "../settings/SettingsDialogSlot";
import type { Role } from "../people/server.ts";
import { useWikiChrome, WikiChrome } from "../wiki/chrome.tsx";

const ROLE: Record<Role, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const PEOPLE_SEARCH = ["/people", "/organization/pipeline"];

type FrameProps = {
	name: string;
	greeting: string;
	photo?: AppAssetPath;
	settings: SettingsViewer | null;
	settingsDialog?: ReactNode;
	residency?: { organizationName: string } | null;
	churchZone: string;
	discovery?: boolean;
	evryAvailable: boolean;
	email: string | null;
	verified: boolean;
	children: ReactNode;
};

export function ProductFrame({ settings: initial, residency = null, churchZone, ...props }: FrameProps) {
	const [feedback, setFeedback] = useState(false);
	const report = useCallback(() => whenFeedbackLoaded(() => setFeedback(true)), []);
	const [left, setLeft] = useState<{ from: typeof residency } | null>(null);
	const ended = left !== null && left.from === residency;
	const residencyState = useMemo<ResidencyState>(
		() => ({ linked: residency !== null && !ended, ended, left: () => setLeft({ from: residency }) }),
		[residency, ended],
	);
	const [own, setOwn] = useState({ from: initial, settings: initial });
	const settings = own.from === initial ? own.settings : initial;
	const change = useCallback(
		(role: Role | null) =>
			setOwn(() => ({
				from: initial,
				settings:
					!settings || settings.context === "account"
						? settings
						: role === null
							? { context: "account", accountId: settings.accountId }
							: { ...settings, role },
			})),
		[initial, settings],
	);
	const zone = frameZone(settings !== null && settings.context !== "account", churchZone, useViewerZone());
	return (
		<>
			<Toaster />
			<ChurchZoneContext value={zone}>
				<OwnSeatContext value={change}>
					<ResidencyContext value={residencyState}>
						<NotificationsProvider
							account={initial && !(initial.context === "account" && initial.signup) ? initial.accountId : ""}
						>
							<WikiChrome onFeedback={report}>
								<Frame
									feedback={feedback}
									setFeedback={setFeedback}
									report={report}
									{...props}
									settings={settings}
									seedFits={settings === initial}
								/>
							</WikiChrome>
						</NotificationsProvider>
					</ResidencyContext>
				</OwnSeatContext>
			</ChurchZoneContext>
		</>
	);
}

function Frame({
	feedback,
	setFeedback,
	report,
	greeting,
	name,
	photo,
	settings,
	settingsDialog,
	seedFits,
	discovery = false,
	evryAvailable,
	email,
	verified,
	children,
}: Omit<FrameProps, "churchZone"> & {
	seedFits: boolean;
	feedback: boolean;
	setFeedback: (open: boolean) => void;
	report: () => void;
}) {
	const dialog = useProductSettings(settings, seedFits);
	const pathname = usePathname();
	const privatePage = evryOff(pathname, settings);
	const role = settings && settings.context !== "account" ? settings.role : null;
	const evry = useEvryPanel({
		inPlant: settings?.context === "plant",
		canAttach: settings?.context === "plant" && (role === "owner" || role === "admin"),
		off: privatePage,
		available: evryAvailable,
		unconfirmed: verified ? null : email,
		context:
			settings?.context === "plant"
				? `plant:${settings.plant.id}`
				: settings?.context === "organization"
					? `organization:${settings.organization.id}`
					: "account",
	});
	const { open: evryOpen, toggle: toggleEvry } = evry;
	const openEvry = useCallback(() => {
		if (!evryOpen) toggleEvry();
	}, [evryOpen, toggleEvry]);
	const bell = useNotificationBell();
	const wiki = useWikiChrome();
	const { linked } = useResidency();
	const account = !settings || settings.context === "account";
	const banner =
		settings?.context === "plant" && role === "member" ? (
			<RoleBanner>
				You have a Member seat. You can read what your seat allows and work on tasks assigned to you. Other changes need
				an Owner or Admin.
			</RoleBanner>
		) : null;
	const settingsLink = {
		kind: "link",
		key: "settings",
		label: "Settings",
		href: "/settings",
		icon: Settings02Icon,
		onNavigate: settings
			? (event: { preventDefault: () => void }) => {
					event.preventDefault();
					dialog.open(firstSection(settings));
				}
			: undefined,
	} as const;
	const frameActions = useMemo(
		() => ({
			greeting,
			overview: pathname === "/overview",
			report,
		}),
		[greeting, pathname, report],
	);
	const feedbackAction = {
		kind: "action",
		key: "feedback",
		label: "Send feedback",
		icon: MessageEdit01Icon,
		onSelect: frameActions.report,
	} as const;
	const organization = settings?.context === "organization";
	const rail = shellNav(
		organization
			? { context: "organization" }
			: settings?.context === "plant"
				? { context: "plant", role: settings.role }
				: settings
					? { context: "account", residencyLinked: linked, discovery }
					: { context: "pending" },
	);
	const guide = {
		kind: "action",
		key: "guide",
		label: "Guide",
		icon: BookOpen02Icon,
		onSelect: () => wiki?.toggleGuide(),
		expanded: wiki?.guideOpen,
	} as const;
	const nav: ShellNav = {
		main: rail.main,
		pages: rail.pages.map((p) => (p.key === "notifications" ? { ...p, onNavigate: bell.refresh } : p)),
		tools: rail.guide ? [feedbackAction, guide, settingsLink] : [feedbackAction, settingsLink],
	};
	const onSearch = pathname.startsWith("/wiki")
		? () => wiki?.openSearch()
		: pathname === "/tasks" && settings?.context === "plant"
			? () => document.querySelector<HTMLInputElement>("[data-task-search]")?.focus()
			: PEOPLE_SEARCH.includes(pathname)
				? () => document.querySelector<HTMLInputElement>("[data-people-search]")?.focus()
				: undefined;
	const seat = role ? `${ROLE[role]} seat` : "";
	return (
		<AppShell
			nav={nav}
			user={{ name, initials: initials(name), detail: role ? ROLE[role] : "", photo }}
			userMenu={
				<AccountMenu
					name={name}
					email={email}
					photo={photo}
					detail={seat}
					onAccount={() => dialog.open("account")}
					checkIn={hasCheckIn(settings)}
					seats={!discovery && role !== "member"}
				/>
			}
			homeHref={
				organization
					? ORGANIZATION_HOME
					: discovery
						? DISCOVERY_HOME
						: account
							? linked
								? "/my-residency"
								: LANDING_ROUTE
							: DASHBOARD_HOME
			}
			unread={bell.unread}
			width="wide"
			onSearch={onSearch}
			onNotifications={bell.open}
			notificationsOpen={bell.expanded}
			onAskEvry={privatePage ? undefined : evry.toggle}
			askEvryOpen={privatePage ? undefined : evry.open}
			askEvryShortcut="Meta+J Control+J"
			banner={banner}
		>
			<SettingsDialogContext value={dialog.parts}>
				<SettingsOpenerContext value={dialog.open}>
					<EvryOpenerContext value={privatePage ? null : openEvry}>
						<FrameActionsContext value={frameActions}>{children}</FrameActionsContext>
					</EvryOpenerContext>
				</SettingsOpenerContext>
				{settingsDialog ?? <ProductSettingsDialog seed={null} />}
			</SettingsDialogContext>
			{evry.element}
			{bell.element}
			<FeedbackOverlay open={feedback} onOpenChange={setFeedback} name={name} />
		</AppShell>
	);
}
