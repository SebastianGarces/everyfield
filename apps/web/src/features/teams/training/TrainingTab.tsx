"use client";
import { dayText, lost } from "@everyfield/contracts/common";
import type { Outcome } from "@everyfield/contracts/common";

import {
	Add01Icon,
	BookOpen01Icon,
	Certificate01Icon,
	FileEditIcon,
	MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	EmptyState,
	IconButton,
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
	Spinner,
	StatePanel,
	toast,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { useState, useTransition } from "react";
import { localToday } from "../../../components/clock.ts";
import { createRead, useRead } from "../../../components/read.tsx";
import { NoticeInDialog, SaveNotice, useSaveIntent } from "../../../components/save/parts.tsx";
import {
	attestCompletion,
	attestService,
	correctProgram,
	createProgram,
	recompleteTraining,
	retireProgram,
	revokeCompletion,
	saveRoster,
} from "./actions.ts";
import { loadTraining } from "../fetch.ts";
import {
	AssignDialog,
	checkRoster,
	CompletionDialog,
	CorrectDialog,
	CreateDialog,
	RetireDialog,
	ServiceDialog,
} from "./dialogs.tsx";
import { PersonLookup } from "./PersonLookup.tsx";
import {
	applyCorrect,
	applyCreate,
	applyCredit,
	applyRetire,
	applyRoster,
	assignForm,
	canWriteProgram,
	correctForm,
	createForm,
	personForm,
	problemText,
	progressText,
	retireForm,
	serviceForm,
	toShown,
	type Flow,
	type ShownProgram,
	type Remaining,
} from "./model.ts";
import { loadProblem, failedIcon } from "../../../components/read-failed.ts";
import type { ReadFailure } from "../../../components/get-reads.ts";

type ShownRead = Outcome<{ programs: ShownProgram[]; remaining: Remaining }> | ReadFailure;

const loadShown = (teamId: string): Promise<ShownRead> =>
	loadTraining(teamId).then((result) =>
		result.status === "ok"
			? { status: "ok", value: { programs: toShown(result.value, teamId), remaining: result.value.remaining } }
			: result,
	);

export const trainings = createRead(loadShown, { failed: (): ShownRead => lost });

export function TrainingTab({
	teamId,
	teamName,
	people,
	canChange,
	admin,
}: {
	teamId: string;
	teamName: string;
	people: { id: string; name: string }[];
	canChange: boolean;
	admin: boolean;
}) {
	const lane = useSaveIntent<Flow>({ explain: problemText });
	const training = useRead(trainings, teamId);
	const [reloading, startReload] = useTransition();
	const [tick, setTick] = useState(0);
	const loaded = training.value;
	const programs = loaded?.status === "ok" ? loaded.value.programs : null;
	const pending = training.status !== "ready" || reloading;
	const busy = lane.wait !== null;

	const setPrograms = (change: (rows: ShownProgram[]) => ShownProgram[]) =>
		training.patch((current) =>
			current.status === "ok"
				? { status: "ok", value: { ...current.value, programs: change(current.value.programs) } }
				: current,
		);

	function reload() {
		if (busy || pending) return;
		const shown = programs !== null;
		startReload(async () => {
			const result = await loadShown(teamId).catch((): ShownRead => lost);
			if (result.status === "ok" || !shown) training.patch(() => result);
		});
	}

	function open(form: Flow) {
		if (form.kind === "assign") checkRoster(form, reload);
		lane.open(form);
	}

	function refused(code: string) {
		if (code === "conflict") reload();
	}

	function tell(tone: "success" | "info", message: string) {
		toast({ tone, message });
	}

	function submit(form: Flow) {
		if (busy) return;
		switch (form.kind) {
			case "create":
				void lane.save({
					what: "The program",
					done: "added",
					form,
					send: (key) =>
						createProgram(key, {
							name: form.name.trim(),
							required: form.required,
							teamId: form.churchwide && admin ? null : teamId,
						}),
					ok: (value) => {
						setPrograms((rows) => applyCreate(rows, value.program, teamId));
						tell("success", `Added ${value.program.name}.`);
					},
					refused,
				});
				return;
			case "correct":
				void lane.save({
					what: form.name.trim() || "The program",
					done: "corrected",
					form,
					send: (key) =>
						correctProgram(key, form.revision, {
							programId: form.programId,
							name: form.name.trim(),
							required: form.required,
							reason: form.reason.trim(),
						}),
					ok: (value) => {
						setPrograms((rows) => applyCorrect(rows, value, teamId));
						tell(
							value.outcome === "noop" ? "info" : "success",
							value.outcome === "noop"
								? "Those details already match. Nothing changed."
								: `Corrected. This is now version ${value.program.version}. Earlier completions stay on the version they earned.`,
						);
					},
					refused,
				});
				return;
			case "retire":
				void lane.save({
					what: form.programName,
					done: "retired",
					form,
					send: (key) => retireProgram(key, form.revision, { programId: form.programId }),
					ok: (value) => {
						setPrograms((rows) => applyRetire(rows, value));
						tell("success", `Retired ${form.programName}. Its history stays.`);
					},
					refused,
				});
				return;
			case "assign": {
				const { rosterDigest } = form;
				if (rosterDigest === null) return;
				void lane.save({
					what: `Who must finish ${form.programName}`,
					done: "saved",
					form,
					send: (key) =>
						saveRoster(key, form.revision, {
							programId: form.programId,
							personIds: form.personIds,
							rosterDigest,
						}),
					ok: (value) => {
						setPrograms((rows) => applyRoster(rows, value, form.names));
						tell(
							value.outcome === "noop" ? "info" : "success",
							value.outcome === "noop"
								? "The required list already matches. Nothing changed."
								: `Saved who must finish ${form.programName}.`,
						);
					},
					refused,
				});
				return;
			}
			case "complete":
			case "redo":
			case "revoke": {
				const { personId } = form;
				if (!personId) return;
				void lane.save({
					what: form.kind === "revoke" ? `The completion of ${form.programName}` : form.programName,
					done: form.kind === "revoke" ? "revoked" : "recorded",
					form,
					send: (key) =>
						form.kind === "revoke"
							? revokeCompletion(key, form.revision, { personId, programId: form.programId })
							: form.kind === "redo"
								? recompleteTraining(key, form.revision, {
										personId,
										programId: form.programId,
										earnedOn: form.earnedOn,
									})
								: attestCompletion(key, form.revision, {
										kind: "program",
										personId,
										programId: form.programId,
										earnedOn: form.earnedOn,
									}),
					ok: (value) => {
						setPrograms((rows) => applyCredit(rows, value));
						setTick((n) => n + 1);
						tell(value.outcome === "noop" ? "info" : "success", creditMessage(form, value.outcome));
					},
					refused,
				});
				return;
			}
			case "service": {
				const { personId } = form;
				if (!personId) return;
				void lane.save({
					what: "Attendance and serving",
					done: "recorded",
					form,
					send: (key) =>
						attestService(key, {
							personId,
							attendanceDays: Number(form.attendanceDays),
							volunteerDays: Number(form.volunteerDays),
						}),
					ok: (value) => {
						setTick((n) => n + 1);
						tell(
							"success",
							value.candidate
								? "Recorded. Both totals are at least 60 days. This can invite a leadership conversation. It does not change their stage."
								: "Recorded. This does not establish 60 days of attendance and serving.",
						);
					},
					refused,
				});
				return;
			}
		}
	}

	const editing = lane.editing;
	const rosterKnown =
		editing?.kind === "assign"
			? (programs?.find((program) => program.id === editing.programId)?.rosterKnown ?? false)
			: true;
	const staleCounts = programs?.some((program) => !program.countsKnown) ?? false;

	return (
		<div className="flex flex-col gap-5">
			<SaveNotice {...lane.noticeProps} dialogOpen={editing !== null} />
			<Card as="section" aria-labelledby="training-title">
				<CardHeader className="flex-wrap">
					<CardHeading>
						<CardTitle id="training-title">Training</CardTitle>
						<CardDescription>
							Record a completion, revoke it, or correct the program. A scheduled session does not finish training.
						</CardDescription>
					</CardHeading>
					{canChange ? (
						<div className="flex flex-wrap justify-end gap-2 max-app-sm:w-full">
							<Button
								variant="outline"
								icon={Certificate01Icon}
								disabled={busy}
								onClick={() => lane.open(serviceForm())}
							>
								Record attendance and serving
							</Button>
							<Button variant="primary" icon={Add01Icon} disabled={busy} onClick={() => lane.open(createForm())}>
								Add a program
							</Button>
						</div>
					) : null}
				</CardHeader>
				{lane.saving ? (
					<p role="status" className="mb-4 text-sm text-text-2">
						Saving…
					</p>
				) : null}
				{pending && programs ? (
					<p role="status" className="mb-4 flex items-center gap-2 text-sm text-text-3">
						<Spinner size={16} /> Loading finished counts…
					</p>
				) : null}
				{programs === null && pending ? (
					<p role="status" className="flex items-center gap-2 py-4 text-sm text-text-3">
						<Spinner size={16} /> Loading training…
					</p>
				) : programs === null ? (
					<StatePanel
						tone="error"
						title="Training did not load"
						icon={failedIcon(loaded)}
						headingLevel="h3"
						actions={
							<Button variant="secondary" onClick={reload} disabled={pending}>
								Try again
							</Button>
						}
					>
						{loaded?.status === "refused"
							? problemText(loaded.code)
							: loadProblem(loaded, `Nothing on ${teamName} was changed. Try again in a moment.`)}
					</StatePanel>
				) : programs.length === 0 ? (
					<EmptyState
						icon={BookOpen01Icon}
						title="No training programs yet"
						headingLevel="h3"
						action={
							canChange ? (
								<Button variant="primary" icon={Add01Icon} disabled={busy} onClick={() => lane.open(createForm())}>
									Add a program
								</Button>
							) : undefined
						}
					>
						A program is what people finish. Add one, then record the day you confirmed they finished.
					</EmptyState>
				) : (
					<>
						{staleCounts ? (
							<div className="mb-4">
								<Button variant="outline" onClick={reload} disabled={busy || pending}>
									Reload finished counts
								</Button>
							</div>
						) : null}
						<ul className="flex flex-col">
							{programs.map((program) => (
								<li key={program.id} className="border-t border-line py-6 first:border-t-0 first:pt-0">
									<ProgramRow
										program={program}
										teamId={teamId}
										canChange={canChange}
										admin={admin}
										busy={busy}
										onOpen={open}
									/>
								</li>
							))}
						</ul>
					</>
				)}
			</Card>
			<PersonLookup
				programs={programs ?? []}
				canRecordService={canChange}
				canWrite={(program) => canWriteProgram(program, teamId, canChange, admin)}
				busy={busy}
				tick={tick}
				onOpen={open}
			/>
			<NoticeInDialog {...lane.noticeProps}>
				<TrainingDialogs
					editing={editing}
					admin={admin}
					directory={people}
					rosterKnown={rosterKnown}
					problem={lane.problem}
					wait={lane.wait}
					onStale={reload}
					onClose={lane.close}
					onSubmit={submit}
				/>
			</NoticeInDialog>
		</div>
	);
}

function creditMessage(
	form: Extract<Flow, { kind: "complete" | "redo" | "revoke" }>,
	outcome: "changed" | "noop",
): string {
	if (form.kind === "revoke") {
		return outcome === "noop"
			? "There is no current completion to revoke."
			: "Revoked. The earlier completion stays in the history.";
	}
	if (outcome === "noop") return `Already recorded for this version of ${form.programName}.`;
	if (form.kind === "redo") return "Recorded again. The earlier completion stays in the history.";
	return `Recorded. ${form.personName} finished ${form.programName} on ${dayText(form.earnedOn)}.`;
}

function ProgramRow({
	program,
	teamId,
	canChange,
	admin,
	busy,
	onOpen,
}: {
	program: ShownProgram;
	teamId: string;
	canChange: boolean;
	admin: boolean;
	busy: boolean;
	onOpen: (form: Flow) => void;
}) {
	const writable = canWriteProgram(program, teamId, canChange, admin);
	return (
		<div className="flex flex-col gap-3">
			<div className="flex flex-col gap-2">
				<h3 className="font-title text-title-sm tracking-[-0.02em] text-ink text-pretty">{program.name}</h3>
				<div className="flex flex-wrap gap-2">
					<StatusBadge status={program.required ? "attention" : "unknown"} plain>
						{program.required ? "Required" : "Optional"}
					</StatusBadge>
					{program.teamId === null ? <StatusBadge status="measured">Every ministry</StatusBadge> : null}
					<StatusBadge status="unknown" plain>
						Version {program.version}
					</StatusBadge>
				</div>
				<p className="text-sm text-text-2">{progressText(program)}</p>
				{!writable && program.teamId === null ? (
					<p className="text-sm text-text-3">An Owner or Admin records this program.</p>
				) : null}
			</div>
			{writable ? (
				<div className="flex flex-wrap items-center gap-2">
					<Button
						variant="primary"
						disabled={busy}
						onClick={() => onOpen(personForm("complete", localToday(), program))}
					>
						Record completion
					</Button>
					<Button variant="danger" disabled={busy} onClick={() => onOpen(personForm("revoke", localToday(), program))}>
						Revoke completion
					</Button>
					<Button variant="outline" icon={FileEditIcon} disabled={busy} onClick={() => onOpen(correctForm(program))}>
						Correct program
					</Button>
					<Menu>
						<MenuTrigger asChild>
							<IconButton icon={MoreHorizontalIcon} label={`More actions for ${program.name}`} disabled={busy} />
						</MenuTrigger>
						<MenuContent>
							<MenuItem onSelect={() => onOpen(personForm("redo", localToday(), program))}>Record again</MenuItem>
							{program.required ? (
								<MenuItem onSelect={() => onOpen(assignForm(program))}>Choose who must finish</MenuItem>
							) : null}
							<MenuItem onSelect={() => onOpen(retireForm(program))}>Retire program</MenuItem>
						</MenuContent>
					</Menu>
				</div>
			) : null}
		</div>
	);
}

function TrainingDialogs({
	editing,
	admin,
	directory,
	rosterKnown,
	problem,
	wait,
	onStale,
	onClose,
	onSubmit,
}: {
	editing: Flow | null;
	admin: boolean;
	directory: { id: string; name: string }[];
	rosterKnown: boolean;
	problem?: string;
	wait: ReturnType<typeof useSaveIntent<Flow>>["wait"];
	onStale: () => void;
	onClose: () => void;
	onSubmit: (form: Flow) => void;
}) {
	if (!editing) return null;
	if (editing.kind === "create") {
		return (
			<CreateDialog form={editing} admin={admin} problem={problem} wait={wait} onClose={onClose} onSubmit={onSubmit} />
		);
	}
	if (editing.kind === "correct") {
		return <CorrectDialog form={editing} problem={problem} wait={wait} onClose={onClose} onSubmit={onSubmit} />;
	}
	if (editing.kind === "assign") {
		return (
			<AssignDialog
				form={editing}
				directory={directory}
				rosterKnown={rosterKnown}
				problem={problem}
				wait={wait}
				onStale={onStale}
				onClose={onClose}
				onSubmit={onSubmit}
			/>
		);
	}
	if (editing.kind === "retire") {
		return <RetireDialog form={editing} problem={problem} wait={wait} onClose={onClose} onSubmit={onSubmit} />;
	}
	if (editing.kind === "service") {
		return <ServiceDialog form={editing} problem={problem} wait={wait} onClose={onClose} onSubmit={onSubmit} />;
	}
	return <CompletionDialog form={editing} problem={problem} wait={wait} onClose={onClose} onSubmit={onSubmit} />;
}
