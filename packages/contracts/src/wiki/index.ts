import { z } from "zod";
import { commandEnvelope } from "../common/writes.ts";
import { requestKey, safeError, type Reply } from "../common/values.ts";
import { phaseNumber as phase } from "../phases/index.ts";
import { stepList } from "../tasks/index.ts";

export const wikiError = safeError;
export type WikiError = z.infer<typeof wikiError>;
export type WikiReply<T> = Reply<T, WikiError>;

export const sourceView = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("current") }),
	z.strictObject({ kind: z.literal("global") }),
	z.strictObject({ kind: z.literal("organization"), organizationId: z.uuid() }),
]);
export type SourceView = z.infer<typeof sourceView>;

const page = z.number().int().min(1).max(1000);
const sourceKind = z.enum(["church", "network", "global"]);
const fraction = z.string().regex(/^(?:0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/);

export const wikiArticle = z.strictObject({
	articleId: z.uuid(),
	sourceId: z.uuid(),
	sourceKind,
	hidden: z.boolean(),
	state: z.enum(["published", "hidden", "inherited", "source_order_required"]),
	body: z.string().nullable(),
	title: z.string(),
	slug: z.string(),
	excerpt: z.string().nullable(),
	phase: phase.nullable(),
	position: z.number().int(),
	revisionId: z.uuid(),
	revisionNumber: z.number().int(),
	meaningful: z.boolean(),
	meaningfulSequence: z.number().int(),
	contentType: z.enum(["safe_mdx", "safe_nodes"]),
	parentArticleId: z.uuid().nullable(),
	sectionKey: z.string(),
	publishedAt: z.string().nullable(),
	updatedLabel: z.boolean(),
	completed: z.boolean(),
	observedFraction: z.string(),
	bookmarked: z.boolean(),
	alternates: z.array(
		z.strictObject({
			sourceId: z.uuid(),
			sourceKind,
			state: z.enum(["published", "hidden", "inherited"]),
			title: z.string(),
		}),
	),
	credit: z.string(),
	relatedIds: z.array(z.uuid()),
	encodedSlug: z.string(),
	snippet: z.string().nullable(),
	originalBy: z.string().nullable(),
});
export type WikiArticle = z.infer<typeof wikiArticle>;

const listFields = {
	source: sourceView.optional(),
	page: page.optional(),
};
export const listArticlesRequest = z.strictObject(listFields);
export const articleRequest = z.strictObject({
	articleId: z.uuid(),
	source: sourceView.optional(),
});
export const searchRequest = z.strictObject({
	query: z.string().max(200),
	phase: phase.nullable().optional(),
	page: page.optional(),
	source: sourceView.optional(),
});
export const navigationRequest = z.strictObject({ source: sourceView.optional() });
export const contextGuideRequest = z.strictObject({
	route: z.string().min(1).max(200),
	source: sourceView.optional(),
});
export const referenceExcerptRequest = z.strictObject({
	articleId: z.uuid(),
	heading: z.string().max(200).optional(),
	source: sourceView.optional(),
});
export const recommendRequest = z.strictObject({
	phase: phase.optional(),
	source: sourceView.optional(),
});
export const publicPreviewRequest = z.strictObject({
	path: z.string().min(1).max(500),
	userAgent: z.string().max(500).optional(),
});
export const updateProgressRequest = z.strictObject({
	requestKey,
	input: z.strictObject({
		articleId: z.uuid(),
		fraction,
		plantId: z.uuid().optional(),
	}),
});
export const recordViewRequest = z.strictObject({
	requestKey,
	input: z.strictObject({
		articleId: z.uuid(),
		plantId: z.uuid().optional(),
	}),
});
export const setBookmarkRequest = commandEnvelope(
	z.strictObject({
		articleId: z.uuid(),
		desired: z.boolean(),
	}),
);
export const setSourceOrderRequest = commandEnvelope(
	z.strictObject({
		churches: z.array(z.uuid()).max(50),
		networks: z.array(z.uuid()).max(50),
	}),
);

export const listResult = z.strictObject({
	articles: z.array(wikiArticle),
	total: z.number().int().nonnegative(),
	nextCursor: z.string().nullable(),
	churches: z.array(z.uuid()),
	networks: z.array(z.uuid()),
	orderRevision: z.string(),
});
export const searchResult = z.discriminatedUnion("status", [
	z.strictObject({
		status: z.literal("results"),
		results: z.array(wikiArticle).max(20),
		nextCursor: z.string().nullable(),
	}),
	z.strictObject({
		status: z.literal("empty"),
		results: z.array(wikiArticle).max(0),
		nextCursor: z.null(),
	}),
	z.strictObject({
		status: z.literal("unavailable"),
		results: z.null(),
	}),
]);
export const navigationResult = z.strictObject({
	groups: z.array(
		z.strictObject({
			name: z.string(),
			articles: z.array(
				z.strictObject({
					articleId: z.uuid(),
					revisionId: z.uuid(),
					sourceKind,
					hidden: z.boolean(),
					title: z.string(),
					slug: z.string(),
					encodedSlug: z.string(),
					phase: phase.nullable(),
					originalBy: z.string().nullable(),
				}),
			),
		}),
	),
});
const articleLink = z.strictObject({
	articleId: z.uuid(),
	revisionId: z.uuid(),
	sourceKind,
	title: z.string(),
	slug: z.string(),
});
const articleStep = articleLink.extend({ group: z.string() });
export const neighborsResult = z.strictObject({
	previous: articleStep.nullable(),
	next: articleStep.nullable(),
	related: z.array(articleLink),
	errorCode: z.literal("content_access_denied").nullable(),
});
export const tocResult = z.strictObject({
	headings: z.array(z.strictObject({ level: z.union([z.literal(2), z.literal(3)]), text: z.string() })),
	errorCode: z.literal("content_access_denied").nullable(),
});
export const guideResult = z.strictObject({
	found: z.boolean(),
	missing: z.boolean(),
	citation: z.string().nullable(),
	articleId: z.uuid().nullable(),
	revisionId: z.uuid().nullable(),
	sourceKind: sourceKind.nullable(),
	title: z.string().nullable(),
	slug: z.string().nullable(),
	body: z.string().nullable(),
});
export const excerptResult = z.strictObject({
	excerpt: z.string().nullable(),
	errorCode: z.literal("content_access_denied").nullable(),
});
export const recommendResult = z.strictObject({
	phase: phase.nullable(),
	articles: z.array(wikiArticle),
});
export const previewResult = z.strictObject({
	publicPreviewAllowed: z.boolean(),
	crawler: z.boolean(),
	title: z.string().nullable(),
	excerpt: z.string().nullable(),
});
export const readingResult = z.strictObject({
	errorCode: z.literal("content_access_denied").nullable(),
	written: z.boolean(),
	revision: z.string(),
	completed: z.boolean(),
	observedFraction: z.string(),
	bookmarked: z.boolean(),
	meaningfulUpdateLabel: z.boolean(),
	earnedCreditRetained: z.boolean(),
});
export const sourceOrderResult = z.strictObject({
	errorCode: z.enum(["access_denied", "invalid_source_order", "revision_conflict", "source_order_required"]).nullable(),
	historyAdded: z.number().int().nonnegative(),
	churches: z.array(z.uuid()),
	networks: z.array(z.uuid()),
	revision: z.string(),
	orderUnchanged: z.boolean(),
});
export const defaultSourceChoice = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("preferred") }),
	z.strictObject({ kind: z.literal("global") }),
	z.strictObject({ kind: z.literal("organization"), organizationId: z.uuid() }),
]);
export type DefaultSourceChoice = z.infer<typeof defaultSourceChoice>;
export const setDefaultSourceRequest = z.strictObject({
	requestKey,
	input: z.strictObject({ source: defaultSourceChoice }),
});
export const defaultSourceResult = z.strictObject({
	errorCode: z.enum(["access_denied", "source_unavailable"]).nullable(),
});
export const defaultSourceOption = z.strictObject({
	organizationId: z.uuid().nullable(),
	name: z.string(),
});
export const defaultSourceView = z.strictObject({
	options: z.array(defaultSourceOption),
	chosen: defaultSourceChoice,
	preferred: z.string(),
	plant: z.string(),
	lapsed: z.string().nullable(),
});
export type DefaultSourceView = z.infer<typeof defaultSourceView>;
export const exportResult = z.strictObject({
	bytes: z.string().nullable(),
	html: z.string().nullable(),
	errorCode: z.literal("content_access_denied").nullable(),
	fontFailureOffersPrintFallback: z.boolean(),
});
export const statsResult = z.strictObject({
	discoveryComplete: z.boolean(),
	ownerRereadRequired: z.boolean(),
	qualifyingReader: z.boolean(),
	completionAtRatio: z.strictObject({ owner: z.boolean(), caller: z.boolean() }),
	phase: phase.nullable(),
	articles: z.array(
		z.strictObject({
			articleId: z.uuid(),
			slug: z.string(),
			ratio: z.string(),
			completed: z.boolean(),
		}),
	),
});
export const readingRecentRequest = z.strictObject({ page: page.optional() });
export const recentResult = z.strictObject({
	articles: z.array(wikiArticle),
	total: z.number().int().nonnegative(),
	nextCursor: z.string().nullable(),
});
export const resumeResult = z.strictObject({ article: wikiArticle.nullable() });

export const feedbackVote = z.enum(["helpful", "unhelpful"]);
export const feedbackMine = z.strictObject({
	articleId: z.uuid(),
	currentVote: feedbackVote.nullable(),
	ownHistoryVotes: z.array(feedbackVote),
	phantomPlants: z.number().int().nonnegative(),
	foreignVoteBody: z.string().nullable(),
});
export const feedbackGetMineRequest = z.strictObject({ articleId: z.uuid() });
export const feedbackListMineRequest = z.strictObject({ page: page.optional() });
export const feedbackMineList = z.strictObject({
	articles: z.array(articleLink.extend({ vote: feedbackVote })),
	total: z.number().int().nonnegative(),
	nextCursor: z.string().nullable(),
});
export const feedbackSetMineRequest = commandEnvelope(z.strictObject({ articleId: z.uuid(), vote: feedbackVote }));

export const organizationArticleError = z.enum(["editorial_access_denied", "review_required", "revision_conflict"]);
export const organizationArticleResult = z.strictObject({
	errorCode: organizationArticleError.nullable(),
	publishedRevision: z.number().int().nullable(),
	organizationId: z.uuid().nullable(),
	additionalHistoryEntries: z.number().int().nonnegative(),
	publicationsAdded: z.number().int().nonnegative(),
	invalidationCalls: z.number().int().nonnegative(),
	state: z.enum(["published", "hide", "draft", "inherited"]).nullable(),
	slug: z.string().optional(),
});
export const ORGANIZATION_BODY_LIMIT = { visible: 20_000, stored: 100_000 } as const;

export function visibleBodyLength(body: string): number {
	let parsed: unknown;
	try {
		parsed = JSON.parse(body);
	} catch {
		return body.length;
	}
	const doc = parsed as { format?: unknown } | null;
	if (!doc || typeof doc !== "object" || doc.format !== "everyfield-editor-v1") return body.length;
	let length = 0;
	const walk = (value: unknown): void => {
		if (Array.isArray(value)) return value.forEach(walk);
		if (!value || typeof value !== "object") return;
		for (const [key, child] of Object.entries(value)) {
			if (typeof child === "string" && (key === "text" || key === "label" || key === "source")) length += child.length;
			else walk(child);
		}
	};
	walk(parsed);
	return length;
}

export function organizationBodyFits(body: string): boolean {
	return body.length <= ORGANIZATION_BODY_LIMIT.stored && visibleBodyLength(body) <= ORGANIZATION_BODY_LIMIT.visible;
}

export function humanCredit(credit: string | null | undefined): string | null {
	const text = credit?.trim() ?? "";
	if (!text || /^(church|network|global):/i.test(text)) return null;
	if (z.uuid().safeParse(text).success) return null;
	if (/\.(json|mdx?|ya?ml|txt|pdf)\b|\bdocs\/|@[0-9a-f]{7,}|\b[0-9a-f]{40,}\b/i.test(text)) return null;
	return text;
}

export const ORIGINAL_ARTICLE_LIMIT = { title: 160, excerpt: 300 } as const;
export const originalArticle = z.strictObject({
	title: z.string().max(ORIGINAL_ARTICLE_LIMIT.title),
	phase: phase.nullable(),
	sectionId: z.uuid(),
	excerpt: z.string().max(ORIGINAL_ARTICLE_LIMIT.excerpt),
});
export type OriginalArticle = z.infer<typeof originalArticle>;

export const organizationArticleCommand = commandEnvelope(
	z.strictObject({
		articleId: z.uuid(),
		organizationId: z.string().min(1).max(80),
		body: z.string().refine(organizationBodyFits, "The article is too long to save.").optional(),
		steps: stepList.optional(),
		article: originalArticle.optional(),
		adapter: z.enum(["Evry", "human"]).optional(),
		cachePath: z.string().max(400).optional(),
	}),
);
export const organizationDraftRequest = z.strictObject({
	articleId: z.uuid(),
	organizationId: z.string().min(1).max(80),
});
export const organizationDraft = z.strictObject({
	errorCode: z.literal("editorial_access_denied").nullable(),
	articleId: z.uuid(),
	organizationId: z.uuid().nullable(),
	body: z.string().nullable(),
	revisionNumber: z.number().int().nullable(),
	state: z.enum(["published", "hide", "draft", "inherited"]).nullable(),
});
const ownState = z.enum(["published", "hide", "draft"]);
export const organizationArticlesRequest = z.strictObject({ slug: z.string().max(400).optional() });
export const organizationArticles = z.strictObject({
	organizationName: z.string(),
	canWrite: z.boolean(),
	articles: z.array(
		z.strictObject({
			articleId: z.uuid(),
			slug: z.string(),
			title: z.string(),
			phase: phase.nullable(),
			state: ownState,
			original: z.boolean(),
		}),
	),
	sections: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
	editing: originalArticle
		.extend({
			articleId: z.uuid(),
			slug: z.string(),
			body: z.string(),
			steps: stepList,
			revision: z.string(),
			state: ownState,
		})
		.nullable(),
});
export type OrganizationArticles = z.infer<typeof organizationArticles>;

export const sharingPrompt = z.strictObject({
	organizationId: z.uuid(),
	organizationKind: z.enum(["sending_church", "sending_network"]),
	name: z.string(),
	relationshipId: z.uuid(),
	revision: z.string(),
	consentRevision: z.string(),
});
export type SharingPrompt = z.infer<typeof sharingPrompt>;
export const sharingPromptsResult = z.strictObject({ prompts: z.array(sharingPrompt) });
export const dismissSharingPromptRequest = z.strictObject({ organizationId: z.uuid() });
export const sharingPromptDismissed = z.strictObject({ outcome: z.enum(["changed", "noop"]) });

export const upstreamReviewRequest = commandEnvelope(z.strictObject({ articleId: z.uuid() }));
export const upstreamReviewResult = z.strictObject({
	inAppCues: z.number().int().nonnegative(),
	emailIntents: z.number().int().nonnegative(),
	autoAdoptions: z.number().int().nonnegative(),
	recipientIds: z.array(z.uuid()),
});

export * from "./diagram.ts";
export * from "./blocks.ts";
export * from "./tree.ts";
export * from "./pages.ts";
export * from "./sections.ts";
