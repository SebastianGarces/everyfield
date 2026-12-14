"use client";

import { type OverviewFrame, type PromptKey, type QuickAction } from "@everyfield/contracts/dashboard";
import {
	Plant01Icon,
	Alert02Icon,
	CalendarAdd01Icon,
	FileImportIcon,
	Tick02Icon,
	UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	buttonVariants,
	Card,
	CardActions,
	CardClose,
	InsightCard,
	InsightTop,
	InsightTitle,
	InsightText,
	InsightPill,
	InsightCount,
	CardHeader,
	CardHeading,
	CardTitle,
	IntentLink,
	toast,
} from "@everyfield/ui/controls";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useState } from "react";
import { SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import { problemText } from "../meetings/model.ts";
import { PlanMeetingDialog } from "../meetings/PlanMeetingDialog.tsx";
import { AddPersonDialog } from "../people/AddPersonDialog.tsx";
import { dismissPrompt } from "./actions.ts";
import { MemberStart } from "./cards.tsx";
import { notSentNote, phaseText, ownerSteps, PROMPT_TEXT, STEP_TEXT } from "./model.ts";

const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";

export function GetStarted({ frame }: { frame: OverviewFrame }) {
	return frame.role === "member" ? <MemberStart frame={frame} /> : <OwnerSteps frame={frame} />;
}

function OwnerSteps({ frame }: { frame: OverviewFrame }) {
	const [hidden, setHidden] = useState<ReadonlySet<PromptKey>>(new Set());
	const prompts = frame.prompts.filter((p) => !hidden.has(p));
	const { steps, done, total } = ownerSteps(frame, prompts);

	async function dismiss(prompt: PromptKey) {
		setHidden((h) => new Set(h).add(prompt));
		const result = await dismissPrompt(prompt).catch(() => ({ status: "failed" as const }));
		if (result.status === "ok") return;
		setHidden((h) => {
			const next = new Set(h);
			next.delete(prompt);
			return next;
		});
		toast({ message: "That prompt could not be dismissed. Try again in a moment.", tone: "error" });
	}

	if (!steps.length) return null;
	const milestones =
		frame.setup.setupComplete && (frame.firstWeek || frame.setup.gaps.includes("add_people"))
			? [`Create ${frame.plantName}`, phaseText(frame.phase)]
			: [];
	const compact = steps.length + milestones.length > 5;
	return (
		<InsightCard data-finish="soft">
			<InsightTop>
				<InsightPill icon={Plant01Icon}>{frame.firstWeek ? "Week 1" : phaseText(frame.phase)}</InsightPill>
				<InsightCount>
					{done + milestones.length} of {total + milestones.length} done.
				</InsightCount>
			</InsightTop>
			<InsightTitle className="flex max-w-[520px] items-end text-[32px] app-md:min-h-[2lh]">
				{frame.firstWeek ? "Your first week" : "Next steps"}
			</InsightTitle>
			{frame.firstWeek ? (
				<InsightText className="leading-[1.45] app-md:min-h-[2lh]">
					These get your people, your meetings and your team into one place.
				</InsightText>
			) : steps.some((s) => s.dismissible) ? (
				<InsightText className="leading-[1.45] app-md:min-h-[2lh]">
					Optional. Dismiss one you don&apos;t need.
				</InsightText>
			) : null}
			<ol
				className={cn(
					"mt-6 flex flex-col border border-[var(--ef-card-edge)] bg-[var(--insight-panel)] px-5 py-1.5 max-app-sm:px-3",
					compact && "justify-between app-md:min-h-[337.42px]",
				)}
			>
				{milestones.map((title) => (
					<li key={title} className="flex items-center gap-3.5 border-t border-line py-3.5 first:border-t-0">
						<span aria-hidden="true" className="grid size-7 shrink-0 place-items-center bg-green-500 text-ink">
							<Icon icon={Tick02Icon} size={16} />
						</span>
						<p className="text-md font-medium text-text-3 line-through">
							{title}
							<span className="sr-only"> (done)</span>
						</p>
					</li>
				))}
				{steps.map(({ step: s, done: isDone, notSent, prompt, dismissible }, i) => {
					const text = STEP_TEXT[s];
					return (
						<li
							key={s}
							className={cn(
								"flex items-center gap-3.5 border-t border-line first:border-t-0 max-app-sm:flex-wrap",
								compact ? "py-2" : "py-3.5",
								!compact && isDone && "app-md:min-h-[70.14px]",
							)}
						>
							<span
								aria-hidden="true"
								className={cn(
									"grid size-7 flex-none place-items-center rounded-pill text-sm font-semibold",
									isDone ? "bg-green-500 text-ink" : "bg-surface-2 text-ink",
								)}
							>
								{isDone ? <Icon icon={Tick02Icon} size={16} /> : i + milestones.length + 1}
							</span>
							<div className="min-w-0 flex-1">
								<p className={cn("text-md font-medium", isDone ? "text-text-3 line-through" : "text-ink")}>
									{!frame.firstWeek && prompt ? PROMPT_TEXT[prompt].title : text.title}
									{isDone ? <span className="sr-only"> (done)</span> : null}
								</p>
								{isDone ? null : notSent ? (
									<p className="mt-0.5 flex gap-1.5 text-md text-text-2">
										<Icon icon={Alert02Icon} size={16} className="mt-0.5 flex-none text-amber-600" />
										<span>
											{notSentNote(notSent)}{" "}
											<IntentLink href="/settings/seats" className={cn(LINK, "whitespace-nowrap")}>
												Seats and invitations
											</IntentLink>
											.
										</span>
									</p>
								) : (
									<p className="mt-0.5 text-sm text-text-2">{text.detail}</p>
								)}
							</div>
							{!isDone ? (
								<CardActions className="max-app-sm:w-full max-app-sm:pl-12">
									{prompt && dismissible ? (
										<CardClose label={`Dismiss "${PROMPT_TEXT[prompt].title}"`} onClick={() => void dismiss(prompt)} />
									) : null}
									<IntentLink
										href={text.action.href}
										className={buttonVariants({
											variant: s === "add_people" ? "primary" : "secondary",
											size: "sm",
											className: "leading-[1.45]",
										})}
									>
										{text.action.label}
									</IntentLink>
								</CardActions>
							) : null}
						</li>
					);
				})}
			</ol>
		</InsightCard>
	);
}

export function QuickActions({ actions }: { actions: readonly QuickAction[] }) {
	const [adding, setAdding] = useState(false);
	const [planning, setPlanning] = useState(false);
	const lane = useSaveIntent({ explain: problemText });
	if (!actions.length) return null;
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Quick actions</CardTitle>
				</CardHeading>
			</CardHeader>
			<SaveNotice {...lane.noticeProps} dialogOpen={planning} />
			<div className="flex flex-wrap gap-2.5">
				{actions.includes("add_person") ? (
					<Button variant="secondary" icon={UserAdd01Icon} onClick={() => setAdding(true)}>
						Add person
					</Button>
				) : null}
				{actions.includes("import_people") ? (
					<IntentLink href="/people/import" className={buttonVariants({ variant: "secondary" })}>
						<Icon icon={FileImportIcon} size={18} />
						Import people
					</IntentLink>
				) : null}
				{actions.includes("plan_meeting") ? (
					<Button variant="secondary" icon={CalendarAdd01Icon} onClick={() => setPlanning(true)}>
						Plan a meeting
					</Button>
				) : null}
			</div>
			{actions.includes("add_person") ? <AddPersonDialog open={adding} onOpenChange={setAdding} /> : null}
			{actions.includes("plan_meeting") ? (
				<PlanMeetingDialog open={planning} onOpenChange={setPlanning} lane={lane} />
			) : null}
		</Card>
	);
}
