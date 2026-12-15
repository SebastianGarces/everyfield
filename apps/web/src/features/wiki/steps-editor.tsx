"use client";

import { organizationStepKey, ownsStepKey, STEP_LIMITS, type ListedStep } from "@everyfield/contracts/tasks";
import { Button, Field, Input, Textarea, TextButton } from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import { useFocusRequest } from "@everyfield/ui/foundations";
import { useId, useReducer } from "react";

export type StepsView = {
	organizationId: string;
	organizationName: string;
	steps: ListedStep[];
	everyfield: ListedStep[];
	fresh: boolean;
	original?: boolean;
};

const EMPTY_TASK = "Add a task name, or remove this row.";
const ONE_LINE = "Keep this to one line.";

type Field = "task" | "reason";
type Row = { uid: string; step: ListedStep };
type Removed = { step: ListedStep; at: number };
type List = {
	rows: Row[];
	removed: Removed[];
	next: number;
	checked: boolean;
	focus: { uid: string; n: number; field: Field } | null;
};
type Change =
	| { type: "edit"; uid: string; step: ListedStep }
	| { type: "remove"; uid: string }
	| { type: "restore"; index: number }
	| { type: "add"; key: string }
	| { type: "check"; uid: string | null; field: Field };

const same = (a: ListedStep, b: ListedStep) =>
	a.title === b.title && a.reason === b.reason && a.subtasks.join("\n") === b.subtasks.join("\n");

function rowProblem(step: ListedStep): { task?: string; reason?: string } | null {
	const task = step.title.trim() ? undefined : EMPTY_TASK;
	const reason =
		/[\r\n]/.test(step.reason.trim()) || step.reason.trim().length > STEP_LIMITS.reason ? ONE_LINE : undefined;
	return task || reason ? { task, reason } : null;
}

function cleanStep(step: ListedStep): ListedStep {
	return {
		...step,
		title: step.title.trim(),
		reason: step.reason.trim(),
		subtasks: step.subtasks.map((t) => t.trim()).filter(Boolean),
	};
}

function seed(view: StepsView): List {
	const kept = new Set(view.steps.map((s) => s.key));
	return {
		rows: view.steps.map((step, n) => ({ uid: `step-${n}`, step })),
		removed: view.everyfield.flatMap((step, at) => (kept.has(step.key) ? [] : [{ step, at }])),
		next: view.steps.length,
		checked: false,
		focus: null,
	};
}

const focusOn = (list: List, uid: string, field: Field = "task") => ({ uid, n: (list.focus?.n ?? 0) + 1, field });

function edit(list: List, change: Change): List {
	if (change.type === "edit")
		return { ...list, rows: list.rows.map((r) => (r.uid === change.uid ? { ...r, step: change.step } : r)) };
	if (change.type === "remove") {
		const at = list.rows.findIndex((r) => r.uid === change.uid);
		const row = list.rows[at];
		if (!row) return list;
		return {
			...list,
			rows: list.rows.filter((r) => r.uid !== change.uid),
			removed: [...list.removed, { step: row.step, at }],
		};
	}
	if (change.type === "restore") {
		const back = list.removed[change.index];
		if (!back) return list;
		const uid = `step-${list.next}`;
		const rows = [...list.rows];
		rows.splice(Math.min(back.at, rows.length), 0, { uid, step: back.step });
		return {
			...list,
			rows,
			removed: list.removed.filter((_, n) => n !== change.index),
			next: list.next + 1,
			focus: focusOn(list, uid),
		};
	}
	if (change.type === "add") {
		const uid = `step-${list.next}`;
		const step = { key: change.key, title: "", description: "", reason: "", subtasks: [] };
		return { ...list, rows: [...list.rows, { uid, step }], next: list.next + 1, focus: focusOn(list, uid) };
	}
	return { ...list, checked: true, focus: change.uid ? focusOn(list, change.uid, change.field) : list.focus };
}

export function useStepList(view: StepsView) {
	const [list, change] = useReducer(edit, view, seed);
	return {
		list,
		change,
		steps: () => list.rows.map((r) => cleanStep(r.step)),
		check: () => {
			const bad = list.rows.find((r) => rowProblem(r.step));
			const field = bad && !rowProblem(bad.step)?.task ? "reason" : "task";
			change({ type: "check", uid: bad?.uid ?? null, field });
			return !bad;
		},
	};
}
type StepList = ReturnType<typeof useStepList>;

function tagOf(
	step: ListedStep,
	everyfield: ReadonlyMap<string, ListedStep>,
	organization: { id: string; name: string },
) {
	if (ownsStepKey(organization.id, step.key)) return { label: `Added by ${organization.name}`, tone: "green" } as const;
	const base = everyfield.get(step.key);
	if (base && !same(step, base)) return { label: "Reworded from Everyfield", tone: "amber", base } as const;
	return { label: "From Everyfield", tone: undefined } as const;
}

export function ReadOnlySteps({ view }: { view: StepsView }) {
	const state = useStepList(view);
	return (
		<div className="rounded-card bg-surface px-6 py-8 shadow-card max-app-sm:px-4 sm:px-11">
			<div className="mx-auto max-w-[700px]">
				<StepsEditor view={view} state={state} readOnly />
			</div>
		</div>
	);
}

export function StepsEditor({
	sidebar = false,
	view,
	state,
	readOnly = false,
	disabled = false,
}: {
	view: StepsView;
	state: StepList;
	sidebar?: boolean;
	readOnly?: boolean;
	disabled?: boolean;
}) {
	const headingId = useId();
	const { list, change } = state;
	const organizationId = view.organizationId;
	const organization = { id: organizationId, name: view.organizationName };
	const everyfield = new Map(view.everyfield.map((s) => [s.key, s]));
	const helper = readOnly
		? `Only ${view.organizationName}'s Owners and Admins can edit this list.`
		: view.original
			? "Add tasks that help your church plants put this article into practice. They'll choose what to add."
			: view.fresh && view.everyfield.length
				? "This starts as Everyfield's list. Reword, remove or add tasks for your church plants. They'll see your list when they read your version of this article, and they choose what to add."
				: view.fresh || (!view.everyfield.length && !list.rows.length)
					? "Everyfield doesn't suggest tasks for this article. Add your own if you'd like your church plants to have some."
					: null;
	const emptyLine =
		!list.rows.length && view.everyfield.length
			? "No suggested tasks. Church plants reading your version won't see a Suggested tasks section."
			: null;
	return (
		<section
			aria-labelledby={headingId}
			className={sidebar ? "flex flex-col gap-4" : "flex flex-col gap-5 border-t border-line pt-8"}
		>
			<div className="flex flex-col gap-2">
				<h2 id={headingId} className="font-title text-[22px] tracking-[-0.02em] text-ink">
					Suggested tasks
				</h2>
				{helper ? <p className="text-md text-text-2">{helper}</p> : null}
				{emptyLine && !readOnly ? (
					<p role="status" className="text-md font-medium text-ink">
						{emptyLine}
					</p>
				) : null}
			</div>
			{list.rows.length ? (
				<ol className="flex flex-col gap-4">
					{list.rows.map((row, index) => (
						<li key={row.uid}>
							<StepRow
								row={row}
								index={index}
								tag={tagOf(row.step, everyfield, organization)}
								problem={list.checked ? rowProblem(row.step) : null}
								focus={list.focus?.uid === row.uid ? list.focus : null}
								readOnly={readOnly}
								disabled={disabled}
								onChange={(step) => change({ type: "edit", uid: row.uid, step })}
								onRemove={() => change({ type: "remove", uid: row.uid })}
							/>
						</li>
					))}
				</ol>
			) : null}
			{readOnly ? null : (
				<div>
					<Button
						type="button"
						variant="outline"
						disabled={disabled || list.rows.length >= STEP_LIMITS.steps}
						onClick={() =>
							change({ type: "add", key: organizationStepKey(organizationId, crypto.randomUUID().slice(0, 8)) })
						}
					>
						Add a task
					</Button>
				</div>
			)}
			{!readOnly && list.removed.length ? (
				<div className="flex flex-col gap-2 rounded-card bg-surface-2 px-4 py-3">
					<p className="text-sm font-medium text-ink">Removed from your list ({list.removed.length})</p>
					<p className="text-sm text-text-2">Church plants that already added this keep their task.</p>
					<ul className="flex flex-col">
						{list.removed.map((r, n) => (
							<li
								key={`${r.step.key}-${n}`}
								className="flex items-center justify-between gap-3 border-t border-line py-2 first:border-t-0"
							>
								<span className="min-w-0 text-sm text-ink-2">{r.step.title || "Untitled task"}</span>
								<TextButton disabled={disabled} onClick={() => change({ type: "restore", index: n })}>
									Restore
								</TextButton>
							</li>
						))}
					</ul>
				</div>
			) : null}
		</section>
	);
}

function StepRow({
	row,
	index,
	tag,
	problem,
	focus,
	readOnly,
	disabled,
	onChange,
	onRemove,
}: {
	row: Row;
	index: number;
	tag: ReturnType<typeof tagOf>;
	problem: ReturnType<typeof rowProblem>;
	focus: { n: number; field: Field } | null;
	readOnly: boolean;
	disabled: boolean;
	onChange: (step: ListedStep) => void;
	onRemove: () => void;
}) {
	const focusRow = useFocusRequest<HTMLFieldSetElement>(
		focus?.n ?? 0,
		focus?.field === "reason" ? reasonField : taskField,
	);
	const step = row.step;
	const subtasks = step.subtasks.length < STEP_LIMITS.subtasks && !readOnly ? [...step.subtasks, ""] : step.subtasks;
	return (
		<fieldset
			ref={focusRow}
			className="flex min-w-0 flex-col gap-4 rounded-card border border-line px-4 py-4"
			disabled={disabled}
		>
			<legend className="sr-only">Task {index + 1}</legend>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Tag tone={tag.tone}>{tag.label}</Tag>
				{readOnly ? null : (
					<div className="flex flex-wrap items-center gap-3">
						{"base" in tag && tag.base ? (
							<TextButton onClick={() => onChange({ ...step, ...pick(tag.base) })}>
								{"Use Everyfield's wording"}
							</TextButton>
						) : null}
						<Button type="button" size="sm" variant="ghost" onClick={onRemove}>
							Remove
						</Button>
					</div>
				)}
			</div>
			<Field label="Task" error={problem?.task}>
				<Input
					data-field="task"
					value={step.title}
					maxLength={STEP_LIMITS.title}
					readOnly={readOnly}
					placeholder='Start with a verb, like "Book a planning call with your coach"'
					onChange={(event) => onChange({ ...step, title: event.target.value })}
				/>
			</Field>
			<Field label="Why it helps (one line)" error={problem?.reason}>
				<Textarea
					data-field="reason"
					value={step.reason}
					rows={2}
					readOnly={readOnly}
					placeholder="One line on why this matters now"
					onChange={(event) => onChange({ ...step, reason: event.target.value })}
				/>
			</Field>
			{subtasks.length ? (
				<div role="group" aria-labelledby={`${row.uid}-subtasks`} className="flex flex-col gap-1.5">
					<p id={`${row.uid}-subtasks`} className="text-sm font-medium text-ink-2">
						Subtasks <span className="font-normal text-text-3">(optional)</span>
					</p>
					<div className="flex flex-col gap-2">
						{subtasks.map((text, n) => (
							<Input
								key={n}
								aria-label={`Subtask ${n + 1}`}
								value={text}
								maxLength={STEP_LIMITS.title}
								readOnly={readOnly}
								placeholder="Add a subtask"
								onChange={(event) => {
									const next = [...step.subtasks];
									next[n] = event.target.value;
									onChange({ ...step, subtasks: next });
								}}
							/>
						))}
					</div>
				</div>
			) : null}
		</fieldset>
	);
}

const taskField = (row: HTMLFieldSetElement) => row.querySelector<HTMLElement>('[data-field="task"]');
const reasonField = (row: HTMLFieldSetElement) => row.querySelector<HTMLElement>('[data-field="reason"]');
const pick = (base: ListedStep) => ({ title: base.title, reason: base.reason, subtasks: [...base.subtasks] });
