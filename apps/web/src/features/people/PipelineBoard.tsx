"use client";

import { counted, lost } from "@everyfield/contracts/common";
import { InformationCircleIcon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type * as people from "@everyfield/contracts/people";
import {
	Button,
	Menu,
	MenuContent,
	MenuItem,
	MenuLabel,
	MenuSeparator,
	MenuTrigger,
	InlineAlert,
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@everyfield/ui/controls";
import { Avatar, PipelineColumn, StageChip, StatusBadge } from "@everyfield/ui/display";
import { Icon, useViewerNow } from "@everyfield/ui/foundations";
import { useMemo, useState, type DragEvent } from "react";
import type { z } from "zod";
import { reorderPipeline } from "./actions.ts";
import { loadColumn } from "./fetch.ts";
import { useRouter } from "next/navigation";
import {
	columnCards,
	columnOf,
	isFiltered,
	listRequest,
	moveInOrder,
	STAGE_KEY,
	STAGE_LABEL,
	STAGES,
	type ColumnAnswer,
	type ColumnValue,
	type PeopleQuery,
	type StageValue,
} from "./model.ts";
import { useLocalStore } from "../../components/store.ts";
import { createPersonStore, runSave, withServer, type PersonStore } from "./person.store.ts";
import {
	PersonLink,
	FormProblem,
	fresh,
	prefetchWarnings,
	problemOf,
	problemText,
	usePersonState,
	When,
	ministryTag,
} from "./parts.tsx";
import { StageDialog, type PersonDraft } from "./StageDialog.tsx";

import type { PeopleData } from "./page-data.ts";
type Board = Extract<PeopleData, { kind: "pipeline" }>;
type Pipeline = z.infer<typeof people.pipelineResult>;
type Group = Pipeline["groups"][number];
type CardData = Group["cards"][number] & { detail?: Board["details"][number] };
type Moves = Map<string, CardData & { original: StageValue }>;

export function usePipelineMoves(data: PeopleData) {
	const pipeline = data.kind === "pipeline" ? data.pipeline : null;
	const [state, setState] = useState<{ pipeline: Pipeline | null; moved: Moves }>(() => ({
		pipeline,
		moved: new Map(),
	}));
	const moved: Moves = state.pipeline === pipeline ? state.moved : new Map();
	function place(card: CardData, person: PlantPerson | null) {
		setState((previous) => {
			const next: Moves = previous.pipeline === pipeline ? new Map(previous.moved) : new Map();
			const id = card.person.id;
			const original = next.get(id)?.original ?? card.person.stage;
			next.set(id, { ...card, original, person: person ?? card.person });
			return { pipeline, moved: next };
		});
	}
	const summary = data.kind === "failed" ? null : data.summary;
	if (!summary || !moved.size) return { summary, moved, place };
	const stages = { ...summary.stages };
	for (const { original, person } of moved.values()) {
		stages[original] = (stages[original] ?? 0) - 1;
		stages[person.stage] = (stages[person.stage] ?? 0) + 1;
	}
	return { summary: { ...summary, stages }, moved, place };
}
type PlantPerson = z.infer<typeof people.plantPerson>;

export function PipelineBoard({
	query,
	data,
	moves,
	canWrite,
}: {
	query: PeopleQuery;
	data: Board;
	moves: ReturnType<typeof usePipelineMoves>;
	canWrite: boolean;
}) {
	const { pipeline } = data;
	const details = new Map(data.details.map((d) => [d.id, d]));
	const router = useRouter();
	const [moving, setMoving] = useState<{
		store: PersonStore<PlantPerson, PersonDraft>;
		card: CardData;
		target?: StageValue;
	} | null>(null);
	const [since, setSince] = useState<Since>(() => nothingSince(pipeline));
	const now = since.from === pipeline ? since : nothingSince(pipeline);
	const change = (edit: (s: Since) => void) =>
		setSince((s) => {
			const base = s.from === pipeline ? s : nothingSince(pipeline);
			const next = { from: pipeline, columns: new Map(base.columns) };
			edit(next);
			return next;
		});
	const answered = (column: ColumnValue, answer: Answer) => change((s) => void s.columns.set(column, answer));
	const [dragged, setDragged] = useState<CardData | null>(null);
	const [over, setOver] = useState<ColumnValue | null>(null);
	const move = (card: CardData, target?: StageValue) => {
		prefetchWarnings(card.person.id);
		setMoving({ store: createPersonStore<PlantPerson, PersonDraft>(card.person), card, target });
	};

	return (
		<>
			<div
				role="region"
				aria-label="Pipeline"
				tabIndex={0}
				className="-mx-1 overflow-x-auto px-1 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ef-focus)]"
			>
				<div className="grid min-w-[920px] grid-cols-5 gap-2.5 app-lg:min-w-[1166px] app-lg:grid-cols-7">
					{pipeline.groups.map((g) => (
						<Column
							key={g.column}
							group={g}
							details={details}
							moved={moves.moved}
							answer={now.columns.get(g.column)}
							onAnswer={(a) => answered(g.column, a)}
							query={query}
							canWrite={canWrite}
							dropTarget={over === g.column && dragged !== null && !inColumn(dragged, g.column)}
							onDragOver={(e) => {
								if (!dragged || inColumn(dragged, g.column)) return;
								e.preventDefault();
								setOver(g.column);
							}}
							onDragLeave={() => setOver((o) => (o === g.column ? null : o))}
							onDrop={(e) => {
								e.preventDefault();
								setOver(null);
								if (dragged && !inColumn(dragged, g.column)) move(dragged, g.column);
								setDragged(null);
							}}
							onDragStart={setDragged}
							onDragEnd={() => {
								setDragged(null);
								setOver(null);
							}}
							dragging={dragged?.person.id ?? null}
							onMove={move}
						/>
					))}
				</div>
			</div>
			<div className="flex justify-end">
				<WarningsHelp thresholds={pipeline.inactivity} />
			</div>
			{moving ? (
				<StageDialog
					key={moving.card.person.id}
					open
					onOpenChange={(open) => !open && setMoving(null)}
					store={moving.store}
					target={moving.target}
					from={columnOf(moving.card.person.stage)}
					onStage={(person, columns) => {
						moves.place(moving.card, person);
						for (const column of columns ?? []) answered(column.column, column);
					}}
					onConflict={() => router.refresh()}
				/>
			) : null}
		</>
	);
}

type Answer = ColumnAnswer<PlantPerson["revision"]>;
type Since = { from: Pipeline; columns: Map<ColumnValue, Answer> };
const nothingSince = (pipeline: Pipeline): Since => ({ from: pipeline, columns: new Map() });
const inColumn = (card: CardData, column: ColumnValue) => columnOf(card.person.stage) === column;

function Column({
	details,
	group,
	moved,
	answer,
	onAnswer,
	query,
	canWrite,
	dropTarget,
	dragging,
	onDragOver,
	onDragLeave,
	onDrop,
	onDragStart,
	onDragEnd,
	onMove,
}: {
	group: Group;
	details: ReadonlyMap<string, Board["details"][number]>;
	moved: ReadonlyMap<string, CardData>;
	answer: Answer | undefined;
	onAnswer: (answer: Answer) => void;
	query: PeopleQuery;
	canWrite: boolean;
	dropTarget: boolean;
	dragging: string | null;
	onDragOver: (e: DragEvent) => void;
	onDragLeave: () => void;
	onDrop: (e: DragEvent) => void;
	onDragStart: (card: CardData) => void;
	onDragEnd: () => void;
	onMove: (card: CardData, target?: StageValue) => void;
}) {
	const [extra, setExtra] = useState<{ from: Group; cards: CardData[]; next: number | null; problem?: string }>({
		from: group,
		cards: [],
		next: group.next,
	});
	const more_ = extra.from === group ? extra : { from: group, cards: [], next: group.next };
	const [loading, setLoading] = useState(false);
	const [pending, setPending] = useState<{ from: Group; ids: string[] } | null>(null);
	const loaded: CardData[] = [...group.cards, ...more_.cards];
	const cards = columnCards(
		group.column,
		loaded,
		moved,
		answer,
		pending?.from === group ? pending.ids : undefined,
	).filter((c) => !query.stages.length || query.stages.includes(c.person.stage));
	const count = (group.total ?? loaded.length) + cards.length - loaded.length;
	const router = useRouter();
	const own = useLocalStore(() => createPersonStore<{ revision: string }, null>({ revision: group.revision }));
	const columnRevision = answer?.revision ?? group.revision;
	const store = useMemo(() => withServer(own, { revision: columnRevision }), [own, columnRevision]);
	const order = usePersonState(store);
	const [said, setSaid] = useState("");
	const filtered = isFiltered(query);
	const complete = !filtered && !more_.next && cards.length <= 100;
	async function reorder(card: CardData, direction: "up" | "down") {
		const ids = moveInOrder(
			cards.map((c) => c.person.id),
			card.person.id,
			direction,
		);
		const at = ids.indexOf(card.person.id);
		const input = { column: group.column, personId: card.person.id, afterId: ids[at - 1] ?? null };
		const rev = order.saved.revision;
		setPending({ from: group, ids });
		const r = await runSave(store, "order", { input, rev }, (key) => reorderPipeline(key, rev, input), {
			fresh,
			toPerson: (v) => ({ revision: v.revision }),
		});
		setPending(null);
		if (r?.status === "ok") {
			onAnswer(r.value);
			setSaid(
				r.value.personIds.join() === ids.join()
					? `${card.person.displayName} moved ${direction}.`
					: "The order changed somewhere else. The column shows the latest order.",
			);
		} else if (r?.status === "refused" && r.code === "conflict") {
			setSaid("");
			router.refresh();
		}
	}
	async function more() {
		if (!more_.next || loading) return;
		setLoading(true);
		const r = await loadColumn(listRequest(query), group.column, more_.next).catch(() => lost);
		setLoading(false);
		setExtra(
			r.status === "ok"
				? {
						from: group,
						cards: [
							...more_.cards,
							...r.value.cards.map((card) => ({
								...card,
								detail: r.value.details.find((d) => d.id === card.person.id),
							})),
						],
						next: r.value.next,
					}
				: { ...more_, problem: problemOf(r) },
		);
	}

	return (
		<div
			data-revision={order.saved.revision}
			className={group.column === "core_group" ? "app-lg:col-span-3" : undefined}
			onDragOver={canWrite ? onDragOver : undefined}
			onDragLeave={canWrite ? onDragLeave : undefined}
			onDrop={canWrite ? onDrop : undefined}
		>
			<PipelineColumn
				className="min-w-0 [&>h3]:text-md"
				stage={STAGE_KEY[group.column]}
				count={count}
				dropTarget={dropTarget}
			>
				{cards.length ? (
					<ul
						className={
							group.column === "core_group" ? "grid grid-cols-1 gap-2.5 app-lg:grid-cols-3" : "flex flex-col gap-2.5"
						}
						aria-label={`${STAGE_LABEL[group.column]} people`}
					>
						{cards.map((card) => {
							const detail = card.detail ?? details.get(card.person.id);
							return (
								<li
									key={card.person.id}
									draggable={canWrite}
									onDragStart={(e) => {
										e.dataTransfer.effectAllowed = "move";
										e.dataTransfer.setData("text/plain", card.person.displayName);
										onDragStart(card);
									}}
									onDragEnd={onDragEnd}
									className={canWrite ? "relative cursor-grab active:cursor-grabbing" : undefined}
								>
									<article
										aria-label={card.person.displayName}
										data-dragging={dragging === card.person.id}
										className="relative flex flex-col gap-2.5 rounded-card bg-surface-raised p-3 shadow-raised data-[dragging=true]:rotate-2 motion-reduce:rotate-0"
									>
										<div className="flex items-center gap-2.5">
											{canWrite ? (
												<MoveMenu
													card={card}
													onMove={onMove}
													onReorder={complete && order.pending === null ? (d) => reorder(card, d) : null}
													why={filtered ? "Clear filters to reorder" : "Show the whole column to reorder"}
													first={card === cards[0]}
													last={card === cards.at(-1)}
												/>
											) : (
												<Avatar size="sm" name={card.person.displayName} decorative />
											)}
											<div className="min-w-0 wrap-anywhere">
												<PersonLink
													href={`/people/${card.person.id}`}
													className="block leading-[1.2] font-semibold after:absolute after:inset-0 hover:underline"
												>
													{card.person.displayName}
												</PersonLink>
												<div className="text-xs text-text-3">
													{detail?.lastContactedAt ? (
														<When at={detail.lastContactedAt} />
													) : (
														<>
															Added <When at={card.person.createdAt} />
														</>
													)}
												</div>
											</div>
										</div>
										<div className="flex flex-wrap items-center justify-between gap-1.5 empty:hidden">
											{detail?.teamNames.map(ministryTag)}
											<CardBadges card={card} />
										</div>
									</article>
								</li>
							);
						})}
					</ul>
				) : null}
				{more_.next ? (
					<Button variant="ghost" size="sm" onClick={more} loading={loading} className="self-center">
						Show more
					</Button>
				) : null}
				<FormProblem code={more_.problem} />
				<InlineAlert>
					{order.errors.order
						? order.errors.order === "conflict"
							? "The order changed somewhere else. The column now shows the latest order; try the move again."
							: problemText(order.errors.order)
						: null}
				</InlineAlert>
				<p role="status" className="sr-only">
					{said}
				</p>
			</PipelineColumn>
		</div>
	);
}

function CardBadges({ card }: { card: CardData }) {
	const overdue = card.activeParentDuties.filter((d) => d.warning === "overdue").length;
	const undated = card.activeParentDuties.filter((d) => d.warning === "missing_due_date").length;
	const stage = card.person.stage;
	const quiet = card.inactivity.level;
	if (!overdue && !undated && quiet === "none" && stage !== "launch_team" && stage !== "leader") return null;
	return (
		<span className="flex flex-wrap items-center gap-1.5">
			{stage === "launch_team" || stage === "leader" ? (
				<StageChip stage={STAGE_KEY[stage]}>{STAGE_LABEL[stage]}</StageChip>
			) : null}
			{overdue ? (
				<StatusBadge status="risk" size="sm">
					{overdue} overdue
				</StatusBadge>
			) : null}
			{undated ? (
				<StatusBadge status="attention" size="sm">
					No due date
				</StatusBadge>
			) : null}
			{quiet !== "none" ? (
				<StatusBadge
					className="h-auto min-h-[22px] max-w-full gap-1 px-1 whitespace-normal"
					status={quiet === "alert" ? "risk" : "attention"}
					size="sm"
				>
					<NoActivityFor since={card.inactivity.lastActivityAt} />
				</StatusBadge>
			) : null}
		</span>
	);
}

function NoActivityFor({ since }: { since: string }) {
	const now = useViewerNow();
	if (now === null) return "No activity";
	const days = Math.max(1, Math.floor((now - Date.parse(since)) / 86_400_000));
	return `No activity for ${counted(days, "day")}`;
}

function WarningsHelp({ thresholds }: { thresholds: Pipeline["inactivity"] }) {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button variant="ghost" size="sm" icon={InformationCircleIcon}>
					How warnings work
				</Button>
			</PopoverTrigger>
			<PopoverContent label="How warnings work" align="end" className="w-[340px] p-3">
				<dl className="flex flex-col gap-3 text-sm text-ink-2">
					<div className="flex flex-col gap-1">
						<dt>
							<StatusBadge status="attention" size="sm">
								No activity
							</StatusBadge>
						</dt>
						<dd>No note, contact or change on the person for more than {counted(thresholds.warningDays, "day")}.</dd>
					</div>
					<div className="flex flex-col gap-1">
						<dt>
							<StatusBadge status="risk" size="sm">
								No activity
							</StatusBadge>
						</dt>
						<dd>The same, for more than {counted(thresholds.alertDays, "day")}.</dd>
					</div>
					<div className="flex flex-col gap-1">
						<dt>
							<StatusBadge status="risk" size="sm">
								Overdue
							</StatusBadge>
						</dt>
						<dd>A follow-up task whose due date has passed in the church&rsquo;s time zone.</dd>
					</div>
					<div className="flex flex-col gap-1">
						<dt>
							<StatusBadge status="attention" size="sm">
								No due date
							</StatusBadge>
						</dt>
						<dd>A follow-up task with no due date.</dd>
					</div>
				</dl>
				<p className="mt-3 border-t border-line pt-3 text-sm text-ink-2">
					Owners and Admins change these days in Settings, Church.
				</p>
			</PopoverContent>
		</Popover>
	);
}

function MoveMenu({
	card,
	onMove,
	onReorder,
	first,
	last,
	why,
}: {
	card: CardData;
	why: string;
	onMove: (card: CardData, target?: StageValue) => void;
	onReorder: ((direction: "up" | "down") => void) | null;
	first: boolean;
	last: boolean;
}) {
	return (
		<span className="relative z-10 shrink-0">
			<Menu>
				<MenuTrigger asChild>
					<Button
						variant="ghost"
						size="sm"
						aria-label={`Move ${card.person.displayName}`}
						className="relative size-8 p-0"
					>
						<Avatar size="sm" name={card.person.displayName} decorative />
						<Icon
							icon={MoreHorizontalIcon}
							size={16}
							className="absolute -right-1 -bottom-1 rounded-full bg-surface-2 text-ink shadow-control"
						/>
					</Button>
				</MenuTrigger>
				<MenuContent align="end">
					<MenuLabel>{onReorder ? "Order in this column" : why}</MenuLabel>
					<MenuItem disabled={!onReorder || first} onSelect={() => onReorder?.("up")}>
						Move up
					</MenuItem>
					<MenuItem disabled={!onReorder || last} onSelect={() => onReorder?.("down")}>
						Move down
					</MenuItem>
					<MenuSeparator />
					<MenuLabel>Move to stage</MenuLabel>
					{STAGES.filter((s) => s !== card.person.stage).map((s) => (
						<MenuItem key={s} onSelect={() => onMove(card, s)}>
							{STAGE_LABEL[s]}
						</MenuItem>
					))}
				</MenuContent>
			</Menu>
		</span>
	);
}
