"use client";

import type { mergeResult, mergeReview, organizationDuplicatePairs } from "@everyfield/contracts/people";
import { Tick02Icon, UserMultipleIcon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	CalloutLabel,
	CalloutText,
	Card,
	CardBody,
	EmptyState,
	InlineAlert,
	PageHeader,
	Radio,
	RadioGroup,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { cn } from "@everyfield/ui/foundations";
import Link from "next/link";
import { useState, useTransition } from "react";
import { createRead, useRead } from "../../../components/read.tsx";
import type { z } from "zod";
import { blockerText, counted, FIELD_LABEL, fieldText, type Columns } from "../../people/corrections/model";
import { PIPELINE_PATH } from "../board/model";
import { mergePeople, undoMerge } from "./actions";
import { reviewMerge } from "../board/fetch";
import { READ_FAILED } from "../../../components/read-failed.ts";
import { lost } from "@everyfield/contracts/common";

type Pairs = z.infer<typeof organizationDuplicatePairs>;
type Pair = Pairs["items"][number];
type Review = z.infer<typeof mergeReview>;
type Merged = z.infer<typeof mergeResult>;
type Side = "source" | "survivor";
type Answer = { status: string; error?: { code: string; details?: unknown } };

const SHARED: Record<Pair["shared"][number], string> = { email: "Same email", phone: "Same phone" };

function problemText(answer: Answer) {
	if (answer.status === "failed") return READ_FAILED;
	if (answer.status === "lost") return "We couldn’t reach Everyfield. Nothing changed. Try again.";
	switch (answer.error?.code) {
		case "conflict":
			return "One of these records changed while you were reviewing. Review the pair again.";
		case "inverse_conflict":
			return "Something changed after the merge, so it can’t be undone exactly. Nothing changed.";
		default:
			return "You don’t have access to make this change.";
	}
}

export function DuplicatesScreen({ pairs }: { pairs: Pairs }) {
	const [open, setOpen] = useState<string | null>(null);
	const key = (p: Pair) => `${p.person.id}:${p.with.id}`;
	return (
		<div className="flex min-w-0 flex-col gap-5">
			<PageHeader
				breadcrumb={[{ label: "Pipeline", href: PIPELINE_PATH }, { label: "Possible duplicates" }]}
				title="Possible duplicates"
				subtitle="People in your pipeline who share an email or phone. These are suggestions: nothing merges until you choose."
			/>
			{pairs.items.length === 0 ? (
				<EmptyState icon={UserMultipleIcon} title="No possible duplicates">
					No two people in your pipeline share an email or phone.
				</EmptyState>
			) : (
				<ul className="flex flex-col gap-3">
					{pairs.items.map((p) => (
						<li key={key(p)}>
							<PairCard pair={p} open={open === key(p)} onOpen={() => setOpen(open === key(p) ? null : key(p))} />
						</li>
					))}
				</ul>
			)}
			{pairs.completeness === "partial" ? (
				<p className="text-sm text-text-2">Showing the first 100 pairs. Merge or update some to see the rest.</p>
			) : null}
		</div>
	);
}

function PairCard({ pair, open, onOpen }: { pair: Pair; open: boolean; onOpen: () => void }) {
	const names = [pair.person.displayName, pair.with.displayName];
	return (
		<Card>
			<CardBody className="flex flex-col gap-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="min-w-0">
						<p className="text-md font-medium text-ink text-pretty">
							{names[0]} <span className="text-text-3">and</span> {names[1]}
						</p>
						<p className="mt-0.5 text-sm text-text-2">{pair.shared.map((s) => SHARED[s]).join(" · ")}</p>
					</div>
					<Button variant={open ? "ghost" : "secondary"} onClick={onOpen} aria-expanded={open}>
						{open ? "Close" : "Review"}
					</Button>
				</div>
				{open ? <MergeReview pair={pair} /> : null}
			</CardBody>
		</Card>
	);
}

const mergeReviews = createRead(
	(sourceId: string, survivorId: string) => reviewMerge({ sourceId, survivorId }).catch(() => lost),
	{ failed: () => lost },
);

function MergeReview({ pair }: { pair: Pair }) {
	const people = [pair.person, pair.with];
	const [keep, setKeep] = useState<string | null>(null);
	const [picked, setPicked] = useState<{ review: Review; choices: Record<string, Side> } | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const [merged, setMerged] = useState<Merged | null>(null);
	const [busy, startMerge] = useTransition();
	const otherThan = (id: string) => (pair.person.id !== id ? pair.person : pair.with);
	const sourceId = keep ? otherThan(keep).id : "";
	const answer = useRead(keep ? mergeReviews : null, sourceId, keep ?? "").value;
	const review = answer?.status === "ok" ? answer.value : null;
	const shownProblem = answer && answer.status !== "ok" ? problemText(answer) : problem;
	const choices = review && picked?.review === review ? picked.choices : {};

	const choose = (survivorId: string) => {
		setProblem(null);
		mergeReviews.prefetch(otherThan(survivorId).id, survivorId);
		setKeep(survivorId);
	};

	if (merged) return <MergeDone merged={merged} people={people} />;

	const name = (side: Side) => (review ? review[side].displayName : "");
	const blocked = review ? review.blockers.causes.length > 0 : false;
	const ready = review !== null && !blocked && review.fields.every((f) => choices[f.field]);
	const merge = () => {
		if (!review || keep === null) return;
		startMerge(async () => {
			setProblem(null);
			const answer = await mergePeople({
				requestKey: crypto.randomUUID(),
				input: {
					sourceId: review.source.personId,
					survivorId: review.survivor.personId,
					reviewDigest: review.reviewDigest,
					fieldChoices: choices,
				},
			}).catch(() => lost);
			if (answer.status === "ok") setMerged(answer.value);
			else if (answer.status === "refused" && answer.error.code === "merge_blocked")
				void mergeReviews.retry(sourceId, keep);
			else setProblem(problemText(answer));
		});
	};

	return (
		<div className="flex max-w-[720px] flex-col gap-5 border-t border-line pt-4">
			<fieldset>
				<legend className="text-sm font-medium text-ink">Which record stays?</legend>
				<p className="mt-0.5 text-sm text-text-2">The other one becomes part of it.</p>
				<RadioGroup className="mt-1" value={keep ?? ""} onValueChange={choose} aria-label="Record that stays">
					{people.map((p) => (
						<Radio key={p.id} value={p.id} label={p.displayName} description={pipelineText(p)} />
					))}
				</RadioGroup>
			</fieldset>
			<PipelineCompare pair={pair} keeps={keep ? (people.find((p) => p.id === keep) ?? null) : null} />
			{review && blocked ? (
				<Alert role="alert" title="These records can’t be merged">
					<ul className="mt-1 flex flex-col gap-1">
						{review.blockers.causes.map((cause) => (
							<li key={cause}>
								{blockerText(cause, { source: name("source"), survivor: name("survivor") }, review.blockers)}
							</li>
						))}
					</ul>
					<p className="mt-1.5">Nothing changed.</p>
				</Alert>
			) : null}
			{review && !blocked ? (
				<>
					{review.fields.length ? (
						<div className="flex flex-col gap-4">
							<p className="text-sm font-medium text-ink">Choose the value to keep</p>
							{review.fields.map((f) => (
								<fieldset key={f.field}>
									<legend className="text-sm text-text-2">{FIELD_LABEL[f.field]}</legend>
									<RadioGroup
										value={choices[f.field] ?? ""}
										onValueChange={(v) => setPicked({ review, choices: { ...choices, [f.field]: v as Side } })}
										aria-label={FIELD_LABEL[f.field]}
									>
										{(["survivor", "source"] as const).map((side) => (
											<Radio
												key={side}
												value={side}
												label={fieldText(f.field, f[side] as Columns) ?? "None"}
												description={`From ${name(side)}`}
											/>
										))}
									</RadioGroup>
								</fieldset>
							))}
						</div>
					) : (
						<p className="text-sm text-text-2">Every field is the same on both records.</p>
					)}
					{review.references.length ? (
						<p className="text-sm text-text-2 text-pretty">
							Moves to {name("survivor")}:{" "}
							{review.references
								.filter((r) => r.treatment !== "keep")
								.map((r) => counted(r.kind, r.count))
								.join(", ") || "nothing else"}
							. {name("source")}’s stage history and conversations show on {name("survivor")}’s record.
						</p>
					) : null}
					<InlineAlert live="polite">{shownProblem}</InlineAlert>
					<div>
						<Button variant="primary" disabled={!ready} loading={busy} onClick={merge}>
							Merge into {name("survivor")}
						</Button>
					</div>
				</>
			) : (
				<InlineAlert live="polite">{shownProblem}</InlineAlert>
			)}
		</div>
	);
}

const STAFF_NONE = "No one responsible";
const pipelineText = (p: Pair["person"]) => `${p.stage ?? "No stage"} · ${p.responsible ?? STAFF_NONE}`;

function PipelineCompare({ pair, keeps }: { pair: Pair; keeps: Pair["person"] | null }) {
	const people = [pair.person, pair.with];
	const rows = [
		{ label: "Stage", value: (p: Pair["person"]) => p.stage ?? "No stage" },
		{ label: "Staff responsible", value: (p: Pair["person"]) => p.responsible ?? STAFF_NONE },
	];
	return (
		<div className="flex flex-col gap-2">
			<table className="w-full table-fixed border-collapse text-sm">
				<caption className="mb-1.5 text-left text-sm font-medium text-ink">Stage and staff on each record</caption>
				<thead>
					<tr>
						<th scope="col" className="w-[34%] py-1.5 pr-3 text-left text-xs font-semibold text-text-3">
							<span className="sr-only">Detail</span>
						</th>
						{people.map((p, i) => (
							<th
								key={p.id}
								scope="col"
								className="py-1.5 pr-3 text-left text-xs font-semibold text-text-3 [overflow-wrap:anywhere]"
							>
								{p.displayName}
								<span className="sr-only"> (record {i + 1})</span>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => {
						const differs = row.value(pair.person) !== row.value(pair.with);
						return (
							<tr key={row.label} className="border-t border-line align-top">
								<th scope="row" className="py-2 pr-3 text-left font-normal text-text-2">
									<span className="flex flex-wrap items-center gap-x-2 gap-y-1">
										{row.label}
										{differs ? (
											<StatusBadge status="attention" size="sm">
												Differs
											</StatusBadge>
										) : null}
									</span>
								</th>
								{people.map((p) => (
									<td
										key={p.id}
										className={cn(
											"py-2 pr-3 [overflow-wrap:anywhere]",
											differs ? "font-medium text-ink" : "text-text-2",
										)}
									>
										{row.value(p)}
									</td>
								))}
							</tr>
						);
					})}
				</tbody>
			</table>
			{keeps ? (
				<p className="text-sm text-text-2 text-pretty">
					The record that stays keeps its own stage and staff: {pipelineText(keeps)}.
				</p>
			) : null}
		</div>
	);
}

function MergeDone({ merged, people }: { merged: Merged; people: Pair["person"][] }) {
	const [problem, setProblem] = useState<string | null>(null);
	const [undone, setUndone] = useState(false);
	const [busy, startUndo] = useTransition();
	const [undoKey] = useState(() => crypto.randomUUID());
	const nameOf = (id: string) => {
		const person = people.find((p) => p.id === id);
		if (!person) throw new Error(`The merged pair has no person ${id}`);
		return person.displayName;
	};
	const survivor = nameOf(merged.survivorId);
	const source = nameOf(merged.sourceId);
	if (undone)
		return (
			<Card variant="callout" tone="green">
				<CalloutLabel tone="green" icon={Tick02Icon}>
					Merge undone
				</CalloutLabel>
				<CalloutText>
					{survivor} and {source} are back as two records, exactly as they were.
				</CalloutText>
			</Card>
		);
	return (
		<div className="flex flex-col gap-3">
			<Card variant="callout" tone="green">
				<CalloutLabel tone="green" icon={Tick02Icon}>
					Merged
				</CalloutLabel>
				<CalloutText>
					{source} is now part of {survivor}: their stage history, enrollments and conversations are on one record.
				</CalloutText>
			</Card>
			<InlineAlert live="polite">{problem}</InlineAlert>
			<div className="flex flex-wrap gap-2">
				<Button variant="primary" asChild>
					<Link href={`${PIPELINE_PATH}/${merged.survivorId}`}>Open {survivor}</Link>
				</Button>
				<Button
					variant="secondary"
					loading={busy}
					onClick={() =>
						startUndo(async () => {
							setProblem(null);
							const answer = await undoMerge({
								requestKey: undoKey,
								expectedRevision: merged.survivorRevision,
								input: { mergeId: merged.mergeId },
							}).catch(() => lost);
							if (answer.status === "ok") setUndone(true);
							else setProblem(problemText(answer));
						})
					}
				>
					Undo merge
				</Button>
			</div>
		</div>
	);
}
