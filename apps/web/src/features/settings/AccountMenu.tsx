"use client";

import {
	LockKeyIcon,
	Logout01Icon,
	MessageEdit01Icon,
	ShieldUserIcon,
	UserIcon,
	UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { MenuItem, MenuLabel, MenuSeparator, toast } from "@everyfield/ui/controls";
import { Avatar } from "@everyfield/ui/display";
import { leavePage } from "../../components/save/leave.ts";
import { identityApi, loadPage } from "../identity/api";
import { SECTION_LABEL } from "./model";

export function AccountMenu({
	name,
	email,
	photo,
	detail,
	onAccount,
	checkIn = false,
	seats = true,
}: {
	name: string;
	email: string | null;
	photo?: string;
	detail: string;
	onAccount: () => void;
	checkIn?: boolean;
	seats?: boolean;
}) {
	async function signOut() {
		const result = await identityApi.signOut();
		if (result.status === "ok") loadPage("/signin");
		else toast({ message: "Unable to sign out. Check your connection and try again.", tone: "error" });
	}

	return (
		<>
			<div className="flex items-center gap-3 px-2.5 pt-2.5 pb-3">
				<Avatar name={name} src={photo} tone="green" decorative className="text-md" />
				<div className="min-w-0 [overflow-wrap:anywhere]">
					<div className="font-semibold text-ink">{name}</div>
					{email ? <div className="text-xs leading-[1.45] text-text-3">{email}</div> : null}
					{detail ? <div className="text-xs leading-[1.45] text-text-3">{detail}</div> : null}
				</div>
			</div>
			<MenuSeparator />
			<MenuLabel>Settings</MenuLabel>
			<MenuItem icon={UserIcon} onSelect={onAccount}>
				{SECTION_LABEL.account}
			</MenuItem>
			<MenuItem icon={MessageEdit01Icon} href="/feedback">
				Sent feedback
			</MenuItem>
			{seats ? (
				<MenuItem icon={UserMultipleIcon} href="/settings/seats">
					{SECTION_LABEL.seats}
				</MenuItem>
			) : null}
			<MenuItem icon={ShieldUserIcon} href="/settings/sharing">
				{SECTION_LABEL.sharing}
			</MenuItem>
			{checkIn ? (
				<>
					<MenuSeparator />
					<MenuItem icon={LockKeyIcon} href="/me/check-in">
						My weekly check-in
						<span className="ml-2 rounded-sm bg-violet-100 px-1.5 text-xs font-semibold text-violet-600">Private</span>
					</MenuItem>
				</>
			) : null}
			<MenuSeparator />
			<MenuItem icon={Logout01Icon} danger onSelect={() => leavePage(() => void signOut())}>
				Sign out
			</MenuItem>
		</>
	);
}
