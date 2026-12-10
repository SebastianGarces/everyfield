import { dayText } from "@everyfield/contracts/common";
import { TREND_FACTS, type AssessmentHistory } from "@everyfield/contracts/intelligence";
import {
	Card,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	PageHeader,
	StatePanel,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import { cn } from "@everyfield/ui/foundations";
import { ALERT_STANDING, alertSourceText, alertText, trendText } from "./assessment-model.ts";
import { IntelligenceTabs } from "./IntelligenceTabs.tsx";
import { SHORT_NAME } from "../phases/model.ts";

type TrendRun = AssessmentHistory["runs"][number];

export function TrendsScreen({ history }: { history: AssessmentHistory }) {
	return (
		<>
			<PageHeader
				size="xl"
				title="Plant Intelligence"
				subtitle="How your measured facts have moved across your latest assessments."
			/>
			<IntelligenceTabs current="trends" />
			<Card as="section" aria-labelledby="trends-heading">
				<CardHeader>
					<CardHeading>
						<CardTitle id="trends-heading">Trends</CardTitle>
						<CardDescription>
							{history.runs.length
								? `${history.runs.length === 1 ? "Your assessment" : `Your latest ${history.runs.length} assessments`}, newest first (up to twelve). Each keeps the numbers it measured then.`
								: "Trends start with your first assessment."}
						</CardDescription>
					</CardHeading>
				</CardHeader>
				{history.runs.length ? (
					<div className="-mx-1 overflow-x-auto px-1">
						<table className="w-full min-w-[760px] border-collapse text-sm" data-trend-runs={history.runs.length}>
							<thead>
								<tr className="text-left text-xs text-text-3">
									<th scope="col" className="py-2 pr-4 font-medium">
										Measured
									</th>
									<th scope="col" className="py-2 pr-4 font-medium">
										Phase
									</th>
									{TREND_FACTS.map((f) => (
										<th key={f.key} scope="col" className="py-2 pr-4 text-right font-medium">
											{f.label}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{history.runs.map((r) => (
									<tr key={r.runId} className="border-t border-line" data-run={r.runId}>
										<th scope="row" className="py-2.5 pr-4 text-left font-medium whitespace-nowrap text-ink">
											{dayText(r.measuredOn)}
										</th>
										<td className="py-2.5 pr-4 whitespace-nowrap text-ink-2" title={SHORT_NAME[r.phase]}>
											Phase {r.phase}
										</td>
										{r.values.map((v, i) => {
											const fact = TREND_FACTS[i];
											if (!fact) throw new Error(`Assessment ${r.runId} has more values than trend facts`);
											return (
												<td
													key={fact.key}
													data-trend={fact.key}
													data-state={v.state}
													className={cn(
														"py-2.5 pr-4 text-right whitespace-nowrap",
														v.state === "measured" ? "num font-medium text-ink" : "text-xs text-text-3",
													)}
												>
													{trendText(v)}
												</td>
											);
										})}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<StatePanel tone="neutral" title="No assessments yet" headingLevel="h3">
						Each complete assessment adds a row here, dated, with the facts it measured.
					</StatePanel>
				)}
				{history.runs.length ? (
					<p className="mt-4 text-xs text-text-3">
						Not measured means that assessment was made before Everyfield measured the fact. It is not a zero.
					</p>
				) : null}
			</Card>
			{history.runs.length ? (
				<Card as="section" aria-labelledby="alerts-heading" className="mt-5">
					<CardHeader>
						<CardHeading>
							<CardTitle id="alerts-heading">Alerts</CardTitle>
							<CardDescription>
								What each assessment raised from the facts it measured, newest first. A later correction never changes
								an earlier assessment&apos;s alerts.
							</CardDescription>
						</CardHeading>
					</CardHeader>
					<ol className="divide-y divide-line">
						{history.runs.map((r) => (
							<RunAlerts key={r.runId} run={r} />
						))}
					</ol>
				</Card>
			) : null}
		</>
	);
}

function RunAlerts({ run }: { run: TrendRun }) {
	const { alerts } = run;
	return (
		<li
			className="py-4 first:pt-0 last:pb-0"
			data-run-alerts={run.runId}
			data-alerts={alerts.state === "recorded" ? alerts.alerts.length : "not_recorded"}
		>
			<h3 className="text-sm font-medium text-ink">
				{dayText(run.measuredOn)}
				<span className="ml-2 font-normal text-text-3">Phase {run.phase}</span>
			</h3>
			{alerts.state === "not_recorded" ? (
				<p className="mt-1 text-sm text-text-3">
					Alerts were not recorded for this assessment. It was published before Everyfield kept them.
				</p>
			) : alerts.alerts.length ? (
				<ul className="mt-2 flex flex-col gap-3">
					{alerts.alerts.map((a) => {
						const text = alertText(a);
						const standing = ALERT_STANDING[a.severity];
						return (
							<li key={a.family} data-alert={a.family} data-severity={a.severity}>
								<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
									<StatusBadge size="sm" status={standing.status}>
										{standing.label}
									</StatusBadge>
									<span className="text-sm font-medium text-ink">{text.label}</span>
								</div>
								<p className="mt-1 text-sm text-ink-2">{text.reading}</p>
								<p className="mt-0.5 text-xs text-text-3">{alertSourceText(run.measuredOn, a)}</p>
							</li>
						);
					})}
				</ul>
			) : (
				<p className="mt-1 text-sm text-ink-2">This assessment raised no alerts.</p>
			)}
		</li>
	);
}
