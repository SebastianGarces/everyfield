"use client";

import {
	EARLY_ACCESS_MAX_DAYS,
	EARLY_ACCESS_MAX_USES,
	joinLink,
	type EarlyAccessInvitation,
	type earlyAccessInvitationList,
} from "@everyfield/contracts/identity";
import {
	Button,
	Card,
	CardDescription,
	CardTitle,
	ConfirmDialog,
	Field,
	InlineAlert,
	Input,
	PageHeader,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { useState, type FormEvent } from "react";
import type { z } from "zod";
import { ShareCode } from "../../components/ShareCode.tsx";
import { createEarlyAccessInvitation, revokeEarlyAccessInvitation, type EarlyAccessReply } from "./actions";
import { STATE, formatStamp, usesText, whole } from "./model.ts";

type List = z.infer<typeof earlyAccessInvitationList>;

const REFUSED: Record<Extract<EarlyAccessReply, { status: "refused" }>["code"], string> = {
	closed: "Your account can no longer create early-access invitations. Nothing changed.",
	invalid_input: "Check the uses and the days, then try again.",
	not_found: "That invitation is gone. Reload the page.",
};

export function EarlyAccessScreen({ initial, origin }: { initial: List; origin: string }) {
	const [items, setItems] = useState(initial.items);
	const [made, setMade] = useState<string | null>(null);
	const upsert = (invitation: EarlyAccessInvitation) =>
		setItems((now) => [invitation, ...now.filter((i) => i.invitationId !== invitation.invitationId)]);
	const replace = (invitation: EarlyAccessInvitation) =>
		setItems((now) => now.map((i) => (i.invitationId === invitation.invitationId ? invitation : i)));
	const fresh = items.find((i) => i.invitationId === made);
	return (
		<div className="mx-auto flex max-w-[880px] flex-col gap-6">
			<PageHeader
				title="Early access"
				subtitle="Invitation codes that let someone create an Everyfield account. Only Everyfield staff see this page."
			/>
			<CreateCard
				onMade={(invitation) => {
					upsert(invitation);
					setMade(invitation.invitationId);
				}}
				fresh={fresh && fresh.state === "open" ? fresh : null}
				origin={origin}
				zone={initial.zone}
			/>
			<ListCard items={items} zone={initial.zone} origin={origin} onChanged={replace} />
		</div>
	);
}

function CreateCard({
	onMade,
	fresh,
	origin,
	zone,
}: {
	onMade: (invitation: EarlyAccessInvitation) => void;
	fresh: EarlyAccessInvitation | null;
	origin: string;
	zone: string;
}) {
	const [errors, setErrors] = useState<{ uses?: string; days?: string; form?: string }>({});
	const [busy, setBusy] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const maxUses = whole(data.get("uses"), EARLY_ACCESS_MAX_USES);
		const days = whole(data.get("days"), EARLY_ACCESS_MAX_DAYS);
		const next = {
			uses: maxUses === null ? `Enter a whole number from 1 to ${EARLY_ACCESS_MAX_USES}.` : undefined,
			days: days === null ? `Enter a whole number of days from 1 to ${EARLY_ACCESS_MAX_DAYS}.` : undefined,
		};
		setErrors(next);
		if (maxUses === null || days === null) return;
		setBusy(true);
		try {
			const reply = await createEarlyAccessInvitation({ maxUses, days });
			if (reply.status === "ok") onMade(reply.invitation);
			else setErrors({ form: REFUSED[reply.code] });
		} catch {
			setErrors({ form: "The invitation was not created. Check your connection, then try again." });
		} finally {
			setBusy(false);
		}
	}

	return (
		<Card as="section" aria-labelledby="create-title">
			<CardTitle id="create-title" size="sm">
				Create an invitation
			</CardTitle>
			<CardDescription>Share the code or the link. Each new account still confirms its email.</CardDescription>
			<form
				noValidate
				onSubmit={submit}
				className="mt-4 flex items-start gap-3 max-app-sm:flex-col max-app-sm:items-stretch"
			>
				<Field
					label="Uses"
					hint="How many accounts it creates"
					error={errors.uses}
					className="w-[180px] max-app-sm:w-full"
				>
					<Input name="uses" defaultValue="1" inputMode="numeric" autoComplete="off" maxLength={3} />
				</Field>
				<Field label="Expires after" hint="Days from now" error={errors.days} className="w-[180px] max-app-sm:w-full">
					<Input name="days" defaultValue="30" inputMode="numeric" autoComplete="off" maxLength={3} />
				</Field>
				<Button type="submit" variant="primary" loading={busy} className="mt-[22px] max-app-sm:mt-0">
					Create invitation
				</Button>
			</form>
			<InlineAlert className="mt-3">{errors.form ?? null}</InlineAlert>
			{fresh ? (
				<div className="mt-4" role="group" aria-label="New invitation">
					<p className="mb-2 text-sm text-text-2" role="status">
						Invitation created: {usesText(fresh).toLowerCase()}, expires {formatStamp(fresh.expiresAt, zone)}.
					</p>
					<ShareCode code={fresh.code} link={joinLink(origin, fresh.code)} />
				</div>
			) : null}
		</Card>
	);
}

function ListCard({
	items,
	zone,
	origin,
	onChanged,
}: {
	items: EarlyAccessInvitation[];
	zone: string;
	origin: string;
	onChanged: (invitation: EarlyAccessInvitation) => void;
}) {
	const [problem, setProblem] = useState<string | null>(null);

	async function revoke(invitation: EarlyAccessInvitation) {
		setProblem(null);
		try {
			const reply = await revokeEarlyAccessInvitation({ invitationId: invitation.invitationId });
			if (reply.status === "ok") onChanged(reply.invitation);
			else setProblem(REFUSED[reply.code]);
		} catch {
			setProblem("We could not confirm the revoke. Check your connection, then reload the page.");
		}
	}

	return (
		<Card as="section" aria-labelledby="list-title">
			<div className="flex items-baseline justify-between gap-3">
				<CardTitle id="list-title" size="sm">
					Invitations
				</CardTitle>
				<span className="text-sm text-text-3">{items.length}</span>
			</div>
			<CardDescription>Times are in your account time zone.</CardDescription>
			<InlineAlert className="mt-3">{problem}</InlineAlert>
			{items.length === 0 ? (
				<p className="mt-2 text-sm text-text-3">No early-access invitations yet.</p>
			) : (
				<ul className="mt-3 flex flex-col">
					{items.map((invitation) => {
						const state = STATE[invitation.state];
						return (
							<li
								key={invitation.invitationId}
								className="flex flex-col gap-2.5 border-t border-line py-4 first:border-t-0"
								data-invitation-state={invitation.state}
							>
								<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
									<p className="text-lg font-semibold text-ink tabular-nums">{invitation.code}</p>
									<StatusBadge status={state.status} size="sm">
										{state.label}
									</StatusBadge>
									<p className="min-w-0 flex-1 basis-48 text-sm text-text-3">
										{usesText(invitation)} ·{" "}
										{invitation.state === "revoked" && invitation.revokedAt
											? `revoked ${formatStamp(invitation.revokedAt, zone)}`
											: `${invitation.state === "expired" ? "expired" : "expires"} ${formatStamp(invitation.expiresAt, zone)}`}
									</p>
									{invitation.state === "open" ? (
										<ConfirmDialog
											title="Revoke this invitation?"
											description={`The code ${invitation.code} and its link stop working at once. Accounts already made with it stay.`}
											confirmLabel="Revoke invitation"
											onConfirm={() => revoke(invitation)}
											trigger={
												<Button variant="ghost" size="sm" aria-label={`Revoke the invitation ${invitation.code}`}>
													Revoke
												</Button>
											}
										/>
									) : null}
								</div>
								{invitation.state === "open" ? (
									<ShareCode code={invitation.code} link={joinLink(origin, invitation.code)} />
								) : null}
								{invitation.uses.length ? (
									<ul className="flex flex-col gap-1.5 text-sm" aria-label={`Accounts made with ${invitation.code}`}>
										{invitation.uses.map((use, n) => (
											<li key={n} className="min-w-0 break-all text-text-2">
												<span className="font-medium text-ink">{use.displayName ?? "Removed account"}</span>
												{use.email ? ` · ${use.email}` : ""} · joined {formatStamp(use.at, zone)}
											</li>
										))}
									</ul>
								) : null}
							</li>
						);
					})}
				</ul>
			)}
		</Card>
	);
}
