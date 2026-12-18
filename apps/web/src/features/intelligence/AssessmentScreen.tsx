"use client";

import { citesVisionInterval, focusDays, visionInterval } from "./focus-days.ts";
import { submittedGuestBalance } from "../../components/launch-guests.ts";
import { counted, dayText, lost } from "@everyfield/contracts/common";
import type {
	Assessment,
	AssessmentView,
	CitationView,
	EvidenceFact,
	LensTile as Lens,
	OwnFeedback,
	PlantFacts,
} from "@everyfield/contracts/intelligence";
import { coldStartGuidance } from "@everyfield/contracts/intelligence";
import {
	Analytics01Icon,
	HelpCircleIcon,
	MagicWand01Icon,
	UserCheck01Icon,
	ArrowRight01Icon,
	ThumbsDownIcon,
	ThumbsUpIcon,
} from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Dialog,
	DialogBody,
	DialogContent,
	DialogHeader,
	InsightCard,
	InsightMetric,
	InsightCount,
	InsightFooter,
	InsightPill,
	InsightText,
	InsightTitle,
	InsightTop,
	PageHeader,
	Spinner,
	StatePanel,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { cn, Icon, observeIntersection, useEveryMinute } from "@everyfield/ui/foundations";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LENS_ICON } from "../../components/lens-icons.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { markAssessmentSeen, submitAssessmentFeedback } from "./assessment-actions.ts";
import type { ActionOutcome } from "./assessment-model.ts";
import { resolveAssessmentCitation } from "./fetch.ts";
import {
	CRITERION,
	deltaText,
	factText,
	firstAssessmentText,
	launchDistanceText,
	newestText,
	QUALITY,
	SEVERITY_LABEL,
	STANDING,
	stoppedText,
} from "./assessment-model.ts";
import { phaseText, SHORT_NAME } from "../phases/model.ts";
import { OutOfDate } from "./OutOfDate.tsx";
import { CitationBody } from "./CitationBody.tsx";
import { IntelligenceTabs } from "./IntelligenceTabs.tsx";
import { loadProblem, failedIcon } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

type Props = { view: AssessmentView; facts: PlantFacts; outOfDate: boolean };
type Point = Assessment["focus"];

const FRESHNESS_RULE =
	"It goes out of date when a record it counts changes: commitments, held meetings and attendance, follow-ups, ministry roles, training or your answers.";

const QUALITY_ICON = { measured: Analytics01Icon, attested: UserCheck01Icon, unknown: HelpCircleIcon };

export function AssessmentScreen({ view, facts, outOfDate }: Props) {
	const current = view.current;
	const { firstService, debrief } = facts;
	return (
		<>
			<PageHeader
				size="xl"
				title="Plant Intelligence"
				subtitle={
					current
						? `${phaseText(current.phase)} assessment, measured ${dayText(current.measuredOn)} against rubric ${current.rubricVersion}.`
						: "Where your church stands on the road to Launch Sunday."
				}
			/>
			<IntelligenceTabs current="overview" />
			{firstService?.path === "launch_sunday" && firstService.heldOn ? (
				<p className="mb-5 text-md text-text-2">
					<b className="font-semibold text-ink">
						Launch Sunday held {dayText(firstService.heldOn, { weekday: "short" })}.
					</b>{" "}
					{firstService.attendance === null || firstService.attendance === undefined ? (
						"Attendance not recorded."
					) : (
						<span className="whitespace-nowrap">{firstService.attendance.toLocaleString("en-US")} attended.</span>
					)}
					{debrief?.submitted ? ` ${submittedGuestBalance(debrief.missingCount)}` : null}
				</p>
			) : null}
			{current ? (
				<Current view={view} assessment={current} outOfDate={outOfDate} />
			) : (
				<ColdStart view={view} facts={facts} />
			)}
		</>
	);
}

const citations = createRead((runId: string, key: string) => resolveAssessmentCitation(runId, key), {
	failed: (): ActionOutcome<CitationView> | ReadFailure => lost,
});

function Current({
	view,
	assessment: a,
	outOfDate,
}: {
	view: AssessmentView;
	assessment: Assessment;
	outOfDate: boolean;
}) {
	const [citation, setCitation] = useState<{ key: string; label: string } | null>(null);
	const runId = a.runId;
	const markSeen = useMemo(
		() =>
			view.seen
				? undefined
				: observeIntersection<HTMLDivElement>((entry, stop) => {
						if (!entry.isIntersecting) return;
						stop();
						void markAssessmentSeen(runId).catch(() => {});
					}),
		[runId, view.seen],
	);
	const open = (key: string, label: string) => {
		citations.prefetch(a.runId, key);
		setCitation({ key, label });
	};
	const feedback = new Map(view.feedback.map((f) => [f.ordinal, f]));
	const concerns = new Set(a.concerns.map((c) => c.ordinal));
	const later = newestText(view.newest, true);
	const otherPhase = view.currentPhase !== a.phase ? view.currentPhase : null;
	const point = (p: Point, ordinal: number) => ({
		p,
		ordinal,
		feedback: feedback.get(ordinal) ?? null,
		concern: concerns.has(ordinal),
	});
	return (
		<div ref={markSeen} className="flex flex-col gap-5">
			<div className="grid grid-cols-[minmax(0,1.9fr)_minmax(0,1.1fr)] gap-5 max-app-lg:grid-cols-1">
				<Card as="section" aria-label="About this assessment" data-phase={a.phase}>
					<div className="flex flex-col gap-4 max-app-sm:gap-2">
						<div>
							<h2 className="font-title text-title-md leading-tight text-ink">{phaseText(a.phase)} assessment</h2>
							<p className="mt-1 text-sm text-ink-2">
								As of {dayText(a.measuredOn)}
								{a.ageDays ? ` · ${counted(a.ageDays, "day")} ago` : " · today"}
								{a.daysToLaunch !== null ? ` · ${launchDistanceText(a.daysToLaunch)}` : ""}
							</p>
						</div>
						<ol aria-label={phaseText(a.phase)} className="grid grid-cols-7 gap-1.5 text-xs text-text-3">
							{SHORT_NAME.map((name, index) => (
								<li key={name} aria-current={index === a.phase ? "step" : undefined}>
									<span
										aria-hidden="true"
										className={cn(
											"block h-2.5 rounded-pill app-sm:mb-2.5",
											index < a.phase
												? "bg-ink"
												: index === a.phase
													? "hatch bg-green-100 [--hatch:var(--ef-green-600)]"
													: "bg-surface-2",
										)}
									/>
									<span className={cn("max-app-sm:sr-only", index === a.phase && "font-semibold text-ink")}>
										{name}
									</span>
								</li>
							))}
						</ol>

						{otherPhase !== null ? (
							<Alert tone="warning" data-current-phase={otherPhase}>
								Your church is now in <b>{phaseText(otherPhase)}</b>. This assessment was written for Phase {a.phase},
								so its criteria and standings are Phase {a.phase}&apos;s, not Phase {otherPhase}&apos;s.
							</Alert>
						) : null}
						{outOfDate ? (
							<OutOfDate key={a.runId} assessment={a} newest={view.newest} />
						) : later ? (
							<p role="status" className="text-sm text-text-2" data-newest={view.newest?.state}>
								{later}
							</p>
						) : null}
						<p className="text-xs text-text-2">{FRESHNESS_RULE}</p>
						<p className="text-sm text-ink-2 text-pretty">{a.summary}</p>
						{a.criteria.length ? (
							<ul
								aria-labelledby="criteria-heading"
								className="grid grid-cols-5 gap-2 max-app-md:grid-cols-2 max-app-sm:grid-cols-1 max-app-sm:gap-1"
							>
								{a.criteria.map((x) => (
									<li
										key={x.key}
										className="flex flex-col items-start gap-2 rounded-md bg-surface-raised p-3 text-xs text-ink max-app-sm:flex-row max-app-sm:items-center max-app-sm:justify-between max-app-sm:bg-transparent max-app-sm:p-0"
									>
										{x.label}
										<StatusBadge size="sm" status={CRITERION[x.status].status}>
											{CRITERION[x.status].label}
										</StatusBadge>
									</li>
								))}
							</ul>
						) : null}
					</div>
				</Card>
				<Focus {...point(a.focus, 0)} runId={a.runId} onCite={open} />
			</div>
			<Lenses lenses={a.lenses} onCite={open} />
			<div className="grid grid-cols-2 items-start gap-5 max-app-lg:grid-cols-1">
				<Card as="section" aria-labelledby="supporting-heading">
					<CardHeader>
						<CardHeading>
							<CardTitle id="supporting-heading">Also worth your attention</CardTitle>
							<CardDescription>Two more points from this assessment.</CardDescription>
						</CardHeading>
					</CardHeader>
					<ol className="grid grid-cols-2 gap-4 max-app-lg:grid-cols-1">
						{a.supporting.map((p, i) => (
							<PointRow key={i} {...point(p, i + 1)} runId={a.runId} onCite={open} />
						))}
					</ol>
				</Card>
				<Card as="section" aria-labelledby="quality-heading">
					<CardHeader>
						<CardHeading>
							<CardTitle id="quality-heading">
								Measured, attested or Unknown. Unknown is not the same as weak.
							</CardTitle>
						</CardHeading>
					</CardHeader>
					<dl className="flex flex-col gap-4 text-sm">
						{(["measured", "attested", "unknown"] as const).map((quality) => (
							<div
								key={quality}
								className="grid grid-cols-[100px_1fr] items-start gap-3 max-app-sm:grid-cols-1 max-app-sm:gap-1"
							>
								<dt className="flex items-center gap-1.5 font-medium text-ink">
									<Icon icon={QUALITY_ICON[quality]} className="size-3.5" />
									{QUALITY[quality].label}
								</dt>
								<dd className="text-text-2">{QUALITY[quality].note}</dd>
							</div>
						))}
					</dl>
				</Card>
			</div>
			<div className="grid grid-cols-2 items-start gap-5 max-app-md:grid-cols-1">
				<Card as="section" aria-labelledby="positives-heading">
					<CardHeader>
						<CardHeading>
							<CardTitle id="positives-heading">What&apos;s going well</CardTitle>
							<CardDescription>Strengths this assessment found, kept apart from what needs attention.</CardDescription>
						</CardHeading>
					</CardHeader>
					{a.positives.length ? (
						<ol className="flex flex-col">
							{a.positives.map((p, i) => (
								<PointRow key={i} {...point(p, i + 3)} runId={a.runId} onCite={open} />
							))}
						</ol>
					) : (
						<p className="text-sm text-text-3">This assessment didn&apos;t name a strength this time.</p>
					)}
				</Card>
				<Changes delta={a.delta} />
			</div>
			<Criteria assessment={a} onCite={open} />
			{citation ? <CitationDialog runId={a.runId} citation={citation} onClose={() => setCitation(null)} /> : null}
		</div>
	);
}

function Changes({ delta }: { delta: Assessment["delta"] }) {
	return (
		<Card as="section" aria-labelledby="changes-heading" data-delta={delta ? delta.changed.length : "first"}>
			<CardHeader>
				<CardHeading>
					<CardTitle id="changes-heading">What changed</CardTitle>
					<CardDescription>{deltaText(delta)}</CardDescription>
				</CardHeading>
			</CardHeader>
			{delta?.changed.length ? (
				<div className="overflow-x-auto">
					<table className="w-full text-sm">
						<caption className="sr-only">Measured facts that changed, with the earlier and the new value</caption>
						<thead>
							<tr className="text-left text-xs text-text-3">
								<th scope="col" className="pb-2 font-semibold">
									Fact
								</th>
								<th scope="col" className="pb-2 pl-3 font-semibold">
									{dayText(delta.previousMeasuredOn, { year: "never" })}
								</th>
								<th scope="col" className="pb-2 pl-3 font-semibold">
									Now
								</th>
							</tr>
						</thead>
						<tbody>
							{delta.changed.map((x) => (
								<tr key={x.key} className="border-t border-line align-top">
									<th scope="row" className="py-2 text-left font-normal text-ink-2">
										{x.label}
									</th>
									<td className="py-2 pl-3 text-text-3 tabular-nums">{factText(x.before)}</td>
									<td className="py-2 pl-3 font-medium text-ink tabular-nums">{factText(x.after)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : null}
		</Card>
	);
}

type PointProps = {
	p: Point;
	ordinal: number;
	runId: string;
	feedback: OwnFeedback | null;
	concern: boolean;
	onCite: (key: string, label: string) => void;
};

function Focus({ p, ordinal, runId, feedback, concern, onCite }: PointProps) {
	const result = useRead(citesVisionInterval(p) ? citations : null, runId, visionInterval).value;
	const metric = focusDays(result?.status === "ok" ? result.value : undefined);
	return (
		<InsightCard
			tone={p.severity === "high" ? "rose" : "sage"}
			aria-labelledby="focus-heading"
			id="focus"
			className="min-h-[382px]"
			data-point={ordinal}
		>
			<InsightTop>
				<InsightPill icon={MagicWand01Icon}>Main focus</InsightPill>
				<InsightCount>{SEVERITY_LABEL[p.severity]}</InsightCount>
			</InsightTop>
			{metric ? <InsightMetric value={`${metric.days} d`} unit={metric.label} /> : null}
			<InsightTitle id="focus-heading">{p.title}</InsightTitle>
			<InsightText>{p.body}</InsightText>
			{concern ? <ConcernNote ordinal={ordinal} runId={runId} light /> : null}
			<InsightFooter className="flex-col items-start gap-1 pt-2">
				<Citations citations={p.citations} onCite={onCite} variant="light" />
				<Feedback runId={runId} ordinal={ordinal} initial={feedback} light />
			</InsightFooter>
		</InsightCard>
	);
}

function PointRow({ p, ordinal, runId, feedback, concern, onCite }: PointProps) {
	return (
		<li
			className={cn(
				"flex min-w-0 flex-col gap-2 border-line",
				ordinal > 2
					? "border-t py-4 first:border-t-0 first:pt-0"
					: "max-app-lg:border-t max-app-lg:pt-4 max-app-lg:first:border-t-0 max-app-lg:first:pt-0",
			)}
			data-point={ordinal}
		>
			<p className="flex flex-wrap items-center justify-between gap-2">
				<span className="font-semibold text-ink">{p.title}</span>
				<StatusBadge
					size="sm"
					status={p.severity === "info" ? "positive" : p.severity === "low" ? "measured" : "attention"}
				>
					{SEVERITY_LABEL[p.severity]}
				</StatusBadge>
			</p>
			<p className="text-sm text-ink-2 text-pretty">{p.body}</p>
			{concern ? <ConcernNote ordinal={ordinal} runId={runId} /> : null}
			<Citations citations={p.citations} onCite={onCite} />
			<Feedback runId={runId} ordinal={ordinal} initial={feedback} />
		</li>
	);
}

function ConcernNote({ ordinal, runId, light }: { ordinal: number; runId: string; light?: boolean }) {
	return (
		<p
			data-concern={`${runId}:${ordinal}`}
			className={cn("mt-2 text-xs", light ? "text-[var(--on-3)]" : "text-text-3")}
		>
			A concern: an organization you share Plant Intelligence findings with sees it too, as counts only.
		</p>
	);
}

function Citations({
	citations,
	onCite,
	variant = "secondary",
}: {
	citations: Point["citations"];
	onCite: (key: string, label: string) => void;
	variant?: "secondary" | "light";
}) {
	return (
		<ul aria-label="Evidence" className="flex flex-wrap gap-2">
			{citations.map((c) => (
				<li key={c.key}>
					<Button
						type="button"
						size="sm"
						variant={variant}
						data-citation={c.key}
						onClick={() => onCite(c.key, c.label)}
					>
						{c.label}
					</Button>
				</li>
			))}
		</ul>
	);
}

function Feedback({
	runId,
	ordinal,
	initial,
	light,
}: {
	runId: string;
	ordinal: number;
	initial: OwnFeedback | null;
	light?: boolean;
}) {
	const [saved, setSaved] = useState(initial);
	const [writing, setWriting] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	async function save(rating: OwnFeedback["rating"], comment: string, close: boolean) {
		const before = saved;
		setBusy(true);
		setSaved({
			ordinal,
			rating,
			comment: comment.trim() || null,
			recordedAt: before?.recordedAt ?? (new Date().toISOString() as OwnFeedback["recordedAt"]),
		});
		const r: ActionOutcome<{ feedback: OwnFeedback | null }> = await submitAssessmentFeedback({
			runId,
			ordinal,
			rating,
			comment,
		}).catch(() => lost);
		setBusy(false);
		if (r.status === "ok" && r.value.feedback) {
			setSaved(r.value.feedback);
			if (close) setWriting(null);
			return;
		}
		setSaved(before);
		toast({ message: "Your feedback wasn't saved. Try again in a moment.", tone: "error" });
	}
	const muted = light ? "text-[var(--on-3)]" : "text-text-3";
	const rate = (rating: OwnFeedback["rating"]) => {
		if (rating === "not_useful" && writing === null) setWriting(saved?.comment ?? "");
		void save(rating, saved?.comment ?? "", false);
	};
	return (
		<div className="flex w-full flex-col gap-2" data-feedback={saved?.rating ?? "none"}>
			<div className="flex flex-wrap items-center gap-2">
				<span className={cn("text-xs", muted)}>Was this useful?</span>
				<Button
					type="button"
					size="sm"
					variant="ghost"
					aria-pressed={saved?.rating === "useful"}
					disabled={busy}
					onClick={() => rate("useful")}
					className={cn(saved?.rating === "useful" && "font-semibold")}
				>
					<Icon icon={ThumbsUpIcon} size={16} />
					Useful
				</Button>
				<Button
					type="button"
					size="sm"
					variant="ghost"
					aria-pressed={saved?.rating === "not_useful"}
					disabled={busy}
					onClick={() => rate("not_useful")}
					className={cn(saved?.rating === "not_useful" && "font-semibold")}
				>
					<Icon icon={ThumbsDownIcon} size={16} />
					Not useful
				</Button>
				{saved && writing === null ? (
					<Button type="button" size="sm" variant="ghost" onClick={() => setWriting(saved.comment ?? "")}>
						{saved.comment ? "Edit comment" : "Add a comment"}
					</Button>
				) : null}
			</div>
			{saved?.comment && writing === null ? (
				<p className={cn("text-sm whitespace-pre-line", light ? "text-[var(--on-2)]" : "text-ink-2")} data-comment>
					Your comment: {saved.comment}
				</p>
			) : null}
			{writing !== null && saved ? (
				<form
					className="flex w-full flex-col gap-2"
					onSubmit={(event) => {
						event.preventDefault();
						void save(saved.rating, writing, true);
					}}
				>
					<label className="sr-only" htmlFor={`comment-${ordinal}`}>
						Comment
					</label>
					<Textarea
						id={`comment-${ordinal}`}
						rows={2}
						maxLength={1000}
						value={writing}
						placeholder="What would have made this more useful? Only you can see this."
						onChange={(event) => setWriting(event.target.value)}
					/>
					<div className="flex gap-2">
						<Button type="submit" size="sm" variant="primary" disabled={busy}>
							Save comment
						</Button>
						<Button type="button" size="sm" variant="secondary" onClick={() => setWriting(null)}>
							Cancel
						</Button>
					</div>
				</form>
			) : null}
		</div>
	);
}

function Lenses({ lenses, onCite }: { lenses: Lens[]; onCite: (key: string, label: string) => void }) {
	return (
		<section aria-labelledby="lenses-heading">
			<div className="mt-2.5 mb-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
				<h2 id="lenses-heading" className="font-display text-[26px] leading-[1.45] tracking-[-0.02em] text-ink">
					Eight critical success factors
				</h2>
				<div className="flex flex-wrap gap-3">
					{Array.from(new Set(lenses.map((lens) => lens.standing))).map((key) => (
						<StatusBadge key={key} size="sm" status={STANDING[key].status}>
							{STANDING[key].label}
						</StatusBadge>
					))}
				</div>
			</div>
			<ul className="grid grid-cols-4 gap-5 max-app-lg:grid-cols-2 max-app-sm:grid-cols-1">
				{lenses.map((l) => (
					<LensTile key={l.key} lens={l} onCite={onCite} />
				))}
			</ul>
		</section>
	);
}

function LensTile({ lens, onCite }: { lens: Lens; onCite: (key: string, label: string) => void }) {
	const standing = STANDING[lens.standing];
	const unknown = lens.quality === "unknown";
	return (
		<li
			id={`lens-${lens.key}`}
			data-lens={lens.key}
			data-quality={lens.quality}
			data-standing={lens.standing}
			className={cn(
				"flex min-h-[176px] scroll-mt-24 flex-col gap-3 rounded-card p-[18px]",
				unknown ? "border-[1.5px] border-dashed border-line-2" : "border border-line bg-surface-raised shadow-card",
			)}
		>
			<div className="flex flex-wrap items-center gap-2.5">
				<span
					className={cn(
						"grid size-[34px] place-items-center rounded-pill",
						standing.status === "positive"
							? "bg-green-100 text-green-700"
							: standing.status === "attention"
								? "bg-amber-100 text-amber-600"
								: standing.status === "risk"
									? "bg-magenta-100 text-magenta-600"
									: "bg-surface-2 text-ink-2",
					)}
				>
					<Icon icon={LENS_ICON[lens.key]} size={18} />
				</span>
				<h3 className="min-w-20 flex-1 font-sans text-[15px] font-semibold text-balance text-ink">{lens.label}</h3>
				<StatusBadge size="sm" status={standing.status}>
					{standing.label}
				</StatusBadge>
			</div>
			<LensNote lens={lens} onCite={onCite} />
			<p className="mt-auto flex items-center justify-between gap-2 text-xs text-text-3">
				<span className="order-last ml-auto inline-flex items-center gap-1.5 font-medium text-ink-2">
					<Icon icon={QUALITY_ICON[lens.quality]} className="size-3.5" />
					{QUALITY[lens.quality].label}
				</span>
				{lens.points.length ? (
					<a href="#focus" className="hover:text-ink">
						{`${counted(lens.points.length, "point cites", "points cite")} this`}
					</a>
				) : null}
			</p>
		</li>
	);
}

function LensNote({ lens, onCite }: { lens: Lens; onCite: (key: string, label: string) => void }) {
	if (lens.quality === "unknown")
		return (
			<p className="text-sm text-text-2">
				We don&apos;t have enough information to assess {lens.label.toLowerCase()} yet.
				{lens.attestations.length ? (
					<>
						{" "}
						<Link href="/intelligence/attestations" className="font-medium text-ink underline">
							Answer {lens.attestations.length === 1 ? "the question" : `${lens.attestations.length} questions`}
						</Link>
					</>
				) : null}
			</p>
		);
	return (
		<ul className="flex flex-col text-sm leading-normal text-text-2">
			{lens.evidence.map((e) => (
				<li key={e.key}>
					<FactButton fact={e} onCite={onCite} />
				</li>
			))}
			{lens.attestations.map((s) => (
				<li key={s.key}>
					{s.label}:{" "}
					<b className="font-semibold text-ink">
						{s.answered && s.asOf ? `answered ${dayText(s.asOf)}` : "not answered"}
					</b>
					{s.needsRenewing ? <span className="text-amber-600"> · needs renewing</span> : null}
				</li>
			))}
		</ul>
	);
}

function FactButton({ fact: e, onCite }: { fact: EvidenceFact; onCite: (key: string, label: string) => void }) {
	return (
		<button
			type="button"
			className="text-left hover:text-ink"
			data-citation={e.key}
			onClick={() => onCite(e.key, e.label)}
		>
			{e.label}: <b className="font-semibold text-ink">{factText(e.value)}</b>
		</button>
	);
}

function Criteria({ assessment: a, onCite }: { assessment: Assessment; onCite: (key: string, label: string) => void }) {
	return (
		<Card as="section" aria-labelledby="criteria-heading">
			<CardHeader>
				<CardHeading>
					<CardTitle id="criteria-heading">Phase {a.phase} exit criteria</CardTitle>
					<CardDescription>
						{SHORT_NAME[a.phase]}, as this assessment measured them on {dayText(a.measuredOn)}. Unknown is not the same
						as not met.
					</CardDescription>
				</CardHeading>
			</CardHeader>
			{a.criteria.length ? (
				<ul className="flex flex-col">
					{a.criteria.map((x) => (
						<li
							key={x.key}
							data-criterion={x.key}
							data-status={x.status}
							className="flex items-start justify-between gap-4 border-t border-line py-3.5 first:border-t-0 first:pt-0 max-app-sm:flex-col max-app-sm:gap-2"
						>
							<div className="min-w-0">
								<p className="font-medium text-ink">{x.label}</p>
								{x.evidence.length ? (
									<ul aria-label="Evidence" className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-2">
										{x.evidence.map((e) => (
											<li key={e.key}>
												<FactButton fact={e} onCite={onCite} />
											</li>
										))}
									</ul>
								) : (
									<p className="mt-1 text-sm text-text-3">Everyfield doesn&apos;t measure this one yet.</p>
								)}
							</div>
							<StatusBadge size="sm" status={CRITERION[x.status].status} className="shrink-0">
								{CRITERION[x.status].label}
							</StatusBadge>
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-text-3">Phase 6 is the last phase. It has no exit criteria.</p>
			)}
		</Card>
	);
}

function CitationDialog({
	runId,
	citation,
	onClose,
}: {
	runId: string;
	citation: { key: string; label: string };
	onClose: () => void;
}) {
	const result = useRead(citations, runId, citation.key).value;
	return (
		<Dialog open onOpenChange={(next) => (next ? null : onClose())}>
			<DialogContent size="sm">
				<DialogHeader title={citation.label} description="From this assessment's own saved evidence." />
				<DialogBody className="flex flex-col gap-3" data-citation-view={citation.key}>
					{!result ? (
						<p className="flex items-center gap-2 text-sm text-text-2" role="status">
							<Spinner size={16} /> Opening the evidence
						</p>
					) : result.status !== "ok" ? (
						<StatePanel tone="error" title="We couldn't open this evidence" icon={failedIcon(result)} headingLevel="h3">
							{loadProblem(result, "Nothing was changed. Close this and try again in a moment.")}
						</StatePanel>
					) : (
						<CitationBody view={result.value} />
					)}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}

function ColdStart({ view, facts }: { view: AssessmentView; facts: PlantFacts }) {
	const router = useRouter();
	useEveryMinute(view.newest?.state === "preparing" || view.newest?.state === "deferred", () => router.refresh());
	const { results, steps, noSteps } = coldStartGuidance(view.newest, facts, view.currentPhase);
	const { title, body } = firstAssessmentText(view.newest, view.currentPhase);
	return (
		<div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-5 max-app-md:grid-cols-1">
			<Card as="section" data-cold-start={view.newest?.state ?? "not_generated"}>
				<StatePanel tone="neutral" title={title} headingLevel="h2">
					{body} {stoppedText(view.newest)} {results}
				</StatePanel>
			</Card>
			<Card as="section" aria-labelledby="next-heading">
				<CardHeader>
					<CardHeading>
						<CardTitle id="next-heading">Next steps from your records</CardTitle>
						<CardDescription>What Everyfield has measured so far points here. You choose what to do.</CardDescription>
					</CardHeading>
				</CardHeader>
				{steps.length ? (
					<ul className="flex flex-col">
						{steps.map((s) => (
							<li key={s.title} className="border-t border-line first:border-t-0">
								<Link href={s.href} className="flex items-center gap-3 py-3 hover:text-ink">
									<span className="min-w-0 flex-1">
										<span className="block font-medium text-ink">{s.title}</span>
										<span className="block text-sm text-text-2">{s.detail}</span>
									</span>
									<Icon icon={ArrowRight01Icon} size={16} className="flex-none text-text-3" />
								</Link>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-text-3">{noSteps}</p>
				)}
			</Card>
		</div>
	);
}
