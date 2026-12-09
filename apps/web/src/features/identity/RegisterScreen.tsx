"use client";

import { Link04Icon, Mail01Icon, Ticket02Icon, UserIcon, WifiDisconnected01Icon } from "@hugeicons/core-free-icons";
import {
	accountKind,
	INVALID_CODE_LINE,
	invitationCode,
	joinPath,
	nativePassword,
	normalizedEmail,
	registrationOptions,
	type InvitationCode,
	type InvitationCodeContext,
} from "@everyfield/contracts/identity";
import { Button, Field, Input, Radio, RadioGroup, Skeleton } from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { z } from "zod";
import { createRead, useRead } from "../../components/read.tsx";
import { identityApi, loadPage, type Refusal } from "./api";
import { AuthFooter, AuthHeading, AuthLink } from "./AuthFrame";
import { refusalMessage } from "./messages";
import { FormMessage, Outcome, PasswordInput } from "./parts";
import { AFTER_SIGN_IN, SignInForm } from "./SignInScreen";
import { InvitationByCode } from "./invitation/InvitationScreen";
import { lost, type Lost } from "@everyfield/contracts/common";

type Kind = z.infer<typeof accountKind>;
type Options = z.infer<typeof registrationOptions>;

const KINDS: Record<Kind, { label: string; description: string; organization?: string }> = {
	plant_precreation: {
		label: "I’m planting a church",
		description: "Set up your church plant, your people and your first steps.",
	},
	sending_church: {
		label: "We’re a sending church",
		description: "Walk with the church plants your church sends.",
		organization: "Church name",
	},
	sending_network: {
		label: "We’re a network",
		description: "Support the planters in your network.",
		organization: "Network name",
	},
	discovery: {
		label: "I’m exploring (Discovery, free)",
		description: "Free for as long as you need. Read, write and test the call before you start a church.",
	},
};
const ORDER: Kind[] = ["plant_precreation", "discovery", "sending_church", "sending_network"];
const CONNECTED: Kind[] = ["plant_precreation", "discovery"];

type Loaded = Lost | { status: "ok"; options: Options };

const registration = createRead(
	() =>
		identityApi
			.registrationOptions()
			.then((result): Loaded => (result.status === "ok" ? { status: "ok", options: result.value } : lost)),
	{ failed: (): Loaded => lost },
);

export function RegisterScreen({
	access,
	typed,
	signedIn = false,
}: {
	access: InvitationCodeContext | null;
	typed: string;
	signedIn?: boolean;
}) {
	if (access?.status === "seat")
		return (
			<>
				<CodeShown code={access.code} />
				<InvitationByCode code={access.code} />
			</>
		);
	if (access?.status === "early_access")
		return (
			<>
				<CodeShown code={access.code} />
				<InvitedNotice icon={Ticket02Icon}>You’re invited to Everyfield early access.</InvitedNotice>
				<RegisterFlow kinds={ORDER} code={access.code} />
			</>
		);
	if (access?.status === "organization" && signedIn)
		return (
			<AuthHeading title={`An invitation from ${access.organizationName}`}>
				This code is for new accounts. To connect your church plant or Discovery account with {access.organizationName},
				go to <AuthLink href="/settings/sharing">Sharing and privacy</AuthLink>.
			</AuthHeading>
		);
	if (access?.status === "organization")
		return (
			<>
				<CodeShown code={access.code} />
				<InvitedNotice icon={Link04Icon}>
					{access.organizationName} invited you to Everyfield. Your church plant or Discovery account will be connected
					to {access.organizationName}.
				</InvitedNotice>
				<RegisterFlow kinds={CONNECTED} code={access.code} />
			</>
		);
	return <Gate access={access} typed={typed} />;
}

function Gate({ access, typed }: { access: InvitationCodeContext | null; typed: string }) {
	const read = useRead(registration);
	const loaded = read.value;

	if (loaded === undefined)
		return (
			<div aria-busy="true">
				<span className="sr-only" role="status">
					Loading sign-up
				</span>
				<Skeleton width="70%" height={38} />
				<Skeleton width="90%" className="mt-3" />
				<div className="mt-8 flex flex-col gap-4">
					{[0, 1, 2, 3].map((i) => (
						<Skeleton key={i} shape="block" height={44} />
					))}
				</div>
			</div>
		);
	if (loaded.status === "lost")
		return (
			<div role="alert">
				<Outcome
					icon={WifiDisconnected01Icon}
					tone="magenta"
					title="Sign-up did not load"
					actions={
						<Button variant="primary" onClick={read.retry} className="w-full">
							Try again
						</Button>
					}
				>
					Unable to reach Everyfield. Check your connection and try again.
				</Outcome>
			</div>
		);
	const { mode, kinds } = loaded.options;
	if (mode === "open" && access === null && kinds.length)
		return <RegisterFlow kinds={ORDER.filter((k) => kinds.includes(k))} code={null} />;
	return (
		<CodeEntry
			typed={typed}
			problem={
				access?.status === "invalid"
					? INVALID_CODE_LINE
					: access?.status === "rate_limited"
						? refusalMessage("register", { status: "refused", code: "rate_limited", retryAt: access.retryAt })
						: null
			}
		/>
	);
}

const CODE_INPUT = {
	autoCapitalize: "characters",
	autoComplete: "one-time-code",
	autoCorrect: "off",
	spellCheck: false,
	inputMode: "text",
} as const;

function CodeEntry({ typed, problem }: { typed: string; problem: string | null }) {
	const [error, setError] = useState(problem);
	const [busy, setBusy] = useState(false);
	const codeRef = useRef<HTMLInputElement>(null);

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const code = invitationCode.safeParse(new FormData(event.currentTarget).get("code") ?? "");
		if (!code.success) {
			setError(INVALID_CODE_LINE);
			codeRef.current?.focus();
			return;
		}
		setBusy(true);
		loadPage(joinPath(code.data));
	}

	return (
		<>
			<AuthHeading title="Enter your invitation code">
				Everyfield is open by invitation for now. Enter the 6-character code from your invitation.
			</AuthHeading>
			<form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
				<Field label="Invitation code" hint="Letters and numbers, like K7M2QX." error={error ?? undefined}>
					<Input
						ref={codeRef}
						name="code"
						defaultValue={typed}
						maxLength={16}
						enterKeyHint="go"
						className="tabular-nums"
						{...CODE_INPUT}
					/>
				</Field>
				<Button type="submit" variant="primary" loading={busy} className="w-full">
					Continue
				</Button>
			</form>
			<AuthFooter>
				No code yet? <AuthLink href="/access">Request early access</AuthLink>
			</AuthFooter>
			<p className="mt-2 text-center text-sm text-text-2">
				Already use Everyfield? <AuthLink href="/signin">Sign in</AuthLink>
			</p>
		</>
	);
}

function CodeShown({ code }: { code: InvitationCode }) {
	return (
		<div className="mb-6 flex items-end gap-3">
			<Field label="Invitation code" className="min-w-0 flex-1">
				<Input value={code} readOnly className="tabular-nums" {...CODE_INPUT} />
			</Field>
			<AuthLink href="/register" className="mb-2.5 shrink-0 text-sm">
				Use a different code
			</AuthLink>
		</div>
	);
}

function InvitedNotice({ icon, children }: { icon: typeof Ticket02Icon; children: ReactNode }) {
	return (
		<div className="mb-7 flex items-center gap-3 rounded-md bg-blue-50 px-4 py-3.5 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ef-blue-500)_20%,transparent)]">
			<Icon icon={icon} className="size-5 shrink-0 text-blue-700" />
			<p className="min-w-0 text-sm font-semibold text-pretty text-ink">{children}</p>
		</div>
	);
}

type FieldName = "name" | "email" | "password" | "organizationName";
type Step = { step: "form" } | { step: "busy" } | { step: "sign_in"; email: string; refusal: Refusal | null };

function RegisterFlow({ kinds, code }: { kinds: Kind[]; code: InvitationCode | null }) {
	const [kind, setKind] = useState<Kind>(kinds[0] ?? "plant_precreation");
	const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
	const [refusal, setRefusal] = useState<string | null>(null);
	const [step, setStep] = useState<Step>({ step: "form" });
	const requestKey = useRef<string | null>(null);
	const nameRef = useRef<HTMLInputElement>(null);
	const emailRef = useRef<HTMLInputElement>(null);
	const passwordRef = useRef<HTMLInputElement>(null);
	const organizationRef = useRef<HTMLInputElement>(null);
	const organization = KINDS[kind].organization;
	const kindLabel = useId();
	const busy = step.step === "busy";

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (busy) return;
		const data = new FormData(event.currentTarget);
		const name = String(data.get("name") ?? "").trim();
		const organizationName = String(data.get("organizationName") ?? "").trim();
		const email = normalizedEmail.safeParse(data.get("email"));
		const password = String(data.get("password") ?? "");
		const next: Partial<Record<FieldName, string>> = {
			name: name ? undefined : "Enter your name.",
			organizationName: organization && !organizationName ? `Enter the ${organization.toLowerCase()}.` : undefined,
			email: email.success ? undefined : "Enter an email address, like name@church.org.",
			password: nativePassword.safeParse(password).success
				? undefined
				: password.length > 1024
					? "Use 1,024 characters or fewer."
					: "Use at least 8 characters.",
		};
		setErrors(next);
		setRefusal(null);
		const first = (["name", "organizationName", "email", "password"] as const).find((f) => next[f]);
		if (first || !email.success) {
			const target = { name: nameRef, organizationName: organizationRef, email: emailRef, password: passwordRef };
			target[first ?? "email"].current?.focus();
			return;
		}
		setStep({ step: "busy" });
		requestKey.current ??= crypto.randomUUID();
		const registered = await identityApi.register({
			kind,
			name,
			email: email.data,
			password,
			requestKey: requestKey.current,
			...(organization ? { organizationName } : {}),
			...(code ? { code } : {}),
		});
		if (registered.status !== "ok") {
			setStep({ step: "form" });
			setRefusal(refusalMessage("register", registered));
			return;
		}
		const signedIn = await identityApi.signIn({ email: email.data, password });
		if (signedIn.status === "ok" && signedIn.value.status === "signed_in") {
			loadPage(AFTER_SIGN_IN);
			return;
		}
		const quiet =
			signedIn.status === "refused" && (signedIn.code === "invalid_credentials" || signedIn.code === "unauthenticated");
		setStep({ step: "sign_in", email: email.data, refusal: signedIn.status === "ok" || quiet ? null : signedIn });
	}

	if (step.step === "sign_in")
		return (
			<>
				<AuthHeading title="Sign in to continue">
					Enter the password for {step.email} to finish. If you forgot it, reset it from the link below.
				</AuthHeading>
				{step.refusal ? (
					<div className="mt-6">
						<FormMessage tone="error">{refusalMessage("sign_in", step.refusal)}</FormMessage>
					</div>
				) : null}
				<SignInForm returnTo={null} initialEmail={step.email} submitLabel="Sign in and continue" />
			</>
		);

	return (
		<>
			<AuthHeading title="Create your account">
				{kinds.includes("sending_network")
					? "Start your church, explore for free first, or join as a sending church or network."
					: "Start your church, or explore for free first."}
			</AuthHeading>
			<form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
				<div className="min-w-0">
					<p id={kindLabel} className="text-sm font-medium text-ink-2">
						Who is signing up?
					</p>
					<RadioGroup
						value={kind}
						onValueChange={(value) => setKind(accountKind.parse(value))}
						className="mt-1 gap-y-0"
						aria-labelledby={kindLabel}
					>
						{kinds.map((k) => (
							<Radio key={k} value={k} label={KINDS[k].label} description={KINDS[k].description} />
						))}
					</RadioGroup>
				</div>
				<Field label="Your name" error={errors.name}>
					<Input ref={nameRef} name="name" icon={UserIcon} autoComplete="name" maxLength={200} />
				</Field>
				{organization ? (
					<Field label={organization} error={errors.organizationName}>
						<Input ref={organizationRef} name="organizationName" autoComplete="organization" maxLength={200} />
					</Field>
				) : null}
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
					/>
				</Field>
				<Field label="Password" hint="At least 8 characters." error={errors.password}>
					<PasswordInput ref={passwordRef} name="password" autoComplete="new-password" />
				</Field>
				<FormMessage tone="error">{refusal}</FormMessage>
				<Button type="submit" variant="primary" loading={busy} className="w-full">
					{busy ? "Creating your account…" : "Create account"}
				</Button>
			</form>
			<AuthFooter>
				Already use Everyfield? <AuthLink href="/signin">Sign in</AuthLink>
			</AuthFooter>
		</>
	);
}
