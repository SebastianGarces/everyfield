"use client";

import { Search01Icon, BookOpen02Icon, ArrowUpRight01Icon, MessageEdit01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	iconButtonVariants,
	Command,
	Dialog,
	DialogBody,
	DialogContent,
	DialogHeader,
	EmptyState,
	Input,
	Select,
	Sheet,
	StatePanel,
} from "@everyfield/ui/controls";
import { createDebouncer, Icon } from "@everyfield/ui/foundations";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { createRead, useRead } from "../../components/read.tsx";
import type { GuideResult, SearchResult } from "./actions.ts";
import { searchWiki } from "./fetch.ts";
import { guides } from "./guides.ts";
import { PHASE_NAME } from "@everyfield/contracts/phases";
import { snippetParts } from "./model.ts";
import { ArticleBody } from "./prose.tsx";
import { OriginalBadge } from "./badge.tsx";
import { READ_FAILED, loadProblem, failedIcon } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { lost } from "@everyfield/contracts/common";

const PHASES = [
	{ value: "all", label: "All phases" },
	...PHASE_NAME.map((name, number) => ({ value: String(number), label: `${number} ${name}` })),
];

const SEARCH_DELAY_MS = 250;

const NO_HIT = "none";

const LIST_KEYS = new Set(["ArrowDown", "ArrowUp", "Home", "End", "Enter"]);

const searches = createRead(
	(text: string, phase: string, page: number, source: string | null) =>
		searchWiki(text, phase === "all" ? null : Number(phase), page, source),
	{ failed: (): SearchResult | ReadFailure => lost },
);

type Asked = { text: string; phase: string; page: number; source: string | null };

type Typed = { query: string; highlight: string | null };

function articleHref(slug: string) {
	return `/wiki/${slug
		.split("/")
		.map((part) => encodeURIComponent(part))
		.join("/")}`;
}

function hitId(articleId: string) {
	return `wiki-hit-${articleId}`;
}

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
	const field = useRef<HTMLInputElement | null>(null);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				size="lg"
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					field.current?.focus();
				}}
			>
				<DialogHeader title="Search the wiki" description="Search titles, excerpts and article text." />
				<DialogBody className="flex flex-col gap-4 pt-1 pb-7 max-app-sm:pb-5">
					<WikiSearch field={field} onOpened={() => onOpenChange(false)} />
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}

export function WikiSearch({ field, onOpened }: { field: RefObject<HTMLInputElement | null>; onOpened: () => void }) {
	const source = useSearchParams().get("source");
	const router = useRouter();
	const [typed, setTyped] = useState<Typed>({ query: "", highlight: null });
	const [asked, setAsked] = useState<Asked>({ text: "", phase: "all", page: 1, source: null });
	const [pause] = useState(() => createDebouncer(SEARCH_DELAY_MS));
	const found = useRead(asked.text ? searches : null, asked.text, asked.phase, asked.page, asked.source);
	const [shown, setShown] = useState<{ page: number; result: SearchResult | ReadFailure } | null>(null);
	const latest = !asked.text ? null : found.value ? { page: asked.page, result: found.value } : shown;
	if (latest?.result !== shown?.result) setShown(latest);
	const query = typed.query;
	const pending = query.trim() !== asked.text || found.status === "loading";
	const hits = shown?.result.status === "results" ? shown.result.hits : [];
	const active = hits.find((hit) => hit.articleId === typed.highlight) ?? null;

	function ask(text: string, phase: string, page: number) {
		pause.cancel();
		const next = { text: text.trim(), phase, page, source };
		if (next.text) void searches.refresh(next.text, next.phase, next.page, next.source);
		setAsked(next);
		setTyped((current) => ({ ...current, highlight: null }));
	}

	return (
		<>
			<Command
				shouldFilter={false}
				vimBindings={false}
				label="Search words"
				value={typed.highlight ?? NO_HIT}
				onValueChange={(highlight) => setTyped((current) => ({ ...current, highlight }))}
				onKeyDown={(event) => {
					if (event.target !== field.current && LIST_KEYS.has(event.key)) event.preventDefault();
				}}
				className="flex flex-col gap-4"
			>
				<div className="flex flex-col gap-3">
					<Command.Input asChild value="">
						<Input
							ref={field}
							type="search"
							icon={Search01Icon}
							value={query}
							maxLength={200}
							placeholder="Search the wiki"
							aria-label="Search words"
							aria-expanded={hits.length > 0}
							aria-activedescendant={active ? hitId(active.articleId) : undefined}
							onChange={(event) => {
								const text = event.target.value;
								setTyped({ query: text, highlight: null });
								pause.run(() => ask(text, asked.phase, 1));
							}}
							onKeyDown={(event) => {
								if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
								if (!active) {
									ask(query, asked.phase, 1);
									return;
								}
								router.push(articleHref(active.slug));
								onOpened();
							}}
						/>
					</Command.Input>
					<Select
						aria-label="Phase"
						value={asked.phase}
						options={PHASES}
						onValueChange={(next) => ask(query, next, 1)}
					/>
				</div>
				<SearchBody result={shown?.result ?? null} pending={pending} query={query.trim()} />
			</Command>
			{shown?.result.status === "results" && shown.result.nextPage ? (
				<Button
					variant="secondary"
					onClick={() => {
						ask(query, asked.phase, shown.page + 1);
						field.current?.focus();
					}}
					loading={pending}
				>
					Next page
				</Button>
			) : null}
		</>
	);
}

function SearchBody({
	result,
	pending,
	query,
}: {
	result: SearchResult | ReadFailure | null;
	pending: boolean;
	query: string;
}) {
	if (!query || (!result && !pending)) return <p className="text-text-2">Type a word to search the wiki.</p>;
	if (!result) return <p className="text-text-2">Searching.</p>;
	if (!pending) return <SearchResults result={result} />;
	return (
		<div className="flex flex-col gap-3" aria-busy="true">
			<p className="text-text-2">Searching.</p>
			<div className="opacity-50">
				<SearchResults result={result} />
			</div>
		</div>
	);
}

function SearchResults({ result }: { result: SearchResult | ReadFailure }) {
	if (result.status === "lost" || result.status === "failed")
		return (
			<StatePanel tone="error" title="Search could not be loaded" icon={failedIcon(result)} headingLevel="h3">
				{loadProblem(result, "This is a loading problem. Try again.")}
			</StatePanel>
		);
	if (result.status === "unavailable")
		return (
			<StatePanel tone="error" title="Search is unavailable right now" headingLevel="h3">
				The wiki is still there. Try again in a moment.
			</StatePanel>
		);
	if (result.status === "denied")
		return (
			<StatePanel tone="lock" title="Sign in to search the wiki" headingLevel="h3">
				Search uses your account. It does not run for a signed-out visit.
			</StatePanel>
		);
	if (result.status === "empty")
		return (
			<EmptyState icon={Search01Icon} title="No articles match">
				Nothing in your wiki matches that search. Try a different word or phase.
			</EmptyState>
		);
	return (
		<Command.List
			label="Search results"
			className="[&_[cmdk-list-sizer]]:flex [&_[cmdk-list-sizer]]:flex-col [&_[cmdk-list-sizer]]:gap-2"
		>
			{result.hits.map((hit) => (
				<Command.Item key={hit.articleId} value={hit.articleId} asChild>
					<Link
						id={hitId(hit.articleId)}
						href={articleHref(hit.slug)}
						tabIndex={-1}
						className="block rounded-md px-3 py-2.5 data-[selected=true]:bg-surface-2"
					>
						<span className="flex flex-wrap items-center gap-x-2 gap-y-1">
							<span className="font-medium text-ink">{hit.title}</span>
							{hit.originalBy ? <OriginalBadge by={hit.originalBy} /> : null}
						</span>
						{hit.excerpt ? <Snippet text={hit.excerpt} /> : null}
					</Link>
				</Command.Item>
			))}
		</Command.List>
	);
}

function Snippet({ text }: { text: string }) {
	const parts = snippetParts(text);
	return (
		<span className="mt-1 block text-sm text-text-2">
			{parts.map((part, index) =>
				part.mark ? (
					<mark key={index} className="bg-transparent font-medium text-ink">
						{part.text}
					</mark>
				) : (
					<span key={index}>{part.text}</span>
				),
			)}
		</span>
	);
}

export type OverlayProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	actions?: ReactNode;
	onFeedback?: () => void;
};

export function GuideSheet({ open, onOpenChange, actions, onFeedback }: OverlayProps) {
	const guide = useRead(open ? guides : null, usePathname());
	const article = guide.value?.status === "found" ? guide.value : null;
	const close = () => onOpenChange(false);
	return (
		<Sheet
			layout="companion"
			open={open}
			onOpenChange={onOpenChange}
			title="Guide"
			size="xl"
			leading={
				<span className="grid size-10 shrink-0 place-items-center bg-green-100 text-green-700">
					<Icon icon={BookOpen02Icon} size={20} />
				</span>
			}
			description="A short note for this page."
			modal={false}
			actions={
				actions ??
				(article && (
					<Link
						href={article.href}
						onClick={close}
						aria-label={article.title}
						className={iconButtonVariants({ size: "sm" })}
					>
						<Icon icon={ArrowUpRight01Icon} size={16} />
					</Link>
				))
			}
			footer={
				article || onFeedback ? (
					<div className="flex w-full flex-wrap items-center gap-2 px-1">
						{article && (
							<Button asChild variant="secondary" size="sm">
								<Link href={article.href} onClick={close}>
									<Icon icon={BookOpen02Icon} size={16} />
									Open the article
								</Link>
							</Button>
						)}
						{onFeedback && (
							<Button
								className="ml-auto"
								size="sm"
								variant="ghost"
								icon={MessageEdit01Icon}
								onClick={() => {
									close();
									onFeedback();
								}}
							>
								Send feedback
							</Button>
						)}
					</div>
				) : undefined
			}
		>
			<GuideBody result={guide.value ?? null} />
		</Sheet>
	);
}

function GuideBody({ result }: { result: GuideResult | ReadFailure | null }) {
	if (!result) return <p>Loading the guide.</p>;
	if (result.status === "missing") return <p>No guide for this page.</p>;
	if (result.status === "denied") return <p>Sign in to read the guide.</p>;
	if (result.status === "unavailable") return <p>The guide could not be loaded. Try again.</p>;
	if (result.status === "failed") return <p>{READ_FAILED}</p>;
	return (
		<article className="flex flex-col gap-4 px-2 pt-2 pb-3.5">
			<header>
				<p className="text-sm text-text-3">From the Wiki</p>
				<h3 className="mt-2 font-display text-[27px] leading-[1.15] tracking-[-0.02em] text-ink">{result.title}</h3>
			</header>
			<ArticleBody
				className="[&>:first-child]:mt-0 [&_blockquote]:text-[17px] [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-[21px] [&_h3]:text-[17px]"
				size="sm"
				contentType="safe_mdx"
				body={result.excerpt}
			/>
		</article>
	);
}
