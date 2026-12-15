"use client";

import { addDays, counted, countWord, weekdayOf, dayText, lost } from "@everyfield/contracts/common";
import {
	AREA_LABEL,
	checkNote,
	countdown,
	LAUNCH_DATE_MESSAGE,
	plausibleLaunchDate,
	outcomeRecordable,
	PRACTICES_REQUIRED,
	reviewedOf,
	type Area,
	type Milestone,
	type Plan,
	type PrepTask,
} from "@everyfield/contracts/launch";
import { nearLaunch } from "@everyfield/contracts/oversight";
import {
	Alert02Icon,
	ArrowDown01Icon,
	ArrowRight01Icon,
	Calendar03Icon,
	StartUp02Icon,
	Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
	Alert,
	Button,
	CalloutLabel,
	CalloutText,
	Card,
	CardDescription,
	CardFooter,
	CardInset,
	SegmentedControl,
	CardHeader,
	CardHeading,
	CardTitle,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	Field,
	Input,
	InsightCard,
	InsightCount,
	InsightFooter,
	InsightMetric,
	InsightPill,
	InsightText,
	InsightTitle,
	InsightTop,
	PageHeader,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import Link from "next/link";
import { useId, useState, useTransition, type ReactNode, type CSSProperties } from "react";
import { changeTaskStatus } from "../tasks/actions.ts";
import { STATUS_LABEL } from "../tasks/model.ts";
import { DoneBox } from "../tasks/parts.tsx";
import {
	chooseGatheringPath,
	completeMilestone,
	postponeLaunch,
	reopenMilestone,
	saveGathering,
	setLaunchDate,
} from "./actions.ts";
import { readGatheringOffers } from "./fetch.ts";
import { DebriefCard, SummaryCard } from "./Debrief.tsx";
import { GatheringCard, GatheringChoice, type Offers } from "./Gathering.tsx";
import { LaunchHistory } from "./History.tsx";
import { OutcomeCard } from "./Outcome.tsx";
import { TeamGoalCard } from "./TeamGoal.tsx";
import { daysText, gapText } from "../oversight/model.ts";
import { phaseText } from "../phases/model.ts";
import {
	instantDate,
	isOpen,
	milestonesDone,
	NOTE_MESSAGE,
	progressOf,
	refusalMessage,
	requestKeys,
	sent,
	shownOf,
	tasksText,
} from "./model.ts";

type Viewer = { accountId: string; admin: boolean };
type DateDraft = {
	mode: "set" | "move" | "postpone";
	date: string;
	reason: string;
	error: string | null;
	dateError?: string;
};
const AREAS: Area[] = ["operations", "launch_team", "promotion"];
const GATHERING = { choose: chooseGatheringPath, save: saveGathering, offers: readGatheringOffers };

export function LaunchScreen({
	plan: initial,
	offers: initialOffers,
	signals,
	resources,
	viewer,
}: {
	plan: Plan;
	offers: Offers;
	signals?: ReactNode;
	resources?: ReactNode;
	viewer: Viewer;
}) {
	const [plan, setPlan] = useState(initial);
	const [offers, setOffers] = useState(initialOffers);
	const milestone = plan.path.kind === "milestone" ? plan.path : null;
	const [draft, setDraft] = useState<DateDraft | null>(null);
	const [keys] = useState(() => requestKeys(() => crypto.randomUUID()));
	const [saving, startSaving] = useTransition();
	const shown = shownOf(plan);
	const dated =
		shown.kind === "ahead" || shown.kind === "today" || shown.kind === "overdue" || shown.kind === "implausible";

	const replaceMilestone = (m: Milestone) =>
		setPlan((p) => ({ ...p, milestones: p.milestones.map((x) => (x.id === m.id ? m : x)) }));

	function submitDate(d: DateDraft) {
		const note = checkNote(d.reason, d.mode !== "set");
		if (!note.ok) return setDraft({ ...d, error: NOTE_MESSAGE[note.problem] });
		if (d.mode !== "postpone" && !d.date) return setDraft({ ...d, error: "Choose a date for Launch Sunday." });
		if (d.mode !== "postpone" && !plausibleLaunchDate(d.date))
			return setDraft({ ...d, dateError: LAUNCH_DATE_MESSAGE });
		startSaving(() => saveDate(d));
	}

	async function saveDate(d: DateDraft) {
		const intent = [d.mode, plan.revision, d.date, d.reason] as const;
		const r = await sent(() =>
			d.mode === "postpone"
				? postponeLaunch(keys.keyFor(intent), plan.revision, d.reason)
				: setLaunchDate(keys.keyFor(intent), plan.revision, d.date, d.reason.trim() ? d.reason : null),
		);
		if (r.status !== "lost") keys.settle(intent);
		if (r.status === "ok") {
			setDraft(null);
			setPlan(r.value.plan);
			if (r.value.outcome === "noop")
				toast({ message: "No change: Launch Sunday is already that date.", tone: "info" });
			return;
		}
		if (r.status === "refused" && r.error.code === "invalid_date")
			return setDraft({ ...d, dateError: LAUNCH_DATE_MESSAGE });
		setDraft({ ...d, error: refusalMessage(r) });
	}

	const open = (mode: DateDraft["mode"]) =>
		setDraft({
			mode,
			date: mode === "postpone" ? "" : (plan.launch?.targetDate ?? ""),
			reason: "",
			error: null,
		});
	const actions =
		viewer.admin && !milestone ? (
			dated ? (
				<>
					<Button className="min-w-[136px]" variant="secondary" onClick={() => open("move")}>
						<Icon icon={Calendar03Icon} size={16} />
						Move date
					</Button>
					{shown.kind !== "implausible" ? (
						<Button
							variant="primary"
							type="submit"
							form="record-launch"
							disabled={!outcomeRecordable(plan.launch, plan.today)}
						>
							Record Launch Sunday
						</Button>
					) : null}
				</>
			) : shown.kind === "completed" ? null : (
				<Button variant="primary" onClick={() => open("set")}>
					<Icon icon={Calendar03Icon} size={16} />
					Set Launch Sunday
				</Button>
			)
		) : null;

	const after =
		milestone || !plan.outcome ? null : (
			<>
				<OutcomeCard plan={plan} admin={viewer.admin} keys={keys} onPlan={setPlan} />
				<DebriefCard plan={plan} admin={viewer.admin} keys={keys} onPlan={setPlan} />
				{viewer.admin && plan.summary && plan.debrief?.submitted ? (
					<SummaryCard plan={plan} summary={plan.summary} keys={keys} onPlan={setPlan} />
				) : null}
			</>
		);

	return (
		<>
			<PageHeader
				size="xl"
				className="[&_p]:max-w-none"
				title={
					<span className="inline-flex flex-wrap items-center gap-3">
						Launch plan
						<StatusBadge status={shown.tone} className="font-sans leading-[1.45] tracking-normal">
							{shown.badge}
						</StatusBadge>
					</span>
				}
				subtitle={
					<>
						<span className="font-medium text-ink">{phaseText(plan.phase)}</span> · Launch Sunday, the nine Playbook
						milestones, the prep work behind them and what happened on the day.
					</>
				}
				actions={actions}
			/>
			<PreparationNotice plan={plan} />
			<div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)] items-stretch gap-5 max-app-md:grid-cols-1">
				{milestone ? (
					<GatheringCard
						act={GATHERING}
						plan={plan}
						path={milestone}
						admin={viewer.admin}
						keys={keys}
						onPlan={setPlan}
						onOffers={setOffers}
					/>
				) : (
					<Countdown plan={plan} admin={viewer.admin} onSet={() => open("set")} onMove={() => open("move")} />
				)}
				<Readiness plan={plan} />
			</div>
			<GatheringChoice act={GATHERING} plan={plan} offers={offers} keys={keys} onPlan={setPlan} onOffers={setOffers} />
			{after}
			<div
				className={cn(
					"mt-5 grid items-start gap-5 max-app-md:grid-cols-1",
					plan.milestones.length > 0 && "grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]",
				)}
			>
				{plan.milestones.length ? (
					<Milestones
						plan={plan}
						viewer={viewer}
						keys={keys}
						onMilestone={replaceMilestone}
						onTask={(milestoneId, task) =>
							setPlan((p) => ({
								...p,
								milestones: p.milestones.map((m) =>
									m.id === milestoneId ? { ...m, tasks: m.tasks.map((t) => (t.id === task.id ? task : t)) } : m,
								),
							}))
						}
					/>
				) : null}
				<div className="grid min-w-0 gap-5">
					{viewer.admin && plan.milestones.length ? signals : null}
					{!milestone && !plan.outcome ? (
						<OutcomeCard plan={plan} admin={viewer.admin} keys={keys} onPlan={setPlan} />
					) : null}
					{viewer.admin ? (
						<LaunchHistory
							today={plan.today}
							revision={plan.revision}
							action={
								dated && !milestone ? (
									<Button variant="ghost" onClick={() => open("postpone")}>
										Postpone
									</Button>
								) : null
							}
						/>
					) : null}
					{plan.milestones.length ? resources : null}
					<TeamGoalCard plan={plan} admin={viewer.admin} keys={keys} onPlan={setPlan} />
				</div>
			</div>

			{draft ? (
				<DateDialog draft={draft} saving={saving} plan={plan} onChange={setDraft} onSubmit={submitDate} />
			) : null}
		</>
	);
}

function PreparationNotice({ plan }: { plan: Plan }) {
	const p = plan.preparation;
	const gap = gapText(p);
	if (nearLaunch(p) !== "gap" || !gap || p.daysToLaunch === null) return null;
	return (
		<Card variant="callout" tone="amber" className="mb-5" data-concern="launch_readiness">
			<CalloutLabel tone="amber" icon={StartUp02Icon}>
				Launch readiness
			</CalloutLabel>
			<CalloutText className="text-md">
				{daysText(p.daysToLaunch)}, with {gap}. A sending church or network you share Plant Intelligence findings and
				Ministry teams with sees this too.{" "}
				<Link href="/ministries" className="font-medium text-ink underline underline-offset-[3px]">
					Open Ministry teams
				</Link>
			</CalloutText>
		</Card>
	);
}

function Countdown({
	plan,
	admin,
	onSet,
	onMove,
}: {
	plan: Plan;
	admin: boolean;
	onSet: () => void;
	onMove: () => void;
}) {
	const c = countdown(plan.launch, plan.today);
	const date = plan.launch?.targetDate ?? null;
	const windowStart = () => {
		if (date === null) throw new Error("A launch that is ahead has no target date");
		return dayText(addDays(date, -28), { weekday: "short" });
	};
	const body = (() => {
		switch (c.kind) {
			case "none":
				return {
					metric: null,
					title: "No launch date yet",
					text: admin
						? "Set Launch Sunday to start the countdown and the nine readiness milestones."
						: "An Owner or Admin sets Launch Sunday. The countdown and milestones start then.",
				};
			case "implausible":
				return {
					metric: null,
					title: "This launch date looks wrong",
					text: admin
						? "Its year is outside 2000 to 2100, so there is no countdown. Change the date to start it."
						: "Its year is outside 2000 to 2100, so there is no countdown. An Owner or Admin can change the date.",
				};
			case "postponed":
				return {
					metric: null,
					title: "Postponed",
					text: admin
						? "No date is set right now. Set a new date when you are ready, and readiness picks up where it was."
						: "No date is set right now. An Owner or Admin sets the new date.",
				};
			case "today":
				return {
					metric: "Today",
					unit: null,
					title: "Launch Sunday is today",
					text: "Every milestone you have done is ready.",
				};
			case "overdue":
				return {
					metric: String(c.days),
					unit: countWord(c.days, "day overdue", "days overdue"),
					title: "Launch Sunday has passed, not launched",
					text: admin
						? "No launch has been recorded for this date. If it was held, record it below; if not, move the date or postpone it."
						: "No launch has been recorded for this date.",
				};
			case "ahead":
				// Count Sundays after today and before launch, in church-local civil days.
				return {
					metric: String(c.days),
					unit: date
						? countWord(c.days, "day to go", "days to go") +
							", " +
							counted(Math.floor((weekdayOf(plan.today) + c.days - 1) / 7), "Sunday")
						: null,
					title: c.window ? "Inside the four-week launch window" : "Before the launch window",
					text: c.window
						? "These are the weeks the Playbook's final readiness milestones are for."
						: "The final four weeks start on " + windowStart() + ".",
				};
			case "completed":
				return {
					metric: null,
					title: "Launched",
					text: plan.outcome
						? `Held ${dayText(plan.outcome.actualDate, { weekday: "short" })}${date && date !== plan.outcome.actualDate ? `, planned for ${dayText(date, { weekday: "short" })}` : ""}.`
						: "Launch Sunday is recorded.",
				};
		}
	})();
	return (
		<InsightCard
			tone={c.kind === "overdue" || c.kind === "implausible" ? "rose" : "field"}
			className="[--insight-saturation:1] after:opacity-40"
			aria-labelledby="launch-sunday"
		>
			<InsightTop>
				<InsightPill icon={StartUp02Icon}>Launch Sunday</InsightPill>
				{date ? (
					<InsightCount>{c.kind === "implausible" ? date : dayText(date, { weekday: "short" })}</InsightCount>
				) : null}
			</InsightTop>
			{body.metric ? <InsightMetric value={body.metric} unit={body.unit ?? undefined} /> : null}
			<InsightTitle id="launch-sunday" className={body.metric ? undefined : "mt-[26px]"}>
				{body.title}
			</InsightTitle>
			<InsightText>{body.text}</InsightText>
			{admin && (c.kind === "none" || c.kind === "postponed") ? (
				<InsightFooter>
					<Button variant="light" onClick={onSet}>
						Set Launch Sunday
						<Icon icon={ArrowRight01Icon} size={16} />
					</Button>
				</InsightFooter>
			) : null}
			{admin && c.kind === "implausible" ? (
				<InsightFooter>
					<Button variant="light" onClick={onMove}>
						Change date
						<Icon icon={ArrowRight01Icon} size={16} />
					</Button>
				</InsightFooter>
			) : null}
		</InsightCard>
	);
}
function Readiness({ plan }: { plan: Plan }) {
	const tasks = plan.milestones.flatMap((m) => m.tasks);
	const next = tasks.filter((t) => isOpen(t.status)).slice(0, 3);
	return (
		<Card className="flex min-h-[382px] flex-col">
			<CardHeader>
				<CardHeading>
					<CardTitle>Readiness</CardTitle>
					<CardDescription>Milestones you mark complete. Tasks feed them but never close them for you.</CardDescription>
				</CardHeading>
			</CardHeader>
			{plan.milestones.length ? (
				<>
					<div className="mb-4 flex flex-wrap items-center gap-6">
						<Stat label="Milestones" done={milestonesDone(plan)} total={plan.milestones.length} />
						<Stat
							label="Prep tasks done"
							done={tasks.filter((t) => t.status === "complete").length}
							total={tasks.length}
							blue
						/>
						<ul className="flex min-w-[165px] flex-1 flex-col gap-3 border-l border-line pl-5 max-app-sm:border-l-0 max-app-sm:pl-0">
							{AREAS.map((a) => {
								const milestones = plan.milestones.filter((m) => m.area === a);
								const n = milestonesDone({ milestones });
								return (
									<li key={a}>
										<div className="flex justify-between text-sm">
											<span className="text-text-2">{AREA_LABEL[a]}</span>
											<b className="font-semibold text-ink">
												{n} of {milestones.length}
											</b>
										</div>
										<div
											aria-hidden="true"
											className="mt-2 h-3 rounded-pill bg-surface-raised p-0.5 shadow-[inset_0_0_0_1px_var(--ef-line)]"
										>
											<span
												className={cn(
													"hatch block h-full rounded-pill",
													a === "promotion" ? "[--hatch:var(--ef-amber-500)]" : "[--hatch:var(--ef-green-500)]",
												)}
												style={{ width: milestones.length ? (n / milestones.length) * 100 + "%" : 0 }}
											/>
										</div>
									</li>
								);
							})}
						</ul>
					</div>
					{next.length ? (
						<CardFooter className="mt-auto">
							<span className="w-16 text-sm text-text-3">Next up</span>
							<div className="grid min-w-0 flex-1 grid-cols-3 gap-2.5 max-app-sm:basis-full max-app-sm:grid-cols-1">
								{next.map((t) => (
									<CardInset key={t.id} className="px-3.5 py-3 wrap-anywhere">
										<div className="text-sm font-medium">{t.title}</div>
										<div className="text-xs text-text-3">{STATUS_LABEL[t.status]}</div>
									</CardInset>
								))}
							</div>
						</CardFooter>
					) : null}
				</>
			) : (
				<p className="text-sm text-text-2">
					{plan.path.kind === "milestone"
						? "Your church ends its gathering phase with a milestone, so the Launch Sunday milestones and prep tasks aren't set up. They appear if you go back to Launch Sunday and set a date."
						: "The nine Playbook milestones and their 23 prep tasks appear here once Launch Sunday has a date."}
				</p>
			)}
		</Card>
	);
}

function Stat({ label, done, total, blue }: { label: string; done: number; total: number; blue?: boolean }) {
	return (
		<div className="flex items-center gap-4">
			<span
				aria-hidden="true"
				className={cn(
					"grid size-24 shrink-0 place-items-center rounded-full bg-[conic-gradient(var(--track)_var(--progress),var(--ef-surface-2)_0)]",
					blue ? "[--track:var(--ef-blue-500)]" : "[--track:var(--ef-green-500)]",
				)}
				style={{ "--progress": (total ? (done / total) * 100 : 0) + "%" } as CSSProperties}
			>
				<span className="grid size-[84px] place-items-center rounded-full bg-surface font-title text-md">
					{done}/{total}
				</span>
			</span>
			<div>
				<span className="text-sm text-text-3">{label}</span>
				<div className="num text-[28px] leading-none text-ink">
					{done} of {total}
				</div>
			</div>
		</div>
	);
}
type Keys = ReturnType<typeof requestKeys>;
function Milestones({
	plan,
	viewer,
	keys,
	onMilestone,
	onTask,
}: {
	plan: Plan;
	viewer: Viewer;
	keys: Keys;
	onMilestone: (m: Milestone) => void;
	onTask: (milestoneId: string, task: PrepTask) => void;
}) {
	const [expanded, setExpanded] = useState<string | null>(() => {
		const pending = plan.milestones.filter((m) => m.needsReview || !m.completion);
		// The reference opens the third Operations row. Fall back to the first pending milestone.
		const focus = plan.milestones.filter((m) => m.area === "operations")[2];
		return focus && pending.includes(focus) ? focus.id : (pending[0]?.id ?? null);
	});
	const [filter, setFilter] = useState("All");
	return (
		<Card className="px-[18px] py-[22px]">
			<CardHeader className="mb-1.5 flex-wrap px-2 [&>div:first-child]:basis-52">
				<CardHeading>
					<CardTitle>Milestones</CardTitle>
					<CardDescription>
						From the Launch Playbook · {plan.milestones.length} milestones,{" "}
						{plan.milestones.reduce((n, m) => n + m.tasks.length, 0)} prep tasks
					</CardDescription>
				</CardHeading>
				<SegmentedControl
					label="Milestones"
					value={filter}
					options={["All", "Open", "Done"].map((value) => ({ value, label: value }))}
					onValueChange={setFilter}
				/>
			</CardHeader>
			{AREAS.map((a) => {
				const milestones = plan.milestones.filter((m) => m.area === a);
				const ms = milestones.filter(
					(m) => filter === "All" || (filter === "Done") === Boolean(m.completion && !m.needsReview),
				);
				if (!ms.length) return null;
				return (
					<section key={a} aria-labelledby={`area-${a}`}>
						<h3
							id={`area-${a}`}
							className="flex items-center gap-2.5 px-1 pt-[18px] pb-2 text-sm font-semibold text-text-2"
						>
							{AREA_LABEL[a]}
							<span aria-hidden="true" className="h-px flex-1 bg-line" />
							<span className="text-text-3">
								{milestonesDone({ milestones })} of {milestones.length}
							</span>
						</h3>
						<ul className="flex flex-col">
							{ms.map((m) => (
								<MilestoneRow
									key={m.id}
									m={m}
									plan={plan}
									viewer={viewer}
									keys={keys}
									open={expanded === m.id}
									onOpen={() => setExpanded(expanded === m.id ? null : m.id)}
									onMilestone={onMilestone}
									onTask={(t) => onTask(m.id, t)}
								/>
							))}
						</ul>
					</section>
				);
			})}
		</Card>
	);
}

function StateMark({ m }: { m: Milestone }) {
	const p = progressOf(m);
	if (m.needsReview)
		return (
			<span className="grid size-6 flex-none place-items-center rounded-full bg-amber-100 text-amber-600">
				<Icon icon={Alert02Icon} size={16} />
			</span>
		);
	if (m.completion)
		return (
			<span className="grid size-6 flex-none place-items-center rounded-full bg-green-100 text-green-700">
				<Icon icon={Tick02Icon} size={16} />
			</span>
		);
	const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
	return (
		<span
			aria-hidden="true"
			className={cn(
				"grid size-6 flex-none place-items-center rounded-full",
				pct ? "ef-ring" : "shadow-[inset_0_0_0_1.5px_var(--ef-line-2)]",
			)}
			style={pct ? ({ "--ring": `${pct}%` } as CSSProperties) : undefined}
		>
			{pct ? <span className="size-4 rounded-full bg-surface" /> : null}
		</span>
	);
}

function MilestoneRow({
	m,
	plan,
	viewer,
	keys,
	open,
	onOpen,
	onMilestone,
	onTask,
}: {
	m: Milestone;
	plan: Plan;
	viewer: Viewer;
	keys: Keys;
	open: boolean;
	onOpen: () => void;
	onMilestone: (m: Milestone) => void;
	onTask: (t: PrepTask) => void;
}) {
	const panel = useId();
	const [busy, setBusy] = useState(false);
	const [stale, setStale] = useState(false);
	const p = progressOf(m);
	const openTasks = m.tasks.filter((t) => isOpen(t.status)).length;
	const meta = m.needsReview
		? `Needs review · a task reopened after it was completed${m.completion ? ` ${instantDate(m.completion.at, plan.timeZone)}` : ""}`
		: m.completion
			? `Completed ${instantDate(m.completion.at, plan.timeZone)}${m.completion.by ? ` by ${m.completion.by.displayName}` : ""}`
			: m.practices
				? `${m.practices.held} of ${PRACTICES_REQUIRED} pre-launch services held`
				: "Not complete";

	async function complete() {
		const intent = ["complete", m.id, m.revision, reviewedOf(m.tasks)] as const;
		setBusy(true);
		const r = await sent(() => completeMilestone(keys.keyFor(intent), m.revision, m.id, reviewedOf(m.tasks)));
		setBusy(false);
		if (r.status !== "lost") keys.settle(intent);
		if (r.status === "ok") {
			setStale(false);
			return onMilestone(r.value.milestone);
		}
		if (r.status === "refused" && r.error.code === "stale_review") {
			setStale(true);
			return onMilestone(r.error.details.milestone);
		}
		toast({ message: refusalMessage(r), tone: "error" });
	}
	async function reopen() {
		const intent = ["reopen", m.id, m.revision] as const;
		setBusy(true);
		const r = await sent(() => reopenMilestone(keys.keyFor(intent), m.revision, m.id));
		setBusy(false);
		if (r.status !== "lost") keys.settle(intent);
		if (r.status === "ok") return onMilestone(r.value.milestone);
		toast({ message: refusalMessage(r), tone: "error" });
	}

	return (
		<li
			className={cn(
				"rounded-card",
				open
					? "my-1.5 bg-surface-raised p-1 pb-3.5 shadow-[inset_0_0_0_1px_var(--ef-line)]"
					: "border-t border-line first:border-t-0",
			)}
		>
			<button
				type="button"
				aria-expanded={open}
				aria-controls={panel}
				onClick={onOpen}
				className="grid w-full grid-cols-[24px_minmax(0,1fr)_auto_20px] items-center gap-3.5 rounded-card px-3 py-3.5 text-left max-app-sm:grid-cols-[24px_minmax(0,1fr)_20px]"
			>
				<StateMark m={m} />
				<span className="min-w-0">
					<span className="block font-medium text-ink">{m.title}</span>
					<span className={cn("mt-0.5 block text-sm", m.needsReview ? "text-amber-600" : "text-text-3")}>{meta}</span>
					<span className="mt-0.5 hidden text-sm text-text-3 max-app-sm:block">{tasksText(p)}</span>
				</span>
				<span className="text-sm text-text-2 max-app-sm:hidden">{tasksText(p)}</span>
				<Icon icon={open ? ArrowDown01Icon : ArrowRight01Icon} size={16} className="text-text-3" />
			</button>
			{open ? (
				<div id={panel} className="px-3 pb-4">
					<p className="ml-[38px] text-sm text-text-2 max-app-sm:ml-0">{m.description}</p>
					{m.practices ? (
						<p className="mt-2 ml-[38px] text-sm text-ink max-app-sm:ml-0">
							<b className="font-semibold">
								{m.practices.held} of {PRACTICES_REQUIRED}
							</b>{" "}
							pre-launch practices held, counted from Meetings. Ticking the tasks below does not count a service.
						</p>
					) : null}
					{m.tasks.length ? (
						<ul className="mt-5 ml-[38px] flex flex-col border-l-[1.5px] border-line-2 pl-3.5 max-app-sm:ml-0">
							{m.tasks.map((t) => (
								<TaskRow key={t.id} task={t} today={plan.today} viewer={viewer} onTask={onTask} />
							))}
						</ul>
					) : (
						<p className="mt-3 ml-[38px] text-sm text-text-3 max-app-sm:ml-0">This milestone has no prep tasks left.</p>
					)}
					{stale ? (
						<Alert role="alert" tone="warning" className="mt-3 ml-[38px] max-app-sm:ml-0">
							These tasks changed since you opened the page. Nothing was saved. Review them and complete the milestone
							again.
						</Alert>
					) : null}
					{m.completion && m.needsReview ? (
						<p className="mt-3 ml-[38px] text-sm text-text-2 max-app-sm:ml-0">
							Earlier completion: {instantDate(m.completion.at, plan.timeZone)}
							{m.completion.by ? ` by ${m.completion.by.displayName}` : ""}.
						</p>
					) : null}
					{viewer.admin ? (
						<div className="mt-5 ml-[38px] flex flex-wrap items-center gap-3 max-app-sm:ml-0">
							{!m.completion || m.needsReview ? (
								<>
									{openTasks ? (
										<span className="text-sm text-text-2">
											{openTasks === 1 ? "One task is" : `${openTasks} tasks are`} still open. You can complete the
											milestone anyway; the tasks stay open.
										</span>
									) : null}
									<Button variant="secondary" size="sm" disabled={busy} onClick={complete}>
										{m.needsReview ? "Confirm complete" : "Complete milestone"}
									</Button>
								</>
							) : null}
							{m.completion ? (
								<Button variant="ghost" size="sm" disabled={busy} onClick={reopen}>
									Reopen milestone
								</Button>
							) : null}
						</div>
					) : null}
				</div>
			) : null}
		</li>
	);
}

function TaskRow({
	task,
	today,
	viewer,
	onTask,
}: {
	task: PrepTask;
	today: string;
	viewer: Viewer;
	onTask: (t: PrepTask) => void;
}) {
	const [saving, setSaving] = useState(false);
	const mine = task.assignees.some((a) => a.accountId === viewer.accountId);
	async function toggle() {
		const before = task;
		const next = isOpen(task.status) ? "complete" : "not_started";
		setSaving(true);
		onTask({ ...task, status: next });
		let r;
		try {
			r = await changeTaskStatus(crypto.randomUUID(), task.revision, task.id, {
				kind: next === "complete" ? "complete" : "reopen",
			});
		} catch {
			r = lost;
		}
		setSaving(false);
		if (r.status === "ok") return onTask({ ...task, status: r.value.task.status, revision: r.value.task.revision });
		onTask(before);
		toast({
			message:
				r.status === "lost"
					? "Everyfield's answer did not come back. Check the task in Tasks before trying again."
					: "That task could not change. Reload the page to see it now.",
			tone: "error",
		});
	}
	const who = task.assignees.map((a) => a.displayName || "Unnamed member").join(", ");
	return (
		<li className="flex items-center gap-3 py-4">
			<DoneBox task={task} canAct={viewer.admin || mine} wait={saving ? "saving" : null} onToggle={toggle} />
			<div className="min-w-0 flex-1">
				<Link
					href={`/tasks?task=${encodeURIComponent(task.id)}`}
					className={cn("text-ink hover:underline", task.status === "complete" && "text-text-3 line-through")}
				>
					{task.title}
				</Link>
				{who || task.dueDate ? (
					<p className="text-xs text-text-3">
						{[task.dueDate ? `Due ${dayText(task.dueDate, { year: Number(today.slice(0, 4)) })}` : null, who || null]
							.filter(Boolean)
							.join(" · ")}
					</p>
				) : null}
			</div>
		</li>
	);
}

function DateDialog({
	draft,
	saving,
	plan,
	onChange,
	onSubmit,
}: {
	draft: DateDraft;
	saving: boolean;
	plan: Plan;
	onChange: (d: DateDraft | null) => void;
	onSubmit: (d: DateDraft) => void;
}) {
	const copy = {
		set: {
			title: "Set Launch Sunday",
			description: "The countdown counts church-local days to this date. You can move it later.",
			submit: "Set date",
		},
		move: {
			title: "Move Launch Sunday",
			description: "Task due dates, assignees and the church's phase stay as they are.",
			submit: "Move date",
		},
		postpone: {
			title: "Postpone Launch Sunday",
			description: `Clears the date${plan.launch?.targetDate ? ` of ${dayText(plan.launch.targetDate, { weekday: "short" })}` : ""}. Readiness and tasks stay as they are.`,
			submit: "Postpone",
		},
	}[draft.mode];
	return (
		<Dialog open onOpenChange={(next) => (next ? null : onChange(null))}>
			<DialogContent size="sm">
				<DialogHeader title={copy.title} description={copy.description} />
				<form
					className="contents"
					onSubmit={(event) => {
						event.preventDefault();
						onSubmit(draft);
					}}
				>
					<DialogBody className="flex flex-col gap-4">
						{draft.mode !== "postpone" ? (
							<Field label="Launch Sunday" error={draft.dateError}>
								<Input
									type="date"
									required
									value={draft.date}
									onChange={(e) => onChange({ ...draft, date: e.target.value, error: null, dateError: undefined })}
								/>
							</Field>
						) : null}
						<Field
							label={draft.mode === "set" ? "Note (optional)" : "Reason"}
							hint="Up to 2,000 characters. It stays in the Launch history."
							error={draft.error}
						>
							<Textarea
								rows={3}
								value={draft.reason}
								onChange={(e) => onChange({ ...draft, reason: e.target.value, error: null })}
							/>
						</Field>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="secondary" onClick={() => onChange(null)}>
							Cancel
						</Button>
						<Button type="submit" variant="primary" disabled={saving}>
							{saving ? "Saving" : copy.submit}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
