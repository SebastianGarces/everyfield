"use client";

import { DASHBOARD_HOME } from "@everyfield/contracts/identity";
import { LAUNCH_DATE_MESSAGE, plausibleLaunchDate } from "@everyfield/contracts/launch";
import { UP_NEXT_PATH } from "@everyfield/contracts/tasks";
import { Button, Field, InlineAlert, IntentLink, Input, Skeleton, Switch } from "@everyfield/ui/controls";
import { cn } from "@everyfield/ui/foundations";
import { useState, type ReactNode } from "react";
import { createRead, useRead } from "../../../components/read.tsx";
import { loadWelcome } from "../fetch.ts";
import {
	DEFAULT_LEAD,
	PHASES,
	finished,
	journeyInput,
	journeyLocked,
	launchInput,
	leadInput,
	leadLocked,
	leadProblems,
	leadText,
	skippedFill,
	missingFacts,
	phaseLine,
	nextStep,
	previousStep,
	shownJourney,
	shownLaunch,
	shownLead,
	type JourneyDraft,
	type LaunchDraft,
	type LeadDraft,
	type Resume,
	type State,
	type Welcome,
	WELCOME_FAILED,
	countdownWords,
} from "../model";
import { ChoiceCard, Notice, SavedCard, StepFooter, StepHeading } from "../parts";
import type { Actions } from "../store";

type Props = { state: State; actions: Actions; resume: Resume; plantName: string | null };
const churchName = (name: string | null) => name ?? "your church";
const phaseName = (n: number) => PHASES[n]?.name ?? `Phase ${n}`;
const longDate = (iso: string) =>
	new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric",
	});

export function ChurchSummary({ actions, plantName }: Props) {
	return (
		<section data-onboarding-step="church">
			<StepHeading title={plantName ?? "Your church"}>
				You are its Owner. To rename it or change where it is, use Settings later.
			</StepHeading>
			<SavedCard title="Church created">It starts in Phase 1, Core group development, from today.</SavedCard>
			<StepFooter onContinue={() => actions.go("journey")} />
		</section>
	);
}

export function JourneyStep({ state, actions, resume, plantName }: Props) {
	const [problem, setProblem] = useState<string | null>(null);
	const name = churchName(plantName);
	if (journeyLocked(resume) && resume.journey.status === "saved" && resume.journey.value.answer === "existing") {
		const phase = resume.journey.value.phase;
		return (
			<section data-onboarding-step="journey">
				<StepHeading title={`Where is ${name} today?`} />
				<SavedCard title={`You declared Phase ${phase}, ${phaseName(phase)}`}>
					We recorded it as where {name} already was when it joined Everyfield. To change it later, record a phase
					change with a reason.
				</SavedCard>
				<StepFooter onBack={() => actions.go("church")} onContinue={() => actions.go("launch")} />
			</section>
		);
	}
	const shown = shownJourney(state);
	const value = shown ? (shown.answer === "existing" ? `phase-${shown.phase}` : shown.answer) : "";
	const choose = (v: string) => {
		setProblem(null);
		const draft: JourneyDraft = v.startsWith("phase-")
			? { answer: "existing", phase: Number(v.slice(6)) }
			: { answer: v as "unsure" | "discerning" };
		actions.edit({ journey: draft });
	};
	const current = resume.currentPhase;
	const save = (journey: JourneyDraft) => void actions.run("declareJourney", { journey: journeyInput(journey) });
	return (
		<section data-onboarding-step="journey">
			<StepHeading journey title={`Where is ${name} today?`}>
				{name.charAt(0).toUpperCase() + name.slice(1)} is in Phase {current}, {phaseName(current)}. If you were already
				further along when you joined, pick that phase. We will not invent history for the phases before it.
			</StepHeading>
			<fieldset className="mx-auto mt-[34px] max-w-[820px]">
				<legend className="sr-only">Your phase today</legend>
				<div className="grid gap-3 sm:grid-cols-2">
					{PHASES.map((p) => (
						<ChoiceCard
							key={p.phase}
							name="journey"
							value={`phase-${p.phase}`}
							checked={value === `phase-${p.phase}`}
							onChange={choose}
							badge={p.phase}
							title={p.name}
							detail={p.detail}
							className={cn(p.phase === 6 && "sm:col-span-2")}
						/>
					))}
				</div>
				<p className="mt-4 mb-2 text-center text-sm text-text-3">Not ready to say? These keep Phase {current}.</p>
				<div className="grid gap-3 sm:grid-cols-2">
					<ChoiceCard
						name="journey"
						value="unsure"
						className="py-2"
						checked={value === "unsure"}
						onChange={choose}
						title="I’m not sure yet"
						detail="Decide later. Nothing is declared."
					/>
					<ChoiceCard
						name="journey"
						value="discerning"
						className="py-2"
						checked={value === "discerning"}
						onChange={choose}
						title="We’re still discerning"
						detail="Still testing the call. Nothing is declared."
					/>
				</div>
			</fieldset>
			<InlineAlert className="mx-auto mt-4 max-w-[820px]">{problem}</InlineAlert>
			<Notice notice={state.notice} op="declareJourney" />
			<StepFooter
				onBack={() => actions.go("church")}
				busy={state.pending === "declareJourney"}
				onSkip={() => save({ answer: "skip" })}
				onContinue={() => {
					if (!shown) return setProblem("Choose a phase, or one of the answers below the phases.");
					if (!state.drafts.journey) return actions.go("launch");
					save(shown);
				}}
			/>
		</section>
	);
}

export function LaunchStep({ state, actions, resume, plantName }: Props) {
	const [problem, setProblem] = useState<string | null>(null);
	const [dismissed, setDismissed] = useState<State["notice"]>(null);
	const invalidLaunch = state.notice?.op === "declareJourney" && state.notice.code === "invalid_input";
	const pastDate =
		invalidLaunch && state.notice !== dismissed
			? "That date has passed. Choose today or a later date, or select “No date yet”."
			: undefined;
	const clearProblem = () => {
		setProblem(null);
		setDismissed(state.notice);
	};
	const name = churchName(plantName);
	const back = () => actions.go("journey");
	if (journeyLocked(resume) && resume.launch.status === "saved") {
		const launch = resume.launch.value;
		return (
			<section data-onboarding-step="launch">
				<StepHeading title="When do you plan to launch?" />
				<SavedCard
					title={
						resume.scheduledLaunchDate ? `Launch date: ${longDate(resume.scheduledLaunchDate)}` : "No launch date yet"
					}
				>
					{launch.answer === "skip" ? "You skipped this step. " : ""}Add or change the date in the launch plan later.
				</SavedCard>
				<StepFooter onBack={back} onContinue={() => actions.go(nextStep("launch"))} />
			</section>
		);
	}
	const shown = shownLaunch(state);
	const journey = state.drafts.journey;
	const busy = state.pending === "declareJourney";
	const save = (launch: LaunchDraft) => {
		if (!journey && resume.journey.status !== "saved") return actions.go("journey");
		void actions.run("declareJourney", {
			...(journey ? { journey: journeyInput(journey) } : {}),
			launch: launchInput(launch, resume.scheduleRevision),
		});
	};
	const saved = resume.scheduledLaunchDate;
	return (
		<section data-onboarding-step="launch">
			<StepHeading title="When do you plan to launch?">
				A target date lets {name} plan back from Launch Sunday. You can change it later in the launch plan.
			</StepHeading>
			<fieldset disabled={busy} className="mx-auto mt-[34px] grid max-w-[820px] gap-3">
				<legend className="sr-only">Launch date</legend>
				<ChoiceCard
					name="launch"
					value="planned"
					checked={shown?.answer === "planned"}
					onChange={() => {
						clearProblem();
						actions.edit({
							launch: { answer: "planned", date: shown?.answer === "planned" ? shown.date : (saved ?? "") },
						});
					}}
					title="We have a target date"
				/>
				{shown?.answer === "planned" ? (
					<div className="rounded-card border border-line bg-surface-raised px-[18px] py-4">
						<Field label="Launch date" error={problem ?? pastDate}>
							<Input
								type="date"
								name="launchDate"
								value={shown.date}
								onChange={(e) => {
									clearProblem();
									actions.edit({ launch: { answer: "planned", date: e.target.value } });
								}}
							/>
						</Field>
					</div>
				) : null}
				<ChoiceCard
					name="launch"
					value="no_date"
					checked={shown?.answer === "no_date"}
					onChange={() => {
						clearProblem();
						actions.edit({ launch: { answer: "no_date" } });
					}}
					title="No date yet"
					detail={
						saved ? `Keeps the date already in the launch plan, ${longDate(saved)}.` : "Set one when you are ready."
					}
				/>
			</fieldset>
			<Notice
				notice={invalidLaunch && (shown?.answer === "planned" || state.notice === dismissed) ? null : state.notice}
				op="declareJourney"
			/>
			<StepFooter
				onBack={back}
				busy={busy}
				onSkip={() => save({ answer: "skip" })}
				continueLabel="Save and continue"
				onContinue={() => {
					if (!shown) return setProblem("Choose a date, or No date yet.");
					if (shown.answer === "planned" && !/^\d{4}-\d{2}-\d{2}$/.test(shown.date))
						return setProblem("Enter a launch date, like 2027-09-12.");
					if (shown.answer === "planned" && !plausibleLaunchDate(shown.date)) return setProblem(LAUNCH_DATE_MESSAGE);
					save(shown);
				}}
			/>
		</section>
	);
}

export function TeamStep({ state, actions, resume, plantName }: Props) {
	const [problems, setProblems] = useState<ReturnType<typeof leadProblems>>({});
	const [choiceProblem, setChoiceProblem] = useState<string | null>(null);
	const name = churchName(plantName);
	const back = () => {
		const step = previousStep("team");
		if (step) actions.go(step);
	};
	if (leadLocked(resume)) {
		return (
			<section data-onboarding-step="team">
				<StepHeading title={`Who leads ${name}?`} />
				<SavedCard title={leadText(resume.lead)}>
					It is an ordinary role on your team list. Change it later from your ministry teams.
				</SavedCard>
				{skippedFill(resume.lead) ? (
					<p role="note" className="mx-auto mt-4 max-w-[820px] text-sm text-text-2">
						{skippedFill(resume.lead)}
					</p>
				) : null}
				<StepFooter onBack={back} onContinue={() => actions.go("finish")} />
			</section>
		);
	}
	const shown = shownLead(state);
	const busy = state.pending === "answerLead";
	const edit = (lead: LeadDraft) => actions.edit({ lead });
	const save = (lead: LeadDraft) => void actions.run("answerLead", leadInput(lead));
	return (
		<section data-onboarding-step="team">
			<StepHeading title={`Will you lead ${name}?`}>
				This is a role on your team list, not a permission. You stay the Owner either way.
			</StepHeading>
			<fieldset className="mx-auto mt-[34px] grid max-w-[820px] gap-3">
				<legend className="sr-only">Who leads the church</legend>
				<ChoiceCard
					name="lead"
					value="yes"
					checked={shown?.answer === "yes"}
					onChange={() => {
						setChoiceProblem(null);
						edit({ answer: "yes", ...DEFAULT_LEAD });
					}}
					title="Yes, I lead it"
					detail="We add one lead role and assign it to you."
				/>
				{shown?.answer === "yes" ? (
					<div className="rounded-card border border-line bg-surface-raised px-[18px] py-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<Field label="Role" error={problems.roleName}>
								<Input
									name="roleName"
									maxLength={200}
									value={shown.roleName}
									onChange={(e) => edit({ ...shown, roleName: e.target.value })}
								/>
							</Field>
							<Field label="Team" error={problems.teamName}>
								<Input
									name="teamName"
									maxLength={200}
									value={shown.teamName}
									onChange={(e) => edit({ ...shown, teamName: e.target.value })}
								/>
							</Field>
						</div>
						<p className="mt-3 text-sm text-text-2">
							{shown.seniorPastor
								? `We put you in the Senior pastor role of the Leadership ministry instead. If someone already holds it, they keep it and you get the ${shown.roleName.trim() || "role"} role in a new ${shown.teamName.trim() || "team"} team.`
								: `We create the ${shown.roleName.trim() || "role"} role in a new ${shown.teamName.trim() || "team"} team and assign it to you.`}{" "}
							Nothing else is added, and no one gets new access.
						</p>
						<Switch
							className="mt-3 border-t border-line pt-3"
							label="Fill the Senior pastor role"
							description="Optional. Uses the Leadership ministry's Senior pastor role from the Playbook templates. No other role is filled."
							checked={shown.seniorPastor}
							onCheckedChange={(on) => edit({ ...shown, seniorPastor: on === true })}
						/>
					</div>
				) : null}
				<ChoiceCard
					name="lead"
					value="no"
					checked={shown?.answer === "no"}
					onChange={() => {
						setChoiceProblem(null);
						edit({ answer: "no" });
					}}
					title="No, someone else leads it"
					detail="No role is assigned. Add your lead from your team list later."
				/>
			</fieldset>
			<InlineAlert className="mx-auto mt-4 max-w-[820px]">{choiceProblem}</InlineAlert>
			<Notice notice={state.notice} op="answerLead" />
			<StepFooter
				onBack={back}
				busy={busy}
				onSkip={() => save({ answer: "skip" })}
				continueLabel="Save and continue"
				onContinue={() => {
					if (!shown) return setChoiceProblem("Choose Yes or No, or skip for now.");
					const found = leadProblems(shown);
					setProblems(found);
					if (found.roleName || found.teamName) return;
					save(shown);
				}}
			/>
		</section>
	);
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className="grid gap-1 border-t border-line py-3 first:border-t-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4">
			<dt className="text-sm text-text-3">{label}</dt>
			<dd className="text-ink">{children}</dd>
		</div>
	);
}

const welcomes = createRead(loadWelcome, { failed: () => WELCOME_FAILED });
const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";

function WelcomeStatus({ phase }: { phase: number }) {
	const read = useRead(welcomes);
	return <WelcomeGlance phase={phase} welcome={read.value ?? null} />;
}

export function WelcomeGlance({ phase, welcome }: { phase: number; welcome: Welcome | null }) {
	const launch = welcome?.launch;
	const words = launch?.status === "ok" ? countdownWords(launch.value) : null;
	const steps = welcome?.steps;
	return (
		<section
			data-onboarding-welcome="status"
			aria-labelledby="welcome-phase"
			className="mx-auto mt-[34px] max-w-[820px] rounded-card border border-line bg-surface-raised px-6 pt-5 pb-3 shadow-card"
		>
			<h2 id="welcome-phase" className="font-sans text-lg font-semibold tracking-normal text-ink text-balance">
				Phase {phase}, {phaseName(phase)}
			</h2>
			<p className="mt-1 text-sm text-text-2">{PHASES[phase]?.detail}</p>
			<dl className="mt-3 border-t border-line">
				{!launch ? (
					<Fact label="Launch Sunday">
						<Skeleton width="40%" />
					</Fact>
				) : launch.status === "failed" ? (
					<Fact label="Launch Sunday">
						<span className="text-text-2">Launch Sunday couldn’t load. Overview shows it.</span>
					</Fact>
				) : words ? (
					<Fact label="Launch Sunday">
						<span className="font-semibold">{words.figure}</span>
						<span className="block text-sm text-text-3">{words.note}</span>
					</Fact>
				) : null}
				<Fact label="Up next">
					{!steps ? (
						<span className="flex flex-col gap-2 pt-1" aria-busy="true">
							<Skeleton width="80%" />
							<Skeleton width="65%" />
							<Skeleton width="72%" />
						</span>
					) : steps.status === "failed" ? (
						<span className="text-text-2">Up next couldn’t load. Overview shows it.</span>
					) : steps.value.length ? (
						<ol className="flex list-decimal flex-col gap-1.5 pl-5 marker:text-text-3">
							{steps.value.map((s) => (
								<li key={s.key} className="pl-1">
									{s.title}
								</li>
							))}
						</ol>
					) : (
						<span className="text-text-2">Nothing in Up next right now.</span>
					)}
					<IntentLink href={UP_NEXT_PATH} className={cn(LINK, "mt-2 block w-fit text-sm")}>
						See all of Up next
					</IntentLink>
				</Fact>
			</dl>
		</section>
	);
}

export function FinishStep({
	state,
	actions,
	resume,
	plantName,
	articleCount,
	after,
}: Props & { articleCount: number; after?: ReactNode }) {
	const done = finished(resume);
	const missing = missingFacts(resume, articleCount);
	const phase = phaseLine(resume.journey.status === "saved" ? resume.journey.value : null, resume.currentPhase);
	return (
		<section data-onboarding-step="finish">
			<StepHeading
				title={done ? `Welcome to ${plantName ?? "your church"}` : "Ready to start?"}
				mood={done ? "happy" : "idle"}
			>
				{done
					? "You can fill in what is still missing at any time."
					: "Check your answers. Finishing saves where setup ended; nothing missing is filled in for you."}
			</StepHeading>
			{done ? <WelcomeStatus phase={resume.currentPhase} /> : null}
			<div
				className={cn(
					"mx-auto max-w-[820px] rounded-card border border-line bg-surface-raised px-6 py-3 shadow-card",
					done ? "mt-4" : "mt-[34px]",
				)}
			>
				<dl>
					<Fact label="Church">{plantName ?? "Your church"}</Fact>
					<Fact label="Phase">
						Phase {phase.phase}, {phaseName(phase.phase)}
						<span className="block text-sm text-text-3">{phase.note}</span>
					</Fact>
					<Fact label="Launch date">
						{resume.scheduledLaunchDate ? longDate(resume.scheduledLaunchDate) : "Not set"}
					</Fact>
					<Fact label="Lead">
						{leadText(resume.lead)}
						{skippedFill(resume.lead) ? (
							<span className="block text-sm text-text-3">{skippedFill(resume.lead)}</span>
						) : null}
					</Fact>
				</dl>
			</div>
			{missing.length ? (
				<div className="mx-auto mt-6 max-w-[820px]">
					<h2 className="font-sans text-md font-semibold tracking-normal text-ink">Still to do</h2>
					<ul className="mt-2 flex flex-col gap-1.5 text-sm text-text-2">
						{missing.map((m) => (
							<li key={m.key} className="flex gap-2">
								<span aria-hidden="true" className="mt-[7px] size-1.5 flex-none rounded-full bg-amber-500" />
								{m.label}
							</li>
						))}
					</ul>
				</div>
			) : null}
			<Notice notice={state.notice} op="complete" />
			{done ? (
				<div className="mx-auto mt-[30px] max-w-[820px]">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<Button variant="ghost" onClick={() => actions.go("team")}>
							Review answers
						</Button>
						<Button variant="primary" asChild>
							<IntentLink href={DASHBOARD_HOME}>Go to Overview</IntentLink>
						</Button>
					</div>
					{after ? <div className="mt-4 flex justify-end">{after}</div> : null}
				</div>
			) : (
				<StepFooter
					onBack={() => actions.go("team")}
					busy={state.pending === "complete"}
					continueLabel="Finish setup"
					onContinue={() => void actions.run("complete", {})}
				/>
			)}
		</section>
	);
}
