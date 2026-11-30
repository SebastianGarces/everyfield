"use client";

import { Button } from "@everyfield/ui/controls";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { stepDone, type Entry, type StepKey } from "./model";
import { OnboardingFrame, StepHeading, StepPills } from "./parts";
import type { OnboardingPort } from "./port";
import { ChooseStart, ConvertDiscovery, CreateChurch, StartDiscovery } from "./steps/Start";
import { ChurchSummary, FinishStep, JourneyStep, LaunchStep, TeamStep } from "./steps/Setup";
import { OnboardingProvider, useOnboarding } from "./store";

export type Article = { id: string; title: string };

export function OnboardingFlow({
	port,
	entry,
	step,
	articles,
	signIn,
	account,
	linkNames = {},
}: {
	port: OnboardingPort;
	entry: Entry;
	step: StepKey | null;
	articles: Article[];
	signIn: () => void;
	account?: ReactNode;
	linkNames?: Record<string, string>;
}) {
	return (
		<OnboardingProvider port={port} entry={entry} step={step} signIn={signIn}>
			<Screens articles={articles} account={account} linkNames={linkNames} />
		</OnboardingProvider>
	);
}

function Screens({
	articles,
	account,
	linkNames,
}: {
	articles: Article[];
	account?: ReactNode;
	linkNames: Record<string, string>;
}) {
	const { state, actions } = useOnboarding();
	const [paused, setPaused] = useState(false);
	const { entry } = state;

	if (entry.kind === "confirm_email" || entry.kind === "elsewhere")
		return (
			<OnboardingFrame>
				<Elsewhere entry={entry} onReload={() => void actions.refresh()} account={account} />
			</OnboardingFrame>
		);

	if (entry.kind === "start") {
		const body =
			entry.offer === "planter" ? (
				<CreateChurch state={state} actions={actions} />
			) : entry.offer === "discovery" ? (
				<StartDiscovery state={state} actions={actions} />
			) : (
				<ChooseStart state={state} actions={actions} />
			);
		const pills = entry.offer === "discovery" ? undefined : <StepPills current="church" done={() => false} />;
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
			steps={<StepPills current={view} done={(k) => stepDone(k, resume)} onGo={actions.go} />}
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

function Elsewhere({
	entry,
	onReload,
	account,
}: {
	entry: Extract<Entry, { kind: "confirm_email" | "elsewhere" }>;
	onReload: () => void;
	account?: ReactNode;
}) {
	const copy =
		entry.kind === "confirm_email"
			? {
					title: "Confirm your email first",
					body: entry.mailDelayed
						? "Confirmation email is delayed. If a link arrives, open it, then come back to this page. If you have an invitation and no link arrives within an hour, go back to the invitation page to ask for a new one."
						: "We sent a confirmation link to your inbox. Open it, then come back to this page.",
				}
			: entry.reason === "member"
				? {
						title: "Setup belongs to the Owner",
						body: "Only the church’s Owner sets it up. You can use the church as it is.",
					}
				: entry.reason === "organization"
					? {
							title: "This account is for an organization",
							body: "Church setup is for church planters. Your organization is set up separately.",
						}
					: entry.reason === "church_deletion"
						? {
								title: "Your church is scheduled for deletion",
								body: "The church stays closed while its deletion is pending. To keep it, cancel the deletion before the cancel window ends. Your own account still works.",
							}
						: entry.reason === "church_closed"
							? {
									title: "Your church is closed",
									body: "The church’s Owner asked to delete it, so it is closed. Your own account still works.",
								}
							: {
									title: "Setup isn’t available right now",
									body: "We couldn’t load your setup. Try again in a moment.",
								};
	const closed =
		entry.kind === "elsewhere" && (entry.reason === "church_deletion" || entry.reason === "church_closed")
			? entry.reason
			: null;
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
				) : (
					<Button variant="primary" onClick={onReload}>
						{entry.kind === "confirm_email" ? "I’ve confirmed it" : "Try again"}
					</Button>
				)}
				{account}
			</div>
		</section>
	);
}
