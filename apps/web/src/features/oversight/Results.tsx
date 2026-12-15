import { RULE_IDS, type IntelligenceGroup } from "@everyfield/contracts/oversight";
import { Card, Dialog, DialogContent, DialogHeader, DialogBody, CardIcon } from "@everyfield/ui/controls";
import { Icon, cn } from "@everyfield/ui/foundations";
import { ArrowUpRight01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useState } from "react";
import type { totals } from "./report.ts";
import { labelOf, concernLenses } from "./model.ts";

function lenses(group: IntelligenceGroup) {
	const shared = group.rows.filter((r) => r.status === "shared");
	const released = shared.flatMap((r) =>
		r.assessment.status === "released" ? [{ ...r, assessment: r.assessment }] : [],
	);
	return [
		...(["concerns", "strengths"] as const).map((key) => ({
			label: key === "concerns" ? "Concerns" : "Strengths",
			rows: released.map((r) => ({
				plantId: r.plantId,
				name: r.name,
				value: key === "concerns" ? (concernLenses(r.assessment) ?? "0") : String(r.assessment.strengths.length),
			})),
		})),
		...RULE_IDS.map((id) => ({
			label: { "NIR-03": "Launch", "NIR-04": "Follow-ups", "NIR-05": "Growth", "NIR-06": "Training" }[id],
			rows: shared
				.filter((r) => r.results[id] !== "unknown")
				.map((r) => ({ plantId: r.plantId, name: r.name, value: labelOf(id, r.results[id]).label })),
		})),
		{ label: "Findings", rows: shared.map((r) => ({ plantId: r.plantId, name: r.name, value: "Shared" })) },
	];
}

export function Results({
	group,
	data,
	id,
}: {
	group: IntelligenceGroup;
	data: ReturnType<typeof totals>;
	id: string;
}) {
	const [opened, setOpened] = useState<string | null>(null);
	const tiles = lenses(group);
	const active = tiles.find((t) => t.label === opened);
	const max = Math.max(1, ...data.phases.map((p) => p.count));
	return (
		<div>
			<h2 id={id} className="mb-3 font-title text-title-md leading-[1.2] text-ink">
				{group.label}
			</h2>
			<div className="mb-5 grid gap-5 app-sm:grid-cols-2 app-lg:grid-cols-4">
				{tiles.map(({ label, rows }) => (
					<Card variant="raised" key={label} className="min-h-[165px] p-[18px] app-lg:nth-[-n+4]:min-h-[174px]">
						<div className="flex items-center gap-2.5">
							<CardIcon icon={UserGroupIcon} tone="green" size={36} />
							<h3 className="font-semibold">{label}</h3>
						</div>
						<p className="mt-3 text-sm text-text-2">
							Evidence · {rows.length} of {group.rows.length}
						</p>
						<div className="mt-auto flex items-center justify-between">
							<div className="flex gap-1">
								{[0, 1, 2, 3].map((i) => (
									<span key={i} className="h-1.5 w-[22px] rounded-pill bg-surface-2">
										<span
											className="block h-full rounded-pill bg-green-500"
											style={{ width: Math.max(0, Math.min(1, (4 * rows.length) / group.rows.length - i)) * 100 + "%" }}
										/>
									</span>
								))}
							</div>
							<button
								type="button"
								aria-label={label}
								disabled={!rows.length}
								onClick={() => setOpened(label)}
								className="flex size-8 cursor-pointer items-center justify-center rounded-pill bg-surface-2 hover:bg-hover disabled:cursor-default disabled:opacity-50"
							>
								<Icon icon={ArrowUpRight01Icon} size={16} />
							</button>
						</div>
					</Card>
				))}
			</div>
			{active ? (
				<Dialog
					open
					onOpenChange={(open) => {
						if (!open) setOpened(null);
					}}
				>
					<DialogContent>
						<DialogHeader title={active.label} description={group.label} />
						<DialogBody>
							{active.rows.map((r) => (
								<Link
									key={r.plantId}
									className="flex flex-wrap justify-between gap-2 border-t border-line py-3 hover:underline"
									href={`/network/plants/${r.plantId}`}
								>
									{r.name}
									<span>{r.value}</span>
								</Link>
							))}
						</DialogBody>
					</DialogContent>
				</Dialog>
			) : null}
			<div className="grid gap-5 app-lg:grid-cols-2">
				<Card>
					<h3 className="font-title text-title-md leading-[1.2]">Phase pipeline</h3>
					<div className="mt-[52px] grid grid-cols-4 gap-2 text-center text-xs app-sm:grid-cols-7">
						{data.phases.map((p) => (
							<div key={p.name}>
								<div className="mb-2 flex h-[120px] items-end justify-center">
									<span
										className={cn("w-full rounded-card py-1 font-semibold", p.count > 0 && "bg-violet-300 text-ink")}
										style={{ height: p.count ? Math.max(26, (120 * p.count) / max) : undefined }}
									>
										{p.count}
									</span>
								</div>
								{p.name}
							</div>
						))}
					</div>
				</Card>
				<Card>
					<h3 className="font-title text-title-md leading-[1.2]">Launches in the next 12 months</h3>
					<div className="mt-[52px] grid grid-cols-6 gap-1 text-center text-xs app-md:grid-cols-12">
						{data.months.map((m) => (
							<div key={m.month}>
								{m.label}
								<span
									className={cn(
										"mt-2 flex h-16 items-center justify-center rounded-card bg-surface-2 font-semibold",
										m.count > 0 && "bg-green-100 text-ink",
									)}
								>
									{m.count}
								</span>
							</div>
						))}
					</div>
				</Card>
			</div>
		</div>
	);
}
