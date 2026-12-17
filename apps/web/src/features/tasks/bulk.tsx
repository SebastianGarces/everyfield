"use client";

import { counted } from "@everyfield/contracts/common";
import { Calendar03Icon, Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Checkbox,
	Field,
	IconButton,
	Input,
	Popover,
	PopoverContent,
	PopoverTrigger,
	Select,
	TextButton,
} from "@everyfield/ui/controls";
import { useId, useRef, useState, type FormEvent } from "react";
import type { Wait } from "../../components/save/model.ts";
import { bulkOutcomeText, type BulkActions, type BulkOutcome, type DueInput } from "./model.ts";

const onInk = "text-on-ink hover:bg-on-ink-soft focus-visible:outline-on-ink";

export function BulkBar({
	count,
	all,
	onAll,
	onClear,
	wait,
	actions,
	onKeepOpen,
	onComplete,
	onReschedule,
}: {
	count: number;
	actions: BulkActions;
	onKeepOpen: () => void;
	wait: Wait;
	all: boolean;
	onAll: () => void;
	onClear: () => void;
	onComplete: () => void;
	onReschedule: (due: DueInput) => void;
}) {
	const [open, setOpen] = useState(false);
	const hint = useId();
	const reasonId = useId();
	const mixed = actions.kind === "mixed";
	const reason = mixed
		? `${counted(actions.settled, "closed task is", "closed tasks are")} selected. Bulk changes apply to open tasks.`
		: actions.kind === "settled"
			? "Closed tasks reopen one at a time, from the task's menu or panel."
			: null;
	const why = wait ? hint : mixed ? reasonId : undefined;
	return (
		<div
			role="toolbar"
			aria-label="Selected tasks"
			className="mt-[20.25px] flex flex-wrap items-center gap-3 rounded-card bg-ink py-2 pr-2 pl-[18px] text-on-ink shadow-pop"
		>
			<label className="-m-3 grid size-11 flex-none place-items-center">
				<Checkbox
					aria-label="Select every task on this page"
					checked={all ? true : "indeterminate"}
					onCheckedChange={onAll}
					className="data-[state=checked]:bg-on-ink-soft data-[state=indeterminate]:bg-on-ink-soft"
				/>
			</label>
			<span className="flex flex-1 flex-col font-medium app-sm:min-w-32">
				<span className="font-medium" aria-live="polite">
					{count} selected
				</span>
				{wait ? (
					<span id={hint} className="text-xs">
						{wait === "saving" ? "Waiting for the last save." : "Check the last save first."}
					</span>
				) : null}
				{reason ? (
					<span id={reasonId} className="text-xs">
						{reason}
					</span>
				) : null}
			</span>
			{actions.kind !== "settled" ? (
				<div className="flex flex-wrap items-center gap-3 max-app-sm:order-last max-app-sm:grid max-app-sm:basis-full max-app-sm:grid-cols-2">
					{mixed ? (
						<Button variant="ghost" size="sm" className={`${onInk} max-app-sm:col-span-2`} onClick={onKeepOpen}>
							Keep only the open ones
						</Button>
					) : null}
					<Button
						variant="ghost"
						size="sm"
						icon={Tick02Icon}
						className={onInk}
						disabled={wait !== null || mixed}
						aria-describedby={why}
						onClick={onComplete}
					>
						Complete
					</Button>
					<Popover open={open} onOpenChange={setOpen}>
						<PopoverTrigger asChild>
							<Button
								variant="ghost"
								size="sm"
								icon={Calendar03Icon}
								className={onInk}
								disabled={wait !== null || mixed}
								aria-describedby={why}
							>
								Reschedule
							</Button>
						</PopoverTrigger>
						<PopoverContent label="Reschedule the selected tasks" align="end" side="top" className="w-[300px] p-4">
							<RescheduleForm
								count={count}
								onSubmit={(due) => {
									setOpen(false);
									onReschedule(due);
								}}
							/>
						</PopoverContent>
					</Popover>
				</div>
			) : null}
			<IconButton
				icon={Cancel01Icon}
				label="Clear the selection"
				size="sm"
				className="px-1.5 py-px shadow-none text-on-ink focus-visible:outline-on-ink app-lg:ml-[114px]"
				onClick={onClear}
			/>
		</div>
	);
}

function RescheduleForm({ count, onSubmit }: { count: number; onSubmit: (due: DueInput) => void }) {
	const [kind, setKind] = useState<"local_date" | "undated">("local_date");
	const [date, setDate] = useState("");
	const [touched, setTouched] = useState(false);
	const day = useRef<HTMLInputElement>(null);
	const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
	const submit = (e: FormEvent) => {
		e.preventDefault();
		setTouched(true);
		if (kind === "undated") return onSubmit({ kind: "undated" });
		if (!valid) return day.current?.focus();
		onSubmit({ kind: "local_date", date: date as never });
	};
	return (
		<form onSubmit={submit} noValidate className="flex flex-col gap-3">
			<Field label="New due date">
				<Select
					value={kind}
					onValueChange={(v) => setKind(v === "undated" ? "undated" : "local_date")}
					options={[
						{ value: "local_date", label: "Due on a day" },
						{ value: "undated", label: "No due date" },
					]}
				/>
			</Field>
			{kind === "local_date" ? (
				<Field label="Day" error={touched && !valid ? "Pick a day." : null}>
					<Input ref={day} type="date" value={date} autoFocus onChange={(e) => setDate(e.target.value)} />
				</Field>
			) : null}
			<p className="text-xs text-text-3">
				Closed tasks keep their due dates. To set a time of day, edit one task at a time.
			</p>
			<Button variant="primary" size="sm" type="submit">
				Reschedule {counted(count, "task")}
			</Button>
		</form>
	);
}

export type Report = {
	kind: "complete" | "reschedule";
	changed: number;
	unchanged: { id: string; title: string; outcome: BulkOutcome }[];
	remaining: number;
};

export function BulkReport({
	report,
	onOpen,
	onClose,
}: {
	report: Report;
	onOpen: (id: string) => void;
	onClose: () => void;
}) {
	const verb = report.kind === "complete" ? "Completed" : "Rescheduled";
	const total = report.changed + report.unchanged.length;
	return (
		<div role="status" className="mx-1.5 mb-2 flex flex-col gap-2 rounded-card bg-surface px-4 py-3">
			<div className="flex items-start gap-2">
				<p className="grow pt-1.5 font-medium text-ink">
					{verb} {report.changed} of {counted(total, "task")}.
					{report.remaining
						? ` ${report.remaining === 1 ? "The open one that did not change is" : `The ${report.remaining} open ones that did not change are`} still selected.`
						: ""}
				</p>
				<IconButton icon={Cancel01Icon} label="Close this report" size="sm" className="shadow-none" onClick={onClose} />
			</div>
			<ul className="flex flex-col">
				{report.unchanged.map((t) => (
					<li key={t.id} className="border-t border-line py-2 text-sm first:border-t-0">
						<TextButton
							onClick={() => onOpen(t.id)}
							underline="hover"
							className="inline-flex min-h-6 items-center text-ink wrap-anywhere"
						>
							{t.title}
						</TextButton>
						<span className="text-text-2"> · {bulkOutcomeText(t.outcome, report.kind)}</span>
					</li>
				))}
			</ul>
		</div>
	);
}
