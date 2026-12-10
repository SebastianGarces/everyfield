"use client";

import { ArrowDown01Icon, Delete02Icon, Link04Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	buttonVariants,
	IntentLink,
	Menu,
	MenuContent,
	MenuTrigger,
	Sheet,
	Skeleton,
	StatePanel,
} from "@everyfield/ui/controls";
import { KeyValue, KeyValueList, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useId, useState, type ReactNode } from "react";
import type { Wait } from "../../components/save/model.ts";
import { When } from "../people/parts.tsx";
import type { StatusAction } from "./actions.ts";
import { loadHistory, type Loaded } from "./fetch.ts";
import { loadHistory as loadContacts } from "../followups/fetch.ts";
import { ContactEntries } from "../followups/parts.tsx";
import { type Outcome as ReadOutcome, lost } from "@everyfield/contracts/common";
import { articlePath } from "@everyfield/contracts/wiki";
import type { ContactHistory } from "../followups/model.ts";
import {
	blockedText,
	CATEGORY_LABEL,
	isSettled,
	ownerLabel,
	ownerText,
	PRIORITY_LABEL,
	problemText,
	shownSteps,
	STATUS_LABEL,
	type Pending,
	type Prerequisite,
	type Rule,
	type Step,
	type Outcome,
	type TaskHistory,
	type TaskItem,
	type Viewer,
} from "./model.ts";
import { DescriptionView } from "./description.ts";
import { DueLine, STATUS_TONE, StatusItems } from "./parts.tsx";
import { BlockedBy, closeInlineFormOnEscape, Repeats, Section, Steps, type StepAssignee } from "./structure.tsx";
import { READ_FAILED, READ_FAILED_ICON } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

export type DetailState = { status: "loading" } | { status: "failed"; code: string } | ({ status: "ok" } & Loaded);
export type PanelEdit =
	| { kind: "prerequisites"; draft?: Prerequisite[]; problem?: string }
	| { kind: "repeat"; draft?: Rule | null; problem?: string };
type Entry = TaskHistory["items"][number];

const SOURCE: Record<Exclude<Entry["source"], "merge" | "unmerge">, string> = {
	person: "",
	evry: " through Evry",
	bulk: " in a bulk change",
	generated: " when the meeting was finalized",
	recurrence: " by the repeat schedule",
	correction: " as a correction",
};
const MANAGED = {
	first_vision_follow_up: "A meeting created this follow-up for a first-time guest.",
	meeting_evaluation: "A meeting created this evaluation task.",
} as const;
function actorText(a: Entry["actor"]): string {
	if (a.kind === "system") {
		const words = a.cause.replaceAll(/[_.]+/g, " ").trim();
		return `Everyfield (${words || "automatic"})`;
	}
	if (a.kind === "former_account") return "A former member";
	return a.displayName ?? "A former member";
}
function bylineOf({ actor, source }: Entry): string {
	const by = actorText(actor);
	if (source === "merge") return `Merge of two people by ${by}`;
	if (source === "unmerge") return `Unmerge of two people by ${by}`;
	return `${by}${SOURCE[source]}`;
}

export function TaskSheet({
	task: row,
	state,
	open,
	onClose,
	year,
	viewer,
	canAct,
	wait,
	onAction,
	onEdit,
	onDelete,
	onRetry,
	pending,
	canActStep,
	stepWait,
	onStep,
	onAddStep,
	onRemoveStep,
	edit,
	onEditPanel,
	onPrerequisites,
	onRepeat,
	onOpenTask,
	notices,
}: {
	task: TaskItem | null;
	state: DetailState | null;
	open: boolean;
	onClose: () => void;
	year: number;
	viewer: Viewer;
	canAct: boolean;
	wait: Wait;
	onAction: (a: StatusAction) => void;
	onEdit: () => void;
	onDelete: () => void;
	onRetry: () => void;
	pending: Pending;
	canActStep: (step: Step) => boolean;
	stepWait: (id: string) => Wait;
	onStep: (step: Step, complete: boolean) => void;
	onAddStep: (title: string, assignee: StepAssignee) => void;
	onRemoveStep: (step: Step) => void;
	edit: PanelEdit | null;
	onEditPanel: (edit: PanelEdit | null) => void;
	onPrerequisites: (items: Prerequisite[]) => void;
	onRepeat: (rule: Rule | null) => void;
	onOpenTask: (id: string) => void;
	notices: ReactNode;
}) {
	const hint = useId();
	const locked = wait !== null;
	const loaded = state?.status === "ok" ? state : null;
	const detail = loaded ? loaded.task : null;
	const panel = detail ? pending.panel[detail.id] : undefined;
	const task: TaskItem | null = row ?? detail;
	const admin = viewer.role !== "member";
	return (
		<Sheet
			open={open}
			onOpenChange={(o) => !o && onClose()}
			onEscapeKeyDown={closeInlineFormOnEscape}
			title={task?.title ?? "Task"}
			description={
				task ? (
					<span className="inline-flex flex-wrap items-center gap-2">
						<StatusBadge status={STATUS_TONE[task.status]} size="sm">
							{STATUS_LABEL[task.status]}
						</StatusBadge>
						{task.openPrerequisites > 0 && !isSettled(task.status) ? (
							<span className="inline-flex items-center gap-1.5">
								<Icon icon={Link04Icon} size={16} />
								{blockedText(task.openPrerequisites)}
							</span>
						) : null}
						{task.managed ? "Created by a meeting" : null}
						{loaded?.origin ? (
							<IntentLink
								href={
									loaded.origin.source.kind === "organization"
										? `${articlePath(loaded.origin.slug)}?source=${loaded.origin.source.organizationId}`
										: articlePath(loaded.origin.slug)
								}
								className="basis-full text-sm text-text-2 underline decoration-green-500 decoration-2 underline-offset-[3px] hover:text-ink"
							>
								From “{loaded.origin.title}” · Suggested by{" "}
								{loaded.origin.source.kind === "organization" ? loaded.origin.source.name : "Everyfield"}
							</IntentLink>
						) : null}
					</span>
				) : undefined
			}
			footer={
				task && admin && detail ? (
					<>
						<Button variant="secondary" size="sm" icon={PencilEdit02Icon} onClick={onEdit}>
							Edit
						</Button>
						<span className="grow" />
						<Button
							variant="ghost"
							size="sm"
							icon={Delete02Icon}
							disabled={locked}
							aria-describedby={locked ? hint : undefined}
							onClick={onDelete}
							className="text-magenta-600"
						>
							Delete
						</Button>
					</>
				) : undefined
			}
		>
			{!task && state?.status === "failed" ? (
				<StatePanel
					tone="error"
					title="This task did not load"
					icon={state.code === "failed" ? READ_FAILED_ICON : undefined}
					headingLevel="h3"
					actions={
						<Button variant="primary" size="sm" onClick={onRetry}>
							Try again
						</Button>
					}
				>
					{problemText(state.code === "lost" ? "lost" : (state.code as never))}
				</StatePanel>
			) : !task ? (
				<Loading />
			) : (
				<div className="flex flex-col gap-6">
					<div className="empty:hidden">
						{notices}
						{edit?.problem ? (
							<Alert role="alert">
								{edit.kind === "prerequisites"
									? `What this task waits for was not saved. ${problemText(edit.problem as never)}`
									: `How this task repeats was not saved. ${problemText(edit.problem as never)}`}
							</Alert>
						) : null}
					</div>
					{canAct ? (
						<div className="flex flex-wrap items-center gap-2.5">
							<Button
								variant={isSettled(task.status) ? "secondary" : "primary"}
								size="sm"
								aria-busy={wait === "saving" || undefined}
								disabled={locked}
								aria-describedby={locked ? hint : undefined}
								onClick={() => onAction(isSettled(task.status) ? { kind: "reopen" } : { kind: "complete" })}
							>
								{isSettled(task.status) ? "Reopen" : "Mark done"}
							</Button>
							{isSettled(task.status) ? null : (
								<Menu>
									<MenuTrigger asChild>
										<Button variant="outline" size="sm" disabled={locked} aria-describedby={locked ? hint : undefined}>
											Change status
											<Icon icon={ArrowDown01Icon} size={16} className="-mr-1" />
										</Button>
									</MenuTrigger>
									<MenuContent>
										<StatusItems task={task} onAction={onAction} />
									</MenuContent>
								</Menu>
							)}
							{locked ? (
								<p id={hint} className="text-xs text-text-2">
									{wait === "saving" ? "Waiting for the last save." : "Check the last save first."}
								</p>
							) : null}
						</div>
					) : null}
					{task.managed ? (
						<p className="rounded-md bg-surface px-3.5 py-2.5 text-sm">{MANAGED[task.managed.kind]}</p>
					) : null}
					{task.relation?.kind === "person" && !task.parentId && !task.deleted ? (
						<IntentLink
							href={`/follow-ups/${task.id}`}
							className={buttonVariants({ variant: "outline", size: "sm", className: "self-start" })}
						>
							Record what happened
						</IntentLink>
					) : null}
					<KeyValueList>
						<KeyValue
							size="sm"
							k="Due"
							value={
								task.due.kind === "undated" ? (
									<span className="text-text-3">No due date</span>
								) : (
									<DueLine task={task} year={year} />
								)
							}
						/>
						<KeyValue
							size="sm"
							k="Assigned to"
							value={
								task.assignees.length ? (
									<ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Assigned to">
										{task.assignees.map((a) => {
											const view = task.followUpOwners.find((o) => o.accountId === a.accountId);
											return (
												<li key={a.accountId} className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
													{view ? ownerText(view) : ownerLabel(a)}
													{admin && !isSettled(task.status) && view && !view.eligible ? (
														<Button
															variant="outline"
															size="sm"
															aria-label={`Reassign ${ownerLabel(a)}`}
															onClick={onEdit}
														>
															Reassign
														</Button>
													) : null}
												</li>
											);
										})}
									</ul>
								) : task.invitee ? (
									<span className="block min-w-0 text-right">
										<span className="block break-all">{task.invitee.email}</span>
										<span className="mt-0.5 block text-sm text-text-2">Waiting for them to join</span>
									</span>
								) : (
									<StatusBadge status="attention" size="sm">
										Needs owner
									</StatusBadge>
								)
							}
						/>
						<KeyValue size="sm" k="Priority" value={PRIORITY_LABEL[task.priority]} />
						<KeyValue size="sm" k="Category" value={CATEGORY_LABEL[task.category]} />
						<KeyValue
							size="sm"
							k="Linked to"
							value={
								!task.relation ? (
									<span className="text-text-3">Nothing</span>
								) : task.relation.kind === "person" ? (
									<IntentLink href={`/people/${task.relation.id}`} className="underline underline-offset-[3px]">
										{task.relation.label}
									</IntentLink>
								) : (
									task.relation.label
								)
							}
						/>
						{task.status === "complete" && task.completedAt ? (
							<KeyValue size="sm" k="Done" value={<When at={task.completedAt} withTime />} />
						) : null}
						<KeyValue size="sm" k="Added" value={<When at={task.createdAt} />} />
					</KeyValueList>
					{detail ? (
						<>
							<Section title="Description">
								<DescriptionView value={detail.description} />
							</Section>
							<Steps
								steps={shownSteps(detail.checklistItems, detail.id, pending)}
								taskAssignees={task.assignees}
								canAdd={
									!detail.parentId &&
									!detail.deleted &&
									(admin || task.assignees.some((a) => a.accountId === viewer.accountId))
								}
								admin={admin}
								you={viewer.accountId}
								canTick={canActStep}
								wait={stepWait}
								onTick={onStep}
								onRemove={onRemoveStep}
								onAdd={onAddStep}
							/>
							{detail.parentId ? null : (
								<>
									<BlockedBy
										task={task}
										items={
											(
												panel?.prerequisites ?? (state?.status === "ok" ? (state.prerequisites?.items ?? null) : null)
											)?.filter((p) => !p.deleted) ?? null
										}
										admin={admin}
										editing={edit?.kind === "prerequisites"}
										locked={locked}
										draft={edit?.kind === "prerequisites" ? edit.draft : undefined}
										onEdit={() => onEditPanel({ kind: "prerequisites" })}
										onCancel={() => onEditPanel(null)}
										onSave={onPrerequisites}
										onOpen={onOpenTask}
									/>
									<Repeats
										task={{
											id: detail.id,
											status: task.status,
											recurrence: panel && "recurrence" in panel ? (panel.recurrence ?? null) : detail.recurrence,
										}}
										occurrence={state?.status === "ok" ? state.occurrence : null}
										canEdit={admin && !detail.managed && !detail.deleted}
										editing={edit?.kind === "repeat"}
										locked={locked}
										draft={edit?.kind === "repeat" ? edit.draft : undefined}
										year={year}
										onEdit={() => onEditPanel({ kind: "repeat" })}
										onCancel={() => onEditPanel(null)}
										onSave={onRepeat}
										onOpen={onOpenTask}
									/>
								</>
							)}
							{task.relation?.kind === "person" && !task.parentId && loaded?.contacts ? (
								<ContactHistorySection
									taskId={detail.id}
									personId={task.relation.id}
									first={loaded.contacts}
									accountId={viewer.accountId}
								/>
							) : null}
							{loaded ? <History key={detail.id} taskId={detail.id} first={loaded.history} /> : null}
						</>
					) : state?.status === "failed" ? (
						<StatePanel
							tone="error"
							title="The rest of this task did not load"
							icon={state.code === "failed" ? READ_FAILED_ICON : undefined}
							headingLevel="h3"
							actions={
								<Button variant="secondary" size="sm" onClick={onRetry}>
									Try again
								</Button>
							}
						>
							{problemText(state.code === "lost" ? "lost" : (state.code as never))}
						</StatePanel>
					) : (
						<Loading />
					)}
				</div>
			)}
		</Sheet>
	);
}

function Loading() {
	return (
		<div aria-busy="true" className="flex flex-col gap-3">
			<span className="sr-only" role="status">
				Loading the task
			</span>
			<Skeleton className="h-4 w-3/4" />
			<Skeleton className="h-4 w-1/2" />
			<Skeleton className="h-4 w-2/3" />
		</div>
	);
}

function ContactHistorySection({
	personId,
	taskId,
	first,
	accountId,
}: {
	personId: string;
	taskId: string;
	first: ReadOutcome<ContactHistory>;
	accountId: string;
}) {
	const [loading, setLoading] = useState(false);
	const [read, setRead] = useState<{ from: typeof first; page: ReadOutcome<ContactHistory> | ReadFailure }>({
		from: first,
		page: first,
	});
	const log = read.from === first ? read.page : first;
	return (
		<Section title="What happened">
			{log.status !== "ok" ? (
				<>
					<p className="text-sm text-text-3">
						{log.status === "failed" ? READ_FAILED : "What was recorded did not load."}
					</p>
					<Button
						variant="ghost"
						size="sm"
						className="self-start"
						loading={loading}
						onClick={async () => {
							setLoading(true);
							const r = await loadContacts(personId, 1, taskId);
							setLoading(false);
							setRead({ from: first, page: r });
						}}
					>
						Try again
					</Button>
				</>
			) : log.value.items.length === 0 ? (
				<p className="text-sm text-text-3">Nothing is recorded for this follow-up yet.</p>
			) : (
				<ContactEntries items={log.value.items} accountId={accountId} />
			)}
		</Section>
	);
}

function History({ taskId, first }: { taskId: string; first: Outcome<TaskHistory> }) {
	const [more, setMore] = useState<{ items: Entry[]; next: number | null; problem?: string } | null>(null);
	const [loading, setLoading] = useState(false);
	const [read, setRead] = useState<{ from: typeof first; page: Outcome<TaskHistory> | ReadFailure }>({
		from: first,
		page: first,
	});
	const page = read.from === first ? read.page : first;
	if (page.status !== "ok")
		return (
			<Section title="Status history">
				<p className="text-sm text-text-3">{page.status === "failed" ? READ_FAILED : "The history did not load."}</p>
				<Button
					variant="ghost"
					size="sm"
					loading={loading}
					className="self-start"
					onClick={async () => {
						setLoading(true);
						const r = await loadHistory(taskId, 1);
						setLoading(false);
						setRead({ from: first, page: r });
					}}
				>
					Try again
				</Button>
			</Section>
		);
	const items = [...page.value.items, ...(more?.items ?? [])];
	const next = more ? more.next : page.value.next;
	return (
		<Section title="Status history">
			{items.length === 0 ? <p className="text-sm text-text-3">No status changes are recorded for this task.</p> : null}
			<ol className="flex flex-col">
				{items.map((e) => (
					<li
						key={e.id}
						className="grid grid-cols-[10px_minmax(0,1fr)] items-start gap-2.5 border-t border-line py-2.5 text-sm first:border-t-0"
					>
						<span
							aria-hidden="true"
							className={cn(
								"mt-1.5 size-2 rounded-full",
								e.to === "complete" ? "bg-green-500" : e.to === "no_longer_needed" ? "bg-text-3" : "bg-blue-500",
							)}
						/>
						<div className="min-w-0">
							<div className="font-medium text-ink">
								{e.from === null ? `Created as ${STATUS_LABEL[e.to].toLowerCase()}` : STATUS_LABEL[e.to]}
							</div>
							<div className="text-xs text-text-3">
								{bylineOf(e)} · <When at={e.occurredAt} withTime />
							</div>
						</div>
					</li>
				))}
			</ol>
			{more?.problem ? <p className="text-sm text-magenta-600">{more.problem}</p> : null}
			{next ? (
				<Button
					variant="ghost"
					size="sm"
					loading={loading}
					className="self-start"
					onClick={async () => {
						setLoading(true);
						const r = await loadHistory(taskId, next).catch(() => lost);
						setLoading(false);
						setMore((m) =>
							r.status === "ok"
								? { items: [...(m?.items ?? []), ...r.value.items], next: r.value.next }
								: { items: m?.items ?? [], next, problem: problemText(r.status === "refused" ? r.code : r.status) },
						);
					}}
				>
					Show more changes
				</Button>
			) : null}
		</Section>
	);
}
