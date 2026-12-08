"use client";

import { Call02Icon, CheckmarkCircle02Icon, Mail01Icon, Message01Icon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Breadcrumb,
	buttonVariants,
	Card,
	CardHeader,
	CardHeading,
	CardTitle,
	IntentLink,
	Textarea,
} from "@everyfield/ui/controls";
import { Avatar, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon, useFocusRequest, useMinuteClock } from "@everyfield/ui/foundations";
import { useChurchZone } from "../../components/church-zone.ts";
import { useState } from "react";
import { dueText, lacksOwner, ownerText } from "../tasks/model.ts";
import { AssignMenu, dutyFrom } from "./duties.tsx";
import { outcomeSaved } from "../tasks/fresh.tsx";
import { recordOutcome } from "./actions.ts";
import { loadCall } from "./fetch.ts";
import { OutcomeFields } from "./fields.tsx";
import {
	CHANNEL_LABEL,
	emptyDraft,
	problemText,
	OUTCOME_LABEL,
	OUTCOMES,
	outcomeInput,
	recentAfter,
	windowAt,
	type Draft,
	type DraftErrors,
	type OutcomeMutation,
} from "./model.ts";
import { ContactEntries, EntryFacts, LastContact, OutcomeBadge } from "./parts.tsx";
import { SaveButton, SaveNotice, useProblemFocus, useSaveIntent } from "../../components/save/parts.tsx";
import type { CallData } from "./server.ts";

const OPEN = new Set(["not_started", "in_progress", "blocked"]);

export function CallScreen({ initial, accountId, admin }: { initial: CallData; accountId: string; admin: boolean }) {
	const [call, setCall] = useState(initial);
	const [draft, setDraft] = useState<Draft>(emptyDraft);
	const [errors, setErrors] = useState<DraftErrors>({});
	const [saved, setSaved] = useState<OutcomeMutation | null>(null);
	const lane = useSaveIntent({ explain: problemText });
	const notice = useFocusRequest<HTMLDivElement>(lane.notice?.tone === "refused" ? lane.notice.id : null);
	const done = useFocusRequest<HTMLHeadingElement>(saved?.record.id);
	const [focusProblem, refuseProblem] = useProblemFocus();
	const { task, person, obligation } = call;
	const open = OPEN.has(task.status);
	const mine = task.assignees.some((a) => a.accountId === accountId);
	const canAct = (admin || mine) && person.live;
	const owners = task.followUpOwners.length
		? task.followUpOwners
		: task.assignees.map((a) => ({ ...a, eligible: true, reason: null }));
	const now = useMinuteClock();
	const zone = useChurchZone();
	const left48 =
		now !== null && obligation?.kind === "first_vision_follow_up" && open ? windowAt(obligation.origin.at, now) : null;
	const due = dueText(task.due);
	const first = person.label.split(" ")[0] || person.label;
	const kept =
		!open && lane.notice?.tone === "refused" && draft.outcome !== "" ? { ...draft, outcome: draft.outcome } : null;

	async function submit() {
		const parsed = outcomeInput(draft, { completable: open, now: new Date(), zone });
		if (!parsed.ok) {
			setErrors(parsed.errors);
			refuseProblem();
			return;
		}
		setErrors({});
		const input = { target: { kind: "task", taskId: task.id, expectedRevision: task.revision }, ...parsed.input };
		await lane.save({
			what: "The outcome",
			send: (key) => recordOutcome(key, input),
			ok: (value) => {
				outcomeSaved();
				setSaved(value);
				setDraft(emptyDraft());
				setCall((c) => ({
					...c,
					task: value.task ?? c.task,
					others: value.task && !OPEN.has(value.task.status) ? [] : c.others,
					record:
						value.task && !OPEN.has(value.task.status) && c.recent ? { ...c.recent, items: [value.record] } : c.record,
					recent: c.recent
						? {
								...c.recent,
								lastConfirmedContactAt: value.lastConfirmedContactAt,
								items: recentAfter(c.recent.items, value),
							}
						: c.recent,
				}));
			},
			refused: async (code) => {
				if (code === "conflict") {
					const fresh = await loadCall(task.id);
					if (fresh.status === "ok" && fresh.value.kind === "call") setCall(fresh.value.call);
				}
			},
		});
	}

	return (
		<div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
			<Breadcrumb items={[{ label: "Tasks", href: "/tasks" }, { label: "Follow-up" }]} />
			<Card className="gap-4">
				<div className="flex items-start gap-4">
					<Avatar name={person.label} size="lg" decorative />
					<div className="min-w-0 flex-1">
						<h1 className="text-title-lg leading-tight tracking-[-0.02em] text-ink text-balance">
							<IntentLink href={`/people/${person.id}`} className="underline-offset-[3px] hover:underline">
								{person.label}
							</IntentLink>
						</h1>
						<p className="mt-1 text-sm text-text-2">{task.title}</p>
						<div className="mt-2 flex flex-wrap items-center gap-1.5">
							{left48?.open ? (
								<StatusBadge status={left48.hoursLeft < 24 ? "risk" : "attention"} size="sm">
									{left48.hoursLeft < 1 ? "Under 1 h left of 48 h" : `${left48.hoursLeft} h left of 48 h`}
								</StatusBadge>
							) : null}
							{open && due ? (
								<StatusBadge status={task.overdue ? "risk" : "measured"} size="sm">
									{task.overdue ? `Overdue · due ${due}` : `Due ${due}`}
								</StatusBadge>
							) : null}
							{owners.map((owner) =>
								owner.eligible ? (
									<StatusBadge key={owner.accountId} status="measured" size="sm" plain>
										Assigned to {ownerText(owner)}
									</StatusBadge>
								) : (
									<span key={owner.accountId} className="text-sm font-medium text-ink [overflow-wrap:anywhere]">
										Assigned to {ownerText(owner)}
									</span>
								),
							)}
							{lacksOwner(owners) ? (
								<StatusBadge status="attention" size="sm">
									Needs owner
								</StatusBadge>
							) : null}
							{admin && open && owners.some((o) => !o.eligible) ? (
								<AssignMenu
									duty={dutyFrom(task)}
									lane={lane}
									showOwner={false}
									canAssign
									onChange={(d) =>
										setCall((c) => ({
											...c,
											task: {
												...c.task,
												revision: d.revision,
												assignees: d.owners.map((o) => ({ accountId: o.accountId, displayName: o.displayName })),
												followUpOwners: d.owners,
											},
										}))
									}
									onConflict={async () => {
										const fresh = await loadCall(task.id);
										if (fresh.status === "ok" && fresh.value.kind === "call") setCall(fresh.value.call);
									}}
								/>
							) : null}
						</div>
					</div>
				</div>
				{person.phone || person.email ? (
					<div className="grid grid-cols-2 gap-2 max-app-sm:grid-cols-2">
						{person.phone ? (
							<>
								<a href={`tel:${person.phone}`} className={cn(buttonVariants({ variant: "primary" }), "w-full")}>
									<Icon icon={Call02Icon} size={18} />
									Call
								</a>
								<a href={`sms:${person.phone}`} className={cn(buttonVariants({ variant: "secondary" }), "w-full")}>
									<Icon icon={Message01Icon} size={18} />
									Text
								</a>
							</>
						) : null}
						{person.email ? (
							<a
								href={`mailto:${person.email}`}
								className={cn(buttonVariants({ variant: "secondary" }), "w-full", person.phone && "col-span-2")}
							>
								<Icon icon={Mail01Icon} size={18} />
								Email
							</a>
						) : null}
					</div>
				) : (
					<p className="text-sm text-text-3">No phone or email on file.</p>
				)}
				<p className="text-sm text-text-2">
					<LastContact at={call.recent?.lastConfirmedContactAt ?? null} />
				</p>
			</Card>

			{saved ? (
				<Card as="section" className="gap-3" aria-labelledby="followup-saved">
					<h2
						id="followup-saved"
						ref={done}
						tabIndex={-1}
						className="flex items-center gap-2 text-title-sm text-ink outline-none focus-visible:shadow-[0_0_0_2px_var(--ef-focus)]"
					>
						<Icon icon={CheckmarkCircle02Icon} size={20} className="text-green-600" />
						Saved: {OUTCOME_LABEL[saved.record.outcome]}
					</h2>
					<p className="text-sm text-text-2">
						{saved.task && !OPEN.has(saved.task.status)
							? saved.task.status === "no_longer_needed"
								? "The follow-up is closed as no longer needed. It earns no contact credit."
								: "The follow-up is done."
							: "The follow-up stays open on the list."}
						{saved.record.outcome === "contacted" ? " The contact counts toward their last contact date." : null}
					</p>
					<div className="flex flex-wrap gap-2">
						<IntentLink href="/tasks" className={buttonVariants({ variant: "secondary", size: "sm" })}>
							Back to tasks
						</IntentLink>
						<IntentLink href={`/people/${person.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>
							Open {person.label}
						</IntentLink>
					</div>
				</Card>
			) : null}

			{canAct && open ? (
				<Card className="gap-4">
					<CardHeader>
						<CardHeading>
							<CardTitle size="sm">{saved ? "Record another try" : "How did it go?"}</CardTitle>
						</CardHeading>
					</CardHeader>
					<form
						ref={focusProblem}
						noValidate
						className="flex flex-col gap-5"
						onSubmit={(e) => {
							e.preventDefault();
							if (lane.wait) return;
							void submit();
						}}
					>
						<OutcomeFields
							draft={draft}
							onDraft={setDraft}
							errors={errors}
							completable={open}
							alsoFinish={call.others}
							outcomes={OUTCOMES}
							personName={first}
						/>
						<div ref={notice} tabIndex={-1} className="outline-none">
							<SaveNotice {...lane.noticeProps} dialogOpen={false} />
						</div>
						<div className="flex flex-wrap items-center justify-end gap-3">
							<SaveButton wait={lane.wait} saving={lane.saving} className="max-app-sm:w-full">
								Save
							</SaveButton>
						</div>
					</form>
				</Card>
			) : !saved ? (
				<Card className="gap-3">
					<p className="text-sm text-text-2">
						{!person.live
							? open && admin
								? `${person.label} is retired, so new outcomes cannot be recorded. The follow-up stays open until you close it on Tasks or give it an owner on Follow-ups.`
								: `${person.label} is no longer active. Their history stays, and new outcomes cannot be recorded.`
							: !open
								? task.status === "no_longer_needed"
									? "This follow-up is closed as no longer needed."
									: "This follow-up is done."
								: "Only the follow-up's owner, an Owner or an Admin can record what happened."}
					</p>
					{!person.live && open && admin ? (
						<IntentLink
							href={`/tasks?task=${task.id}`}
							className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "self-start")}
						>
							Close it on Tasks
						</IntentLink>
					) : null}
					{!open && call.record?.items.length ? (
						<ContactEntries items={call.record.items} accountId={accountId} />
					) : null}
				</Card>
			) : null}

			{kept ? (
				<Card as="section" className="gap-3" aria-labelledby="followup-kept">
					<Alert tone="warning" focus={lane.notice?.id}>
						{`Someone else closed this follow-up after you opened it, so your entry was not saved. It is below so you can copy it${admin ? ` or record it in ${first}'s contact log` : ""}.`}
					</Alert>
					<h2 id="followup-kept" className="text-title-sm text-ink">
						Your entry
					</h2>
					<p className="text-sm text-text-2">
						{OUTCOME_LABEL[kept.outcome]}
						{kept.channel ? ` · ${CHANNEL_LABEL[kept.channel]}` : null}
					</p>
					{kept.notes ? <Textarea readOnly value={kept.notes} rows={3} aria-label="Your note" /> : null}
					{admin ? (
						<IntentLink
							href={`/people/${person.id}#contact-log`}
							className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "self-start")}
						>
							{`Record it in ${first}'s contact log`}
						</IntentLink>
					) : null}
				</Card>
			) : null}

			{call.recent && call.recent.items.length ? (
				<Card className="gap-1">
					<CardHeader>
						<CardHeading>
							<CardTitle size="sm">Recent</CardTitle>
						</CardHeading>
						<IntentLink
							href={`/people/${person.id}#contact-log`}
							className="text-sm font-medium text-ink underline-offset-[3px] hover:underline"
						>
							Contact log
						</IntentLink>
					</CardHeader>
					<ul className="flex flex-col">
						{call.recent.items.map((item) => (
							<li key={item.id} className="flex flex-col gap-1 border-t border-line py-3 first:border-t-0">
								<OutcomeBadge item={item} />
								<EntryFacts item={item} />
							</li>
						))}
					</ul>
				</Card>
			) : null}
		</div>
	);
}
