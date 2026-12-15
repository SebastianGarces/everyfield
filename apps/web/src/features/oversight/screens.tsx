import { counted, countWord, dayText } from "@everyfield/contracts/common";
import type {
	IntelligenceView,
	PlantDirectory,
	BulkPlant,
	PlantPath,
	GuidedSteps,
	PlantView,
	Section,
	SectionKey,
	SendingChurchRoster,
	SendingChurchView,
} from "@everyfield/contracts/oversight";
import { PERSON_STAGES } from "@everyfield/contracts/oversight";
import {
	AlertCircleIcon,
	Tick02Icon,
	ArrowRight01Icon,
	BookOpen01Icon,
	Calendar03Icon,
	ChurchIcon,
	Flag02Icon,
	LockKeyIcon,
	MapsLocation01Icon,
	News01Icon,
	Route01Icon,
	StartUp02Icon,
	ShieldUserIcon,
	Task01Icon,
	UserGroupIcon,
	UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	CalloutLabel,
	CalloutText,
	Card,
	CardIcon,
	EmptyState,
	IntentLink,
	PageHeader,
	type Tone,
} from "@everyfield/ui/controls";
import { STAGE_DOT, STAGE_LABEL, StatusBadge, Tag } from "@everyfield/ui/display";
import { cn, Icon, type IconSvgElement } from "@everyfield/ui/foundations";
import Link from "next/link";
import type { ReactNode } from "react";
import { LENSES } from "@everyfield/contracts/intelligence";
import { PHASE_NAME } from "@everyfield/contracts/phases";
import { LENS_ICON } from "../../components/lens-icons.ts";
import { factText } from "../intelligence/assessment-model.ts";
import { IntelligenceBody } from "./Intelligence.tsx";
import {
	attendanceText,
	dayOf,
	chosenText,
	daysText,
	gapText,
	HEALTH,
	HOME_HEADING,
	intelligenceWords,
	LAUNCH_STATE,
	launchLabel,
	leadLabel,
	linkedLabel,
	locality,
	pathText,
	phaseLabel,
	progressText,
	provenanceLabel,
	regionText,
	SECTIONS,
	sharedCount,
	STAGE_OF,
	type OrganizationKind,
	type OrganizationView,
	VIEWS,
} from "./model.ts";

function ViewTabs({ kind, current }: { kind: OrganizationKind; current: OrganizationView }) {
	const tab = (active: boolean) =>
		cn(
			"inline-flex items-center gap-2 rounded-md px-3.5 py-2 font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-focus)]",
			active && "bg-surface-raised text-ink shadow-[var(--ef-shadow-raised)]",
		);
	const { label, tabs } = VIEWS[kind];
	return (
		<nav aria-label={label} className="mb-5 flex w-max max-w-full gap-1 rounded-card bg-surface-2 p-1">
			{tabs.map((t) => (
				<Link
					key={t.view}
					href={t.href}
					aria-current={current === t.view ? "page" : undefined}
					className={tab(current === t.view)}
				>
					{t.label}
				</Link>
			))}
		</nav>
	);
}

function PrivacyNote() {
	return (
		<Card variant="callout" tone="ink" className="mt-5">
			<CalloutLabel tone="ink" icon={ShieldUserIcon}>
				Privacy
			</CalloutLabel>
			<CalloutText className="text-md">
				Names and personal details of people in each church plant are never shown here. Each church plant decides what
				it shares with you, and can change it at any time.
			</CalloutText>
		</Card>
	);
}

function PlantRow({ plant }: { plant: BulkPlant }) {
	const place = locality(plant);
	const region = regionText(plant);
	const health = HEALTH[plant.health];
	const path = pathText(plant.path);
	return (
		<li className="border-t border-line first:border-t-0" data-health={plant.health}>
			<IntentLink
				href={`/network/plants/${plant.plantId}`}
				data-focus-inset=""
				className="-mx-2 grid grid-cols-[minmax(0,1fr)_8rem_6rem_9rem_10rem_8rem_auto] items-center gap-x-4 gap-y-2 rounded-md px-2 py-4 transition-colors hover:bg-hover max-app-lg:grid-cols-[minmax(0,1fr)_auto]"
			>
				<span className="flex min-w-0 items-center gap-3.5 max-app-lg:col-start-1">
					<CardIcon icon={ChurchIcon} tone="green" size={36} />
					<span className="min-w-0">
						<span className="block text-[15px] font-medium text-ink">{plant.name}</span>
						<span className="mt-0.5 block text-md text-text-3">
							{place ? `${place} · ` : ""}
							{plant.leadPlanter ? `Lead planter ${plant.leadPlanter}` : leadLabel(plant)}
						</span>
						{region ? <span className="mt-0.5 block text-sm text-text-3">{region}</span> : null}
					</span>
				</span>
				<Field label="Phase">
					<Tag>{phaseLabel(plant.phase)}</Tag>
				</Field>
				<Field label="Core group">
					<span className="tabular-nums">
						{plant.people.status === "shared"
							? plant.people.counts.core_group
							: { empty: "Empty", withheld: "Not shared", unavailable: "Unavailable" }[plant.people.status]}
					</span>
				</Field>
				<Field label={path.label}>
					<span className="min-w-0" data-path={plant.path.kind}>
						<span className={cn("block", path.set ? "text-ink" : "text-text-3")}>{path.value}</span>
						{path.detail ? <span className="block text-sm text-text-3">{path.detail}</span> : null}
					</span>
				</Field>
				<Field label="Status">
					<span className="flex flex-col items-start gap-1">
						<StatusBadge status={health.status} size="sm">
							{health.label}
						</StatusBadge>
						<span className="text-sm text-text-2">
							{plant.assessment.status === "released"
								? counted(plant.assessment.concernCount, "visible concern")
								: plant.assessment.status === "withheld"
									? "Findings not shared"
									: "No findings released"}
						</span>
					</span>
				</Field>
				<Field label="Linked">
					<span className="text-text-2">{provenanceLabel(plant)}</span>
				</Field>
				<Icon
					icon={ArrowRight01Icon}
					size={16}
					className="text-text-3 max-app-lg:col-start-2 max-app-lg:row-start-1 max-app-lg:self-center"
				/>
			</IntentLink>
		</li>
	);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<span className="flex min-w-0 items-center gap-2 text-md max-app-lg:col-span-2 max-app-lg:pl-[50px]">
			<span className="text-text-3 app-lg:sr-only">{label}:</span>
			{children}
		</span>
	);
}

function PlantList({ plants, caption }: { plants: readonly BulkPlant[]; caption: string }) {
	const shared = plants.filter((p) => p.assessment.status !== "withheld").length;
	return (
		<>
			<p className="mb-3 text-md text-text-2">
				{shared} of {counted(plants.length, "church plant")} {countWord(shared, "shares", "share")} findings with you.
			</p>
			<div>
				<div
					aria-hidden="true"
					className="grid grid-cols-[minmax(0,1fr)_8rem_6rem_9rem_10rem_8rem_auto] gap-x-4 border-b border-line pb-3 text-sm text-text-3 max-app-lg:hidden"
				>
					<span>Church plant</span>
					<span>Phase</span>
					<span>Core group</span>
					<span>Launch or milestone</span>
					<span>Status and findings</span>
					<span>Linked</span>
					<span className="w-4" />
				</div>
				<ul aria-label={caption}>
					{plants.map((p) => (
						<PlantRow key={p.plantId} plant={p} />
					))}
				</ul>
			</div>
		</>
	);
}

function byLaunchDate(a: BulkPlant, b: BulkPlant) {
	const first = a.path.kind === "launch_sunday" ? a.path.date : null;
	const second = b.path.kind === "launch_sunday" ? b.path.date : null;
	if (first !== second) {
		if (first === null) return 1;
		if (second === null) return -1;
		return first < second ? -1 : 1;
	}
	return a.name.localeCompare(b.name, "en") || a.plantId.localeCompare(b.plantId, "en");
}

export function DirectoryScreen({ directory, kind }: { directory: PlantDirectory; kind: OrganizationKind }) {
	const { organizationName, plants } = directory;
	return (
		<div className="flex flex-col">
			<PageHeader
				size="xl"
				title={organizationName}
				subtitle={
					plants.length
						? `${counted(plants.length, "church plant")} linked to you. You only see what each church plant chooses to share.`
						: "You only see what each church plant chooses to share."
				}
			/>
			<ViewTabs kind={kind} current="plants" />
			<Card as="section" aria-labelledby="plants-title">
				<h2 id="plants-title" className="font-title text-title-sm tracking-[-0.02em] text-ink">
					{HOME_HEADING[kind]}
				</h2>
				{plants.length ? (
					<>
						<p className="mt-1 mb-3 text-text-2">
							In order of launch date, earliest first. Church plants without a launch date appear last. Select a church
							plant to see what it shares with you.
						</p>
						<PlantList plants={plants.toSorted(byLaunchDate)} caption={HOME_HEADING[kind]} />
					</>
				) : (
					<EmptyState
						icon={ChurchIcon}
						title="No church plants are linked yet"
						headingLevel="h3"
						action={
							<Button asChild variant="primary">
								<Link href="/settings/sharing#connections">Open Connections</Link>
							</Button>
						}
					>
						A church plant links to you by sending a connection request. You approve it in Connections, and then it
						appears here.
					</EmptyState>
				)}
			</Card>
			<PrivacyNote />
		</div>
	);
}

const SECTION_ICON: Record<SectionKey, { icon: IconSvgElement; tone: Tone }> = {
	people: { icon: UserMultipleIcon, tone: "blue" },
	meetings: { icon: Calendar03Icon, tone: "blue" },
	tasks: { icon: Task01Icon, tone: "amber" },
	ministryTeams: { icon: UserGroupIcon, tone: "magenta" },
	wiki: { icon: BookOpen01Icon, tone: "teal" },
};

const SHARE_TAG = {
	shared: { label: "Shared", status: "positive" },
	empty: { label: "Shared, nothing yet", status: "measured" },
	withheld: { label: "Not shared", status: "unknown" },
	unavailable: { label: "Couldn't load", status: "risk" },
} as const;

export function PlantScreen({ view, settingsLink }: { view: PlantView; settingsLink: string }) {
	const { plant, sections } = view;
	const place = locality(plant);
	const region = regionText(plant);
	const shared = sharedCount(sections);
	return (
		<div className="flex flex-col">
			<PageHeader
				size="xl"
				breadcrumb={[
					{ label: view.organizationName, href: "/network" },
					{ label: "Church plants", href: "/network" },
					{ label: plant.name },
				]}
				title={plant.name}
				titleBadge={<Tag>{phaseLabel(plant.phase)}</Tag>}
				subtitle={
					<span className="flex items-start gap-2">
						<Icon icon={MapsLocation01Icon} size={16} className="mt-1 flex-none" />
						{[place, region, `Lead planter: ${leadLabel(plant)}`, linkedLabel(plant)].filter(Boolean).join(" · ")}
					</span>
				}
				actions={
					<StatusBadge plain>
						<Icon icon={ShieldUserIcon} size={16} />
						Shares {shared} of {SECTIONS.length} with you
					</StatusBadge>
				}
			/>
			<div className="grid grid-cols-[1.6fr_1fr] gap-x-5 max-app-lg:grid-cols-1">
				<RegionCard plantName={plant.name} region={region} settingsLink={settingsLink} />
				{plant.path.kind === "milestone" ? (
					<MilestoneCard plantName={plant.name} path={plant.path} />
				) : (
					<LaunchCard view={view} />
				)}
			</div>
			<div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
				<h2 className="font-title text-title-sm tracking-[-0.02em] text-ink">What {plant.name} shares with you</h2>
				<p className="text-sm text-text-3">Counts only. Names and notes are never shared.</p>
			</div>
			<div className="grid grid-cols-3 gap-5 max-app-lg:grid-cols-2 max-app-sm:grid-cols-1">
				{SECTIONS.map(({ key, label }) => (
					<SectionCard key={key} name={key} label={label} section={sections[key]} plantName={plant.name} />
				))}
			</div>
			<div className="mt-5 grid grid-cols-[1.6fr_1fr] items-start gap-x-5 max-app-lg:grid-cols-1">
				<Card className="mb-5">
					<HealthSection view={view} />
					{view.guidedSteps ? (
						<GuidedStepsCard
							section={view.guidedSteps}
							plantName={plant.name}
							organizationName={view.organizationName}
						/>
					) : null}
				</Card>
				{view.summary ? <SummaryCard view={view} summary={view.summary} /> : null}
			</div>
			<PrivacyNote />
		</div>
	);
}

function LaunchCard({ view }: { view: PlantView }) {
	const { plant, launch } = view;
	const date = plant.path.kind === "launch_sunday" ? plant.path.date : null;
	if (launch.status === "withheld")
		return (
			<Card as="section" aria-label="Launch Sunday" size="sm" className="mb-5" data-launch="withheld">
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
					<CardIcon icon={Calendar03Icon} tone="amber" size={36} />
					<div className="min-w-0 flex-1">
						<p className="text-sm text-text-3">Launch Sunday</p>
						<p className={cn("font-medium", date ? "text-ink" : "text-text-3")}>{launchLabel(date)}</p>
					</div>
					<StatusBadge status="unknown" size="sm">
						Limited visibility
					</StatusBadge>
				</div>
				<p className="mt-3 text-md text-text-2 text-pretty">
					{plant.name} doesn&apos;t share Plant Intelligence findings with you, so its launch status, readiness and
					outcome aren&apos;t shown. This is their choice.
				</p>
			</Card>
		);
	const state = LAUNCH_STATE[launch.state];
	const gap = gapText(launch.preparation);
	const days = launch.preparation.daysToLaunch;
	const dateLabel = launch.outcome?.actualDate ?? launch.plannedDate;
	return (
		<Card as="section" aria-label="Launch Sunday" className="mb-5 app-lg:min-h-[259px]" data-launch={launch.state}>
			<div className="flex flex-col gap-5">
				<div>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="font-title text-title-sm tracking-[-0.02em] text-ink">
							{launch.outcome ? "Launch Sunday" : "Planned Launch Sunday"}
						</h2>
						<StatusBadge status={state.status} size="sm">
							{state.label}
						</StatusBadge>
					</div>
					<p className="mt-1 text-text-2">
						{dateLabel ? dayText(dateLabel, { weekday: "long", month: "long" }) : launchLabel(null)}
					</p>
				</div>
				{days !== null && !launch.outcome ? (
					<Big
						value={Math.abs(days)}
						unit={
							days < 0 ? countWord(-days, "day overdue", "days overdue") : countWord(days, "day to go", "days to go")
						}
					/>
				) : null}
				{launch.outcome ? (
					<dl className="flex gap-8">
						{(
							[
								["Attendance", launch.outcome.attendance],
								["Decisions", launch.outcome.decisions],
							] as const
						).map(([label, n]) => (
							<div key={label}>
								<dt className="text-sm text-text-3">{label}</dt>
								<dd
									className={cn("num font-display text-[28px] leading-none", n === null ? "text-text-3" : "text-ink")}
								>
									{n === null ? "Not recorded" : n.toLocaleString("en-US")}
								</dd>
							</div>
						))}
					</dl>
				) : (
					<div>
						<div className="flex flex-wrap justify-between gap-2">
							<p className="text-sm text-text-3">Readiness</p>
							<p className="font-medium text-ink">
								{launch.milestones.total
									? `${launch.milestones.completed} of ${launch.milestones.total} milestones completed`
									: "Milestones start once Launch Sunday has a date"}
							</p>
						</div>
						{launch.milestones.total > 0 ? (
							<div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface-2">
								<div
									className="h-full rounded-pill bg-green-500"
									style={{ width: (100 * launch.milestones.completed) / launch.milestones.total + "%" }}
								/>
							</div>
						) : null}
					</div>
				)}
			</div>
			{plant.health === "launch_readiness" && gap && days !== null ? (
				<Card variant="callout" tone="amber" className="mt-4" data-concern="launch_readiness">
					<CalloutLabel tone="amber" icon={StartUp02Icon}>
						Launch readiness
					</CalloutLabel>
					<CalloutText className="text-md">
						{daysText(days)}, with {gap}. {plant.name} sees the same on their Launch page.
					</CalloutText>
				</Card>
			) : null}
		</Card>
	);
}

const PROGRESS_STATUS = {
	reached: "positive",
	not_reached: "measured",
	withdrawn: "unknown",
	withheld: "unknown",
} as const;
function MilestoneCard({ plantName, path }: { plantName: string; path: Extract<PlantPath, { kind: "milestone" }> }) {
	const { progress } = path;
	return (
		<Card as="section" aria-label="Gathering milestone" className="mb-5" data-milestone={progress.status}>
			<div className="flex flex-wrap items-center gap-x-8 gap-y-4">
				<div className="flex min-w-[240px] flex-1 items-center gap-4">
					<CardIcon icon={Flag02Icon} tone="amber" size={44} />
					<div className="min-w-0">
						<p className="text-sm text-text-3">Milestone that ends the gathering phase</p>
						<p className="font-title text-title-sm tracking-[-0.02em] text-balance text-ink">
							{path.name ?? "Chosen milestone"}{" "}
							<span className="font-sans text-md tracking-normal text-text-2">({chosenText(path, plantName)})</span>
						</p>
					</div>
				</div>
				<StatusBadge status={PROGRESS_STATUS[progress.status]} size="sm">
					{progressText(progress) ?? "Limited visibility"}
				</StatusBadge>
			</div>
			{progress.status === "withheld" ? (
				<p className="mt-3 text-md text-text-2 text-pretty">
					{plantName} doesn&apos;t share Plant Intelligence findings with you, so whether it has reached this milestone
					isn&apos;t shown. This is their choice.
				</p>
			) : progress.status === "withdrawn" ? (
				<p className="mt-3 text-md text-text-2 text-pretty">
					This milestone is no longer offered to {plantName}, and they haven&apos;t recorded reaching it.
				</p>
			) : null}
		</Card>
	);
}

const LENS_LABEL = Object.fromEntries(LENSES.map((l) => [l.key, l.label])) as Record<string, string>;
function RegionCard({
	plantName,
	region,
	settingsLink,
}: {
	plantName: string;
	region: string | null;
	settingsLink: string;
}) {
	return (
		<Card as="section" aria-labelledby="region-title" className="mb-5 max-app-lg:order-last">
			<div className="flex flex-wrap items-start gap-x-4 gap-y-2">
				<CardIcon icon={MapsLocation01Icon} tone="blue" size={36} />
				<div className="min-w-0 flex-1 basis-64">
					<h2 id="region-title" className="text-sm text-text-3">
						Reporting Region
					</h2>
					<p className="font-medium text-ink">{region ?? "No Region set"}</p>
					<p className="mt-1 text-sm text-text-2">
						Only {plantName} can change it. If it looks wrong, ask their Owner or Admin to correct it in Settings ›
						Church › Reporting Region:{" "}
						<span className="text-ink select-all [overflow-wrap:anywhere]">{settingsLink}</span>
					</p>
				</div>
			</div>
		</Card>
	);
}

function HealthSection({ view }: { view: PlantView }) {
	const { plant, assessment } = view;
	const health = HEALTH[plant.health];
	return (
		<section aria-labelledby="health-title" data-assessment={assessment.status}>
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
				<div className="min-w-0 flex-1">
					<h2 id="health-title" className="font-title text-title-sm tracking-[-0.02em] text-ink">
						Health
					</h2>
					<p className="mt-1 text-md text-text-2">
						{assessment.status === "withheld"
							? "Plant Intelligence findings are not shared with you"
							: assessment.status === "not_assessed"
								? "No assessment has been released to you yet"
								: `Phase ${assessment.phase} assessment, as of ${dayOf(assessment.asOf, view.timeZone)}`}
					</p>
				</div>
				<StatusBadge className="rounded-full" size="sm" status={health.status} data-health={plant.health}>
					{health.label}
				</StatusBadge>
			</div>
			{assessment.status === "released" ? (
				assessment.concerns.length || assessment.withheld ? (
					<ul className="mt-5 grid gap-2.5 app-md:grid-cols-2">
						{assessment.concerns.map((c) => (
							<li
								key={c.id}
								data-concern={c.id}
								className="rounded-lg border border-line bg-surface-raised px-3.5 pt-3.5 pb-2 shadow-card app-md:odd:last:col-span-2"
							>
								<p className="flex flex-wrap items-center justify-between gap-2">
									<span className="flex items-center gap-2 font-medium text-ink">
										<CardIcon
											className="rounded-full"
											icon={c.lens ? LENS_ICON[c.lens] : StartUp02Icon}
											tone={c.severity === "high" ? "magenta" : "amber"}
											size={36}
										/>
										{c.lens ? LENS_LABEL[c.lens] : "Launch progress"}
									</span>
									<StatusBadge className="rounded-full" size="sm" status={c.severity === "high" ? "risk" : "attention"}>
										{c.severity === "high" ? "Attention" : "Watch"}
									</StatusBadge>
								</p>
								{c.evidence.length ? (
									<ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-[18px] text-text-2">
										{c.evidence.map((e) => (
											<li key={e.key}>
												{e.label}: <b className="font-semibold text-ink">{factText(e.value)}</b>
											</li>
										))}
									</ul>
								) : null}
							</li>
						))}
						{assessment.withheld ? (
							<li className="text-sm text-text-3">
								{counted(assessment.withheld, "more concern rests", "more concerns rest")} on records {plant.name}{" "}
								doesn&apos;t share with you.
							</li>
						) : null}
					</ul>
				) : (
					<p className="mt-3 text-sm text-text-2">This assessment raised no concern.</p>
				)
			) : null}
			<p className="mt-2.5 rounded-lg border border-dashed border-line px-3.5 py-7 text-sm leading-6 text-text-2 text-pretty">
				{plant.name} sees each assessment first. You see it once they open it, or 72 hours after it is ready.
			</p>
		</section>
	);
}

function SummaryCard({ view, summary }: { view: PlantView; summary: NonNullable<PlantView["summary"]> }) {
	return (
		<Card as="section" aria-labelledby="summary-title" className="mb-5" data-summary-version={summary.version}>
			<div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
				<CardIcon icon={News01Icon} tone="blue" size={36} />
				<h2 id="summary-title" className="min-w-0 flex-1 font-semibold text-ink">
					Launch summary
				</h2>
				<p className="text-sm text-text-3">Published {dayOf(summary.publishedAt, view.timeZone)}</p>
			</div>
			<p className="whitespace-pre-line text-ink text-pretty">{summary.body}</p>
			<p className="mt-3 text-sm text-text-3">Written and published by {view.plant.name}.</p>
		</Card>
	);
}

export function IntelligenceScreen({ view, kind }: { view: IntelligenceView; kind: OrganizationKind }) {
	const words = intelligenceWords(kind, view.organizationName);
	return (
		<div className="flex flex-col">
			<PageHeader
				size="xl"
				title={words.title}
				subtitle="Patterns across your church plants, from what each one shares with you. A pattern needs at least 2 church plants."
			/>
			<ViewTabs kind={kind} current="intelligence" />
			<Card variant="callout" tone="ink" className="mb-5">
				<CalloutLabel tone="ink" icon={ShieldUserIcon}>
					How this works
				</CalloutLabel>
				<CalloutText className="text-md">{words.howItWorks}</CalloutText>
			</Card>
			<IntelligenceBody initial={view} words={words} />
		</div>
	);
}

function SectionCard({
	name,
	label,
	section,
	plantName,
}: {
	name: SectionKey;
	label: string;
	section: Section<SectionKey>;
	plantName: string;
}) {
	const tag = SHARE_TAG[section.status];
	const { icon, tone } = SECTION_ICON[name];
	return (
		<Card
			as="section"
			className={name === "ministryTeams" || name === "wiki" ? "app-lg:min-h-[227px]" : "app-lg:min-h-[223px]"}
			aria-label={label}
			data-section={name}
			data-share={section.status}
		>
			<div className="mb-4 flex flex-wrap items-center gap-3">
				<CardIcon
					icon={section.status === "withheld" ? LockKeyIcon : icon}
					tone={tone}
					size={36}
					className="rounded-full"
				/>
				<h3 className="min-w-0 flex-1 font-semibold text-ink">{label}</h3>
				<StatusBadge status={tag.status} size="sm" fill="soft" plain className="rounded-full">
					{section.status === "shared" ? <Icon icon={Tick02Icon} size={16} /> : null}
					{tag.label}
				</StatusBadge>
			</div>
			{section.status === "shared" ? (
				<SectionCounts name={name} section={section} />
			) : (
				<p className="text-md text-text-2 text-pretty">
					{section.status === "withheld" ? (
						<>{plantName} has not shared this with you. This is their choice, not a zero.</>
					) : section.status === "empty" ? (
						<>Shared, nothing recorded yet.</>
					) : (
						<span className="flex items-start gap-2">
							<Icon icon={AlertCircleIcon} size={16} className="mt-0.5 flex-none text-magenta-600" />
							This section couldn&apos;t load. Reload the page to try again.
						</span>
					)}
				</p>
			)}
		</Card>
	);
}

function GuidedStepsCard({
	section,
	plantName,
	organizationName,
}: {
	section: GuidedSteps;
	plantName: string;
	organizationName: string;
}) {
	const tag = SHARE_TAG[section.status];
	const counts = section.status === "shared" ? section.counts : null;
	const phases = counts?.phases ?? [];
	return (
		<Card
			as="section"
			size="sm"
			aria-labelledby="guided-steps-title"
			variant="raised"
			className="mt-2.5"
			data-section="guidedSteps"
			data-share={section.status}
		>
			<div className="mb-2 flex items-center gap-3">
				<CardIcon icon={section.status === "withheld" ? LockKeyIcon : Route01Icon} tone="amber" size={36} />
				<h3 id="guided-steps-title" className="min-w-0 flex-1 font-semibold text-ink">
					Guided steps
				</h3>
				<StatusBadge status={tag.status} size="sm">
					{tag.label}
				</StatusBadge>
			</div>
			{section.status === "withheld" ? (
				<p className="text-md text-text-2 text-pretty">
					Not shared. {plantName} hasn&apos;t turned on Tasks sharing with {organizationName}.
				</p>
			) : section.status === "unavailable" ? (
				<p className="flex items-start gap-2 text-md text-text-2 text-pretty">
					<Icon icon={AlertCircleIcon} size={16} className="mt-0.5 flex-none text-magenta-600" />
					This section couldn&apos;t load. Reload the page to try again.
				</p>
			) : (
				<>
					<p className="text-sm text-text-3 text-pretty">
						Counts only. {plantName} decides what it shares. Task names, notes, comments and who did what stay with the
						church plant.
					</p>
					<ul
						className="mt-3 divide-y divide-line text-md text-text-2"
						aria-describedby={phases.length ? "guided-open-note" : undefined}
					>
						{phases.length ? (
							phases.map((p) => (
								<li key={p.phase} className="py-2.5" data-phase={p.phase}>
									<span className="font-medium text-ink">{PHASE_NAME[p.phase] ?? p.name}</span>{" "}
									<span className="whitespace-nowrap">
										· <span className="num">{p.done}</span> done
									</span>{" "}
									<span className="whitespace-nowrap">
										· <span className="num">{p.open}</span> open
									</span>
								</li>
							))
						) : (
							<li className="py-2.5" data-guided-row="none">
								No guided steps added yet.
							</li>
						)}
						{counts?.launchMilestones ? (
							<li className="py-2.5" data-guided-row="milestones">
								<span className="font-medium text-ink">Launch milestones</span>{" "}
								<span className="whitespace-nowrap">
									· <span className="num">{counts.launchMilestones.completed}</span> of{" "}
									<span className="num">{counts.launchMilestones.total}</span> completed
								</span>
							</li>
						) : null}
						{phases.length && counts?.organization ? (
							<li className="py-2.5" data-guided-row="organization">
								<span className="font-medium text-ink">Suggested by {organizationName}</span>{" "}
								<span className="whitespace-nowrap">
									· <span className="num">{counts.organization.added}</span> added
								</span>{" "}
								<span className="whitespace-nowrap">
									· <span className="num">{counts.organization.finished}</span> finished
								</span>
							</li>
						) : null}
					</ul>
					{phases.length ? (
						<p id="guided-open-note" className="mt-2 text-sm text-text-3">
							Open: added to the church plant&apos;s tasks, not finished yet.
						</p>
					) : null}
				</>
			)}
		</Card>
	);
}

function Big({ value, unit }: { value: ReactNode; unit: ReactNode }) {
	return (
		<p className="flex items-end gap-2.5">
			<span className="num font-display text-[40px] leading-none tracking-[-0.02em] whitespace-nowrap text-ink">
				{value}
			</span>
			<span className="pb-0.5 text-md text-text-2">{unit}</span>
		</p>
	);
}

function SectionCounts({
	name,
	section,
}: {
	name: SectionKey;
	section: Extract<Section<SectionKey>, { status: "shared" }>;
}) {
	const c = section.counts;
	switch (name) {
		case "people": {
			const p = c as Extract<Section<"people">, { status: "shared" }>["counts"];
			const stages = PERSON_STAGES.filter((s) => p.byStage[s] > 0);
			return (
				<>
					<div aria-hidden="true" className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-surface-2">
						{stages.map((s) => (
							<span key={s} className={STAGE_DOT[STAGE_OF[s]]} style={{ flex: p.byStage[s] }} />
						))}
					</div>
					<p className="mt-2 text-xs text-text-2">
						{counted(p.total, "person", "people")} across {counted(stages.length, "stage")}
					</p>
					<dl className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs">
						{stages.map((s) => (
							<div key={s} className="flex items-center gap-2">
								<span aria-hidden="true" className={cn("size-2 flex-none rounded-full", STAGE_DOT[STAGE_OF[s]])} />
								<dt className="text-text-2">{STAGE_LABEL[STAGE_OF[s]]}</dt>
								<dd className="num text-ink">{p.byStage[s]}</dd>
							</div>
						))}
					</dl>
				</>
			);
		}
		case "tasks": {
			const t = c as Extract<Section<"tasks">, { status: "shared" }>["counts"];
			return (
				<div className="flex gap-8">
					{(["open", "overdue"] as const).map((label) => (
						<p key={label} className="text-md text-text-2">
							<span
								className={cn(
									"num block font-display text-[40px] leading-none tracking-[-0.02em]",
									label === "overdue" ? "text-amber-600" : "text-ink",
								)}
							>
								{t[label]}
							</span>
							{label}
						</p>
					))}
				</div>
			);
		}
		case "meetings": {
			const m = c as Extract<Section<"meetings">, { status: "shared" }>["counts"];
			const peak = Math.max(1, ...m.meetings.map((x) => x.attended ?? 0));
			return (
				<>
					{m.averageDaysBetween === null ? (
						<Big value="1" unit="meeting held" />
					) : (
						<Big value={`${m.averageDaysBetween} d`} unit="between meetings, on average" />
					)}
					<div aria-hidden="true" className="mt-3 flex h-10 items-end gap-1">
						{m.meetings.map((x, i) => (
							<span
								key={i}
								className={cn(
									"flex-1 rounded-full",
									x.attended === null ? "bg-surface-2" : i === m.meetings.length - 1 ? "bg-blue-500" : "bg-blue-300",
								)}
								style={{ height: `${Math.max(8, ((x.attended ?? 0) / peak) * 100)}%` }}
							/>
						))}
					</div>
					<p className="mt-2 text-xs leading-normal text-text-3">{attendanceText(m)}</p>
				</>
			);
		}
		case "ministryTeams": {
			const t = c as Extract<Section<"ministryTeams">, { status: "shared" }>["counts"];
			return (
				<>
					<Big value={`${t.rolesFilled} of ${t.roles}`} unit="roles filled" />
					<p className="mt-3 text-sm text-text-3">
						{counted(t.teams, "ministry", "ministries")}
						{t.trainingAssigned
							? ` · Required training ${t.trainingComplete} of ${t.trainingAssigned} complete`
							: " · No required training assigned"}
					</p>
				</>
			);
		}
		case "wiki": {
			const w = c as Extract<Section<"wiki">, { status: "shared" }>["counts"];
			return (
				<>
					<Big value={w.finished} unit={countWord(w.finished, "article finished", "articles finished")} />
					<p className="mt-3 text-sm text-text-3">{counted(w.inProgress, "article")} in progress</p>
				</>
			);
		}
	}
}

export function RosterScreen({ roster }: { roster: SendingChurchRoster }) {
	const { churches, pendingInvitations } = roster;
	return (
		<div className="flex flex-col">
			<PageHeader
				title="Sending churches"
				subtitle="Sending churches linked to your network. Their church plants show here only when each church plant links to you too."
			/>
			<ViewTabs kind="sending_network" current="churches" />
			<Card as="section" aria-labelledby="churches-title">
				<div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
					<h2 id="churches-title" className="font-title text-title-sm tracking-[-0.02em] text-ink">
						Linked sending churches
					</h2>
					{pendingInvitations ? (
						<Link
							href="/settings/sharing#connections"
							className="text-md text-text-2 underline-offset-[3px] hover:text-ink hover:underline"
						>
							{counted(pendingInvitations, "pending invitation")}
						</Link>
					) : (
						<span className="text-md text-text-3">No pending invitations</span>
					)}
				</div>
				{churches.length ? (
					<ul aria-label="Sending churches">
						{churches.map((c) => (
							<li key={c.organizationId} className="border-t border-line first:border-t-0">
								<Link
									href={`/network/sending-churches/${c.organizationId}`}
									data-focus-inset=""
									className="-mx-2 flex items-center gap-3.5 rounded-md px-2 py-4 transition-colors hover:bg-hover"
								>
									<CardIcon icon={ChurchIcon} tone="blue" size={36} />
									<span className="min-w-0 flex-1">
										<span className="block text-[15px] font-medium text-ink">{c.name}</span>
										<span className="mt-0.5 block text-md text-text-3">
											{c.plants
												? `${counted(c.plants, "church plant")} linked to both you and ${c.name}`
												: `No church plant is linked to both you and ${c.name} yet`}
										</span>
									</span>
									<Icon icon={ArrowRight01Icon} size={16} className="text-text-3" />
								</Link>
							</li>
						))}
					</ul>
				) : (
					<EmptyState icon={ChurchIcon} title="No sending churches are linked yet">
						A sending church links to your network by sending a connection request. You approve it in Connections.
					</EmptyState>
				)}
			</Card>
		</div>
	);
}

export function SendingChurchScreen({ church }: { church: SendingChurchView }) {
	return (
		<div className="flex flex-col">
			<PageHeader
				breadcrumb={[{ label: "Sending churches", href: "/network/sending-churches" }, { label: church.name }]}
				title={church.name}
				subtitle={`Church plants linked to both ${church.name} and your network. Each opens what that church plant shares with you.`}
			/>
			<Card as="section" aria-labelledby="church-plants-title">
				<h2 id="church-plants-title" className="mb-3 font-title text-title-sm tracking-[-0.02em] text-ink">
					Church plants
				</h2>
				{church.plants.length ? (
					<PlantList plants={church.plants} caption={`Church plants of ${church.name}`} />
				) : (
					<EmptyState icon={ChurchIcon} title="No shared church plants yet">
						No church plant is linked to both {church.name} and your network. A church plant appears here once it links
						to each of you.
					</EmptyState>
				)}
			</Card>
			<PrivacyNote />
		</div>
	);
}
