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
import { Avatar, PipelineColumn, StatusBadge, Tag } from "@everyfield/ui/display";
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
} from "./parts.tsx";
import { StageDialog, type PersonDraft } from "./StageDialog.tsx";

import type { PeopleData } from "./page-data.ts";
type Board = Extract<PeopleData, { kind: "pipeline" }>;
type Pipeline = z.infer<typeof people.pipelineResult>;
type Group = Pipeline["groups"][number];
type CardData = Group["cards"][number];
type PlantPerson = z.infer<typeof people.plantPerson>;

export function PipelineBoard({ query, data, canWrite }: { query: PeopleQuery; data: Board; canWrite: boolean }) {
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
			const next = { from: pipeline, moved: new Map(base.moved), columns: new Map(base.columns) };
			edit(next);
			return next;
		});
	const place = (card: CardData) => change((s) => void s.moved.set(card.person.id, card));
	const answered = (column: ColumnValue, answer: Answer) => change((s) => void s.columns.set(column, answer));
	const [dragged, setDragged] = useState<CardData | null>(null);
	const [over, setOver] = useState<StageValue | null>(null);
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
				<div className="grid min-w-[1166px] grid-cols-7 gap-2.5">
					{pipeline.groups.map((g) => (
						<Column
							key={g.column}
							group={g}
							committed={data.committed}
							details={details}
							moved={now.moved}
							answer={now.columns.get(g.column)}
							onAnswer={(a) => answered(g.column, a)}
							query={query}
							canWrite={canWrite}
							over={over}
							onDragOver={(e, stage) => {
								if (!dragged || dragged.person.stage === stage) return;
								e.preventDefault();
								setOver(stage);
							}}
							onDragLeave={() => setOver(null)}
							onDrop={(e, stage) => {
								e.preventDefault();
								setOver(null);
								if (dragged && dragged.person.stage !== stage) move(dragged, stage);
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
						place({ ...moving.card, person: person ?? moving.card.person });
						for (const column of columns ?? []) answered(column.column, column);
					}}
					onConflict={() => router.refresh()}
				/>
			) : null}
		</>
	);
}

type Answer = ColumnAnswer<PlantPerson["revision"]>;
type Since = { from: Pipeline; moved: Map<string, CardData>; columns: Map<ColumnValue, Answer> };
const nothingSince = (pipeline: Pipeline): Since => ({ from: pipeline, moved: new Map(), columns: new Map() });
function Column({
	group,
	moved,
	answer,
	onAnswer,
	query,
	canWrite,
	over,
	committed,
	details,
	dragging,
	onDragOver,
	onDragLeave,
	onDrop,
	onDragStart,
	onDragEnd,
	onMove,
}: {
	group: Group;
	moved: ReadonlyMap<string, CardData>;
	answer: Answer | undefined;
	onAnswer: (answer: Answer) => void;
	query: PeopleQuery;
	canWrite: boolean;
	over: StageValue | null;
	committed: Board["committed"];
	details: ReadonlyMap<string, Board["details"][number]>;
	dragging: string | null;
	onDragOver: (e: DragEvent, stage: StageValue) => void;
	onDragLeave: () => void;
	onDrop: (e: DragEvent, stage: StageValue) => void;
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
	const loaded = [...group.cards, ...more_.cards];
	const cards = columnCards(group.column, loaded, moved, answer, pending?.from === group ? pending.ids : undefined);
	const lanes = STAGES.filter((s) => columnOf(s) === group.column);
	const router = useRouter();
	const own = useLocalStore(() => createPersonStore<{ revision: string }, null>({ revision: group.revision }));
	const columnRevision = answer?.revision ?? group.revision;
	const store = useMemo(() => withServer(own, { revision: columnRevision }), [own, columnRevision]);
	const order = usePersonState(store);
	const [said, setSaid] = useState("");
	const filtered = isFiltered(query);
	const complete = !filtered && !more_.next && cards.length <= 100;
	async function reorder(card: CardData, direction: "up" | "down") {
		const lane = cards.filter((c) => c.person.stage === card.person.stage);
		const ordered = moveInOrder(
			lane.map((c) => c.person.id),
			card.person.id,
			direction,
		);
		const ids = cards.filter((c) => c.person.id !== card.person.id).map((c) => c.person.id);
		const target = ordered.indexOf(card.person.id);
		const neighbor = ordered[direction === "up" ? target + 1 : target - 1];
		if (!neighbor) return;
		ids.splice(ids.findIndex((id) => id === neighbor) + (direction === "down" ? 1 : 0), 0, card.person.id);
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
				? { from: group, cards: [...more_.cards, ...r.value.cards], next: r.value.next }
				: { ...more_, problem: problemOf(r) },
		);
	}

	return (
		<>
			{lanes.map((stage) => {
				const lane = cards.filter((c) => c.person.stage === stage);
				const count =
					(stage === "core_group" || stage === "launch_team" || stage === "leader"
						? committed[stage]
						: (group.total ?? 0)) +
					lane.length -
					loaded.filter((c) => c.person.stage === stage).length;
				return (
					<div
						key={stage}
						data-revision={order.saved.revision}
						onDragOver={canWrite ? (e) => onDragOver(e, stage) : undefined}
						onDragLeave={canWrite ? onDragLeave : undefined}
						onDrop={canWrite ? (e) => onDrop(e, stage) : undefined}
					>
						<PipelineColumn
							className="min-w-0 [&>h3]:text-md"
							stage={STAGE_KEY[stage]}
							count={count}
							dropTarget={over === stage}
						>
							{lane.length ? (
								<ul className="flex flex-col gap-2.5" aria-label={`${STAGE_LABEL[stage]} people`}>
									{lane.map((card) => {
										const detail = details.get(card.person.id);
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
																first={card === lane[0]}
																last={card === lane.at(-1)}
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
														{detail?.teamNames.map((name) => (
															<Tag
																key={name}
																tone="green"
																className="h-auto min-h-[26px] max-w-full px-2.5 wrap-anywhere whitespace-normal"
															>
																{name}
															</Tag>
														))}
														<CardBadges card={card} />
													</div>
												</article>
											</li>
										);
									})}
								</ul>
							) : null}
							{more_.next && lane.length < count ? (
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
			})}
		</>
	);
}

function CardBadges({ card }: { card: CardData }) {
	const overdue = card.activeParentDuties.filter((d) => d.warning === "overdue").length;
	const undated = card.activeParentDuties.filter((d) => d.warning === "missing_due_date").length;

	const quiet = card.inactivity.level;
	if (!overdue && !undated && quiet === "none") return null;
	return (
		<span className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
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
					status={quiet === "alert" ? "risk" : "attention"}
					size="sm"
					className="h-auto min-h-[22px] max-w-full whitespace-normal"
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
