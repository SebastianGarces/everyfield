"use client";

import type { unmergePreview } from "@everyfield/contracts/people";
import { dayText, lost } from "@everyfield/contracts/common";
import { Alert02Icon, ArrowTurnBackwardIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	CalloutLabel,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	InlineAlert,
	Skeleton,
} from "@everyfield/ui/controls";
import { KeyValue, KeyValueList } from "@everyfield/ui/display";
import Link from "next/link";
import { useState, useTransition } from "react";
import type { z } from "zod";
import { createRead, useRead } from "../../../components/read.tsx";
import { loadProblem } from "../../../components/read-failed.ts";
import { conflictText, counted, FIELD_LABEL, kindTitle, listText, unmergeAdvice } from "../../people/corrections/model";
import { undoMerge } from "../data/actions";
import { reviewUnmerge } from "./fetch.ts";
import { PIPELINE_PATH } from "./model";

type Preview = z.infer<typeof unmergePreview>;
export type MergeEntry = { mergeId: string; merged: string; on: string };

const reviews = createRead((mergeId: string) => reviewUnmerge(mergeId).catch(() => lost), { failed: () => lost });

export function UnmergeReview({
	entry,
	survivor,
	onClose,
	onUnmerged,
}: {
	entry: MergeEntry;
	survivor: string;
	onClose: () => void;
	onUnmerged: () => Promise<void>;
}) {
	const read = useRead(reviews, entry.mergeId);
	const answer = read.value ?? null;
	const preview = answer?.status === "ok" ? answer.value : null;
	const [problem, setProblem] = useState<string | null>(null);
	const [done, setDone] = useState(false);
	const [busy, start] = useTransition();
	const [requestKey] = useState(() => crypto.randomUUID());
	const names = { source: entry.merged, survivor };
	const blocked = Boolean(preview && preview.state === "merged" && preview.conflicts.length);
	const finished = done || preview?.state === "unmerged";
	const listed = Boolean(preview && (preview.fields.length || preview.restores.length));

	const close = () => {
		reviews.forget(entry.mergeId);
		onClose();
	};
	const unmerge = (p: Preview) =>
		start(async () => {
			setProblem(null);
			const r = await undoMerge({
				requestKey,
				expectedRevision: p.reviewRevision,
				input: { mergeId: p.mergeId },
			}).catch(() => lost);
			if (r.status === "ok") {
				setDone(true);
				await onUnmerged();
				return;
			}
			if (r.status === "lost") {
				setProblem("We didn’t hear back, so the Unmerge may have happened. Try again; it won’t run twice.");
				return;
			}
			if (r.status === "refused" && (r.error.code === "inverse_conflict" || r.error.code === "conflict")) {
				setProblem(`${survivor} changed after you opened this review, so nothing changed. The review now shows why.`);
				await reviews.refresh(entry.mergeId);
				return;
			}
			setProblem("You don’t have access to undo this merge. Only Owners and Admins can.");
		});

	return (
		<Dialog open onOpenChange={(open) => !open && !busy && close()}>
			<DialogContent size="md" aria-busy={busy || answer === null || undefined}>
				<DialogHeader
					icon={ArrowTurnBackwardIcon}
					tone="blue"
					title={`Unmerge ${entry.merged}`}
					description={`Merged into ${survivor} on ${dayText(entry.on)}`}
				/>
				<DialogBody className="flex flex-col gap-4">
					{answer === null ? (
						<div className="flex flex-col gap-3">
							<span className="sr-only" role="status">
								Loading what Unmerge restores
							</span>
							<Skeleton className="h-4 w-4/5" />
							<Skeleton className="h-11 w-full rounded-md" />
							<Skeleton className="h-11 w-full rounded-md" />
						</div>
					) : !preview ? (
						<InlineAlert live="polite">
							{answer.status === "refused"
								? "You can’t review this Unmerge. Only Owners and Admins can undo a merge."
								: loadProblem(answer, "The Unmerge review didn’t load. Try again in a moment.")}
						</InlineAlert>
					) : finished ? (
						<div role="status" className="flex flex-col gap-3">
							<CalloutLabel tone="green" icon={Tick02Icon}>
								{done ? "Unmerged" : "Already undone"}
							</CalloutLabel>
							<p className="text-ink-2 text-pretty">
								{done
									? `${entry.merged} and ${survivor} are back as two records on the pipeline, each as it was before the merge.`
									: `This merge was undone earlier, so there is nothing to undo here.`}
							</p>
						</div>
					) : (
						<>
							<p className="text-pretty">
								{blocked
									? `An Unmerge would bring ${entry.merged} back as their own record${listed ? " and move these back:" : ", with their own stage, responsible staff, stage history and conversations."}`
									: `${entry.merged} comes back as their own record, with their own stage, responsible staff, stage history and conversations.`}
							</p>
							{listed ? (
								<KeyValueList>
									{preview.fields.length ? (
										<KeyValue
											size="sm"
											k={`${survivor}’s details`}
											value={`${listText(preview.fields.map((f) => FIELD_LABEL[f].toLowerCase())).replace(/^./, (c) => c.toUpperCase())} go back to before the merge`}
										/>
									) : null}
									{preview.restores.map((r) => (
										<KeyValue
											key={r.kind}
											size="sm"
											k={kindTitle(r.kind)}
											value={`${r.count} back to ${entry.merged}`}
										/>
									))}
								</KeyValueList>
							) : null}
							{blocked ? (
								<div className="rounded-card bg-surface px-4 py-3.5">
									<CalloutLabel tone="magenta" icon={Alert02Icon}>
										Can’t unmerge
									</CalloutLabel>
									<ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-ink-2">
										{preview.conflicts.map((c) => (
											<li key={c}>{conflictText(c, names, preview.changed, preview.changedFields)}</li>
										))}
									</ul>
									<p className="mt-2 text-sm">{unmergeAdvice(preview.conflicts, names)} Nothing changed.</p>
								</div>
							) : (
								<p className="rounded-card bg-surface px-4 py-3.5 text-sm text-pretty text-ink-2">
									Stays with {survivor}: their own stage, responsible staff, history and everything that was theirs
									before the merge
									{preview.stays.length
										? `, and ${listText(preview.stays.map((r) => counted(r.kind, r.count)))} added since`
										: ""}
									.
								</p>
							)}
							{blocked ? null : (
								<p className="text-xs text-text-3">The merge and the Unmerge both stay in {survivor}’s history.</p>
							)}
						</>
					)}
					<InlineAlert live="polite">{problem}</InlineAlert>
				</DialogBody>
				<DialogFooter>
					{answer !== null && answer.status !== "ok" && answer.status !== "refused" ? (
						<Button variant="secondary" onClick={read.retry}>
							Try again
						</Button>
					) : null}
					{finished ? (
						<>
							<Button variant="secondary" asChild>
								<Link href={`${PIPELINE_PATH}/${preview?.sourceId ?? ""}`}>Open {entry.merged}</Link>
							</Button>
							<Button variant="primary" onClick={close}>
								Done
							</Button>
						</>
					) : blocked || !preview ? (
						<Button variant="secondary" onClick={close}>
							Close
						</Button>
					) : (
						<>
							<Button variant="secondary" disabled={busy} onClick={close}>
								Cancel
							</Button>
							<Button variant="primary" loading={busy} onClick={() => unmerge(preview)}>
								Unmerge
							</Button>
						</>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
