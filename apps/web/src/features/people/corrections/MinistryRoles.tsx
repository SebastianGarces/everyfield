"use client";

import { dayText } from "@everyfield/contracts/common";
import type * as c from "@everyfield/contracts/teams";
import type { personTrainingStatus } from "@everyfield/contracts/people";
import { StatusBadge, type Status } from "@everyfield/ui/display";
import { Calendar03Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Field,
	Input,
	IntentLink,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { useOptimistic, useState, useTransition } from "react";
import type { z } from "zod";
import { RecordDialog, SaveNotice, useSaveIntent } from "../../../components/save/parts.tsx";
import { correctTenure } from "../../teams/actions.ts";
import { roleDateProblems } from "./model.ts";
import { problemText } from "../../teams/model.ts";

type Role = z.infer<typeof c.assignmentRow>;
export type Training = z.infer<typeof personTrainingStatus>;
const TRAINING: Record<Training["status"], { status: Status; label: string }> = {
	complete: { status: "positive", label: "Complete" },
	due: { status: "attention", label: "Required, not complete" },
	not_complete: { status: "unknown", label: "Not complete" },
};
type Form = { role: Role; startedOn: string; endedOn: string; reason: string; problem?: string };

export function MinistryRoles({
	initial,
	training,
	canCorrect,
}: {
	initial: Role[];
	training: Training[] | null;
	canCorrect: boolean;
}) {
	const [roles, setRoles] = useState(initial);
	const [shown, project] = useOptimistic(roles, (list: Role[], next: Role) =>
		list.map((r) => (r.tenureId === next.tenureId ? next : r)),
	);
	const [, startTransition] = useTransition();
	const lane = useSaveIntent<Form>({ explain: correctionProblem });
	const editing = lane.editing;

	function open(role: Role) {
		lane.open({ role, startedOn: role.startedOn, endedOn: role.endedOn ?? "", reason: "" });
	}
	function submit(f: Form): boolean {
		if (Object.keys(roleDateProblems(f)).length) return false;
		const unchanged = f.startedOn === f.role.startedOn && (f.endedOn || null) === f.role.endedOn;
		if (unchanged) {
			lane.close();
			return true;
		}
		const next: Role = {
			...f.role,
			startedOn: f.startedOn as Role["startedOn"],
			endedOn: f.role.endedOn === null ? null : (f.endedOn as Role["startedOn"]),
		};
		startTransition(async () => {
			project(next);
			await lane.save({
				what: `The dates of ${f.role.roleName}`,
				form: f,
				send: (key) =>
					correctTenure(key, f.role.revision, {
						tenureId: f.role.tenureId,
						startedOn: next.startedOn,
						endedOn: next.endedOn,
						reason: f.reason.trim(),
					}),
				ok: (value: z.infer<typeof c.tenureMutationResult>) => {
					setRoles((list) => list.map((r) => (r.tenureId === value.assignment.tenureId ? value.assignment : r)));
					toast({ tone: "success", message: `${f.role.roleName} dates corrected. The ministry's history keeps why.` });
				},
			});
		});
		return true;
	}

	return (
		<Card as="section" aria-labelledby="ministry-roles">
			<CardHeader>
				<CardHeading>
					<CardTitle id="ministry-roles" size="sm">
						Ministry roles
					</CardTitle>
					{shown.length ? <CardDescription>Now and before</CardDescription> : null}
				</CardHeading>
			</CardHeader>
			<SaveNotice {...lane.noticeProps} dialogOpen={editing !== null} />
			{shown.length === 0 ? (
				<p className="text-sm text-text-3">Not on a ministry team yet. Fill a role from a ministry&apos;s page.</p>
			) : (
				<ul className="flex flex-col divide-y divide-line">
					{shown.map((r) => (
						<li key={r.tenureId} className="flex items-start justify-between gap-3 py-2.5">
							<span className="flex min-w-0 flex-col gap-0.5">
								<span className="font-medium text-ink">{r.roleName}</span>
								<IntentLink
									href={`/ministries/${r.teamId}`}
									className="w-fit text-sm text-text-2 underline-offset-2 hover:underline"
								>
									{r.teamName}
								</IntentLink>
								<span className="text-sm text-text-3">
									{dayText(r.startedOn)} – {r.endedOn ? dayText(r.endedOn) : "now"}
								</span>
							</span>
							{canCorrect ? (
								<Button
									variant="ghost"
									size="sm"
									icon={Calendar03Icon}
									disabled={lane.wait !== null}
									onClick={() => open(r)}
								>
									Correct dates
								</Button>
							) : null}
						</li>
					))}
				</ul>
			)}
			{training ? <TrainingStatus roles={shown} training={training} /> : null}
			{editing ? <DatesDialog form={editing} lane={lane} onSubmit={submit} /> : null}
		</Card>
	);
}

function TrainingStatus({ roles, training }: { roles: Role[]; training: Training[] }) {
	const teams = [...new Map(roles.filter((r) => r.active).map((r) => [r.teamId, r.teamName])).entries()];
	if (!teams.length) return null;
	const everyMinistry = training.filter((t) => t.teamId === null);
	const groups = [
		...teams.map(([id, name]) => ({ key: id, name, items: training.filter((t) => t.teamId === id) })),
		...(everyMinistry.length ? [{ key: "every", name: "Every ministry", items: everyMinistry }] : []),
	];
	return (
		<section aria-labelledby="ministry-training" className="mt-2 flex flex-col gap-3 border-t border-line pt-3">
			<h3 id="ministry-training" className="text-sm font-semibold text-ink">
				Training
			</h3>
			{groups.map((g) => (
				<div key={g.key} className="flex flex-col gap-1.5">
					<p className="text-sm text-text-2">{g.name}</p>
					{g.items.length ? (
						<ul className="flex flex-col gap-1.5">
							{g.items.map((t) => (
								<li key={t.programId} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
									<span className="min-w-0 font-medium text-ink [overflow-wrap:anywhere]">{t.name}</span>
									<StatusBadge status={TRAINING[t.status].status} size="sm">
										{TRAINING[t.status].label}
									</StatusBadge>
								</li>
							))}
						</ul>
					) : (
						<p className="text-sm text-text-3">No training set up for this ministry.</p>
					)}
				</div>
			))}
		</section>
	);
}

function DatesDialog({
	form,
	lane,
	onSubmit,
}: {
	form: Form;
	lane: ReturnType<typeof useSaveIntent<Form>>;
	onSubmit: (f: Form) => boolean;
}) {
	const [f, setF] = useState(form);
	const [touched, setTouched] = useState(form.problem !== undefined);
	const ended = f.role.endedOn !== null;
	const problems = touched ? roleDateProblems(f) : {};
	const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
	return (
		<RecordDialog
			icon={UserGroupIcon}
			tone="violet"
			title="Correct role dates"
			description={`${f.role.roleName} in ${f.role.teamName}. Use this to fix a date recorded wrong.`}
			action="Save dates"
			problem={lane.problem}
			wait={lane.wait}
			onClose={lane.close}
			onSubmit={() => {
				setTouched(true);
				return onSubmit(f);
			}}
		>
			<div className="grid grid-cols-2 gap-4 max-app-sm:grid-cols-1">
				<Field label="Start date" error={problems.startedOn}>
					<Input type="date" value={f.startedOn} onChange={(e) => set({ startedOn: e.target.value })} />
				</Field>
				{ended ? (
					<Field label="End date" error={problems.endedOn}>
						<Input type="date" value={f.endedOn} onChange={(e) => set({ endedOn: e.target.value })} />
					</Field>
				) : (
					<div className="flex flex-col gap-1.5">
						<span className="text-sm font-medium text-ink">End date</span>
						<p className="text-sm text-text-2">Held now. To end it, remove them from the ministry.</p>
					</div>
				)}
			</div>
			<Field label="Reason" error={problems.reason} hint="The ministry's history shows it with the old and new dates.">
				<Textarea rows={3} maxLength={500} value={f.reason} onChange={(e) => set({ reason: e.target.value })} />
			</Field>
		</RecordDialog>
	);
}

function correctionProblem(code: string) {
	if (code === "invalid_input")
		return "The dates or the reason are not valid. The end date cannot be before the start date, and a reason is required.";
	if (code === "conflict")
		return "Someone else changed this role since the page loaded. Reload the page to see the latest dates.";
	return problemText(code);
}
