"use client";

import { counted } from "@everyfield/contracts/common";
import { ArrowRight01Icon, Calendar03Icon, CalendarAdd01Icon, Location01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	CardHeader,
	CardHeading,
	CardTitle,
	EmptyState,
	FilterChip,
	PageHeader,
	SegmentedControl,
	StatePanel,
} from "@everyfield/ui/controls";
import { Avatar, DataTable, DeltaChip, Pagination, StatusBadge, type Column } from "@everyfield/ui/display";

import { Icon } from "@everyfield/ui/foundations";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
	DEFAULT_QUERY,
	scoreText,
	isFiltered,
	noMeetingsText,
	pageCount,
	querySearch,
	STATUS_LABEL,
	STATUSES,
	TYPE_LABEL,
	TYPE_SHORT,
	TYPES,
	problemText,
	untilText,
	whenText,
	WINDOW_LABEL,
	WINDOWS,
	type MeetingsQuery,
	type Summary,
	type Window,
} from "./model.ts";
import { IntentLink, MeetingIcon, MeetingStatusBadge, RsvpBar } from "./parts.tsx";
import { deletions } from "./deletions.store.ts";
import { PlanMeetingDialog, prefetchPlanReads } from "./PlanMeetingDialog.tsx";
import { SaveNotice, useSaveIntent } from "../../components/save/parts.tsx";
import { useStore } from "../../components/store.ts";
import { VisionReport } from "./Report.tsx";
import type { MeetingsView } from "./server.ts";
import { places as placeReads, VenuesSheet } from "./VenuesSheet.tsx";

const ALL = "all";

export function MeetingsScreen({ view, canWrite }: { view: MeetingsView; canWrite: boolean }) {
	const router = useRouter();
	const pathname = usePathname();
	const [navigating, startTransition] = useTransition();
	const [planning, setPlanning] = useState(false);
	const planLane = useSaveIntent({ explain: problemText });
	const [places, setPlaces] = useState(false);
	const { query, hasHistory, now } = view;
	const deleted = useStore(deletions, (s) => s.hidden);
	const page = view.page && {
		...view.page,
		items: view.page.items.filter((m) => !deleted.has(m.id)),
		total: view.page.total - view.page.items.filter((m) => deleted.has(m.id)).length,
	};
	const next = view.next && !deleted.has(view.next.id) ? view.next : null;
	const thisYear = Number(now.slice(0, 4));
	const go = (q: MeetingsQuery) => startTransition(() => router.push(pathname + querySearch(q), { scroll: false }));
	const filter = (patch: Partial<MeetingsQuery>) => go({ ...query, ...patch, page: 1 });

	const plan = canWrite ? (
		<Button
			variant="primary"
			icon={CalendarAdd01Icon}
			onClick={() => {
				prefetchPlanReads(false);
				setPlanning(true);
			}}
		>
			Plan a meeting
		</Button>
	) : null;

	return (
		<>
			<PageHeader
				size="xl"
				title="Meetings"
				subtitle="Vision Meetings, orientations and pre-launch practices."
				actions={
					<>
						<Button
							variant="secondary"
							icon={Location01Icon}
							onClick={() => {
								placeReads.prefetch(false, "");
								setPlaces(true);
							}}
						>
							Places
						</Button>
						{plan}
					</>
				}
			/>
			<SaveNotice {...planLane.noticeProps} dialogOpen={planning} />
			{!hasHistory && page ? (
				<Card>
					<EmptyState icon={Calendar03Icon} title="No meetings yet" headingLevel="h2" action={plan}>
						{canWrite ? noMeetingsText(view.phase) : "When an Owner or Admin plans a meeting, it appears here."}
					</EmptyState>
				</Card>
			) : (
				<div className="flex flex-col gap-5 max-app-sm:gap-3 [--ef-panel-rim:0_0_transparent]">
					<div className="grid gap-5 max-app-sm:gap-3 app-lg:grid-cols-[2fr_1fr]">
						<Metrics metrics={view.metrics} />
						{next ? <NextMeeting meeting={next} responses={view.responses} now={now} thisYear={thisYear} /> : null}
					</div>
					<Card as="section" aria-labelledby="all-meetings" className="max-app-sm:py-3 app-lg:min-h-[428px]">
						<CardHeader className="flex-wrap gap-2">
							<CardHeading className="min-w-36 max-app-md:basis-full">
								<CardTitle id="all-meetings">All meetings</CardTitle>
							</CardHeading>
							<SegmentedControl
								className="[&_button[data-state=off]]:[--ef-edge:transparent]"
								label="When"
								size="sm"
								options={WINDOWS.map((w) => ({ value: w, label: WINDOW_LABEL[w] }))}
								value={query.window}
								onValueChange={(w: Window) => filter({ window: w })}
							/>
							<SegmentedControl
								className="[&_button[data-state=off]]:[--ef-edge:transparent]"
								label="Type"
								size="sm"
								options={[
									{ value: ALL, label: "All types" },
									...TYPES.map((t) => ({ value: t, label: TYPE_SHORT[t] })),
								]}
								value={query.type ?? ALL}
								onValueChange={(t) => filter({ type: TYPES.find((x) => x === t) ?? null })}
							/>
							<FilterChip
								label="Status"
								searchLabel="Search statuses"
								multiple={false}
								options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
								value={query.status ? [query.status] : []}
								onValueChange={(v) => filter({ status: STATUSES.find((s) => s === v.at(-1)) ?? null })}
							/>
						</CardHeader>
						<div aria-busy={navigating || undefined} className="transition-opacity duration-150 aria-busy:opacity-60">
							{page ? (
								<>
									<DataTable
										caption="Meetings"
										columns={columns(thisYear, now)}
										state={{ status: "ready", data: page.items }}
										rowId={(m) => m.id}
										rowLabel={(m) => m.displayTitle}
										minWidth={760}
										empty={{
											icon: Calendar03Icon,
											title: "No meetings match these filters",
											text: "Other meetings are still here. Change or clear the filters to see them.",
											action: isFiltered(query) ? (
												<Button variant="secondary" size="sm" onClick={() => go(DEFAULT_QUERY)}>
													Clear filters
												</Button>
											) : undefined,
										}}
									/>
									<div className="mt-5 flex flex-wrap items-center justify-between gap-3 empty:hidden">
										{page.total > 0 ? (
											<p className="text-sm text-text-3">
												Showing {page.items.length} of {counted(page.total, "meeting")}
											</p>
										) : null}
										<Pagination
											label="Meeting pages"
											page={query.page}
											pageCount={pageCount(page.total)}
											onPageChange={(p) => go({ ...query, page: p })}
										/>
									</div>
								</>
							) : (
								<StatePanel tone="error" title="Meetings did not load" headingLevel="h3">
									This is a loading problem, not an empty list. Nothing was changed. Reload the page in a moment.
								</StatePanel>
							)}
						</div>
					</Card>
				</div>
			)}
			{canWrite && hasHistory ? (
				<div className="mt-5">
					<VisionReport thisYear={thisYear} />
				</div>
			) : null}
			{canWrite ? <PlanMeetingDialog open={planning} onOpenChange={setPlanning} lane={planLane} /> : null}
			<VenuesSheet open={places} onOpenChange={setPlaces} canWrite={canWrite} />
		</>
	);
}

function columns(thisYear: number, now: string): Column<Summary>[] {
	return [
		{
			key: "meeting",
			width: "26%",
			header: "Meeting",
			cell: (m) => (
				<div className="flex items-center gap-3">
					<MeetingIcon type={m.type} />
					<div className="min-w-0">
						<IntentLink
							href={`/meetings/${m.id}`}
							className="font-medium text-ink underline-offset-4 hover:underline focus-visible:underline"
						>
							{m.displayTitle}
						</IntentLink>
						<p className="text-sm text-text-3">{TYPE_LABEL[m.type]}</p>
					</div>
				</div>
			),
		},
		{
			key: "when",
			width: "18%",
			header: "When",
			cell: (m) => <span className="whitespace-nowrap">{whenText(m, thisYear)}</span>,
		},
		{
			key: "where",
			width: "16%",
			header: "Where",
			cell: (m) => (m.venue ? m.venue.name : <span className="text-text-3">Not set</span>),
		},
		{
			key: "rsvps",
			width: "19.4%",
			header: "RSVPs",
			cell: (m) =>
				m.guestCount === 0 ? (
					<span className="text-sm text-text-3">No guests yet</span>
				) : (
					<div className="flex flex-col gap-1.5">
						<RsvpBar yes={m.confirmedCount} other={m.guestCount - m.confirmedCount} />
						<span className="text-sm text-text-3">
							{m.confirmedCount} of {m.guestCount} said yes
						</span>
					</div>
				),
		},
		{
			key: "status",
			width: "15.8%",
			header: "Status",
			cell: (m) => (
				<span className="flex flex-wrap gap-1.5">
					<MeetingStatusBadge meeting={m} now={now} size="sm" />
					{m.preparation === "incomplete" && m.status !== "completed" && m.status !== "cancelled" ? (
						<StatusBadge status="attention" size="sm" fill="soft" plain>
							Kit not ready
						</StatusBadge>
					) : null}
				</span>
			),
		},
		{
			key: "open",
			header: "Meeting",
			srOnlyHeader: true,
			width: "56px",
			hideBelow: "app-sm",
			cell: (m) => (
				<IntentLink
					href={`/meetings/${m.id}`}
					aria-hidden="true"
					tabIndex={-1}
					className="grid size-7 place-items-center text-text-3 hover:text-ink"
				>
					<Icon icon={ArrowRight01Icon} size={16} />
				</IntentLink>
			),
		},
	];
}

function Delta({ change }: { change: number | null }) {
	if (change === null) return null;
	if (change === 0) return <span className="text-text-3">0%</span>;
	return (
		<DeltaChip dir={change > 0 ? "up" : "down"} size="sm">
			{Math.abs(change)}%
		</DeltaChip>
	);
}

function Metrics({ metrics: m }: { metrics: MeetingsView["metrics"] }) {
	return (
		<Card className="justify-center max-app-sm:p-3 app-lg:min-h-[196px]">
			<dl className="grid grid-cols-2 gap-y-5 max-app-sm:gap-3 app-md:grid-cols-4 app-md:divide-x app-md:divide-line">
				{[
					[
						"Vision Meetings",
						m.held ?? "–",
						m.spacing != null ? `every ${counted(m.spacing, "day")} on average` : null,
					],
					[
						"Avg attendance",
						m.average != null ? scoreText(m.average) : "–",
						m.change != null ? (
							<span key="attendance">
								<Delta change={m.change} /> last 4
							</span>
						) : null,
					],
					["First-timers", m.first ?? "–", "in the last 28 days"],
					[
						"Followed up in 48 h",
						m.follow ? `${m.follow.percent}%` : "–",
						m.follow ? (
							<span key="rate" title={m.compared}>
								<Delta change={m.follow.change} />
							</span>
						) : null,
					],
				].map(([label, value, note]) => (
					<div
						key={String(label)}
						className="flex flex-col gap-2.5 py-0.5 text-text-3 max-app-sm:gap-1 app-md:pl-[26px] app-md:first:pl-0"
					>
						<dt className="text-md max-app-sm:text-sm">{label}</dt>
						<dd className="font-display text-display-sm leading-none tracking-[-0.02em] text-ink tabular-nums">
							{value}
						</dd>
						<dd className="min-h-5 text-sm max-app-sm:empty:hidden">{note}</dd>
					</div>
				))}
			</dl>
		</Card>
	);
}

function NextMeeting({
	meeting: m,
	responses,
	now,
	thisYear,
}: {
	meeting: Summary;
	responses: MeetingsView["responses"];
	now: string;
	thisYear: number;
}) {
	const yes = responses?.filter((g) => g.rsvp === "confirmed");
	return (
		<IntentLink href={`/meetings/${m.id}`} className="group rounded-card">
			<Card className="h-full justify-between gap-3 max-app-sm:gap-1.5 max-app-sm:p-3 group-hover:shadow-raised">
				<div className="flex items-center justify-between text-sm text-text-3">
					<StatusBadge status="measured" size="sm">
						Next
					</StatusBadge>
					{untilText(m, now)}
				</div>
				<div>
					<p className="font-title text-title-md tracking-[-0.02em] text-ink">{m.displayTitle}</p>
					<p className="mt-1 text-sm text-text-2">
						{whenText(m, thisYear)}
						{m.venue ? ` · ${m.venue.name}` : ""}
					</p>
				</div>
				<div className="flex items-center justify-between gap-2 text-md text-text-2">
					<div className="flex -space-x-2">
						{(yes?.length ? yes : responses)?.slice(0, 3).map((g, i) => (
							<Avatar key={i} name={g.name} size="sm" decorative />
						))}
					</div>
					{m.guestCount === 0 ? (
						"No guests yet"
					) : (
						<span>
							<b className="text-ink">{yes?.length ?? m.confirmedCount}</b> yes
							{responses ? (
								<>
									{" "}
									· <b className="text-ink">{responses.filter((g) => g.rsvp === "pending").length}</b> pending
								</>
							) : null}
						</span>
					)}
				</div>
			</Card>
		</IntentLink>
	);
}
