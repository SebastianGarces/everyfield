"use client";

import { joinPath, LANDING_ROUTE } from "@everyfield/contracts/identity";
import { Button } from "@everyfield/ui/controls";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { identityApi, loadPage } from "../identity/api";
import { refusalMessage } from "../identity/messages";
import { FormMessage } from "../identity/parts";
import { stepStatus, type Entry, type StepKey } from "./model";
import { OnboardingFrame, StepHeading, StepPills } from "./parts";
import type { Leave, OnboardingPort } from "./port";
import { ChooseStart, ConvertDiscovery, CreateChurch, StartDiscovery } from "./steps/Start";
import { ChurchSummary, FinishStep, JourneyStep, LaunchStep, TeamStep } from "./steps/Setup";
import { OnboardingProvider, useOnboarding } from "./store";

export type Article = { id: string; title: string };

export function OnboardingFlow({
	port,
	entry,
	step,
	articles,
	leave,
	account,
	linkNames = {},
	connectsTo = null,
	startChurch = false,
}: {
	port: OnboardingPort;
	entry: Entry;
	step: StepKey | null;
	articles: Article[];
	leave: Leave;
	account?: ReactNode;
	linkNames?: Record<string, string>;
	connectsTo?: string | null;
	startChurch?: boolean;
}) {
	return (
		<OnboardingProvider port={port} entry={entry} step={step} leave={leave}>
			<Screens
				articles={articles}
				account={account}
				linkNames={linkNames}
				connectsTo={connectsTo}
				startChurch={startChurch}
			/>
		</OnboardingProvider>
	);
}

function Screens({
	articles,
	account,
	linkNames,
	connectsTo,
	startChurch,
}: {
	articles: Article[];
	account?: ReactNode;
	linkNames: Record<string, string>;
	connectsTo: string | null;
	startChurch: boolean;
}) {
	const { state, actions } = useOnboarding();
	const [paused, setPaused] = useState(false);
	const { entry } = state;

	if (entry.kind === "confirm_email")
		return (
			<OnboardingFrame>
				<ConfirmEmail entry={entry} onReload={() => void actions.refresh()} account={account} />
			</OnboardingFrame>
		);

	if (entry.kind === "elsewhere")
		return (
			<OnboardingFrame>
				<Elsewhere entry={entry} onReload={() => void actions.refresh()} account={account} />
			</OnboardingFrame>
		);

	if (entry.kind === "start") {
		const body =
			entry.offer === "planter" ? (
				<CreateChurch state={state} actions={actions} connectsTo={connectsTo} />
			) : entry.offer === "discovery" ? (
				<StartDiscovery state={state} actions={actions} />
			) : (
				<ChooseStart state={state} actions={actions} startChurch={startChurch} />
			);
		const pills = entry.offer === "discovery" ? undefined : <StepPills current="church" status={() => "todo"} />;
		return <OnboardingFrame steps={pills}>{body}</OnboardingFrame>;
	}

	if (entry.kind === "discovery")
		return (
			<OnboardingFrame>
				<ConvertDiscovery state={state} actions={actions} names={linkNames} />
			</OnboardingFrame>
		);

	const { resume, plantName } = entry;
	const props = { state, actions, resume, plantName };
	const later = (
		<Button variant="ghost" size="sm" onClick={() => setPaused(true)}>
			Save and finish later
		</Button>
	);
	if (paused)
		return (
			<OnboardingFrame>
				<section data-onboarding-step="paused">
					<StepHeading title="Your setup is saved">
						Every step you saved is kept. Come back to this page any time to pick up where you left off.
					</StepHeading>
					<div className="mx-auto mt-[30px] flex max-w-[620px] flex-col items-center gap-6">
						<Button variant="primary" onClick={() => setPaused(false)}>
							Back to setup
						</Button>
						{account}
					</div>
				</section>
			</OnboardingFrame>
		);
	const view = state.view;
	return (
		<OnboardingFrame
			steps={<StepPills current={view} status={(k) => stepStatus(k, resume)} onGo={actions.go} />}
			aside={view === "finish" && resume.completion.status === "completed" ? undefined : later}
		>
			{view === "church" ? <ChurchSummary {...props} /> : null}
			{view === "journey" ? <JourneyStep {...props} /> : null}
			{view === "launch" ? <LaunchStep {...props} /> : null}
			{view === "team" ? <TeamStep {...props} /> : null}
			{view === "finish" ? <FinishStep {...props} articleCount={articles.length} after={account} /> : null}
		</OnboardingFrame>
	);
}

type Resend = { status: "idle" | "sending" | "sent" | "delayed" } | { status: "failed"; message: string };

export function ConfirmEmail({
	entry,
	onReload,
	account,
}: {
	entry: Extract<Entry, { kind: "confirm_email" }>;
	onReload: () => void;
	account?: ReactNode;
}) {
	const { email } = entry;
	const [resend, setResend] = useState<Resend>({ status: "idle" });
	const [leaving, setLeaving] = useState<"idle" | "busy" | "failed">("idle");
	const startOver = async () => {
		setLeaving("busy");
		const out = await identityApi.startOver();
		if (out.status === "ok") return loadPage(out.value.code ? joinPath(out.value.code) : "/register");
		setLeaving("failed");
	};
	const send = async () => {
		setResend({ status: "sending" });
		const r = await identityApi.sendVerification(email);
		setResend(
			r.status !== "ok"
				? { status: "failed", message: refusalMessage("confirm", r) }
				: { status: r.value.mailDelayed ? "delayed" : "sent" },
		);
	};
	return (
		<section data-onboarding-step="elsewhere">
			<StepHeading title="Confirm your email first">
				{entry.mailDelayed
					? `Confirmation email is delayed. If a link arrives at ${email}, open it, then come back to this page. If none arrives within an hour, send the link again.`
					: `We sent a confirmation link to ${email}. Open it, then come back to this page.`}
			</StepHeading>
			<p className="mx-auto mt-3 max-w-[520px] text-center text-sm text-text-2 text-pretty">
				{`The email comes from ${entry.from}. If it isn’t in your inbox, check your spam folder. The link lasts 1 hour.`}
			</p>
			<div className="mx-auto mt-[30px] flex w-full max-w-[420px] flex-col items-stretch gap-3">
				<FormMessage tone={resend.status === "delayed" ? "neutral" : "success"}>
					{resend.status === "sent"
						? `We sent a new link to ${email}. Open it, then select I’ve confirmed it.`
						: resend.status === "delayed"
							? `The confirmation email to ${email} is delayed. You do not need to send it again yet. If no link arrives within an hour, ask for a new one.`
							: null}
				</FormMessage>
				<FormMessage tone="error">
					{resend.status === "failed" ? `The link to ${email} was not sent. ${resend.message}` : null}
				</FormMessage>
				<Button variant="primary" onClick={onReload}>
					I’ve confirmed it
				</Button>
				<Button variant="secondary" loading={resend.status === "sending"} onClick={() => void send()}>
					Send the link again
				</Button>
				<p className="mt-1 text-center text-sm text-text-2">
					Wrong address?{" "}
					<button
						type="button"
						className="rounded-md font-semibold text-ink underline-offset-4 hover:underline disabled:opacity-60"
						disabled={leaving === "busy"}
						onClick={() => void startOver()}
					>
						Sign out and use another email
					</button>
				</p>
				<FormMessage tone="error">
					{leaving === "failed" ? "Unable to sign out. Check your connection and try again." : null}
				</FormMessage>
			</div>
			<div className="mt-6 flex justify-center">{account}</div>
		</section>
	);
}

type Reason = Extract<Entry, { kind: "elsewhere" }>["reason"];
const ELSEWHERE: Record<Reason, { title: string; body: string }> = {
	member: {
		title: "Setup belongs to the Owner",
		body: "Only the church’s Owner sets it up. You can use the church as it is.",
	},
	member_waiting: {
		title: "Setup belongs to the Owner",
		body: "Your church’s Owner hasn’t finished setting it up yet. Check back once they have.",
	},
	organization: {
		title: "This account is for an organization",
		body: "Church setup is for church planters. Your organization is set up separately.",
	},
	church_deletion: {
		title: "Your church is scheduled for deletion",
		body: "The church stays closed while its deletion is pending. To keep it, cancel the deletion before the cancel window ends. Your own account still works.",
	},
	church_closed: {
		title: "Your church is closed",
		body: "The church’s Owner asked to delete it, so it is closed. Your own account still works.",
	},
	unavailable: {
		title: "Setup isn’t available right now",
		body: "We couldn’t load your setup. Try again in a moment.",
	},
};

export function Elsewhere({
	entry,
	onReload,
	account,
}: {
	entry: Extract<Entry, { kind: "elsewhere" }>;
	onReload: () => void;
	account?: ReactNode;
}) {
	const copy = ELSEWHERE[entry.reason];
	const closed = entry.reason === "church_deletion" || entry.reason === "church_closed" ? entry.reason : null;
	return (
		<section data-onboarding-step="elsewhere">
			<StepHeading title={copy.title}>{copy.body}</StepHeading>
			<div className="mx-auto mt-[30px] flex max-w-[620px] flex-col items-center gap-6">
				{closed ? (
					<div className="flex flex-wrap justify-center gap-3">
						{closed === "church_deletion" ? (
							<Button asChild variant="primary">
								<a href="/workspace-deletion">Review or cancel the deletion</a>
							</Button>
						) : null}
						<Button asChild variant={closed === "church_deletion" ? "secondary" : "primary"}>
							<Link href="/settings/account">Your account</Link>
						</Button>
					</div>
				) : entry.reason === "member" ? (
					<Button asChild variant="primary">
						<a href={LANDING_ROUTE}>Go to your church</a>
					</Button>
				) : entry.reason === "member_waiting" ? null : (
					<Button variant="primary" onClick={onReload}>
						Try again
					</Button>
				)}
				{account}
			</div>
		</section>
	);
}
