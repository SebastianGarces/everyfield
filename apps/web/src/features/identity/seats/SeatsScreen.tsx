"use client";

import { counted } from "@everyfield/contracts/common";
import type { z } from "zod";
import {
	joinLink,
	type InvitationCode,
	appointAdminRequest,
	demoteSeatRequest,
	invitationDelivery,
	invitationListResult,
	inviteSeatRequest,
	normalizedEmail,
	resendInvitationRequest,
	revokeInvitationRequest,
	seatListResult,
	seatMutationResult,
	invitationRevokedResult,
	invitationSentResult,
} from "@everyfield/contracts/identity";
import { Mail01Icon, Task01Icon, UserCheck01Icon } from "@hugeicons/core-free-icons";
import { firstTaskPath } from "@everyfield/contracts/tasks";
import Link from "next/link";
import { ShareCode } from "../../../components/ShareCode.tsx";
import {
	Button,
	Card,
	CardDescription,
	CardTitle,
	ConfirmDialog,
	Field,
	InlineAlert,
	Input,
	Select,
} from "@everyfield/ui/controls";
import { avatarRoute } from "@everyfield/contracts/settings";
import { Avatar, StatusBadge, Tag } from "@everyfield/ui/display";
import { cn, Icon, useEveryMinute } from "@everyfield/ui/foundations";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { SeatsDialog } from "../../settings/SettingsDialogSlot";
import { SectionBody } from "../../settings/SectionParts";
import { NotAvailable } from "../../access/AccessStates";
import { Refusal, useIntent } from "../../../components/intent.ts";
import { armLeaveHold, leaveHoldMark, useLeaveRequest } from "../../../components/save/leave.ts";
import { ProblemLine } from "../../organizations/parts";
import { useOwnSeatChange } from "../seat-context.ts";
import { FormMessage } from "../parts";
import { runSeatCommand, type SeatOperation } from "./actions";
import { readInvitations, readSeats, readSeatsPage } from "./fetch.ts";
import { RemoveDialog } from "./RemoveDialog";
import { deliveryView } from "./delivery.ts";
import {
	awaitingDelivery,
	emailProblem,
	formatMoment,
	freshInvite,
	invitationText,
	joinedText,
	offersFirstTask,
	placeWord,
	ROLE_NAME,
	type Invitations,
	type PendingInvitation,
	type UsedInvitation,
	usedText,
	parseSeats,
	type Seat,
	type SeatsData,
	withDeliveries,
	withInvitation,
	withOwnDemotion,
	withoutInvitation,
	withPage,
	withRemoved,
	withRole,
} from "./model";
import { READ_FAILED, thrownRead } from "../../../components/read-failed.ts";

async function reply(op: SeatOperation, command: unknown) {
	const answer = await runSeatCommand(op, command);
	if (answer.status === "refused") throw new SeatRefusal(answer.code, answer.retryAt);
	return answer;
}

async function send<T>(op: SeatOperation, command: unknown, schema: { parse: (v: unknown) => T }): Promise<T> {
	return schema.parse((await reply(op, command)).value);
}

async function sendInvitation(op: "invite" | "resend", command: unknown) {
	const { value, mailDelayed } = await reply(op, command);
	return { ...invitationSentResult.parse(value), mailDelayed };
}

const sending = (
	invitation: z.infer<typeof invitationSentResult>["invitation"],
	delayed = false,
): PendingInvitation => ({
	...invitation,
	delivery: invitationDelivery.parse({ state: delayed ? "delayed" : "sending", since: new Date().toISOString() }),
});

class SeatRefusal extends Refusal {
	constructor(
		code: string,
		readonly retryAt: string | null,
	) {
		super(code);
	}
}

type Load = { data: SeatsData } | { gone: true };

export function SeatsScreen({ initial }: { initial: SeatsData }) {
	const [state, setState] = useState<Load>({ data: initial });
	const [refreshing, setRefreshing] = useState(false);
	const [reloadFailed, setReloadFailed] = useState<"lost" | "failed" | null>(null);
	const [status, setStatus] = useState<string | null>(null);
	const attempt = useRef(0);
	const frameSeat = useOwnSeatChange();

	useEveryMinute("data" in state && awaitingDelivery(state.data), async () => {
		try {
			const r = await readInvitations();
			if (r.status !== "ok") return;
			const fresh = invitationListResult.parse(r.value);
			setState((s) => ("gone" in s ? s : { data: withDeliveries(s.data, fresh) }));
		} catch {
			return;
		}
	});

	const reload = useCallback(async () => {
		const mine = ++attempt.current;
		setRefreshing(true);
		setReloadFailed(null);
		try {
			const r = await readSeats();
			if (mine !== attempt.current) return;
			setState(r.status === "ready" ? { data: parseSeats(r) } : { gone: true });
		} catch (error) {
			if (mine === attempt.current) setReloadFailed(thrownRead(error).status);
		} finally {
			if (mine === attempt.current) setRefreshing(false);
		}
	}, []);

	if ("gone" in state)
		return (
			<Shell subtitle={null}>
				<FormMessage tone="success">{status}</FormMessage>
				<Card>
					<NotAvailable scope="section" headingLevel="h2" />
				</Card>
			</Shell>
		);
	const data = state.data;
	const place = placeWord(data.kind);
	const apply: Apply = (change, message) => {
		setState((s) => ("gone" in s ? s : { ...s, data: change(s.data) }));
		if (message !== undefined) setStatus(message);
	};
	const stale = () => {
		setStatus(null);
		void reload();
	};
	const ownSeat: OwnSeat = (change, message) => {
		setStatus(message);
		if (change.removed) {
			frameSeat(null);
			setState({ gone: true });
			return;
		}
		frameSeat("member");
		setState((s) => ("gone" in s ? s : { ...s, data: withOwnDemotion(s.data, change.seatId, change.revision) }));
	};
	return (
		<Shell
			subtitle={
				data.canManage
					? `People who can sign in to ${data.workspaceName}. People in your directory do not need a seat.`
					: `People who can sign in to ${data.workspaceName}. Owners and Admins manage seats.`
			}
		>
			<FormMessage tone="success">{status}</FormMessage>
			{reloadFailed ? (
				<ProblemLine
					problem="refused"
					refused={
						reloadFailed === "failed"
							? READ_FAILED
							: "The latest seats did not load. Check your connection, then load them again."
					}
					action={
						<Button size="sm" variant="secondary" onClick={() => void reload()}>
							Load again
						</Button>
					}
				/>
			) : null}
			{data.canManage ? <InviteCard data={data} refreshing={refreshing} onApply={apply} onStale={stale} /> : null}
			<RosterCard data={data} refreshing={refreshing} onApply={apply} onStale={stale} onOwnSeat={ownSeat} />
			{data.canManage && data.invitations ? (
				<PendingCard
					data={data}
					invitations={data.invitations}
					refreshing={refreshing}
					onApply={apply}
					onStale={stale}
					place={place}
				/>
			) : null}
			{data.canManage && data.invitations?.used.length ? (
				<UsedCard used={data.invitations.used} zone={data.zone} />
			) : null}
		</Shell>
	);
}

function Shell({ subtitle, children }: { subtitle: string | null; children: React.ReactNode }) {
	return (
		<SeatsDialog description={subtitle}>
			<SectionBody className="app-sm:scroll-pt-28">{children}</SectionBody>
		</SeatsDialog>
	);
}

type Apply = (change: (d: SeatsData) => SeatsData, message?: string | null) => void;
type Changes = { onApply: Apply; onStale: () => void };
type OwnSeat = (change: { seatId: string; revision: Seat["revision"]; removed: boolean }, message: string) => void;

type InviteCommand = ReturnType<typeof inviteSeatRequest.parse>;
const ROLE_OPTIONS = [
	{ value: "member", label: "Member" },
	{ value: "admin", label: "Admin" },
];
const ROLE_HINT: Record<string, string> = {
	member: "Reads what their seat allows and works on tasks assigned to them.",
	admin: "Can also add and change people, meetings and tasks. The usual choice for a spouse or co-leader.",
};

function inviteRefused(code: string | null, retryAt: string | null, zone: string, place: string): string {
	switch (code) {
		case "invitation_rate_limited":
			return `This address has had 3 invitations in the last 30 days.${retryAt ? ` You can invite it again after ${formatMoment(retryAt, zone)}.` : ""}`;
		case "invitation_unavailable":
			return "This address can't be invited right now. Reload the list, then try again.";
		case "address_blocked":
			return "Invitation not sent: this address is blocked after an earlier bounce.";
		case "conflict":
			return `Your ${place} changed since this page loaded. Reload the page, then send again.`;
		default:
			return "The invitation was not sent. Nothing changed.";
	}
}

function inviteMessage(email: string, mailDelayed?: boolean) {
	return mailDelayed
		? `The invitation to ${email} is saved, but its email is delayed. You can share its code or link instead.`
		: `Invitation created for ${email}. Its email is on its way, and you can also share the code or link.`;
}
function InviteCard({
	data,
	refreshing,
	onApply,
	onStale,
}: {
	data: SeatsData;
	refreshing: boolean;
} & Changes) {
	const [email, setEmail] = useState("");
	const [role, setRole] = useState<"member" | "admin">("member");
	const [checked, setChecked] = useState(false);
	const [after, setAfter] = useState<
		{ retryAt: string | null } | { code: InvitationCode; email: string; firstTask: string | null } | null
	>(null);
	const retryAt = after && "retryAt" in after ? after.retryAt : null;
	const intent = useIntent<InviteCommand>("seat-invite");
	const locked = intent.held !== null || intent.pending !== null;
	const parsed = normalizedEmail.safeParse(email);
	const problem = checked ? emailProblem(email, parsed.success) : undefined;
	const emailRef = useRef<HTMLInputElement>(null);
	const place = placeWord(data.kind);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setChecked(true);
		if (!intent.held && (!parsed.success || emailProblem(email, true))) {
			emailRef.current?.focus();
			return;
		}
		let stale = false;
		const result = await intent.run(
			"invite",
			(requestKey) =>
				inviteSeatRequest.parse({
					requestKey,
					expectedRevision: data.revision,
					input: { workspace: data.workspace, recipientEmail: parsed.data, role },
				}),
			async (command) => {
				try {
					return await sendInvitation("invite", command);
				} catch (e) {
					setAfter({ retryAt: e instanceof SeatRefusal ? e.retryAt : null });
					stale = e instanceof SeatRefusal && e.code === "conflict";
					throw e;
				}
			},
			() => true,
		);
		if (result.ok) {
			setEmail("");
			setChecked(false);
			const { invitation, mailDelayed } = result.reply;
			setAfter(
				invitation.code
					? {
							code: invitation.code,
							email: invitation.recipientEmail,
							firstTask: offersFirstTask(data.kind, invitation.subject) ? invitation.invitationId : null,
						}
					: null,
			);
			onApply(
				(d) => withInvitation(d, sending(invitation, mailDelayed)),
				inviteMessage(invitation.recipientEmail, mailDelayed),
			);
		} else if (stale) onStale();
	}

	return (
		<section
			aria-labelledby="invite-title"
			className={cn(
				"rounded-lg bg-surface-2 px-5 py-[18px]",
				!after && !problem && !intent.problem && "top-0 z-10 app-sm:[@media(min-height:800px)]:sticky",
			)}
		>
			<div className="sr-only">
				<CardTitle id="invite-title" size="sm">
					Invite someone
				</CardTitle>
				<CardDescription>They get an email with a code and a link that work once, for 30 days.</CardDescription>
			</div>
			<form
				noValidate
				onSubmit={submit}
				{...leaveHoldMark(email.trim() !== "")}
				className="flex items-start gap-3 max-app-sm:flex-col max-app-sm:items-stretch"
			>
				<Field label="Email address" error={problem} className="min-w-0 flex-1 [&>label]:sr-only">
					<Input
						ref={emailRef}
						placeholder="Email address"
						name="email"
						type="email"
						icon={Mail01Icon}
						autoComplete="off"
						inputMode="email"
						spellCheck={false}
						autoCapitalize="none"
						value={email}
						readOnly={locked}
						onChange={(e) => {
							if (e.target.value.trim()) armLeaveHold();
							setEmail(e.target.value);
						}}
					/>
				</Field>
				<Field label="Role" className="w-[150px] max-app-sm:w-full [&>label]:sr-only">
					<Select
						options={ROLE_OPTIONS}
						value={role}
						disabled={locked}
						renderValue={(o) => o.label}
						renderOption={(o) => (
							<span className="flex max-w-[280px] flex-col py-0.5">
								<span>{o.label}</span>
								<span className="text-sm text-text-2 text-pretty">{ROLE_HINT[o.value]}</span>
							</span>
						)}
						onValueChange={(v) => setRole(v === "admin" ? "admin" : "member")}
					/>
				</Field>
				<Button
					type="submit"
					variant="primary"

					loading={intent.pending !== null}
					disabled={refreshing && !intent.held}
				>
					{intent.held ? "Try again" : "Send invitation"}
				</Button>
			</form>
			<ProblemLine
				problem={intent.problem}
				refused={inviteRefused(intent.code, retryAt, data.zone, place)}
				action={
					intent.held ? (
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
					) : undefined
				}
			/>
			{after && "code" in after ? (
				<div className="mt-4" aria-label={`Invitation for ${after.email}`} role="group">
					<p className="mb-2 text-sm text-text-2">
						Invitation for <span className="font-medium break-all text-ink">{after.email}</span>
					</p>
					<ShareCode code={after.code} link={joinLink(data.origin, after.code)} />
					{after.firstTask ? (
						<div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
							<Button asChild variant="secondary" size="sm">
								<Link href={firstTaskPath(after.firstTask)} prefetch={false}>
									<Icon icon={Task01Icon} size={16} />
									Give them a first task
								</Link>
							</Button>
							<span className="text-sm text-text-2 text-pretty">It becomes theirs when they join.</span>
						</div>
					) : null}
				</div>
			) : null}
			<LeaveQuestion />
		</section>
	);
}

function LeaveQuestion() {
	const request = useLeaveRequest();
	return (
		<ConfirmDialog
			open={request !== null}
			onOpenChange={(open) => {
				if (!open) request?.stay();
			}}
			title="Discard unsaved changes?"
			description="The address you typed in Invite someone has not been sent. Leaving this page discards it."
			cancelLabel="Keep editing"
			confirmLabel="Discard changes"
			tone="danger"
			onConfirm={() => request?.leave()}
		/>
	);
}

type RoleCommand = ReturnType<typeof appointAdminRequest.parse> | ReturnType<typeof demoteSeatRequest.parse>;
function RosterCard({
	data,
	refreshing,
	onApply,
	onStale,
	onOwnSeat,
}: {
	data: SeatsData;
	refreshing: boolean;
	onOwnSeat: OwnSeat;
} & Changes) {
	const roleIntent = useIntent<RoleCommand>("seat-role");
	const [more, setMore] = useState<"idle" | "loading" | "lost" | "failed">("idle");
	const items = data.roster.items;
	const next = data.roster.next;
	const active = items
		.filter((s) => s.status === "active")
		.sort(
			(a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.displayName.localeCompare(b.displayName),
		);
	const removed = items.filter((s) => s.status === "removed");
	const busy = roleIntent.pending;
	const held = roleIntent.held;

	async function changeRole(seat: Seat, to: "admin" | "member") {
		const result = await roleIntent.run(
			seat.seatId,
			(requestKey) =>
				to === "admin"
					? appointAdminRequest.parse({
							requestKey,
							expectedRevision: seat.revision,
							input: { seatId: seat.seatId, expectedRole: "member", to: "admin" },
						})
					: demoteSeatRequest.parse({
							requestKey,
							expectedRevision: seat.revision,
							input: { seatId: seat.seatId, expectedRole: "admin", to: "member" },
						}),
			(command) => send(command.input.to === "admin" ? "appointAdmin" : "demote", command, seatMutationResult),
			() => true,
		);
		const said = `${seat.displayName} is now ${to === "admin" ? "an Admin" : "a Member"}.`;
		if (result.ok && seat.isSelf)
			onOwnSeat({ seatId: seat.seatId, revision: result.reply.revision, removed: false }, said);
		else if (result.ok) onApply((d) => withRole(d, seat.seatId, to, result.reply.revision), said);
		else if (result.problem === "refused") onStale();
	}

	async function loadMore() {
		if (!next) return;
		setMore("loading");
		try {
			const r = await readSeatsPage("seats", next);
			if (r.status !== "ok") throw new Error("refused");
			const page = seatListResult.parse(r.value);
			onApply((d) => withPage(d, { list: "seats", value: page }));
			setMore("idle");
		} catch (error) {
			setMore(thrownRead(error).status);
		}
	}

	const roleProblem = roleIntent.problem;
	return (
		<section className="mt-4" aria-labelledby="roster-title" aria-busy={refreshing}>
			<div className="sr-only">
				<CardTitle id="roster-title" size="sm">
					Seats
				</CardTitle>
				<span className="text-sm text-text-3">{counted(active.length, "seat")}</span>
			</div>
			<ul className="flex flex-col">
				{active.map((seat) => {
					const canRole = seat.allowedActions.includes("appoint_admin") || seat.allowedActions.includes("demote");
					const canRemove = seat.allowedActions.includes("remove");
					const mine = roleIntent.held === seat.seatId || roleIntent.pending === seat.seatId;
					const elsewhere = ((held !== null || busy !== null) && !mine) || refreshing;
					return (
						<li
							key={seat.seatId}
							className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-line py-4 first:border-t-0"
						>
							<Avatar
								name={seat.displayName}
								src={seat.avatar ? avatarRoute(seat.avatar) : undefined}
								tone={seat.isSelf ? "green" : "blue"}
								size="sm"
								decorative
							/>
							<div className="min-w-0 flex-1 basis-48">
								<p className="text-[15px] font-medium text-ink">
									{seat.displayName}
									{seat.isSelf ? <span className="ml-1 text-sm font-normal text-text-3">(you)</span> : null}
								</p>
								<p className="mt-0.5 text-text-2">{joinedText(seat, data.zone)}</p>
							</div>
							<div className="flex items-center gap-2 max-app-sm:w-full max-app-sm:pl-11">
								{canRole ? (
									<>
										<Select
											aria-label={`Role for ${seat.displayName}`}
											options={ROLE_OPTIONS}
											value={mine && roleIntent.held ? (seat.role === "admin" ? "member" : "admin") : seat.role}
											disabled={elsewhere || mine}
											onValueChange={(v) => {
												if (v !== seat.role) void changeRole(seat, v === "admin" ? "admin" : "member");
											}}
											className="h-[34px] w-[130px]"
										/>
										{roleIntent.held === seat.seatId ? (
											<Button
												size="sm"
												variant="secondary"
												loading={roleIntent.pending === seat.seatId}
												onClick={() => void changeRole(seat, seat.role === "admin" ? "member" : "admin")}
											>
												Try again
											</Button>
										) : null}
									</>
								) : (
									<Tag>{ROLE_NAME[seat.role]}</Tag>
								)}
								{canRemove ? (
									<RemoveDialog
										seat={seat}
										workspaceName={data.workspaceName}
										onRemoved={(said, revision) =>
											seat.isSelf
												? onOwnSeat({ seatId: seat.seatId, revision, removed: true }, said)
												: onApply((d) => withRemoved(d, seat.seatId, revision), said)
										}
										onClosedUnconfirmed={() => onStale()}
										trigger={
											<Button
												variant="ghost"
												size="sm"
												disabled={elsewhere || mine}
												aria-label={`Remove ${seat.displayName}'s seat`}
											>
												Remove
											</Button>
										}
									/>
								) : null}
							</div>
						</li>
					);
				})}
			</ul>
			<ProblemLine
				problem={roleProblem}
				refused="The role did not change. Someone may have changed this seat, so the list was loaded again. Try again if you still want the change."
				action={
					roleIntent.held ? (
						<Button
							size="sm"
							variant="secondary"
							onClick={() => {
								roleIntent.release();
								onStale();
							}}
						>
							Reload the list
						</Button>
					) : undefined
				}
			/>
			{next ? (
				<div className="mt-3 flex flex-wrap items-center gap-3">
					<Button size="sm" variant="secondary" loading={more === "loading"} onClick={() => void loadMore()}>
						Show more seats
					</Button>
					<InlineAlert className="min-w-0 flex-1 basis-64">
						{more === "failed" ? READ_FAILED : more === "lost" ? "More seats did not load. Try again." : null}
					</InlineAlert>
				</div>
			) : null}
			{removed.length ? (
				<details className="mt-4 border-t border-line pt-3">
					<summary className="rounded-sm text-sm font-medium text-text-2">Removed seats ({removed.length})</summary>
					<ul className="mt-2 flex flex-col">
						{removed.map((seat) => (
							<li key={seat.seatId} className="flex items-center gap-3 py-2.5">
								<Avatar name={seat.displayName} tone="ink" size="xs" decorative />
								<p className="min-w-0 flex-1 text-sm text-text-2">{seat.displayName}</p>
								<Tag>Removed</Tag>
							</li>
						))}
					</ul>
				</details>
			) : null}
		</section>
	);
}

type InvitationCommand = ReturnType<typeof resendInvitationRequest.parse>;
type Action = "invite" | "resend" | "revoke";

function resendRefused(code: string | null, retryAt: string | null, zone: string): string {
	if (code === "invitation_rate_limited")
		return `This address has had 3 invitation emails in the last 30 days.${retryAt ? ` You can send it again after ${formatMoment(retryAt, zone)}.` : ""}`;
	if (code === "address_blocked") return "Invitation not sent: this address is blocked after an earlier bounce.";
	if (code === "invitation_cooldown")
		return retryAt
			? `This invitation was just sent. You can resend it after ${formatMoment(retryAt, zone)}.`
			: "This invitation was just sent. Wait a minute, then resend it.";
	return "The invitation was not sent again. It may have been accepted or revoked. Reload the list.";
}

function PendingCard({
	data,
	invitations,
	refreshing,
	onApply,
	onStale,
	place,
}: {
	data: SeatsData;
	invitations: Invitations;
	refreshing: boolean;
	place: string;
} & Changes) {
	const invite = useIntent<InviteCommand>("seat-invite");
	const resend = useIntent<InvitationCommand>("seat-resend");
	const revoke = useIntent<InvitationCommand>("seat-revoke");
	const [last, setLast] = useState<Action>("resend");
	const [retryAt, setRetryAt] = useState<string | null>(null);
	const [more, setMore] = useState<"idle" | "loading" | "lost" | "failed">("idle");
	const [sent, setSent] = useState<string | null>(null);
	const items = invitations.items;
	const waiting = items.filter((i) => i.status === "pending").length;
	const next = invitations.next;
	const intent = last === "invite" ? invite : last === "resend" ? resend : revoke;
	const busy = invite.pending ?? resend.pending ?? revoke.pending;
	const held = invite.held ?? resend.held ?? revoke.held;

	async function act(action: Action, invitation: PendingInvitation) {
		setLast(action);
		setSent(null);
		if (action === "invite") {
			const make = freshInvite(data, invitation);
			if (!make) return;
			const result = await invite.run(
				invitation.invitationId,
				make,
				async (command) => {
					try {
						return await sendInvitation("invite", command);
					} catch (e) {
						setRetryAt(e instanceof SeatRefusal ? e.retryAt : null);
						throw e;
					}
				},
				() => true,
			);
			if (result.ok) {
				const { invitation: fresh, mailDelayed } = result.reply;
				onApply((d) => withInvitation(d, sending(fresh, mailDelayed)), null);
				setSent(inviteMessage(fresh.recipientEmail, mailDelayed));
			}
			return;
		}
		const make = (requestKey: string) =>
			(action === "resend" ? resendInvitationRequest : revokeInvitationRequest).parse({
				requestKey,
				expectedRevision: invitation.revision,
				input: { invitationId: invitation.invitationId },
			});
		if (action === "resend") {
			const result = await resend.run(
				invitation.invitationId,
				make,
				async (command) => {
					try {
						return await sendInvitation("resend", command);
					} catch (e) {
						setRetryAt(e instanceof SeatRefusal ? e.retryAt : null);
						throw e;
					}
				},
				() => true,
			);
			if (result.ok) {
				const at = formatMoment(result.reply.invitation.sentAt, data.zone);
				onApply((d) => withInvitation(d, sending(result.reply.invitation)), null);
				setSent(
					result.reply.invitation.code
						? result.reply.mailDelayed
							? `The invitation to ${invitation.recipientEmail} was saved at ${at}, but its email is delayed. Its code and link stay the same.`
							: `Sent again to ${invitation.recipientEmail} at ${at}. Its code and link stay the same.`
						: result.reply.mailDelayed
							? `The invitation to ${invitation.recipientEmail} was saved with a new link at ${at}, but its email is delayed. The old link no longer works. You do not need to resend it unless it expires.`
							: `Sent again to ${invitation.recipientEmail} at ${at}. The old link no longer works, and the list below shows if the email can't be sent.`,
				);
			}
			return;
		}
		const result = await revoke.run(
			invitation.invitationId,
			make,
			(c) => send("revoke", c, invitationRevokedResult),
			() => true,
		);
		if (result.ok)
			return onApply(
				(d) => withoutInvitation(d, invitation.invitationId),
				`The invitation to ${invitation.recipientEmail} was revoked.`,
			);
		return {
			refused:
				result.problem === "unknown"
					? "We could not confirm this. Check your connection, then select Revoke again. It never revokes twice."
					: result.problem === "busy"
						? "Another change is still on its way. Wait for it, then try again."
						: "The invitation was not revoked. It may have been accepted already. Reload the list.",
		};
	}

	async function loadMore() {
		if (!next) return;
		setMore("loading");
		try {
			const r = await readSeatsPage("invitations", next);
			if (r.status !== "ok") throw new Error("refused");
			const page = invitationListResult.parse(r.value);
			onApply((d) => withPage(d, { list: "invitations", value: page }));
			setMore("idle");
		} catch (error) {
			setMore(thrownRead(error).status);
		}
	}

	return (
		<section aria-labelledby="pending-title" aria-busy={refreshing}>
			<div className="flex items-baseline justify-between gap-2.5 pt-[18px] pr-1 pb-2 text-sm font-semibold text-text-2">
				<h3 className="font-sans text-sm font-semibold" id="pending-title">
					Waiting for an answer
				</h3>
				<span className="text-sm text-text-3">{waiting}</span>
			</div>
			{items.length === 0 ? (
				<p className="mt-2 text-sm text-text-3">
					No invitations are waiting. Invitations you send appear here until they are accepted or expire.
				</p>
			) : (
				<ul className="flex flex-col">
					{items.map((invitation) => {
						const slot = invitation.invitationId;
						const lockedTo: Action | null =
							invite.held === slot || invite.pending === slot
								? "invite"
								: resend.held === slot || resend.pending === slot
									? "resend"
									: revoke.held === slot || revoke.pending === slot
										? "revoke"
										: null;
						const elsewhere =
							((held !== null || busy !== null) && lockedTo === null) || (refreshing && lockedTo === null);
						return (
							<li
								key={slot}
								className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-line py-4 first:border-t-0"
							>
								<span
									aria-hidden="true"
									className="mt-1.5 grid size-8 flex-none self-start place-items-center rounded-full border-[1.5px] border-dashed border-line-2 text-text-3"
								>
									<Icon icon={Mail01Icon} size={14} />
								</span>
								<div className="min-w-0 flex-1 basis-48">
									<p className="text-[15px] font-medium break-all text-ink">{invitation.recipientEmail}</p>
									<p className={invitation.status === "expired" ? "mt-0.5 text-magenta-600" : "mt-0.5 text-text-2"}>
										{invitationText(invitation, data.zone)}
									</p>
									{invitation.status === "pending" && <DeliveryLine delivery={invitation.delivery} zone={data.zone} />}
									{invitation.status === "pending" && invitation.code ? (
										<ShareCode
											className="mt-2.5 bg-transparent p-0"
											code={invitation.code}
											link={joinLink(data.origin, invitation.code)}
										/>
									) : null}
								</div>
								{invitation.status === "expired" ? (
									freshInvite(data, invitation) ? (
										<Button
											variant="secondary"
											size="sm"
											loading={invite.pending === slot}
											disabled={elsewhere}
											aria-label={`${invite.held === slot ? "Try again" : "Send again"} to ${invitation.recipientEmail}`}
											onClick={() => void act("invite", invitation)}
										>
											{invite.held === slot ? "Try again" : "Send again"}
										</Button>
									) : (
										<Tag tone="amber">Expired</Tag>
									)
								) : (
									<div className="flex gap-2 self-start max-app-sm:w-full max-app-sm:pl-11">
										<Button
											variant="secondary"
											size="sm"
											loading={resend.pending === slot}
											disabled={elsewhere || lockedTo === "revoke"}
											onClick={() => void act("resend", invitation)}
											aria-label={`${resend.held === slot ? "Try resending" : "Resend"} the invitation to ${invitation.recipientEmail}`}
										>
											{resend.held === slot ? "Try again" : "Resend"}
										</Button>
										<ConfirmDialog
											title="Revoke this invitation?"
											description={`The ${invitation.code ? "code and link" : "link"} sent to ${invitation.recipientEmail} ${invitation.code ? "stop" : "stops"} working. You can invite them to your ${place} again later.`}
											confirmLabel="Revoke invitation"
											onConfirm={() => act("revoke", invitation)}
											trigger={
												<Button
													variant="ghost"
													size="sm"
													disabled={elsewhere || lockedTo === "resend"}
													aria-label={`Revoke the invitation to ${invitation.recipientEmail}`}
												>
													Revoke
												</Button>
											}
										/>
									</div>
								)}
							</li>
						);
					})}
				</ul>
			)}
			<FormMessage tone="success">{sent}</FormMessage>
			{last !== "revoke" ? (
				<ProblemLine
					problem={intent.problem}
					refused={
						last === "invite"
							? inviteRefused(intent.code, retryAt, data.zone, place)
							: resendRefused(intent.code, retryAt, data.zone)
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
			) : null}
			{next ? (
				<div className="mt-3 flex flex-wrap items-center gap-3">
					<Button size="sm" variant="secondary" loading={more === "loading"} onClick={() => void loadMore()}>
						Show more invitations
					</Button>
					<InlineAlert className="min-w-0 flex-1 basis-64">
						{more === "failed" ? READ_FAILED : more === "lost" ? "More invitations did not load. Try again." : null}
					</InlineAlert>
				</div>
			) : null}
		</section>
	);
}

function DeliveryLine({ delivery, zone }: { delivery: PendingInvitation["delivery"]; zone: string }) {
	const view = deliveryView(delivery, zone);
	return (
		<p
			className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-2"
			data-delivery={delivery.state}
		>
			<StatusBadge status={view.status} size="sm">
				{view.label}
			</StatusBadge>
			<span>{view.detail}</span>
		</p>
	);
}

function UsedCard({ used, zone }: { used: UsedInvitation[]; zone: string }) {
	return (
		<section aria-labelledby="used-title">
			<div className="flex items-baseline justify-between gap-2.5 pt-[18px] pr-1 pb-2 text-sm font-semibold text-text-2">
				<h3 className="font-sans text-sm font-semibold" id="used-title">
					Joined with an invitation
				</h3>
				<span className="text-sm text-text-3">{used.length}</span>
			</div>
			<CardDescription>Invitations used in the last 30 days, and who joined with each.</CardDescription>
			<ul className="flex flex-col">
				{used.map((u) => (
					<li key={u.invitationId} className="flex items-center gap-3 border-t border-line py-3.5 first:border-t-0">
						<span
							aria-hidden="true"
							className="grid size-8 flex-none place-items-center rounded-full bg-surface-2 text-text-2"
						>
							<Icon icon={UserCheck01Icon} size={14} />
						</span>
						<div className="min-w-0 flex-1">
							<p className="text-[15px] font-medium break-all text-ink">
								{u.joined.displayName ?? u.joined.email ?? "Removed account"}
							</p>
							{u.joined.displayName && u.joined.email ? (
								<p className="text-sm break-all text-text-2">{u.joined.email}</p>
							) : null}
							<p className="text-sm text-text-3">{usedText(u, zone)}</p>
							{u.joined.email !== u.recipientEmail ? (
								<p className="text-sm text-text-3 break-all">Invited as {u.recipientEmail}</p>
							) : null}
						</div>
					</li>
				))}
			</ul>
		</section>
	);
}
