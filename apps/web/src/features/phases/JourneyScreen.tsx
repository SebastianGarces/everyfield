"use client";

import {
	checkReason,
	type Catalog,
	type HistoryResult,
	type JourneyEntry,
	type JourneyState,
	type PhaseNumber,
	type Readiness,
} from "@everyfield/contracts/phases";
import { churchTime, counted, dayText } from "@everyfield/contracts/common";
import type { HistoryEntry } from "@everyfield/contracts/launch";
import { ArrowRight01Icon, Calendar03Icon, Flag02Icon, Route02Icon, StartUp02Icon } from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	Card,
	CardActions,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	PageHeader,
	Select,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { StatusBadge, type Status } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useRef, useState, type ComponentProps } from "react";
import type { PlantFacts } from "@everyfield/contracts/intelligence";
import { FactsSection } from "../intelligence/FactsSection.tsx";
import { ReadinessSection } from "../intelligence/ReadinessSection.tsx";
import { IntelligenceTabs } from "../intelligence/IntelligenceTabs.tsx";
import { declarePhase, movePhase } from "./actions.ts";
import {
	atPhase,
	entryDetail,
	entryTitle,
	isPending,
	pendingDeclaration,
	pendingMove,
	phaseText,
	POST_LAUNCH_MEASURES,
	REASON_MESSAGE,
	refusalMessage,
	requestKeys,
	sent,
	SHORT_NAME,
	withEntry,
	type Journey,
} from "./model.ts";

type Viewer = { accountId: string; name: string };
type MoveDraft = { to: PhaseNumber; reason: string; error: string | null; changed: JourneyState | null };
type JourneyDialog = { kind: "move"; draft: MoveDraft } | { kind: "declare"; to: PhaseNumber } | null;
type LostAttempts = { move: MoveDraft | null; declare: PhaseNumber | null };
type Props = {
	history: HistoryResult;
	catalog: Catalog;
	readiness: Readiness[];
	facts: PlantFacts;
	attendance: number | null;
	launchDates: HistoryEntry[];
	attested: ComponentProps<typeof ReadinessSection>["initial"];
	viewer: Viewer;
};

const STATUS: Record<Readiness["criteria"][number]["status"], { status: Status; label: string }> = {
	met: { status: "positive", label: "Met" },
	not_met: { status: "attention", label: "Not met" },
	unknown: { status: "unknown", label: "Unknown" },
	not_tracked: { status: "unknown", label: "Not tracked" },
};

export function JourneyScreen({
	history,
	catalog,
	readiness,
	facts,
	attendance,
	launchDates,
	attested,
	viewer,
}: Props) {
	const [journey, setJourney] = useState<Journey>({ state: history.state, entries: history.entries });
	const [dialog, setDialog] = useState<JourneyDialog>(null);
	const [receipt, setReceipt] = useState<string | null>(null);
	const [lost, setLost] = useState<LostAttempts>({ move: null, declare: null });
	const keys = useRef<ReturnType<typeof requestKeys> | null>(null);
	const keysNow = () => (keys.current ??= requestKeys(() => crypto.randomUUID()));
	const phase = journey.state.phase;
	const currentReadiness = atPhase(readiness, journey.state.phase, "readiness");
	const actor = { accountId: viewer.accountId, displayName: viewer.name } as JourneyEntry["actor"];
	const busy = journey.entries.some(isPending);

	const openMove = () =>
		setDialog({
			kind: "move",
			draft: lost.move ?? { to: journey.state.phase, reason: "", error: null, changed: null },
		});
	const openDeclare = () => setDialog({ kind: "declare", to: lost.declare ?? 2 });
	const editMove = (draft: MoveDraft | null) => setDialog(draft ? { kind: "move", draft } : null);
	const editDeclare = (to: PhaseNumber | null) => setDialog(to === null ? null : { kind: "declare", to });

	async function submitMove(draft: MoveDraft) {
		const checked = checkReason(draft.reason);
		if (!checked.ok) return editMove({ ...draft, error: REASON_MESSAGE[checked.problem] });
		const before = journey;
		setDialog(null);
		setReceipt(null);
		setLost((l) => ({ ...l, move: null }));
		setJourney(pendingMove(before, draft.to, checked.reason, actor, new Date().toISOString()));
		const intent = ["move", before.state.revision, draft.to, draft.reason] as const;
		const r = await sent(() => movePhase(keysNow().keyFor(intent), before.state.revision, draft.to, draft.reason));
		if (r.status === "lost") setLost((l) => ({ ...l, move: { ...draft, error: null, changed: null } }));
		else keysNow().settle(intent);
		if (r.status === "ok") {
			if (r.value.outcome === "noop") return setReceipt(`No change: already in Phase ${r.value.state.phase}.`);
			return setJourney(withEntry(before, r.value.state, r.value.entry));
		}
		setJourney(before);
		if (r.status === "refused" && r.error.code === "revision_conflict") {
			const changed = r.error.details.state;
			setJourney({ ...before, state: changed });
			return editMove({ ...draft, error: null, changed });
		}
		if (r.status === "refused" && r.error.code === "invalid_reason")
			return editMove({ ...draft, error: refusalMessage(r), changed: null });
		toast({ message: refusalMessage(r), tone: "error" });
	}

	async function submitDeclare(to: PhaseNumber) {
		const before = journey;
		setDialog(null);
		setReceipt(null);
		setLost((l) => ({ ...l, declare: null }));
		setJourney(pendingDeclaration(before, to, actor, new Date().toISOString()));
		const intent = ["declare", before.state.revision, to] as const;
		const r = await sent(() => declarePhase(keysNow().keyFor(intent), before.state.revision, to));
		if (r.status === "lost") setLost((l) => ({ ...l, declare: to }));
		else keysNow().settle(intent);
		if (r.status === "ok") return setJourney(withEntry(before, r.value.state, r.value.entry));
		setJourney(
			r.status === "refused" && r.error.code === "revision_conflict"
				? { ...before, state: r.error.details.state }
				: before,
		);
		toast({ message: refusalMessage(r), tone: "error" });
	}

	return (
		<>
			<PageHeader
				size="xl"
				title="Plant Intelligence"
				subtitle={`Where ${history.plantName} is on the Playbook journey. You decide when to move on.`}
			/>
			<IntelligenceTabs current="journey" />
			<div className="grid grid-cols-[minmax(0,1.9fr)_minmax(0,1.1fr)] items-start gap-5 max-app-md:grid-cols-1">
				<Card>
					<CardHeader>
						<CardHeading>
							<CardTitle>Phase {phase}</CardTitle>
							<CardDescription>{SHORT_NAME[phase]}</CardDescription>
						</CardHeading>
						<CardActions>
							<Button variant="outline" size="sm" disabled={busy} onClick={openMove}>
								Change phase
							</Button>
						</CardActions>
					</CardHeader>
					<Track current={journey.state.phase} />
					<p aria-live="polite" className="mt-4 text-sm font-medium text-ink empty:sr-only">
						{receipt}
					</p>
					{journey.state.declarable ? (
						<div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface-2 px-4 py-3">
							<p className="text-sm text-ink-2">Already further along? Declare your current phase.</p>
							<Button variant="secondary" size="sm" disabled={busy} onClick={openDeclare}>
								Declare phase
							</Button>
						</div>
					) : null}
					<Signs readiness={currentReadiness} />
				</Card>
				<Timeline
					attendance={attendance}
					debrief={facts.debrief}
					entries={journey.entries}
					launchDates={launchDates}
					timeZone={history.timeZone}
				/>
			</div>
			<ReadinessSection initial={attested} viewerName={viewer.name} timeZone={history.timeZone} />
			<FactsSection facts={facts} />
			<Phases catalog={catalog} current={journey.state.phase} />
			{dialog?.kind === "move" ? (
				<MoveDialog
					draft={dialog.draft}
					current={journey.state.phase}
					catalog={catalog}
					readiness={currentReadiness}
					onChange={editMove}
					onSubmit={submitMove}
				/>
			) : null}
			{dialog?.kind === "declare" ? (
				<DeclareDialog to={dialog.to} catalog={catalog} onChange={editDeclare} onSubmit={submitDeclare} />
			) : null}
		</>
	);
}

function Track({ current }: { current: PhaseNumber }) {
	return (
		<div>
			<ol aria-label="Journey" className="grid grid-cols-7 gap-1.5">
				{SHORT_NAME.map((name, i) => (
					<li key={name} aria-current={i === current ? "step" : undefined}>
						<span className="sr-only">
							Phase {i} {name}
							{i < current ? ", earlier" : i === current ? ", current" : ""}
						</span>
						<span
							aria-hidden="true"
							style={i === current ? ({ "--hatch": "var(--ef-green-600)" } as React.CSSProperties) : undefined}
							className={cn(
								"block h-2.5 rounded-pill",
								i < current ? "bg-ink" : i === current ? "hatch bg-green-100" : "bg-surface-2",
							)}
						/>
					</li>
				))}
			</ol>
			<div aria-hidden="true" className="mt-2.5 grid grid-cols-7 gap-1.5 text-xs text-text-3">
				{SHORT_NAME.map((name, i) => (
					<span key={name} className={cn(i === current ? "font-semibold text-ink" : "max-app-sm:invisible")}>
						{name}
					</span>
				))}
			</div>
		</div>
	);
}

function Signs({ readiness }: { readiness: Readiness }) {
	if (readiness.verdict === "terminal")
		return (
			<section className="mt-7" aria-labelledby="signs-heading">
				<h3 id="signs-heading" className="mb-3 text-sm text-text-3">
					Phase 6 is the last phase. It has no exit criteria.
				</h3>
				<PostLaunchMeasures />
			</section>
		);
	return (
		<section className="mt-7" aria-labelledby="signs-heading">
			<h3 id="signs-heading" className="mb-3 text-sm text-text-3">
				Signs that Phase {readiness.phase} is wrapping up
			</h3>
			<ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5 max-app-sm:grid-cols-1">
				{readiness.criteria.map((x) => (
					<li
						key={x.key}
						className="flex flex-col items-start gap-2 rounded-md bg-surface-2 px-3.5 py-3 max-app-sm:flex-row max-app-sm:items-center max-app-sm:justify-between"
					>
						<span className="min-w-0 text-sm text-ink-2">{x.label}</span>
						<StatusBadge size="sm" status={STATUS[x.status].status} className="shrink-0">
							{STATUS[x.status].label}
						</StatusBadge>
					</li>
				))}
			</ul>
			{readiness.measured ? null : (
				<p className="mt-3 text-xs text-text-3">
					Everyfield does not measure these signs yet, so each one reads Unknown. Unknown is not the same as not met.
				</p>
			)}
		</section>
	);
}

function PostLaunchMeasures() {
	return (
		<ul className="flex flex-col gap-2.5">
			{POST_LAUNCH_MEASURES.map((m) => (
				<li
					key={m.key}
					className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-3.5 py-3 max-app-sm:flex-col max-app-sm:items-start"
				>
					<span className="min-w-0">
						<span className="block text-sm text-ink-2">{m.label}</span>
						<span className="mt-0.5 block text-xs text-text-3">{m.note}</span>
					</span>
					<StatusBadge size="sm" status="unknown" className="shrink-0">
						Not measured
					</StatusBadge>
				</li>
			))}
		</ul>
	);
}

type Dated = { kind: "launch_date"; id: string; occurredAt: string; entry: HistoryEntry };
function launchDateTitle(e: HistoryEntry) {
	if (e.change.kind !== "date") return "";
	const { event, from, to } = e.change;
	const day = (d: string | null) => (d ? dayText(d) : "no date");
	if (event === "scheduled") return `Launch Sunday set for ${day(to)}`;
	if (event === "postponed") return `Launch Sunday postponed from ${day(from)}`;
	return `Launch Sunday ${event === "moved" ? "moved" : "rescheduled"} from ${day(from)} to ${day(to)}`;
}

function Timeline({
	attendance,
	debrief,
	entries,
	launchDates,
	timeZone,
}: {
	attendance: number | null;
	debrief: PlantFacts["debrief"];
	entries: JourneyEntry[];
	launchDates: HistoryEntry[];
	timeZone: string;
}) {
	const steps: (JourneyEntry | Dated)[] = [
		...entries,
		...launchDates.map((entry) => ({ kind: "launch_date" as const, id: entry.id, occurredAt: entry.at, entry })),
	].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Journey</CardTitle>
					<CardDescription>Phase moves and Launch dates, each as it happened.</CardDescription>
				</CardHeading>
			</CardHeader>
			<ol className="flex flex-col">
				{steps.toReversed().map((e) =>
					e.kind === "launch_date" ? (
						<li
							key={e.id}
							data-launch-date
							className="flex gap-3 border-t border-line py-3.5 first:border-t-0 first:pt-0"
						>
							<span className="mt-0.5 flex size-7 flex-none items-center justify-center rounded-full bg-surface-2 text-ink-2">
								<Icon icon={Calendar03Icon} size={16} />
							</span>
							<div className="min-w-0 flex-1">
								<p className="font-semibold text-ink">{launchDateTitle(e.entry)}</p>
								{e.entry.change.kind === "date" && e.entry.change.reason ? (
									<p className="mt-1 text-sm break-words whitespace-pre-line text-text-2">{e.entry.change.reason}</p>
								) : null}
								<p className="mt-1 text-xs text-text-3">
									{[e.entry.actor?.displayName, churchTime(e.occurredAt, timeZone)].filter(Boolean).join(" · ")}
								</p>
							</div>
						</li>
					) : (
						<li
							key={e.id}
							aria-busy={isPending(e) || undefined}
							className={cn(
								"flex gap-3 border-t border-line py-3.5 first:border-t-0 first:pt-0",
								isPending(e) && "opacity-60",
							)}
						>
							<span className="mt-0.5 flex size-7 flex-none items-center justify-center rounded-full bg-surface-2 text-ink-2">
								<Icon
									icon={
										e.kind === "movement"
											? Route02Icon
											: e.kind === "creation"
												? Flag02Icon
												: e.kind === "launch_sunday" || e.kind === "gathering"
													? StartUp02Icon
													: ArrowRight01Icon
									}
									size={16}
								/>
							</span>
							<div className="min-w-0 flex-1">
								<p className="font-semibold text-ink">{entryTitle(e)}</p>
								<p className="text-sm text-ink-2">{entryDetail(e)}</p>
								{e.kind === "launch_sunday" ? (
									<p className="text-sm text-ink-2">
										{attendance === null
											? "Attendance not recorded."
											: `${attendance.toLocaleString("en-US")} attended.`}
										{debrief?.submitted &&
											(debrief.missingCount !== null
												? ` ${counted(debrief.missingCount, "guest still needs", "guests still need")} to be entered in People.`
												: " Every guest is in People.")}
									</p>
								) : null}
								{e.kind === "movement" ? (
									<p className="mt-1 text-sm break-words whitespace-pre-line text-text-2">{e.reason}</p>
								) : null}
								<p className="mt-1 text-xs text-text-3">
									{[e.actor?.displayName, isPending(e) ? "Saving" : churchTime(e.occurredAt, timeZone)]
										.filter(Boolean)
										.join(" · ")}
								</p>
							</div>
						</li>
					),
				)}
			</ol>
		</Card>
	);
}

function Phases({ catalog, current }: { catalog: Catalog; current: PhaseNumber }) {
	return (
		<Card className="mt-5">
			<CardHeader>
				<CardHeading>
					<CardTitle>The seven phases</CardTitle>
					<CardDescription>The Playbook&apos;s exit criteria for each phase.</CardDescription>
				</CardHeading>
			</CardHeader>
			<ol className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
				{catalog.phases.map((p) => (
					<li
						key={p.phase}
						aria-current={p.phase === current ? "step" : undefined}
						className={cn(
							"rounded-md px-4 py-3.5",
							p.phase === current ? "bg-green-100 shadow-[inset_0_0_0_1px_var(--ef-green-600)]" : "bg-surface-2",
						)}
					>
						<p className="flex items-baseline justify-between gap-2">
							<span className="font-semibold text-ink">
								{p.phase} · {SHORT_NAME[p.phase]}
							</span>
							{p.phase === current ? <span className="text-xs font-semibold text-green-700">Current</span> : null}
						</p>
						{p.terminal ? (
							<>
								<p className="mt-2 text-sm text-text-3">The last phase. No exit criteria.</p>
								<ul className="mt-2 flex flex-col gap-1 text-sm text-ink-2">
									{POST_LAUNCH_MEASURES.map((m) => (
										<li key={m.key} className="flex gap-2">
											<span aria-hidden="true" className="mt-2 size-1 flex-none rounded-full bg-text-3" />
											<span>
												{m.label}
												<span className="text-text-3"> · Not measured</span>
											</span>
										</li>
									))}
								</ul>
							</>
						) : (
							<ul className="mt-2 flex flex-col gap-1 text-sm text-ink-2">
								{p.criteria.map((x) => (
									<li key={x.key} className="flex gap-2">
										<span aria-hidden="true" className="mt-2 size-1 flex-none rounded-full bg-text-3" />
										<span>
											{x.label}
											{x.softwareOnly ? <span className="text-text-3"> · Everyfield checklist</span> : null}
										</span>
									</li>
								))}
							</ul>
						)}
					</li>
				))}
			</ol>
		</Card>
	);
}

const phaseOptions = (catalog: Catalog, current?: PhaseNumber) =>
	catalog.phases.map((p) => ({
		value: String(p.phase),
		label: `${phaseText(p.phase)}${p.phase === current ? " (current)" : ""}`,
	}));

function MoveDialog({
	draft,
	current,
	catalog,
	readiness,
	onChange,
	onSubmit,
}: {
	draft: MoveDraft;
	current: PhaseNumber;
	catalog: Catalog;
	readiness: Readiness;
	onChange: (draft: MoveDraft | null) => void;
	onSubmit: (draft: MoveDraft) => void;
}) {
	return (
		<Dialog open onOpenChange={(next) => (next ? null : onChange(null))}>
			<DialogContent>
				<DialogHeader
					title="Change phase"
					description="Move forward, back or to any phase. Your reason stays on the journey."
				/>
				<form
					className="contents"
					onSubmit={(event) => {
						event.preventDefault();
						onSubmit(draft);
					}}
				>
					<DialogBody className="flex flex-col gap-5">
						{draft.changed ? (
							<Alert role="alert" tone="warning">
								Someone changed this church while you were reviewing. It is now in {phaseText(draft.changed.phase)}.
								Your reason is kept. Check the move and try again.
							</Alert>
						) : null}
						<Field label="Move to">
							<Select
								value={String(draft.to)}
								onValueChange={(v) => onChange({ ...draft, to: Number(v) as PhaseNumber })}
								options={phaseOptions(catalog, current)}
							/>
						</Field>
						{readiness.verdict !== "terminal" && !readiness.ready ? (
							<div className="rounded-card bg-surface-2 px-4 py-3 text-sm">
								<p className="font-semibold text-ink">
									Advisory: Phase {current} is {readiness.measured ? "not ready yet" : "not measured yet"}
								</p>
								<ul className="mt-2 flex flex-col gap-1.5">
									{readiness.criteria.map((x) => (
										<li key={x.key} className="flex items-center justify-between gap-3 text-ink-2">
											<span>{x.label}</span>
											<StatusBadge size="sm" status={STATUS[x.status].status}>
												{STATUS[x.status].label}
											</StatusBadge>
										</li>
									))}
								</ul>
								<p className="mt-2 text-text-3">You can still move. Nothing moves on its own.</p>
							</div>
						) : null}
						<Field
							label="Reason"
							hint="Up to 2,000 characters. Owners and Admins see it on the journey."
							error={draft.error}
						>
							<Textarea
								value={draft.reason}
								onChange={(event) => onChange({ ...draft, reason: event.target.value, error: null })}
								rows={3}
							/>
						</Field>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="secondary" onClick={() => onChange(null)}>
							Cancel
						</Button>
						<Button type="submit" variant="primary">
							Move to Phase {draft.to}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function DeclareDialog({
	to,
	catalog,
	onChange,
	onSubmit,
}: {
	to: PhaseNumber;
	catalog: Catalog;
	onChange: (to: PhaseNumber | null) => void;
	onSubmit: (to: PhaseNumber) => void;
}) {
	return (
		<Dialog open onOpenChange={(next) => (next ? null : onChange(null))}>
			<DialogContent size="sm">
				<DialogHeader
					title="Declare your current phase"
					description="For a church that was already on its journey when it joined Everyfield. You can do this once."
				/>
				<form
					className="contents"
					onSubmit={(event) => {
						event.preventDefault();
						onSubmit(to);
					}}
				>
					<DialogBody className="flex flex-col gap-4">
						<Field label="Current phase" hint="Earlier phases are not filled in. The journey starts here.">
							<Select
								value={String(to)}
								onValueChange={(v) => onChange(Number(v) as PhaseNumber)}
								options={phaseOptions(catalog)}
							/>
						</Field>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="secondary" onClick={() => onChange(null)}>
							Cancel
						</Button>
						<Button type="submit" variant="primary">
							Declare Phase {to}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
