import { counted } from "@everyfield/contracts/common";
import { checkInReminder } from "../intelligence/reminder.ts";
import { articlePath } from "@everyfield/contracts/wiki";
import { UP_NEXT_PATH, CATCH_UP_PATH } from "@everyfield/contracts/tasks";
import { METRIC_HREF, type OverviewFrame } from "@everyfield/contracts/dashboard";
import { WINDOW_DAYS } from "@everyfield/contracts/intelligence";
import { ArrowRight01Icon, LockKeyIcon, Plant01Icon } from "@hugeicons/core-free-icons";
import {
	Card,
	CardHeader,
	CardTitle,
	CardHeading,
	CardDescription,
	IntentLink,
	buttonVariants,
	InsightCard,
	InsightTop,
	InsightPill,
	InsightMetric,
	InsightTitle,
	InsightText,
	InsightFooter,
} from "@everyfield/ui/controls";
import { Icon, cn } from "@everyfield/ui/foundations";
import { StageChip } from "@everyfield/ui/display";
import { CHECK_IN_PATH } from "../intelligence/path.ts";
import { STAGE_LABEL, STAGE_KEY, STAGES } from "../people/model.ts";
import { loadPlaybook, loadFacts, loadMetrics, loadStages, loadUpNext } from "./server.ts";
import { CardFailed } from "./cards.tsx";
import { momentum, METRICS } from "./model.ts";

const benchmark = 50;
const aim = "The Playbook aims for 50 to 100 adults who share the vision before launch.";

export async function CoreGroup({ live = false }: { live?: boolean }) {
	const metrics = await loadMetrics();
	if (metrics.status !== "ok") return <CardFailed what="Your numbers" loaded={metrics} />;
	const n = metrics.value.recruited;
	const scale = Math.max(benchmark * 1.2, n);
	return (
		<Card className={live ? "min-h-[584px]" : undefined}>
			<CardHeader>
				<CardHeading>
					<CardTitle>Core group</CardTitle>
					<CardDescription>Recruited</CardDescription>
				</CardHeading>
			</CardHeader>
			<IntentLink
				href={METRIC_HREF.recruited}
				aria-label={`Recruited: ${n}`}
				className={cn("num self-start leading-none", live ? "text-[76px]" : "text-[44px] text-text-3")}
			>
				{n}
			</IntentLink>
			{live ? (
				<p className="mt-3 flex items-center gap-3 text-text-3">
					<span className="inline-flex h-[30px] items-center rounded-pill bg-surface-raised px-[11px] font-semibold text-ink shadow-card">
						{Math.max(0, benchmark - n)}
					</span>{" "}
					more to the {benchmark}-person benchmark
				</p>
			) : null}
			<p className={cn("text-md text-text-2", live ? "mt-4" : "mt-3")}>
				{aim} {METRICS[0].detail}.
			</p>
			<div
				className={cn(
					"relative rounded-pill",
					live ? "mt-6 h-3.5 border border-line bg-surface-raised p-px" : "mt-4 h-1.5 bg-surface-2",
				)}
			>
				<div
					className={cn("h-full rounded-pill", live ? "hatch [--hatch:var(--ef-green-500)]" : "bg-green-500")}
					style={{ width: `${(100 * n) / scale}%` }}
				/>
				{live ? (
					<span
						className="absolute -top-2 h-7 w-0.5 rounded-card bg-ink"
						style={{ left: `${(100 * benchmark) / scale}%` }}
					/>
				) : null}
			</div>
			{live ? (
				<>
					<div className="relative mt-2 flex justify-between text-sm leading-[1.45] text-text-3">
						<span>0</span>
						<span
							className="absolute -translate-x-1/2 whitespace-nowrap"
							style={{ left: `${(100 * benchmark) / scale}%` }}
						>
							Benchmark {benchmark}
						</span>
					</div>
					<div aria-label="Key numbers" role="region" className="mt-auto pt-6">
						{METRICS.slice(1).map((m) => (
							<IntentLink
								key={m.key}
								href={m.href}
								title={m.detail}
								className="flex min-h-14 items-center justify-between border-t border-line text-md text-text-2 first:border-0 rounded-card hover:bg-hover"
							>
								{m.label}
								<span className="num text-[20px] text-ink">{metrics.value[m.key]}</span>
							</IntentLink>
						))}
					</div>
				</>
			) : null}
		</Card>
	);
}

export async function Playbook() {
	const result = await loadPlaybook();
	if (result.status !== "ok") return <CardFailed what="Playbook" loaded={result} />;
	const articles = result.value;
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Start with the Playbook</CardTitle>
					{articles[0] ? (
						<CardDescription>
							Phase {articles[0].phase} · {counted(articles.length, "article")}
						</CardDescription>
					) : null}
				</CardHeading>
				<IntentLink href="/wiki" className={buttonVariants({ size: "sm", variant: "ghost" })}>
					Open Wiki
				</IntentLink>
			</CardHeader>
			<ul>
				{articles.map((article) => (
					<li key={article.articleId} className="border-t border-line first:border-0">
						<IntentLink
							className="flex items-center justify-between py-4 text-[15px] rounded-card hover:bg-hover"
							href={articlePath(article.slug)}
						>
							<span>
								{article.title}
								<span className="mt-0.5 block text-md text-text-3">Read the article</span>
							</span>
							<Icon icon={ArrowRight01Icon} size={16} />
						</IntentLink>
					</li>
				))}
			</ul>
		</Card>
	);
}

export async function NeedsYou({ frame }: { frame: OverviewFrame }) {
	const [metrics, next] = await Promise.all([loadMetrics(), loadUpNext()]);
	const links = [
		{
			href: METRIC_HREF.myOverdueTasks,
			title: "My overdue tasks",
			count: metrics.status === "ok" ? metrics.value.myOverdueTasks : null,
		},
	];
	if (next.status === "ok") {
		links.push({ href: UP_NEXT_PATH, title: "Up next", count: next.value.steps.length });
		if (next.value.catchUp) links.push({ href: CATCH_UP_PATH, title: "Catch up", count: null });
	}
	if (frame.setup.gaps.includes("set_launch_date"))
		links.push({ href: "/launch", title: "Set Launch Sunday", count: null });
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Needs you</CardTitle>
				</CardHeading>
			</CardHeader>
			<ul>
				{links.map(({ href, title, count }) => (
					<li key={href} className="border-t border-line first:border-0">
						<IntentLink className="flex items-center gap-3 py-4 rounded-card hover:bg-hover" href={href}>
							<span className="flex-1">{title}</span>
							{count}
							<Icon icon={ArrowRight01Icon} size={16} />
						</IntentLink>
					</li>
				))}
			</ul>
		</Card>
	);
}

export async function Reminder() {
	const due = await checkInReminder();
	if (!due) return null;
	return (
		<div className="flex items-center gap-3.5 text-md leading-[1.45] rounded-card bg-violet-50 px-4 py-3.5 ring-1 ring-violet-100 ring-inset">
			<span className="grid size-[38px] shrink-0 place-items-center rounded-card bg-violet-100 text-violet-600">
				<Icon icon={LockKeyIcon} size={20} />
			</span>
			<div className="flex-1">
				<p className="font-semibold">{due === "zone" ? "Weekly check-in" : "Your weekly check-in is ready"}</p>
				<p className="text-sm leading-[1.45] text-text-3">
					{due === "zone"
						? "First, choose your time zone"
						: "Four quick questions for you, not the church. Only you can see this reminder and your answers."}
				</p>
			</div>
			<IntentLink href={CHECK_IN_PATH} className={buttonVariants({ size: "sm" })}>
				Check in
			</IntentLink>
		</div>
	);
}
const fills = {
	prospect: "hatch [--hatch:var(--ef-text-3)]",
	attendee: "hatch [--hatch:var(--ef-blue-500)]",
	following_up: "hatch [--hatch:var(--ef-amber-500)]",
	interviewed: "hatch [--hatch:var(--ef-violet-500)]",
	core_group: "bg-green-500",
	launch_team: "bg-teal-500",
	leader: "bg-ink",
};
export async function Stages({ today }: { today: string }) {
	const loaded = await loadStages(today);
	if (loaded.status !== "ok") return <CardFailed what="People" loaded={loaded} />;
	const counts = loaded.value;
	const max = Math.max(1, ...Object.values(counts));
	return (
		<Card>
			<CardHeader>
				<CardHeading>
					<CardTitle>Where people are</CardTitle>
					<CardDescription>
						{Object.values(counts).reduce((sum, n) => sum + n, 0)} people across 7 stages
					</CardDescription>
				</CardHeading>
				<IntentLink href="/people?view=pipeline" className={buttonVariants({ size: "sm", variant: "ghost" })}>
					Pipeline <Icon icon={ArrowRight01Icon} size={16} />
				</IntentLink>
			</CardHeader>
			<ul className="flex flex-col gap-[18px]">
				{STAGES.map((s) => (
					<li key={s}>
						<div className="flex items-center justify-between">
							<StageChip stage={STAGE_KEY[s]}>{STAGE_LABEL[s]}</StageChip>
							<span className="num text-lg">{counts[s]}</span>
						</div>
						<div className="relative mt-2 h-3 overflow-hidden rounded-pill bg-surface-raised shadow-[inset_0_0_0_1px_var(--ef-line)]">
							<div
								className={cn("absolute inset-y-0.5 left-0.5 rounded-pill", fills[s])}
								style={{ width: `${(100 * counts[s]) / max}%` }}
							/>
						</div>
					</li>
				))}
			</ul>
			<IntentLink
				href="/people?stage=interviewed"
				className="mt-6 flex items-center justify-between gap-2 bg-surface-2 p-4 text-md rounded-card hover:bg-hover"
			>
				{STAGE_LABEL.interviewed} · {counted(counts.interviewed, "person", "people")}{" "}
				<Icon icon={ArrowRight01Icon} size={16} />
			</IntentLink>
		</Card>
	);
}

export async function Momentum() {
	const [loaded, metrics] = await Promise.all([loadFacts(), loadMetrics()]);
	if (loaded.status !== "ok") return <CardFailed what="Momentum" loaded={loaded} />;
	const { today, committedAdults } = loaded.value;
	const { current, prior, periods } = momentum(today, committedAdults.evidence);
	const max = Math.max(1, ...periods);
	return (
		<InsightCard data-finish="soft" className="min-h-[400px]">
			<InsightTop>
				<InsightPill icon={Plant01Icon}>Momentum</InsightPill>
			</InsightTop>
			<InsightMetric value={`+${current}`} unit={`committed adults in ${WINDOW_DAYS} days`} />
			<InsightTitle>
				{committedAdults.exact === null ? "At least " : ""}
				{counted(committedAdults.known, "committed adult")}
			</InsightTitle>
			<InsightText>
				+{prior} committed adults in the prior {WINDOW_DAYS} days
			</InsightText>
			<div
				role="img"
				aria-label={`Committed adults per 4 days, oldest first: ${periods.join(", ")}`}
				className="mt-5 flex h-[54px] max-w-[62%] items-end gap-1.5"
			>
				{periods.map((value, index) => (
					<span
						key={index}
						style={{ height: `${(100 * value) / max}%` }}
						className="flex-1 rounded-card bg-[var(--spark)] last:bg-[var(--spark-hi)]"
					/>
				))}
			</div>
			<InsightFooter>
				<IntentLink href={METRIC_HREF.recruited} className={buttonVariants({ variant: "primary" })}>
					Recruited {metrics.status === "ok" ? metrics.value.recruited : null}{" "}
					<Icon icon={ArrowRight01Icon} size={16} />
				</IntentLink>
			</InsightFooter>
		</InsightCard>
	);
}
