import type { Database } from "@everyfield/db/client";
import "server-only";
import type { RequestActor } from "../access/session.ts";
import { helveticaPdf, type PdfRenderer } from "./pdf.ts";
import {
	articleNeighbors,
	bookmarksList,
	contextGuide,
	exportPdf,
	getArticle,
	listArticles,
	navigation,
	printArticle,
	publicPreviewMetadata,
	readingRecent,
	readingResume,
	readingStats,
	recommendForPhase,
	referenceExcerpt,
	renderGlobalPreview,
	search,
	tableOfContents,
} from "./reads.ts";
import {
	addOrganizationArticle,
	editOrganizationArticle,
	emitUpstreamReview,
	getMine,
	getOrganizationDraft,
	listMine,
	hideOrganizationArticle,
	publishOrganizationArticle,
	setMine,
	setMineIn,
} from "./editorial.ts";
import { readDefaultSource, setDefaultSource } from "./defaults.ts";
import { dismissSharingPrompt, listOrganizationArticles, readSharingPrompts } from "./organization.ts";
import { recordView, setBookmark, setBookmarkIn, setSourceOrder, updateProgress } from "./writes.ts";
import { getReadingRevision, listCompletedArticles, listOrganizationNames, readEditorState } from "./page.ts";

export const wikiEffects = { setBookmark: setBookmarkIn, setMine: setMineIn };

export { articleHeadings, namedSection, sectionExcerpt } from "./excerpt.ts";
export { runDueWikiEmbedding, wikiPassageEmbedder } from "./embedding.ts";

export type { StoredEditor } from "./page.ts";
export type WikiConfig = { renderPdf?: PdfRenderer };

export function createWikiProducer(config: WikiConfig = {}) {
	const render = config.renderPdf ?? helveticaPdf;
	return {
		listArticles,
		getArticle,
		search,
		navigation,
		articleNeighbors,
		tableOfContents,
		contextGuide,
		referenceExcerpt,
		readingRecent,
		readingResume,
		readingStats,
		recommendForPhase,
		publicPreviewMetadata,
		renderGlobalPreview,
		bookmarksList,
		exportPdf: (db: Database, authority: RequestActor, raw: unknown) => exportPdf(db, authority, raw, render),
		printArticle,
		setBookmark,
		recordView,
		updateProgress,
		setSourceOrder,
		readDefaultSource,
		setDefaultSource,
		getMine,
		listMine,
		setMine,
		addOrganizationArticle,
		editOrganizationArticle,
		hideOrganizationArticle,
		publishOrganizationArticle,
		getOrganizationDraft,
		listOrganizationArticles,
		readSharingPrompts,
		dismissSharingPrompt,
		emitUpstreamReview,
		readEditorState,
		getReadingRevision,
		listCompletedArticles,
		listOrganizationNames,
	};
}
