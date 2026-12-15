"use client";

import type { AppAssetPath } from "@everyfield/contracts/common";
import {
	Add01Icon,
	ArrowRight01Icon,
	Cancel01Icon,
	FileExportIcon,
	Download01Icon,
	FilterHorizontalIcon,
	GridViewIcon,
	KanbanIcon,
	LeftToRightListBulletIcon,
	UserAdd01Icon,
	Copy01Icon,
	UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import type * as people from "@everyfield/contracts/people";
import { listPhotoRoute } from "@everyfield/contracts/people";
import {
	Button,
	buttonVariants,
	Card,
	EmptyState,
	FilterChip,
	IconButton,
	IntentLink,
	PageHeader,
	Popover,
	PopoverTrigger,
	PopoverContent,
	SearchInput,
	SegmentedControl,
	StatePanel,
} from "@everyfield/ui/controls";
import {
	Avatar,
	DataTable,
	DeltaChip,
	Pagination,
	PersonCard,
	StageChip,
	StatusBadge,
	Tag,
	STAGE_DOT,
	type Column,
} from "@everyfield/ui/display";
import { createDebouncer, Icon } from "@everyfield/ui/foundations";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition, type ComponentProps } from "react";
import type { z } from "zod";
import { currentAddress, useAddress, writeAddress } from "../../components/location.ts";
import { useLocalStore, useStore } from "../../components/store.ts";
import { loadPeopleView } from "./fetch.ts";
import { AddPersonDialog } from "./AddPersonDialog.tsx";
import { ExportDialog } from "./import-export/ExportDialog.tsx";
import {
	CLASSIFICATION_LABEL,
	CLASSIFICATIONS,
	isFiltered,
	pageCount,
	parseQuery,
	querySearch,
	rangeText,
	SOURCE_LABEL,
	SOURCES,
	STAGE_KEY,
	STAGE_LABEL,
	STAGES,
	withFilters,
	type PeopleQuery,
	type ViewValue,
} from "./model.ts";
import { CardLink, PersonLink, When, ministryTag } from "./parts.tsx";
import { createPeopleViewsStore, shownOf, viewsOf } from "./PeopleScreen.store.ts";
import { tagLook } from "./fields/model.ts";
import { PipelineBoard, usePipelineMoves } from "./PipelineBoard.tsx";
import type { PeopleData, PeopleView } from "./server.ts";

type PlantPerson = z.infer<typeof people.plantPerson>;
type Summary = Exclude<PeopleData, { kind: "failed" }>["summary"];
type Detail = Extract<PeopleData, { kind: "list" }>["details"][number];
type ListRow = PlantPerson & { photo?: AppAssetPath; detail: Detail; staff: boolean };

const COMMITMENT_LABEL = { active: "Committed", withdrawn: "Withdrawn", unknown: "Not recorded" } as const;
const RETIRED_LABEL = { include: "Active and retired", only: "Retired only" } as const;

export function PeopleScreen({ loaded, canWrite }: { loaded: PeopleView; canWrite: boolean }) {
	const router = useRouter();
	const pathname = usePathname();
	const [navigating, startTransition] = useTransition();
	const [adding, setAdding] = useState(false);
	const [exporting, setExporting] = useState(false);
	const store = useLocalStore(() => createPeopleViewsStore(loaded));
	const views = viewsOf(
		useStore(store, (s) => s),
		loaded,
	);
	const view = views.view;
	const [chosen, setChosen] = useOptimistic(view);
	const current = shownOf(views);
	const shown = current ?? loaded;
	const query: PeopleQuery = current ? { ...current.query, view } : loaded.query;

	const go = (next: PeopleQuery, replace = false) =>
		startTransition(() => (replace ? router.replace : router.push)(pathname + querySearch(next), { scroll: false }));
	const address = (q: PeopleQuery) => writeAddress(pathname + querySearch(q), { replace: true });
	const switchView = (next: ViewValue) => {
		const { want, arrived } = store.getState().actions;
		const have = want(loaded, next);
		const target = { ...(have?.query ?? loaded.query), view: next };
		address(target);
		if (have) return;
		const base = loaded;
		const from = currentAddress();
		startTransition(async () => {
			setChosen(next);
			const got = await loadPeopleView(querySearch(target)).catch(() => null);
			if (got) return arrived(base, next, got);
			if (currentAddress() === from && store.getState().wanted === next) go(target, true);
		});
	};
	const moves = usePipelineMoves(shown.data, () => {
		const paginated = shown.data.kind === "pipeline" && shown.data.pipeline.groups.some((group) => group.next != null);
		store.getState().actions.invalidateAfterMove(loaded, paginated);
		if (paginated) switchView("pipeline");
	});
	const { summary } = moves;

	return (
		<>
			<div className={canWrite ? undefined : "app-sm:pt-3.5"}>
				<PageHeader
					size="xl"
					title="People"
					subtitle="Everyone you have met, from first visit to leader."
					actions={
						<>
							{loaded.review ? (
								<IntentLink href="/people/duplicates" className={buttonVariants({ variant: "secondary" })}>
									<Icon icon={Copy01Icon} size={18} />
									{loaded.review}
								</IntentLink>
							) : null}
							{canWrite ? (
								<>
									<IntentLink href="/people/import" className={buttonVariants({ variant: "secondary" })}>
										<Icon icon={Download01Icon} size={18} />
										Import CSV
									</IntentLink>
									<Button variant="primary" icon={UserAdd01Icon} onClick={() => setAdding(true)}>
										Add person
									</Button>
								</>
							) : null}
						</>
					}
				/>
			</div>
			{shown.workspaceEmpty ? (
				<Card>
					<div className="flex flex-col items-center gap-2.5 py-10 text-center app-sm:pt-16 app-sm:pb-[98px]">
						<span className="mb-1.5 grid size-16 place-items-center rounded-card bg-surface-2 text-text-2">
							<Icon icon={UserMultipleIcon} size={24} className="size-7" />
						</span>
						<h2 className="font-title text-[22px] leading-[1.2] tracking-[-0.02em]">No people yet</h2>
						<p className="max-w-[420px] text-text-2 text-pretty">
							{canWrite
								? "Start with the people you already know: friends, family and anyone who asked about the new church. Everyone starts as a prospect."
								: "When an Owner or Admin adds people, they appear here."}
						</p>
						<div className="mt-3 flex flex-wrap justify-center gap-2">
							{canWrite ? (
								<>
									<IntentLink href="/people/import" className={buttonVariants({ variant: "primary" })}>
										<Icon icon={Download01Icon} size={18} />
										Import a spreadsheet
									</IntentLink>
									<Button variant="secondary" icon={UserAdd01Icon} onClick={() => setAdding(true)}>
										Add a person
									</Button>
								</>
							) : null}
						</div>
					</div>
				</Card>
			) : (
				<div className="flex min-w-0 flex-col gap-5">
					{summary ? <DirectorySummary summary={summary} /> : null}
					<Card className="gap-6">
						<Toolbar
							tags={summary?.tags ?? []}
							onExport={() => setExporting(true)}
							query={query}
							view={chosen}
							go={go}
							switchView={switchView}
							canWrite={canWrite}
						/>
						<div aria-busy={navigating || undefined} className="transition-opacity duration-150 aria-busy:opacity-60">
							<Results moves={moves} query={query} data={shown.data} go={go} canWrite={canWrite} />
						</div>
					</Card>
				</div>
			)}
			{canWrite ? (
				<>
					<AddPersonDialog open={adding} onOpenChange={setAdding} />
					<ExportDialog query={query} open={exporting} onOpenChange={setExporting} />
				</>
			) : null}
		</>
	);
}

function SearchBox({ go }: { go: (q: PeopleQuery, replace?: boolean) => void }) {
	const search = parseQuery(useAddress().params).search;
	const [value, setValue] = useState(search);
	const [seen, setSeen] = useState(search);
	const [{ run: afterPause, cancelOnDetach }] = useState(() => createDebouncer(300));
	if (search !== seen) {
		setSeen(search);
		setValue(search);
	}
	return (
		<div className="w-[320px] max-app-sm:w-full">
			<SearchInput
				ref={cancelOnDetach}
				aria-label="Search people"
				placeholder="Search name, email or phone"
				value={value}
				maxLength={255}
				onChange={(e) => {
					const next = e.target.value;
					setValue(next);
					afterPause(() => {
						const now = parseQuery(new URLSearchParams(window.location.search));
						const term = next.trim();
						if (now.search !== search || term === now.search) return;
						const target = withFilters(now, { search: term });
						setSeen(term);
						writeAddress(window.location.pathname + querySearch(target), { replace: true });
						go(target, true);
					});
				}}
				data-people-search=""
			/>
		</div>
	);
}

function DirectorySummary({ summary }: { summary: Summary }) {
	const { stages, additions, overdue, noContact, recentDays } = summary;
	const total = STAGES.reduce((n, s) => n + (stages[s] ?? 0), 0);
	const metrics = [
		{
			label: "All people",
			value: total,
			tone: "text-ink",
			note: (
				<>
					<DeltaChip dir="up" size="sm">
						{additions}
					</DeltaChip>{" "}
					this month
				</>
			),
		},
		{ label: STAGE_LABEL.core_group, value: stages.core_group ?? 0, tone: "text-green-700" },
		{
			label: STAGE_LABEL.following_up,
			value: stages.following_up ?? 0,
			tone: "text-ink",
			note: (
				<StatusBadge status="risk" size="sm">
					{overdue} overdue
				</StatusBadge>
			),
		},
		...(noContact === null ? [] : [{ label: `No contact ${recentDays} d`, value: noContact, tone: "text-amber-600" }]),
	];
	return (
		<Card className="w-full max-w-[849px] gap-6">
			<dl className="grid grid-cols-2 gap-y-5 app-lg:min-h-[124px] app-lg:grid-cols-4">
				{metrics.map((m) => (
					<div
						key={m.label}
						className="py-0.5 app-lg:not-first:border-l app-lg:not-first:border-line app-lg:not-first:pl-[26px]"
					>
						<dt className="text-text-3">{m.label}</dt>
						<dd className={`num mt-2.5 font-display text-[40px] leading-none tracking-[-0.02em] ${m.tone}`}>
							{m.value}
						</dd>
						{m.note ? <dd className="mt-3 flex flex-wrap items-center gap-2 text-sm text-text-3">{m.note}</dd> : null}
					</div>
				))}
			</dl>
			<div>
				<div aria-hidden="true" className="flex h-3.5 gap-[3px] overflow-hidden rounded-pill">
					{STAGES.map((s) => (
						<span
							key={s}
							hidden={!stages[s]}
							className={s === "prospect" ? "bg-surface-3" : STAGE_DOT[STAGE_KEY[s]]}
							style={{ flexGrow: stages[s] ?? 0 }}
						/>
					))}
				</div>
				<ul className="mt-3 flex flex-wrap gap-[18px] text-text-2">
					{STAGES.map((s) => (
						<li key={s} className="flex items-center gap-2">
							<span className={`size-2.5 rounded-full ${STAGE_DOT[STAGE_KEY[s]]}`} />
							{STAGE_LABEL[s]}
							<span className="rounded-pill bg-surface-2 px-[7px] py-px text-sm font-semibold text-ink">
								{stages[s] ?? 0}
							</span>
						</li>
					))}
				</ul>
			</div>
		</Card>
	);
}

function Toolbar({
	tags,
	onExport,
	query,
	view,
	go,
	switchView,
	canWrite,
}: {
	tags: Summary["tags"];
	onExport: () => void;
	query: PeopleQuery;
	view: ViewValue;
	go: (q: PeopleQuery, replace?: boolean) => void;
	switchView: (view: ViewValue) => void;
	canWrite: boolean;
}) {
	return (
		<div className="flex flex-wrap items-center gap-3">
			<SearchBox go={go} />
			<FilterChip
				label="Stage"
				icon={FilterHorizontalIcon}
				searchLabel="Search stages"
				options={STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }))}
				value={query.stages}
				onValueChange={(v) => go(withFilters(query, { stages: STAGES.filter((s) => v.includes(s)) }))}
			/>
			<FilterChip
				label="Tag"
				searchLabel="Search tags"
				options={[
					...tags.map((t) => ({ value: t.id, label: t.name })),
					...query.tags.filter((id) => !tags.some((t) => t.id === id)).map((value) => ({ value, label: "Selected" })),
				]}
				value={query.tags}
				onValueChange={(tags) => go(withFilters(query, { tags }))}
			/>
			<FilterChip
				label="Source"
				searchLabel="Search sources"
				options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))}
				value={query.sources}
				onValueChange={(v) => go(withFilters(query, { sources: SOURCES.filter((s) => v.includes(s)) }))}
			/>
			<Popover>
				<PopoverTrigger asChild>
					<Button variant="ghost" icon={Add01Icon}>
						Filter
					</Button>
				</PopoverTrigger>
				<PopoverContent label="Filter" className="flex w-[300px] flex-col items-start gap-3 p-3">
					<FilterChip
						label="Adult or child"
						searchLabel="Search classifications"
						multiple={false}
						options={CLASSIFICATIONS.map((c) => ({ value: c, label: CLASSIFICATION_LABEL[c] }))}
						value={query.classification ? [query.classification] : []}
						onValueChange={(v) =>
							go(withFilters(query, { classification: CLASSIFICATIONS.find((c) => c === v.at(-1)) ?? null }))
						}
					/>
					{canWrite ? (
						<FilterChip
							label="Commitment"
							searchLabel="Search commitment states"
							multiple={false}
							options={(["active", "withdrawn", "unknown"] as const).map((c) => ({
								value: c,
								label: COMMITMENT_LABEL[c],
							}))}
							value={query.commitment === "any" ? [] : [query.commitment]}
							onValueChange={(v) => {
								const c = (["active", "withdrawn", "unknown"] as const).find((x) => x === v.at(-1));
								go(withFilters(query, { commitment: c ?? "any" }));
							}}
						/>
					) : null}
					{query.view !== "pipeline" ? (
						<FilterChip
							label="Retired"
							searchLabel="Search retired options"
							anyText="Hidden"
							multiple={false}
							options={(["include", "only"] as const).map((c) => ({ value: c, label: RETIRED_LABEL[c] }))}
							value={query.archived === "exclude" ? [] : [query.archived]}
							onValueChange={(v) => {
								const a = (["include", "only"] as const).find((x) => x === v.at(-1));
								go(withFilters(query, { archived: a ?? "exclude" }));
							}}
						/>
					) : null}
				</PopoverContent>
			</Popover>
			{query.classification ? (
				<RemovableChip
					label="Adult or child"
					value={CLASSIFICATION_LABEL[query.classification]}
					onRemove={() => go(withFilters(query, { classification: null }))}
				/>
			) : null}
			{canWrite && query.commitment !== "any" ? (
				<RemovableChip
					label="Commitment"
					value={COMMITMENT_LABEL[query.commitment]}
					onRemove={() => go(withFilters(query, { commitment: "any" }))}
				/>
			) : null}
			{query.archived !== "exclude" && query.view !== "pipeline" ? (
				<RemovableChip
					label="Retired"
					value={RETIRED_LABEL[query.archived]}
					onRemove={() => go(withFilters(query, { archived: "exclude" }))}
				/>
			) : null}
			{query.withoutLogins ? (
				<RemovableChip
					label="Team logins"
					value="Not counted"
					onRemove={() => go(withFilters(query, { withoutLogins: false }))}
				/>
			) : null}
			<span className="grow" />
			<SegmentedControl
				label="View"
				value={view}
				onValueChange={switchView}
				options={[
					{ value: "list", label: "List", icon: LeftToRightListBulletIcon },
					{ value: "card", label: "Cards", icon: GridViewIcon },
					{ value: "pipeline", label: "Pipeline", icon: KanbanIcon },
				]}
			/>
			{canWrite ? <IconButton icon={FileExportIcon} label="Export CSV" onClick={onExport} /> : null}
		</div>
	);
}

function Results({
	moves,
	query,
	data,
	go,
	canWrite,
}: {
	query: PeopleQuery;
	data: PeopleData;
	moves: ReturnType<typeof usePipelineMoves>;
	go: (q: PeopleQuery) => void;
	canWrite: boolean;
}) {
	if (data.kind === "failed")
		return (
			<StatePanel
				tone="error"
				title="We could not load your people"
				actions={
					<Button variant="primary" onClick={() => go(query)}>
						Try again
					</Button>
				}
			>
				This is a loading problem, not an empty list. Your people are safe. Try again in a moment.
			</StatePanel>
		);
	if (data.kind === "pipeline") return <PipelineBoard moves={moves} query={query} data={data} canWrite={canWrite} />;
	const page = data.page;
	const photos = new Map(page.photos.map((p) => [p.personId, listPhotoRoute(p.photo)]));
	const details = new Map(data.details.map((d) => [d.id, d]));
	const rows: ListRow[] = page.items.map((p) => {
		const detail = details.get(p.id);
		if (!detail) throw new Error("Missing directory row");
		return {
			...p,
			staff: canWrite,
			detail,
			photo: photos.get(p.id),
		};
	});
	const clear = (
		<Button
			variant="secondary"
			onClick={() =>
				go(
					withFilters(query, {
						search: "",
						stages: [],
						sources: [],
						classification: null,
						commitment: "any",
						archived: "exclude",
						withoutLogins: false,
						tags: [],
					}),
				)
			}
		>
			Clear filters
		</Button>
	);
	return (
		<div className="flex flex-col gap-4">
			{query.view === "card" ? (
				rows.length ? (
					<ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3.5" aria-label="People">
						{rows.map((p) => (
							<li key={p.id}>
								<PersonCard
									name={p.displayName}
									tone={avatarTone(p)}
									photo={p.photo}
									href={`/people/${p.id}`}
									linkAs={RowCardLink}
									meta={p.email ?? p.phone ?? undefined}
									footer={<PersonBadges person={p} />}
								/>
							</li>
						))}
					</ul>
				) : (
					<EmptyState icon={UserMultipleIcon} title="No one matches" action={isFiltered(query) ? clear : null}>
						Try a different search or remove a filter.
					</EmptyState>
				)
			) : (
				<DataTable
					caption="People"
					columns={canWrite ? COLUMNS : MEMBER_COLUMNS}
					minWidth={1080}
					fitBelow="app-sm"
					state={{ status: "ready", data: rows }}
					rowId={(p) => p.id}
					rowLabel={(p) => p.displayName}
					empty={{
						icon: UserMultipleIcon,
						title: "No one matches",
						text: "Try a different search or remove a filter.",
						action: isFiltered(query) ? clear : undefined,
					}}
				/>
			)}
			<Pager query={query} shown={page.items.length} total={page.total ?? 0} go={go} />
		</div>
	);
}

function Pager({
	query,
	shown,
	total,
	go,
}: {
	query: PeopleQuery;
	shown: number;
	total: number;
	go: (q: PeopleQuery) => void;
}) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<span className="text-text-3" role="status">
				{rangeText(query, shown, total)}
			</span>
			<Pagination page={query.page} pageCount={pageCount(total)} onPageChange={(n) => go({ ...query, page: n })} />
		</div>
	);
}

function RowCardLink({ className, ...props }: ComponentProps<typeof CardLink>) {
	return <CardLink {...props} className={`${className ?? ""} scroll-mb-24`} />;
}

function PersonBadges({ person }: { person: PlantPerson }) {
	return (
		<span className="flex flex-wrap items-center gap-1.5">
			<StageChip stage={STAGE_KEY[person.stage]}>{STAGE_LABEL[person.stage]}</StageChip>
			{person.lifecycle.state !== "live" ? (
				<StatusBadge status="unknown" size="sm">
					{person.lifecycle.state === "merged" ? "Merged" : "Retired"}
				</StatusBadge>
			) : null}
		</span>
	);
}

const COLUMNS: Column<ListRow>[] = [
	{
		key: "person",
		header: <span className="inline-block app-sm:ml-12 app-sm:pb-[7px]">Person</span>,
		width: "320px",
		cell: (p) => (
			<div
				className={
					p.staff
						? "flex items-center gap-3 app-sm:ml-12 app-sm:w-[244px]"
						: "flex items-center gap-3 app-sm:max-w-[390px]"
				}
			>
				<Avatar tone={avatarTone(p)} name={p.displayName} src={p.photo} size="sm" decorative />
				<div className="min-w-0 max-app-sm:wrap-anywhere">
					<PersonLink href={`/people/${p.id}`} className="scroll-mb-24 font-medium text-ink hover:underline">
						{p.displayName}
					</PersonLink>
					<div className="mt-0.5 text-sm text-text-3 app-sm:truncate">
						{p.email ??
							p.phone ??
							(p.detail.inviter ? `Invited by ${p.detail.inviter}` : (p.detail.household ?? "No contact details"))}
					</div>
					<div className="mt-1.5 app-sm:hidden">
						<PersonBadges person={p} />
					</div>
				</div>
			</div>
		),
	},
	{ key: "stage", width: "166px", header: "Stage", hideBelow: "app-sm", cell: (p) => <PersonBadges person={p} /> },
	{
		key: "contact",
		header: "Last contact",
		width: "152px",
		hideBelow: "app-sm",
		cell: (p) =>
			p.detail.lastContactedAt ? <When at={p.detail.lastContactedAt} /> : <span className="text-text-3">None</span>,
	},
	{
		key: "vision",
		header: "Vision meetings",
		width: "152px",
		hideBelow: "app-sm",
		cell: ({ detail }) => (
			<span className="inline-flex num items-center gap-2 text-md">
				{detail.vision}
				<span aria-hidden="true" className="flex gap-[3px]">
					{Array.from({ length: Math.min(5, detail.vision) }, (_, i) => (
						<span key={i} className="size-[7px] rounded-full bg-green-500" />
					))}
				</span>
			</span>
		),
	},
	{
		key: "ministry",
		header: "Ministry",
		width: "140px",
		hideBelow: "app-sm",
		cell: ({ detail }) =>
			detail.teamNames.length ? (
				<span className="flex flex-wrap gap-1">{detail.teamNames.map(ministryTag)}</span>
			) : (
				<span className="text-text-3">None</span>
			),
	},
	{
		key: "tags",
		header: "Tags",
		hideBelow: "app-sm",
		cell: ({ detail }) => (
			<span className="flex flex-wrap gap-1">
				{detail.tags.map((t) => {
					const look = tagLook(t.color);
					return (
						<Tag
							key={t.id}
							tone={look.tone}
							className="h-auto min-h-[26px] max-w-full gap-1 px-2.5 wrap-anywhere whitespace-normal"
						>
							{look.dot ? (
								<span className="size-2 flex-none rounded-full" style={{ backgroundColor: look.dot }} />
							) : null}
							{t.name}
						</Tag>
					);
				})}
			</span>
		),
	},
	{
		key: "open",
		header: "Person",
		srOnlyHeader: true,
		width: "56px",
		hideBelow: "app-sm",
		cell: (p) => (
			<PersonLink
				href={`/people/${p.id}`}
				aria-hidden="true"
				tabIndex={-1}
				className="grid size-7 place-items-center text-text-3"
			>
				<Icon icon={ArrowRight01Icon} size={16} />
			</PersonLink>
		),
	},
];
const MEMBER_COLUMNS = COLUMNS.filter((c) => c.key !== "contact").map((c) =>
	c.key === "person"
		? { ...c, header: "Person", width: "35%" }
		: c.key === "stage"
			? { ...c, width: "18%" }
			: c.key === "vision"
				? { ...c, width: "16%" }
				: c.key === "ministry"
					? { ...c, width: "13%" }
					: c,
);
function avatarTone(p: PlantPerson) {
	const tones = ["blue", "amber", "green", "teal", "violet"] as const;
	return tones[p.displayName.charCodeAt(0) % tones.length];
}

function RemovableChip({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
	return (
		<span className="inline-flex h-10 flex-none items-center gap-2 rounded-pill bg-amber-100 pr-1.5 pl-3.5 font-medium whitespace-nowrap text-amber-600 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ef-amber-500)_35%,transparent)]">
			{label}
			<span className="font-normal">{value}</span>
			<IconButton icon={Cancel01Icon} label={`Remove ${label.toLowerCase()} filter`} size="sm" onClick={onRemove} />
		</span>
	);
}
