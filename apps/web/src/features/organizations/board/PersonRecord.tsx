"use client";

import type { PipelineChoices, PipelinePersonRecord } from "@everyfield/contracts/organizations";
import { avatarRoute } from "@everyfield/contracts/settings";
import { ArrowRight02Icon, Edit02Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardBody,
	CardHeader,
	CardTitle,
	ConfirmDialog,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	InlineAlert,
	Input,
	PageHeader,
	Select,
	Textarea,
} from "@everyfield/ui/controls";
import { Avatar } from "@everyfield/ui/display";
import { useActionState, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { addNote, editNote, movePerson, recordAssessment, removeNote, restorePerson, retirePerson } from "./actions";
import { readPerson } from "./fetch.ts";
import { ConversationsCard } from "./Conversations";
import { dayText, lost } from "@everyfield/contracts/common";
import { changedText, PIPELINE_PATH, refusalText } from "./model";
import { PersonDialog } from "./PersonDialog";
import { RemoveDialog } from "../data/RemoveDialog";
import { ResidencyLink } from "./ResidencyLink";
import { NoteReviews, SendForReviewDialog } from "./SendForReview";
import { UnmergeReview, type MergeEntry } from "./UnmergeReview";

type Record = PipelinePersonRecord;
type Answer = Awaited<ReturnType<typeof movePerson>>;
type Failure = Exclude<Answer, { status: "ok" }>;

export function PersonRecord({
	initial,
	stages,
	staff,
	organization,
}: {
	initial: Record;
	stages: PipelineChoices["stages"];
	staff: PipelineChoices["staff"];
	organization: string;
}) {
	const [local, setLocal] = useState<{ from: Record; value: Record } | null>(null);
	const record = local?.from === initial ? local.value : initial;
	const [dialog, setDialog] = useState<"edit" | "move" | "assessment" | "retire" | "restore" | "remove" | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [unmerging, setUnmerging] = useState<MergeEntry | null>(null);
	const admin = record.audience === "administrator";

	async function latest() {
		const answer = await readPerson(record.personId).catch(() => null);
		if (answer?.status !== "ok") return null;
		setLocal({ from: initial, value: answer.value });
		return answer.value;
	}
	async function reread() {
		await latest();
	}
	async function change(run: () => Promise<Answer | Failure>): Promise<string | null> {
		const answer = await run().catch((): Failure => lost);
		if (answer.status === "refused" && answer.refusal.code === "conflict") {
			const now = await latest();
			if (now) return changedText(now.name, now.stage.label);
		}
		if (answer.status !== "ok") return refusalText(answer);
		setDialog(null);
		await reread();
		return null;
	}

	return (
		<div className="flex flex-col gap-5">
			<PageHeader
				breadcrumb={[{ label: "Pipeline", href: PIPELINE_PATH }, { label: record.name }]}
				title={record.name}
				subtitle={record.retired ? `Retired · was at ${record.stage.label}` : record.stage.label}
				actions={
					admin ? (
						record.retired ? (
							<Button variant="primary" onClick={() => setDialog("restore")}>
								Restore
							</Button>
						) : (
							<>
								<Button variant="secondary" icon={Edit02Icon} onClick={() => setDialog("edit")}>
									Edit
								</Button>
								<Button variant="primary" icon={ArrowRight02Icon} onClick={() => setDialog("move")}>
									Move stage
								</Button>
							</>
						)
					) : null
				}
			/>
			<InlineAlert live="polite">{notice}</InlineAlert>
			<div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-5 max-app-md:grid-cols-1">
				<div className="flex flex-col gap-5">
					<Card>
						<CardHeader>
							<CardTitle>Details</CardTitle>
						</CardHeader>
						<CardBody>
							<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
								<Detail term="Stage">{record.stage.label}</Detail>
								<Detail term="Email">{record.email ?? "None"}</Detail>
								<Detail term="Responsible staff">{record.responsible?.name ?? "No one"}</Detail>
							</dl>
							<p className="mt-4 text-sm text-ink">
								{record.assessment
									? `Outside assessment: ${dayText(record.assessment.on)}, ${record.assessment.by}`
									: "No outside assessment recorded"}
							</p>
							{admin ? (
								<div className="mt-4 flex flex-wrap gap-2">
									{record.retired ? null : (
										<>
											<Button variant="secondary" size="sm" onClick={() => setDialog("assessment")}>
												Record outside assessment
											</Button>
											<Button variant="ghost" size="sm" onClick={() => setDialog("retire")}>
												Retire
											</Button>
										</>
									)}
									<Button variant="ghost" size="sm" className="text-magenta-600" onClick={() => setDialog("remove")}>
										Remove on request
									</Button>
								</div>
							) : null}
						</CardBody>
					</Card>
					<ResidencyLink record={record} onChanged={reread} />
					<History record={record} onReview={admin ? setUnmerging : null} />
				</div>
				<div className="flex flex-col gap-5">
					<ConversationsCard record={record} onChanged={reread} />
					<Notes record={record} staff={staff} onChanged={reread} />
				</div>
			</div>

			{admin && unmerging ? (
				<UnmergeReview
					entry={unmerging}
					survivor={record.name}
					onClose={() => setUnmerging(null)}
					onUnmerged={reread}
				/>
			) : null}
			{admin ? (
				<>
					<PersonDialog
						open={dialog === "edit"}
						onOpenChange={(open) => setDialog(open ? "edit" : null)}
						staff={staff}
						stages={stages}
						editing={{
							personId: record.personId,
							revision: record.revision,
							name: record.name,
							email: record.email,
							responsibleSeatId: record.responsible?.seatId ?? null,
							stageId: record.stage.id,
						}}
						onSaved={() => {
							setDialog(null);
							void reread();
						}}
					/>
					<MoveDialog
						open={dialog === "move"}
						onOpenChange={(open) => setDialog(open ? "move" : null)}
						record={record}
						stages={stages}
						onSubmit={(stageId, reason) =>
							change(() =>
								movePerson({ personId: record.personId, expectedRevision: record.revision, stageId, reason }),
							)
						}
					/>
					<AssessmentDialog
						open={dialog === "assessment"}
						onOpenChange={(open) => setDialog(open ? "assessment" : null)}
						asOf={record.asOf}
						onSubmit={(assessedOn, assessor) =>
							change(() =>
								recordAssessment({
									personId: record.personId,
									expectedRevision: record.revision,
									assessedOn,
									assessor,
								}),
							)
						}
					/>
					<RemoveDialog
						open={dialog === "remove"}
						onOpenChange={(open) => setDialog(open ? "remove" : null)}
						person={{ personId: record.personId, revision: record.revision, name: record.name }}
						organization={organization}
					/>
					<ConfirmDialog
						open={dialog === "retire" || dialog === "restore"}
						onOpenChange={(open) => (open ? null : setDialog(null))}
						title={dialog === "restore" ? `Restore ${record.name}?` : `Retire ${record.name}?`}
						description={
							dialog === "restore"
								? `${record.name} goes back to ${record.stage.label} on the board.`
								: `${record.name} leaves the board, the stage counts and the staff pickers. Their history stays, and you can restore them from Retired.`
						}
						confirmLabel={dialog === "restore" ? "Restore" : "Retire"}
						onConfirm={async () => {
							const run = dialog === "restore" ? restorePerson : retirePerson;
							const problem = await change(() => run({ personId: record.personId, expectedRevision: record.revision }));
							setNotice(problem);
						}}
					/>
				</>
			) : null}
		</div>
	);
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
	return (
		<>
			<dt className="text-text-2">{term}</dt>
			<dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
		</>
	);
}

function historyTitle(h: Record["history"][number]) {
	switch (h.kind) {
		case "placed":
			return `Added to ${h.to}`;
		case "imported":
			return `Imported into ${h.to}`;
		case "moved":
			return `Moved from ${h.from} to ${h.to}`;
		case "assessment":
			return "Outside assessment recorded";
		case "retired":
			return "Retired";
		case "restored":
			return "Restored";
		case "review_sent":
			return `Answers sent for review to ${h.reviewer ?? "former staff"} by ${h.actor ?? "former staff"}`;
		case "review_withdrawn":
			return `Review withdrawn by ${h.actor ?? "former staff"}`;
		case "edited":
			return "Details edited";
		case "residency_invited":
			return "Invited to link their Everyfield account";
		case "residency_revoked":
			return "Invitation to link their account revoked";
		case "residency_linked":
			return "Linked their Everyfield account";
		case "residency_left":
			return "Left the residency";
		case "merged":
			return `Merged ${h.merged} into this record`;
		case "unmerged":
			return "Merge undone";
	}
}

function History({ record, onReview }: { record: Record; onReview: ((entry: MergeEntry) => void) | null }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>History</CardTitle>
			</CardHeader>
			<CardBody>
				<ol className="flex flex-col gap-3.5">
					{record.history.map((h) => (
						<li key={h.id} className="flex flex-col gap-0.5 text-sm">
							<span className="font-medium text-ink">{historyTitle(h)}</span>
							<span className="text-text-2">
								{h.kind === "review_sent" || h.kind === "review_withdrawn"
									? dayText(h.on)
									: [h.actor ?? "Former staff", dayText(h.on)].join(" · ")}
							</span>
							{h.kind === "moved" ? <span className="text-ink-2">Reason: {h.reason}</span> : null}
							{h.kind === "unmerged" ? (
								<span className="text-ink-2">{h.merged} is back as their own record.</span>
							) : null}
							{h.kind === "merged" && !h.undone && onReview ? (
								<Button
									variant="secondary"
									size="sm"
									className="mt-1 self-start"
									onClick={() => onReview({ mergeId: h.mergeId, merged: h.merged, on: h.on })}
								>
									Review Unmerge
								</Button>
							) : null}
						</li>
					))}
				</ol>
			</CardBody>
		</Card>
	);
}

function MoveDialog({
	open,
	onOpenChange,
	...form
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	record: Record;
	stages: PipelineChoices["stages"];
	onSubmit: (stageId: string, reason: string) => Promise<string | null>;
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="sm">{open ? <MoveForm {...form} /> : null}</DialogContent>
		</Dialog>
	);
}

type MoveState = { error: string | null; problem: string | null; stageId: string; reason: string };

function MoveForm({
	record,
	stages,
	onSubmit,
}: {
	record: Record;
	stages: PipelineChoices["stages"];
	onSubmit: (stageId: string, reason: string) => Promise<string | null>;
}) {
	const choices = stages.filter((s) => s.id !== record.stage.id);
	const [state, move, saving] = useActionState(
		async (_: MoveState, form: FormData): Promise<MoveState> => {
			const stageId = String(form.get("stageId") ?? "");
			const typed = String(form.get("reason") ?? "");
			if (!typed.trim()) return { error: "Give a reason for this move.", problem: null, stageId, reason: typed };
			const problem = await onSubmit(stageId, typed.trim());
			return { error: null, problem, stageId, reason: problem ? typed : "" };
		},
		{ error: null, problem: null, stageId: choices[0]?.id ?? "", reason: "" },
	);
	return (
		<form action={move} noValidate className="contents">
			<DialogHeader title={`Move ${record.name}`} description={`Now at ${record.stage.label}.`} />
			<DialogBody className="flex flex-col gap-4">
				<Field label="Move to">
					<Select
						name="stageId"
						defaultValue={state.stageId}
						options={choices.map((s) => ({ value: s.id, label: s.label }))}
					/>
				</Field>
				<Field
					label="Reason"
					error={saving ? undefined : (state.error ?? undefined)}
					hint="Staff with access to this record see it in the history."
				>
					<Textarea name="reason" defaultValue={state.reason} rows={3} maxLength={1000} />
				</Field>
				<InlineAlert live="polite">{state.problem}</InlineAlert>
			</DialogBody>
			<DialogFooter>
				<Button type="submit" variant="primary" loading={saving}>
					Move
				</Button>
			</DialogFooter>
		</form>
	);
}

type AssessmentState = { errors: { on?: string; by?: string }; problem: string | null };

function AssessmentDialog({
	open,
	onOpenChange,
	asOf,
	onSubmit,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	asOf: string;
	onSubmit: (on: string, by: string) => Promise<string | null>;
}) {
	const [on, setOn] = useState("");
	const [by, setBy] = useState("");
	const [state, submit, saving] = useActionState(
		async (last: AssessmentState): Promise<AssessmentState> => {
			const errors = {
				on: !on ? "Enter the date." : on > asOf ? "The date can’t be after today." : undefined,
				by: by.trim() ? undefined : "Enter who ran it.",
			};
			if (errors.on || errors.by) return { errors, problem: last.problem };
			return { errors, problem: await onSubmit(on, by.trim()) };
		},
		{ errors: {}, problem: null },
	);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="sm">
				<form action={submit} noValidate className="contents">
					<DialogHeader
						title="Record an outside assessment"
						description="Record that it happened, when, and who ran it. Everyfield doesn’t keep results, scores or ratings."
					/>
					<DialogBody className="flex flex-col gap-4">
						<Field label="Date" error={state.errors.on}>
							<Input type="date" value={on} max={asOf} onChange={(e) => setOn(e.target.value)} />
						</Field>
						<Field label="Who ran it" error={state.errors.by} hint="For example, Send Network assessment retreat.">
							<Input value={by} onChange={(e) => setBy(e.target.value)} maxLength={200} />
						</Field>
						<InlineAlert live="polite">{state.problem}</InlineAlert>
					</DialogBody>
					<DialogFooter>
						<Button type="submit" variant="primary" loading={saving}>
							Save
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function Notes({
	record,
	staff,
	onChanged,
}: {
	record: Record;
	staff: PipelineChoices["staff"];
	onChanged: () => Promise<void>;
}) {
	const canWrite = !record.retired;
	const [draft, setDraft] = useState("");
	const [noteId, setNoteId] = useState(() => crypto.randomUUID());
	const [problem, setProblem] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	async function add(event: FormEvent) {
		event.preventDefault();
		if (!draft.trim()) return;
		setSaving(true);
		const answer = await addNote({ personId: record.personId, noteId, body: draft.trim() }).catch((): Failure => lost);
		setSaving(false);
		if (answer.status !== "ok") {
			setProblem(refusalText(answer));
			return;
		}
		setProblem(null);
		setDraft("");
		setNoteId(crypto.randomUUID());
		await onChanged();
	}
	return (
		<Card>
			<CardHeader>
				<CardTitle>Notes</CardTitle>
			</CardHeader>
			<CardBody className="flex flex-col gap-4">
				<p className="text-sm text-text-2">
					Only Owners, Admins and {record.name}’s responsible staff can read these notes. They never go to Evry.
				</p>
				{canWrite ? (
					<form onSubmit={add} className="flex flex-col gap-2">
						<Field label="Add a note">
							<Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={5000} />
						</Field>
						<InlineAlert live="polite">{problem}</InlineAlert>
						<Button
							type="submit"
							variant="secondary"
							size="sm"
							loading={saving}
							disabled={!draft.trim()}
							className="self-end"
						>
							Add note
						</Button>
					</form>
				) : null}
				{record.notes.length ? (
					<ul className="flex flex-col gap-3">
						{record.notes.map((n) => (
							<li key={n.id}>
								{n.state === "removed" ? (
									<p className="flex items-center gap-2 rounded-md bg-surface-2 px-3 py-2.5 text-sm text-text-2">
										<NoteAuthorAvatar note={n} />
										<span className="min-w-0">
											Note removed by {n.author ?? "former staff"}, {dayText(n.removedOn)}
										</span>
									</p>
								) : (
									<NoteItem
										note={n}
										editable={canWrite && n.mine}
										review={record.audience === "administrator" && canWrite ? { person: record.name, staff } : null}
										canWithdraw={record.audience === "administrator"}
										onChanged={onChanged}
									/>
								)}
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-text-3">No notes yet.</p>
				)}
			</CardBody>
		</Card>
	);
}

function NoteAuthorAvatar({ note }: { note: Record["notes"][number] }) {
	return (
		<Avatar
			name={note.author ?? "Former staff"}
			src={note.avatar ? avatarRoute(note.avatar) : undefined}
			tone="blue"
			size="xs"
			decorative
		/>
	);
}

function NoteItem({
	note,
	editable,
	review,
	canWithdraw,
	onChanged,
}: {
	note: Extract<Record["notes"][number], { state: "current" }>;
	editable: boolean;
	review: { person: string; staff: PipelineChoices["staff"] } | null;
	canWithdraw: boolean;
	onChanged: () => Promise<void>;
}) {
	const [editing, setEditing] = useState(false);
	const [sending, setSending] = useState(false);
	const { questions } = note;
	const sendable = review !== null && questions !== null;
	const [text, setText] = useState(note.body);
	const [problem, setProblem] = useState<string | null>(null);
	const [saving, startSaving] = useTransition();
	function save(event: FormEvent) {
		event.preventDefault();
		if (!text.trim()) return;
		startSaving(async () => {
			const answer = await editNote({ noteId: note.id, expectedRevision: note.revision, body: text.trim() }).catch(
				(): Failure => lost,
			);
			if (answer.status !== "ok") return setProblem(refusalText(answer));
			setEditing(false);
			await onChanged();
		});
	}
	const meta = `${note.author ?? "Former staff"} · ${dayText(note.writtenOn)}${note.editedOn ? ` · edited ${dayText(note.editedOn)}` : ""}`;
	return (
		<article className="flex flex-col gap-1.5 rounded-md bg-surface-2 px-3 py-2.5">
			{editing ? (
				<form onSubmit={save} className="flex flex-col gap-2">
					<Textarea
						aria-label="Edit note"
						value={text}
						onChange={(e) => setText(e.target.value)}
						rows={3}
						maxLength={5000}
					/>
					<div className="flex justify-end gap-2">
						<Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
							Cancel
						</Button>
						<Button type="submit" variant="secondary" size="sm" loading={saving} disabled={!text.trim()}>
							Save note
						</Button>
					</div>
				</form>
			) : (
				<p className="text-sm whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{note.body}</p>
			)}
			<div className="flex flex-wrap items-center gap-x-3 gap-y-1">
				<span className="flex min-w-0 items-center gap-2 text-xs text-text-3">
					<NoteAuthorAvatar note={note} />
					{meta}
				</span>
				{(editable || sendable) && !editing ? (
					<span className="ml-auto flex flex-wrap gap-1">
						{sendable ? (
							<Button variant="ghost" size="sm" onClick={() => setSending(true)}>
								Send for review
							</Button>
						) : null}
						{editable ? (
							<>
								<Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
									Edit
								</Button>
								<ConfirmDialog
									trigger={
										<Button variant="ghost" size="sm">
											Remove
										</Button>
									}
									title="Remove this note?"
									description="The text is deleted. Others who can read notes will see that you removed a note, and when."
									confirmLabel="Remove note"
									onConfirm={async () => {
										const answer = await removeNote({ noteId: note.id, expectedRevision: note.revision }).catch(
											(): Failure => lost,
										);
										if (answer.status !== "ok") setProblem(refusalText(answer));
										else await onChanged();
									}}
								/>
							</>
						) : null}
					</span>
				) : null}
			</div>
			<NoteReviews reviews={note.reviews} canWithdraw={canWithdraw} onChanged={onChanged} />
			{sendable ? (
				<SendForReviewDialog
					open={sending}
					onOpenChange={setSending}
					noteId={note.id}
					person={review.person}
					questions={questions}
					staff={review.staff}
					onSent={async () => {
						setSending(false);
						await onChanged();
					}}
				/>
			) : null}
			{problem ? <p className="text-sm text-magenta-600">{problem}</p> : null}
		</article>
	);
}
