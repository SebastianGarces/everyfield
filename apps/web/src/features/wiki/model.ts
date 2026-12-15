import type { ListedStep } from "@everyfield/contracts/tasks";
import type { SitePath } from "@everyfield/contracts/identity";
import {
	articlePath,
	EDITOR_FORMAT,
	editorDocumentBlocks,
	humanCredit,
	wikiBlocks,
	type DefaultSourceView,
	type Diagram,
	type WikiArticle,
	type WikiBlock,
	wikiSectionName,
} from "@everyfield/contracts/wiki";
import { z } from "zod";
import type { OrgResult } from "./actions.ts";

const uuid = z.uuid();

export type SourceChoice = { kind: "current" } | { kind: "global" } | { kind: "organization"; organizationId: string };

export type SourceInput = { kind: "current" } | { kind: "global" } | { kind: "organization"; organizationId: string };

export function parseSource(raw: string | string[] | undefined): SourceChoice {
	const value = Array.isArray(raw) ? raw[0] : raw;
	if (value === "global") return { kind: "global" };
	if (value && uuid.safeParse(value).success) return { kind: "organization", organizationId: value };
	return { kind: "current" };
}

export function sourceInput(choice: SourceChoice): SourceInput {
	return choice.kind === "current" ? { kind: "current" } : choice;
}

function sourceQuery(choice: SourceChoice): string | null {
	if (choice.kind === "global") return "global";
	if (choice.kind === "organization") return choice.organizationId;
	return null;
}

function slugFromParts(parts: string[] | undefined): string {
	if (!parts?.length) return "";
	return parts
		.map((part) => {
			try {
				return decodeURIComponent(part);
			} catch {
				return part;
			}
		})
		.join("/");
}

export function wikiReturn(path: SitePath, choice: SourceChoice): SitePath {
	const source = sourceQuery(choice);
	return source ? `${path}?source=${encodeURIComponent(source)}` : path;
}

const CRAWLER = /facebookexternalhit|Twitterbot|Slackbot|LinkedInBot|Googlebot|bingbot/i;

export function isCrawler(userAgent: string | null | undefined): boolean {
	if (!userAgent) return false;
	return userAgent === "crawler" || CRAWLER.test(userAgent);
}

export function fractionText(value: number): string {
	if (!Number.isFinite(value) || value <= 0) return "0";
	if (value >= 1) return "1";
	const text = value.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
	return text.startsWith("0.") ? text : "0";
}

export function readingPercent(fraction: string): number {
	const n = Number(fraction);
	return Number.isFinite(n) ? Math.round(Math.min(1, Math.max(0, n)) * 100) : 0;
}

export function percentLabel(fraction: string): string {
	return `${readingPercent(fraction)}% read`;
}

export function pdfFilename(slug: string): string {
	const clean = slug.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
	return `${clean || "article"}.pdf`;
}

export type SourceRow = {
	id: string;
	kind: "church" | "network" | "global";
	name: string;
	short: string;
	barKind: "network" | "global";
	meta: string;
};

function letters(name: string): string {
	const words = name.split(/\s+/).filter(Boolean);
	const raw = words.length >= 2 ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}` : name.slice(0, 2);
	const text = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
	return text.slice(0, 2) || "SO";
}

export function sourceRows(article: WikiArticle, names: ReadonlyMap<string, string>): SourceRow[] {
	const seen = new Set<string>();
	const rows: SourceRow[] = [];
	const add = (id: string, kind: SourceRow["kind"], credit: string, state: string) => {
		if (seen.has(id)) return;
		seen.add(id);
		const named = kind === "global" ? "Everyfield" : names.get(id) || humanCredit(credit);
		const name = named || (kind === "church" ? "Church" : kind === "network" ? "Network" : "Everyfield");
		const meta =
			state === "hidden"
				? "Hidden"
				: state === "inherited"
					? "Inherited"
					: state === "source_order_required"
						? "Order required"
						: "Published";
		rows.push({
			id,
			kind,
			name,
			short: letters(name),
			barKind: kind === "global" ? "global" : "network",
			meta: credit && humanCredit(credit) && kind !== "global" ? `${meta} · ${humanCredit(credit)}` : meta,
		});
	};
	add(article.sourceId, article.sourceKind, article.credit, article.state);
	for (const alternate of article.alternates) add(alternate.sourceId, alternate.sourceKind, "", alternate.state);
	return rows;
}

export type PersonalDefault = { source: SourceChoice; name: string };

export function personalDefault(view: DefaultSourceView | null): PersonalDefault | null {
	const chosen = view?.chosen;
	if (!view || !chosen || chosen.kind === "preferred") return null;
	if (chosen.kind === "global") return { source: chosen, name: "Everyfield" };
	const name = view.options.find((option) => option.organizationId === chosen.organizationId)?.name;
	return name ? { source: chosen, name } : null;
}

const fromSource = (copy: Pick<WikiArticle, "sourceId" | "sourceKind">, source: SourceChoice | null) =>
	source != null &&
	source.kind !== "current" &&
	(source.kind === "global" ? copy.sourceKind === "global" : copy.sourceId === source.organizationId);

export function copyFrom(article: WikiArticle | null, source: SourceChoice | null): WikiArticle | null {
	if (!article || article.hidden || article.state !== "published" || article.body == null) return null;
	return fromSource(article, source) ? article : null;
}

export function defaultCopyId(article: WikiArticle, source: SourceChoice | null): string | null {
	const copies = [
		...(article.hidden || article.state !== "published" ? [] : [article]),
		...article.alternates.filter((alternate) => alternate.state === "published"),
	];
	return copies.find((copy) => fromSource(copy, source))?.sourceId ?? null;
}

export type SourceOrder = { revision: string; churches: string[]; networks: string[] };

export const toHead = (ids: readonly string[], id: string): string[] => [id, ...ids.filter((item) => item !== id)];

export function preferredOrder(
	order: SourceOrder | null,
	source: Pick<SourceRow, "id" | "kind">,
	preferredId: string,
): (SourceOrder & { list: "churches" | "networks" }) | null {
	if (!order || source.kind === "global" || source.id === preferredId) return null;
	const list = source.kind === "church" ? "churches" : "networks";
	const index = order[list].indexOf(source.id);
	const unordered = list === "churches" && order.revision === "0" && order.churches.length > 1;
	if (index < 0 || (index === 0 && !unordered)) return null;
	return { ...order, list, [list]: toHead(order[list], source.id) };
}

export type Block =
	| { kind: "heading"; level: 2 | 3; text: string; id: string }
	| { kind: "paragraph"; text: string }
	| { kind: "quote"; text: string }
	| { kind: "list"; ordered: boolean; items: string[] }
	| { kind: "table"; rows: string[][] }
	| { kind: "callout"; label: string; text: string }
	| { kind: "code"; text: string }
	| { kind: "diagram"; diagram: Diagram; info: string; source: string };

function headingId(text: string, used: Map<string, number>): string {
	const base =
		text
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "section";
	const n = used.get(base) ?? 0;
	used.set(base, n + 1);
	return n === 0 ? base : `${base}-${n + 1}`;
}

function withIds(blocks: Block[]): Block[] {
	const used = new Map<string, number>();
	return blocks.map((block) => (block.kind === "heading" ? { ...block, id: headingId(block.text, used) } : block));
}

function readerBlocks(blocks: readonly WikiBlock[]): Block[] {
	const out: Block[] = [];
	for (const block of blocks) {
		if (block.kind === "heading") {
			if (block.level === 2 || block.level === 3)
				out.push({ kind: "heading", level: block.level, text: block.text, id: "" });
			else if (block.text) out.push({ kind: "paragraph", text: block.text });
		} else if (block.kind === "paragraph")
			out.push(...block.paragraphs.map((text) => ({ kind: "paragraph" as const, text })));
		else if (block.kind === "component")
			out.push(...block.text.split("\n").flatMap((text) => (text ? [{ kind: "paragraph" as const, text }] : [])));
		else if (block.kind === "quote") out.push({ kind: "quote", text: block.text });
		else if (block.kind === "list") out.push({ kind: "list", ordered: block.ordered, items: block.items });
		else if (block.kind === "table") {
			if (block.rows.length) out.push({ kind: "table", rows: block.rows });
		} else if (block.kind === "callout") out.push({ kind: "callout", label: block.label, text: block.text });
		else if (block.kind === "code") out.push({ kind: "code", text: block.text });
		else if (block.kind === "diagram")
			out.push({ kind: "diagram", diagram: block.diagram, info: block.info, source: block.source });
	}
	return withIds(out);
}

export function articleBlocks(contentType: string, body: string): Block[] {
	return readerBlocks(wikiBlocks(contentType, body));
}

export type Inline =
	| { kind: "text"; text: string }
	| { kind: "strong"; text: string }
	| { kind: "em"; text: string }
	| { kind: "link"; text: string; href: string };

function safeHref(raw: string): string | null {
	if (raw.startsWith("/wiki/") || raw.startsWith("#")) return raw;
	try {
		const url = new URL(raw);
		if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
	} catch {
		return null;
	}
	return null;
}

export function inlineParts(text: string): Inline[] {
	const parts: Inline[] = [];
	const pattern = /\*\*([^*]+)\*\*|\*(?![\s*])([^*]+?)(?<!\s)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
	let cursor = 0;
	for (const match of text.matchAll(pattern)) {
		const index = match.index ?? 0;
		if (index > cursor) parts.push({ kind: "text", text: text.slice(cursor, index) });
		if (match[1]) parts.push({ kind: "strong", text: match[1] });
		else if (match[2]) parts.push({ kind: "em", text: match[2] });
		else if (match[3] && match[4]) {
			const href = safeHref(match[4]);
			if (href) parts.push({ kind: "link", text: match[3], href });
			else parts.push({ kind: "text", text: match[0] });
		}
		cursor = index + match[0].length;
	}
	if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
	return parts.length ? parts : [{ kind: "text", text }];
}

export type ListItem = { check: "open" | "done" | null; text: string };

export function listItem(text: string): ListItem {
	const marker = /^\[([ xX])\](?:\s+|$)/.exec(text);
	if (!marker) return { check: null, text };
	return { check: marker[1] === " " ? "open" : "done", text: text.slice(marker[0].length) };
}

export function calloutParagraphs(text: string): string[] {
	return text
		.split(/\n\s*\n/)
		.map((paragraph) =>
			paragraph
				.split("\n")
				.map((line) => line.trim())
				.filter(Boolean)
				.join(" "),
		)
		.filter(Boolean);
}

export type SnippetPart = { text: string; mark: boolean };

export function snippetParts(raw: string): SnippetPart[] {
	const parts: SnippetPart[] = [];
	const pattern = /<b>(.*?)<\/b>/gi;
	let cursor = 0;
	for (const match of raw.matchAll(pattern)) {
		const index = match.index ?? 0;
		if (index > cursor) parts.push({ text: stripTags(raw.slice(cursor, index)), mark: false });
		parts.push({ text: stripTags(match[1] ?? ""), mark: true });
		cursor = index + match[0].length;
	}
	if (cursor < raw.length) parts.push({ text: stripTags(raw.slice(cursor)), mark: false });
	return parts.filter((part) => part.text.length > 0);
}

function stripTags(text: string): string {
	return text.replace(/<[^>]*>/g, "");
}

export type ArticleVersion = { kind: "church" | "network"; name: string };

export type OriginalDraft = {
	articleId: string;
	slug: string;
	title: string;
	phase: number | null;
	sectionId: string;
	excerpt: string;
	body: string;
	steps: ListedStep[];
	revision: string;
	state: "published" | "hide" | "draft";
};

export type Listed = {
	articleId: string;
	title: string;
	slug: string;
	excerpt: string | null;
	observedFraction: string;
	completed: boolean;
	updated: boolean;
	originalBy: string | null;
	section: string | null;
};

export function resumeArticle<T extends Pick<WikiArticle, "articleId" | "completed">>(recent: T[], currentId?: string) {
	return currentId ? recent.find((item) => item.articleId !== currentId && !item.completed) : recent[0];
}

export function listed(article: WikiArticle): Listed {
	return {
		articleId: article.articleId,
		title: article.title,
		slug: article.slug,
		excerpt: article.excerpt,
		observedFraction: article.observedFraction,
		completed: article.completed,
		updated: article.updatedLabel,
		originalBy: article.originalBy,
		section: article.originalBy ? wikiSectionName(article.sectionKey) : null,
	};
}

export function splitWikiPath(parts: string[] | undefined): { slug: string; editing: boolean } {
	if (parts && parts.length >= 2 && parts[parts.length - 1] === "edit") {
		return { slug: slugFromParts(parts.slice(0, -1)), editing: true };
	}
	return { slug: slugFromParts(parts), editing: false };
}

export function editPath(slug: string): SitePath {
	return `${articlePath(slug)}/edit`;
}

export type AfterWrite = { kind: "open" | "address"; path: SitePath } | null;

export function afterWrite(kind: "save" | "publish", result: OrgResult, knownSlug: string | null): AfterWrite {
	if (result.status !== "ok") return null;
	const slug = result.slug ?? knownSlug;
	if (kind === "publish") return slug ? { kind: "open", path: articlePath(slug) } : null;
	return result.slug && !knownSlug ? { kind: "address", path: editPath(result.slug) } : null;
}

export type FixedBlock = Extract<Block, { kind: "table" | "callout" | "code" | "diagram" }>;

export type EditorBlock =
	| { kind: "paragraph"; text: string }
	| { kind: "heading"; level: 2 | 3; text: string }
	| { kind: "quote"; text: string }
	| { kind: "list"; ordered: boolean; text: string }
	| { kind: "fixed"; block: FixedBlock };

function readerToEditor(block: Block): EditorBlock {
	if (block.kind === "heading") return { kind: "heading", level: block.level, text: block.text };
	if (block.kind === "quote") return { kind: "quote", text: block.text };
	if (block.kind === "list") return { kind: "list", ordered: block.ordered, text: block.items.join("\n") };
	if (block.kind === "paragraph") return { kind: "paragraph", text: block.text };
	return { kind: "fixed", block };
}

function editorFromContract(value: unknown): EditorBlock[] | null {
	const blocks = editorDocumentBlocks(value);
	return blocks && readerBlocks(blocks).map(readerToEditor);
}

function editorJsonBlocks(body: string): EditorBlock[] | null {
	try {
		return editorFromContract(JSON.parse(body) as unknown);
	} catch {
		return null;
	}
}

export function editorBlocksFromBody(contentType: string, body: string): EditorBlock[] {
	const parsed = editorJsonBlocks(body);
	return parsed?.length ? parsed : articleBlocks(contentType, body).map(readerToEditor);
}

const run = (text: string) => [{ type: "text", text, marks: [] }];

function fixedNode(block: FixedBlock): unknown {
	if (block.kind === "table") return { type: "table", rows: block.rows.map((row) => row.map(run)) };
	if (block.kind === "callout") return { type: "callout", label: block.label, children: run(block.text) };
	if (block.kind === "code") return { type: "code", language: "text", text: block.text };
	return { type: "diagram", info: block.info, source: block.source };
}

function contractBlock(block: EditorBlock): unknown {
	if (block.kind === "fixed") return fixedNode(block.block);
	const text = run(block.text);
	if (block.kind === "heading") return { type: "heading", level: block.level, children: text };
	if (block.kind === "quote") return { type: "quote", children: text };
	if (block.kind === "list") {
		const items = block.text
			.split("\n")
			.map((item) => item.trim())
			.filter(Boolean)
			.map(run);
		return { type: "list", ordered: block.ordered, items: items.length ? items : [run("")] };
	}
	return { type: "paragraph", children: text };
}

function editorDocumentJson(blocks: EditorBlock[]): string {
	return JSON.stringify({ format: EDITOR_FORMAT, blocks: blocks.map(contractBlock) });
}

export function editorWriteBody(initialBody: string | null, initialContentType: string, blocks: EditorBlock[]): string {
	if (initialBody) {
		const seeded = editorBlocksFromBody(initialContentType, initialBody);
		if (seeded.length > 0 && editorDocumentJson(seeded) === editorDocumentJson(blocks)) return initialBody;
	}
	return editorDocumentJson(blocks);
}

export function editorHasText(blocks: EditorBlock[]): boolean {
	return blocks.some((block) => block.kind === "fixed" || block.text.trim().length > 0);
}

export type ReviewSection = { heading: string; blocks: EditorBlock[] };

function reviewSections(blocks: EditorBlock[]) {
	const sections: ReviewSection[] = [];
	for (const block of blocks) {
		if (block.kind === "heading" && block.text.trim()) {
			sections.push({ heading: block.text.trim(), blocks: [] });
		} else {
			sections.at(-1)?.blocks.push(block);
		}
	}
	return sections;
}

function matchedSections(previous: ReviewSection[], next: ReviewSection[]) {
	const matched = new Map<ReviewSection, number>();
	function pairBy(key: (section: ReviewSection) => string) {
		const available = new Map<string, [number, ReviewSection][]>();
		for (const entry of Array.from(previous.entries()).reverse()) {
			const section = entry[1];
			if (matched.has(section)) continue;
			const id = key(section);
			const group = available.get(id) ?? [];
			group.push(entry);
			available.set(id, group);
		}
		for (const [index, section] of next.entries()) {
			if (matched.has(section)) continue;
			const prior = available.get(key(section))?.pop();
			if (prior) {
				matched.set(prior[1], index);
				matched.set(section, prior[0]);
			}
		}
	}
	pairBy(({ heading, blocks }) => JSON.stringify([heading, blocks]));
	pairBy(({ heading }) => heading);
	return matched;
}

export function changedSectionLabels(before: EditorBlock[], after: EditorBlock[]) {
	const previous = reviewSections(before);
	const next = reviewSections(after);
	const matched = matchedSections(previous, next);
	const changes: { label: string; prior?: ReviewSection; current?: ReviewSection }[] = [];
	let i = 0;
	let j = 0;
	while (i < previous.length || j < next.length) {
		const prior = previous[i];
		const current = next[j];
		if (prior && current && matched.has(prior) && matched.has(current) && prior.heading === current.heading) {
			i++;
			j++;
		} else if (prior && (!current || (matched.get(current) ?? -1) > i)) {
			changes.push({ label: `Removed: ${prior.heading}`, prior });
			i++;
		} else if (current) {
			const added = !prior || (matched.get(prior) ?? -1) > j;
			changes.push({ label: current.heading, current, ...(added ? {} : { prior }) });
			if (!added) i++;
			j++;
		}
	}
	return changes;
}
