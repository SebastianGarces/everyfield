"use client";

import { SETUP_STEPS, type OverviewFrame, type PromptKey, type QuickAction } from "@everyfield/contracts/dashboard";
import { Alert02Icon, CalendarAdd01Icon, FileImportIcon, Tick02Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	buttonVariants,
	Card,
	CardActions,
	CardClose,
	CardDescription,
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
import { notSentNote, ownerSteps, PROMPT_TEXT, STEP_TEXT } from "./model.ts";

const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";

export function GetStarted({ frame }: { frame: OverviewFrame }) {
	return frame.role === "member" ? <MemberStart frame={frame} /> : <OwnerSteps frame={frame} />;
}

function OwnerSteps({ frame }: { frame: OverviewFrame }) {
	const [hidden, setHidden] = useState<ReadonlySet<PromptKey>>(new Set());
	const prompts = frame.prompts.filter((p) => !hidden.has(p));
	const { steps, done } = ownerSteps(frame, prompts);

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
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>{frame.firstWeek ? "Your first week" : "Next steps"}</CardTitle>
					{frame.firstWeek ? (
						<CardDescription>
							{`${done} of ${SETUP_STEPS.length} done. These get your people, your meetings and your team into one place.`}
						</CardDescription>
					) : steps.some((s) => s.dismissible) ? (
						<CardDescription>Optional. Dismiss one you don&apos;t need.</CardDescription>
					) : null}
				</CardHeading>
			</CardHeader>
			<ol className="flex flex-col">
				{steps.map(({ step: s, done: isDone, notSent, prompt, dismissible }, i) => {
					const text = STEP_TEXT[s];
					return (
						<li
							key={s}
							className="flex items-center gap-4 border-t border-line py-4 first:border-t-0 max-app-sm:flex-wrap"
						>
							<span
								aria-hidden="true"
								className={cn(
									"grid size-8 flex-none place-items-center rounded-pill text-sm font-semibold",
									isDone ? "bg-green-100 text-green-700" : "bg-surface-2 text-text-2",
								)}
							>
								{isDone ? <Icon icon={Tick02Icon} size={16} /> : i + 1}
							</span>
							<div className="min-w-0 flex-1">
								<p className={cn("text-[15px] font-medium", isDone ? "text-text-3 line-through" : "text-ink")}>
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
									<p className="mt-0.5 text-md text-text-3">{text.detail}</p>
								)}
							</div>
							{!isDone ? (
								<CardActions className="max-app-sm:w-full max-app-sm:pl-12">
									<IntentLink href={text.action.href} className={buttonVariants({ variant: "secondary", size: "sm" })}>
										{text.action.label}
									</IntentLink>
									{prompt && dismissible ? (
										<CardClose label={`Dismiss "${PROMPT_TEXT[prompt].title}"`} onClick={() => void dismiss(prompt)} />
									) : null}
								</CardActions>
							) : null}
						</li>
					);
				})}
			</ol>
		</Card>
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
