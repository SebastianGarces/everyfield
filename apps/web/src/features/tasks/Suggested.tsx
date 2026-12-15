"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Checkbox,
	IntentLink,
	Menu,
	MenuContent,
	MenuRadioGroup,
	MenuRadioItem,
	MenuTrigger,
	TextButton,
	toast,
} from "@everyfield/ui/controls";
import { lost } from "@everyfield/contracts/common";
import { Icon } from "@everyfield/ui/foundations";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { createRead, useRead } from "../../components/read.tsx";
import { addSuggestedSteps } from "./actions.ts";
import { assigneeOptions } from "./fetch.ts";
import { type Outcome, type StepState, type StepsAdded, type SuggestedStep, type Suggestions } from "./model.ts";

const NOTE = {
	admin:
		"Ways to put this article into practice. Add the ones that fit your church plant. Each one becomes a regular task you can change or delete.",
	member: "Your church plant's Owners and Admins can add these to your church plant's tasks.",
	organization:
		"Church plants reading this version can add these to their own tasks. You can't add tasks to a church plant's list.",
	discovery: "You can add these once you start your church plant.",
} as const;
const FAILED = "Couldn't add that. Try again.";
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
const taskHref = (taskId: string) => `/tasks?task=${encodeURIComponent(taskId)}`;
const seats = createRead(() => assigneeOptions("any"), {
	failed: () => lost,
	fresh: Infinity,
});

type Assignee = { accountId: string; name: string };
type Admin = Extract<Suggestions["viewer"], { kind: "admin" }>;

export function SuggestedTasks({ data }: { data: Suggestions }) {
	const headingId = useId();
	const viewer = data.viewer;
	return (
		<section
			aria-labelledby={headingId}
			data-suggested-tasks={viewer.kind === "admin" ? "addable" : undefined}
			className="mx-auto mt-10 max-w-[700px] border-t border-line pt-8"
		>
			<h2 id={headingId} className="font-title text-[22px] tracking-[-0.02em] text-ink">
				Suggested tasks
			</h2>
			<p className="mt-1 text-sm text-text-3">
				Suggested by {data.source.kind === "organization" ? data.source.name : "Everyfield"}
			</p>
			<p className="mt-3 text-md text-text-2">{NOTE[viewer.kind]}</p>
			{viewer.kind === "admin" ? (
				<AdminSteps data={data} viewer={viewer} />
			) : (
				<ul className="mt-4 flex flex-col">
					{data.steps.map((s) => (
						<li key={s.key} className="border-t border-line py-3 first:border-t-0">
							<p className="font-medium text-ink">
								<StepLine step={s} />
							</p>
							<Subtasks step={s} />
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

function AdminSteps({ data, viewer }: { data: Suggestions; viewer: Admin }) {
	const steps = data.steps;
	const from =
		data.source.kind === "organization"
			? { organizationId: data.source.organizationId, articleId: data.articleId }
			: null;
	const router = useRouter();
	const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
	const [assignee, setAssignee] = useState<Assignee | null>(null);
	const [added, setAdded] = useState<Readonly<Record<string, StepState>>>({});
	const [busy, setBusy] = useState<string | null>(null);
	const intent = useRef<{ signature: string; key: string } | null>(null);
	const states = new Map(viewer.states.map((s) => [s.key, s]));
	const stateOf = (key: string) => added[key] ?? states.get(key) ?? null;
	const open = steps.filter((s) => !stateOf(s.key));
	const ticked = open.filter((s) => selected.has(s.key));

	async function add(keys: string[], busyKey: string) {
		const who = assignee?.accountId ?? viewer.accountId;
		const signature = `${who}:${keys.join(",")}`;
		if (intent.current?.signature !== signature) intent.current = { signature, key: crypto.randomUUID() };
		setBusy(busyKey);
		const r = await addSuggestedSteps(intent.current.key, {
			stepKeys: keys,
			assigneeId: who,
			...(from ? { from } : {}),
		}).catch((): Outcome<StepsAdded> => lost);
		setBusy(null);
		if (r.status === "lost") return void toast({ tone: "error", message: FAILED });
		intent.current = null;
		if (r.status !== "ok") {
			setAssignee(null);
			void seats.refresh();
			router.refresh();
			return void toast({ tone: "error", message: FAILED });
		}
		const done = r.value;
		setAdded((a) => ({
			...a,
			...Object.fromEntries(done.added.map((x) => [x.stepKey, { key: x.stepKey, taskId: x.task.id, done: false }])),
		}));
		setSelected((s) => new Set([...s].filter((k) => !keys.includes(k))));
		if (done.skipped.length) router.refresh();
		const first = done.added[0];
		if (!first) return;
		const own = done.assignee.accountId === viewer.accountId;
		toast(
			done.added.length > 1
				? {
						tone: "success",
						message: `Added ${done.added.length} tasks.`,
						action: { label: "View in Tasks", onSelect: () => router.push("/tasks") },
					}
				: {
						tone: "success",
						message: own ? "Added to your tasks." : `Added to ${firstName(done.assignee.displayName)}'s tasks.`,
						action: { label: "View", onSelect: () => router.push(taskHref(first.task.id)) },
					},
		);
	}

	const toggle = (key: string) =>
		setSelected((s) => {
			const n = new Set(s);
			if (!n.delete(key)) n.add(key);
			return n;
		});
	return (
		<>
			{open.length === 0 ? (
				<p role="status" className="mt-3 text-md font-medium text-ink">
					Everything here is in your tasks.
				</p>
			) : null}
			<ul className="mt-4 flex flex-col">
				{steps.map((s) => {
					const state = stateOf(s.key);
					return (
						<li
							key={s.key}
							className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-t border-line first:border-t-0 max-app-sm:grid-cols-1"
						>
							<div className="min-w-0">
								<Checkbox
									checked={!state && selected.has(s.key)}
									disabled={Boolean(state) || busy !== null}
									onCheckedChange={() => toggle(s.key)}
									label={<StepLine step={s} />}
									className="pb-1"
								/>
								<div className="pb-3 pl-8">
									<Subtasks step={s} />
								</div>
							</div>
							<div className="flex items-center gap-3 py-3 max-app-sm:pt-0 max-app-sm:pl-8">
								{state ? (
									<>
										<span className="text-sm font-medium text-text-2">{state.done ? "Done" : "In your tasks"}</span>
										<IntentLink
											href={taskHref(state.taskId)}
											className="text-sm text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]"
										>
											View task
										</IntentLink>
									</>
								) : (
									<Button
										size="sm"
										variant="secondary"
										loading={busy === s.key}
										disabled={busy !== null && busy !== s.key}
										onClick={() => void add([s.key], s.key)}
									>
										Add to my tasks
									</Button>
								)}
							</div>
						</li>
					);
				})}
			</ul>
			{open.length ? (
				<div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card bg-surface-2 px-4 py-3">
					<AssignTo viewerId={viewer.accountId} value={assignee} onChange={setAssignee} disabled={busy !== null} />
					{ticked.length ? (
						<span className="flex flex-wrap items-center gap-x-3 gap-y-2">
							<span className="text-sm text-text-2" role="status">
								{ticked.length} selected
							</span>
							<span aria-hidden="true" className="text-text-3">
								·
							</span>
							<Button
								size="sm"
								variant="primary"
								loading={busy === "bulk"}
								disabled={busy !== null && busy !== "bulk"}
								onClick={() =>
									void add(
										ticked.map((s) => s.key),
										"bulk",
									)
								}
							>
								Add selected
							</Button>
							<span aria-hidden="true" className="text-text-3">
								·
							</span>
							<TextButton disabled={busy !== null} onClick={() => setSelected(new Set())}>
								Clear
							</TextButton>
						</span>
					) : null}
				</div>
			) : null}
		</>
	);
}

function StepLine({ step }: { step: SuggestedStep }) {
	return (
		<>
			{step.title}
			<span className="font-normal text-text-2"> · {step.reason}</span>
		</>
	);
}

function Subtasks({ step }: { step: SuggestedStep }) {
	const [shown, setShown] = useState(false);
	const listId = useId();
	if (!step.subtasks.length) return null;
	return (
		<div>
			<TextButton aria-expanded={shown} aria-controls={listId} onClick={() => setShown((v) => !v)}>
				{shown ? "Hide subtasks" : "Show subtasks"}
			</TextButton>
			{shown ? (
				<ul id={listId} className="mt-1.5 flex list-disc flex-col gap-1 pl-5 text-sm text-text-2 marker:text-text-3">
					{step.subtasks.map((t) => (
						<li key={t}>{t} (added with this task)</li>
					))}
				</ul>
			) : null}
		</div>
	);
}

function AssignTo({
	viewerId,
	value,
	onChange,
	disabled,
}: {
	viewerId: string;
	value: Assignee | null;
	onChange: (next: Assignee | null) => void;
	disabled: boolean;
}) {
	const read = useRead(seats);
	const people = read.value?.status === "ok" ? read.value.value.items : [];
	const others = people.filter((p) => p.accountId !== viewerId);
	return (
		<Menu>
			<MenuTrigger asChild disabled={disabled}>
				<Button size="sm" variant="ghost" className="gap-1.5">
					Assign to: {value ? value.name : "Me"}
					<Icon icon={ArrowDown01Icon} size={16} className="text-text-3" />
				</Button>
			</MenuTrigger>
			<MenuContent>
				<MenuRadioGroup
					value={value?.accountId ?? viewerId}
					onValueChange={(id) => {
						const person = others.find((p) => p.accountId === id);
						onChange(person ? { accountId: person.accountId, name: person.displayName } : null);
					}}
				>
					<MenuRadioItem value={viewerId}>Me</MenuRadioItem>
					{others.map((p) => (
						<MenuRadioItem key={p.accountId} value={p.accountId}>
							{p.displayName}
						</MenuRadioItem>
					))}
				</MenuRadioGroup>
				{read.value && read.value.status !== "ok" ? (
					<p className="px-2.5 py-2 text-sm text-text-2">The list of people did not load.</p>
				) : null}
			</MenuContent>
		</Menu>
	);
}
