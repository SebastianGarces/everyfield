"use client";

import { counted, dateText } from "@everyfield/contracts/common";
import { BookOpen01Icon, CheckListIcon } from "@hugeicons/core-free-icons";
import { Alert, Button, Card, CardTitle, Checkbox, IntentLink, toast } from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";
import { useRef, useState } from "react";
import { answerOffer } from "./actions.ts";
import { loadOffer } from "./fetch.ts";
import {
	alreadySkipped,
	CATEGORY_LABEL,
	problemText,
	type OfferAnswered,
	type OpenOffer,
	type Outcome,
	type PhaseOffer as Offer,
	type TaskItem,
} from "./model.ts";
import { phaseName } from "./Templates.tsx";

type Decided = Extract<Offer, { status: "answered" }>;
const NONE: Offer = { status: "none" };

export function PhaseOffer({
	initial,
	year,
	onAdded,
}: {
	initial: OpenOffer;
	year: number;
	onAdded: (tasks: TaskItem[]) => void;
}) {
	const [card, setCard] = useState<Offer>(initial);
	const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set());
	const [saving, setSaving] = useState<"accept" | "decline" | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const intent = useRef<string | null>(null);

	if (card.status === "answered") return <AlreadyAnswered decided={card} onClose={() => setCard(NONE)} />;
	if (card.status === "none") return null;
	const offer = card;

	async function answer(kind: "accept" | "decline") {
		setSaving(kind);
		setProblem(null);
		const keys = kind === "accept" ? offer.checklists.filter((k) => chosen.has(k.key)).map((k) => k.key) : [];
		const r = await answerOffer((intent.current ??= crypto.randomUUID()), {
			transitionId: offer.transition.id,
			catalogVersion: offer.catalogVersion,
			checklistKeys: keys,
		}).catch((): Outcome<OfferAnswered> => ({ status: "lost" }));
		setSaving(null);
		if (r.status === "lost") return setProblem(problemText("lost"));
		intent.current = null;
		if (r.status === "ok") {
			onAdded(r.value.created);
			setCard(NONE);
			toast({
				tone: "success",
				message: r.value.skipped
					? alreadySkipped(r.value.created.length, r.value.skipped)
					: r.value.created.length
						? `Added ${counted(r.value.created.length, "task")} for ${phaseName(offer.transition.toPhase)}.`
						: "Declined. These checklists will not be offered again.",
			});
			return;
		}
		if (r.code === "offer_answered") {
			const read = await loadOffer(offer.transition.id);
			return setCard(read.status === "ok" && read.value.status === "answered" ? read.value : NONE);
		}
		const message =
			r.code === "conflict"
				? "The church moved to another phase, so this offer no longer applies."
				: problemText(r.code);
		if (r.code === "stale_catalog" || r.code === "conflict") {
			const read = await loadOffer();
			if (read.status === "ok") {
				if (read.value.status !== "open") {
					toast({ tone: "error", message });
					return setCard(NONE);
				}
				setChosen(new Set());
				setCard(read.value);
			}
		}
		setProblem(message);
	}

	const toggle = (key: string) =>
		setChosen((s) => {
			const n = new Set(s);
			if (!n.delete(key)) n.add(key);
			return n;
		});
	const count = offer.checklists
		.filter((k) => chosen.has(k.key))
		.reduce((n, k) => n + k.tasks.filter((t) => !t.inTasks).length, 0);
	const titleId = `phase-offer-${offer.transition.id}`;
	return (
		<Card as="section" aria-labelledby={titleId} className="mb-5 gap-4">
			<div>
				<p className="text-sm text-text-3">Moved on {dateText(offer.transition.anchorDate, year)}</p>
				<CardTitle id={titleId} size="sm" className="mt-1">
					Checklists for {phaseName(offer.transition.toPhase)}
				</CardTitle>
				<p className="mt-1 text-md text-text-2">
					Choose the ones you want. Nothing is added until you do, and tasks are due from the day of the move. Tasks
					already in your list are skipped, so nothing is added twice.
				</p>
			</div>
			<ul aria-label="Offered checklists" className="flex flex-col">
				{offer.checklists.map((k) => (
					<li key={k.key} className="border-t border-line first:border-t-0">
						<Checkbox
							checked={chosen.has(k.key)}
							onCheckedChange={() => toggle(k.key)}
							disabled={saving !== null}
							label={k.name}
							description={`${counted(k.tasks.length, "task")} · ${CATEGORY_LABEL[k.category]}. ${k.description}`}
						/>
						<details className="group mb-3 ml-8">
							<summary className="text-sm text-text-2 underline-offset-[3px] hover:underline">
								Show the {counted(k.tasks.length, "task")}
							</summary>
							<ol className="mt-2 flex flex-col gap-1.5">
								{k.tasks.map((t) => (
									<li key={t.key} className="flex flex-wrap justify-between gap-x-3 text-sm">
										<span className="text-ink">{t.title}</span>
										<span className="whitespace-nowrap text-text-3">
											{t.inTasks ? "Already in your tasks" : `Due ${dateText(t.due, year)}`}
										</span>
									</li>
								))}
							</ol>
						</details>
					</li>
				))}
			</ul>
			{offer.recommendations.length ? (
				<div>
					<p className="flex items-center gap-2 text-sm font-medium text-ink">
						<Icon icon={BookOpen01Icon} size={16} className="text-text-3" />
						Read for this phase
					</p>
					<ul className="mt-1.5 flex flex-col gap-1">
						{offer.recommendations.map((a) => (
							<li key={a.slug}>
								<IntentLink
									href={`/wiki/${a.slug}`}
									className="text-sm text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]"
								>
									{a.title}
								</IntentLink>
							</li>
						))}
					</ul>
				</div>
			) : null}
			{problem ? (
				<Alert tone="neutral" role="alert">
					{problem}
				</Alert>
			) : null}
			<div className="flex flex-wrap items-center gap-2.5">
				<Button
					variant="primary"
					icon={CheckListIcon}
					disabled={chosen.size === 0 || saving === "decline"}
					loading={saving === "accept"}
					onClick={() => void answer("accept")}
				>
					{chosen.size ? (count ? `Add ${counted(count, "task")}` : "Add tasks") : "Choose a checklist"}
				</Button>
				<Button
					variant="ghost"
					disabled={saving === "accept"}
					loading={saving === "decline"}
					onClick={() => void answer("decline")}
				>
					Decline all
				</Button>
				<span className="text-sm text-text-3">
					Checklists you leave out are not offered again. You can still add them from Phase checklists.
				</span>
			</div>
		</Card>
	);
}

function AlreadyAnswered({ decided, onClose }: { decided: Decided; onClose: () => void }) {
	const a = decided.answer;
	return (
		<Card as="section" aria-label="Phase offer already answered" className="mb-5 gap-3" role="status">
			<CardTitle size="sm">This offer was already answered</CardTitle>
			<p className="text-md text-text-2">
				{a.answer === "accepted"
					? `Someone accepted it on another device or seat. Added ${counted(a.tasks.length, "task")}:`
					: "Someone declined every checklist on another device or seat. No tasks were added."}
			</p>
			{a.tasks.length ? (
				<ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-ink marker:text-text-3">
					{a.tasks.map((t) => (
						<li key={t.id}>{t.title}</li>
					))}
				</ul>
			) : null}
			<div>
				<Button variant="secondary" size="sm" onClick={onClose}>
					Close
				</Button>
			</div>
		</Card>
	);
}
