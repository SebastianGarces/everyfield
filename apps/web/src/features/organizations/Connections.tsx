"use client";

import { invitationCommandRequest } from "@everyfield/contracts/organizations";
import { ChurchIcon, HierarchyIcon, Link01Icon, MailSend01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Button, Card, CardIcon, ConfirmDialog, Skeleton } from "@everyfield/ui/controls";
import { LoadableView } from "@everyfield/ui/display";
import { useViewerZone } from "@everyfield/ui/foundations";
import { useCallback, useState, type ReactNode } from "react";
import { NotAvailable } from "../access/AccessStates";
import { EndDialog, type EndConnection, type Side } from "./EndDialog";
import { HistoryList, otherSide, type ReadHistory } from "./History";
import { useIntent, useLoad } from "../../components/intent.ts";
import { InviteDialog, type InviteTarget, type ReadDisclosure } from "./InviteDialog";
import { kindLabel, subjectOf } from "./model";
import { formatDay } from "../../components/dates.ts";
import { ProblemLine } from "./parts";
import { SharingChoices, type ReadSharing, type SaveSharing, type SharingRow } from "./Sharing";
import {
	FoundationsSwitch,
	FoundationsView,
	type DiscoveryRow,
	type SaveDiscoverySharing,
	type SharedFoundations,
} from "./DiscoverySharing";
import { ReceivedList } from "./Received";
import type {
	AnswerReceived,
	History,
	NameOf,
	Invitation,
	ReceivedInvitation,
	Relationship,
	Run,
	SendInvitation,
	Withdrawn,
} from "./port";

export type ConnectionsData = {
	history: { status: "unavailable" } | History;
	pending: Invitation[];
	received: ReceivedInvitation[];
	sharing: Record<string, SharingRow>;
	discovery: Record<string, DiscoveryRow>;
	foundations: Record<string, SharedFoundations>;
	withdrawn: Withdrawn[];
};

export function Connections({
	side,
	load,
	readMore,
	canManage,
	nameOf,
	zone: savedZone,
	run,
	send,
	end,
	invite,
	readSharing,
	saveDiscovery,
	initial,
	aside,
	answer,
}: {
	side: Side;
	load: () => Promise<ConnectionsData>;
	initial?: ConnectionsData;
	readMore: ReadHistory;
	canManage: boolean;
	nameOf: NameOf;
	/** The saved zone dates read in; null reads them in the viewer's device zone once it is known. */
	zone: string | null;
	run: Run;
	send: SendInvitation;
	end: EndConnection;
	invite?: { targets: InviteTarget[]; readDisclosure: ReadDisclosure; expectedRevision: string };
	readSharing?: { read: ReadSharing; save: SaveSharing };
	saveDiscovery?: SaveDiscoverySharing;
	aside?: Aside;
	answer?: AnswerReceived;
}) {
	const [status, setStatus] = useState("");
	const [pendingStatus, setPendingStatus] = useState("");
	const fetch = useCallback(() => load(), [load]);
	const { state, reload, update, refreshing } = useLoad<ConnectionsData>(fetch, "Connections did not load", initial);
	const deviceZone = useViewerZone();
	const zone = savedZone ?? deviceZone;
	const changePending = (change: (p: Invitation[]) => Invitation[]) =>
		update((d) => ({ ...d, pending: change(d.pending) }));

	const subject = side === "subject";
	const titleId = `${side}-connections-title`;

	return (
		<Card as="section" id="connections" aria-labelledby={titleId} className="scroll-mt-24">
			<div className="flex flex-wrap items-start gap-x-4 gap-y-3">
				<div className="min-w-0 flex-1 basis-64">
					<h2 id={titleId} className="font-title text-title-sm tracking-[-0.02em] text-ink">
						Connections
					</h2>
					<p className="mt-1 text-text-2">
						{subject
							? "Sending churches and networks you work with. Each one sees only what you choose to share with it."
							: "Churches, networks and people connected with you. You see only what each one shares."}
					</p>
				</div>
				{canManage && invite ? (
					<InviteDialog
						targets={state.status === "ready" ? available(invite.targets, state.data.history) : invite.targets}
						readDisclosure={invite.readDisclosure}
						expectedRevision={invite.expectedRevision}
						sendInvitation={send}
						onSent={({ invitation, mailDelayed }, target) => {
							setStatus(
								mailDelayed
									? `The invitation to ${target.name} is saved, but its email is delayed. They have 30 days to accept. You do not need to send it again unless it expires.`
									: `Invitation sent. ${target.name} has 30 days to accept.`,
							);
							changePending((p) => [invitation, ...p.filter((i) => i.invitationId !== invitation.invitationId)]);
						}}
						onUnconfirmed={reload}
						trigger={
							<Button variant="primary" size="sm" icon={Link01Icon}>
								Connect
							</Button>
						}
					/>
				) : null}
			</div>
			<p role="status" className="mt-3 text-sm text-green-700 empty:sr-only">
				{status}
			</p>
			<LoadableView
				state={zone === null ? { status: "loading" } : state}
				empty={{ title: "" }}
				loadingLabel="Loading connections"
				skeleton={
					<div className="mt-5 flex flex-col gap-4">
						{[0, 1].map((i) => (
							<Skeleton key={i} shape="block" height={52} />
						))}
					</div>
				}
			>
				{({ history, pending, received, sharing, discovery, foundations, withdrawn }) =>
					zone === null ? null : history.status === "unavailable" ? (
						<NotAvailable scope="section" />
					) : (
						<>
							{answer && received.length > 0 ? (
								<ReceivedList
									requests={received}
									nameOf={nameOf}
									zone={zone}
									answer={answer}
									onAnswered={(text) => {
										setStatus(text);
										reload();
									}}
									onStale={reload}
									stale={refreshing}
								/>
							) : null}
							<ActiveList
								side={side}
								labelId={titleId}
								history={history}
								sharing={sharing}
								canManage={canManage}
								nameOf={nameOf}
								zone={zone}
								end={end}
								onEnded={(name, history) => {
									if (!history) return reload();
									setStatus(`The connection with ${name} ended.`);
									update((d) => ({ ...d, history }));
								}}
								readSharing={readSharing}
								onRevision={(relationshipId, revision) =>
									update((d) => ({ ...d, history: withRevision(d.history, relationshipId, revision) }))
								}
								discovery={discovery}
								foundations={foundations}
								saveDiscovery={saveDiscovery}
								aside={aside ? (relationship) => aside(relationship, reload) : undefined}
								onDiscovery={(row) =>
									update((d) => ({
										...d,
										discovery: { ...d.discovery, [row.relationshipId]: row },
										history: withRevision(d.history, row.relationshipId, row.revision),
									}))
								}
								stale={refreshing}
							/>
							{invite && pending.length > 0 ? (
								<PendingList
									invitations={pending}
									canManage={canManage}
									nameOf={nameOf}
									zone={zone}
									run={run}
									send={send}
									onChange={(text, change) => {
										setPendingStatus(text);
										changePending(change);
									}}
									onWithdrawn={(text) => {
										setPendingStatus(text);
										reload();
									}}
									onStale={reload}
									stale={refreshing}
								/>
							) : null}
							<p role="status" className="mt-3 text-sm text-green-700 empty:sr-only">
								{pendingStatus}
							</p>
							{canManage ? null : (
								<p className="mt-4 text-sm text-text-3">
									{subject
										? "Owners and Admins manage connections."
										: "Owners and Admins manage connections. You see only the people you are responsible for."}
								</p>
							)}
							<section aria-labelledby={`${titleId}-history`} className="mt-8">
								<h3 id={`${titleId}-history`} className="font-semibold text-ink">
									History
								</h3>
								<HistoryList
									key={history.items.map((r) => r.id).join()}
									first={history}
									withdrawn={withdrawn}
									read={readMore}
									nameOf={nameOf}
									zone={zone}
								/>
							</section>
						</>
					)
				}
			</LoadableView>
		</Card>
	);
}

export type Aside = (relationship: Relationship, reload: () => void) => ReactNode;
type RowAside = (relationship: Relationship) => ReactNode;
type EndAnswer = Parameters<Parameters<typeof EndDialog>[0]["onEnded"]>[0];
type SharingPort = { read: ReadSharing; save: SaveSharing };

function available(targets: InviteTarget[], history: ConnectionsData["history"]) {
	if (history.status !== "available") return targets;
	const connected = new Set(
		history.activeRelationships
			.filter((r) => sideIn(history.scope, r) === "subject")
			.map((r) => r.pair.organization.id),
	);
	return targets.filter((t) => !connected.has(t.pair.organization.id));
}

function withRevision(history: ConnectionsData["history"], relationshipId: string, revision: string) {
	if (history.status !== "available") return history;
	return {
		...history,
		activeRelationships: history.activeRelationships.map((r) =>
			r.id === relationshipId ? { ...r, revision: revision as Relationship["revision"] } : r,
		),
	};
}

function sideIn(scope: History["scope"], relationship: Relationship): Side {
	return "organization" in scope && scope.organization.id === relationship.pair.organization.id
		? "organization"
		: "subject";
}

const GROUPS = [
	{ key: "churches", label: "Churches" },
	{ key: "networks", label: "Networks" },
	{ key: "people", label: "People" },
] as const;

function groupOf(scope: History["scope"], relationship: Relationship): (typeof GROUPS)[number]["key"] {
	if (sideIn(scope, relationship) === "subject")
		return relationship.pair.organization.organizationKind === "sending_network" ? "networks" : "churches";
	return relationship.pair.kind === "discovery" ? "people" : "churches";
}

function ActiveList({
	side,
	labelId,
	history,
	canManage,
	nameOf,
	zone,
	end,
	onEnded,
	readSharing,
	sharing,
	onRevision,
	discovery,
	foundations,
	saveDiscovery,
	onDiscovery,
	stale,
	aside,
}: {
	side: Side;
	labelId: string;
	history: History;
	canManage: boolean;
	nameOf: NameOf;
	zone: string;
	end: EndConnection;
	onEnded: (name: string, history: EndAnswer) => void;
	readSharing?: SharingPort;
	sharing: Record<string, SharingRow>;
	onRevision: (relationshipId: string, revision: string) => void;
	discovery: Record<string, DiscoveryRow>;
	foundations: Record<string, SharedFoundations>;
	saveDiscovery?: SaveDiscoverySharing;
	onDiscovery: (row: DiscoveryRow) => void;
	stale: boolean;
	aside?: RowAside;
}) {
	const rows = history.activeRelationships;
	if (rows.length === 0)
		return (
			<p className="mt-5 text-text-2">
				{side === "subject"
					? "Not connected to a sending church or network. Nothing is shared."
					: "Nothing is connected yet."}
			</p>
		);
	return (
		<div className="mt-5 flex flex-col gap-6">
			{GROUPS.map(({ key, label }) => {
				const list = rows.filter((r) => groupOf(history.scope, r) === key);
				if (list.length === 0) return null;
				const id = `${labelId}-${key}`;
				return (
					<section key={key} aria-labelledby={id}>
						<h3 id={id} className="font-semibold text-ink">
							{label}
						</h3>
						<ul className="mt-1 flex flex-col">
							{list.map((relationship) => (
								<ActiveRow
									key={relationship.id}
									side={sideIn(history.scope, relationship)}
									relationship={relationship}
									name={otherSide(history.scope, relationship.pair, nameOf)}
									canManage={canManage}
									zone={zone}
									end={end}
									onEnded={onEnded}
									readSharing={readSharing}
									sharing={sharing[relationship.id]}
									onRevision={onRevision}
									discovery={discovery[relationship.id]}
									foundations={foundations[relationship.id]}
									saveDiscovery={saveDiscovery}
									onDiscovery={onDiscovery}
									stale={stale}
									aside={aside}
								/>
							))}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

function ActiveRow({
	side,
	relationship,
	name,
	canManage,
	zone,
	end,
	onEnded,
	readSharing,
	sharing,
	onRevision,
	discovery,
	foundations,
	saveDiscovery,
	onDiscovery,
	stale,
	aside,
}: {
	side: Side;
	relationship: Relationship;
	name: string;
	canManage: boolean;
	zone: string;
	end: EndConnection;
	onEnded: (name: string, history: EndAnswer) => void;
	readSharing?: SharingPort;
	sharing?: SharingRow;
	onRevision: (relationshipId: string, revision: string) => void;
	discovery?: DiscoveryRow;
	foundations?: SharedFoundations;
	saveDiscovery?: SaveDiscoverySharing;
	onDiscovery: (row: DiscoveryRow) => void;
	stale: boolean;
	aside?: RowAside;
}) {
	const subject = side === "subject";
	const other = subject ? relationship.pair.organization : subjectOf(relationship.pair);
	const kind =
		other.kind === "organization" ? kindLabel(other) : other.kind === "plant" ? "Church plant" : "Exploring planting";
	return (
		<li className="border-t border-line py-3.5 first:border-t-0">
			<div className="flex items-center gap-3">
				<CardIcon
					icon={other.kind === "organization" ? HierarchyIcon : other.kind === "plant" ? ChurchIcon : UserIcon}
					tone="blue"
					size={36}
				/>
				<div className="min-w-0 flex-1">
					<p className="font-semibold text-ink">{name}</p>
					<p className="text-sm text-text-3">
						{kind} · connected{" "}
						<time dateTime={relationship.acceptedAt}>{formatDay(relationship.acceptedAt, zone)}</time>
					</p>
				</div>
				{canManage ? (
					<EndDialog
						side={side}
						relationship={relationship}
						otherName={name}
						end={end}
						onEnded={(history) => onEnded(name, history)}
						trigger={
							<Button
								variant="ghost"
								size="sm"
								disabled={stale}
								aria-label={subject ? `Leave ${name}` : `End connection with ${name}`}
							>
								{subject ? "Leave" : "End connection"}
							</Button>
						}
					/>
				) : null}
			</div>
			{subject && readSharing && relationship.pair.kind === "plant" ? (
				<div className="mt-2 pl-12 max-app-sm:pl-0">
					{aside?.(relationship)}
					<SharingChoices
						key={sharing?.relationshipRevision}
						relationship={relationship}
						organizationName={name}
						initial={sharing}
						read={readSharing.read}
						save={readSharing.save}
						onChanged={(revision) => onRevision(relationship.id, revision)}
					/>
				</div>
			) : null}
			{relationship.pair.kind === "discovery" ? (
				<div className="pl-12 max-app-sm:pl-0">
					{subject ? (
						discovery && saveDiscovery ? (
							<FoundationsSwitch row={discovery} organizationName={name} save={saveDiscovery} onSaved={onDiscovery} />
						) : null
					) : (
						<FoundationsView shared={foundations} />
					)}
				</div>
			) : null}
		</li>
	);
}

type Action = "resend" | "withdraw";
type InvitationCommand = ReturnType<typeof invitationCommandRequest.parse>;

const RESEND_REFUSED: Record<string, string> = {
	resend_cooldown: "This invitation was sent a moment ago. Wait a minute, then resend it.",
};

function PendingList({
	invitations,
	canManage,
	nameOf,
	zone,
	run,
	send,
	onChange,
	onWithdrawn,
	onStale,
	stale,
}: {
	invitations: Invitation[];
	canManage: boolean;
	nameOf: NameOf;
	zone: string;
	run: Run;
	send: SendInvitation;
	onChange: (status: string, change: (list: Invitation[]) => Invitation[]) => void;
	onWithdrawn: (status: string) => void;
	onStale: () => void;
	stale: boolean;
}) {
	const resend = useIntent<InvitationCommand>("relationship-resend");
	const withdraw = useIntent<InvitationCommand>("relationship-withdraw");
	const [last, setLast] = useState<Action>("resend");
	const intent = last === "resend" ? resend : withdraw;
	const busy = resend.pending ?? withdraw.pending;
	const held = resend.held ?? withdraw.held;

	const act = async (action: Action, invitation: Invitation) => {
		setLast(action);
		const make = (requestKey: string) =>
			invitationCommandRequest.parse({
				requestKey,
				expectedRevision: invitation.revision,
				input: { invitationId: invitation.invitationId },
			});
		const name = nameOf(invitation.pair.organization);
		const id = invitation.invitationId;
		if (action === "resend") {
			const result = await resend.run(
				id,
				make,
				(command) => send("associations.resendInvitation", command),
				() => true,
			);
			if (result.ok) {
				const until = formatDay(result.reply.invitation.expiresAt, zone);
				onChange(
					result.reply.mailDelayed
						? `The invitation to ${name} is saved with a new link, but its email is delayed. It now works until ${until}. You do not need to resend it unless it expires.`
						: `A new link went to ${name}. It now works until ${until}.`,
					(list) => list.map((i) => (i.invitationId === id ? result.reply.invitation : i)),
				);
			}
			return;
		}
		const result = await withdraw.run(
			id,
			make,
			(command) => run("associations.revokeInvitation", command),
			(r) => r.status === "committed",
		);
		if (result.ok) onWithdrawn(`The invitation to ${name} was withdrawn. Its link no longer works.`);
	};

	return (
		<section aria-labelledby="pending-invitations" className="mt-6">
			<h3 id="pending-invitations" className="font-semibold text-ink">
				Waiting for a reply
			</h3>
			<ul className="mt-2 flex flex-col">
				{invitations.map((invitation) => {
					const name = nameOf(invitation.pair.organization);
					const slot = invitation.invitationId;
					const lockedTo: Action | null =
						resend.held === slot || resend.pending === slot
							? "resend"
							: withdraw.held === slot || withdraw.pending === slot
								? "withdraw"
								: null;
					const elsewhere = ((held !== null || busy !== null) && lockedTo === null) || (stale && lockedTo === null);
					return (
						<li
							key={slot}
							className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line py-3.5 first:border-t-0"
						>
							<CardIcon icon={MailSend01Icon} tone="amber" size={36} />
							<div className="min-w-0 flex-1 basis-48">
								<p className="font-semibold text-ink">{name}</p>
								<p className="text-sm text-text-3">
									Pending, expires <time dateTime={invitation.expiresAt}>{formatDay(invitation.expiresAt, zone)}</time>
								</p>
							</div>
							{canManage ? (
								<div className="flex gap-2 max-app-sm:w-full max-app-sm:pl-12">
									<Button
										variant="secondary"
										size="sm"
										loading={resend.pending === slot}
										disabled={elsewhere || lockedTo === "withdraw"}
										onClick={() => act("resend", invitation)}
										aria-label={`${resend.held === slot ? "Try resending" : "Resend"} the invitation to ${name}`}
									>
										{resend.held === slot ? "Try again" : "Resend"}
									</Button>
									<ConfirmDialog
										tone="danger"
										title={`Withdraw the invitation to ${name}?`}
										description={`The link in the email to ${name} stops working. You can invite them again later.`}
										confirmLabel="Withdraw invitation"
										onConfirm={() => act("withdraw", invitation)}
										trigger={
											<Button
												variant="ghost"
												size="sm"
												loading={withdraw.pending === slot}
												disabled={elsewhere || lockedTo === "resend"}
												aria-label={`${withdraw.held === slot ? "Try withdrawing" : "Withdraw"} the invitation to ${name}`}
											>
												{withdraw.held === slot ? "Try again" : "Withdraw"}
											</Button>
										}
									/>
								</div>
							) : null}
						</li>
					);
				})}
			</ul>
			<ProblemLine
				problem={intent.problem}
				refused={
					last === "withdraw"
						? "The invitation was not withdrawn. It may have been answered already."
						: (RESEND_REFUSED[intent.code ?? ""] ?? "The invitation was not sent again. Nothing changed.")
				}
				action={
					<Button
						size="sm"
						variant="secondary"
						onClick={() => {
							intent.release();
							onStale();
						}}
					>
						Reload the list
					</Button>
				}
			/>
		</section>
	);
}
