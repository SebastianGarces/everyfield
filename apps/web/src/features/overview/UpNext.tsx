"use client";

import { counted, lost } from "@everyfield/contracts/common";
import {
	Button,
	buttonVariants,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	IntentLink,
	toast,
} from "@everyfield/ui/controls";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";
import { useEvryOpener } from "../../components/evry-opener.ts";
import { addressHash } from "../../components/location.ts";
import { CATCH_UP_PATH, UP_NEXT_PATH } from "@everyfield/contracts/tasks";
import { answerUpNext, dismissCatchUp, dismissPhaseReady } from "./actions.ts";
import { articleHref, phaseShort, type UpNext, type UpNextStep } from "./model.ts";

type Choice = "add" | "later" | "decline";
const FAILED = "Couldn't save that. Try again.";
const CHANGED = "This task changed since it was added, so it stays in Tasks.";
const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";
const JOURNEY = "/intelligence/journey";
const UP_NEXT_HASH = UP_NEXT_PATH.slice(UP_NEXT_PATH.indexOf("#"));
const FINDING = {
	attention: ["Moved up because Plant Intelligence marks ", " for attention."],
	watch: ["Moved up because Plant Intelligence is watching ", "."],
} as const;

const landWhenTargeted = (card: HTMLElement | null) => {
	if (card && addressHash() === UP_NEXT_HASH) card.scrollIntoView({ block: "start" });
};

export function UpNextCard({ data }: { data: UpNext }) {
	const router = useRouter();
	const [gone, setGone] = useState<ReadonlyMap<string, Choice>>(new Map());
	const [busy, setBusy] = useState<string | null>(null);
	const [readyHidden, setReadyHidden] = useState(false);
	const [introHidden, setIntroHidden] = useState(false);
	const askEvry = useEvryOpener();
	const intents = useRef(new Map<string, string>());
	const keyOf = (signature: string) => {
		const known = intents.current.get(signature);
		if (known) return known;
		const fresh = crypto.randomUUID();
		intents.current.set(signature, fresh);
		return fresh;
	};
	const mark = (key: string, choice: Choice | null) =>
		setGone((g) => {
			const n = new Map(g);
			if (choice) n.set(key, choice);
			else n.delete(key);
			return n;
		});

	const shown = new Set(data.steps.map((s) => s.key));
	const steps = data.steps.filter((s) => !gone.has(s.key));
	const saved = data.saved.filter((s) => gone.get(s.key) !== "add");
	const later = saved.length + [...gone].filter(([key, c]) => c === "later" && shown.has(key)).length;
	const plant = data.plantName;
	const current = phaseShort(data.phase.phase);

	async function undo(step: UpNextStep, requestKey: string, added?: "list" | "saved") {
		const r = await answerUpNext(requestKey, step.key, "restore").catch(() => lost);
		if (added && r.status === "failed" && r.code === "conflict") {
			router.refresh();
			return void toast({ tone: "info", message: CHANGED });
		}
		if (r.status !== "ok") return void toast({ tone: "error", message: "Couldn't undo that. Try again." });
		mark(step.key, null);
		router.refresh();
		toast({
			tone: "success",
			message:
				added === "saved" ? "Undone. The step is back in saved for later." : "Undone. The step is back in Up next.",
		});
	}

	async function choose(step: UpNextStep, choice: Choice) {
		const signature = `${step.key}:${choice}`;
		setBusy(step.key);
		if (choice !== "add") mark(step.key, choice);
		const r = await answerUpNext(keyOf(signature), step.key, choice).catch(() => lost);
		setBusy(null);
		if (r.status !== "lost") intents.current.delete(signature);
		if (r.status !== "ok") {
			mark(step.key, null);
			return void toast({ tone: "error", message: FAILED });
		}
		if (choice === "add") {
			mark(step.key, "add");
			const task = r.value.task;
			const undoKey = crypto.randomUUID();
			const from = shown.has(step.key) ? "list" : "saved";
			return void toast({
				tone: "success",
				message: "Added to your tasks.",
				action: { label: "Undo", onSelect: () => void undo(step, undoKey, from) },
				secondAction: {
					label: "View",
					onSelect: () => router.push(task ? `/tasks?task=${encodeURIComponent(task.id)}` : "/tasks"),
				},
			});
		}
		router.refresh();
		toast({
			tone: "success",
			message:
				choice === "later"
					? "Saved for later. It'll come back in two weeks, or when you move to your next phase."
					: "Got it. This step won't come back in Up next. You can still add it from the article.",
			action: { label: "Undo", onSelect: () => void undo(step, crypto.randomUUID()) },
		});
	}

	async function dismiss() {
		setReadyHidden(true);
		const r = await dismissPhaseReady(crypto.randomUUID(), data.phase.phase).catch(() => lost);
		if (r.status !== "ok") {
			setReadyHidden(false);
			return void toast({ tone: "error", message: FAILED });
		}
		toast({ tone: "success", message: "Got it. We'll show this again if a sign changes." });
	}

	async function notNow() {
		setIntroHidden(true);
		const r = await dismissCatchUp(crypto.randomUUID()).catch(() => lost);
		if (r.status !== "ok") {
			setIntroHidden(false);
			return void toast({ tone: "error", message: FAILED });
		}
		toast({ tone: "success", message: "Catch up is hidden. You can open it from Up next anytime." });
	}

	const ready = data.ready && !readyHidden ? data.ready : null;
	const catchUp = data.catchUp;
	const intro = catchUp?.intro && !introHidden ? catchUp : null;
	return (
		<Card ref={landWhenTargeted} className="scroll-mt-28">
			<CardHeader>
				<CardHeading>
					<CardTitle>Up next</CardTitle>
					<CardDescription>
						Suggested steps for where {plant} is now. Add what fits and skip what doesn&apos;t. Nothing here has a due
						date.
					</CardDescription>
					{askEvry ? (
						<button type="button" onClick={askEvry} className={`mt-1.5 text-sm ${LINK}`}>
							Ask Evry about these steps
						</button>
					) : null}
				</CardHeading>
			</CardHeader>
			{intro ? (
				<section aria-labelledby="catch-up-intro" className="mb-4 rounded-md bg-surface-2 px-4 py-3.5">
					<h3 id="catch-up-intro" className="text-[15px] font-semibold text-ink">
						Starting partway through?
					</h3>
					<p className="mt-1 text-md text-text-2 text-pretty">
						{plant} is in Phase {data.phase.phase}, {current}. Steps from earlier phases aren&apos;t in your tasks, so
						nothing from them is waiting on you. If it helps, Catch up lets you mark what you&apos;ve already done and
						skip what doesn&apos;t fit.
					</p>
					<div className="mt-3 flex flex-wrap gap-2">
						<IntentLink href={CATCH_UP_PATH} className={buttonVariants({ variant: "primary", size: "sm" })}>
							Open Catch up
						</IntentLink>
						<Button size="sm" variant="ghost" onClick={() => void notNow()}>
							Not now
						</Button>
					</div>
				</section>
			) : null}
			{ready ? (
				<div className="mb-4 rounded-md bg-green-50 px-4 py-3.5">
					<h3 className="text-[15px] font-semibold text-ink">{current} looks ready</h3>
					<p className="mt-1 text-md text-text-2 text-pretty">
						Every sign for {current} shows Met. Moving to {phaseShort(ready.next.phase)} is your call, whenever it feels
						right. Nothing changes until you do.
					</p>
					<div className="mt-3 flex flex-wrap gap-2">
						<IntentLink href={JOURNEY} className={buttonVariants({ variant: "primary", size: "sm" })}>
							Review on the Journey page
						</IntentLink>
						<Button size="sm" variant="ghost" onClick={() => void dismiss()}>
							Dismiss
						</Button>
					</div>
				</div>
			) : null}
			{data.moved && steps.length ? (
				<div className="mb-2 text-md">
					<p className="font-medium text-ink">You&apos;re now in {current}. Here are the first steps for this phase.</p>
					<IntentLink href="/tasks" className={`mt-0.5 inline-block text-sm ${LINK}`}>
						Want the whole list at once? Add a phase checklist from Tasks.
					</IntentLink>
				</div>
			) : null}
			{steps.length ? (
				<ul className="flex flex-col">
					{steps.map((s) => (
						<StepRow key={s.key} step={s}>
							<Button
								size="sm"
								variant="secondary"
								loading={busy === s.key}
								disabled={busy !== null && busy !== s.key}
								aria-label={`Add: ${s.title}`}
								onClick={() => void choose(s, "add")}
							>
								Add
							</Button>
							<Button
								size="sm"
								variant="ghost"
								disabled={busy !== null}
								aria-label={`Later: ${s.title}`}
								onClick={() => void choose(s, "later")}
							>
								Later
							</Button>
							<Button
								size="sm"
								variant="ghost"
								disabled={busy !== null}
								aria-label={`Not for us: ${s.title}`}
								onClick={() => void choose(s, "decline")}
							>
								Not for us
							</Button>
						</StepRow>
					))}
				</ul>
			) : (
				<p role="status" className="text-md text-text-2">
					{data.handled || gone.size
						? `That's everything for now. More steps will come as ${plant} moves forward.`
						: `Nothing new right now. New steps show up as ${plant} moves forward.`}
				</p>
			)}
			{saved.length ? (
				<SavedForLater steps={saved} count={later}>
					{(s) => (
						<Button
							size="sm"
							variant="secondary"
							loading={busy === s.key}
							disabled={busy !== null && busy !== s.key}
							aria-label={`Add: ${s.title}`}
							onClick={() => void choose(s, "add")}
						>
							Add
						</Button>
					)}
				</SavedForLater>
			) : later ? (
				<p className="mt-3 border-t border-line pt-3 text-sm text-text-3">
					{counted(later, "saved for later", "saved for later")}
				</p>
			) : null}
			{catchUp && !intro ? (
				<p className="mt-3 border-t border-line pt-3 text-sm">
					<IntentLink href={CATCH_UP_PATH} className={LINK}>
						Catch up on earlier phases
					</IntentLink>
				</p>
			) : null}
		</Card>
	);
}

function SavedForLater({
	steps,
	count,
	children,
}: {
	steps: readonly UpNextStep[];
	count: number;
	children: (step: UpNextStep) => ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const list = useId();
	return (
		<div className="mt-3 border-t border-line pt-3">
			<button
				type="button"
				aria-expanded={open}
				aria-controls={list}
				onClick={() => setOpen((o) => !o)}
				className={`text-sm ${LINK}`}
			>
				{counted(count, "saved for later", "saved for later")}
			</button>
			<ul id={list} hidden={!open} className="mt-1 flex flex-col">
				{steps.map((s) => (
					<StepRow key={s.key} step={s}>
						{children(s)}
					</StepRow>
				))}
			</ul>
		</div>
	);
}

function StepRow({ step: s, children }: { step: UpNextStep; children: ReactNode }) {
	return (
		<li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-t border-line py-4 first:border-t-0 max-app-sm:grid-cols-1">
			<div className="min-w-0">
				<p className="text-[15px] font-medium text-ink text-pretty">
					{s.title}
					<span className="font-normal text-text-2"> · {s.reason}</span>
				</p>
				{s.finding ? (
					<p className="mt-1 text-sm text-text-2 text-pretty" data-finding={s.finding.standing}>
						{FINDING[s.finding.standing][0]}
						<IntentLink href={`/intelligence#lens-${s.finding.lens}`} className={LINK}>
							{s.finding.label}
						</IntentLink>
						{FINDING[s.finding.standing][1]}
					</p>
				) : null}
				{s.article ? (
					<p className="mt-1 text-sm text-text-3">
						From “{s.article.title}” · Suggested by {s.article.source.name} ·{" "}
						<IntentLink href={articleHref(s.article)} className={LINK}>
							Read the article
						</IntentLink>
					</p>
				) : null}
			</div>
			<div className="flex flex-wrap items-center gap-1.5">{children}</div>
		</li>
	);
}
