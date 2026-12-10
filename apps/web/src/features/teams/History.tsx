"use client";
import { dayText, type Outcome } from "@everyfield/contracts/common";
import {
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Spinner,
	StatePanel,
} from "@everyfield/ui/controls";
import type { ReactNode } from "react";
import type { ReadFailure } from "../../components/get-reads.ts";
import { failedIcon, loadProblem } from "../../components/read-failed.ts";
import { When } from "../people/parts.tsx";
import { changedFields, diffLines, historyTitle, PROGRAM_CHANGE, type HistoryEntry, type TeamPast } from "./model.ts";

export function TrainingChanges({ changes }: { changes: TeamPast["changes"] }) {
	return (
		<Card as="section" aria-labelledby="training-changes-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="training-changes-title">Training changes</CardTitle>
					<CardDescription>
						Programs added, corrected or retired, and required lists saved, newest first.
					</CardDescription>
				</CardHeading>
			</CardHeader>
			<ol className="flex flex-col divide-y divide-line">
				{changes.map((e) => (
					<li key={e.id} className="flex flex-col gap-1 py-3">
						<p className="flex flex-wrap items-baseline justify-between gap-2">
							<span className="min-w-0 wrap-anywhere">
								<span className="font-medium text-ink">{PROGRAM_CHANGE[e.kind]}</span>
								{e.programName ? <span className="text-text-2"> · {e.programName}</span> : null}
							</span>
							<span className="text-sm text-text-3">
								<When at={e.occurredAt} withTime />
								{e.actorName ? ` · ${e.actorName}` : null}
							</span>
						</p>
						{e.reason ? <p className="text-sm text-text-2">Reason: {e.reason}</p> : null}
					</li>
				))}
			</ol>
		</Card>
	);
}

export function PastAssignments({ assignments }: { assignments: TeamPast["assignments"] }) {
	return (
		<Card as="section" aria-labelledby="past-training-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="past-training-title">Earlier training assignments</CardTitle>
					<CardDescription>People who were on a training list and no longer are, newest first.</CardDescription>
				</CardHeading>
			</CardHeader>
			<ul className="flex flex-col divide-y divide-line">
				{assignments.map((a) => (
					<li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
						<span className="min-w-0 wrap-anywhere">
							<span className="font-medium text-ink">{a.personName}</span>
							<span className="text-text-2"> · {a.programName}</span>
						</span>
						<span className="text-sm text-text-3">
							{dayText(a.assignedOn)} to {dayText(a.endedOn)}
						</span>
					</li>
				))}
			</ul>
		</Card>
	);
}

export function HistoryList({ state }: { state: Outcome<TeamPast> | ReadFailure | null }): ReactNode {
	return (
		<Card as="section" aria-labelledby="history-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="history-title">History</CardTitle>
					<CardDescription>Every change to this ministry, newest first.</CardDescription>
				</CardHeading>
			</CardHeader>
			{state === null ? (
				<p role="status" className="flex items-center gap-2 py-4 text-sm text-text-3">
					<Spinner size={16} /> Loading the history…
				</p>
			) : state.status !== "ok" ? (
				<StatePanel tone="error" title="The history did not load" icon={failedIcon(state)} headingLevel="h3">
					{loadProblem(state, "Nothing was changed. Open the tab again in a moment.")}
				</StatePanel>
			) : state.value.entries.length === 0 ? (
				<p className="py-4 text-sm text-text-3">No changes are recorded yet.</p>
			) : (
				<ol className="flex flex-col divide-y divide-line">
					{state.value.entries.map((e) => (
						<li key={e.id} className="flex flex-col gap-1 py-3">
							<p className="flex flex-wrap items-baseline justify-between gap-2">
								<span className="font-medium text-ink">{historyTitle(e)}</span>
								<span className="text-sm text-text-3">
									<When at={e.occurredAt} withTime />
									{e.actorName ? ` · ${e.actorName}` : null}
								</span>
							</p>
							{e.about ? (
								<p className="text-sm text-ink">
									{e.about.personName ? `${e.about.personName} · ${e.about.roleName}` : e.about.roleName}
								</p>
							) : null}
							<Diff entry={e} />
							{e.reason ? <p className="text-sm text-text-2">Reason: {e.reason}</p> : null}
						</li>
					))}
				</ol>
			)}
		</Card>
	);
}

function Diff({ entry: e }: { entry: HistoryEntry }) {
	const lines = diffLines(e);
	if (!lines.length) {
		const fields = changedFields(e);
		return fields ? <p className="text-sm text-text-2">{fields}</p> : null;
	}
	return (
		<ul className="flex flex-col gap-0.5 text-sm text-text-2">
			{lines.map((l) => (
				<li key={l.label} className="wrap-anywhere">
					{l.label}: {l.from} → {l.to}
				</li>
			))}
		</ul>
	);
}
