"use client";

import { churchDay, churchTime } from "@everyfield/contracts/common";
import { cn, useViewerNow } from "@everyfield/ui/foundations";
import { useChurchZone } from "../../components/church-zone.ts";

type Row = { number: number; recordedAt: string; detail?: string };

export function VersionList({
	heading,
	drawer = false,
	noun,
	rows,
	current,
	shown,
	onChoose,
	heightClass,
}: {
	heading: string;
	drawer?: boolean;
	noun: string;
	rows: readonly Row[];
	current: number;
	shown: number;
	onChoose: (number: number) => void;
	heightClass: string;
}) {
	const zone = useChurchZone();
	const now = useViewerNow();
	const thisYear = now === null ? undefined : Number(churchDay(new Date(now), zone).slice(0, 4));
	return (
		<>
			<h2 className={cn("text-md font-semibold text-ink", drawer && "lg:sr-only")}>{heading}</h2>
			<ol className={cn("flex flex-col gap-1.5 overflow-y-auto p-0.5", drawer && "lg:gap-0 lg:p-0", heightClass)}>
				{rows.map((r) => {
					const on = r.number === shown;
					return (
						<li key={r.number}>
							<button
								type="button"
								aria-current={on ? "true" : undefined}
								onClick={() => onChoose(r.number)}
								className={cn(
									"flex w-full flex-col items-start gap-0.5 rounded-card px-3 py-2.5 text-left outline-none focus-visible:shadow-[0_0_0_2px_var(--ef-focus)]",
									drawer
										? "px-2 rounded-sm hover:bg-surface-2 aria-[current=true]:bg-surface-2 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus"
										: on
											? "bg-surface-raised shadow-[0_0_0_1.5px_var(--ef-ink)]"
											: "shadow-[0_0_0_1px_var(--ef-line)] hover:bg-surface-raised",
								)}
							>
								<span className="flex w-full items-center justify-between gap-2 text-sm font-semibold text-ink">
									<span className="tabular-nums">
										{noun} {r.number}
									</span>
									{r.number === current ? (
										<span className="rounded-pill bg-green-100 px-2 py-0.5 text-xs font-medium text-ink">Current</span>
									) : null}
								</span>
								<span className="text-sm text-text-2 tabular-nums">
									<time dateTime={r.recordedAt}>{churchTime(r.recordedAt, zone, thisYear)}</time>
								</span>
								{r.detail ? <span className="text-sm text-text-2">{r.detail}</span> : null}
							</button>
						</li>
					);
				})}
			</ol>
		</>
	);
}
