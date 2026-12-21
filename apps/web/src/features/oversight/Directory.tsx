"use client";

import { DirectoryHeading } from "./Headers.tsx";
import { counted, countWord } from "@everyfield/contracts/common";
import type { BulkPlant } from "@everyfield/contracts/oversight";
import { SearchInput, CardIcon, IntentLink } from "@everyfield/ui/controls";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useState, type ReactNode } from "react";
import { ChurchIcon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Tag, StatusBadge } from "@everyfield/ui/display";
import {
	HEALTH,
	HOME_HEADING,
	type OrganizationKind,
	leadLabel,
	locality,
	regionText,
	pathText,
	phaseLabel,
	provenanceLabel,
	directoryAreas,
	visiblePlants,
} from "./model.ts";

export function Directory({ plants, kind }: { plants: readonly BulkPlant[]; kind: OrganizationKind }) {
	const caption = HOME_HEADING[kind];
	const [search, setSearch] = useState("");
	const [area, setArea] = useState<string | null>(null);
	const visible = visiblePlants(plants, search, area);
	const areas = directoryAreas(plants);
	const chip = (name: string | null, count: number) => (
		<button
			type="button"
			key={name ?? ""}
			aria-pressed={area === name}
			onClick={() => setArea(name)}
			className={cn(
				"inline-flex min-h-9 items-center gap-2 rounded-pill border px-3 text-md",
				area === name ? "border-ink bg-ink text-surface" : "border-line-2 text-ink-2 hover:bg-hover",
			)}
		>
			{name ?? "All"} <span className="num font-semibold">{count}</span>
		</button>
	);
	return (
		<>
			<div className="flex flex-wrap items-start justify-between gap-4 max-app-sm:gap-2">
				<div className="min-w-60 flex-1">
					<DirectoryHeading kind={kind} />
					<p className="mt-1 text-md text-text-2">
						In order of launch date, earliest first. Church plants without a launch date appear last. Select a church
						plant to see what it shares with you.
					</p>
				</div>
				<div className="w-[260px] shrink-0 max-w-full max-app-sm:w-full">
					<SearchInput
						boxClassName="h-10"
						aria-label="Search church plants"
						placeholder="Search church plants"
						onChange={(event) => setSearch(event.target.value)}
					/>
				</div>
			</div>
			<div className="mt-5 flex flex-wrap items-center gap-2 max-app-sm:mt-3" role="group" aria-label="Area">
				<span className="mr-1 text-md text-text-2">Area</span>
				{chip(null, plants.length)}
				{areas.map(([name, count]) => chip(name, count))}
			</div>
			<p role="status" className={visible.length ? "sr-only" : "py-5 text-text-2"}>
				{caption} · {visible.length}
			</p>
			<PlantList plants={visible} caption={caption} />
			<div className="pb-6 app-lg:pt-3">
				<SharingTotal plants={visible} />
			</div>
		</>
	);
}
function PlantRow({ plant }: { plant: BulkPlant }) {
	const place = locality(plant);
	const region = regionText(plant);
	const health = HEALTH[plant.health];
	const path = pathText(plant.path);
	return (
		<li className="border-t border-line first:border-t-0" data-health={plant.health}>
			<IntentLink
				href={`/network/plants/${plant.plantId}`}
				data-focus-inset=""
				className="-mx-2 grid grid-cols-[minmax(0,2.8fr)_1.4fr_1fr_1.1fr_1.1fr_auto] items-center gap-x-4 gap-y-2 rounded-md px-2 py-3 transition-colors hover:bg-hover max-app-lg:grid-cols-[minmax(0,1fr)_auto]"
			>
				<span className="flex min-w-0 items-center gap-3.5 max-app-lg:col-start-1">
					<CardIcon icon={ChurchIcon} tone="green" size={36} />
					<span className="min-w-0 wrap-anywhere">
						<span className="block text-[15px] font-medium text-ink">{plant.name}</span>
						<span className="mt-0.5 block text-md text-text-3">
							{place ? `${place} · ` : ""}
							{plant.leadPlanter ? `Lead planter ${plant.leadPlanter}` : leadLabel(plant)} · {provenanceLabel(plant)}
						</span>
						{region ? <span className="mt-0.5 block text-sm text-text-3">{region}</span> : null}
					</span>
				</span>
				<Field label="Phase">
					<Tag>{phaseLabel(plant.phase)}</Tag>
				</Field>
				<Field label="Core group">
					<span className="tabular-nums">
						{plant.people.status === "shared"
							? plant.people.counts.core_group
							: { empty: "Empty", withheld: "Not shared", unavailable: "Unavailable" }[plant.people.status]}
					</span>
				</Field>
				<Field label={path.label}>
					<span className="min-w-0 wrap-anywhere" data-path={plant.path.kind}>
						<span className={cn("block", path.set ? "text-ink" : "text-text-3")}>{path.value}</span>
						{path.detail ? <span className="block text-sm text-text-3">{path.detail}</span> : null}
					</span>
				</Field>
				<Field label="Status">
					<span className="flex flex-col items-start gap-1">
						<StatusBadge status={health.status} size="sm">
							{health.label}
						</StatusBadge>
						<span className="text-sm text-text-2">
							{plant.assessment.status === "released"
								? counted(plant.assessment.concernCount, "visible concern")
								: plant.assessment.status === "withheld"
									? "Findings not shared"
									: "No findings released"}
						</span>
					</span>
				</Field>
				<Icon
					icon={ArrowRight01Icon}
					size={16}
					className="text-text-3 max-app-lg:col-start-2 max-app-lg:row-start-1 max-app-lg:self-center"
				/>
			</IntentLink>
		</li>
	);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<span className="flex min-w-0 items-center gap-2 text-md max-app-lg:col-span-2 max-app-lg:pl-[50px]">
			<span className="text-text-3 app-lg:sr-only">{label}:</span>
			{children}
		</span>
	);
}

export function SharingTotal({ plants }: { plants: readonly BulkPlant[] }) {
	const shared = plants.filter((p) => p.assessment.status !== "withheld").length;
	return (
		<p className="text-md text-text-2">
			{shared} of {counted(plants.length, "church plant")} {countWord(shared, "shares", "share")} findings with you.
		</p>
	);
}

export function PlantList({ plants, caption }: { plants: readonly BulkPlant[]; caption: string }) {
	return (
		<div>
			<div
				aria-hidden="true"
				className="grid grid-cols-[minmax(0,2.8fr)_1.4fr_1fr_1.1fr_1.1fr_auto] gap-x-4 border-b border-line pt-1 pb-3 text-sm text-text-3 max-app-lg:hidden"
			>
				<span>Church plant</span>
				<span>Phase</span>
				<span>Core group</span>
				<span>{plants.some((p) => p.path.kind === "milestone") ? "Launch or milestone" : "Launch"}</span>
				<span>Status and findings</span>

				<span className="w-4" />
			</div>
			<ul className="pb-5" aria-label={caption}>
				{plants.map((p) => (
					<PlantRow key={p.plantId} plant={p} />
				))}
			</ul>
		</div>
	);
}
