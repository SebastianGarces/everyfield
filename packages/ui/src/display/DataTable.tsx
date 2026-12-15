"use client";

import { ArrowLeft01Icon, ArrowRight01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import type { CSSProperties, ReactNode } from "react";
import { Button, Checkbox, EmptyState, Skeleton, StatePanel } from "../controls";
import { cn, Icon, type IconSvgElement } from "../foundations";
import type { Loadable } from "./values";

export type EmptyCopy = { icon?: IconSvgElement; title: string; text?: ReactNode; action?: ReactNode };

export function LoadableView<T>({
	state,
	isEmpty,
	empty,
	skeleton,
	loadingLabel = "Loading",
	children,
}: {
	state: Loadable<T>;
	isEmpty?: (data: T) => boolean;
	empty: EmptyCopy;
	skeleton: ReactNode;
	loadingLabel?: string;
	children: (data: T) => ReactNode;
}) {
	if (state.status === "loading") {
		return (
			<div aria-busy="true">
				<span className="sr-only" role="status">
					{loadingLabel}
				</span>
				{skeleton}
			</div>
		);
	}
	if (state.status === "error") {
		return (
			<StatePanel
				tone="error"
				title={state.title ?? "This did not load"}
				icon={state.icon}
				headingLevel="h3"
				meta={state.meta}
				actions={
					state.onRetry ? (
						<Button variant="secondary" size="sm" onClick={state.onRetry}>
							Try again
						</Button>
					) : undefined
				}
			>
				{state.text ?? "Nothing was changed. Try again in a moment."}
			</StatePanel>
		);
	}
	if (isEmpty?.(state.data)) {
		return (
			<EmptyState icon={empty.icon ?? Search01Icon} title={empty.title} action={empty.action}>
				{empty.text}
			</EmptyState>
		);
	}
	return <>{children(state.data)}</>;
}

export type Column<Row> = {
	key: string;
	header: ReactNode;
	cell: (row: Row) => ReactNode;
	align?: "left" | "right";
	numeric?: boolean;
	width?: string;
	srOnlyHeader?: boolean;
	hideBelow?: "app-sm";
};

export type Selection = { selected: ReadonlySet<string>; onChange: (next: Set<string>) => void };

export function DataTable<Row>({
	caption,
	captionHidden = true,
	columns,
	state,
	rowId,
	rowLabel,
	selection,
	highlight,
	empty,
	skeletonRows = 3,
	minWidth = 720,
	fitBelow,
	className,
}: {
	caption: string;
	captionHidden?: boolean;
	columns: Column<Row>[];
	state: Loadable<Row[]>;
	rowId: (row: Row) => string;
	rowLabel: (row: Row) => string;
	selection?: Selection;
	highlight?: string | null;
	empty: EmptyCopy;
	skeletonRows?: number;
	minWidth?: number;
	fitBelow?: "app-sm";
	className?: string;
}) {
	const compactColumns = columns.filter((column) => !column.hideBelow);
	const first = selection ? undefined : compactColumns[0];
	const last = compactColumns.at(-1);
	const widthProps: { className: string; style: CSSProperties } = fitBelow
		? {
				className: "app-sm:min-w-(--table-min-width)",
				style: { "--table-min-width": `${minWidth}px` } as CSSProperties,
			}
		: { className: "", style: { minWidth } };
	return (
		<LoadableView
			state={state}
			isEmpty={(rows) => rows.length === 0}
			empty={empty}
			loadingLabel={`Loading ${caption.toLowerCase()}`}
			skeleton={<TableSkeleton rows={skeletonRows} />}
		>
			{(rows) => (
				<div
					role="region"
					aria-label={caption}
					tabIndex={0}
					data-focus-inset=""
					className={cn("relative -mx-1 overflow-x-auto rounded-card px-1", className)}
				>
					<table
						className={cn("w-full border-separate border-spacing-0", widthProps.className)}
						style={widthProps.style}
					>
						<caption className={captionHidden ? "sr-only" : "pb-3 text-left font-medium text-ink"}>{caption}</caption>
						<thead>
							<tr>
								{selection ? (
									<th scope="col" className={cn(TH, "w-9")}>
										<SelectAll rows={rows} rowId={rowId} selection={selection} caption={caption} />
									</th>
								) : null}
								{columns.map((c) => (
									<th
										key={c.key}
										scope="col"
										style={{ width: c.width }}
										className={cn(
											TH,
											c === first && "max-app-sm:rounded-tl-card",
											c === last && "max-app-sm:rounded-tr-card",
											c.align === "right" && "text-right",
											c.hideBelow && HIDE_BELOW[c.hideBelow],
										)}
									>
										{c.srOnlyHeader ? <span className="sr-only">{c.header}</span> : c.header}
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => {
								const id = rowId(row);
								const checked = selection?.selected.has(id) ?? false;
								return (
									<tr
										key={id}
										data-highlight={id === highlight || checked ? "true" : undefined}
										aria-selected={selection ? checked : undefined}
										className="group/row data-[highlight=true]:*:bg-amber-50"
									>
										{selection ? (
											<td className={cn(TD, "w-9")}>
												<Checkbox
													aria-label={rowLabel(row)}
													checked={checked}
													onCheckedChange={(on) => {
														const next = new Set(selection.selected);
														if (on === true) next.add(id);
														else next.delete(id);
														selection.onChange(next);
													}}
												/>
											</td>
										) : null}
										{columns.map((c) => (
											<td
												key={c.key}
												className={cn(
													TD,
													c === first && "max-app-sm:rounded-l-card",
													c === last && "max-app-sm:rounded-r-card",
													c.align === "right" && "text-right",
													c.numeric && "text-lg tabular-nums",
													c.hideBelow && HIDE_BELOW[c.hideBelow],
												)}
											>
												{c.cell(row)}
											</td>
										))}
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			)}
		</LoadableView>
	);
}

const HIDE_BELOW = { "app-sm": "max-app-sm:hidden" } as const;
const TH = "border-b border-line px-3.5 pb-3 text-left text-sm font-normal whitespace-nowrap text-text-3";
const TD = "border-b border-line p-3.5 align-middle group-last/row:border-b-0";

function SelectAll<Row>({
	rows,
	rowId,
	selection,
	caption,
}: {
	rows: Row[];
	rowId: (row: Row) => string;
	selection: Selection;
	caption: string;
}) {
	const ids = rows.map(rowId);
	const count = ids.filter((id) => selection.selected.has(id)).length;
	const state = count === 0 ? false : count === ids.length ? true : "indeterminate";
	return (
		<Checkbox
			aria-label={`Select all ${caption.toLowerCase()} on this page`}
			checked={state}
			onCheckedChange={() => {
				const next = new Set(selection.selected);
				for (const id of ids) {
					if (state === true) next.delete(id);
					else next.add(id);
				}
				selection.onChange(next);
			}}
		/>
	);
}

export function TableSkeleton({ rows = 3 }: { rows?: number }) {
	return (
		<div className="flex flex-col">
			<Skeleton width="40%" height={12} className="mb-4" />
			{Array.from({ length: rows }, (_, i) => (
				<div key={i} className="flex items-center gap-3 border-t border-line py-3.5">
					<Skeleton shape="circle" width={32} height={32} />
					<div className="flex flex-1 flex-col gap-2">
						<Skeleton width={i % 2 ? "38%" : "52%"} />
						<Skeleton width="24%" height={12} />
					</div>
					<Skeleton width={64} />
				</div>
			))}
		</div>
	);
}

function pageItems(current: number, total: number): (number | "gap")[] {
	if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
	const near = new Set([1, total, current - 1, current, current + 1]);
	if (current <= 3) [2, 3].forEach((p) => near.add(p));
	if (current >= total - 2) [total - 2, total - 1].forEach((p) => near.add(p));
	const pages = [...near].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
	const out: (number | "gap")[] = [];
	pages.forEach((p, i) => {
		const previous = pages[i - 1];
		if (previous !== undefined && p - previous > 1) out.push("gap");
		out.push(p);
	});
	return out;
}

export function Pagination({
	page,
	pageCount,
	onPageChange,
	label = "Pages",
	className,
}: {
	page: number;
	pageCount: number;
	onPageChange: (page: number) => void;
	label?: string;
	className?: string;
}) {
	if (pageCount <= 1) return null;
	const base =
		"grid size-10 place-items-center rounded-md font-medium text-ink-2 transition-colors hover:bg-surface-2 disabled:opacity-40 disabled:hover:bg-transparent";
	return (
		<nav aria-label={label} className={cn("flex items-center gap-1.5", className)}>
			<button
				type="button"
				aria-label="Previous page"
				disabled={page <= 1}
				onClick={() => onPageChange(page - 1)}
				className={cn(base, "shadow-control")}
			>
				<Icon icon={ArrowLeft01Icon} size={16} />
			</button>
			{pageItems(page, pageCount).map((p, i) =>
				p === "gap" ? (
					<span key={`gap${i}`} aria-hidden="true" className="w-6 text-center text-text-3 max-app-sm:hidden">
						…
					</span>
				) : (
					<button
						key={p}
						type="button"
						aria-label={`Page ${p}`}
						aria-current={p === page ? "page" : undefined}
						onClick={() => onPageChange(p)}
						className={cn(
							base,
							"tabular-nums max-app-sm:[&:not([aria-current])]:hidden",
							p === page && "bg-ink text-on-ink",
						)}
					>
						{p}
					</button>
				),
			)}
			<button
				type="button"
				aria-label="Next page"
				disabled={page >= pageCount}
				onClick={() => onPageChange(page + 1)}
				className={cn(base, "shadow-control")}
			>
				<Icon icon={ArrowRight01Icon} size={16} />
			</button>
		</nav>
	);
}
