import { submittedGuestBalance } from "../../components/launch-guests.ts";
import { counted, dayText } from "@everyfield/contracts/common";
import type { Activity, Metrics, OverviewFrame } from "@everyfield/contracts/dashboard";
import type { Plan } from "@everyfield/contracts/launch";
import {
	Calendar03Icon,
	CheckmarkCircle02Icon,
	PencilEdit02Icon,
	Route01Icon,
	Plant01Icon,
	StartUp02Icon,
	UserAdd01Icon,
} from "@hugeicons/core-free-icons";
import {
	InsightCard,
	InsightPill,
	InsightTop,
	InsightText,
	InsightTitle,
	buttonVariants,
	Card,
	CardActions,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	IntentLink,
	Skeleton,
	StatePanel,
} from "@everyfield/ui/controls";
import { formatCount, List, ListRow, StatusBadge, type Tone } from "@everyfield/ui/display";
import { cn, Icon, type IconSvgElement } from "@everyfield/ui/foundations";
import Link from "next/link";
import { milestonesDone, shownOf } from "../launch/model.ts";
import { entryByline, entryText, launchShown, memberWelcome, METRICS, type Loaded } from "./model.ts";

export function CardFailed({ what, loaded }: { what: string; loaded: Exclude<Loaded<unknown>, { status: "ok" }> }) {
	return (
		<Card>
			<StatePanel
				tone={loaded.status === "denied" ? "lock" : "error"}
				headingLevel="h2"
				title={loaded.status === "denied" ? `${what} are not part of your seat` : `${what} could not load`}
			>
				{loaded.status === "denied"
					? "Your seat in this church changed. Reload the page to see what it allows now."
					: "This is a loading problem, so nothing is shown in its place. Nothing in your church has changed. Reload the page in a moment."}
			</StatePanel>
		</Card>
	);
}

export function MetricsCards({ loaded }: { loaded: Loaded<Metrics> }) {
	if (loaded.status !== "ok") return <CardFailed what="Your numbers" loaded={loaded} />;
	return (
		<section aria-label="Key numbers" className="grid grid-cols-4 gap-5 max-app-md:grid-cols-2 max-app-sm:gap-3">
			{METRICS.map((m) => (
				<Link
					key={m.key}
					href={m.href}
					prefetch={false}
					className="group rounded-card border border-line bg-surface p-5 transition-colors hover:bg-hover max-app-sm:p-4"
				>
					<span className="block text-md font-medium text-text-2">{m.label}</span>
					<span className="num mt-3 block font-display text-[40px] leading-none tracking-[-0.02em] text-ink max-app-sm:text-[32px]">
						{formatCount(loaded.value[m.key])}
					</span>
					<span className="mt-3 block text-sm text-text-3 text-pretty">{m.detail}</span>
				</Link>
			))}
		</section>
	);
}
export function MetricsLoading() {
	return (
		<div aria-busy="true" className="grid grid-cols-4 gap-5 max-app-md:grid-cols-2 max-app-sm:gap-3">
			<span className="sr-only" role="status">
				Loading your numbers
			</span>
			{METRICS.map((m) => (
				<Skeleton key={m.key} shape="block" height={150} />
			))}
		</div>
	);
}

const ENTRY_ICON: Record<Activity["entries"][number]["change"]["kind"], { icon: IconSvgElement; tone: Tone }> = {
	person_added: { icon: UserAdd01Icon, tone: "green" },
	meeting_held: { icon: Calendar03Icon, tone: "blue" },
	attendance_corrected: { icon: PencilEdit02Icon, tone: "amber" },
	task_completed: { icon: CheckmarkCircle02Icon, tone: "teal" },
	launch_date: { icon: StartUp02Icon, tone: "violet" },
	launch_recorded: { icon: StartUp02Icon, tone: "violet" },
	launch_corrected: { icon: PencilEdit02Icon, tone: "amber" },
	phase_changed: { icon: Route01Icon, tone: "ink" },
};

const MEMBER_START: { title: string; detail: string; href: string }[] = [
	{
		title: "Your tasks",
		detail: "See what is assigned to you and mark it done.",
		href: "/tasks?view=my",
	},
	{
		title: "People",
		detail: "Look up anyone on the church’s list.",
		href: "/people",
	},
	{
		title: "Meetings",
		detail: "See what is planned and who is coming.",
		href: "/meetings",
	},
	{ title: "Wiki", detail: "Read the church planting guides.", href: "/wiki" },
];

export function MemberStart({ frame }: { frame: Pick<OverviewFrame, "plantName" | "invitedBy"> }) {
	return (
		<InsightCard data-finish="soft">
			<InsightTitle className="max-w-[520px] text-[32px]">{memberWelcome(frame)}</InsightTitle>
			<InsightText className="leading-[1.45]">
				Your Member seat lets you work on your own tasks and read the rest of the church.
			</InsightText>
			<InsightTop className="order-first">
				<h3 className="flex font-sans tracking-normal">
					<InsightPill icon={Plant01Icon}>What you can do here</InsightPill>
				</h3>
			</InsightTop>
			<div className="mt-6 rounded-card border border-[var(--ef-card-edge)] bg-[var(--insight-panel)] px-5 py-1.5">
				<List>
					{MEMBER_START.map((m) => (
						<ListRow
							key={m.href}
							className="mx-0 px-0"
							title={m.title}
							subtitle={m.detail}
							href={m.href}
							linkAs={Link}
						/>
					))}
				</List>
			</div>
		</InsightCard>
	);
}

export function ActivityCard({ loaded, admin }: { loaded: Loaded<Activity>; admin: boolean }) {
	if (loaded.status !== "ok") return <CardFailed what="Recent changes" loaded={loaded} />;
	const { entries, timeZone, more } = loaded.value;
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Recent changes</CardTitle>
					<CardDescription>
						{more ? "The latest 20 changes in your church" : "Everything that changed in your church so far"}
					</CardDescription>
				</CardHeading>
			</CardHeader>
			{entries.length ? (
				<List>
					{entries.map((e) => {
						const { title, href } = entryText(e);
						const { icon, tone } = ENTRY_ICON[e.change.kind];
						return (
							<ListRow
								key={e.id}
								icon={icon}
								tone={tone}
								title={title}
								subtitle={entryByline(e, timeZone)}
								href={admin || e.change.kind !== "phase_changed" ? href : undefined}
								linkAs={Link}
							/>
						);
					})}
				</List>
			) : (
				<p className="text-md text-text-2">Nothing has changed yet. People you add and meetings you hold show here.</p>
			)}
		</Card>
	);
}

export function LaunchCard({ loaded, admin }: { loaded: Loaded<Plan>; admin: boolean }) {
	if (loaded.status !== "ok") return <CardFailed what="Launch Sunday" loaded={loaded} />;
	const plan = loaded.value;
	const shown = launchShown(plan);
	const done = milestonesDone(plan);
	const total = plan.milestones.length;
	const { badge, tone } = shownOf(plan);
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Launch Sunday</CardTitle>
				</CardHeading>
				<CardActions>
					<StatusBadge status={tone}>{badge}</StatusBadge>
				</CardActions>
			</CardHeader>
			<LaunchFigure shown={shown} />
			{shown.kind === "implausible" ? (
				<div className="mt-4 flex flex-wrap items-center gap-3">
					<p className="text-md text-text-2">
						{admin
							? "Change it on the Launch plan to start the countdown."
							: "An Owner or Admin can change it on the Launch plan."}
					</p>
					{admin ? (
						<IntentLink href="/launch" className={buttonVariants({ variant: "primary", size: "sm" })}>
							Change date
						</IntentLink>
					) : null}
				</div>
			) : null}
			{shown.kind === "none" ? (
				<div className="mt-4 flex flex-wrap items-center gap-3">
					<p className="text-md text-text-2">Set Launch Sunday to start the countdown and the readiness milestones.</p>
					{admin ? (
						<IntentLink href="/launch" className={buttonVariants({ variant: "primary", size: "sm" })}>
							Set Launch Sunday
						</IntentLink>
					) : null}
				</div>
			) : null}
			{total ? (
				<div className="mt-6">
					<div className="flex items-baseline justify-between gap-3 text-md">
						<span className="text-text-2">Readiness milestones</span>
						<b className="font-semibold text-ink">
							{done} of {total}
						</b>
					</div>
					<div className="mt-2 h-2 overflow-hidden rounded-pill bg-surface-2" aria-hidden="true">
						<span className="block h-full rounded-pill bg-green-500" style={{ width: `${(done / total) * 100}%` }} />
					</div>
				</div>
			) : null}
			<div className="mt-6">
				<IntentLink href="/launch" className={buttonVariants({ variant: "secondary", size: "sm" })}>
					Open Launch plan
					<Icon icon={StartUp02Icon} size={16} />
				</IntentLink>
			</div>
		</Card>
	);
}

function LaunchFigure({ shown }: { shown: ReturnType<typeof launchShown> }) {
	const big = "num font-display text-[44px] leading-none tracking-[-0.02em] text-ink max-app-sm:text-[36px]";
	switch (shown.kind) {
		case "held":
			return (
				<div>
					<p className={big}>{dayText(shown.date, { weekday: "short" })}</p>
					<p className="mt-3 text-md text-text-2">
						Held · Attendance{" "}
						<b className="font-semibold text-ink">
							{shown.attendance === null ? "not recorded" : formatCount(shown.attendance)}
						</b>
					</p>
					{shown.guests.status !== "unknown" ? (
						<p className="text-md text-text-2">{submittedGuestBalance(shown.guests.remaining)}</p>
					) : null}
				</div>
			);
		case "ahead":
			return (
				<div>
					<p className={big}>{counted(shown.days, "day")}</p>
					<p className="mt-3 text-md text-text-2">Until {dayText(shown.date, { weekday: "short" })}</p>
				</div>
			);
		case "today":
			return (
				<div>
					<p className={big}>Today</p>
					<p className="mt-3 text-md text-text-2">{dayText(shown.date, { weekday: "short" })}</p>
				</div>
			);
		case "overdue":
			return (
				<div>
					<p className={cn(big, "text-magenta-600")}>{dayText(shown.date, { weekday: "short" })}</p>
					<p className="mt-3 text-md text-text-2">This date has passed and no Launch Sunday is recorded yet.</p>
				</div>
			);
		case "implausible":
			return (
				<div>
					<p className={cn(big, "text-magenta-600")}>Check the date</p>
					<p className="mt-3 text-md text-text-2">Launch Sunday is saved as {shown.date}, which looks wrong.</p>
				</div>
			);
		case "postponed":
			return (
				<div>
					<p className={big}>Postponed</p>
					<p className="mt-3 text-md text-text-2">No date is set right now.</p>
				</div>
			);
		case "none":
			return <p className={big}>No date yet</p>;
	}
}

export function CardLoading({ label, height = 320 }: { label: string; height?: number }) {
	return (
		<div aria-busy="true">
			<span className="sr-only" role="status">
				Loading {label}
			</span>
			<Skeleton shape="block" height={height} />
		</div>
	);
}
