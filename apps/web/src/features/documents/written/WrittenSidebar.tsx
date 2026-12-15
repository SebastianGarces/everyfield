"use client";

import { Add01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { lost } from "@everyfield/contracts/common";
import { Button, Card, IntentLink, SearchInput, Skeleton } from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useState } from "react";
import { useLocalRead } from "../../../components/read.tsx";
import { loadMyDocuments, loadWrittenDocuments } from "../fetch.ts";
import { writtenRows, type OwnedView, type SavedRow } from "../model.ts";
import { SECTION } from "./notes.tsx";

type Scope = keyof typeof SECTION;

const KIND_LABEL: Record<OwnedView["kind"], string | null> = {
	native: null,
	core_values: "Core values",
	launch_summary: "Launch summary",
};

export const DOCUMENT_ROW =
	"flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-card bg-surface-raised px-4 py-3 text-left shadow-[0_0_0_1px_var(--ef-line)] transition-shadow duration-150 hover:bg-surface focus-visible:shadow-[0_0_0_2px_var(--ef-ink),0_0_0_5px_color-mix(in_srgb,var(--ef-focus)_28%,transparent)] focus-visible:outline-none disabled:opacity-60";

export function WrittenSidebar({ scope, saved, canCreate }: { scope: Scope; saved: SavedRow; canCreate: boolean }) {
	const listed = useLocalRead(neighbors, { failed: () => lost }, scope);
	const [query, setQuery] = useState("");
	const result = listed.value;
	const docs = result?.status === "ok" ? result.value : undefined;
	const filtered = docs && writtenRows(docs, saved, query);
	return (
		<aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
			<Card
				size="sm"
				className="gap-3 px-3.5 pt-[18px] lg:h-[calc(100dvh-114px)] lg:overflow-y-auto lg:[scrollbar-gutter:stable]"
			>
				<div className="flex flex-wrap items-center justify-between gap-2 px-1">
					<h2 className="font-title text-title-sm text-ink">Documents</h2>
					{canCreate ? (
						<Button asChild size="sm" variant="primary">
							<IntentLink href="/documents/written/new">
								<Icon icon={Add01Icon} size={16} />
								New document
							</IntentLink>
						</Button>
					) : null}
				</div>
				<SearchInput
					aria-label="Documents"
					placeholder="Title"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				{filtered ? (
					<div className="flex max-h-48 flex-col gap-3 overflow-auto p-1 lg:gap-4 lg:-mx-1 lg:py-0 lg:max-h-none lg:shrink-0 lg:overflow-visible">
						<p
							className="flex items-center rounded-card bg-surface-2 px-3 py-3 text-xs font-semibold lg:min-h-12 text-text-3"
							role="status"
						>
							{SECTION[scope]} · {filtered.length}
						</p>
						<DocumentRows documents={filtered} active={saved.id ?? undefined} sidebar />
					</div>
				) : result ? (
					<Button variant="secondary" onClick={listed.retry}>
						Try again
					</Button>
				) : (
					<Skeleton className="h-14" />
				)}
			</Card>
		</aside>
	);
}

async function neighbors(scope: Scope) {
	if (scope === "account") return loadMyDocuments();
	const result = await loadWrittenDocuments();
	return result.status === "ok" ? { status: "ok" as const, value: result.value.documents } : result;
}

export function DocumentRows({
	documents,
	active,
	sidebar,
}: {
	documents: OwnedView[];
	active?: string;
	sidebar?: boolean;
}) {
	return (
		<ul className={cn("flex flex-col", !sidebar && "gap-2")}>
			{documents.map((document) => {
				const label = KIND_LABEL[document.kind];
				return (
					<li key={document.id}>
						<IntentLink
							href={`/documents/written/${document.id}`}
							aria-current={active === document.id ? "page" : undefined}
							className={cn(
								DOCUMENT_ROW,
								sidebar && "bg-transparent px-3 py-2.5 shadow-none lg:min-h-20 lg:text-[15px] lg:leading-[1.3]",
								active === document.id && "bg-surface-raised ring-1 ring-inset ring-line-2 shadow-raised",
							)}
						>
							<span className="min-w-0 font-medium text-ink wrap-anywhere">{document.title}</span>
							<span className="flex items-center gap-2">
								{label ? <Tag tone={document.kind === "core_values" ? "green" : undefined}>{label}</Tag> : null}
								<Icon icon={ArrowRight01Icon} size={18} className="text-text-3" />
							</span>
						</IntentLink>
					</li>
				);
			})}
		</ul>
	);
}
