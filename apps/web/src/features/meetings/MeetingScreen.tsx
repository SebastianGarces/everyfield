"use client";

import {
	ArrowDown01Icon,
	Mail01Icon,
	StarIcon,
	Calendar03Icon,
	CalendarRemove01Icon,
	CheckmarkCircle02Icon,
	Clock01Icon,
	Delete02Icon,
	Edit02Icon,
	Location01Icon,
	MoreHorizontalIcon,
	Undo02Icon,
} from "@hugeicons/core-free-icons";
import { counted, countWord, localDate, lost, namesText } from "@everyfield/contracts/common";
import {
	Button,
	CardIcon,
	InsightCard,
	InsightPill,
	InsightTop,
	InsightTitle,
	InsightMetric,
	buttonVariants,
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	Field,
	IconButton,
	Input,
	IntentLink,
	Menu,
	MenuContent,
	MenuItem,
	MenuLabel,
	MenuSeparator,
	MenuTrigger,
	PageHeader,
	Tab,
	Tabs,
	TabsList,
	TabsPanel,
	toast,
} from "@everyfield/ui/controls";
import { Avatar, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useRouter } from "next/navigation";
import { averageOf } from "@everyfield/contracts/meetings";
import { useOptimistic, useState, useTransition } from "react";
import { FixedFrame } from "../../components/frame/FixedFrame.tsx";
import { useAddress, writeAddress } from "../../components/location.ts";
import { useLocalStore, useShallow, useStore } from "../../components/store.ts";
import type { Wait } from "../../components/save/model.ts";
import {
	NoticeInDialog,
	RecordDialog,
	SaveNotice,
	useSaveIntent,
	type SaveIntent,
} from "../../components/save/parts.tsx";
import {
	changeStatus,
	completePractice,
	correctOccurrence,
	correctPractice,
	correctEvaluation,
	recordEvaluation,
	saveOwnRsvp,
	settleAttendance,
} from "./actions.ts";
import { linkedTasks, reloadMeeting } from "./fetch.ts";
import { createRead, useRead } from "../../components/read.tsx";
import {
	AttendanceCard,
	attendanceAfter,
	HELD,
	EvaluationCard,
	EvaluationDialog,
	HistoryDialog,
	settledText,
	SettleDialog,
	useEvaluationHistory,
	usePresence,
	warmSeats,
	type EvaluationEditing,
	type EvaluationInput,
	type SettleEditing,
	type SettleInput,
} from "./Attendance.tsx";
import { AgendaCard } from "./Agenda.tsx";
import { ReasonDialog } from "./dialogs.tsx";
import { ADD_GUEST, GuestList, useGuestLane } from "./GuestList.tsx";
import { createMeetingScreenStore } from "./MeetingScreen.store.ts";
import { KitCard, KitRing } from "./Kit.tsx";
import {
	CARD_LABEL,
	CARD_RESPONSES,
	problemText,
	rsvpCounts,
	RSVP_LABEL,
	STATUS_ACTION,
	statusSavedText,
	statusMoves,
	statusView,
	TYPE_LABEL,
	whenText,
	type Detail,
	type MeetingStatus,
	type Outcome,
	type Scores,
} from "./model.ts";
import { MeetingStatusBadge, RsvpBar } from "./parts.tsx";
import { defaultTab, nextStep, pickTab, type Primary, type TabId } from "./next-step.ts";
import { MeetingInvitations } from "../communication/MeetingInvitations.tsx";
import { deleteFromList } from "./deletions.store.ts";
import {
	applyChange,
	withAttendanceRevision,
	withAttendees,
	type Change,
	type GuestRow,
	type PageView,
} from "./page-state.ts";
import { PlanMeetingDialog, prefetchPlanReads } from "./PlanMeetingDialog.tsx";
import { RosterUpdate } from "./RosterUpdate.tsx";
import type { MeetingPageData } from "./server.ts";

const FILL_FRAME = "app-md:-mb-[72px] app-md:flex app-md:h-[var(--frame-h,calc(100dvh-420px))] app-md:flex-col";
const FILL_GRID = "app-md:min-h-0 app-md:flex-1 app-md:grid-rows-[minmax(0,1fr)] app-md:items-stretch";
const FILL_PANEL = "app-md:flex app-md:min-h-0 app-md:flex-col";
const PANEL_CELL = "app-md:col-start-2 app-md:row-start-1 app-md:pt-0";
const FILL_ASIDE = "app-md:-mx-1 app-md:min-h-0 app-md:overflow-y-auto app-md:px-1 app-md:pb-1";

type Reason = "void" | "restore" | "not_held";
type MeetingForm = ({ kind: "held"; at: string } | { kind: "reason"; reason: Reason; why: string }) & {
	problem?: string;
};

export function MeetingScreen({ data: loaded, canWrite }: { data: MeetingPageData; canWrite: boolean }) {
	const router = useRouter();
	const [server, setServer] = useState(loaded);
	const [data, setData] = useState(loaded);
	if (server !== loaded) {
		setServer(loaded);
		setData(loaded);
	}
	const tabs: TabId[] = data.meeting.type === "vision_meeting" ? ["guests", "kit", "results"] : ["guests", "results"];
	const store = useLocalStore(() =>
		createMeetingScreenStore({
			firstTab: defaultTab(data.meeting.status, data.attendance?.finalized != null),
		}),
	);
	const { firstTab, dialog, preview, cardsRequest, evaluationDraft, issues } = useStore(
		store,
		useShallow((s) => ({
			firstTab: s.firstTab,
			dialog: s.dialog,
			preview: s.preview,
			cardsRequest: s.cardsRequest,
			evaluationDraft: s.evaluationDraft,
			issues: s.issues,
		})),
	);
	const {
		open: openDialog,
		close: closeDialog,
		askForCards,
		draftEvaluation,
		markIssues,
		preview: showPreview,
	} = store.getState().actions;
	const [, startTransition] = useTransition();
	const [status, setOptimisticStatus] = useOptimistic(data.meeting.status);
	const [view, project] = useOptimistic<PageView, Change>(
		{ guests: data.guests, cards: data.cards, own: data.own, agenda: data.meeting.agenda, attendance: data.attendance },
		applyChange,
	);
	const meetingLane = useSaveIntent<MeetingForm>({ explain: problemText });
	const ownLane = useSaveIntent({ explain: problemText });
	const settleLane = useSaveIntent<SettleEditing>({ explain: problemText });
	const evaluationLane = useSaveIntent<EvaluationEditing>({ explain: problemText });
	function chooseOwn(rsvp: "confirmed" | "declined") {
		if (ownLane.wait) return;
		startTransition(async () => {
			project({ kind: "own", rsvp });
			await ownLane.save({
				what: "Your answer",
				send: (key) => saveOwnRsvp(key, m.id, rsvp),
				ok: ({ guest: g }) =>
					startTransition(() =>
						setData((d) => ({
							...d,
							guests: d.guests?.map((x) => (x.id === g.id ? g : x)) ?? null,
							own: d.own ? { ...d.own, rsvp: g.rsvp, revision: g.revision } : null,
						})),
					),
				refused: (code) => code === "conflict" && stale(),
			});
		});
	}
	const m = { ...(preview ?? data.meeting), status, agenda: view.agenda };
	const thisYear = Number(data.now.slice(0, 4));
	const vision = m.type === "vision_meeting";
	const practice = m.type === "prelaunch_practice";

	const setMeeting = (meeting: Detail) => setData((d) => ({ ...d, meeting }));
	const stale = () =>
		reloadMeeting(m.id).then(
			(r) => {
				if (r.status !== "ok" || r.value.status !== "found") return null;
				setData(r.value);
				return r.value;
			},
			() => null,
		);
	function saveMeeting(save: {
		what: string;
		done?: string;
		form?: MeetingForm;
		send: (key: string) => Promise<Outcome<{ meeting: Detail }>>;
		ok?: () => void;
	}) {
		return meetingLane.save({
			...save,
			ok: (value) => {
				setMeeting(value.meeting);
				save.ok?.();
			},
			refused: (code) => code === "conflict" && stale(),
		});
	}

	function moveTo(to: MeetingStatus) {
		if (meetingLane.wait) return;
		startTransition(async () => {
			setOptimisticStatus(to);
			await saveMeeting({
				what: "The status",
				done: "changed",
				send: (key) => changeStatus(key, m.revision, m.id, to),
				ok: () => toast({ message: statusSavedText(m.displayTitle, to), tone: "success" }),
			});
		});
	}

	const presence = usePresence({
		meetingId: data.meeting.id,
		onSaved: (a) => setData((d) => withAttendees(d, a.attendees, a.attendanceRevision)),
		onStale: () => stale(),
	});
	const final = data.attendance?.finalized != null;
	const marker = data.attendance?.viewerCanMarkAttendance === true;
	const settledAttendance = data.attendance;
	const settling = settleLane.editing;
	function submitSettle(
		input: SettleInput,
		mode: SettleEditing["mode"],
		attendance: NonNullable<typeof data.attendance>,
	) {
		const body = {
			meetingId: m.id,
			attendeeIds: input.attendeeIds,
			followUpAssigneeIds: input.followUpAssigneeIds,
			...(mode === "finalize" ? { evaluationAssigneeIds: input.evaluationAssigneeIds } : { reason: input.reason }),
		};
		void settleLane.save({
			what: "Attendance",
			done: mode === "finalize" ? "finalized" : "corrected",
			form: { mode, input },
			send: (key) => settleAttendance(mode, key, attendance.attendanceRevision, body),
			ok: ({ result, history, analytics }) => {
				setData((d) =>
					withAttendees(
						{
							...d,
							attendance: d.attendance && attendanceAfter(d.attendance, result),
							...history,
							analytics: analytics ?? d.analytics,
						},
						result.attendees,
						result.attendanceRevision,
					),
				);
				toast({ message: settledText(result, m.displayTitle, mode), tone: "success" });
			},
			refused: (code) => code === "conflict" && settleConflict(mode, input, attendance),
		});
	}
	function settleConflict(
		mode: SettleEditing["mode"],
		input: SettleInput,
		attendance: NonNullable<typeof data.attendance>,
	) {
		const base = new Set(attended(attendance));
		void stale().then((latest) => {
			const now = latest?.attendance ? attended(latest.attendance) : null;
			const ids =
				mode === "reconcile" && now
					? [
							...now.filter((id) => !base.has(id) || input.attendeeIds.includes(id)),
							...input.attendeeIds.filter((id) => !base.has(id) && !now.includes(id)),
						]
					: null;
			settleLane.open({
				mode,
				input: ids ? { ...input, attendeeIds: ids } : null,
				problem: !latest ? "conflict_unloaded" : ids ? "conflict_kept" : "conflict",
			});
		});
	}

	const saved = data.evaluation?.status === "available" ? data.evaluation.evaluation : null;
	const shownEvaluation = evaluationLane.wait !== null && evaluationDraft ? evaluationDraft : saved;
	function submitEvaluation(input: EvaluationInput) {
		const scores = { ...saved?.scores, ...input.scores } as Scores;
		const before = saved;
		const changed = before
			? Object.fromEntries(Object.entries(input.scores).filter(([k, v]) => before.scores[k as keyof Scores] !== v))
			: input.scores;
		draftEvaluation({
			evaluatedOn: before?.evaluatedOn ?? localDate.parse(data.now.slice(0, 10)),
			corrections: before?.corrections ?? { count: 0, lastAt: null },
			scores,
			average: averageOf(scores),
			notes: input.notes || null,
		});
		void evaluationLane.save({
			what: before ? "The corrected evaluation" : "The evaluation",
			form: { input },
			send: async (key) => {
				const r = await (before
					? correctEvaluation(key, before.revision, {
							meetingId: m.id,
							changes: changed,
							...(input.notes !== (before.notes ?? "") ? { notes: input.notes || null } : {}),
							reason: input.reason,
						})
					: recordEvaluation(key, { meetingId: m.id, scores: input.scores, notes: input.notes || null }));
				markIssues(r.status === "refused" ? (r.issues ?? []) : []);
				return r;
			},
			ok: (value) => {
				draftEvaluation(null);
				const e = value.evaluation;
				setData((d) => ({
					...d,
					evaluation: { status: "available", evaluation: e },
					analytics: d.analytics && {
						...d.analytics,
						evaluation: d.analytics.evaluation && compareWith(d.analytics.evaluation, e.average, before !== null),
						tasks: value.taskCompleted
							? {
									...d.analytics.tasks,
									evaluation: d.analytics.tasks.evaluation && { ...d.analytics.tasks.evaluation, status: "complete" },
								}
							: d.analytics.tasks,
					},
				}));
				toast({
					message: before
						? "The evaluation is corrected."
						: `The evaluation is saved.${value.taskCompleted ? " Its task is complete." : ""}`,
					tone: "success",
				});
			},
			refused: (code) => {
				draftEvaluation(null);
				if (code !== "conflict") return;
				void stale().then((latest) => {
					const now = latest?.evaluation?.status === "available" ? latest.evaluation.evaluation : null;
					const notesChanged = input.notes !== (before?.notes ?? "");
					evaluationLane.open({
						input: {
							scores: { ...(now ?? before)?.scores, ...changed },
							notes: notesChanged || !now ? input.notes : (now.notes ?? ""),
							reason: input.reason,
						},
						reloaded: now?.revision ?? "unloaded",
						problem: !latest ? "conflict_unloaded" : now ? "evaluation_changed" : "conflict",
					});
				});
			},
		});
	}
	const history = useEvaluationHistory(m.id);

	const moves = statusMoves(m.type, m.status);
	const held = m.occurrence.heldAt !== null;
	const guestList = view.guests ?? [];
	const attendedCount = guestList.filter((g) => g.presence === "attended").length;
	const cardOwners = new Set<string | null>((view.cards ?? []).map((c) => c.personId));
	const cardsIn = guestList.filter((g) => g.presence === "attended" && cardOwners.has(g.person.personId)).length;
	const checkInStarted = attendedCount > 0 && !final && (m.status === "planning" || m.status === "ready");
	const canSettle = m.status !== "cancelled" && !m.occurrence.voidedAt;
	const next = nextStep({
		status: m.status,
		canWrite,
		checkIn: marker && !final && canSettle,
		canFinalize: marker,
		guestCount: guestList.length,
		final,
		canSettle,
		attendedWithoutCard: vision ? attendedCount - cardsIn : 0,
		evaluationSaved: saved !== null,
		vision,
	});

	const address = useAddress();
	const tab = pickTab(address.params.get("tab"), tabs, firstTab);
	const fill = vision && tab === "kit";
	function selectTab(to: TabId) {
		const params = new URLSearchParams(address.params.toString());
		params.set("tab", to);
		writeAddress(`${address.pathname}?${params}`, { replace: true });
	}
	const guestLane = useGuestLane();
	function runPrimary(p: Primary) {
		if (p === "add-guest") {
			selectTab("guests");
			if (canWrite && guestLane.wait === null) guestLane.open(ADD_GUEST);
		} else if (p === "cards") {
			selectTab("guests");
			askForCards();
		} else if (p === "finalize") {
			if (settleLane.wait === null && !presence.busy) settleLane.open({ mode: "finalize", input: null });
		} else if (p === "evaluation") {
			selectTab("results");
			if (evaluationLane.wait === null) evaluationLane.open({ input: null });
		}
	}
	const waiting = settleLane.wait !== null || presence.busy;
	const inviteHref = `/communication?meeting=${m.id}&template=invitation&recipients=guests`;
	const checkInHref = `/meetings/${m.id}/check-in`;
	const chosen = next.primary;
	const promote = next.secondary.includes("check-in");
	const primary = chosen ? (
		chosen === "send-invites" || chosen === "check-in" ? (
			<IntentLink
				href={chosen === "check-in" ? checkInHref : inviteHref}
				className={buttonVariants({ variant: promote ? "secondary" : "primary" })}
			>
				<Icon icon={chosen === "check-in" ? Calendar03Icon : Mail01Icon} size={18} />
				{PRIMARY_LABEL[chosen]}
			</IntentLink>
		) : (
			<Button
				variant={promote ? "secondary" : "primary"}
				aria-disabled={waiting && chosen === "finalize" ? true : undefined}
				className={HELD}
				onClick={() => runPrimary(chosen)}
			>
				{PRIMARY_LABEL[chosen]}
			</Button>
		)
	) : null;
	const secondary = next.secondary.map((s) =>
		s === "check-in" ? (
			<IntentLink key={s} href={checkInHref} className={buttonVariants({ variant: "primary" })}>
				<Icon icon={Calendar03Icon} size={18} />
				Start check-in
			</IntentLink>
		) : (
			<Button
				key={s}
				variant="secondary"
				aria-disabled={waiting ? true : undefined}
				className={HELD}
				onClick={() => runPrimary("finalize")}
			>
				Finalize attendance
			</Button>
		),
	);
	const actions = (
		<>
			{primary}
			{secondary}
		</>
	);
	const management = canWrite ? (
		<>
			<Menu>
				<MenuTrigger asChild>
					<Button variant="secondary">
						Status <span className="font-normal text-text-2">{statusView(m.status, m.startsAt, data.now).label}</span>
						<Icon icon={ArrowDown01Icon} size={16} />
					</Button>
				</MenuTrigger>
				<MenuContent align="end">
					<MenuLabel>Change the status</MenuLabel>
					{moves.map((to) => (
						<MenuItem
							key={to}
							icon={CheckmarkCircle02Icon}
							disabled={meetingLane.wait !== null}
							onSelect={() => moveTo(to)}
							danger={to === "cancelled"}
						>
							{STATUS_ACTION[to]}
						</MenuItem>
					))}
					{practice && m.status === "in_progress" ? (
						<MenuItem
							icon={Clock01Icon}
							disabled={meetingLane.wait !== null}
							onSelect={() => meetingLane.open({ kind: "held", at: heldDefault(m, data.now) })}
						>
							Mark as held
						</MenuItem>
					) : null}
					{moves.length === 0 && !(practice && m.status === "in_progress") ? (
						<MenuItem disabled icon={CheckmarkCircle02Icon}>
							No other status from here
						</MenuItem>
					) : null}
				</MenuContent>
			</Menu>
			<Button
				variant="secondary"
				icon={Edit02Icon}
				disabled={meetingLane.wait !== null}
				onClick={() => {
					prefetchPlanReads(true);
					openDialog("edit");
				}}
			>
				Edit
			</Button>
			<Menu>
				<MenuTrigger asChild>
					<IconButton icon={MoreHorizontalIcon} label="More actions" />
				</MenuTrigger>
				<MenuContent align="end">
					{m.status === "completed" && practice ? (
						<MenuItem
							icon={Undo02Icon}
							disabled={meetingLane.wait !== null}
							onSelect={() => meetingLane.open({ kind: "reason", reason: "not_held", why: "" })}
						>
							Mark as not held
						</MenuItem>
					) : null}
					{m.status === "completed" && held && !m.occurrence.voidedAt ? (
						<MenuItem
							icon={CalendarRemove01Icon}
							disabled={meetingLane.wait !== null}
							onSelect={() => meetingLane.open({ kind: "reason", reason: "void", why: "" })}
						>
							Void this occurrence
						</MenuItem>
					) : null}
					{m.occurrence.voidedAt ? (
						<MenuItem
							icon={Undo02Icon}
							disabled={meetingLane.wait !== null}
							onSelect={() => meetingLane.open({ kind: "reason", reason: "restore", why: "" })}
						>
							Restore this occurrence
						</MenuItem>
					) : null}
					{m.status === "completed" ? <MenuSeparator /> : null}
					<MenuItem icon={Delete02Icon} danger onSelect={() => openDialog("delete")}>
						Delete meeting
					</MenuItem>
				</MenuContent>
			</Menu>
		</>
	) : null;
	const first = view.attendance?.items.filter((a) => a.presence === "attended" && a.classification === "first_time");
	const follow = data.follow;
	const kit = data.kit?.items ?? [];
	const checked = kit.filter((k) => k.checked).length;
	return (
		<>
			<PageHeader
				size="xl"
				breadcrumb={[{ label: "Meetings", href: "/meetings" }, { label: m.displayTitle }]}
				title={
					<span className="inline-flex flex-wrap items-center gap-3">
						{m.displayTitle}
						<MeetingStatusBadge meeting={m} now={data.now} className="font-sans tracking-normal" />
						{checkInStarted ? (
							<StatusBadge status="attention" fill="soft" className="font-sans tracking-normal">
								Check-in started · {attendedCount} attended
							</StatusBadge>
						) : null}
						{m.occurrence.voidedAt ? (
							<StatusBadge status="risk" fill="soft" className="font-sans tracking-normal">
								Voided
							</StatusBadge>
						) : null}
					</span>
				}
				subtitle={
					<span className="flex flex-wrap gap-x-3 gap-y-1.5">
						<span className="inline-flex items-center gap-2">
							<Icon icon={Calendar03Icon} size={16} className="text-text-3" />
							{whenText(m, thisYear)}
						</span>
						<span className="inline-flex items-center gap-2">
							<Icon icon={Location01Icon} size={16} className="text-text-3" />
							{m.venue ? `${m.venue.name}, ${m.venue.address}` : "No place yet"}
						</span>
						<span className="text-text-3">
							{TYPE_LABEL[m.type]}
							{m.team ? ` · ${m.team.name}` : ""}
						</span>
					</span>
				}
				actions={actions}
			/>

			<SaveNotice {...meetingLane.noticeProps} dialogOpen={meetingLane.editing !== null || dialog === "edit"} />
			<div className="flex flex-col gap-5 max-app-sm:gap-3">
				{m.status === "cancelled" ? (
					<Card as="section" aria-label="Cancelled">
						<p className="font-semibold text-ink">This meeting is cancelled. Reopen it from the Status menu.</p>
					</Card>
				) : null}
				{view.own && !final && m.status !== "completed" ? (
					<OwnRsvp own={view.own} title={m.displayTitle} lane={ownLane} onChoose={chooseOwn} />
				) : null}
				<Tabs value={tab} onValueChange={(v) => selectTab(v as TabId)} className="contents">
					<div className={cn("grid gap-5 max-app-sm:gap-3", tab === "guests" && "app-lg:grid-cols-[1fr_1fr_1.1fr]")}>
						{tab === "guests" ? (
							<RsvpSummary
								guests={view.guests}
								attended={attendedCount}
								started={checkInStarted}
								first={first?.length}
								pending={first?.filter((a) => follow?.current.includes(a.person.personId)).length}
							/>
						) : null}
						<div
							className={
								tab === "guests"
									? "flex min-w-0 flex-col gap-3 border border-[var(--ef-card-edge)] bg-surface px-7 py-[26px] shadow-card max-app-sm:p-4"
									: "flex flex-wrap items-center justify-between gap-3"
							}
						>
							{tab === "guests" ? (
								vision ? (
									<div>
										<CardHeader className="mb-2">
											<CardHeading>
												<CardTitle>Vision kit</CardTitle>
												<CardDescription>
													{kit.length ? `${checked} of ${kit.length} ready` : "Not added yet"}
												</CardDescription>
											</CardHeading>
											{kit.length ? <KitRing done={checked} total={kit.length} /> : null}
										</CardHeader>
										{kit.slice(0, 4).map((k) => (
											<p
												key={k.id}
												className={cn(
													"flex items-center gap-2 border-line py-2 not-last:border-b",
													k.checked && "text-text-3 line-through",
												)}
											>
												{k.checked ? (
													<Icon icon={CheckmarkCircle02Icon} size={18} />
												) : (
													<span aria-hidden="true" className="size-4 shrink-0 rounded-full border border-text-3" />
												)}
												{k.text}
											</p>
										))}
									</div>
								) : (
									<div>
										<CardTitle>{TYPE_LABEL[m.type]}</CardTitle>
										<CardDescription>{whenText(m, thisYear)}</CardDescription>
										<p className="mt-5 flex items-center gap-2 text-text-2">
											<Icon icon={Location01Icon} size={16} />
											{m.venue?.name ?? "No place yet"}
										</p>
									</div>
								)
							) : null}
							{!vision || tab !== "guests" ? <div className="flex flex-wrap gap-2">{management}</div> : null}
							<div className="mt-auto max-app-sm:order-first">
								<TabsList aria-label="Meeting work">
									<Tab value="guests" count={view.guests ? guestList.length : undefined}>
										Guests
									</Tab>
									{vision ? <Tab value="kit">Kit</Tab> : null}
									<Tab value="results">Results</Tab>
								</TabsList>
							</div>
						</div>
						{tab === "guests" ? (
							<InsightCard tone="sky" className="px-6 py-[22px] [--insight-saturation:1] after:opacity-40">
								<InsightTop>
									<InsightPill icon={Clock01Icon}>{follow?.prior?.label ?? "Prior meeting"}</InsightPill>
									{follow?.due ? <time dateTime={follow.due}>{follow.due}</time> : null}
								</InsightTop>
								{follow?.prior ? (
									<p className="num mt-4 text-[52px] leading-[.95]">
										{follow.open}
										<span className="text-[28px] text-[var(--on-3)]">/{follow.total}</span>
									</p>
								) : (
									<InsightMetric size="sm" value="–" />
								)}
								<InsightTitle size="sm">48-hour follow-up</InsightTitle>
								<p className="mt-3 flex items-center gap-2 text-sm text-[var(--on-2)]">
									{follow?.names.length ? (
										<span className="flex shrink-0 -space-x-2">
											{follow.names.map((name, i) => (
												<Avatar key={i} name={name} size="sm" decorative />
											))}
										</span>
									) : null}
									{follow?.names.join(", ")}
								</p>
							</InsightCard>
						) : null}
					</div>
					<FixedFrame fixed={fill} className={FILL_FRAME}>
						<div
							className={cn(
								"grid grid-cols-[minmax(0,0.625fr)_minmax(0,1fr)] items-start gap-5 app-md:gap-y-0 max-app-md:grid-cols-1",
								fill && FILL_GRID,
							)}
						>
							<TabsPanel
								value="guests"
								forceMount
								className={cn("flex flex-col gap-5 data-[state=inactive]:hidden", PANEL_CELL)}
							>
								<RosterUpdate
									meeting={m}
									canWrite={canWrite}
									project={project}
									onUpdated={(added, removed) => {
										const gone = new Set(removed);
										setData((d) => ({
											...d,
											guests: d.guests && [...d.guests.filter((g) => !gone.has(g.person.personId)), ...added],
										}));
									}}
								/>
								<GuestList
									visits={data.visits}
									meeting={m}
									guests={view.guests && presence.shown(view.guests)}
									emailOpens={data.emailOpens}
									photos={data.photos}
									cards={view.cards}
									attendance={view.attendance}
									presence={presence}
									canMark={marker && !final && m.status !== "cancelled"}
									canWrite={canWrite}
									project={project}
									lane={guestLane}
									cardsRequest={cardsRequest}
									invitesHref={next.toolbarInvites ? inviteHref : undefined}
									onGuest={(g, revision) =>
										setData((d) =>
											withAttendanceRevision(
												{
													...d,
													guests: d.guests?.some((x) => x.id === g.id)
														? d.guests.map((x) => (x.id === g.id ? g : x))
														: [...(d.guests ?? []), g],
												},
												revision,
											),
										)
									}
									onRemoved={(id, revision) =>
										setData((d) =>
											withAttendanceRevision({ ...d, guests: d.guests?.filter((g) => g.id !== id) ?? null }, revision),
										)
									}
									onCard={(personId, card) =>
										setData((d) => ({
											...d,
											cards: [...(d.cards ?? []).filter((c) => c.personId !== personId), ...(card ? [card] : [])],
										}))
									}
									onStale={stale}
								/>
								{canWrite ? <MeetingInvitations meetingId={m.id} /> : null}
							</TabsPanel>
							{vision ? (
								<TabsPanel
									value="kit"
									forceMount
									className={cn("data-[state=inactive]:hidden", PANEL_CELL, fill && FILL_PANEL)}
								>
									<KitCard
										fill={fill}
										meeting={m}
										kit={data.kit}
										canWrite={canWrite}
										onKit={(kit) => setData((d) => ({ ...d, kit: d.kit ? { ...d.kit, ...kit } : null }))}
										onMeeting={setMeeting}
										onStale={stale}
									/>
								</TabsPanel>
							) : null}
							<TabsPanel
								value="results"
								forceMount
								className={cn("flex flex-col gap-5 data-[state=inactive]:hidden", PANEL_CELL)}
							>
								<AttendanceCard
									meeting={m}
									attendance={view.attendance && { ...view.attendance, items: presence.shown(view.attendance.items) }}
									analytics={data.analytics}
									canSettle={marker}
									lane={settleLane}
									blocked={presence.busy}
									headerFinalize={next.primary === "finalize" || next.secondary.includes("finalize")}
									onSettle={(mode) =>
										settleLane.wait === null && !presence.busy && settleLane.open({ mode, input: null })
									}
									onPrefetch={warmSeats}
								/>
								{vision ? <CardsSummary guests={view.guests} cards={view.cards} /> : null}
								{vision ? (
									<EvaluationCard
										evaluation={shownEvaluation}
										analytics={data.analytics}
										finalized={final}
										canWrite={canWrite}
										lane={evaluationLane}
										headerRecord={next.primary === "evaluation"}
										onRecord={() => evaluationLane.wait === null && evaluationLane.open({ input: null })}
										onCorrect={() => evaluationLane.wait === null && evaluationLane.open({ input: null })}
										onHistory={() => {
											if (saved) history.load(saved.revision);
											openDialog("history");
										}}
										onPrefetchHistory={() => saved && history.load(saved.revision)}
									/>
								) : null}
								{final ? (
									<p className="text-md text-text-2">
										The follow-up work from this meeting is in{" "}
										<IntentLink href="/tasks" className="font-medium text-ink underline underline-offset-4">
											Tasks
										</IntentLink>
										.
									</p>
								) : null}
							</TabsPanel>

							<aside
								aria-label="Agenda and notes"
								tabIndex={fill ? 0 : undefined}
								className={cn("flex min-w-0 flex-col gap-5 app-md:col-start-1 app-md:row-start-1", fill && FILL_ASIDE)}
							>
								<AgendaCard
									meeting={m}
									canWrite={canWrite}
									printable={data.agendaTemplate !== null}
									project={project}
									onStale={stale}
									onSaved={(agenda) =>
										setData((d) => ({ ...d, meeting: { ...d.meeting, agenda, revision: agenda.revision } }))
									}
								/>
								{vision && tab === "guests" && canWrite ? (
									<div className="flex flex-wrap gap-2">{management}</div>
								) : null}
								<NotesCard notes={m.notes} canWrite={canWrite} />
							</aside>
						</div>
					</FixedFrame>
				</Tabs>
			</div>

			{saved ? (
				<HistoryDialog
					open={dialog === "history"}
					onOpenChange={(next) => (next ? openDialog("history") : closeDialog())}
					history={history.got}
					revision={saved.revision}
					zone={m.zone}
					onRetry={() => history.load(saved.revision)}
				/>
			) : null}
			{marker && settledAttendance && data.guests && settling ? (
				<NoticeInDialog {...settleLane.noticeProps}>
					<SettleDialog
						open
						mode={settling.mode}
						meeting={m}
						guests={data.guests}
						attendance={settledAttendance}
						onSeats={warmSeats}
						initial={settling.input}
						problem={settleLane.problem}
						onClose={settleLane.close}
						onSubmit={(input) => submitSettle(input, settling.mode, settledAttendance)}
						onConflict={(input) => {
							settleLane.close();
							settleConflict(settling.mode, input, settledAttendance);
						}}
					/>
				</NoticeInDialog>
			) : null}
			{canWrite ? (
				<>
					{vision && evaluationLane.editing ? (
						<NoticeInDialog {...evaluationLane.noticeProps}>
							<EvaluationDialog
								open
								evaluation={saved}
								title={m.displayTitle}
								initial={evaluationLane.editing.input}
								reloaded={evaluationLane.editing.reloaded}
								problem={evaluationLane.problem}
								issues={evaluationLane.editing.problem ? issues : []}
								onClose={evaluationLane.close}
								onSubmit={submitEvaluation}
							/>
						</NoticeInDialog>
					) : null}
					<PlanMeetingDialog
						open={dialog === "edit"}
						onOpenChange={(next) => (next ? openDialog("edit") : closeDialog())}
						lane={meetingLane}
						meeting={preview ?? data.meeting}
						onSaved={setMeeting}
						onPreview={showPreview}
						onStale={stale}
					/>
					<NoticeInDialog {...meetingLane.noticeProps}>
						{meetingLane.editing?.kind === "held" ? (
							<HeldForm
								meeting={m}
								initial={meetingLane.editing.at}
								problem={meetingLane.problem}
								wait={meetingLane.wait}
								now={data.now}
								onClose={meetingLane.close}
								onSubmit={(at, occurredAt) =>
									void saveMeeting({
										what: "The held time",
										form: { kind: "held", at },
										send: (key) => completePractice(key, m.revision, m.id, occurredAt),
									})
								}
							/>
						) : meetingLane.editing?.kind === "reason" ? (
							<OccurrenceDialog
								reason={meetingLane.editing.reason}
								initial={meetingLane.editing.why}
								problem={meetingLane.problem}
								wait={meetingLane.wait}
								onClose={meetingLane.close}
								onSubmit={(reason, why) =>
									void saveMeeting({
										what: REASON_WHAT[reason],
										form: { kind: "reason", reason, why },
										send: (key) =>
											reason === "not_held"
												? correctPractice(key, m.revision, { meetingId: m.id, state: "not_completed", reason: why })
												: correctOccurrence(key, m.revision, m.id, reason === "void", why),
									})
								}
							/>
						) : null}
					</NoticeInDialog>
					{dialog === "delete" ? (
						<DeleteMeetingDialog
							meeting={m}
							guests={view.guests ? guestList.length : null}
							countsTowardLaunch={practice && held}
							onClose={closeDialog}
							onDelete={(why) => {
								const { id, displayTitle, revision } = m;
								deleteFromList({ id, title: displayTitle, revision }, why);
								router.push("/meetings");
							}}
						/>
					) : null}
				</>
			) : null}
		</>
	);
}

const linked = createRead((meetingId: string) => linkedTasks(meetingId), { failed: () => lost });

function DeleteMeetingDialog({
	meeting,
	guests,
	countsTowardLaunch,
	onClose,
	onDelete,
}: {
	meeting: { id: string; displayTitle: string };
	guests: number | null;
	countsTowardLaunch: boolean;
	onClose: () => void;
	onDelete: (reason: string) => void;
}) {
	const read = useRead(linked, meeting.id).value;
	const tasks = read?.status === "ok" ? read.value : null;
	return (
		<ReasonDialog
			danger
			title={`Delete ${meeting.displayTitle}?`}
			consequences={[
				"It leaves the meetings list for everyone, and its page closes.",
				guests === null
					? "Its guests stay in People with their answers and history."
					: guests === 0
						? "It has no guests."
						: `Its ${counted(guests, "guest stays", "guests stay")} in People with their answers and history.`,
				read === undefined
					? "Checking for linked tasks…"
					: tasks === null
						? "Linked tasks did not load. Any task linked to it stays on Tasks."
						: tasks.total === 0
							? "No task is linked to it."
							: `${countWord(tasks.total, "Its linked task stays", "Its linked tasks stay")} on Tasks: ${namesText(
									tasks.items.map((t) => t.title),
									tasks.total,
								)}. ${countWord(tasks.total, "It keeps", "They keep")} the meeting's name, with no link to it.`,
				...(countsTowardLaunch ? ["A practice that really happened still counts toward Launch."] : []),
			]}
			confirmLabel="Delete meeting"
			onClose={onClose}
			onSubmit={onDelete}
		/>
	);
}

const PRIMARY_LABEL: Record<Primary, string> = {
	"add-guest": "Add guest",
	"send-invites": "Send invites",
	"check-in": "Start check-in",
	finalize: "Finalize attendance",
	cards: "Record response cards",
	evaluation: "Record evaluation",
};

const REASON_WHAT: Record<Reason, string> = {
	void: "Voiding this occurrence",
	restore: "Restoring this occurrence",
	not_held: "Marking this practice as not held",
};

function OccurrenceDialog({
	reason,
	...props
}: {
	reason: Reason;
	initial: string;
	problem: string | undefined;
	wait: Wait;
	onClose: () => void;
	onSubmit: (reason: Reason, why: string) => void;
}) {
	return (
		<ReasonDialog
			{...props}
			title={
				reason === "void"
					? "Void this occurrence?"
					: reason === "restore"
						? "Restore this occurrence?"
						: "Mark this practice as not held?"
			}
			consequences={
				reason === "void"
					? ["Use this when the meeting did not really happen as recorded.", "It no longer counts as held."]
					: reason === "restore"
						? ["It counts as held again."]
						: ["It goes back to Planning with no held time.", "It no longer counts toward Launch."]
			}
			confirmLabel={
				reason === "void" ? "Void occurrence" : reason === "restore" ? "Restore occurrence" : "Mark as not held"
			}
			onSubmit={(why) => props.onSubmit(reason, why)}
		/>
	);
}

function RsvpSummary({
	guests,
	attended,
	started,
	first,
	pending,
}: {
	first: number | undefined;
	pending: number | undefined;
	guests: GuestRow[] | null;
	attended: number;
	started: boolean;
}) {
	const c = rsvpCounts(guests ?? []);
	const total = guests?.filter((g) => !g.walkIn).length ?? 0;
	return (
		<Card as="section" aria-labelledby="rsvps-title" className="max-app-sm:p-4 app-lg:min-h-[330px]">
			<CardHeader className="mb-3.5 max-app-sm:mb-1">
				<CardHeading>
					<CardTitle id="rsvps-title">RSVPs</CardTitle>
					<CardDescription>
						{guests ? `${total} invited${started ? ` · ${attended} attended so far` : ""}` : "Did not load"}
					</CardDescription>
				</CardHeading>
			</CardHeader>
			<p className="flex items-end gap-3">
				<span className="font-display text-display-md leading-none tracking-[-0.02em] text-ink tabular-nums">
					{c.confirmed}
				</span>
				<span className="pb-2 text-text-2">said yes</span>
			</p>
			<RsvpBar yes={c.confirmed} no={c.declined} pending={c.pending} size="lg" className="mt-[18px] max-app-sm:mt-2" />
			<dl className="mt-3 flex flex-wrap gap-x-[18px] gap-y-1 text-sm max-app-sm:gap-x-3">
				{(
					[
						["confirmed", "bg-green-500"],
						["declined", "bg-magenta-500"],
						["pending", "bg-amber-500"],
					] as const
				).map(([k, dot]) => (
					<div key={k} className="flex items-center gap-2">
						<span aria-hidden="true" className={`size-[9px] rounded-full ${dot}`} />
						<dt className="text-text-2">{RSVP_LABEL[k]}</dt>
						<dd className="rounded-pill bg-surface-2 px-[7px] py-px font-semibold text-ink tabular-nums">{c[k]}</dd>
					</div>
				))}
			</dl>
			<div className="mt-4 flex items-center gap-3 bg-surface-raised px-5 py-[18px] shadow-card max-app-sm:mt-2 max-app-sm:p-2">
				<CardIcon icon={StarIcon} tone="amber" size={36} />
				<div>
					<p className="font-medium text-ink">{first === undefined ? "–" : counted(first, "first-timer")}</p>
					<p className="text-sm text-text-3">{pending ? `${pending} pending · ` : ""}48-hour follow-up</p>
				</div>
			</div>
		</Card>
	);
}

function CardsSummary({ guests, cards }: { guests: GuestRow[] | null; cards: MeetingPageData["cards"] }) {
	if (!guests || !cards)
		return (
			<Card as="section" aria-labelledby="cards-title">
				<CardTitle id="cards-title">Response cards</CardTitle>
				<CardDescription>Did not load. Reload the page in a moment.</CardDescription>
			</Card>
		);
	const attended = new Set(guests.filter((g) => g.presence === "attended").map((g) => g.person.personId));
	const fromAttended = cards.filter((c) => attended.has(c.personId));
	const fromOthers = cards.filter((c) => !attended.has(c.personId));
	return (
		<Card as="section" aria-labelledby="cards-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="cards-title">Response cards</CardTitle>
					<CardDescription>
						{attended.size === 0
							? "No attendance recorded yet"
							: `${fromAttended.length} of ${attended.size} attended guests · ${attended.size - fromAttended.length} unknown`}
					</CardDescription>
				</CardHeading>
			</CardHeader>
			{cards.length === 0 ? (
				<p className="text-md text-text-3">
					No cards yet. After the meeting, record each card from the guest list menu.
				</p>
			) : (
				<>
					<Breakdown label="From attended guests" cards={fromAttended} />
					{fromOthers.length > 0 ? (
						<Breakdown
							label={`From guests not recorded as attending · ${fromOthers.length}`}
							cards={fromOthers}
							className="mt-4"
						/>
					) : null}
				</>
			)}
		</Card>
	);
}

function NotesCard({ notes, canWrite }: { notes: string | null; canWrite: boolean }) {
	return (
		<Card as="section" aria-labelledby="notes-title">
			<CardHeader>
				<CardHeading>
					<CardTitle id="notes-title">Notes</CardTitle>
				</CardHeading>
			</CardHeader>
			{notes ? (
				<p className="text-md whitespace-pre-line text-text-2">{notes}</p>
			) : (
				<p className="text-md text-text-3">
					{canWrite ? "No notes. Add them with Edit." : "No notes for this meeting."}
				</p>
			)}
		</Card>
	);
}

function Breakdown({
	label,
	cards,
	className,
}: {
	label: string;
	cards: NonNullable<MeetingPageData["cards"]>;
	className?: string;
}) {
	return (
		<div className={className}>
			<h3 className="section-label mb-1 font-sans text-text-3">{label}</h3>
			<dl className="flex flex-col">
				{CARD_RESPONSES.map((r) => (
					<div
						key={r}
						className="flex items-center justify-between gap-3 border-t border-line py-2 text-sm first:border-t-0"
					>
						<dt className="text-text-2">{CARD_LABEL[r]}</dt>
						<dd className="font-semibold text-ink tabular-nums">{cards.filter((c) => c.response === r).length}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}

function OwnRsvp({
	own,
	title,
	lane,
	onChoose,
}: {
	own: NonNullable<MeetingPageData["own"]>;
	title: string;
	lane: SaveIntent;
	onChoose: (rsvp: "confirmed" | "declined") => void;
}) {
	const answer = own.rsvp;
	const [changing, setChanging] = useState(false);
	const notice = <SaveNotice {...lane.noticeProps} dialogOpen={false} />;
	if (answer !== "pending" && !changing)
		return (
			<div className="flex flex-col gap-2">
				{notice}
				<p
					aria-label="Your RSVP"
					role="region"
					aria-live="polite"
					className="flex flex-wrap items-center gap-x-3 text-md text-text-2"
				>
					{answer === "confirmed" ? "You're coming." : "You can't make it."}
					{own.responseAllowed ? (
						<Button variant="ghost" size="sm" disabled={lane.wait !== null} onClick={() => setChanging(true)}>
							Change
						</Button>
					) : null}
				</p>
			</div>
		);
	return (
		<Card variant="callout" tone="green" as="section" aria-labelledby="own-rsvp">
			{notice}
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h2 id="own-rsvp" className="font-semibold text-ink">
						You are invited to {title}
					</h2>
					<p className="mt-1 text-md text-text-2" aria-live="polite">
						{answer === "pending"
							? "You have not answered yet."
							: `Your answer: ${answer === "confirmed" ? "Yes, I'll come" : "I can't make it"}.`}
					</p>
				</div>
				{own.responseAllowed ? (
					<div className="flex flex-wrap gap-2.5">
						<Button
							variant={answer === "confirmed" ? "primary" : "secondary"}
							aria-pressed={answer === "confirmed"}
							disabled={lane.wait !== null}
							onClick={() => {
								setChanging(false);
								onChoose("confirmed");
							}}
						>
							Yes, I&apos;ll come
						</Button>
						<Button
							variant={answer === "declined" ? "primary" : "secondary"}
							aria-pressed={answer === "declined"}
							disabled={lane.wait !== null}
							onClick={() => {
								setChanging(false);
								onChoose("declined");
							}}
						>
							Can&apos;t make it
						</Button>
					</div>
				) : (
					<p className="text-sm text-text-3">This meeting no longer takes answers.</p>
				)}
			</div>
		</Card>
	);
}

const localInput = (at: Date) => {
	const p = (n: number) => String(n).padStart(2, "0");
	return `${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}T${p(at.getHours())}:${p(at.getMinutes())}`;
};
const heldDefault = (m: Detail, now: string) => localInput(new Date(Math.min(Date.parse(m.startsAt), Date.parse(now))));

function HeldForm({
	meeting,
	initial,
	problem,
	wait,
	now,
	onClose,
	onSubmit,
}: {
	meeting: Detail;
	initial: string;
	problem: string | undefined;
	wait: Wait;
	now: string;
	onClose: () => void;
	onSubmit: (at: string, occurredAt: string) => void;
}) {
	const [value, setValue] = useState(initial);
	const [future, setFuture] = useState(false);
	return (
		<RecordDialog
			icon={Clock01Icon}
			tone="green"
			size="sm"
			title="Mark as held"
			description={meeting.displayTitle}
			action="Mark as held"
			problem={problem}
			wait={wait}
			onClose={onClose}
			onSubmit={() => {
				const at = new Date(value);
				const bad = Number.isNaN(at.getTime()) || at.getTime() > Date.now();
				setFuture(bad);
				if (bad) return false;
				onSubmit(value, at.toISOString());
				return true;
			}}
		>
			<Field
				label="When it happened"
				hint="In your own time zone. It cannot be later than now."
				error={future ? "Choose a time that has already happened." : null}
			>
				<Input
					type="datetime-local"
					value={value}
					max={localInput(new Date(now))}
					onChange={(e) => setValue(e.target.value)}
				/>
			</Field>
		</RecordDialog>
	);
}

const attended = (a: NonNullable<MeetingPageData["attendance"]>): string[] =>
	a.items.filter((x) => x.presence === "attended").map((x) => x.person.personId);

function compareWith(
	c: NonNullable<NonNullable<MeetingPageData["analytics"]>["evaluation"]>,
	average: number,
	corrected: boolean,
) {
	return {
		...c,
		current: { status: "known" as const, value: average },
		delta:
			c.baseline.status === "known"
				? { status: "known" as const, value: Math.round((average - c.baseline.value) * 10) / 10 }
				: c.delta,
		corrected: c.corrected || corrected,
	};
}
