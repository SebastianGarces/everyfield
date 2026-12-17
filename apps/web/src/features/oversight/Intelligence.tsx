"use client";

import { counted, lost } from "@everyfield/contracts/common";
import type { IntelligenceGroup, IntelligencePattern, Level } from "@everyfield/contracts/oversight";
import { LEVELS, patternText } from "@everyfield/contracts/oversight";
import {
	ArrowRight01Icon,
	MagicWand01Icon,
	ShieldUserIcon,
	Refresh01Icon,
	ThumbsDownIcon,
	ThumbsUpIcon,
	UserGroupIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	InsightCard,
	InsightCount,
	InsightMetric,
	InsightPill,
	InsightTitle,
	InsightTop,
	PageHeader,
	Dialog,
	DialogTrigger,
	DialogClose,
	DialogFooter,
	DialogBody,
	DialogContent,
	DialogHeader,
	Card,
	CardIcon,
	EmptyState,
	InlineAlert,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import Link from "next/link";
import { useState, useTransition } from "react";
import { writeAddress } from "../../components/location.ts";
import { ratePattern, refreshIntelligence } from "./actions.ts";
import { totals, type Report } from "./report.ts";
import { ViewTabs } from "./ViewTabs.tsx";
import { Results } from "./Results.tsx";
import {
	plantsByLens,
	phaseLabel,
	type IntelligenceWords,
	SECTIONS,
	concernLenses,
	HEALTH,
	intelligenceWords,
	type OrganizationKind,
	resultLabels,
	runLabel,
} from "./model.ts";

const href = (level: Level, runId: string | null) =>
	`/network/intelligence?level=${level}${runId ? `&run=${runId}` : ""}`;

export function IntelligenceBody({ initial, kind }: { initial: Report; kind: OrganizationKind }) {
	const words = intelligenceWords(kind, initial.organizationName);
	const [view, setView] = useState(initial);
	const [problem, setProblem] = useState<string | null>(null);
	const [refreshing, startRefresh] = useTransition();
	const latest = view.history[0]?.runId ?? null;
	const { run } = view;
	const viewingLatest = run?.runId === latest;

	const refresh = () =>
		startRefresh(async () => {
			setProblem(null);
			const answer = await refreshIntelligence(crypto.randomUUID(), view.level).catch(() => lost);
			if (answer.status === "ok") {
				setView(answer.view);
				writeAddress(href(answer.view.level, null), { replace: true });
			} else setProblem(answer.status === "refused" ? words.refused : words.failed);
		});

	const rate = async (pattern: IntelligencePattern, rating: "useful" | "not_useful") => {
		if (!view.run) return;
		const set = (value: IntelligencePattern["rating"]) =>
			setView((v) => ({
				...v,
				groups: v.groups.map((g) => ({
					...g,
					patterns: g.patterns.map((p) => (p.key === pattern.key ? { ...p, rating: value } : p)),
				})),
			}));
		const before = pattern.rating;
		set(rating);
		setProblem(null);
		const answer = await ratePattern({ runId: view.run.runId, patternKey: pattern.key, rating }).catch(() => lost);
		if (answer.status !== "ok") {
			set(before);
			setProblem("Your rating wasn't saved. Try again in a moment.");
		}
	};

	return (
		<div className="flex min-w-0 flex-col">
			<PageHeader
				size="xl"
				title={words.title}
				titleBadge={kind === "sending_network" ? <StatusBadge status="measured">Network view</StatusBadge> : null}
				className="mb-5 [&_p]:max-w-none"
				subtitle="Patterns across your church plants, from what each one shares with you. A pattern needs at least 2 church plants."
				actions={
					<>
						<div className="min-w-0 rounded-md bg-surface-2 px-5 py-1 text-sm">
							<p className="text-sm text-text-3">{viewingLatest ? "Latest run" : "Earlier run"}</p>
							<p className="font-medium text-ink">
								{view.run ? runLabel(view.run.ranAt, view.timeZone) : "No run yet"}
							</p>
						</div>
						{view.canRefresh ? (
							<Button variant="primary" onClick={refresh} disabled={refreshing}>
								<Icon icon={Refresh01Icon} size={16} />
								{refreshing ? "Refreshing…" : "Refresh"}
							</Button>
						) : (
							<p className="text-sm text-text-3">Owners and Admins can refresh.</p>
						)}
					</>
				}
			/>
			<ViewTabs kind={kind} current="intelligence" />
			<div className="-mt-3 mb-[11px] flex gap-2 text-sm text-text-2">
				<Icon icon={ShieldUserIcon} size={16} className="flex-none" />
				<p>
					<b className="font-semibold text-ink">How this works</b> {words.howItWorks}
				</p>
			</div>
			<InlineAlert className="mb-3">{problem}</InlineAlert>
			<div className="flex flex-col gap-5">
				{run ? (
					<>
						<nav aria-label="Group by" className="flex flex-wrap gap-2">
							<span className="my-auto mr-1 text-sm text-text-2">Show</span>
							{LEVELS.toReversed().map((l) => (
								<Link
									key={l}
									href={href(l, viewingLatest ? null : run.runId)}
									aria-current={view.level === l ? "page" : undefined}
									className={cn(
										"inline-flex min-h-9 items-center gap-2 rounded-pill bg-surface px-3 text-md text-ink-2 shadow-[inset_0_0_0_1px_var(--ef-line-2)] transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-focus)]",
										view.level === l && "bg-ink text-on-ink shadow-none",
									)}
								>
									{words.levels[l]}
									{view.level === l ? (
										<b className="font-semibold tabular-nums">{view.groups.reduce((n, g) => n + g.rows.length, 0)}</b>
									) : null}
								</Link>
							))}
						</nav>
						{view.level === "region" && view.geographyReleases.length ? (
							<p
								className="-mt-2 text-sm text-text-3"
								data-geography={view.geographyReleases.map((r) => r.key).join(" ")}
							>
								Regions from {view.geographyReleases.map((r) => r.credit).join("; ")}.
							</p>
						) : null}
						{view.groups.length ? (
							view.groups.map((g) => (
								<Group
									key={g.key}
									report={view}
									sharingNote={words.sharingNote}
									group={g.key === "portfolio" ? { ...g, label: words.levels.portfolio } : g}
									rate={rate}
								/>
							))
						) : (
							<Card>
								<EmptyState icon={UserGroupIcon} title="No church plants in this run" headingLevel="h3">
									No church plant was linked to you when this run read your portfolio.
								</EmptyState>
							</Card>
						)}
						{view.history.length > 1 ? <History view={view} /> : null}
					</>
				) : (
					<Card>
						<EmptyState icon={UserGroupIcon} title={words.notRun} headingLevel="h3">
							{view.canRefresh
								? "Press Refresh to read what your church plants share now. Each run is kept, so you can look back at earlier ones."
								: "An Owner or Admin of your organization can run it. Each run is kept, so you can look back at earlier ones."}
						</EmptyState>
					</Card>
				)}
			</div>
		</div>
	);
}

type Rate = (pattern: IntelligencePattern, rating: "useful" | "not_useful") => void;

function ConcernLists({ rows, sharingNote }: Pick<IntelligenceGroup, "rows"> & Pick<IntelligenceWords, "sharingNote">) {
	const groups = plantsByLens(rows);
	if (!groups.size) return null;
	return (
		<div className="mb-3 flex flex-wrap gap-2">
			{[...groups].map(([lens, plants]) => (
				<Dialog key={lens}>
					<DialogTrigger asChild>
						<Button variant="secondary" size="sm">
							{lens}
						</Button>
					</DialogTrigger>
					<DialogContent size="sm">
						<DialogHeader
							title={
								<span className="flex flex-wrap items-center gap-3">
									{lens}
									<StatusBadge status="risk" size="sm" className="font-body tracking-normal">
										Concern
									</StatusBadge>
								</span>
							}
							description={`${plants.length} of ${counted(rows.length, "plant")}`}
						/>
						<DialogBody className="max-h-[max(10rem,calc(100dvh-328px))] max-app-sm:max-h-none pt-0.5">
							<h3 className="mb-1.5 flex items-center gap-2 font-body section-label text-text-3">
								<StatusBadge status="risk" size="sm" className="font-body tracking-normal">
									Concern
								</StatusBadge>
								{counted(plants.length, "plant")}
							</h3>
							<ul>
								{plants.map((plant) => (
									<li key={plant.plantId}>
										<Link
											href={`/network/plants/${plant.plantId}`}
											data-focus-inset=""
											className="flex items-center gap-3 rounded-card px-3 py-2.5 hover:bg-surface-2"
										>
											<span className="min-w-0 flex-1">
												<span className="block font-semibold text-ink">{plant.name}</span>
												<span className="mt-0.5 block text-sm text-text-2">{phaseLabel(plant.phase)}</span>
											</span>
											<Icon icon={ArrowRight01Icon} size={18} className="flex-none text-text-3" />
										</Link>
									</li>
								))}
							</ul>
						</DialogBody>
						<DialogFooter>
							<span className="mr-auto text-sm text-text-3 max-app-sm:min-w-full">{sharingNote}</span>
							<DialogClose asChild>
								<Button variant="secondary">Close</Button>
							</DialogClose>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			))}
		</div>
	);
}

function Group({
	group,
	rate,
	report,
	sharingNote,
}: {
	sharingNote: string;
	report: Report;
	group: IntelligenceGroup;
	rate: Rate;
}) {
	const data = totals(group, report);
	const shared = data.shared.length;
	const id = `group-${group.key.replace(/\W/g, "-")}`;
	return (
		<section aria-labelledby={id} data-group={group.key} className="flex min-w-0 flex-col gap-5">
			{group.patterns.length ? (
				<>
					<div className="grid gap-5 app-lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
						<div className="flex min-w-0 flex-col gap-5">
							{group.patterns.map((p) => (
								<Pattern key={p.key} pattern={p} group={group} rate={rate} />
							))}
						</div>
						<Card>
							<h2 className="font-title text-title-md leading-[1.2] text-ink">Evidence</h2>
							<p className="mb-[26px] text-sm text-text-2">
								{counted(group.rows.length, "church plant")} · {shared} share findings
							</p>
							{[
								{ label: "Findings", count: shared },
								...SECTIONS.map(({ key, label }) => ({ label, count: data.coverage(key) })),
							].map(({ label, count }) => (
								<div
									key={label}
									className="grid grid-cols-[minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm"
								>
									{label}
									<span className="h-2 rounded-pill bg-surface-2">
										<span
											className="block h-full rounded-pill bg-blue-500"
											style={{ width: (count / group.rows.length) * 100 + "%" }}
										/>
									</span>
									<b className="min-w-[54px] text-right font-semibold">
										{count} of {group.rows.length}
									</b>
								</div>
							))}
							<p className="mt-3 text-sm text-text-2">{group.patterns.map((p) => patternText(p).evidence).join(" ")}</p>
						</Card>
					</div>
					<Results group={group} data={data} id={id} />
				</>
			) : (
				<Card>
					<h2 id={id} className="font-title text-title-md leading-[1.2] text-ink">
						{group.label}
					</h2>
					<p className="mb-3 text-sm text-text-3">
						{counted(group.rows.length, "church plant")} · {shared} share findings
					</p>
					<p className="mb-3 text-md text-text-2 text-pretty">
						{group.placement !== "placed"
							? "These church plants have no location at this level. They still count at the larger levels."
							: "Not enough church plants for a pattern here. A pattern needs at least 2 sharing church plants with the same recorded result."}
					</p>
				</Card>
			)}
			<Card>
				<ConcernLists rows={group.rows} sharingNote={sharingNote} />
				<ul aria-label={`Church plants in ${group.label}`}>
					{group.rows.map((r) => (
						<li
							key={r.plantId}
							className="border-t border-line first:border-t-0"
							data-row={r.status}
							data-plant={r.plantId}
							data-health={r.status === "shared" ? r.health : undefined}
							data-concerns={
								r.status === "shared" && r.assessment.status === "released"
									? r.assessment.concerns.map((c) => c.id).join(" ")
									: undefined
							}
						>
							<Link
								href={`/network/plants/${r.plantId}`}
								data-focus-inset=""
								className="-mx-2 flex items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-hover"
							>
								<CardIcon icon={UserGroupIcon} tone="green" size={36} />
								<span className="flex min-w-0 flex-1 flex-col gap-1.5">
									<span className="font-medium text-ink">{r.name}</span>
									<span className="flex flex-wrap gap-1.5">
										{r.status === "shared" ? (
											<StatusBadge status={HEALTH[r.health].status} size="sm">
												{HEALTH[r.health].label}
											</StatusBadge>
										) : null}
										{resultLabels(r).map((tag) => (
											<StatusBadge key={tag.label} status={tag.status} size="sm">
												{tag.label}
											</StatusBadge>
										))}
									</span>
									{r.status === "shared" && concernLenses(r.assessment) ? (
										<span className="text-sm text-text-2">{concernLenses(r.assessment)}</span>
									) : null}
								</span>
								<Icon icon={ArrowRight01Icon} size={16} className="flex-none text-text-3" />
							</Link>
						</li>
					))}
				</ul>
			</Card>
		</section>
	);
}

function Pattern({ pattern, rate, group }: { group: IntelligenceGroup; pattern: IntelligencePattern; rate: Rate }) {
	const text = patternText(pattern);
	const [open, setOpen] = useState(false);
	return (
		<InsightCard
			tone="sage"
			className="min-h-[404px] flex-1 [--insight-saturation:1] [--pill-bg:color-mix(in_srgb,white_34%,transparent)] after:opacity-40 shadow-[0_18px_36px_-24px_color-mix(in_srgb,color-mix(in_srgb,var(--ef-sage-700)_70%,black)_45%,transparent)]"
			data-pattern={pattern.key}
		>
			<InsightTop>
				<InsightPill icon={MagicWand01Icon}>{group.label}</InsightPill>
				<InsightCount>{text.evidence}</InsightCount>
			</InsightTop>
			<InsightMetric value={pattern.support + " of " + pattern.observed} />
			<InsightTitle className="font-normal">{text.title}</InsightTitle>
			{text.lines.map((line) => (
				<p key={line} className="mt-2 max-w-[52ch] text-[15px] text-pretty">
					{line}
				</p>
			))}
			<p className="mt-2 text-sm">
				<b className="font-semibold">Suggested next step.</b> {text.nextStep}
			</p>
			{open ? (
				<Dialog open onOpenChange={setOpen}>
					<DialogContent>
						<DialogHeader title={text.title} description={text.evidence} />
						<DialogBody>
							{text.lines.map((line) => (
								<p key={line}>{line}</p>
							))}
							<ul className="mt-4 divide-y divide-line">
								{pattern.plants.map((p) => {
									const row = group.rows.find((r) => r.plantId === p.plantId);
									const evidence = row?.status === "shared" ? concernLenses(row.assessment) : null;
									return (
										<li key={p.plantId}>
											<Link
												href={`/network/plants/${p.plantId}`}
												className="flex items-center gap-3 rounded-md px-2 py-3 hover:bg-hover"
											>
												<span className="min-w-0 flex-1 font-medium text-ink">{p.name}</span>
												{pattern.theme === "shared_concern" && evidence ? (
													<span className="max-w-[50%] text-sm text-text-2">{evidence}</span>
												) : null}
												<Icon icon={ArrowRight01Icon} size={16} className="flex-none text-text-3" />
											</Link>
										</li>
									);
								})}
							</ul>
						</DialogBody>
					</DialogContent>
				</Dialog>
			) : null}
			<div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
				<Button variant="primary" onClick={() => setOpen(true)}>
					See the church plants <Icon icon={ArrowRight01Icon} size={16} />
				</Button>
				<span className="text-sm text-text-2">Was this useful? Only you see your answer.</span>
				<Button
					size="sm"
					variant={pattern.rating === "useful" ? "primary" : "secondary"}
					aria-pressed={pattern.rating === "useful"}
					onClick={() => rate(pattern, "useful")}
				>
					<Icon icon={ThumbsUpIcon} size={16} />
					Useful
				</Button>
				<Button
					size="sm"
					variant={pattern.rating === "not_useful" ? "primary" : "secondary"}
					aria-pressed={pattern.rating === "not_useful"}
					onClick={() => rate(pattern, "not_useful")}
				>
					<Icon icon={ThumbsDownIcon} size={16} />
					Not useful
				</Button>
			</div>
		</InsightCard>
	);
}

function History({ view }: { view: Report }) {
	return (
		<Card as="section" aria-labelledby="history-title" size="sm">
			<h2 id="history-title" className="mb-2 font-semibold text-ink">
				Earlier runs
			</h2>
			<p className="mb-3 text-sm text-text-3">
				Each run keeps only church plants that still share with you. A church plant that stops sharing leaves every run.
			</p>
			<ul className="flex flex-col gap-1">
				{view.history.map((h, i) => (
					<li key={h.runId}>
						<Link
							href={href(view.level, i === 0 ? null : h.runId)}
							aria-current={view.run?.runId === h.runId ? "page" : undefined}
							className="text-md text-text-2 underline-offset-[3px] hover:text-ink hover:underline aria-[current=page]:font-medium aria-[current=page]:text-ink"
						>
							{runLabel(h.ranAt, view.timeZone)}
							{i === 0 ? " · latest" : ""}
						</Link>
					</li>
				))}
			</ul>
		</Card>
	);
}
