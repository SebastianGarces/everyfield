"use client";

import { Task01Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { Field, Input, Radio, RadioGroup, SearchInput, Select, Spinner, Textarea } from "@everyfield/ui/controls";
import { DESCRIPTION_EXCERPT, MAX_DESCRIPTION, normalizeDescription } from "@everyfield/contracts/tasks";
import { createDebouncer } from "@everyfield/ui/foundations";
import { useRef, useState } from "react";
import { localToday } from "../../components/clock.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { changesKept, CHOOSE_FIRST, type ConflictField } from "../../components/save/conflict.ts";
import { RecordDialog } from "../../components/save/parts.tsx";
import { useMergedDraft } from "../../components/save/useMergedDraft.ts";
import { SaveConflict } from "../../components/save/SaveConflict.tsx";
import type { Wait } from "../../components/save/model.ts";
import { offsetText } from "../../components/dates.ts";
import { createTask, editTask } from "./actions.ts";
import { AssigneePicker, reloadAssignees } from "./AssigneePicker.tsx";
import { relationOptions } from "./fetch.ts";
import { TitleField } from "./parts.tsx";
import {
	CATEGORIES,
	CATEGORY_LABEL,
	DUE_KIND_LABEL,
	dueDraftOf,
	dueInputOf,
	dueText,
	heldAssignees,
	noticingIneligible,
	PRIORITIES,
	PRIORITY_LABEL,
	problemText,
	previewOverdue,
	sameDue,
	timeText,
	PENDING_PREFIX,
	type Category,
	type Due,
	type DueDraft,
	type Invitee,
	type Outcome,
	type Priority,
	type Saved,
	type TaskDetail,
	type TaskError,
	type TaskItem,
	type Viewer,
} from "./model.ts";
import { loadProblem } from "../../components/read-failed.ts";
import { lost } from "@everyfield/contracts/common";

type RelationKind = "person" | "meeting" | "team";
type Relation = { kind: RelationKind; id: string; label: string } | null;
type Draft = {
	title: string;
	description: string;
	priority: Priority;
	category: Category;
	due: DueDraft;
	assigneeIds: string[];
	assigneeNames: Record<string, string>;
	relation: Relation;
	ineligible?: string;
	invitee?: Invitee;
};
export type Commit = {
	before: TaskDetail | null;
	preview: TaskItem;
	send: (key: string) => Promise<Outcome<Saved>>;
	draft: Draft;
};
type Choices = Extract<TaskError, { code: "ambiguous_local_time" }>["details"]["choices"];
type TimeQuestion = { kind: "skipped" } | { kind: "repeated"; choices: Choices } | null;
const RELATION_PLURAL = { person: "people", meeting: "meetings", team: "teams" } as const;
const relations = createRead((kind: RelationKind, search: string) => relationOptions(kind, search), {
	failed: () => lost,
});

function draftOf(task: TaskDetail | null, viewer: Viewer, invitee?: Invitee): Draft {
	if (!task)
		return {
			title: "",
			description: "",
			priority: "medium",
			category: "general",
			due: { kind: "undated", date: "", time: "" },
			...(invitee
				? { assigneeIds: [], assigneeNames: {}, invitee }
				: { assigneeIds: [viewer.accountId], assigneeNames: { [viewer.accountId]: viewer.name ?? "" } }),
			relation: null,
		};
	return {
		title: task.title,
		description: task.description ?? "",
		priority: task.priority,
		category: task.category,
		due: dueDraftOf(task.due),
		assigneeIds: task.assignees.map((a) => a.accountId),
		assigneeNames: Object.fromEntries(task.assignees.map((a) => [a.accountId, a.displayName])),
		relation: task.relation,
	};
}

const TASK = "this task";
const FIELDS: readonly ConflictField<Draft>[] = [
	{ key: "title", label: "Title", text: (d) => d.title },
	{ key: "description", label: "Description", text: (d) => d.description },
	{ key: "due", label: "Due", text: (d) => dueDraftText(d.due) },
	{
		key: "assigneeIds",
		label: "Assigned to",
		text: (d) => d.assigneeIds.map((id) => d.assigneeNames[id] ?? "Someone").join(", ") || "Nobody",
	},
	{ key: "priority", label: "Priority", text: (d) => PRIORITY_LABEL[d.priority] },
	{ key: "category", label: "Category", text: (d) => CATEGORY_LABEL[d.category] },
	{ key: "relation", label: "Linked to", text: (d) => d.relation?.label ?? "Nothing" },
];

function dueDraftText(due: DueDraft) {
	if (due.kind === "undated" || due.date === "") return DUE_KIND_LABEL.undated;
	const day = dueText({ kind: "local_date", date: due.date as never }) ?? due.date;
	return due.kind === "resolved_instant" ? `${day}, ${timeText(due.time)}` : day;
}

export type EditForm = {
	kind: "edit";
	task: TaskDetail | null;
	draft?: Draft;
	choices?: Choices;
	problem?: string;
	invitee?: Invitee;
};

export function TaskDialog({
	form,
	latest,
	viewer,
	wait,
	problem,
	onClose,
	onCommit,
}: {
	form: EditForm | null;
	latest: TaskDetail | null;
	viewer: Viewer;
	wait: Wait;
	problem?: string;
	onClose: () => void;
	onCommit: (c: Commit) => void;
}) {
	if (!form) return null;
	const task = form.task ? (latest ?? form.task) : null;
	return <Form key={task?.id ?? "new"} {...{ form, task, viewer, wait, problem, onClose, onCommit }} />;
}

function Form({
	form,
	task,
	viewer,
	wait,
	problem: refusal,
	onClose,
	onCommit,
}: {
	form: EditForm;
	task: TaskDetail | null;
	viewer: Viewer;
	wait: Wait;
	problem?: string;
	onClose: () => void;
	onCommit: (c: Commit) => void;
}) {
	const invitee = task ? undefined : (form.invitee ?? form.draft?.invitee);
	const initial = draftOf(task, viewer, invitee);
	const merged = useMergedDraft<Draft>({
		base: draftOf(form.task, viewer, invitee),
		latest: initial,
		start: form.draft,
		fields: FIELDS,
	});
	const draft: Draft = {
		...merged.values,
		assigneeNames: { ...initial.assigneeNames, ...merged.values.assigneeNames },
	};
	const [touched, setTouched] = useState(false);
	const [problem, setProblem] = useState(() =>
		form.problem === "owner_ineligible" && form.draft
			? problemText("owner_ineligible", form.draft.assigneeNames[form.draft.ineligible ?? ""])
			: form.problem === "conflict"
				? merged.rows.length
					? null
					: changesKept(TASK)
				: (refusal ?? null),
	);
	const [asked, setAsked] = useState<TimeQuestion>(() =>
		form.problem === "nonexistent_local_time"
			? { kind: "skipped" }
			: form.choices
				? { kind: "repeated", choices: [...form.choices].sort((a, b) => a.instant.localeCompare(b.instant)) }
				: null,
	);
	const gap = asked?.kind === "skipped";
	const fold = asked?.kind === "repeated" ? asked.choices : null;
	const foldBox = useRef<HTMLDivElement>(null);
	const managed = task?.managed ?? null;
	const set = (patch: Partial<Draft>) => {
		merged.set(patch);
		setProblem(null);
	};
	const setDue = (patch: Partial<DueDraft>) => {
		merged.set({ due: { ...draft.due, ...patch, offsetSeconds: undefined } });
		setAsked(null);
		setProblem(null);
	};

	const title = draft.title.trim();
	const due = dueInputOf(draft.due);
	const titleError = touched && !title ? "Enter what needs doing." : null;
	const dateError = touched && !due.ok && due.field === "date" ? "Pick a day." : null;
	const timeError = gap ? "Pick another time." : touched && !due.ok && due.field === "time" ? "Pick a time." : null;

	const descriptionLength = normalizeDescription(draft.description).length;
	const descriptionError =
		descriptionLength > MAX_DESCRIPTION
			? `A description can be at most ${MAX_DESCRIPTION.toLocaleString("en-US")} characters. This one has ${descriptionLength.toLocaleString("en-US")}.`
			: null;

	function submit(): boolean {
		setTouched(true);
		if (merged.unchosen) setProblem(CHOOSE_FIRST);
		if (!title || !due.ok || descriptionError || merged.unchosen) return false;
		if (fold && draft.due.offsetSeconds === undefined) {
			setProblem("Choose which time you mean.");
			foldBox.current?.querySelector<HTMLElement>("button")?.focus();
			return true;
		}
		const relation = draft.relation ? { kind: draft.relation.kind, id: draft.relation.id } : null;
		const description = draft.description.trim() === "" ? null : draft.description;
		let send: Commit["send"];
		if (!task) {
			const payload = {
				title,
				description,
				priority: draft.priority,
				category: draft.category,
				due: due.due,
				assigneeIds: draft.assigneeIds,
				relation,
				...(invitee ? { invitationId: invitee.invitationId } : {}),
			};
			send = (key) => createTask(key, payload);
		} else {
			const patch: Record<string, unknown> = {};
			if (title !== initial.title) patch.title = title;
			if ((description ?? "") !== initial.description) patch.description = description;
			if (draft.priority !== initial.priority) patch.priority = draft.priority;
			if (draft.category !== initial.category) patch.category = draft.category;
			if (!sameDue(draft.due, initial.due)) patch.due = due.due;
			if (JSON.stringify([...draft.assigneeIds].sort()) !== JSON.stringify([...initial.assigneeIds].sort()))
				patch.assigneeIds = draft.assigneeIds;
			if (draft.relation?.id !== initial.relation?.id || draft.relation?.kind !== initial.relation?.kind)
				patch.relation = relation;
			if (Object.keys(patch).length === 0) {
				onClose();
				return true;
			}
			const revision = task.revision;
			send = (key) => editTask(key, revision, task.id, patch);
		}
		const committed: Draft = { ...draft, ineligible: undefined, invitee };
		send = noticingIneligible(send, reloadAssignees, (accountId) => (committed.ineligible = accountId));
		const shownDue: Due =
			due.due.kind === "undated"
				? { kind: "undated" }
				: due.due.kind === "local_date"
					? { kind: "local_date", date: due.due.date }
					: task && sameDue(draft.due, initial.due)
						? task.due
						: { kind: "local_date", date: due.due.local.slice(0, 10) as never };
		const base: TaskItem = task ?? {
			id: (PENDING_PREFIX + crypto.randomUUID()) as never,
			revision: "0" as never,
			title,
			excerpt: "",
			status: "not_started",
			priority: draft.priority,
			category: draft.category,
			due: shownDue,
			overdue: null,
			assignees: [],
			followUpOwners: [],
			followUpOrigin: null,
			relation: null,
			parentId: null,
			checklist: { total: 0, complete: 0 },
			openPrerequisites: 0,
			managed: null,
			createdAt: new Date().toISOString() as never,
			completedAt: null,
			deleted: false,
		};
		const preview: TaskItem = {
			...base,
			title,
			excerpt: normalizeDescription(draft.description).slice(0, DESCRIPTION_EXCERPT),
			priority: draft.priority,
			category: draft.category,
			due: shownDue,
			overdue: task && sameDue(draft.due, initial.due) ? task.overdue : previewOverdue(due.due, localToday()),
			assignees: draft.assigneeIds.map((id) => ({
				accountId: id as never,
				displayName: draft.assigneeNames[id] ?? task?.assignees.find((a) => a.accountId === id)?.displayName ?? "",
			})),
			followUpOwners: task ? task.followUpOwners.filter((o) => draft.assigneeIds.includes(o.accountId)) : [],
			relation: draft.relation as TaskItem["relation"],
			...(invitee ? { invitee: { email: invitee.email } } : {}),
		};
		onCommit({ before: task, preview, send, draft: committed });
		return true;
	}

	return (
		<RecordDialog
			icon={task ? PencilEdit02Icon : Task01Icon}
			tone="green"
			title={task ? "Edit task" : "New task"}
			description={
				task
					? undefined
					: invitee
						? `A first task for ${invitee.email}. It becomes theirs when they join.`
						: "Say what needs doing. Everything else is optional."
			}
			action={task ? "Save changes" : "Add task"}
			problem={problem ?? undefined}
			conflict={
				<SaveConflict
					what={TASK}
					rows={merged.rows}
					asked={touched}
					focus={form.problem === "conflict"}
					onPick={(field, pick) => {
						merged.choose(field, pick);
						setProblem(null);
					}}
					onKeepSaved={onClose}
				/>
			}
			wait={wait}
			onClose={onClose}
			onSubmit={submit}
		>
			<Field label="Title" error={titleError}>
				<TitleField value={draft.title} maxLength={500} autoComplete="off" onValue={(title) => set({ title })} />
			</Field>
			<Field
				label="Description"
				optional
				hint="Simple formatting works: lists, **bold**, *italic* and links."
				error={descriptionError}
			>
				<Textarea value={draft.description} rows={3} onChange={(e) => set({ description: e.target.value })} />
			</Field>
			<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
				<Field label="Due">
					<Select
						value={draft.due.kind}
						onValueChange={(kind) => setDue({ kind: kind as DueDraft["kind"] })}
						options={(["undated", "local_date", "resolved_instant"] as const).map((k) => ({
							value: k,
							label: DUE_KIND_LABEL[k],
						}))}
					/>
				</Field>
				{draft.due.kind !== "undated" ? (
					<Field label="Day" error={dateError}>
						<Input type="date" value={draft.due.date} onChange={(e) => setDue({ date: e.target.value })} />
					</Field>
				) : null}
				{draft.due.kind === "resolved_instant" ? (
					<Field label="Time" hint="In the church’s time zone." error={timeError}>
						<Input type="time" value={draft.due.time} onChange={(e) => setDue({ time: e.target.value })} />
					</Field>
				) : null}
			</div>
			{fold && draft.due.kind === "resolved_instant" ? (
				<div ref={foldBox} className="flex flex-col gap-1 rounded-md bg-surface px-4 pt-3 pb-1">
					<p id="fold-question" className="text-sm font-medium text-ink">
						Which {timeText(draft.due.time)}?
					</p>
					<p className="text-sm text-text-2">
						The clocks go back that night, so {timeText(draft.due.time)} happens twice.
					</p>
					<RadioGroup
						aria-labelledby="fold-question"
						value={draft.due.offsetSeconds === undefined ? "" : String(draft.due.offsetSeconds)}
						onValueChange={(v) => {
							set({ due: { ...draft.due, offsetSeconds: Number(v) } });
						}}
					>
						{fold.map((c, i) => (
							<Radio
								key={c.offsetSeconds}
								value={String(c.offsetSeconds)}
								label={`${i === 0 ? "The first" : "The second"} ${timeText(draft.due.time)}`}
								description={`${i === 0 ? "Before" : "After"} the clocks go back (${offsetText(c.offsetSeconds)})`}
							/>
						))}
					</RadioGroup>
				</div>
			) : null}
			<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
				{invitee ? (
					<InviteeField email={invitee.email} />
				) : (
					<AssigneeField
						value={draft.assigneeIds}
						followUp={draft.category === "follow_up" && draft.relation?.kind === "person"}
						names={draft.assigneeNames}
						current={task?.assignees ?? []}
						owners={task?.followUpOwners ?? []}
						refused={draft.ineligible}
						viewer={viewer}
						replacesViewer={!task && !form.draft}
						onChange={(assigneeIds, assigneeNames) => set({ assigneeIds, assigneeNames })}
					/>
				)}
				<Field label="Priority">
					<Select
						value={draft.priority}
						onValueChange={(v) => set({ priority: v as Priority })}
						options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
					/>
				</Field>
				<Field label="Category" hint={managed ? "Set by the meeting that created this task." : undefined}>
					<Select
						value={draft.category}
						disabled={Boolean(managed)}
						onValueChange={(v) => set({ category: v as Category })}
						options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
					/>
				</Field>
			</div>
			<RelationField
				key={merged.rows.find((row) => row.field === "relation")?.pick}
				value={draft.relation}
				locked={Boolean(managed)}
				onChange={(relation) => set({ relation })}
			/>
		</RecordDialog>
	);
}

function InviteeField({ email }: { email: string }) {
	return (
		<Field
			label="Assigned to"
			hint="Waiting for them to join. Nobody else holds it until then."
			className="col-span-2 max-app-sm:col-span-1"
		>
			<p className="m-0 flex min-h-10 min-w-0 items-center rounded-md border border-line bg-surface px-3 text-md text-ink">
				<span className="min-w-0 break-all">{email}</span>
			</p>
		</Field>
	);
}

function AssigneeField({
	value,
	followUp,
	names,
	current,
	owners,
	refused,
	viewer,
	replacesViewer,
	onChange,
}: {
	value: string[];
	followUp: boolean;
	names: Record<string, string>;
	current: TaskItem["assignees"];
	refused?: string;
	owners: TaskItem["followUpOwners"];
	viewer: Viewer;
	replacesViewer: boolean;
	onChange: (ids: string[], names: Record<string, string>) => void;
}) {
	return (
		<Field
			label="Assigned to"
			hint={value.length === 0 ? "The task shows Needs owner until someone holds it." : undefined}
		>
			<AssigneePicker
				value={value}
				onChange={onChange}
				purpose={followUp ? "committed_follow_up" : "any"}
				held={heldAssignees(value, names, current, owners, refused)}
				viewerId={viewer.accountId}
				replaces={replacesViewer ? viewer.accountId : undefined}
			/>
		</Field>
	);
}

function RelationField({
	value,
	locked,
	onChange,
}: {
	value: Relation;
	locked: boolean;
	onChange: (v: Relation) => void;
}) {
	const [kind, setKind] = useState<RelationKind | "none">(value?.kind ?? "none");
	const [query, setQuery] = useState("");
	const [{ run: afterPause, cancel, cancelOnDetach }] = useState(() => createDebouncer(250));
	const read = useRead(kind === "none" || locked ? null : relations, kind === "none" ? "person" : kind, query);
	const found =
		read.value === undefined
			? ("loading" as const)
			: read.value.status === "ok"
				? read.value.value.items
				: ("failed" as const);
	if (locked)
		return (
			<Field label="Linked to" hint="Set by the meeting that created this task.">
				<Input value={value ? value.label : "Nothing"} readOnly disabled />
			</Field>
		);
	const choices = Array.isArray(found) ? found : [];
	const listed =
		value && value.kind === kind && !choices.some((c) => c.id === value.id) ? [value, ...choices] : choices;
	return (
		<div className="flex flex-col gap-3">
			<Field label="Linked to" optional>
				<Select
					value={kind}
					onValueChange={(k) => {
						if (k !== "none" && !locked) relations.prefetch(k as RelationKind, "");
						setKind(k as RelationKind | "none");
						cancel();
						setQuery("");
						if (k === "none" || k !== value?.kind) onChange(null);
					}}
					options={[
						{ value: "none", label: "Nothing" },
						{ value: "person", label: "A person" },
						{ value: "meeting", label: "A meeting" },
						{ value: "team", label: "A team" },
					]}
				/>
			</Field>
			{kind !== "none" ? (
				<div className="flex flex-col gap-2 rounded-md bg-surface p-3">
					<SearchInput
						key={kind}
						ref={cancelOnDetach}
						aria-label={`Search ${RELATION_PLURAL[kind]}`}
						placeholder={`Search ${RELATION_PLURAL[kind]}`}
						maxLength={200}
						onChange={(e) => {
							const text = e.target.value;
							if (text) return afterPause(() => setQuery(text));
							cancel();
							setQuery("");
						}}
					/>
					{found === "loading" && listed.length === 0 ? (
						<p className="flex items-center gap-2 px-1 py-2 text-sm text-text-3" role="status">
							<Spinner size={14} /> Looking for {RELATION_PLURAL[kind]}…
						</p>
					) : found === "failed" ? (
						<p className="px-1 py-2 text-sm text-magenta-600" role="alert">
							{loadProblem(read.value, `The ${RELATION_PLURAL[kind]} did not load. Change the search to try again.`)}
						</p>
					) : listed.length === 0 ? (
						<p className="px-1 py-2 text-sm text-text-3">No {RELATION_PLURAL[kind]} match.</p>
					) : (
						<RadioGroup
							aria-label={`Choose a ${kind}`}
							value={value?.kind === kind ? value.id : ""}
							onValueChange={(id) => {
								const hit = listed.find((c) => c.id === id);
								if (hit) onChange({ kind, id: hit.id, label: hit.label });
							}}
							className="max-h-[220px] gap-y-0 overflow-y-auto px-1"
						>
							{listed.map((c) => (
								<Radio key={c.id} value={c.id} label={c.label} />
							))}
						</RadioGroup>
					)}
				</div>
			) : null}
		</div>
	);
}
