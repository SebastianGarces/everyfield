"use client";

import * as C from "@everyfield/contracts/organizations";
import { Button, Card, Skeleton } from "@everyfield/ui/controls";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { currentOneTimeLinkValue, spendOneTimeLinkValue, useOneTimeLinkValue } from "../../components/location.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { AuthFrame, AuthHeading } from "../identity/AuthFrame";
import { readRelationshipInvitation } from "./invitation/client.ts";
import type { RelationshipInvitationRead } from "./model";
import { InvitationExpired, InvitationResponse, InvitationWithdrawn } from "./InvitationResponse";
import type { ExpiredInvitation, Invitation, Run } from "./port";
import { createNames, realRun } from "./real";

type State =
	| { kind: "loading" }
	| { kind: "signed_out"; returnTo: string }
	| { kind: "unavailable" }
	| { kind: "withdrawn"; inviterDescription: string }
	| { kind: "invitation"; invitation: Invitation; names: Record<string, string>; zone: string }
	| { kind: "expired"; invitation: ExpiredInvitation; names: Record<string, string>; zone: string };

const LOADING: State = { kind: "loading" };
const UNAVAILABLE: State = { kind: "unavailable" };

function stateOf(read: RelationshipInvitationRead, invitationId: string): State {
	if (read.kind === "signed_out")
		return { kind: "signed_out", returnTo: `/connections/respond?invitation=${encodeURIComponent(invitationId)}` };
	if (read.kind === "withdrawn") return { kind: "withdrawn", inviterDescription: read.inviterDescription };
	if (read.kind === "expired")
		return {
			kind: "expired",
			invitation: C.expiredInvitationResult.parse(read.invitation),
			names: read.names,
			zone: read.zone,
		};
	if (read.kind !== "invitation") return UNAVAILABLE;
	return {
		kind: "invitation",
		invitation: C.invitationResult.parse(read.invitation),
		names: read.names,
		zone: read.zone,
	};
}

const answer: Run = (operation, input) =>
	realRun(operation, input).then((reply) => {
		spendOneTimeLinkValue("connections/respond");
		return reply;
	});

const invitations = createRead(
	(invitationId: string) =>
		readRelationshipInvitation(invitationId, currentOneTimeLinkValue("connections/respond") ?? "").then((read) =>
			stateOf(read, invitationId),
		),
	{ failed: () => UNAVAILABLE, keep: () => false },
);

const WithdrawnInviterContext = createContext("");

export function WithdrawnOrganizationRequest() {
	return (
		<div className="py-12 max-app-sm:py-6">
			<InvitationWithdrawn inviterDescription={useContext(WithdrawnInviterContext)} organizationHome />
		</div>
	);
}

const WithdrawnPageContext = createContext<ReactNode>(null);

export function WithdrawnPage({ page, children }: { page: ReactNode; children: ReactNode }) {
	return <WithdrawnPageContext value={page}>{children}</WithdrawnPageContext>;
}

export function RealRespond({ invitationId }: { invitationId: string | null }) {
	const withdrawnPage = useContext(WithdrawnPageContext);
	const linked = useOneTimeLinkValue("connections/respond");
	const proof = linked ?? "";
	const usable = Boolean(invitationId && proof);
	const read = useRead(usable ? invitations : null, invitationId ?? "");
	const state = linked === undefined ? LOADING : !usable ? UNAVAILABLE : (read.value ?? LOADING);

	const names = useMemo(
		() => createNames(state.kind === "invitation" || state.kind === "expired" ? state.names : {}),
		[state],
	);

	if (state.kind === "withdrawn" && withdrawnPage)
		return <WithdrawnInviterContext value={state.inviterDescription}>{withdrawnPage}</WithdrawnInviterContext>;

	if (state.kind === "signed_out")
		return (
			<AuthFrame>
				<AuthHeading title="Sign in to answer this request">
					Use the account of an Owner or Admin of the organization that received it.
				</AuthHeading>
				<Button asChild variant="primary" className="mt-6 w-full">
					<a href={`/signin?returnTo=${encodeURIComponent(state.returnTo)}`}>Sign in</a>
				</Button>
			</AuthFrame>
		);

	return (
		<div className="min-h-dvh px-10 py-12 max-app-sm:px-4 max-app-sm:py-6">
			<main id="main">
				{state.kind === "loading" ? (
					<Card className="mx-auto w-full max-w-[560px]" aria-busy="true">
						<span className="sr-only" role="status">
							Loading the request
						</span>
						<Skeleton shape="block" height={220} />
					</Card>
				) : state.kind === "withdrawn" ? (
					<InvitationWithdrawn inviterDescription={state.inviterDescription} />
				) : state.kind === "expired" ? (
					<InvitationExpired
						invitation={state.invitation}
						nameOf={names.nameOf}
						zone={state.zone}
						connectionsHref="/settings/sharing"
					/>
				) : (
					<InvitationResponse
						invitation={state.kind === "invitation" ? state.invitation : null}
						proof={state.kind === "invitation" ? proof : ""}
						nameOf={names.nameOf}
						zone={state.kind === "invitation" ? state.zone : "UTC"}
						run={answer}
						connectionsHref="/settings/sharing"
					/>
				)}
			</main>
		</div>
	);
}
