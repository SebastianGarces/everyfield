import { Card, Button, InsightCard, InsightPill, InsightTop, InsightCount } from "@everyfield/ui/controls";
import { Mail01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Icon, useViewerNow } from "@everyfield/ui/foundations";
import { StatusBadge } from "@everyfield/ui/display";
import { counted, countWord } from "@everyfield/contracts/common";
import type { HistoryItem } from "./model.ts";
import { rate, type Summary } from "./summary.ts";
function percent(value: number | null) {
	return value === null ? "N/A" : Math.round(value) + "%";
}
function elapsed(now: number | null, iso: string) {
	if (now === null) return null;
	const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
	return (
		(minutes >= 1440
			? counted(Math.floor(minutes / 1440), "day")
			: minutes >= 60
				? counted(Math.floor(minutes / 60), "hour")
				: counted(minutes, "minute")) + " ago"
	);
}
export function MessageSummary({
	summary,
	onReview,
	busy,
}: {
	summary: Summary;
	onReview: (id: string) => void;
	busy: boolean;
}) {
	const now = useViewerNow();
	const { follow, delta } = summary;
	const metrics = [
		{
			label: "Sent, last 30 days",
			value: summary.messages,
			note: (
				<>
					<span className="block">{counted(summary.sent, "email")}</span>
					<span>Audience · {counted(summary.audience, "person", "people")}</span>
				</>
			),
		},
		{
			label: "Delivered",
			value: percent(summary.delivery),
			note: (
				<StatusBadge status="risk" size="sm">
					{summary.bounced} bounced
				</StatusBadge>
			),
		},
		{
			label: "Opened",
			value: percent(summary.open),
			note: (
				<>
					{delta === null ? (
						"N/A"
					) : (
						<span className="mr-2 inline-flex items-center gap-1 bg-surface-raised px-2 font-medium text-ink shadow-card">
							<span className={delta < 0 ? "text-red-600" : "text-green-700"}>
								{delta > 0 ? "▲" : delta < 0 ? "▼" : ""}
							</span>
							{Math.abs(delta)}%
						</span>
					)}{" "}
					vs prior 30
				</>
			),
		},
		{ label: "Unreachable", value: summary.missing ?? "N/A", note: "people with no email" },
	];
	return (
		<div className={follow ? "grid gap-5 xl:grid-cols-[2fr_1fr]" : "grid"}>
			<Card as="section" aria-label="Message counts" className="grid grid-cols-2 items-center gap-y-5 md:grid-cols-4">
				{metrics.map(({ label, value, note }) => (
					<div
						key={label}
						className="min-w-0 py-0.5 text-[14px] leading-[1.45] text-text-3 even:border-l even:border-line even:pl-4 md:border-l md:border-line md:px-[26px] md:first:border-0 md:first:pl-0 md:even:pl-[26px]"
					>
						{label}
						<div
							className={`num mt-2.5 mb-1 font-display text-[40px] leading-none tracking-[-0.02em] ${label === "Unreachable" ? "text-amber-display" : "text-text"}`}
						>
							{value}
						</div>
						<div className="min-h-8 text-sm leading-4">{note}</div>
					</div>
				))}
			</Card>
			{follow ? (
				<InsightCard
					tone="sky"
					size="sm"
					data-finish="soft"
					className="[--insight-saturation:1] [--on-2:color-mix(in_srgb,var(--ef-ink)_86%,transparent)] [--on-3:color-mix(in_srgb,var(--ef-ink)_80%,transparent)] [--pill-bg:color-mix(in_srgb,var(--color-white)_34%,transparent)] shadow-[0_18px_36px_-24px] shadow-sky-700/45 dark:shadow-black/60"
				>
					<InsightTop>
						<InsightPill icon={Mail01Icon}>Follow-up</InsightPill>
						<InsightCount>Sent {elapsed(now, follow.sentAt)}</InsightCount>
					</InsightTop>
					<div className="mt-3.5 flex items-end gap-4">
						<span className="num text-[48px] leading-[.95]">{follow.unopened}</span>
						<span className="max-w-[210px] text-[14px] text-[var(--on-2)] wrap-anywhere">
							{countWord(follow.unopened, "person", "people")} got {follow.subject || "No subject"} but did not open it
						</span>
					</div>
					<div className="mt-auto pt-4">
						<Button size="sm" variant="primary" disabled={busy} onClick={() => onReview(follow.id)}>
							Review follow-up <Icon icon={ArrowRight01Icon} size={16} />
						</Button>
					</div>
				</InsightCard>
			) : null}
		</div>
	);
}
export function DeliveryBar({ counts }: { counts: NonNullable<HistoryItem["counts"]> }) {
	const { opened, delivered, bounced } = counts;
	return (
		<span className="flex flex-col gap-1 text-sm text-text-3">
			<span className="flex h-2 w-full max-w-[120px] gap-px overflow-hidden rounded-full" aria-hidden="true">
				<span className="bg-green-500" style={{ flexGrow: opened }} />
				<span className="bg-blue-300" style={{ flexGrow: Math.max(0, delivered - opened) }} />
				<span className="bg-red-500" style={{ flexGrow: bounced }} />
			</span>
			{percent(rate(opened, delivered))} opened{bounced ? " · " + bounced + " bounced" : null}
		</span>
	);
}
