"use client";

import {
	CheckmarkCircle02Icon,
	Clock01Icon,
	LockKeyIcon,
	Mail01Icon,
	MailValidation01Icon,
	UserIcon,
	WifiDisconnected01Icon,
} from "@hugeicons/core-free-icons";
import {
	acceptOfferedSeatInvitationRequest,
	acceptSeatInvitationRequest,
	DISCOVERY_HOME,
	invitationDescriptionResult,
	joinPath,
	ONBOARDING_HOME,
	nativePassword,
	type InvitationCode,
	respondResidentInvitationRequest,
	residentInvitationDecisionResult,
	seatInvitationAcceptedResult,
	type InvitationViewerFit,
} from "@everyfield/contracts/identity";
import { Button, ConfirmDialog, Field, Input, Skeleton } from "@everyfield/ui/controls";
import { Avatar } from "@everyfield/ui/display";
import { cn, Icon, Lockup } from "@everyfield/ui/foundations";
import Link from "next/link";
import { createContext, use, useCallback, useRef, useState, type FormEvent, type ReactNode } from "react";
import { spendOneTimeLinkValue, useOneTimeLinkValue } from "../../../components/location.ts";
import { NotAvailable } from "../../access/AccessStates";
import { Refusal, useIntent, useLoad } from "../../../components/intent.ts";
import { ProblemLine } from "../../organizations/parts";
import { ResidencyDisclosure } from "../../organizations/Residency";
import { identityApi, loadPage } from "../api";
import { AuthFooter, AuthHeading } from "../AuthFrame";
import { refusalMessage } from "../messages";
import { FormMessage, Outcome, PasswordInput } from "../parts";
import { AFTER_SIGN_IN, SignInForm } from "../SignInScreen";
import {
	acceptOfferedSeatInvitation,
	acceptSeatInvitation,
	readInvitation,
	respondResidentInvitation,
	tabStore,
} from "./client";
import {
	joinTitle,
	ROLE_TEXT,
	type Description,
	type Held,
	type OfferedSeatCommand,
	type ResidentCommand,
	type SeatCommand,
} from "./model";
import { churchTime } from "@everyfield/contracts/common";
import { FullPageLink } from "@/components/native";
import { ChurchZoneContext, useChurchZone } from "@/components/church-zone";

const PageContext = createContext("/invitation");

export function InvitationByCode({ code }: { code: InvitationCode }) {
	return (
		<PageContext value={joinPath(code)}>
			<InvitationFor proof={code} />
		</PageContext>
	);
}

type Session = Awaited<ReturnType<typeof readInvitation>>["session"];
type Read = {
	description: ReturnType<typeof invitationDescriptionResult.parse>;
	zone: string;
	session: Session;
	fit: InvitationViewerFit | null;
	mailDelayed: boolean;
};
type ExpiredDescription = Extract<Read["description"], { status: "expired" }>;

export function InvitationScreen() {
	const proof = useOneTimeLinkValue("invitation");
	if (proof === undefined) return <Loading />;
	if (!proof) return <Unavailable />;
	return <InvitationFor key={proof} proof={proof} />;
}

function InvitationFor({ proof }: { proof: string }) {
	const fetch = useCallback(async (): Promise<Read> => {
		const r = await readInvitation(proof);
		return {
			description: invitationDescriptionResult.parse(r.description),
			zone: r.zone,
			session: r.session,
			fit: r.fit ?? null,
			mailDelayed: r.mailDelayed === true,
		};
	}, [proof]);
	const { state, reload, update, refreshing } = useLoad(fetch, "The invitation did not load");
	const [held, setHeld] = useState<Held | null>(() => tabStore.held(proof));
	const [joining, setJoining] = useState<string | null>(() => tabStore.joining());

	if (state.status === "loading") return <Loading />;
	if (state.status === "error")
		return (
			<div role="alert">
				<Outcome
					icon={WifiDisconnected01Icon}
					tone="magenta"
					title="The invitation did not load"
					actions={
						<Button variant="primary" onClick={reload} className="w-full">
							Try again
						</Button>
					}
				>
					Unable to reach Everyfield. Check your connection and try again.
				</Outcome>
			</div>
		);
	if (state.status !== "ready") return <Loading />;
	const { description, session, fit, mailDelayed, zone } = state.data;
	if (held)
		return (
			<Unconfirmed
				held={held}
				onSettled={() => {
					tabStore.release();
					setHeld(null);
					reload();
				}}
			/>
		);
	if (description.status === "unavailable") return <Unavailable />;
	if (description.status === "expired") return <Expired description={description} />;
	if (session === "unavailable")
		return (
			<Outcome
				icon={WifiDisconnected01Icon}
				tone="magenta"
				title="Sign-in is unavailable"
				actions={
					<Button variant="primary" onClick={reload} className="w-full">
						Try again
					</Button>
				}
			>
				Everyfield could not check your sign-in. Try again in a few minutes.
			</Outcome>
		);
	const joined = async (email: string): Promise<Read | null> => {
		tabStore.setJoining(email);
		setJoining(email);
		try {
			const fresh = await fetch();
			update(() => fresh);
			return fresh;
		} catch {
			reload();
			return null;
		}
	};
	const signedIn = session !== "signed_out";
	const answer = {
		description,
		proof,
		refreshing,
		onRefused: reload,
		onHeld: setHeld,
		joining,
	};
	return (
		<ChurchZoneContext value={zone}>
			{description.subject.purpose === "seat" ? (
				<SeatFlow {...answer} fit={fit} mailDelayed={mailDelayed} signedIn={signedIn} onJoined={joined} />
			) : !signedIn ? (
				<SignedOut description={description} proof={proof} onJoined={joined} />
			) : (
				<ResidentAnswer {...answer} />
			)}
		</ChurchZoneContext>
	);
}

function Loading() {
	return (
		<div aria-busy="true">
			<span className="sr-only" role="status">
				Loading the invitation
			</span>
			<Skeleton shape="block" height={72} />
			<Skeleton width="70%" height={38} className="mt-7" />
			<Skeleton width="90%" className="mt-3" />
			<Skeleton shape="block" height={44} className="mt-8" />
		</div>
	);
}

function Unavailable() {
	return (
		<>
			<NotAvailable scope="page" homeHref={AFTER_SIGN_IN} />
			<p className="mt-4 text-center text-sm text-text-2 text-pretty">
				If you expected an invitation, ask the person who sent it for a new link.
			</p>
		</>
	);
}

function Expired({ description }: { description: ExpiredDescription }) {
	const inviter = description.inviterDescription;
	const owner = description.ownerName;
	const ask =
		owner === null
			? `Ask ${inviter}, who sent it, for a new one.`
			: owner === inviter
				? `Ask ${inviter}, the Owner of ${description.workspaceName}, for a new one.`
				: `Ask ${inviter}, who sent it, or ${owner}, the Owner of ${description.workspaceName}, for a new one.`;
	return (
		<Outcome icon={Clock01Icon} tone="amber" title="This invitation has expired" actions={null}>
			The invitation to {description.workspaceName} has expired. Invitations work for 30 days. {ask}
		</Outcome>
	);
}

function Notice({ description, variant }: { description: Description; variant?: "create" | "login" }) {
	const zone = useChurchZone();
	const s = description.subject;
	const compact = variant === "create";
	const login = variant === "login";
	return (
		<div
			className={
				compact
					? "mt-2"
					: cn(
							"mb-7 flex gap-3 rounded-card bg-blue-50 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ef-blue-500)_20%,transparent)]",
							login ? "items-center px-5 py-2" : "items-start px-4 py-3.5",
						)
			}
		>
			{compact ? null : <Avatar name={description.inviterDescription} tone="green" size="sm" decorative />}
			<div className={cn("min-w-0 text-sm wrap-anywhere", compact ? "text-text-2" : login ? "text-ink" : "text-ink-2")}>
				<p>
					<b className="font-semibold text-ink">{description.inviterDescription}</b> invited you{" "}
					{s.purpose === "seat" ? (
						<>
							to join <b className="font-semibold text-ink">{description.workspaceName}</b> as{" "}
							{ROLE_TEXT[s.role].withArticle}.
						</>
					) : (
						<>
							to link your account to <b className="font-semibold text-ink">{description.workspaceName}</b>. This does
							not give you a seat there.
						</>
					)}
				</p>
				<p className={cn("text-text-3", login ? "mt-0.5" : "mt-1", variant && "text-xs")}>
					Expires <time dateTime={description.expiresAt}>{churchTime(description.expiresAt, zone)}</time>
				</p>
			</div>
		</div>
	);
}

type Mode = { mode: "join" } | { mode: "sign_in"; email: string; afterRegister: boolean };
type FieldName = "name" | "password";

function SignedOut({
	description,
	proof,
	onJoined,
}: {
	description: Description;
	proof: string;
	onJoined: (email: string) => void;
}) {
	const [mode, setMode] = useState<Mode>(() => {
		const email = tabStore.switching(proof);
		return email ? { mode: "sign_in", email, afterRegister: false } : { mode: "join" };
	});
	const page = use(PageContext);
	const seat = description.subject.purpose === "seat";
	const label = seat ? "join" : "continue";
	if (mode.mode === "sign_in")
		return (
			<div data-sign-in={seat || undefined}>
				<Notice description={description} variant={seat ? "login" : undefined} />
				<AuthHeading title={mode.afterRegister ? "Sign in to continue" : "Welcome back"}>
					{mode.afterRegister
						? `Enter the password for ${mode.email} to finish. If you forgot it, reset it from the link below.`
						: seat
							? "Sign in to accept the invitation."
							: "Sign in to answer the invitation."}
				</AuthHeading>
				<SignInForm returnTo={page} initialEmail={mode.email} submitLabel={`Sign in and ${label}`} />
				<AuthFooter>
					New to Everyfield?{" "}
					<button type="button" className={INLINE} onClick={() => setMode({ mode: "join" })}>
						Create an account
					</button>
				</AuthFooter>
			</div>
		);
	return (
		<div
			data-seat-create={seat || undefined}
			className={seat ? "mx-auto min-h-[656px] max-w-[306px] px-[18px] pt-[58px] pb-[18px] wrap-anywhere" : undefined}
		>
			{seat ? (
				<>
					<Link href="/" className="block w-fit text-ink" aria-label="Everyfield home">
						<Lockup className="h-[18px] w-auto" />
					</Link>
					<h1 className="mt-[18px] text-2xl leading-[1.15] text-text">{joinTitle(description)}</h1>
					<Notice description={description} variant="create" />
					<p className="mt-1 text-sm text-text-2">Create your account to accept.</p>
				</>
			) : (
				<>
					<Notice description={description} />
					<AuthHeading title={joinTitle(description)}>Create your account, then choose what to share.</AuthHeading>
				</>
			)}
			<JoinForm
				compact={seat}
				proof={proof}
				email={description.recipientEmail}
				submitLabel={`Create account and ${label}`}
				onJoined={onJoined}
				onSignInNeeded={(email) => setMode({ mode: "sign_in", email, afterRegister: true })}
			/>
			<AuthFooter compact={seat}>
				{seat ? null : "Already use Everyfield? "}
				<button
					type="button"
					className={seat ? "min-h-9 underline underline-offset-2" : INLINE}
					onClick={() => setMode({ mode: "sign_in", email: "", afterRegister: false })}
				>
					{seat ? "I already have an account" : "Sign in to answer"}
				</button>
			</AuthFooter>
		</div>
	);
}

const INLINE = "rounded-md font-semibold text-ink underline-offset-4 hover:underline disabled:opacity-60";

export function JoinForm({
	compact,
	proof,
	email,
	submitLabel,
	onJoined,
	onSignInNeeded,
}: {
	compact: boolean;
	proof: string;
	email: string;
	submitLabel: string;
	onJoined: (email: string) => void;
	onSignInNeeded: (email: string) => void;
}) {
	const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
	const [refusal, setRefusal] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [requestKey] = useState(() => crypto.randomUUID());
	const fieldHeight = compact ? "h-[46px]" : undefined;
	const nameRef = useRef<HTMLInputElement>(null);
	const passwordRef = useRef<HTMLInputElement>(null);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const name = String(data.get("name") ?? "").trim();
		const password = String(data.get("password") ?? "");
		const next: Partial<Record<FieldName, string>> = {
			name: name ? undefined : "Enter your name.",
			password: nativePassword.safeParse(password).success
				? undefined
				: password.length > 1024
					? "Use 1,024 characters or fewer."
					: "Use at least 8 characters.",
		};
		setErrors(next);
		setRefusal(null);
		const first = (["name", "password"] as const).find((f) => next[f]);
		if (first) {
			({ name: nameRef, password: passwordRef })[first].current?.focus();
			return;
		}
		setBusy(true);
		const registered = await identityApi.register({
			kind: "invitation",
			name,
			email,
			password,
			requestKey,
			invitationProof: proof,
		});
		if (registered.status !== "ok") {
			setBusy(false);
			setRefusal(refusalMessage("register", registered));
			return;
		}
		if (registered.value.status === "signed_in") {
			onJoined(email);
			return;
		}
		setBusy(false);
		onSignInNeeded(email);
	}

	return (
		<form noValidate onSubmit={submit} className={cn("flex flex-col", compact ? "mt-3.5 gap-2.5" : "mt-6 gap-4")}>
			<Field label="Your name" error={errors.name}>
				<Input
					ref={nameRef}
					name="name"
					icon={compact ? undefined : UserIcon}
					boxClassName={fieldHeight}
					autoComplete="name"
					maxLength={200}
				/>
			</Field>
			<Field label="Email" hint="The invitation was sent to this address.">
				<Input
					name="email"
					type="email"
					icon={compact ? undefined : Mail01Icon}
					trailing={compact ? <Icon icon={LockKeyIcon} size={18} className="text-text-3" /> : undefined}
					autoComplete="username"
					value={email}
					readOnly
					boxClassName={cn("bg-surface-2", fieldHeight)}
				/>
			</Field>
			<Field label="Create a password" hint="8 to 1,024 characters." error={errors.password}>
				<PasswordInput
					showLock={!compact}
					boxClassName={fieldHeight}
					ref={passwordRef}
					name="password"
					autoComplete="new-password"
				/>
			</Field>
			<FormMessage tone="error">{refusal}</FormMessage>
			<Button type="submit" variant="primary" loading={busy} className={cn("w-full", compact && "mt-1.5")}>
				{submitLabel}
			</Button>
		</form>
	);
}

const ONE_SEAT =
	"Each Everyfield account holds one seat at a time, and yours already has a seat in another church or organization.";

function refusedText(code: string | null): string {
	if (code === "temporary") return "Someone is changing this invitation right now. Try again in a moment.";
	if (code === "already_seated") return `${ONE_SEAT} Nothing changed.`;
	return "This invitation can't be accepted with this account. If you haven't confirmed your email yet, confirm it and try again. Otherwise, ask the person who invited you for a new invitation.";
}

async function sendSeat(command: SeatCommand) {
	const reply = await acceptSeatInvitation(command);
	if (reply.status === "refused") throw new Refusal(reply.code);
	return seatInvitationAcceptedResult.parse(reply.value);
}

async function sendOfferedSeat(command: OfferedSeatCommand) {
	const reply = await acceptOfferedSeatInvitation(command);
	if (reply.status === "refused") throw new Refusal(reply.code);
	return seatInvitationAcceptedResult.parse(reply.value);
}

async function sendResident(command: ResidentCommand): Promise<ResidentDone> {
	const reply = await respondResidentInvitation(command);
	if (reply.status === "refused" && reply.code === "already_linked") return { status: "already_linked" };
	if (reply.status === "refused") throw new Refusal(reply.code);
	return residentInvitationDecisionResult.parse(reply.value);
}

function holding<C, T>(store: (command: C) => void, send: (command: C) => Promise<T>) {
	return async (command: C) => {
		store(command);
		return send(command);
	};
}

function SignOutLine() {
	const [busy, setBusy] = useState(false);
	const page = use(PageContext);
	return (
		<AuthFooter>
			Signed in with a different account?{" "}
			<button
				type="button"
				className={INLINE}
				disabled={busy}
				onClick={async () => {
					setBusy(true);
					await identityApi.signOut();
					loadPage(page);
				}}
			>
				Sign out
			</button>
		</AuthFooter>
	);
}

type AnswerProps = {
	description: Description;
	proof: string;
	refreshing: boolean;
	onRefused: () => void;
	onHeld: (held: Held) => void;
	joining: string | null;
};

type SeatAccepted = ReturnType<typeof seatInvitationAcceptedResult.parse>;

function SeatFlow({
	description,
	proof,
	refreshing,
	onRefused,
	onHeld,
	joining,
	fit,
	mailDelayed,
	signedIn,
	onJoined,
}: AnswerProps & {
	fit: InvitationViewerFit | null;
	mailDelayed: boolean;
	signedIn: boolean;
	onJoined: (email: string) => Promise<Read | null>;
}) {
	const intent = useIntent<SeatCommand>("seat-accept");
	const [done, setDone] = useState<SeatAccepted | null>(null);
	const [confirm, setConfirm] = useState<{ tries: number } | null>(null);
	const link = useConfirmationLink();
	const role = description.subject.purpose === "seat" ? description.subject.role : "member";

	async function accept(asJoining: string | null, to: Description = description) {
		setConfirm((c) => c && { tries: c.tries + 1 });
		const result = await intent.run(
			to.invitationId,
			(requestKey) =>
				acceptSeatInvitationRequest.parse({
					requestKey,
					expectedRevision: to.revision,
					input: { invitationId: to.invitationId, proof },
				}),
			holding(
				(command: SeatCommand) => tabStore.hold({ proof, workspaceName: to.workspaceName, kind: "seat", command }),
				async (command: SeatCommand) => {
					try {
						return await sendSeat(command);
					} catch (e) {
						if (e instanceof Refusal && e.code !== "temporary" && asJoining) {
							if (!mailDelayed) link.sentAtSignUp();
							setConfirm((c) => c ?? { tries: 1 });
						}
						throw e;
					}
				},
			),
			() => true,
		);
		if (result.ok) {
			tabStore.release();
			tabStore.setJoining(null);
			spendOneTimeLinkValue("invitation");
			setDone(result.reply);
			return;
		}
		if (result.problem === "refused") {
			tabStore.release();
			onRefused();
		}
		const kept = result.problem === "unknown" ? tabStore.held(proof) : null;
		if (kept) onHeld(kept);
	}

	if (!signedIn)
		return (
			<SignedOut
				description={description}
				proof={proof}
				onJoined={async (email) => {
					const fresh = await onJoined(email);
					if (
						fresh?.description.status === "pending" &&
						fresh.session !== "signed_out" &&
						fresh.session !== "unavailable"
					)
						void accept(email, fresh.description);
				}}
			/>
		);
	if (done) return <Joined workspaceName={description.workspaceName} accepted={done} />;
	if (joining && confirm)
		return (
			<ConfirmEmail
				email={joining}
				busy={intent.pending !== null || refreshing}
				stillRefused={confirm.tries > 1 && intent.problem === "refused"}
				sent={link.sent}
				delayed={link.sent === "delayed" || (link.sent !== "sent" && mailDelayed)}
				onSend={() => void link.send(joining)}
				onContinue={() => void accept(joining)}
			/>
		);
	if (fit?.fit === "other_account")
		return <OtherAccount description={description} proof={proof} email={fit.recipientEmail} />;
	if (fit?.fit === "seated") return <Seated description={description} />;
	if (fit?.fit === "linked")
		return (
			<>
				<Notice description={description} />
				<LinkedNote description={description} />
				<Button asChild variant="primary" className="mt-6 w-full">
					<a href={AFTER_SIGN_IN}>Continue</a>
				</Button>
				<SignOutLine />
			</>
		);

	return (
		<>
			<Notice description={description} />
			<AuthHeading title={joinTitle(description)}>
				Accept to get your {ROLE_TEXT[role].name} seat. {ROLE_TEXT[role].detail}
			</AuthHeading>
			<ProblemLine problem={intent.problem} refused={refusedText(intent.code)} />
			<Button
				variant="primary"
				className="mt-6 w-full"
				loading={intent.pending !== null}
				disabled={refreshing}
				onClick={() => void accept(joining)}
			>
				Accept and join
			</Button>
			<SignOutLine />
		</>
	);
}

function OtherAccount({ description, proof, email }: { description: Description; proof: string; email: string }) {
	const [busy, setBusy] = useState(false);
	const page = use(PageContext);
	return (
		<>
			<Notice description={description} />
			<AuthHeading title="This invitation is for another email">
				It was sent to <b className="font-semibold break-all text-ink">{email}</b>, and you are signed in with a
				different account. Sign in with that email to accept it.
			</AuthHeading>
			<Button
				variant="primary"
				className="mt-6 w-full"
				loading={busy}
				onClick={async () => {
					setBusy(true);
					tabStore.switchTo(proof, email);
					await identityApi.signOut();
					loadPage(page);
				}}
			>
				Sign out and switch accounts
			</Button>
			<Button asChild variant="ghost" className="mt-3 w-full">
				<a href={AFTER_SIGN_IN}>Stay signed in</a>
			</Button>
		</>
	);
}

function Seated({ description }: { description: Description }) {
	return (
		<>
			<Notice description={description} />
			<AuthHeading title="Your account already has a seat">
				{ONE_SEAT} To join {description.workspaceName}, ask {description.inviterDescription} to invite another email
				address, or leave your current seat first.
			</AuthHeading>
			<Button asChild variant="primary" className="mt-6 w-full">
				<a href={AFTER_SIGN_IN}>Go to your workspace</a>
			</Button>
			<SignOutLine />
		</>
	);
}

function LinkedNote({ description }: { description: Description }) {
	return (
		<AuthHeading title="End your current link to join">
			Your account is linked to an organization, and a linked account cannot hold a seat. End your current link first,
			then come back to accept this invitation to {description.workspaceName}.
		</AuthHeading>
	);
}

function Joined({ workspaceName, accepted }: { workspaceName: string; accepted: SeatAccepted }) {
	return (
		<Outcome
			icon={CheckmarkCircle02Icon}
			tone="green"
			title={`You joined ${workspaceName}`}
			actions={
				<Button variant="primary" className="w-full" onClick={() => loadPage(AFTER_SIGN_IN)}>
					Continue
				</Button>
			}
		>
			Your {ROLE_TEXT[accepted.seat.role].name} seat is ready. {ROLE_TEXT[accepted.seat.role].detail}
		</Outcome>
	);
}

export function InvitationOffer({
	description,
	zone,
	later,
	linked,
}: {
	description: Description;
	zone: string;
	later: "church" | "discovery";
	linked: boolean;
}) {
	const intent = useIntent<OfferedSeatCommand>("seat-accept-offered");
	const [done, setDone] = useState<SeatAccepted | null>(null);
	const role = description.subject.purpose === "seat" ? description.subject.role : "member";

	async function accept() {
		const result = await intent.run(
			description.invitationId,
			(requestKey) =>
				acceptOfferedSeatInvitationRequest.parse({
					requestKey,
					expectedRevision: description.revision,
					input: { invitationId: description.invitationId },
				}),
			sendOfferedSeat,
			() => true,
		);
		if (result.ok) setDone(result.reply);
	}

	if (done) return <Joined workspaceName={description.workspaceName} accepted={done} />;
	return (
		<ChurchZoneContext value={zone}>
			<Notice description={description} />
			{linked ? (
				<LinkedNote description={description} />
			) : (
				<>
					<AuthHeading title={joinTitle(description)}>
						You have an invitation waiting. Accept to get your {ROLE_TEXT[role].name} seat. {ROLE_TEXT[role].detail}
					</AuthHeading>
					<ProblemLine problem={intent.problem} refused={refusedText(intent.code)} />
					<Button
						variant="primary"
						className="mt-6 w-full"
						loading={intent.pending !== null}
						onClick={() => void accept()}
					>
						Accept and join
					</Button>
				</>
			)}
			<Button asChild variant="ghost" className="mt-3 w-full">
				{later === "discovery" ? (
					<a href={DISCOVERY_HOME}>Not now, go to Discovery</a>
				) : (
					<a href={ONBOARDING_HOME}>Start a new church instead</a>
				)}
			</Button>
		</ChurchZoneContext>
	);
}

type LinkSent = "idle" | "sending" | "sent" | "delayed" | "failed";

function ConfirmEmail({
	email,
	busy,
	stillRefused,
	sent,
	delayed,
	onSend,
	onContinue,
}: {
	email: string;
	busy: boolean;
	stillRefused: boolean;
	sent: LinkSent;
	delayed: boolean;
	onSend: () => void;
	onContinue: () => void;
}) {
	return (
		<Outcome
			icon={MailValidation01Icon}
			tone="blue"
			title="Confirm your email to join"
			actions={
				<>
					<FormMessage tone="error">
						{sent === "failed"
							? "The link was not sent. Check your connection and send it again."
							: stillRefused && !busy
								? "Your email is not confirmed yet, or this invitation is for another address. Open the newest link, then select Continue."
								: null}
					</FormMessage>
					<FormMessage tone={sent === "delayed" ? "neutral" : "success"}>
						{sent === "sent"
							? `We sent a link to ${email}.`
							: sent === "delayed"
								? `The confirmation email to ${email} is delayed. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`
								: null}
					</FormMessage>
					<Button variant="primary" className="w-full" loading={busy} onClick={onContinue}>
						Continue
					</Button>
					<Button variant="ghost" className="w-full" loading={sent === "sending"} onClick={onSend}>
						Send the link again
					</Button>
				</>
			}
		>
			{delayed
				? "Confirmation email is delayed. If a link arrives, open it, then come back to this page and select Continue. If none arrives within an hour, select Send the link again."
				: "Open the confirmation link in your email. Then come back to this page and select Continue."}
		</Outcome>
	);
}

function useConfirmationLink() {
	const [sent, setSent] = useState<LinkSent>("idle");
	const send = async (email: string) => {
		setSent("sending");
		const r = await identityApi.sendVerification(email);
		setSent(r.status !== "ok" ? "failed" : r.value.mailDelayed ? "delayed" : "sent");
	};
	return { sent, send, sentAtSignUp: () => setSent((s) => (s === "idle" ? "sent" : s)) };
}

function ConfirmHint({ email }: { email: string }) {
	const { sent, send } = useConfirmationLink();
	return (
		<div className="mt-3 flex flex-col gap-3">
			<FormMessage tone={sent === "delayed" ? "neutral" : "success"}>
				{sent === "sent"
					? `We sent a link to ${email}. Open it, then select Accept and join again.`
					: sent === "delayed"
						? `The confirmation email to ${email} is delayed. If a link arrives, open it, then select Accept and join again. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`
						: null}
			</FormMessage>
			<FormMessage tone="error">
				{sent === "failed" ? "The link was not sent. Check your connection and try again." : null}
			</FormMessage>
			<Button variant="secondary" loading={sent === "sending"} onClick={() => void send(email)}>
				Send a confirmation link to {email}
			</Button>
		</div>
	);
}

type ResidentDone = ReturnType<typeof residentInvitationDecisionResult.parse> | { status: "already_linked" };

function ResidentAnswer({ description, proof, refreshing, onRefused, onHeld, joining }: AnswerProps) {
	const intent = useIntent<ResidentCommand>("resident-answer");
	const [done, setDone] = useState<ResidentDone | null>(null);

	const answer = async (
		input:
			| { decision: "accept"; choices: { shareFoundations: boolean; shareMilestones: boolean } }
			| { decision: "decline" },
	) => {
		const result = await intent.run(
			description.invitationId,
			(requestKey) =>
				respondResidentInvitationRequest.parse({
					requestKey,
					expectedRevision: description.revision,
					input: { invitationId: description.invitationId, proof, ...input },
				}),
			holding(
				(command: ResidentCommand) =>
					tabStore.hold({ proof, workspaceName: description.workspaceName, kind: "resident", command }),
				sendResident,
			),
			() => true,
		);
		if (result.ok) {
			tabStore.release();
			tabStore.setJoining(null);
			spendOneTimeLinkValue("invitation");
			setDone(result.reply);
			return;
		}
		if (result.problem === "refused") {
			tabStore.release();
			onRefused();
		}
		const kept = result.problem === "unknown" ? tabStore.held(proof) : null;
		if (kept) onHeld(kept);
	};

	if (done) return <ResidentOutcome done={done} organizationName={description.workspaceName} />;
	const locked = refreshing || intent.pending !== null;
	return (
		<>
			<Notice description={description} />
			<p className="sr-only" role="status">
				{refreshing ? "Checking the invitation again" : ""}
			</p>
			<div inert={locked} aria-busy={locked} className={locked ? "opacity-70" : undefined}>
				<ResidencyDisclosure
					organizationName={description.workspaceName}
					onAccept={(choices) => answer({ decision: "accept", choices })}
				/>
			</div>
			<ProblemLine problem={intent.problem} refused={refusedText(intent.code)} />
			{joining && intent.problem === "refused" && intent.code !== "temporary" ? <ConfirmHint email={joining} /> : null}
			<AuthFooter>
				Not for you?{" "}
				<ConfirmDialog
					title="Decline this invitation?"
					description={`${description.workspaceName} will not be linked to your account. Your account stays as it is.`}
					confirmLabel="Decline invitation"
					onConfirm={() => answer({ decision: "decline" })}
					trigger={
						<button type="button" className={INLINE} disabled={locked}>
							Decline the invitation
						</button>
					}
				/>
			</AuthFooter>
			<SignOutLine />
		</>
	);
}

function ResidentOutcome({ done, organizationName }: { done: ResidentDone; organizationName: string }) {
	if (done.status === "already_linked")
		return (
			<Outcome
				icon={CheckmarkCircle02Icon}
				tone="green"
				title={`You’re already linked to ${organizationName}`}
				actions={
					<Button asChild variant="primary" className="w-full">
						<a href="/my-residency">Open My residency</a>
					</Button>
				}
			>
				You accepted this invitation in another tab or window, so nothing changed here. Your sharing choices are the
				ones you made there.
			</Outcome>
		);
	if (done.status === "declined")
		return (
			<Outcome
				icon={CheckmarkCircle02Icon}
				tone="green"
				title="You declined the invitation"
				actions={
					<Button variant="primary" className="w-full" onClick={() => loadPage(AFTER_SIGN_IN)}>
						Continue
					</Button>
				}
			>
				Nothing changed in your account. {organizationName} can send a new invitation if you change your mind.
			</Outcome>
		);
	const shared = [
		done.choices.shareFoundations && "foundation progress",
		done.choices.shareMilestones && "milestone progress",
	].filter(Boolean);
	return (
		<Outcome
			icon={CheckmarkCircle02Icon}
			tone="green"
			title={`You joined the residency at ${organizationName}`}
			actions={
				<>
					<Button asChild variant="primary" className="w-full">
						<a href="/my-residency">Open My residency</a>
					</Button>
					<Button asChild variant="secondary" className="w-full">
						<FullPageLink href="/settings/sharing">Review your sharing</FullPageLink>
					</Button>
				</>
			}
		>
			{shared.length ? `You share your ${shared.join(" and ")}.` : "You share nothing yet."} This link does not give you
			a seat. You can change what you share at any time.
		</Outcome>
	);
}

function Unconfirmed({ held, onSettled }: { held: Held; onSettled: () => void }) {
	const intent = useIntent<SeatCommand | ResidentCommand>("held");
	const [done, setDone] = useState<ReactNode>(null);
	const retry = async () => {
		const result =
			held.kind === "seat"
				? await intent.run(
						"held",
						() => held.command,
						sendSeat,
						() => true,
					)
				: await intent.run(
						"held",
						() => held.command,
						sendResident,
						() => true,
					);
		if (result.ok) {
			tabStore.release();
			tabStore.setJoining(null);
			spendOneTimeLinkValue("invitation");
			const reply = result.reply;
			setDone(
				"seat" in reply ? (
					<Outcome
						icon={CheckmarkCircle02Icon}
						tone="green"
						title={`You joined ${held.workspaceName}`}
						actions={
							<Button variant="primary" className="w-full" onClick={() => loadPage(AFTER_SIGN_IN)}>
								Continue
							</Button>
						}
					>
						Your {ROLE_TEXT[reply.seat.role].name} seat is ready.
					</Outcome>
				) : (
					<ResidentOutcome done={reply} organizationName={held.workspaceName} />
				),
			);
		} else if (result.problem === "refused") onSettled();
	};
	if (done) return <>{done}</>;
	const answer = held.kind === "seat" ? "accept" : held.command.input.decision;
	return (
		<Outcome
			icon={Clock01Icon}
			tone="amber"
			title="We could not confirm your answer"
			actions={
				<>
					<ProblemLine problem={intent.problem === "unknown" ? "unknown" : null} />
					<Button variant="primary" className="w-full" loading={intent.pending !== null} onClick={() => void retry()}>
						Try again
					</Button>
				</>
			}
		>
			You chose to {answer === "decline" ? "decline" : "accept"} this invitation, and the reply did not arrive. It may
			already be saved. Trying again sends the same answer and never answers twice.
		</Outcome>
	);
}
