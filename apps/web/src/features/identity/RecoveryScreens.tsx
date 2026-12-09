"use client";

import {
	CheckmarkCircle02Icon,
	Mail01Icon,
	MailOpen01Icon,
	MailValidation01Icon,
	UnlinkIcon,
} from "@hugeicons/core-free-icons";
import {
	LANDING_ROUTE,
	nativePassword,
	normalizedEmail,
	type VerificationLinkState,
} from "@everyfield/contracts/identity";
import { Button, Field, Input } from "@everyfield/ui/controls";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { identityApi } from "./api";
import { AuthFooter, AuthHeading, AuthLink } from "./AuthFrame";
import { refusalMessage } from "./messages";
import { FormMessage, Outcome, PasswordInput } from "./parts";

function SignInButton({ label = "Sign in" }: { label?: string }) {
	return (
		<Button asChild variant="primary" className="w-full">
			<a href="/signin">{label}</a>
		</Button>
	);
}

function IncompleteLink({ action }: { action: ReactNode }) {
	return (
		<Outcome icon={UnlinkIcon} tone="amber" title="This link is incomplete" actions={action}>
			Open the link from your email again. If it still does not work, ask for a new one.
		</Outcome>
	);
}

export function RecoverScreen() {
	const [sent, setSent] = useState<{ to: string; again: boolean; delayed: boolean } | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [refusal, setRefusal] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const emailRef = useRef<HTMLInputElement>(null);

	async function send(email: string) {
		setBusy(true);
		setRefusal(null);
		if (sent) setSent({ ...sent, again: false });
		const result = await identityApi.requestPasswordRecovery(email);
		setBusy(false);
		if (result.status !== "ok") {
			setRefusal(refusalMessage("recover", result));
			return;
		}
		setSent({ to: email, again: sent !== null, delayed: result.value.mailDelayed === true });
	}

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const email = normalizedEmail.safeParse(new FormData(event.currentTarget).get("email"));
		setError(email.success ? null : "Enter an email address, like name@church.org.");
		if (!email.success) {
			emailRef.current?.focus();
			return;
		}
		await send(email.data);
	}

	if (sent)
		return (
			<Outcome
				icon={MailOpen01Icon}
				tone="blue"
				title={sent.delayed ? "Reset emails are delayed" : "Check your email"}
				actions={
					<>
						<FormMessage tone="error">{refusal}</FormMessage>
						<FormMessage tone={sent.delayed ? "neutral" : "success"}>
							{sent.again
								? sent.delayed
									? "Your new request was received. Reset emails are delayed."
									: "Another link is on its way."
								: null}
						</FormMessage>
						<SignInButton label="Back to sign in" />
						<Button variant="ghost" loading={busy} onClick={() => void send(sent.to)} className="w-full">
							Send another link
						</Button>
					</>
				}
			>
				{sent.delayed ? (
					<>
						If an account uses <span className="font-medium text-ink">{sent.to}</span>, its reset link is waiting to be
						sent. The link expires 1 hour after you ask, so if none arrives within an hour, ask for a new one. Until
						then, you do not need to ask again.
					</>
				) : (
					<>
						If an account uses <span className="font-medium text-ink">{sent.to}</span>, it gets a link to reset the
						password. The link works once and expires after 1 hour.
					</>
				)}
			</Outcome>
		);

	return (
		<>
			<AuthHeading title="Reset your password">
				Enter the email you sign in with. You will get a link to choose a new password.
			</AuthHeading>
			<form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
				<Field label="Email" error={error}>
					<Input
						ref={emailRef}
						name="email"
						type="email"
						icon={Mail01Icon}
						autoComplete="email"
						inputMode="email"
						spellCheck={false}
						autoCapitalize="none"
					/>
				</Field>
				<FormMessage tone="error">{refusal}</FormMessage>
				<Button type="submit" variant="primary" loading={busy} className="w-full">
					Send reset link
				</Button>
			</form>
			<AuthFooter>
				Remembered it? <AuthLink href="/signin">Sign in</AuthLink>
			</AuthFooter>
		</>
	);
}

type ResetState = "form" | "done" | "expired";

export function ResetPasswordScreen({ linked }: { linked: boolean }) {
	const [state, setState] = useState<ResetState>("form");
	const [errors, setErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});
	const [refusal, setRefusal] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const newRef = useRef<HTMLInputElement>(null);
	const confirmRef = useRef<HTMLInputElement>(null);

	if (!linked)
		return (
			<IncompleteLink
				action={
					<Button asChild variant="primary" className="w-full">
						<a href="/recover-password">Ask for a new link</a>
					</Button>
				}
			/>
		);

	if (state === "done")
		return (
			<Outcome icon={CheckmarkCircle02Icon} tone="green" title="Your password is reset" actions={<SignInButton />}>
				Sign in with your new password. Everyfield signed you out on every device.
			</Outcome>
		);

	if (state === "expired")
		return (
			<Outcome
				icon={UnlinkIcon}
				tone="amber"
				title="This link has expired"
				actions={
					<Button asChild variant="primary" className="w-full">
						<a href="/recover-password">Ask for a new link</a>
					</Button>
				}
			>
				A reset link works once and expires after 1 hour. Ask for a new one to choose a password.
			</Outcome>
		);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const newPassword = String(data.get("newPassword") ?? "");
		const confirmPassword = String(data.get("confirmPassword") ?? "");
		const next = {
			newPassword: nativePassword.safeParse(newPassword).success
				? undefined
				: newPassword.length > 1024
					? "Use 1,024 characters or fewer."
					: "Use at least 8 characters.",
			confirmPassword:
				confirmPassword && confirmPassword === newPassword ? undefined : "Enter the same password again.",
		};
		setErrors(next);
		setRefusal(null);
		if (next.newPassword || next.confirmPassword) {
			(next.newPassword ? newRef : confirmRef).current?.focus();
			return;
		}
		setBusy(true);
		const result = await identityApi.recoverPassword({ newPassword, confirmPassword });
		setBusy(false);
		if (result.status === "ok") return setState("done");
		if (result.status === "refused" && result.code === "invalid_proof") return setState("expired");
		if (result.status === "refused" && result.code === "invalid_input") {
			setErrors({ newPassword: refusalMessage("reset", result) });
			newRef.current?.focus();
			return;
		}
		setRefusal(refusalMessage("reset", result));
	}

	return (
		<>
			<AuthHeading title="Choose a new password">
				After you save it, Everyfield signs you out on every device. Then sign in with the new password.
			</AuthHeading>
			<form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
				<Field label="New password" hint="At least 8 characters." error={errors.newPassword}>
					<PasswordInput ref={newRef} name="newPassword" autoComplete="new-password" />
				</Field>
				<Field label="Confirm new password" error={errors.confirmPassword}>
					<PasswordInput ref={confirmRef} name="confirmPassword" autoComplete="new-password" />
				</Field>
				<FormMessage tone="error">{refusal}</FormMessage>
				<Button type="submit" variant="primary" loading={busy} className="w-full">
					Reset password
				</Button>
			</form>
		</>
	);
}

type VerifyState = "ready" | "done" | "confirmed" | "expired";
type Resend = { status: "idle" | "sending" | "sent" | "delayed" } | { status: "failed"; message: string };

function AlreadyConfirmed() {
	return (
		<Outcome icon={CheckmarkCircle02Icon} tone="green" title="Already confirmed" actions={<SignInButton />}>
			This email address is already confirmed. Sign in to continue.
		</Outcome>
	);
}

function ExpiredLink({ email }: { email: string | null }) {
	const [resend, setResend] = useState<Resend>({ status: "idle" });
	if (!email)
		return (
			<Outcome icon={UnlinkIcon} tone="amber" title="This link has expired" actions={<SignInButton />}>
				A confirmation link works once and expires. Sign in to ask for a new one.
			</Outcome>
		);
	const address = email;
	async function send() {
		if (resend.status === "sending") return;
		setResend({ status: "sending" });
		const r = await identityApi.sendVerification(address);
		setResend(
			r.status !== "ok"
				? { status: "failed", message: refusalMessage("confirm", r) }
				: { status: r.value.mailDelayed ? "delayed" : "sent" },
		);
	}
	return (
		<Outcome
			icon={UnlinkIcon}
			tone="amber"
			title="This link has expired"
			actions={
				<>
					<FormMessage tone={resend.status === "delayed" ? "neutral" : "success"}>
						{resend.status === "sent"
							? `We sent a new link to ${address}. Open it to confirm your email.`
							: resend.status === "delayed"
								? `The confirmation email to ${address} is delayed. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`
								: null}
					</FormMessage>
					<FormMessage tone="error">
						{resend.status === "failed" ? `The link to ${address} was not sent. ${resend.message}` : null}
					</FormMessage>
					<Button
						variant="primary"
						loading={resend.status === "sending"}
						onClick={() => void send()}
						className="w-full"
					>
						Send the link again
					</Button>
				</>
			}
		>
			A confirmation link works once and expires after 1 hour. Send a new one to{" "}
			<span className="font-medium text-ink">{address}</span>.
		</Outcome>
	);
}

export function VerifyEmailScreen({ link, signedIn }: { link: VerificationLinkState | null; signedIn: boolean }) {
	const [state, setState] = useState<VerifyState>("ready");
	const [refusal, setRefusal] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	if (!link) return <IncompleteLink action={<SignInButton />} />;
	if (link.status === "already_confirmed" || state === "confirmed") return <AlreadyConfirmed />;
	if (link.status === "expired") return <ExpiredLink email={link.email} />;
	if (link.status === "unreadable" || state === "expired") return <ExpiredLink email={null} />;
	if (state === "done")
		return (
			<Outcome
				icon={CheckmarkCircle02Icon}
				tone="green"
				title="Your email is confirmed"
				actions={
					signedIn ? (
						<Button asChild variant="primary" className="w-full">
							<a href={LANDING_ROUTE}>Continue</a>
						</Button>
					) : (
						<SignInButton />
					)
				}
			>
				Thank you. Everyfield will use this address for sign-in and account email.
			</Outcome>
		);

	async function verify() {
		if (busy) return;
		setBusy(true);
		setRefusal(null);
		const result = await identityApi.verifyEmail();
		setBusy(false);
		if (result.status === "ok") return setState(result.value.status === "email_verified" ? "done" : "confirmed");
		if (result.status === "refused" && result.code === "invalid_proof") return setState("expired");
		setRefusal(refusalMessage("session", result));
	}

	return (
		<Outcome
			icon={MailValidation01Icon}
			tone="blue"
			title="Confirm your email"
			actions={
				<>
					<FormMessage tone="error">{refusal}</FormMessage>
					<Button variant="primary" loading={busy} onClick={() => void verify()} className="w-full">
						Confirm email
					</Button>
				</>
			}
		>
			Confirm that this address belongs to you.
		</Outcome>
	);
}
