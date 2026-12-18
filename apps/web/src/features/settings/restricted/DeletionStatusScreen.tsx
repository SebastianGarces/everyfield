"use client";

import Link from "next/link";
import {
	Alert02Icon,
	Calendar03Icon,
	CheckmarkCircle02Icon,
	Delete02Icon,
	Time04Icon,
} from "@hugeicons/core-free-icons";
import { normalizedEmail } from "@everyfield/contracts/identity";
import { Button, Card, CardIcon, Field, Input, Skeleton } from "@everyfield/ui/controls";
import { LogoMark } from "@everyfield/ui/foundations";
import { Suspense, use, useRef, useState, type ReactNode } from "react";
import { FormMessage, PasswordInput } from "../../identity/parts";
import { OUT_OF_REACH } from "../flows/DeletionDialogs";
import type { DeletionPort, DeletionStatus, Reply } from "../port";
import { OFFLINE_REFERENCE, refusalOf, type Refusal } from "../save";
import { SaveError } from "../SaveError";
import { cancellationDeadline } from "../model";
import { formatMoment } from "../../../components/time.ts";

type Subject = { kind: "account" } | { kind: "workspace"; churchName?: string } | { kind: "organization" };

type View =
	{ step: "proof"; notice?: string } | { step: "status"; status: DeletionStatus } | { step: "error"; refusal: Refusal };

function viewOf(reply: Reply<DeletionStatus>): View {
	if (reply.status === "ok") return { step: "status", status: reply.value };
	return reply.error.code === "proof_invalid" ? { step: "proof" } : { step: "error", refusal: refusalOf(reply.error) };
}

const OFFLINE: Refusal = {
	message: "Everyfield could not be reached. Check your connection and try again.",
	reference: OFFLINE_REFERENCE,
	code: "unknown",
};

type Props = {
	subject: Subject;
	port: DeletionPort;
	initial: Promise<Reply<DeletionStatus>> | null;
	requestedZone?: string;
	requestedUntil?: string | null;
	now: () => number;
	zone: string;
	signInHref: string;
};

export function DeletionStatusScreen(props: Props) {
	return (
		<main id="main" className="grid min-h-dvh place-items-center bg-frame px-4 py-10">
			<div className="w-full max-w-[520px]">
				<LogoMark className="mb-6 size-9 text-ink" />
				<Card className="flex flex-col gap-4">
					<Suspense fallback={<Loading />}>
						<Deletion {...props} />
					</Suspense>
				</Card>
				<p className="mt-6 text-center text-sm">
					<Link
						href="/"
						prefetch={false}
						className="rounded-md font-semibold text-ink underline-offset-4 hover:underline"
					>
						Back to Everyfield
					</Link>
				</p>
			</div>
		</main>
	);
}

function Loading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-4">
			<span className="sr-only" role="status">
				Loading deletion status
			</span>
			<Skeleton shape="block" height={40} />
			<Skeleton shape="line" />
			<Skeleton shape="line" width="70%" />
		</div>
	);
}

function Deletion({ subject, port, initial, requestedZone, requestedUntil = null, now, zone, signInHref }: Props) {
	const first = initial ? use(initial) : null;
	const [view, setShown] = useState<View>(() => (first ? viewOf(first) : { step: "proof" }));
	const moved = useRef(false);
	const setView = (next: View) => {
		moved.current = true;
		setShown(next);
	};
	const heading = (el: HTMLHeadingElement | null) => {
		if (el && moved.current) {
			moved.current = false;
			el.focus();
		}
	};
	const [loading, setLoading] = useState(false);
	const [cancelError, setCancelError] = useState<Refusal | null>(null);
	const [cancelling, setCancelling] = useState(false);

	const load = async (notice?: string) => {
		setLoading(true);
		try {
			const next = viewOf(await port.getStatus());
			setView(next.step === "proof" ? { step: "proof", notice } : next);
		} catch {
			setView({ step: "error", refusal: OFFLINE });
		} finally {
			setLoading(false);
		}
	};

	const cancel = async () => {
		if (view.step !== "status" || view.status.status !== "pending_deletion" || cancelling) return;
		setCancelling(true);
		setCancelError(null);
		try {
			const reply = await port.cancel(view.status.revision);
			if (reply.status === "ok") return setView({ step: "status", status: reply.value });
			setCancelError(refusalOf(reply.error));
			if (reply.error.code === "deadline_passed" || reply.error.code === "conflict") await load();
		} catch {
			const message = "We could not confirm that the deletion was cancelled.";
			setCancelError({ ...OFFLINE, message: `${message} The status below is the latest we have.` });
			await load(`${message} Enter your email and password again to see the status.`);
		} finally {
			setCancelling(false);
		}
	};

	const what =
		subject.kind === "account"
			? "Your account"
			: subject.kind === "organization"
				? "Your organization"
				: subject.churchName
					? `${subject.churchName}'s account`
					: "Your church plant account";

	switch (view.step) {
		case "proof":
			return (
				<Proof
					subject={subject.kind}
					notice={view.notice}
					port={port}
					requestedUntil={requestedUntil}
					zone={requestedZone ?? zone}
					onOpened={(status) => setView({ step: "status", status })}
				/>
			);
		case "error":
			return (
				<Panel
					heading={heading}
					icon={<CardIcon icon={Alert02Icon} tone="magenta" />}
					title="The deletion status did not load"
				>
					<SaveError message={view.refusal.message} reference={view.refusal.reference} />
					<div>
						<Button variant="secondary" size="sm" onClick={() => void load()} loading={loading}>
							Try again
						</Button>
					</div>
				</Panel>
			);
	}

	const status = view.status;
	switch (status.status) {
		case "pending_deletion": {
			const open = now() < Date.parse(status.cancelUntil) && cancelError?.code !== "deadline_passed";
			const deadline = cancellationDeadline(subject.kind, status.cancelUntil, zone, status.workspaceZone);
			return (
				<Panel
					heading={heading}
					icon={<CardIcon icon={Calendar03Icon} tone="amber" />}
					title={`${what} is scheduled for deletion`}
				>
					<p>
						{subject.kind === "account"
							? "Your login is closed, and every session has ended."
							: subject.kind === "organization"
								? "Every seat has lost access, and every session has ended. Connected church plants no longer see the organization."
								: "Every seat has lost access, and every session has ended. Nothing in the account is visible."}{" "}
						{open
							? `You can cancel until ${deadline}. After that, the data is deleted. Backup copies expire within 7 days after the deletion finishes.`
							: `The time to cancel ended on ${deadline}.`}
					</p>
					<p className="text-sm text-text-3">{OUT_OF_REACH}</p>
					{cancelError ? <SaveError message={cancelError.message} reference={cancelError.reference} /> : null}
					{open ? (
						<div className="flex flex-wrap gap-2.5">
							<Button variant="primary" onClick={cancel} loading={cancelling}>
								{KEEP[subject.kind]}
							</Button>
						</div>
					) : null}
				</Panel>
			);
		}
		case "cancelled":
			return (
				<Panel
					heading={heading}
					icon={<CardIcon icon={CheckmarkCircle02Icon} tone="green" />}
					title="Deletion cancelled"
				>
					<p>
						{what} is kept. Sign in again to continue. Access that was removed for other reasons does not come back.
					</p>
					<div>
						<Button asChild variant="primary">
							<a href={signInHref}>Sign in</a>
						</Button>
					</div>
				</Panel>
			);
		case "purging":
			return (
				<Panel heading={heading} icon={<CardIcon icon={Time04Icon} tone="ink" />} title="Deletion in progress">
					<p>The 30 days to cancel have ended. The data is being deleted and stays hidden until it is gone.</p>
				</Panel>
			);
		case "purged":
			return (
				<Panel heading={heading} icon={<CardIcon icon={Delete02Icon} tone="ink" />} title={`${what} was deleted`}>
					<p>
						Deleted on {formatMoment(status.livePurgedAt, zone)}. Backup copies expire by{" "}
						{formatMoment(status.copyExpiresAt, zone)}. Records that belong to a church keep a name-free attribution.
					</p>
					<p className="text-sm text-text-3">{OUT_OF_REACH}</p>
				</Panel>
			);
	}
}

function Proof({
	subject,
	notice,
	port,
	requestedUntil,
	zone,
	onOpened,
}: {
	subject: Subject["kind"];
	notice?: string;
	port: DeletionPort;
	requestedUntil: string | null;
	zone: string;
	onOpened: (status: DeletionStatus) => void;
}) {
	const email = useRef<HTMLInputElement>(null);
	const password = useRef<HTMLInputElement>(null);
	const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
	const [refusal, setRefusal] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const submit = async (form: FormData) => {
		if (pending) return;
		const address = normalizedEmail.safeParse(String(form.get("email") ?? ""));
		const secret = String(form.get("password") ?? "");
		const found = {
			email: address.success ? undefined : "Enter the email you sign in with.",
			password: secret ? undefined : "Enter your password.",
		};
		setErrors(found);
		setRefusal(null);
		if (found.email) return email.current?.focus();
		if (found.password || !address.success) return password.current?.focus();
		setPending(true);
		let reply: Reply<DeletionStatus> | null;
		try {
			reply = await port.open({ email: address.data, password: secret });
		} catch {
			reply = null;
		}
		setPending(false);
		if (reply?.status === "ok") return onOpened(reply.value);
		if (password.current) password.current.value = "";
		setRefusal(proofText(subject, reply));
		password.current?.focus();
	};

	return (
		<div className="flex flex-col gap-5 text-text-2">
			<CardIcon icon={Calendar03Icon} tone="amber" />
			<header className="flex flex-col gap-2">
				<h1 className="font-title text-title-md leading-[1.2] tracking-[-0.02em] text-ink text-balance">
					{PROOF_TEXT[subject][requestedUntil ? "requested" : "later"].title}
				</h1>
				<p className="text-pretty">
					{requestedUntil
						? `${PROOF_TEXT[subject].requested.lead} You can cancel until ${cancellationDeadline(subject, requestedUntil, zone)}. To see the request or cancel it, enter your email and password.`
						: PROOF_TEXT[subject].later.lead}
				</p>
				{requestedUntil && subject !== "account" ? (
					<p className="text-sm text-text-3 text-pretty">
						{subject === "organization"
							? "After that, the organization's data is deleted."
							: "After that, the church's data is deleted."}{" "}
						Backup copies expire within 7 days after the deletion finishes. {OUT_OF_REACH}
					</p>
				) : null}
			</header>
			{notice ? (
				<p role="status" className="rounded-card bg-surface px-4 py-3 text-sm text-ink-2">
					{notice}
				</p>
			) : null}
			<form
				noValidate
				className="flex flex-col gap-4"
				onSubmit={(e) => {
					e.preventDefault();
					void submit(new FormData(e.currentTarget));
				}}
			>
				<Field label="Email" error={errors.email}>
					<Input
						ref={email}
						name="email"
						type="email"
						autoComplete="username"
						spellCheck={false}
						autoCapitalize="none"
						invalid={Boolean(errors.email)}
					/>
				</Field>
				<Field label="Password" error={errors.password}>
					<PasswordInput
						ref={password}
						name="password"
						autoComplete="current-password"
						invalid={Boolean(errors.password)}
					/>
				</Field>
				<FormMessage tone="error">{refusal}</FormMessage>
				<div>
					<Button type="submit" variant="primary" loading={pending}>
						Continue
					</Button>
				</div>
			</form>
		</div>
	);
}

const PROOF_TEXT = {
	account: {
		requested: { title: "Your account is scheduled for deletion", lead: "You are signed out on every device." },
		later: {
			title: "Your account deletion",
			lead: "To see your deletion request or cancel it, enter the email and password of the account.",
		},
		refused: "This email and password do not match an account that is scheduled for deletion.",
	},
	workspace: {
		requested: {
			title: "Your church plant account is scheduled for deletion",
			lead: "Every seat has lost access, and you are signed out on every device.",
		},
		later: {
			title: "Church plant account deletion",
			lead: "To see the deletion request for your church plant account or cancel it, enter the email and password of the Owner who asked for it.",
		},
		refused: "This email and password do not match an Owner whose church plant account is scheduled for deletion.",
	},
	organization: {
		requested: {
			title: "Your organization is scheduled for deletion",
			lead: "Every seat has lost access, and you are signed out on every device.",
		},
		later: {
			title: "Organization deletion",
			lead: "To see the deletion request for your organization or cancel it, enter the email and password of the Owner who asked for it.",
		},
		refused: "This email and password do not match an Owner whose organization is scheduled for deletion.",
	},
} as const;

const KEEP = {
	account: "Keep my account",
	workspace: "Keep the church plant account",
	organization: "Keep the organization",
} as const;

function proofText(subject: Subject["kind"], reply: Reply<DeletionStatus> | null): string {
	if (!reply) return OFFLINE.message;
	if (reply.status === "ok") return "";
	if (reply.error.code === "proof_invalid")
		return `${PROOF_TEXT[subject].refused} After several tries you need to wait 15 minutes.`;
	return `Everyfield could not check this just now. Wait a minute, then try again. Reference ${refusalOf(reply.error).reference}.`;
}

function Panel({
	heading,
	icon,
	title,
	children,
}: {
	heading: (el: HTMLHeadingElement | null) => void;
	icon: ReactNode;
	title: string;
	children: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-4 text-text-2">
			{icon}
			<h1
				ref={heading}
				tabIndex={-1}
				className="outline-none font-title text-title-md leading-[1.2] tracking-[-0.02em] text-ink text-balance"
			>
				{title}
			</h1>
			{children}
		</div>
	);
}
