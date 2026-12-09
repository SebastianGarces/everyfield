"use client";

import {
	EARLY_ACCESS_MAX_DAYS,
	EARLY_ACCESS_MAX_USES,
	type EarlyAccessInvitation,
	type earlyAccessInvitationList,
} from "@everyfield/contracts/identity";
import { Card, CardDescription, CardTitle, InlineAlert, PageHeader } from "@everyfield/ui/controls";
import { useState } from "react";
import type { z } from "zod";
import { CodeForm, CodeRow, NewCode } from "../../components/CodeRow.tsx";
import { createEarlyAccessInvitation, revokeEarlyAccessInvitation, type EarlyAccessReply } from "./actions";

type List = z.infer<typeof earlyAccessInvitationList>;

const REFUSED: Record<Extract<EarlyAccessReply, { status: "refused" }>["code"], string> = {
	closed: "Your account can no longer create early-access invitations. Nothing changed.",
	invalid_input: "Check the uses and the days, then try again.",
	not_found: "That invitation is gone. Reload the page.",
};

export function EarlyAccessScreen({ initial, origin }: { initial: List; origin: string }) {
	const [items, setItems] = useState(initial.items);
	const [made, setMade] = useState<string | null>(null);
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
					setItems((now) => [invitation, ...now]);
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
	async function create(input: { maxUses: number; days: number }): Promise<string | null> {
		try {
			const reply = await createEarlyAccessInvitation(input);
			if (reply.status !== "ok") return REFUSED[reply.code];
			onMade(reply.invitation);
			return null;
		} catch {
			return "The invitation was not created. Check your connection, then try again.";
		}
	}

	return (
		<Card as="section" aria-labelledby="create-title">
			<CardTitle id="create-title" size="sm">
				Create an invitation
			</CardTitle>
			<CardDescription>Share the code or the link. Each new account still confirms its email.</CardDescription>
			<CodeForm
				uses={{ min: 1, max: EARLY_ACCESS_MAX_USES, initial: 1, hint: "How many accounts it creates" }}
				days={{ min: 1, max: EARLY_ACCESS_MAX_DAYS, initial: 30, hint: "Days from now" }}
				fieldClassName="w-[180px] max-app-sm:w-full"
				submitLabel="Create invitation"
				create={create}
			/>
			{fresh ? <NewCode code={fresh} zone={zone} origin={origin} noun="Invitation" label="New invitation" /> : null}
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
					{items.map((invitation) => (
						<CodeRow
							key={invitation.invitationId}
							code={invitation}
							zone={zone}
							origin={origin}
							noun="invitation"
							revokeNote="Accounts already made with it stay."
							usesLabel={`Accounts made with ${invitation.code}`}
							onRevoke={() => revoke(invitation)}
						/>
					))}
				</ul>
			)}
		</Card>
	);
}
