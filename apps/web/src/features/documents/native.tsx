"use client";

import { Add01Icon, ArrowRight01Icon, Copy01Icon, File02Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	Dialog,
	DialogBody,
	DialogContent,
	DialogFooter,
	DialogHeader,
	EmptyState,
	InlineAlert,
	IntentLink,
	Skeleton,
	SearchInput,
} from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Await, createRead, useLocalRead, useRead } from "../../components/read.tsx";
import { copyToChurch } from "./actions.ts";
import type { DocumentOutcome } from "./outcome.ts";
import { loadCopySources, loadMyDocuments, loadWrittenDocuments } from "./fetch.ts";
import { documentProblem, type CopySource, type OwnedView } from "./model.ts";
import { ONLY_YOU, SECTION } from "./written/notes.tsx";
import { loadProblem } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { lost } from "@everyfield/contracts/common";

type Scope = "church" | "account";

const KIND_LABEL: Record<OwnedView["kind"], string | null> = {
	native: null,
	core_values: "Core values",
	launch_summary: "Launch summary",
};

const ROW =
	"flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-md bg-surface-raised px-4 py-3 text-left shadow-[0_0_0_1px_var(--ef-line)] transition-shadow duration-150 hover:bg-surface focus-visible:shadow-[0_0_0_2px_var(--ef-ink),0_0_0_5px_color-mix(in_srgb,var(--ef-focus)_28%,transparent)] focus-visible:outline-none disabled:opacity-60";

const writtenDocuments = createRead(() => loadWrittenDocuments(), {
	failed: (): DocumentOutcome<{ documents: OwnedView[]; evidence: string | null }> | ReadFailure => lost,
});

const copySources = createRead(() => loadCopySources(), {
	failed: (): DocumentOutcome<CopySource[]> | ReadFailure => lost,
});

export function WrittenLink({ written }: { written: Scope }) {
	const listed = useRead(writtenDocuments);
	const result = listed.value;
	return (
		<Button variant="secondary" asChild>
			<a href="#written-heading" data-scroll="instant">
				<Icon icon={File02Icon} size={18} />
				{SECTION[written]}
				{result?.status === "ok" ? (
					<span className="bg-surface-raised px-1.5 text-xs tabular-nums">{result.value.documents.length}</span>
				) : null}
			</a>
		</Button>
	);
}

export function WrittenSidebar({
	scope,
	active,
	canCreate,
}: {
	scope: Scope;
	active: string | undefined;
	canCreate: boolean;
}) {
	const listed = useLocalRead(neighbors, { failed: () => lost }, scope);
	const [query, setQuery] = useState("");
	const result = listed.value;
	const docs = result?.status === "ok" ? result.value : undefined;
	const filtered = docs?.filter((d) => d.title.toLowerCase().includes(query.trim().toLowerCase()));
	return (
		<aside className="min-w-0 lg:sticky lg:top-24 lg:mt-14 lg:self-start">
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
					boxClassName="lg:h-[22px]"
					placeholder="Title"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				{filtered ? (
					<div className="flex max-h-48 flex-col gap-3 overflow-auto p-1 lg:gap-[46px] lg:-mx-1 lg:py-0 lg:max-h-none lg:shrink-0 lg:overflow-visible">
						<p className="bg-surface-2 px-3 py-3 text-xs lg:min-h-[42px] font-medium text-text-3" role="status">
							{SECTION[scope]} · {filtered.length}
						</p>
						<DocumentRows documents={filtered} active={active} sidebar />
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

function DocumentRows({ documents, active, sidebar }: { documents: OwnedView[]; active?: string; sidebar?: boolean }) {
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
								ROW,
								sidebar &&
									"min-h-16 bg-transparent px-3 py-2.5 shadow-none lg:min-h-20 lg:text-[15px] lg:leading-[1.3]",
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

export function MyDocuments({ initial }: { initial: DocumentOutcome<OwnedView[]> }) {
	const listed = useLocalRead(loadMyDocuments, {
		initial,
		fresh: Infinity,
		failed: (): DocumentOutcome<OwnedView[]> | ReadFailure => lost,
	});
	const result = listed.value;
	if (!result || (result.status === "ok" && result.value.length === 0)) return null;
	return (
		<section aria-labelledby="mine-heading" className="mb-8 flex flex-col gap-4">
			<div>
				<h2 id="mine-heading" className="font-title text-title-sm tracking-[-0.02em] text-ink">
					{SECTION.account}
				</h2>
				<p className="mt-1 text-sm text-text-2 text-pretty">
					{ONLY_YOU} Your team doesn’t see them unless you copy one into this church.
				</p>
			</div>
			{result.status === "ok" ? (
				<DocumentRows documents={result.value} />
			) : (
				<Card>
					<EmptyState
						icon={File02Icon}
						title="Your documents did not load"
						headingLevel="h3"
						action={
							<Button variant="secondary" onClick={listed.retry}>
								Try again
							</Button>
						}
					>
						{loadProblem(result, "This is a loading problem. Nothing was changed.")}
					</EmptyState>
				</Card>
			)}
		</section>
	);
}

export function NativeDocuments({
	written,
	canEdit,
	note,
	className = "mt-8",
}: {
	written: Scope;
	canEdit: boolean;
	note?: string;
	className?: string;
}) {
	const listed = useRead(writtenDocuments);
	const [copyOpen, setCopyOpen] = useState(false);
	const evidenceLabel = written === "church" ? "Core values for your church" : "Your core values";

	const newDocument = canEdit ? (
		<Button asChild variant="secondary">
			<IntentLink href="/documents/written/new">
				<Icon icon={Add01Icon} size={18} />
				New document
			</IntentLink>
		</Button>
	) : null;

	return (
		<section aria-labelledby="written-heading" className={cn(className, "flex flex-col gap-4")}>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<h2 id="written-heading" className="scroll-mt-24 font-title text-title-sm tracking-[-0.02em] text-ink">
						{SECTION[written]}
					</h2>
					{note ? <p className="mt-1 text-sm text-text-2 text-pretty">{note}</p> : null}
				</div>
				<div className="flex flex-wrap gap-2">
					{written === "church" && canEdit ? (
						<Button
							variant="secondary"
							icon={Copy01Icon}
							onClick={() => {
								copySources.prefetch();
								setCopyOpen(true);
							}}
						>
							Use for this church
						</Button>
					) : null}
					{newDocument}
				</div>
			</div>
			<Await
				state={listed}
				fallback={
					<div aria-busy="true" className="flex flex-col gap-2">
						<span className="sr-only" role="status">
							Loading written documents
						</span>
						<Skeleton className="h-14 w-full rounded-md" />
						<Skeleton className="h-14 w-full rounded-md" />
					</div>
				}
			>
				{(result) =>
					result.status !== "ok" ? (
						<Card>
							<EmptyState
								icon={File02Icon}
								title="Written documents did not load"
								headingLevel="h3"
								action={
									<Button variant="secondary" onClick={listed.retry}>
										Try again
									</Button>
								}
							>
								{loadProblem(result, "This is a loading problem. Nothing was changed.")}
							</EmptyState>
						</Card>
					) : (
						<div className="flex min-w-0 flex-col gap-4">
							{result.value.evidence ? (
								<div className="rounded-md bg-surface-raised px-4 py-3 shadow-[0_0_0_1px_var(--ef-line)]">
									<h3 className="text-sm font-medium text-ink">{evidenceLabel}</h3>
									<div className="mt-2 max-h-40 overflow-y-auto text-sm whitespace-pre-wrap text-text-2">
										{result.value.evidence}
									</div>
								</div>
							) : null}
							{result.value.documents.length === 0 ? (
								<Card>
									<EmptyState icon={File02Icon} title="No written documents yet" headingLevel="h3" action={newDocument}>
										{canEdit
											? "Write a document here, or import a text or Word file into a new one."
											: "Documents written for this church show up here."}
									</EmptyState>
								</Card>
							) : (
								<DocumentRows documents={result.value.documents} />
							)}
						</div>
					)
				}
			</Await>
			{written === "church" && canEdit && copyOpen ? <UseForChurch onClose={() => setCopyOpen(false)} /> : null}
		</section>
	);
}

function UseForChurch({ onClose }: { onClose: () => void }) {
	const router = useRouter();
	const sources = useRead(copySources);
	const [copying, setCopying] = useState<string | null>(null);
	const [problem, setProblem] = useState<string | null>(null);
	const attempt = useRef<{ documentId: string; key: string } | null>(null);

	async function copy(source: CopySource) {
		if (copying) return;
		if (attempt.current?.documentId !== source.id)
			attempt.current = { documentId: source.id, key: crypto.randomUUID() };
		const key = attempt.current.key;
		setCopying(source.id);
		setProblem(null);
		const result = await copyToChurch({ documentId: source.id, revisionId: source.revisionId, requestKey: key }).catch(
			() => lost,
		);
		if (result.status === "ok") {
			attempt.current = null;
			router.push(`/documents/written/${result.value.id}`);
			return;
		}
		setCopying(null);
		if (result.status === "lost") {
			setProblem("The connection dropped. Choose the document again; it will not make a second copy.");
			return;
		}
		attempt.current = null;
		setProblem(
			result.code === "conflict"
				? "This document changed since the list opened. Close this and try again."
				: documentProblem(result.code, result.problem, "This document cannot be copied. It may be archived or empty."),
		);
	}

	return (
		<Dialog open onOpenChange={(next) => !next && !copying && onClose()}>
			<DialogContent size="md">
				<DialogHeader
					title="Use for this church"
					description="Copy one of your own documents into this church plant. The original stays in Your documents, and later edits to it do not change the copy."
				/>
				<DialogBody className="pb-2">
					<Await
						state={sources}
						fallback={
							<div aria-busy="true" className="flex flex-col gap-2">
								<span className="sr-only" role="status">
									Loading your documents
								</span>
								<Skeleton className="h-12 w-full rounded-md" />
								<Skeleton className="h-12 w-full rounded-md" />
							</div>
						}
					>
						{(loaded) =>
							loaded.status !== "ok" ? (
								<p className="text-sm">
									{loadProblem(loaded, "Your documents did not load. Close this and try again.")}
								</p>
							) : loaded.value.length === 0 ? (
								<p className="text-sm text-pretty">
									You have no documents of your own with text yet. Write one in Your documents first, then copy it here.
								</p>
							) : (
								<ul aria-label="Your documents" className="flex flex-col gap-2 p-0.5">
									{loaded.value.map((source) => (
										<li key={source.id}>
											<button
												type="button"
												className={ROW}
												aria-busy={copying === source.id || undefined}
												disabled={copying !== null}
												onClick={() => void copy(source)}
											>
												<span className="min-w-0 font-medium text-ink wrap-anywhere">{source.title}</span>
												<span className="text-sm text-text-2">{copying === source.id ? "Copying…" : "Copy"}</span>
											</button>
										</li>
									))}
								</ul>
							)
						}
					</Await>
					<InlineAlert className="mt-3">{problem}</InlineAlert>
				</DialogBody>
				<DialogFooter>
					<Button variant="secondary" disabled={copying !== null} onClick={onClose}>
						Cancel
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
