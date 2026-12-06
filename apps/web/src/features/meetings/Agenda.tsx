"use client";

import { counted, durationText, localChurchClock, sectionStarts } from "@everyfield/contracts/common";

import {
	Add01Icon,
	ArrowDown01Icon,
	ArrowUp01Icon,
	Delete02Icon,
	Edit02Icon,
	Note01Icon,
	PrinterIcon,
	UserListIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardActions,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	EmptyState,
	IconButton,
	Input,
} from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";
import { startTransition, useState } from "react";
import type { Wait } from "../../components/save/model.ts";
import { conflictProblem, type ConflictField } from "../../components/save/conflict.ts";
import { NoticeInDialog, RecordDialog, SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import { useMergedDraft } from "../../components/save/useMergedDraft.ts";
import { SaveConflict } from "../../components/save/SaveConflict.tsx";
import { replaceAgenda } from "./actions.ts";
import { problemText, type AgendaSection, type Detail } from "./model.ts";
import type { Change } from "./page-state.ts";

export function AgendaCard({
	meeting,
	canWrite,
	printable,
	project,
	onSaved,
	onStale,
}: {
	meeting: Detail;
	canWrite: boolean;
	printable: boolean;
	project: (change: Change) => void;
	onSaved: (agenda: Detail["agenda"]) => void;
	onStale: () => Promise<{ meeting: Detail } | null>;
}) {
	const lane = useSaveIntent<AgendaEditing>({ explain: problemText });
	const latest = rowsOf(meeting);
	const edit = () => lane.wait === null && lane.open({ base: latest, rows: latest });
	function submit(rows: Row[], sections: AgendaSection[]) {
		startTransition(async () => {
			project({
				kind: "agenda",
				agenda: { ...meeting.agenda, sections, totalMinutes: sections.reduce((n, s) => n + s.minutes, 0) },
			});
			await lane.save({
				what: "The agenda",
				form: { base: latest, rows },
				send: (key) => replaceAgenda(key, meeting.revision, meeting.id, sections),
				ok: (value) => startTransition(() => onSaved(value.agenda)),
				refused: (code) => {
					if (code !== "conflict") return;
					lane.close();
					void onStale().then((now) =>
						lane.open({ base: latest, rows, problem: now ? "conflict" : "conflict_unloaded" }),
					);
				},
			});
		});
	}
	const { sections, totalMinutes } = meeting.agenda;
	const starts = sectionStarts(meeting.localTime, sections);
	return (
		<Card as="section" aria-labelledby="agenda-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="agenda-title">Agenda</CardTitle>
					<CardDescription>{sections.length ? durationText(totalMinutes) : "No sections yet"}</CardDescription>
				</CardHeading>
				{canWrite || printable ? (
					<CardActions>
						{printable ? (
							<>
								<Button asChild variant="secondary" size="sm">
									<a href={`/meetings/${meeting.id}/agenda`} target="_blank" rel="noopener noreferrer">
										<Icon icon={PrinterIcon} size={16} />
										Print agenda
									</a>
								</Button>
								<Button asChild variant="secondary" size="sm">
									<a href={`/meetings/${meeting.id}/sign-in`} target="_blank" rel="noopener noreferrer">
										<Icon icon={UserListIcon} size={16} />
										Print sign-in sheet
									</a>
								</Button>
							</>
						) : null}
						{canWrite ? (
							<IconButton
								icon={Edit02Icon}
								label="Edit agenda"
								size="sm"
								disabled={lane.wait !== null}
								onClick={edit}
							/>
						) : null}
					</CardActions>
				) : null}
			</CardHeader>
			<SaveNotice {...lane.noticeProps} dialogOpen={lane.editing !== null} />
			{sections.length === 0 ? (
				<EmptyState
					icon={Note01Icon}
					title="No agenda yet"
					headingLevel="h3"
					action={
						canWrite ? (
							<Button variant="secondary" size="sm" icon={Add01Icon} disabled={lane.wait !== null} onClick={edit}>
								Add sections
							</Button>
						) : null
					}
				>
					Plan the order and the time for each part.
				</EmptyState>
			) : (
				<ol className="flex flex-col gap-2.5">
					{sections.map((s, i) => {
						const start = starts[i];
						if (start === undefined) throw new Error(`Agenda section ${s.id} has no start time`);
						return (
							<li
								key={s.id}
								className="flex items-center gap-4 rounded-md bg-surface-raised px-4 py-3 shadow-[0_1px_2px_var(--ef-line)]"
							>
								<span className="w-[84px] flex-none text-sm whitespace-nowrap text-text-3 tabular-nums">
									{localChurchClock(meeting.localDate, start, meeting.zone)}
								</span>
								<span className="min-w-0 flex-1">
									<span className="block font-medium text-ink">{s.title}</span>
									<span className="block text-sm text-text-3">{s.minutes} min</span>
								</span>
							</li>
						);
					})}
				</ol>
			)}
			<NoticeInDialog {...lane.noticeProps}>
				{lane.editing ? (
					<AgendaForm
						editing={lane.editing}
						latest={latest}
						problem={lane.problem}
						wait={lane.wait}
						onClose={lane.close}
						onSubmit={submit}
					/>
				) : null}
			</NoticeInDialog>
		</Card>
	);
}

type Row = { id: string; title: string; minutes: string };
type AgendaEditing = { base: Row[]; rows: Row[]; problem?: string };
type AgendaDraft = { rows: Row[] };

const rowsOf = (m: Detail): Row[] =>
	m.agenda.sections.map((s) => ({ id: s.id, title: s.title, minutes: String(s.minutes) }));
const AGENDA = "this agenda";
const AGENDA_FIELDS: readonly ConflictField<AgendaDraft>[] = [
	{ key: "rows", label: "Sections", text: (d) => d.rows.map((r) => `${r.title} (${r.minutes} min)`).join("\n") },
];

function AgendaForm({
	editing,
	latest,
	problem,
	wait,
	onClose,
	onSubmit,
}: {
	editing: AgendaEditing;
	latest: Row[];
	problem: string | undefined;
	wait: Wait;
	onClose: () => void;
	onSubmit: (rows: Row[], sections: AgendaSection[]) => void;
}) {
	const merged = useMergedDraft({
		base: { rows: editing.base },
		latest: { rows: latest },
		start: { rows: editing.rows },
		fields: AGENDA_FIELDS,
	});
	const { rows } = merged.values;
	const setRows = (change: (all: Row[]) => Row[]) => merged.set({ rows: change(rows) });
	const conflicted = editing.problem === "conflict";
	const [touched, setTouched] = useState(false);
	const errorOf = (r: Row) => {
		const m = Number(r.minutes);
		if (r.title.trim() === "") return "Enter a title.";
		if (r.minutes.trim() === "" || !Number.isInteger(m) || m < 0 || m > 600) return "Enter 0 to 600 minutes.";
		return null;
	};
	const total = rows.reduce((sum, r) => sum + (Number.isInteger(Number(r.minutes)) ? Number(r.minutes) : 0), 0);
	const update = (i: number, patch: Partial<Row>) =>
		setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
	const move = (i: number, by: -1 | 1) =>
		setRows((all) => {
			const moved = all[i];
			const swapped = all[i + by];
			if (moved === undefined || swapped === undefined) return all;
			const next = [...all];
			next[i] = swapped;
			next[i + by] = moved;
			return next;
		});

	return (
		<RecordDialog
			icon={Note01Icon}
			tone="amber"
			size="lg"
			title="Edit agenda"
			description={`${counted(rows.length, "section")} · ${durationText(total)}`}
			action="Save agenda"
			problem={conflictProblem(merged, AGENDA, touched, conflicted, problem)}
			conflict={
				<SaveConflict
					what={AGENDA}
					rows={merged.rows}
					asked={touched}
					focus={conflicted}
					onPick={merged.choose}
					onKeepSaved={onClose}
				/>
			}
			wait={wait}
			onClose={onClose}
			onSubmit={() => {
				setTouched(true);
				if (rows.some(errorOf) || merged.unchosen) return false;
				onSubmit(
					rows,
					rows.map((r) => ({ id: r.id, title: r.title.trim(), minutes: Number(r.minutes) })),
				);
				return true;
			}}
		>
			{rows.length === 0 ? <p className="text-md text-text-3">No sections. Add the first one.</p> : null}
			<ol className="flex flex-col gap-2.5">
				{rows.map((r, i) => {
					const error = touched ? errorOf(r) : null;
					return (
						<li key={r.id} className="flex flex-col gap-1">
							<div className="flex items-center gap-2">
								<span className="w-6 flex-none text-right text-sm text-text-3 tabular-nums">{i + 1}</span>
								<div className="min-w-0 flex-1">
									<Input
										aria-label={`Section ${i + 1} title`}
										value={r.title}
										maxLength={120}
										invalid={Boolean(error && r.title.trim() === "")}
										onChange={(e) => update(i, { title: e.target.value })}
										autoComplete="off"
									/>
								</div>
								<div className="w-[104px] flex-none">
									<Input
										aria-label={`Section ${i + 1} minutes`}
										inputMode="numeric"
										value={r.minutes}
										maxLength={3}
										invalid={Boolean(error && r.title.trim() !== "")}
										onChange={(e) => update(i, { minutes: e.target.value })}
										trailing={<span className="text-sm text-text-3">min</span>}
									/>
								</div>
								<IconButton
									icon={ArrowUp01Icon}
									label={`Move section ${i + 1} up`}
									size="sm"
									disabled={i === 0}
									onClick={() => move(i, -1)}
								/>
								<IconButton
									icon={ArrowDown01Icon}
									label={`Move section ${i + 1} down`}
									size="sm"
									disabled={i === rows.length - 1}
									onClick={() => move(i, 1)}
								/>
								<IconButton
									icon={Delete02Icon}
									label={`Remove section ${i + 1}`}
									size="sm"
									onClick={() => setRows((all) => all.filter((_, j) => j !== i))}
								/>
							</div>
							{error ? <p className="pl-8 text-xs font-medium text-magenta-600">{error}</p> : null}
						</li>
					);
				})}
			</ol>
			<Button
				variant="ghost"
				size="sm"
				icon={Add01Icon}
				className="self-start"
				disabled={rows.length >= 40}
				onClick={() => setRows((all) => [...all, { id: crypto.randomUUID(), title: "", minutes: "10" }])}
			>
				Add section
			</Button>
		</RecordDialog>
	);
}
