import { getViewer, organizationSeatOf, viewerActor } from "@/server/request-context";
import { requestDatabase } from "@/server/database";
import { type Lost, lost } from "@everyfield/contracts/common";
import {
	articlePath,
	humanCredit,
	readCounts,
	relatedArticles,
	treeModel,
	type DefaultSourceView,
	type OrganizationArticles,
	type SharingPrompt,
	type TreeModel,
	type WikiArticle,
	type WikiReply,
} from "@everyfield/contracts/wiki";
import type { Database } from "@everyfield/db/client";
import type { RequestActor } from "@everyfield/domain/access";
import { everyfieldRows } from "@everyfield/domain/tasks";
import { createWikiProducer, type StoredEditor } from "@everyfield/domain/wiki";
import { cache } from "react";
import "server-only";
import {
	type ArticleVersion,
	copyFrom,
	defaultCopyId,
	listed,
	resumeArticle,
	personalDefault,
	pdfFilename,
	sourceInput,
	sourceRows,
	type Listed,
	type SourceChoice,
	type SourceOrder,
	type SourceRow,
	type OriginalDraft,
} from "./model.ts";
import { isTransient, logFailure, logLine, type LogWord } from "@everyfield/domain/log";
import { parseJson } from "../../server/platform/json.ts";
import { mutatingRoute } from "../../server/platform/boundary.ts";
import { transient, unexpected } from "../../server/platform/transient.ts";
import { privateNoStore } from "../../server/platform/cache-control.ts";
import { missingPage } from "../../server/platform/refusal-page.ts";
import type { Suggestions } from "../tasks/model.ts";
import type { StepsView } from "./steps-editor.tsx";
import { articleSuggestions } from "../tasks/server.ts";

type Producer = ReturnType<typeof createWikiProducer>;
type Mount = { db: Database; producer: Producer };

const MOUNT: unique symbol = Symbol.for("everyfield.web.wiki");
const slot = globalThis as { [MOUNT]?: Mount };

export function wikiMount(): Mount {
	slot[MOUNT] ??= { db: requestDatabase(), producer: createWikiProducer() };
	return slot[MOUNT];
}

export function plantContext(actor: RequestActor): { plantId?: string; canOrder: boolean } {
	const context = actor.actor.context;
	if (context.kind !== "seat" || context.owner.kind !== "plant") return { canOrder: false };
	return { plantId: context.owner.id, canOrder: context.role === "owner" || context.role === "admin" };
}

export function editorContext(actor: RequestActor): { organizationId: string } | null {
	const seat = organizationSeatOf(actor);
	if (!seat || (seat.role !== "owner" && seat.role !== "admin")) return null;
	return { organizationId: seat.organization.id };
}

function memberOrganization(actor: RequestActor): string | null {
	const seat = organizationSeatOf(actor);
	return seat && seat.role === "member" ? seat.organization.id : null;
}

async function editorRevision(mount: Mount, organizationId: string, articleId: string): Promise<StoredEditor | "lost"> {
	return transient(
		{ component: "wiki", outcome: "editor-revision-failed" },
		() => mount.producer.readEditorState(mount.db, organizationId, articleId),
		"lost",
	);
}

export type Preview = { crawler: boolean; allowed: boolean; title: string | null; excerpt: string | null };

export const loadPreview = cache(async (path: string, userAgent: string): Promise<Preview | null> => {
	return transient(
		{ component: "wiki", outcome: "preview-failed" },
		async () => {
			const mount = wikiMount();
			const reply = await mount.producer.renderGlobalPreview(mount.db, { path, userAgent });
			if (reply.status !== "ok") return null;
			return {
				crawler: reply.value.crawler,
				allowed: reply.value.publicPreviewAllowed,
				title: reply.value.title,
				excerpt: reply.value.excerpt,
			};
		},
		null,
	);
});

type Got = { article: WikiArticle | null; errorCode: "content_access_denied" | null };

async function articleOf(
	mount: Mount,
	actor: RequestActor,
	articleId: string,
	source: SourceChoice,
): Promise<WikiReply<Got> | Lost> {
	return transient(
		{ component: "wiki", outcome: "article-failed" },
		async () => {
			return await mount.producer.getArticle(mount.db, actor, { articleId, source: sourceInput(source) });
		},
		lost,
	);
}

type ArticleBlock = "denied" | "hidden" | "order" | null;

type ArticleView = {
	article: WikiArticle;
	sources: SourceRow[];
	currentSourceId: string;
	preferredSourceId: string;
	defaultSourceId: string | null;
	personal: boolean;
	fallbackFrom: string | null;
	plantName: string | null;
	readingRevision: string;
	plantId?: string;
	canOrder: boolean;
	order: SourceOrder | null;
	block: ArticleBlock;
	version: ArticleVersion | null;
	orderPrompt: boolean;
	related: { articleId: string; title: string; href: string }[];
	suggestions: Suggestions | null;
};

export type WikiPageData = {
	tree: TreeModel;
	readCount: number;
	articleCount: number;
	phaseRead: { phase: number; done: number; total: number } | null;
	resume: Listed | null;
	recent: Listed[];
	bookmarks: Listed[];
	recommended: Listed[];
	article: ArticleView | null;
	missing: boolean;
	feedback: { vote: "helpful" | "unhelpful" | null } | null;
	editorName: string | null;
	editing: boolean;
	draft: WikiDraft | null;
	draftLost: boolean;
	readOnlySteps: StepsView | null;
	own: OrganizationArticles | null;
	prompts: SharingPrompt[];
};

type WikiDraft = {
	organizationId: string;
	revision: string;
	state: "published" | "hide" | "draft" | "inherited" | null;
	initialBody: string | null;
	initialContentType: string;
	baselineBody: string | null;
	baselineContentType: string;
	steps: StepsView;
};

function stepsView(organization: { id: string; name: string }, articleId: string, stored: StoredEditor): StepsView {
	const everyfield = everyfieldRows(articleId);
	const kept = stored.draftSteps ?? stored.currentSteps;
	return {
		organizationId: organization.id,
		organizationName: organization.name,
		steps: kept ?? everyfield,
		everyfield,
		fresh: kept === null,
	};
}

async function feedbackVote(
	mount: Mount,
	actor: Parameters<typeof plantContext>[0],
	articleId: string,
): Promise<"helpful" | "unhelpful" | null> {
	return transient(
		{ component: "wiki", outcome: "feedback-failed" },
		async () => {
			const mine = await mount.producer.getMine(mount.db, actor, { articleId });
			return mine.status === "ok" && (mine.value.currentVote === "helpful" || mine.value.currentVote === "unhelpful")
				? mine.value.currentVote
				: null;
		},
		null,
	);
}

async function defaultSource(mount: Mount, actor: RequestActor): Promise<DefaultSourceView | null> {
	return transient(
		{ component: "wiki", outcome: "default-source-failed" },
		async () => {
			const reply = await mount.producer.readDefaultSource(mount.db, actor);
			return reply.status === "ok" ? reply.value : null;
		},
		null,
	);
}

async function sourceOrder(mount: Mount, actor: Parameters<typeof plantContext>[0]): Promise<SourceOrder | null> {
	return transient(
		{ component: "wiki", outcome: "order-read-failed" },
		async () => {
			const reply = await mount.producer.listArticles(mount.db, actor, { page: 1 });
			if (reply.status !== "ok") return null;
			return { revision: reply.value.orderRevision, churches: reply.value.churches, networks: reply.value.networks };
		},
		null,
	);
}

export async function loadWiki(
	slug: string,
	source: SourceChoice,
	editing = false,
): Promise<WikiPageData | "lost" | "signed-out"> {
	const mount = wikiMount();
	const viewer = await getViewer();
	const actor = viewer.authority;
	if (!actor) return "signed-out";
	const seat = plantContext(actor);
	const editor = editorContext(actor);
	const member = editing ? memberOrganization(actor) : null;
	try {
		const organization = !slug && organizationSeatOf(actor);
		const [nav, recent, marks, recommended, defaults, own, prompts] = await Promise.all([
			mount.producer.navigation(mount.db, actor, { source: { kind: "current" } }),
			editing ? Promise.resolve(null) : mount.producer.readingRecent(mount.db, actor, {}, slug ? "unfinished" : "all"),
			slug ? Promise.resolve(null) : mount.producer.bookmarksList(mount.db, actor, {}),
			slug ? Promise.resolve(null) : mount.producer.recommendForPhase(mount.db, actor, {}),
			slug && seat.plantId && !editing ? defaultSource(mount, actor) : null,
			organization ? ownArticles(mount, actor) : null,
			slug ? [] : sharingPrompts(actor),
		]);
		if (nav.status !== "ok") return "lost";
		const personal = personalDefault(defaults);
		const visibleIds = nav.value.groups.flatMap((group) => group.articles.map((item) => item.articleId));
		const hit = slug
			? nav.value.groups.flatMap((group) => group.articles).find((item) => item.slug === slug)
			: undefined;
		const wanted = source.kind === "current" ? (personal?.source ?? null) : source;
		const [read, currentRead, sourceRead] = await Promise.all([
			mount.producer.listCompletedArticles(mount.db, actor, visibleIds),
			hit ? articleOf(mount, actor, hit.articleId, { kind: "current" }) : null,
			hit && wanted ? articleOf(mount, actor, hit.articleId, wanted) : null,
		]);
		const tree = treeModel(nav.value.groups, read);
		const { done: readCount, total: articleCount, phases: phaseCounts } = readCounts(tree);
		if (slug && !hit) {
			return {
				tree,
				readCount,
				articleCount,
				phaseRead: null,
				resume: null,
				recent: [],
				bookmarks: [],
				recommended: [],
				article: null,
				missing: true,
				feedback: null,
				editorName: null,
				editing,
				draft: null,
				draftLost: false,
				readOnlySteps: null,
				own: null,
				prompts: [],
			};
		}
		let article: ArticleView | null = null;
		let phaseRead: WikiPageData["phaseRead"] = null;
		let editorName: string | null = null;
		let memberName = "Your organization";
		let draft: WikiDraft | null = null;
		let draftLost = false;
		let feedback: WikiPageData["feedback"] = null;
		if (currentRead) {
			const current = currentRead;
			if (current.status !== "ok") return "lost";
			const preferred = current.value.article;
			const personalCopy =
				source.kind === "current" && sourceRead?.status === "ok"
					? copyFrom(sourceRead.value.article, personal?.source ?? null)
					: null;
			const viewedReply = source.kind === "current" ? current : (sourceRead ?? current);
			if (viewedReply.status !== "ok") return "lost";
			const viewed = source.kind === "current" ? (personalCopy ?? preferred) : viewedReply.value.article;
			const shown = viewed ?? preferred;
			if (!shown || !preferred) {
				return {
					tree,
					readCount,
					articleCount,
					phaseRead: null,
					resume: null,
					recent: [],
					bookmarks: [],
					recommended: [],
					article: null,
					missing: true,
					feedback: null,
					editorName: null,
					editing,
					draft: null,
					draftLost: false,
					readOnlySteps: null,
					own: null,
					prompts: [],
				};
			}
			const block = !viewed
				? "denied"
				: shown.hidden || (shown.body == null && shown.state === "hidden")
					? "hidden"
					: shown.state === "source_order_required" && shown.body == null
						? "order"
						: shown.body == null
							? "denied"
							: null;
			const [names, revision, vote, order, suggestions] = await Promise.all([
				mount.producer.listOrganizationNames(mount.db, [
					preferred.sourceId,
					shown.sourceId,
					...preferred.alternates.map((item) => item.sourceId),
					...shown.alternates.map((item) => item.sourceId),
					...(editor ? [editor.organizationId] : []),
					...(member ? [member] : []),
				]),
				mount.producer.getReadingRevision(mount.db, actor, shown.articleId),
				block === null && !editing ? feedbackVote(mount, actor, shown.articleId).then((v) => ({ vote: v })) : null,
				seat.canOrder && !editing ? sourceOrder(mount, actor) : null,
				block === null && !editing
					? articleSuggestions(
							actor,
							shown.articleId,
							shown.sourceKind === "global"
								? { kind: "global" }
								: { kind: "organization", organizationId: shown.sourceId },
							viewer.discovery,
						)
					: null,
			]);
			feedback = vote;
			if (editor) editorName = names.get(editor.organizationId) ?? "Your organization";
			if (member) memberName = names.get(member) ?? "Your organization";
			phaseRead = phaseCounts.find((count) => count.phase === shown.phase) ?? null;
			article = {
				article: shown,
				sources: sourceRows(preferred, names),
				currentSourceId: shown.sourceId,
				preferredSourceId: preferred.sourceId,
				defaultSourceId:
					source.kind === "current"
						? (personalCopy?.sourceId ?? null)
						: defaultCopyId(preferred, personal?.source ?? null),
				personal: personal !== null,
				fallbackFrom: personal && source.kind === "current" && !personalCopy ? personal.name : null,
				plantName: defaults?.plant ?? null,
				readingRevision: revision,
				plantId: seat.plantId,
				canOrder: seat.canOrder,
				order,
				block,
				version:
					shown.sourceKind === "global"
						? null
						: {
								kind: shown.sourceKind,
								name:
									names.get(shown.sourceId) ??
									humanCredit(shown.credit) ??
									(shown.sourceKind === "church" ? "Sending church" : "Network"),
							},
				orderPrompt:
					seat.canOrder && source.kind === "current" && !personalCopy && preferred.state === "source_order_required",
				related: relatedArticles(nav.value.groups, shown.relatedIds).map((item) => ({
					articleId: item.articleId,
					title: item.title,
					href: articlePath(item.slug),
				})),
				suggestions,
			};
		}
		if (article && editor) {
			if (!editorName) editorName = "Your organization";
			if (editing) {
				const stored = await editorRevision(mount, editor.organizationId, article.article.articleId);
				if (stored === "lost") draftLost = true;
				else {
					try {
						const reply = await mount.producer.getOrganizationDraft(mount.db, actor, {
							articleId: article.article.articleId,
							organizationId: editor.organizationId,
						});
						if (reply.status !== "ok") {
							if (reply.error.code !== "access_denied") draftLost = true;
						} else if (!reply.value.errorCode) {
							const fromDraft = reply.value.body ?? stored.draftBody;
							const initialBody =
								fromDraft ?? stored.currentBody ?? (article.block === null ? article.article.body : null);
							const initialContentType = reply.value.body
								? "safe_nodes"
								: stored.draftBody
									? (stored.draftType ?? "safe_nodes")
									: stored.currentBody
										? (stored.currentType ?? article.article.contentType)
										: article.article.contentType;
							draft = {
								organizationId: editor.organizationId,
								revision: stored.revision,
								state: reply.value.state ?? stored.state,
								initialBody,
								initialContentType,
								baselineBody: stored.currentBody ?? (article.block === null ? article.article.body : null),
								baselineContentType: stored.currentType ?? article.article.contentType,
								steps: stepsView({ id: editor.organizationId, name: editorName }, article.article.articleId, stored),
							};
						}
					} catch (error) {
						if (!isTransient(error)) throw unexpected({ component: "wiki", outcome: "draft-failed" }, error);
						logFailure({ component: "wiki", outcome: "draft-failed" }, error);
						draftLost = true;
					}
				}
			}
		}
		let readOnlySteps: StepsView | null = null;
		if (article && member) {
			const stored = await editorRevision(mount, member, article.article.articleId);
			if (stored !== "lost") {
				readOnlySteps = stepsView({ id: member, name: memberName }, article.article.articleId, {
					...stored,
					draftSteps: null,
				});
			}
		}
		if (!article) editorName = null;
		const resume = recent?.status === "ok" ? resumeArticle(recent.value.articles, article?.article.articleId) : null;
		return {
			tree,
			readCount,
			articleCount,
			phaseRead,
			resume: resume ? listed(resume) : null,
			recent: recent && recent.status === "ok" ? recent.value.articles.slice(0, 5).map(listed) : [],
			bookmarks: marks && marks.status === "ok" ? marks.value.articles.map(listed) : [],
			recommended: recommended && recommended.status === "ok" ? recommended.value.articles.slice(0, 4).map(listed) : [],
			article,
			missing: false,
			feedback,
			editorName,
			editing,
			draft,
			draftLost,
			readOnlySteps,
			own: own === "lost" ? null : own,
			prompts,
		};
	} catch (error) {
		if (!isTransient(error)) throw unexpected({ component: "wiki", outcome: "page-failed" }, error);
		logFailure({ component: "wiki", outcome: "page-failed" }, error);
		return "lost";
	}
}

export async function sharingPrompts(actor: RequestActor | null): Promise<SharingPrompt[]> {
	if (!actor || !plantContext(actor).canOrder) return [];
	const mount = wikiMount();
	return transient(
		{ component: "wiki", outcome: "prompts-failed" },
		async () => {
			const reply = await mount.producer.readSharingPrompts(mount.db, actor);
			return reply.status === "ok" ? reply.value.prompts : [];
		},
		[],
	);
}

async function ownArticles(mount: Mount, actor: RequestActor, slug?: string): Promise<OrganizationArticles | "lost"> {
	return transient(
		{ component: "wiki", outcome: "own-articles-failed" },
		async () => {
			const reply = await mount.producer.listOrganizationArticles(mount.db, actor, slug ? { slug } : {});
			return reply.status === "ok" ? reply.value : "lost";
		},
		"lost",
	);
}

export type OriginalPage =
	| {
			kind: "form";
			organizationId: string;
			organizationName: string;
			sections: OrganizationArticles["sections"];
			draft: OriginalDraft | null;
	  }
	| { kind: "notice"; organizationName: string };

export async function loadOriginal(slug: string | null): Promise<OriginalPage | "lost" | "signed-out" | null> {
	const actor = await viewerActor();
	if (!actor) return "signed-out";
	const seat = organizationSeatOf(actor);
	if (!seat) return null;
	const editor = editorContext(actor);
	if (slug !== null && !editor) return null;
	const own = await ownArticles(wikiMount(), actor, slug ?? undefined);
	if (own === "lost") return "lost";
	if (!own.canWrite) return slug === null ? { kind: "notice", organizationName: own.organizationName } : null;
	if (slug !== null && !own.editing) return null;
	return {
		kind: "form",
		organizationId: seat.organization.id,
		organizationName: own.organizationName,
		sections: own.sections,
		draft: own.editing,
	};
}

export function logSearchLost<C extends string>(cause: LogWord<C>): void {
	logLine({ component: "wiki", outcome: "search-lost", cause });
}

export async function runSearch(
	actor: RequestActor,
	query: string,
	phase: number | null,
	page: number,
	source: SourceChoice,
): Promise<
	| "lost"
	| "denied"
	| { status: "empty" }
	| { status: "unavailable" }
	| { status: "results"; hits: Listed[]; nextPage: string | null }
> {
	const mount = wikiMount();
	return transient(
		{ component: "wiki", outcome: "search-failed" },
		async () => {
			const reply = await mount.producer.search(mount.db, actor, {
				query: query.slice(0, 200),
				phase,
				page,
				source: sourceInput(source),
			});
			if (reply.status !== "ok") {
				if (reply.error.code === "access_denied") return "denied";
				logSearchLost(reply.error.code);
				return "lost";
			}
			if (reply.value.status === "unavailable") return { status: "unavailable" };
			if (reply.value.status === "empty") return { status: "empty" };
			return {
				status: "results",
				hits: reply.value.results.map((article) => ({
					...listed(article),
					excerpt: article.snippet ?? article.excerpt,
				})),
				nextPage: reply.value.nextCursor,
			};
		},
		"lost",
	);
}

export const progressRoute = mutatingRoute(async function progressRoute(request: Request): Promise<Response> {
	const text = await request.text();
	if (text.length > 1000) return new Response(null, { status: 413 });
	const body = parseJson(text) as
		{ requestKey?: unknown; articleId?: unknown; fraction?: unknown; plantId?: unknown } | undefined;
	if (body === undefined) return new Response(null, { status: 400 });
	const actor = await viewerActor();
	if (!actor) return new Response(null, { status: 401 });
	const mount = wikiMount();
	try {
		const reply = await mount.producer.updateProgress(mount.db, actor, {
			requestKey: body.requestKey,
			input: {
				articleId: body.articleId,
				fraction: body.fraction,
				...(body.plantId ? { plantId: body.plantId } : {}),
			},
		});
		return new Response(null, { status: reply.status === "ok" && !reply.value.errorCode ? 204 : 409 });
	} catch (error) {
		if (!isTransient(error)) throw unexpected({ component: "wiki", outcome: "progress-beacon-failed" }, error);
		logFailure({ component: "wiki", outcome: "progress-beacon-failed" }, error);
		return new Response(null, { status: 400 });
	}
});

export function mountFor(actor: RequestActor | null) {
	if (!actor) return { status: "denied" as const };
	return { status: "ready" as const, actor, mount: wikiMount() };
}

export async function pdfRoute(request: Request): Promise<Response> {
	const articleId = new URL(request.url).searchParams.get("article") ?? "";
	if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(articleId)) return missingPage();
	const actor = await viewerActor();
	if (!actor) return new Response(null, { status: 401 });
	const mount = wikiMount();
	try {
		const [shown, made] = await Promise.all([
			mount.producer.getArticle(mount.db, actor, { articleId }),
			mount.producer.exportPdf(mount.db, actor, { articleId }),
		]);
		const article = shown.status === "ok" ? shown.value.article : null;
		if (!article || made.status !== "ok" || made.value.errorCode) return missingPage();
		if (made.value.bytes)
			return new Response(Buffer.from(made.value.bytes, "base64"), {
				headers: {
					...privateNoStore,
					"content-type": "application/pdf",
					"content-disposition": `attachment; filename="${pdfFilename(article.slug)}"`,
				},
			});
		if (made.value.html)
			return new Response(made.value.html, {
				headers: { ...privateNoStore, "content-type": "text/html; charset=utf-8" },
			});
		return missingPage();
	} catch (error) {
		if (!isTransient(error)) throw unexpected({ component: "wiki", outcome: "pdf-route-failed" }, error);
		logFailure({ component: "wiki", outcome: "pdf-route-failed" }, error);
		return new Response(null, { status: 503 });
	}
}
