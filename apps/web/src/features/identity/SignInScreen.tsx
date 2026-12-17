"use client";

import { Mail01Icon } from "@hugeicons/core-free-icons";
import {
	afterSignIn,
	DISCOVERY_HOME,
	INVITATION_OFFER,
	LANDING_ROUTE,
	ONBOARDING_HOME,
	normalizedEmail,
} from "@everyfield/contracts/identity";
import { Button, Field, Input } from "@everyfield/ui/controls";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { identityApi, loadPage } from "./api";
import { AuthFooter, AuthHeading, AuthLink } from "./AuthFrame";
import { refusalMessage } from "./messages";
import { FormMessage, PasswordInput } from "./parts";
import { SessionActions } from "./SessionActions";

export const AFTER_SIGN_IN = LANDING_ROUTE;

export type SignedIn = "invited" | "pending_church" | "pending_discovery" | "active";

export function SignInScreen({ returnTo, signedIn }: { returnTo: string | null; signedIn: SignedIn | null }) {
	if (signedIn) return <SignedInState status={signedIn} returnTo={returnTo} />;
	return (
		<div data-sign-in className="app-md:pt-[102px]">
			<AuthHeading title="Welcome back">
				{returnTo === "/network/sending-churches"
					? "This page is not available to you while you’re signed out."
					: returnTo
						? "Sign in to continue."
						: "Sign in to your church."}
			</AuthHeading>
			<SignInForm returnTo={returnTo} />
			<AuthFooter>
				New to Everyfield? <AuthLink href="/register">Start your church</AuthLink>
			</AuthFooter>
		</div>
	);
}

const SIGNED_IN: Record<SignedIn, { body: string; label: string; href: string | null }> = {
	invited: {
		body: "Your account is ready. An invitation to join a church is waiting for you.",
		label: "See your invitation",
		href: INVITATION_OFFER,
	},
	pending_church: {
		body: "Your account is ready. Setting up your church comes next.",
		label: "Set up your church",
		href: ONBOARDING_HOME,
	},
	pending_discovery: {
		body: "Your account is ready. Discovery is next: read, write and test the call at your own pace.",
		label: "Go to Discovery",
		href: DISCOVERY_HOME,
	},
	active: { body: "Continue where you left off, or sign out.", label: "Continue", href: null },
};

function SignedInState({ status, returnTo }: { status: SignedIn; returnTo: string | null }) {
	const next = SIGNED_IN[status];
	return (
		<>
			<AuthHeading title="You’re signed in">{next.body}</AuthHeading>
			<Button asChild variant="primary" className="mt-6 w-full">
				<a href={next.href ?? afterSignIn(returnTo)}>{next.label}</a>
			</Button>
			<SessionActions className="mt-6" />
		</>
	);
}

type Errors = { email?: string; password?: string };

export function SignInForm({
	returnTo,
	initialEmail = "",
	submitLabel = "Sign in",
}: {
	returnTo: string | null;
	initialEmail?: string;
	submitLabel?: string;
}) {
	const [errors, setErrors] = useState<Errors>({});
	const [refusal, setRefusal] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const emailRef = useRef<HTMLInputElement>(null);
	const passwordRef = useRef<HTMLInputElement>(null);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const email = normalizedEmail.safeParse(data.get("email"));
		const password = String(data.get("password") ?? "");
		const next: Errors = {
			email: email.success ? undefined : "Enter an email address, like name@church.org.",
			password: password ? undefined : "Enter your password.",
		};
		setErrors(next);
		setRefusal(null);
		if (!email.success || !password) {
			(next.email ? emailRef : passwordRef).current?.focus();
			return;
		}
		setBusy(true);
		const result = await identityApi.signIn({
			email: email.data,
			password,
			...(returnTo ? { returnTo } : {}),
		});
		if (result.status === "ok") {
			if (result.value.status === "signed_in") return loadPage(afterSignIn(result.value.returnTo));
			const { openAccountDeletion } = await import("../settings/actions");
			const opened = await openAccountDeletion({ email: email.data, password }).catch(() => null);
			if (opened?.status === "ok") return loadPage("/account-deletion");
			setBusy(false);
			setRefusal("Your account is scheduled for deletion, but its status page did not open. Try again.");
			return;
		}
		setBusy(false);
		setRefusal(refusalMessage("sign_in", result));
	}

	return (
		<form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
			<Field label="Email" error={errors.email}>
				<Input
					ref={emailRef}
					name="email"
					type="email"
					icon={Mail01Icon}
					autoComplete="email"
					inputMode="email"
					spellCheck={false}
					autoCapitalize="none"
					defaultValue={initialEmail}
				/>
			</Field>
			<div className="relative">
				<Field label="Password" error={errors.password}>
					<PasswordInput ref={passwordRef} name="password" autoComplete="current-password" />
				</Field>
				<Link
					href="/recover-password"
					className="absolute top-0 right-0 rounded-md text-sm text-blue-600 underline-offset-4 hover:underline"
				>
					Forgot password?
				</Link>
			</div>
			<FormMessage tone="error">{refusal}</FormMessage>
			<Button type="submit" variant="primary" loading={busy} className="w-full">
				{submitLabel}
			</Button>
		</form>
	);
}
