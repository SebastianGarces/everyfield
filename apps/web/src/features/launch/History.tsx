"use client";

import { cn } from "@everyfield/ui/foundations";
import { churchTime, lost } from "@everyfield/contracts/common";
import { useLocalRead } from "../../components/read.tsx";
import {
	Button,
	Card,
	CardActions,
	CardDescription,
	CardHeader,
	CardHeading,
	CardTitle,
	InlineAlert,
} from "@everyfield/ui/controls";
import { type ReactNode } from "react";
import { readLaunchHistory } from "./fetch.ts";
import { actorText, historyText, refusalMessage } from "./model.ts";

export function LaunchHistory({ today, revision, action }: { today: string; revision: string; action: ReactNode }) {
	const journal = useLocalRead((_revision: string) => readLaunchHistory(), { failed: () => lost }, revision);
	const loading = journal.status !== "ready" || journal.reloading;
	const history = journal.value?.status === "ok" ? journal.value.value : null;
	const error = journal.value && journal.value.status !== "ok" ? refusalMessage(journal.value) : null;
	return (
		<Card className="min-h-[332px] max-app-md:min-h-0" aria-labelledby="launch-history">
			<CardHeader className="flex-wrap">
				<CardHeading className="basis-full">
					<CardTitle id="launch-history">Launch history</CardTitle>
					<CardDescription>
						Every date change, milestone, outcome and launch-team goal, with who made it and when.
					</CardDescription>
				</CardHeading>
				<CardActions>
					{action}
					<Button variant="secondary" size="sm" disabled={loading} onClick={journal.reload}>
						{loading ? "Loading" : history ? "Refresh" : "Show history"}
					</Button>
				</CardActions>
			</CardHeader>
			<InlineAlert>{error}</InlineAlert>
			{history ? (
				history.entries.length ? (
					<ol className="flex flex-col">
						{history.entries.map((e) => {
							const t = historyText(e, today);
							return (
								<li
									key={e.id}
									className="relative ml-1 border-l border-line pb-4 pl-4 last:border-transparent last:pb-0"
								>
									<span
										aria-hidden="true"
										className={cn(
											"absolute top-1.5 -left-1 size-2 rounded-full",
											e.change.kind !== "date"
												? "bg-text-3"
												: e.change.event === "postponed"
													? "bg-amber-500"
													: e.change.event === "moved"
														? "bg-blue-500"
														: "bg-green-500",
										)}
									/>
									<p className="font-semibold text-ink">{t.title}</p>
									{t.lines.map((line, i) => (
										<p key={i} className="text-sm break-words whitespace-pre-line text-ink-2">
											{line}
										</p>
									))}
									<p className="mt-1 text-xs text-text-3">
										{actorText(e)} · {churchTime(e.at, history.timeZone, Number(today.slice(0, 4)))}
									</p>
								</li>
							);
						})}
					</ol>
				) : (
					<p className="text-sm text-text-3">Nothing has changed yet.</p>
				)
			) : null}
		</Card>
	);
}
