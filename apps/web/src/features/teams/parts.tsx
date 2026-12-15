"use client";

import type { TeamsView } from "./server.ts";
import { ArrowRight01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { CardIcon, IntentLink } from "@everyfield/ui/controls";
import { Avatar, StatusBadge } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { ICONS, iconKey, teamBadge, type ListedTeam, type Team } from "./model.ts";

const defaults = new Map<string, (typeof ICONS)[keyof typeof ICONS]>([
	["worship", ICONS.music],
	["hospitality", ICONS.welcome],
	["kids", ICONS.children],
] as const);

export function TeamIcon({
	team,
	size = 44,
}: {
	team: Pick<Team, "icon" | "templateKey" | "name">;
	size?: 36 | 44 | 48 | 64;
}) {
	const i =
		(!team.icon && !team.templateKey && size !== 36 ? defaults.get(team.name.toLowerCase()) : undefined) ??
		ICONS[iconKey(team)];
	return (
		<CardIcon
			icon={i.icon}
			tone={i.tone}
			size={size === 36 ? 36 : 44}
			className={cn(size === 48 && "size-12 [&_svg]:size-[22px]", size === 64 && "size-16 rounded-card [&_svg]:size-7")}
		/>
	);
}

export function TeamBadge({ team, size }: { team: Pick<Team, "archived" | "state">; size?: "sm" | "md" }) {
	const b = teamBadge(team);
	return (
		<StatusBadge className="leading-[1.45]" status={b.status} size={size}>
			{b.label}
		</StatusBadge>
	);
}

export function LeaderLine({ name, className }: { name: string | null; className?: string }) {
	return (
		<p className={cn("flex min-w-0 items-center gap-2 text-sm", className)}>
			{name ? (
				<>
					<Avatar name={name} size="xs" decorative />
					<span className="truncate text-text-2">
						<span className="sr-only">Leader: </span>
						{name}
					</span>
				</>
			) : (
				<>
					<Avatar name="" size="xs" decorative className="bg-transparent shadow-[inset_0_0_0_1.5px_var(--ef-line-2)]">
						<Icon icon={UserAdd01Icon} size={16} className="text-text-3" />
					</Avatar>
					<span className="font-medium text-magenta-600">Leader needed</span>
				</>
			)}
		</p>
	);
}

export function percent(rate: number | null) {
	return rate === null ? "N/A" : Math.round(rate * 100) + "%";
}

export function Ring({
	label,
	value,
	rate,
	colour,
	detail,
}: {
	label: string;
	value: string;
	rate: number | null;
	colour: string;
	detail?: string;
}) {
	return (
		<div className={cn("flex items-center text-text-2", detail !== undefined ? "gap-4" : "gap-2 py-3.5 text-sm")}>
			<span className="relative flex-none">
				<svg
					aria-hidden="true"
					viewBox="0 0 40 40"
					className={cn("size-9 -rotate-90 shrink-0", colour)}
					fill="none"
					strokeWidth={detail !== undefined ? 3.5 : 6}
				>
					<circle cx="20" cy="20" r="17" stroke="currentColor" className="text-surface-2" />
					<circle
						cx="20"
						cy="20"
						r="17"
						stroke="currentColor"
						pathLength="100"
						strokeDasharray={(rate ?? 0) * 100 + " 100"}
					/>
				</svg>
				{detail !== undefined ? (
					<span className="absolute inset-0 grid place-items-center text-sm font-medium text-ink">{value}</span>
				) : null}
			</span>
			{detail !== undefined ? (
				<div className="min-w-0 wrap-anywhere">
					<p className="font-medium text-ink">{label}</p>
					{detail ? <p className="text-sm text-text-3">{detail}</p> : null}
				</div>
			) : (
				<>
					{label}
					<span className="ml-auto font-title text-title-sm text-ink">{value}</span>
				</>
			)}
		</div>
	);
}

export function Track({ rate }: { rate: number | null }) {
	return (
		<span
			aria-hidden="true"
			className="block h-2.5 overflow-hidden rounded-pill bg-surface-raised shadow-[inset_0_0_0_1px_var(--ef-line)]"
		>
			<span className="hatch block h-full [--hatch:var(--ef-green-500)]" style={{ width: percent(rate ?? 0) }} />
		</span>
	);
}

export function MinistryCard({ team, health }: { team: ListedTeam; health?: TeamsView["health"][number] }) {
	const total = health ? health.openSlots + health.filledSlots : null;
	return (
		<IntentLink
			href={`/ministries/${team.id}`}
			className="group flex w-full flex-col rounded-card border border-[var(--ef-card-edge)] bg-surface px-[22px] py-5 shadow-card transition-shadow duration-150 hover:shadow-raised focus-visible:shadow-[0_0_0_2px_var(--ef-ink)] focus-visible:outline-none"
		>
			<span className="order-2 mt-4 flex items-center gap-1.5">
				<span className="min-w-0 font-title text-title-sm leading-[1.2] tracking-[-0.02em] wrap-anywhere text-ink">
					{team.name}
				</span>
				<Icon
					icon={ArrowRight01Icon}
					size={16}
					className="flex-none text-text-3 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
				/>
			</span>
			<span className="order-1 flex items-center justify-between gap-3">
				<TeamIcon team={team} size={48} />
				<TeamBadge team={team} size="sm" />
			</span>
			<LeaderLine name={team.leaderName} className="order-3 mt-2 mb-4 [&_svg]:hidden" />
			<span className="sr-only">Serving {team.people}</span>
			<span className="order-4 grid gap-2 text-sm leading-[1.45] text-text-2">
				<span className="flex justify-between">
					Roles
					<b className="font-semibold text-ink">
						{team.activeCount}
						{total !== null && " of " + total}
					</b>
				</span>
				<Track rate={total ? team.activeCount / total : null} />
				<span className="mt-1 flex justify-between">
					Training<b className="font-semibold text-ink">{percent(health?.trainingRate ?? null)}</b>
				</span>
				{health && health.trainingRate !== null ? <Track rate={health.trainingRate} /> : null}
			</span>
		</IntentLink>
	);
}
