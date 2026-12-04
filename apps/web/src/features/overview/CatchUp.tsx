"use client";

import { lost } from "@everyfield/contracts/common";
import { DASHBOARD_HOME } from "@everyfield/contracts/identity";
import { Button, Card, Checkbox, IntentLink, PageHeader, toast } from "@everyfield/ui/controls";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { answerCatchUp, dismissCatchUp } from "./actions.ts";
import {
	addedToast,
	articleHref,
	catchUpToast,
	phaseShort,
	phaseText,
	undoneToast,
	type CatchUp,
	type CatchUpChoice,
	type CatchUpStep,
} from "./model.ts";

const FAILED = "Couldn't save that. Try again.";
const LINK = "text-ink underline decoration-green-500 decoration-2 underline-offset-[3px]";
const ON_INK = "text-on-ink hover:bg-on-ink-soft focus-visible:outline-on-ink";
const SUBHEADING =
	"Steps from earlier phases, in case you want them. All optional. Mark what's done, skip what doesn't fit, or add anything you still want to do.";

export function CatchUpList({ data }: { data: CatchUp }) {
	const router = useRouter();
	const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
	const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
	const [busy, setBusy] = useState(false);
	const groups = data.groups
		.map((g) => ({ ...g, steps: g.steps.filter((s) => !gone.has(s.key)) }))
		.filter((g) => g.steps.length);
	const picked = groups.flatMap((g) => g.steps.filter((s) => selected.has(s.key)).map((s) => s.key));

	const hide = (keys: readonly string[], hidden: boolean) =>
		setGone((g) => {
			const n = new Set(g);
			for (const k of keys)
				if (hidden) n.add(k);
				else n.delete(k);
			return n;
		});
	const pick = (keys: readonly string[], on: boolean) =>
		setSelected((s) => {
			const n = new Set(s);
			for (const k of keys)
				if (on) n.add(k);
				else n.delete(k);
			return n;
		});

	async function undo(keys: readonly string[]) {
		const r = await answerCatchUp(crypto.randomUUID(), keys, "restore").catch(() => lost);
		if (r.status !== "ok") return void toast({ tone: "error", message: "Couldn't undo that. Try again." });
		hide(keys, false);
		toast({ tone: "success", message: undoneToast(keys.length) });
	}

	async function answer(keys: readonly string[], choice: CatchUpChoice) {
		setBusy(true);
		hide(keys, true);
		const r = await answerCatchUp(crypto.randomUUID(), keys, choice).catch(() => lost);
		setBusy(false);
		if (r.status !== "ok") {
			hide(keys, false);
			return void toast({ tone: "error", message: FAILED });
		}
		pick(keys, false);
		if (choice === "add") {
			const [task] = r.value.tasks;
			const href = keys.length === 1 && task ? `/tasks?task=${encodeURIComponent(task.id)}` : "/tasks";
			return void toast({
				tone: "success",
				message: addedToast(keys.length),
				action: { label: "View", onSelect: () => router.push(href) },
			});
		}
		toast({
			tone: "success",
			message: catchUpToast(choice, keys.length),
			action: { label: "Undo", onSelect: () => void undo(keys) },
		});
	}

	async function close() {
		setBusy(true);
		await dismissCatchUp(crypto.randomUUID()).catch(() => lost);
		router.push(DASHBOARD_HOME);
	}

	return (
		<div className="flex flex-col gap-5 pb-24">
			<PageHeader
				title="Catch up"
				breadcrumb={[{ label: "Overview", href: DASHBOARD_HOME }, { label: "Catch up" }]}
				subtitle={SUBHEADING}
				actions={
					<Button variant="secondary" size="sm" disabled={busy} onClick={() => void close()}>
						Close Catch up
					</Button>
				}
				className="mb-0"
			/>
			{groups.length ? (
				groups.map((g) => {
					const keys = g.steps.map((s) => s.key);
					const chosen = keys.filter((k) => selected.has(k)).length;
					return (
						<Card key={g.phase.phase} aria-labelledby={`catch-up-${g.phase.phase}`}>
							<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
								<h2 id={`catch-up-${g.phase.phase}`} className="text-title-sm text-ink">
									{phaseText(g.phase.phase)}
								</h2>
								<Checkbox
									label={`Select all in ${phaseShort(g.phase.phase)}`}
									className="py-1"
									checked={chosen === keys.length ? true : chosen ? "indeterminate" : false}
									disabled={busy}
									onCheckedChange={() => pick(keys, chosen !== keys.length)}
								/>
							</div>
							<ul className="mt-2 flex flex-col">
								{g.steps.map((s) => (
									<Row
										key={s.key}
										step={s}
										checked={selected.has(s.key)}
										busy={busy}
										onCheck={(on) => pick([s.key], on)}
										onAdd={() => void answer([s.key], "add")}
									/>
								))}
							</ul>
						</Card>
					);
				})
			) : (
				<Card>
					<p role="status" className="text-md text-text-2">
						{"You're all caught up. Nothing left from earlier phases."}
					</p>
				</Card>
			)}
			{picked.length ? (
				<div
					role="toolbar"
					aria-label="Selected steps"
					className="sticky bottom-4 z-10 flex flex-wrap items-center gap-2 rounded-card bg-ink py-2 pr-2 pl-4 text-on-ink shadow-pop"
				>
					<span className="flex-1 font-medium app-sm:min-w-32" aria-live="polite">
						{picked.length} selected
					</span>
					<div className="flex flex-wrap items-center gap-1 max-app-sm:grid max-app-sm:basis-full max-app-sm:grid-cols-3">
						<Button
							variant="ghost"
							size="sm"
							className={`${ON_INK} font-semibold`}
							disabled={busy}
							onClick={() => void answer(picked, "done")}
						>
							Already done
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className={`${ON_INK} font-semibold`}
							disabled={busy}
							onClick={() => void answer(picked, "decline")}
						>
							Not for us
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className={ON_INK}
							disabled={busy}
							onClick={() => void answer(picked, "add")}
						>
							Add to tasks
						</Button>
					</div>
				</div>
			) : null}
		</div>
	);
}

function Row({
	step,
	checked,
	busy,
	onCheck,
	onAdd,
}: {
	step: CatchUpStep;
	checked: boolean;
	busy: boolean;
	onCheck: (on: boolean) => void;
	onAdd: () => void;
}) {
	return (
		<li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border-t border-line py-3.5 first:border-t-0">
			<label className="-m-3 grid size-11 place-items-center">
				<Checkbox
					aria-label={`Select ${step.title}`}
					checked={checked}
					disabled={busy}
					onCheckedChange={(v) => onCheck(v === true)}
				/>
			</label>
			<p className="pt-px text-[15px] text-ink text-pretty">
				<span className="font-medium">{step.title}</span>
				<span className="text-text-2"> · {step.reason}</span>
				{step.article ? (
					<span className="text-sm text-text-3">
						{" · "}
						<IntentLink href={articleHref(step.article)} className={`${LINK} whitespace-nowrap`}>
							Read the article
						</IntentLink>
					</span>
				) : null}
			</p>
			<Button size="sm" variant="secondary" disabled={busy} aria-label={`Add: ${step.title}`} onClick={onAdd}>
				Add
			</Button>
		</li>
	);
}
