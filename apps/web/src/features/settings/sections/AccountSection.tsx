"use client";

import { Button, Field, Input, Skeleton } from "@everyfield/ui/controls";
import { LoadableView } from "@everyfield/ui/display";
import { useState } from "react";
import { loadPage } from "../../identity/api";
import { SessionActions } from "../../identity/SessionActions";
import { AvatarControl } from "../flows/AvatarControl";
import { AccountDeletionDialog } from "../flows/DeletionDialogs";
import { EmailChange } from "../flows/EmailChange";
import { PasswordDialog } from "../flows/PasswordDialog";
import { PersonalTimezone } from "../flows/PersonalTimezone";
import { WikiDefaultSource } from "../flows/WikiDefaultSource";
import type { DeletionStatus, SectionResult, SettingsViewer } from "../port";
import { attempt } from "../save";
import { ReadOnlyValue, SaveFooter, SectionBody, SettingRow } from "../SectionParts";
import { SaveError } from "../SaveError";
import { useDraft, useReads, useSection, useSettings } from "../store";

type Account = Extract<SectionResult, { section: "account" }>;

export function AccountSection({
	onDeletionRequested,
}: {
	onDeletionRequested: (status: DeletionStatus | null) => void;
}) {
	const { state, replace, reload } = useSection(
		{ section: "account" },
		{ key: "account", formOf: (account) => ({ name: account.name }) },
	);
	return (
		<LoadableView
			state={state}
			empty={{ title: "Your account did not load" }}
			loadingLabel="Loading your account"
			skeleton={
				<SectionBody>
					<div className="flex flex-col gap-6 pt-4">
						<Skeleton shape="circle" width={56} height={56} />
						<Skeleton shape="block" height={44} />
						<Skeleton shape="block" height={44} />
					</div>
				</SectionBody>
			}
		>
			{(account) => (
				<AccountForm account={account} replace={replace} reload={reload} onDeletionRequested={onDeletionRequested} />
			)}
		</LoadableView>
	);
}

function AccountForm({
	account,
	replace,
	reload,
	onDeletionRequested,
}: {
	account: Account;
	replace: (value: SectionResult) => void;
	reload: () => void;
	onDeletionRequested: (status: DeletionStatus | null) => void;
}) {
	const {
		draft,
		setDraft,
		dirty,
		saving,
		refusal,
		save: runSave,
		discard,
	} = useDraft("account", { name: account.name });
	const [showError, setShowError] = useState(false);
	const { port, viewer } = useSettings();
	const reads = useReads();
	const nameError = !draft.name.trim()
		? "Enter your name."
		: draft.name.trim().length > 200
			? "Use 200 characters or fewer."
			: undefined;

	const save = () => {
		setShowError(true);
		if (nameError) return;
		void runSave(async (sent) => {
			const input = { section: "account" as const, name: sent.name.trim() };
			const result = await attempt("account-name", (requestKey) =>
				port.saveSection({ requestKey, expectedRevision: account.revision, input }),
			);
			if (result.status !== "ok") return result;
			replace(result.value.current);
			const now = result.value.current.section === "account" ? result.value.current.name : account.name;
			return { status: "ok", value: { name: now } };
		});
	};

	const loadLatest = async () => {
		const latest = await reads.section.refresh({ section: "account" });
		if (latest.status === "ok") {
			replace(latest.value);
			setShowError(false);
			return discard();
		}
		if (navigator.onLine) loadPage("/settings/account");
	};

	if (viewer.context === "account" && viewer.signup)
		return (
			<SectionBody>
				<SettingRow label="Name">
					<ReadOnlyValue>{account.name}</ReadOnlyValue>
				</SettingRow>
				<SettingRow label="Email" description="You sign in with it.">
					<ReadOnlyValue>{account.email}</ReadOnlyValue>
				</SettingRow>
				<SettingRow label="Sessions" description="Sign out here, or on every other device at once.">
					<SessionActions />
				</SettingRow>
				<SettingRow
					label="Delete your account"
					description="You have not set up a church yet. This cancels your sign-up and deletes your login. You have 30 days to change your mind."
				>
					<AccountDeletionDialog section={account} viewer={viewer} onRequested={onDeletionRequested} />
				</SettingRow>
			</SectionBody>
		);

	return (
		<>
			<SectionBody>
				<SettingRow
					label="Photo · Name"
					description={
						<span className="block text-xs app-md:-mr-2">
							Shown next to your name, to anyone who already sees your name in Everyfield.
						</span>
					}
				>
					<AvatarControl
						port={port.flows.avatar}
						account={account}
						onChanged={(avatar) => {
							replace({ ...account, avatar });
							reload();
						}}
					>
						<Field
							className="min-w-36 flex-1 [&>label]:sr-only"
							label="Your name"
							error={showError ? nameError : undefined}
						>
							<Input
								value={draft.name}
								onChange={(e) => setDraft({ name: e.target.value })}
								autoComplete="name"
								invalid={showError && Boolean(nameError)}
							/>
						</Field>
					</AvatarControl>
				</SettingRow>
				<SettingRow label="Email" description="You sign in with it. We send a link to a new address to confirm it.">
					<EmailChange
						currentEmail={account.email}
						pending={account.pendingEmail}
						onRequested={(pendingEmail) => replace({ ...account, pendingEmail })}
					/>
				</SettingRow>
				<SettingRow label="Password" description="Changing it signs you out on your other devices.">
					<PasswordDialog />
				</SettingRow>
				<SettingRow
					label="Your time zone"
					description="Sets when your own week starts, for things only you see. Your church's time zone is separate."
				>
					<PersonalTimezone
						preference={account.personalTimezone}
						onSaved={(personalTimezone) => {
							replace({ ...account, personalTimezone });
							reload();
						}}
					/>
				</SettingRow>
				<SettingRow label="Sessions" description="Sign out here, or on every other device at once.">
					<SessionActions />
				</SettingRow>
				<SettingRow label="Delete your account" description={deletionText(viewer)}>
					{ownsSeat(viewer) ? null : (
						<AccountDeletionDialog section={account} viewer={viewer} onRequested={onDeletionRequested} />
					)}
				</SettingRow>
				{viewer.context === "plant" ? <WikiDefaultSource /> : null}
			</SectionBody>
			<SaveFooter
				section="account"
				dirty={dirty}
				saving={saving}
				onSave={save}
				error={
					refusal ? (
						<SaveError
							message={refusal.message}
							reference={refusal.reference}
							action={
								refusal.code === "conflict" ? (
									<Button size="sm" variant="secondary" onClick={reload}>
										Load latest
									</Button>
								) : refusal.code === "unknown" || refusal.code === "access_denied" ? (
									<Button size="sm" variant="secondary" onClick={() => void loadLatest()}>
										Load latest
									</Button>
								) : undefined
							}
						/>
					) : undefined
				}
			/>
		</>
	);
}

const ownsSeat = (viewer: SettingsViewer) => viewer.context !== "account" && viewer.role === "owner";

function deletionText(viewer: SettingsViewer): string {
	return ownsSeat(viewer)
		? "You are an Owner, so your church needs another Owner first. Write to Everyfield support to arrange it."
		: "Deletes your login only, not your church. You have 30 days to change your mind.";
}
