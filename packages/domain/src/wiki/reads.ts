import {
	articleRequest,
	contextGuideRequest,
	guideResult,
	humanCredit,
	listArticlesRequest,
	listResult,
	navigationRequest,
	navigationResult,
	neighborsResult,
	previewResult,
	publicPreviewRequest,
	readingRecentRequest,
	recentResult,
	relatedArticles,
	recommendRequest,
	recommendResult,
	referenceExcerptRequest,
	excerptResult,
	exportResult,
	resumeResult,
	searchRequest,
	searchResult,
	statsResult,
	stepsAround,
	tocResult,
	treeModel,
	wikiArticle,
	wikiBlocks,
	type SourceView,
	type Step,
	type WikiArticle,
	type WikiReply,
} from "@everyfield/contracts/wiki";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import {
	DAILY_QUERY_CAP_USD,
	EmbeddingRefusal,
	recordSpend,
	tokensFor,
	wikiQueryEmbedder,
	type WikiQueryEmbedder,
} from "@everyfield/reference/wiki-embedding";
import "server-only";
import { z } from "zod";
import type { Owner } from "@everyfield/contracts/common";
import type { RequestActor } from "../access/session.ts";
import { asLogWord, logLine } from "../log.ts";
import { foundationArticles } from "../onboarding/reading.ts";
import {
	articleJson,
	catalogQuery,
	corpusCtes,
	navigationJson,
	navigationQuery,
	pageQuery,
	visibleBodySql,
	type CorpusAccess,
} from "./corpus.ts";
import { articleHeadings, namedSection, sectionExcerpt } from "./excerpt.ts";
import { guideFor } from "./guides.ts";
import { pdfFilename, printHtml, type PdfRenderer } from "./pdf.ts";
import { deny, GLOBAL, meSql, PAGE, parse, pgCode, runRead, selectedOwner } from "./core.ts";

const loaded = z.object({
	allowed: z.boolean(),
	churches: z.array(z.uuid()).nullable(),
	networks: z.array(z.uuid()).nullable(),
	order_revision: z.string(),
	total: z.coerce.number().int(),
	plant_phase: z.number().int().nullable(),
	articles: z.array(z.record(z.string(), z.unknown())).nullable(),
});

function stripNodes(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(stripNodes).filter((item) => !scriptNode(item));
	if (!value || typeof value !== "object") return value;
	const out: Record<string, unknown> = {};
	for (const [key, child] of Object.entries(value)) {
		if (key === "script" || key === "import") continue;
		out[key] = stripNodes(child);
	}
	return out;
}
function scriptNode(value: unknown): boolean {
	if (!value || typeof value !== "object" || !("type" in value)) return false;
	const type = (value as { type?: unknown }).type;
	return type === "script" || type === "import" || type === "mdxjsEsm";
}
function displayBody(contentType: unknown, hidden: unknown, body: unknown): string | null {
	if (hidden === true || body == null) return null;
	const text = String(body);
	if (contentType !== "safe_nodes") return text;
	try {
		return JSON.stringify(stripNodes(JSON.parse(text)));
	} catch {
		return text;
	}
}
function present(raw: Record<string, unknown>): WikiArticle {
	const body = displayBody(raw.contentType, raw.hidden, raw.body);
	return wikiArticle.parse({
		...raw,
		body,
		phase: raw.phase == null ? null : Number(raw.phase),
		position: Number(raw.position),
		revisionNumber: Number(raw.revisionNumber),
		meaningfulSequence: Number(raw.meaningfulSequence),
		encodedSlug: encodeURIComponent(String(raw.slug ?? "")),
		snippet: raw.snippet == null ? null : String(raw.snippet),
	});
}
function sourceOf(source: SourceView | undefined): SourceView {
	return source ?? { kind: "current" };
}
async function readPage(
	db: Database | Transaction,
	access: CorpusAccess,
	source: SourceView,
	page: number,
	where: SQL = sql`true`,
) {
	const result = await db.execute(pageQuery(access, source, page, where));
	const row = loaded.parse(result.rows[0]);
	if (!row.allowed) deny("access_denied");
	const articles = (row.articles ?? []).map(present);
	const nextCursor = page * PAGE < row.total ? String(page + 1) : null;
	return { row, articles, nextCursor };
}
function listValue(articles: WikiArticle[], nextCursor: string | null, row: z.infer<typeof loaded>) {
	return {
		articles,
		total: row.total,
		nextCursor,
		churches: row.churches ?? [],
		networks: row.networks ?? [],
		orderRevision: row.order_revision,
	} satisfies z.output<typeof listResult>;
}
function accessFor(authority: RequestActor, owner = selectedOwner(authority)): CorpusAccess {
	return { authority, owner };
}

export function listArticles(
	db: Database,
	authority: RequestActor,
	raw: unknown,
): Promise<WikiReply<z.infer<typeof listResult>>> {
	return runRead(async () => {
		const input = parse(listArticlesRequest, raw);
		const page = await readPage(db, accessFor(authority), sourceOf(input.source), input.page ?? 1);
		return listValue(page.articles, page.nextCursor, page.row);
	});
}
export function getArticle(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(articleRequest, raw);
		const page = await readPage(
			db,
			accessFor(authority),
			sourceOf(input.source),
			1,
			sql`p.article_id = ${input.articleId}::uuid`,
		);
		const article = page.articles[0] ?? null;
		return {
			article,
			errorCode: article ? null : ("content_access_denied" as const),
		};
	});
}
export function bookmarksList(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(listArticlesRequest, raw);
		const page = await readPage(
			db,
			accessFor(authority),
			sourceOf(input.source),
			input.page ?? 1,
			sql`NOT p.hidden AND EXISTS (
				SELECT FROM reading r
				WHERE r.account_id = (SELECT account_id FROM me) AND r.article_id = p.article_id AND r.bookmarked
			)`,
		);
		return listValue(page.articles, page.nextCursor, page.row);
	});
}
const PLAIN_TEXT_STEPS: readonly [string, string, string][] = [
	["^[ \\t]*(```|~~~).*$", "", "gn"],
	["</?[A-Za-z][^>]*>", " ", "g"],
	["!?\\[([^]]*)\\]\\([^)]*\\)", "\\1", "g"],
	["^[ \\t]{0,3}#{1,6}([ \\t]+|$)", "", "gn"],
	["^[ \\t|:*_-]+$", "", "gn"],
	["^[ \\t]*(>[ \\t]?)+", "", "gn"],
	["^[ \\t]*([-*+]|[0-9]+[.)])[ \\t]+", "", "gn"],
	["[*`~]+|\\m_+|_+\\M", "", "g"],
	["\\\\([[:punct:]])", "\\1", "g"],
	["[|[:space:]]+", " ", "g"],
];
function plainText(text: SQL): SQL {
	return sql`btrim(${PLAIN_TEXT_STEPS.reduce(
		(inner, [pattern, replacement, flags]) => sql`regexp_replace(${inner}, ${pattern}, ${replacement}, ${flags})`,
		text,
	)})`;
}
const MEANING_PASSAGES = 40;
const MEANING_DISTANCE = 0.7;
const BLEND = 60;
const HEADLINE = "MaxFragments=1, MinWords=5, MaxWords=20";
const SNIPPET_WORDS = 20;
const SPACES = "\\s+";
const PARTIAL_WORD = "^\\S*\\s+";
const probeRow = z.object({
	allowed: z.boolean(),
	profile: z.string().nullable(),
	dimensions: z.number().int().nullable(),
	spent: z.coerce.number(),
});
const MEANING_VECTOR = "public.vector(1536)";
type Meaning = { vector: string };

function meaningSkipped(reason: string): null {
	logLine({ component: "wiki", outcome: "meaning-skipped", reason: asLogWord(reason) });
	return null;
}
async function meaningOf(
	db: Database | Transaction,
	authority: RequestActor,
	owner: Owner,
	embedder: WikiQueryEmbedder,
	query: string,
): Promise<Meaning | null> {
	const probe = probeRow.parse(
		(
			await db.execute(sql`WITH ${meSql(authority, owner)}
				SELECT EXISTS (SELECT FROM me) AS allowed, rel.embedding_profile AS profile,
					rel.embedding_dimensions AS dimensions,
					COALESCE((
						SELECT usage FROM embedding_spend
						WHERE day = (clock_timestamp() AT TIME ZONE 'UTC')::date AND purpose = 'query'
					), 0) AS spent
				FROM (SELECT 1) one
				LEFT JOIN LATERAL (
					SELECT r.embedding_profile, r.embedding_dimensions
					FROM reference_activation a JOIN reference_release r ON r.id = a.release_id
					ORDER BY a.activation_number DESC LIMIT 1
				) rel ON true`)
		).rows[0],
	);
	if (!probe.allowed || probe.profile !== embedder.profile || probe.dimensions !== embedder.dimensions) return null;
	if (probe.spent >= tokensFor(DAILY_QUERY_CAP_USD)) return meaningSkipped("daily_limit");
	let embedded: Awaited<ReturnType<WikiQueryEmbedder["embed"]>>;
	try {
		embedded = await embedder.embed(query);
	} catch (error) {
		if (!(error instanceof EmbeddingRefusal)) return meaningSkipped("embedding_failed");
		await recordSpend(db, "query", error.usageTokens);
		return meaningSkipped(error.code);
	}
	await recordSpend(db, "query", embedded.tokens);
	return { vector: `[${embedded.vector.join(",")}]` };
}
function meaningSql(meaning: Meaning | null, phase: number | null): SQL {
	if (!meaning)
		return sql`SELECT NULL::uuid AS article_id, NULL::text AS content, NULL::float8 AS distance WHERE false`;
	const type = sql.raw(MEANING_VECTOR);
	const distance = sql`ps.embedding::${type} OPERATOR(public.<=>) ${meaning.vector}::${type}`;
	return sql`
		SELECT DISTINCT ON (p.article_id) p.article_id,
			CASE WHEN m.ordinal = 0 THEN m.content ELSE regexp_replace(m.content, ${PARTIAL_WORD}, '') END AS content,
			m.distance
		FROM (
			SELECT ps.revision_id, ps.ordinal, ps.content, ${distance} AS distance
			FROM passage ps
			WHERE (
					ps.release_id = (SELECT release_id FROM release)
					OR (ps.release_id IS NULL AND ps.tenant_id IN (SELECT org_id FROM links))
				)
				AND public.vector_dims(ps.embedding) = 1536
			ORDER BY ${distance}
			LIMIT ${MEANING_PASSAGES}
		) m
		JOIN picked p ON p.revision_id = m.revision_id
		WHERE m.distance <= ${MEANING_DISTANCE}
			AND NOT p.hidden
			AND (${phase === null}::boolean OR p.phase = ${phase ?? 0})
		ORDER BY p.article_id, m.distance`;
}

export async function search(
	db: Database | Transaction,
	authority: RequestActor,
	raw: unknown,
	embedder: WikiQueryEmbedder | null = wikiQueryEmbedder(process.env),
) {
	return runRead(async () => {
		const input = parse(searchRequest, raw);
		const access = accessFor(authority);
		const source = sourceOf(input.source);
		if (input.query.trim() === "") {
			const gate = await db.execute(
				sql`WITH ${meSql(authority, access.owner)} SELECT EXISTS (SELECT FROM me) AS allowed`,
			);
			if (!z.object({ allowed: z.boolean() }).parse(gate.rows[0]).allowed) deny("access_denied");
			return { status: "empty", results: [], nextCursor: null } satisfies z.output<typeof searchResult>;
		}
		const page = input.page ?? 1;
		const offset = (page - 1) * PAGE;
		const phase = input.phase ?? null;
		const meaning = embedder ? await meaningOf(db, authority, access.owner, embedder, input.query) : null;
		const words = sql`websearch_to_tsquery('english', ${input.query})`;
		try {
			const result = await db.transaction(async (tx) => {
				await tx.execute(
					meaning
						? sql`SELECT set_config('lock_timeout','1s',true), set_config('hnsw.iterative_scan','relaxed_order',true)`
						: sql`SELECT set_config('lock_timeout','1s',true)`,
				);
				return tx.execute(sql`WITH ${corpusCtes(access, source)},
					keyword AS (
						SELECT p.article_id, ts_rank(r.search_vector, ${words}) AS text_rank
						FROM picked p
						JOIN article_revision r ON r.id = p.revision_id
						WHERE NOT p.hidden
							AND (${phase === null}::boolean OR p.phase = ${phase ?? 0})
							AND r.search_vector @@ ${words}
					),
					meaning AS (${meaningSql(meaning, phase)}),
					scored AS (
						SELECT p.*, k.article_id IS NOT NULL AS keyword_hit, m.content AS meaning_text,
							COALESCE(k.position = 1, false) AS keyword_first,
							COALESCE(1.0 / (${BLEND} + k.position), 0) + COALESCE(1.0 / (${BLEND} + m.position), 0) AS blend
						FROM picked p
						LEFT JOIN (
							SELECT article_id, row_number() OVER (ORDER BY text_rank DESC, article_id) AS position FROM keyword
						) k ON k.article_id = p.article_id
						LEFT JOIN (
							SELECT article_id, content, row_number() OVER (ORDER BY distance, article_id) AS position FROM meaning
						) m ON m.article_id = p.article_id
						WHERE k.article_id IS NOT NULL OR m.article_id IS NOT NULL
					)
					SELECT
						EXISTS (SELECT FROM me) AS allowed,
						(SELECT count(*)::int FROM scored) AS total,
						COALESCE((
							SELECT json_agg(${articleJson()} ORDER BY p.keyword_first DESC, p.blend DESC, p.article_id)
							FROM (
								SELECT s.*, CASE WHEN s.keyword_hit
									THEN ts_headline('english', ${plainText(sql`coalesce(wiki_search_words(s.content_type, s.body), s.excerpt, s.title, '')`)}, ${words}, ${HEADLINE})
									ELSE array_to_string((regexp_split_to_array(${plainText(sql`s.meaning_text`)}, ${SPACES}))[1:${SNIPPET_WORDS}::int], ' ')
								END AS snippet
								FROM (
									SELECT * FROM scored
									ORDER BY keyword_first DESC, blend DESC, article_id
									OFFSET ${offset} LIMIT ${PAGE}
								) s
							) p
							LEFT JOIN reading rd ON rd.account_id = (SELECT account_id FROM me) AND rd.article_id = p.article_id
							LEFT JOIN LATERAL (
								SELECT v.source_credit FROM reference_version v
								WHERE v.item_id = p.article_id
								ORDER BY v.version_number DESC LIMIT 1
							) cr ON true
						), '[]'::json) AS articles`);
			});
			const row = z
				.object({
					allowed: z.boolean(),
					total: z.coerce.number().int(),
					articles: z.array(z.record(z.string(), z.unknown())).nullable(),
				})
				.parse(result.rows[0]);
			if (!row.allowed) deny("access_denied");
			const results = (row.articles ?? []).map(present);
			if (!results.length)
				return { status: "empty", results: [], nextCursor: null } satisfies z.output<typeof searchResult>;
			return {
				status: "results",
				results,
				nextCursor: page * PAGE < row.total ? String(page + 1) : null,
			} satisfies z.output<typeof searchResult>;
		} catch (error) {
			const code = pgCode(error);
			if (code === "55P03" || code === "57014")
				return { status: "unavailable", results: null } satisfies z.output<typeof searchResult>;
			throw error;
		}
	});
}
function groupName(article: { sectionKey: string; phase: number | null }): string {
	const key = article.sectionKey.toLowerCase();
	if (key.includes("framework")) return "Frameworks";
	if (key.includes("reference")) return "Reference";
	if (key.includes("resource")) return "Resources";
	if (article.phase != null) return `Journey ${article.phase}`;
	return "Getting started";
}
const navRow = z.object({
	articleId: z.uuid(),
	revisionId: z.uuid(),
	sourceKind: z.enum(["church", "network", "global"]),
	hidden: z.boolean(),
	title: z.string(),
	slug: z.string(),
	phase: z.coerce.number().int().nullable(),
	sectionKey: z.string(),
	originalBy: z.string().nullable(),
});
function articleLink({
	articleId,
	revisionId,
	sourceKind,
	title,
	slug,
}: Omit<z.infer<typeof navRow>, "sectionKey" | "originalBy">) {
	return { articleId, revisionId, sourceKind, title, slug };
}
function foundationsFirst(articles: z.infer<typeof navRow>[], access: CorpusAccess) {
	if (access.owner.kind !== "account") return articles;
	const rank = (id: string) => {
		const at = foundationArticles.indexOf(id);
		return at === -1 ? foundationArticles.length : at;
	};
	return articles.toSorted((a, b) => rank(a.articleId) - rank(b.articleId));
}
function navGroups(rows: z.infer<typeof navRow>[], access: CorpusAccess) {
	const groups = new Map<string, z.infer<typeof navRow>[]>();
	for (const article of foundationsFirst(rows, access)) {
		const name = groupName(article);
		groups.set(name, [...(groups.get(name) ?? []), article]);
	}
	return navigationResult.parse({
		groups: [...groups.entries()].map(([name, items]) => ({
			name,
			articles: items.map((item) => ({
				...articleLink(item),
				hidden: item.hidden,
				encodedSlug: encodeURIComponent(item.slug),
				phase: item.phase,
				originalBy: item.originalBy,
			})),
		})),
	}).groups;
}
export function navigation(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(navigationRequest, raw);
		const access = accessFor(authority);
		const result = await db.execute(navigationQuery(access, sourceOf(input.source)));
		const row = z.object({ allowed: z.boolean(), articles: z.array(navRow).nullable() }).parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		return { groups: navGroups(row.articles ?? [], access) } satisfies z.output<typeof navigationResult>;
	});
}
export function articleNeighbors(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(articleRequest, raw);
		const access = accessFor(authority);
		const result = await db.execute(sql`WITH ${corpusCtes(access, sourceOf(input.source))}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT related_ids FROM picked WHERE article_id = ${input.articleId}::uuid AND NOT hidden) AS related,
				${navigationJson()} AS articles`);
		const row = z
			.object({ allowed: z.boolean(), related: z.array(z.uuid()).nullable(), articles: z.array(navRow) })
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const value: z.output<typeof neighborsResult> = {
			previous: null,
			next: null,
			related: [],
			errorCode: row.related ? null : "content_access_denied",
		};
		if (!row.related) return value;
		const groups = navGroups(row.articles, access);
		const byId = new Map(row.articles.map((article) => [article.articleId, article]));
		const steps = stepsAround(treeModel(groups, new Set()), input.articleId);
		const stepOf = (step: Step | null) => {
			const article = step && byId.get(step.id);
			return article ? { ...articleLink(article), group: step.group } : null;
		};
		return {
			...value,
			previous: stepOf(steps.previous),
			next: stepOf(steps.next),
			related: relatedArticles(groups, row.related).map(articleLink),
		};
	});
}
export function tableOfContents(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(articleRequest, raw);
		const page = await readPage(
			db,
			accessFor(authority),
			sourceOf(input.source),
			1,
			sql`p.article_id = ${input.articleId}::uuid`,
		);
		const article = page.articles[0] ?? null;
		return {
			headings: article?.body ? articleHeadings(article.contentType, article.body) : [],
			errorCode: article ? null : "content_access_denied",
		} satisfies z.output<typeof tocResult>;
	});
}
const guideRow = z.object({
	articleId: z.uuid(),
	revisionId: z.uuid(),
	sourceKind: z.enum(["church", "network", "global"]),
	title: z.string(),
	slug: z.string(),
	contentType: z.enum(["safe_mdx", "safe_nodes"]),
	body: z.string().nullable(),
});
const noGuide = {
	found: false,
	missing: true,
	citation: null,
	articleId: null,
	revisionId: null,
	sourceKind: null,
	title: null,
	slug: null,
	body: null,
};
export function contextGuide(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(contextGuideRequest, raw);
		const access = accessFor(authority);
		const entry = guideFor(input.route);
		if (!entry) {
			const result = await db.execute(
				sql`WITH ${meSql(authority, access.owner)} SELECT EXISTS (SELECT FROM me) AS allowed`,
			);
			if (!z.object({ allowed: z.boolean() }).parse(result.rows[0]).allowed) deny("access_denied");
			return guideResult.parse(noGuide);
		}
		const result = await db.execute(sql`WITH ${corpusCtes(access, { kind: "current" })}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(
					SELECT json_build_object(
						'articleId', p.article_id,
						'revisionId', p.revision_id,
						'sourceKind', p.source_kind,
						'title', p.title,
						'slug', p.slug,
						'contentType', p.content_type,
						'body', ${visibleBodySql()}
					)
					FROM picked p
					WHERE p.article_id = (SELECT g.article_id FROM global_rev g WHERE g.slug = ${entry.slug} LIMIT 1)
				) AS article`);
		const row = z.object({ allowed: z.boolean(), article: guideRow.nullable() }).parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const article = row.article;
		if (!article?.body) return guideResult.parse(noGuide);
		const body = displayBody(article.contentType, false, article.body) ?? "";
		const section = namedSection(article.contentType, body, entry.heading);
		return {
			found: true,
			missing: false,
			citation: section === null ? null : entry.heading,
			articleId: article.articleId,
			revisionId: article.revisionId,
			sourceKind: article.sourceKind,
			title: article.title,
			slug: article.slug,
			body: section ?? sectionExcerpt(article.contentType, body),
		} satisfies z.output<typeof guideResult>;
	});
}
export function referenceExcerpt(db: Database, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(referenceExcerptRequest, raw);
		const page = await readPage(
			db,
			accessFor(authority),
			sourceOf(input.source),
			1,
			sql`p.article_id = ${input.articleId}::uuid`,
		);
		const article = page.articles[0];
		if (!article?.body)
			return excerptResult.parse({ excerpt: null, errorCode: article ? null : "content_access_denied" });
		return {
			excerpt: input.heading
				? namedSection(article.contentType, article.body, input.heading)
				: sectionExcerpt(article.contentType, article.body),
			errorCode: null,
		} satisfies z.output<typeof excerptResult>;
	});
}
export function readingRecent(
	db: Database | Transaction,
	authority: RequestActor,
	raw: unknown,
	history: "all" | "unfinished" = "all",
) {
	return runRead(async () => {
		const input = parse(readingRecentRequest, raw ?? {});
		const page = input.page ?? 1;
		const access = accessFor(authority);
		const result = await db.execute(sql`WITH ${corpusCtes(access, { kind: "current" })},
			viewed AS (
				SELECT p.*, NULL::text AS snippet, r.last_viewed_at
				FROM picked p
				JOIN reading r ON r.article_id = p.article_id AND r.account_id = (SELECT account_id FROM me)
				WHERE r.last_viewed_at IS NOT NULL AND NOT p.hidden
					${history === "unfinished" ? sql`AND r.completed_at IS NULL` : sql``}
			),
			recent AS (
				SELECT * FROM viewed ORDER BY last_viewed_at DESC, article_id OFFSET ${(page - 1) * PAGE} LIMIT ${PAGE}
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT count(*)::int FROM viewed) AS total,
				COALESCE((
					SELECT json_agg(${articleJson({ body: false })} ORDER BY p.last_viewed_at DESC, p.article_id)
					FROM recent p
					LEFT JOIN reading rd ON rd.account_id = (SELECT account_id FROM me) AND rd.article_id = p.article_id
					LEFT JOIN LATERAL (
						SELECT v.source_credit FROM reference_version v WHERE v.item_id = p.article_id
						ORDER BY v.version_number DESC LIMIT 1
					) cr ON true
				), '[]'::json) AS articles`);
		const row = z
			.object({
				allowed: z.boolean(),
				total: z.number().int(),
				articles: z.array(z.record(z.string(), z.unknown())).nullable(),
			})
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		return {
			articles: (row.articles ?? []).map(present),
			total: row.total,
			nextCursor: page * PAGE < row.total ? String(page + 1) : null,
		} satisfies z.output<typeof recentResult>;
	});
}
export async function readingResume(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	const recent = await readingRecent(db, authority, raw ?? {});
	if (recent.status !== "ok") return recent;
	return {
		status: "ok" as const,
		value: { article: recent.value.articles[0] ?? null } satisfies z.output<typeof resumeResult>,
	};
}
export function readingStats(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		parse(z.strictObject({}).optional(), raw ?? {});
		const access = accessFor(authority);
		const owner = access.owner;
		const result = await db.execute(sql`WITH ${corpusCtes(access, { kind: "current" })},
			disc AS (
				SELECT article_id, slug, meaningful_sequence FROM global_rev
				WHERE article_id = ANY(${sql.param(foundationArticles)}::uuid[])
			),
			caller AS (
				SELECT d.article_id, d.slug,
					COALESCE(rd.observed_fraction, 0)::text AS ratio,
					(rd.completed_at IS NOT NULL AND rd.observed_fraction > 0.80) AS completed
				FROM disc d
				LEFT JOIN reading rd ON rd.article_id = d.article_id AND rd.account_id = (SELECT account_id FROM me)
			),
			owner_seat AS (
				SELECT s.account_id FROM seat s
				WHERE ${owner.kind} = 'plant'
					AND s.plant_id = ${owner.id}::uuid
					AND s.role = 'owner'
					AND s.ended_at IS NULL
					AND s.accepted_at <= clock_timestamp()
				ORDER BY s.accepted_at
				LIMIT 1
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT pl.phase FROM plant pl WHERE ${owner.kind} = 'plant' AND pl.id = ${owner.id}::uuid) AS phase,
				COALESCE((SELECT json_agg(json_build_object(
					'articleId', article_id, 'slug', slug, 'ratio', ratio, 'completed', completed
				) ORDER BY slug) FROM caller), '[]'::json) AS articles,
				COALESCE((SELECT bool_and(completed) AND count(*) > 0 FROM caller), false) AS caller_complete,
				COALESCE((
					SELECT bool_and(rd.completed_at IS NOT NULL AND rd.observed_fraction > 0.80)
						AND count(d.article_id) = (SELECT count(*) FROM disc)
						AND (SELECT count(*) FROM disc) > 0
					FROM disc d
					JOIN owner_seat o ON true
					LEFT JOIN reading rd ON rd.article_id = d.article_id AND rd.account_id = o.account_id
				), false) AS owner_complete,
				COALESCE((
					SELECT bool_or(rd.completed_at IS NOT NULL AND d.meaningful_sequence > rd.last_read_meaningful_sequence)
					FROM disc d
					JOIN owner_seat o ON true
					JOIN reading rd ON rd.article_id = d.article_id AND rd.account_id = o.account_id
				), false) AS owner_reread,
				EXISTS (
					SELECT FROM seat s
					WHERE s.account_id = (SELECT account_id FROM me)
						AND s.ended_at IS NULL
						AND s.accepted_at <= clock_timestamp()
						AND s.role <> 'member'
						AND ${owner.kind} = 'plant'
						AND s.plant_id = ${owner.id}::uuid
				) AS seated_lead`);
		const row = z
			.object({
				allowed: z.boolean(),
				phase: z.number().int().nullable(),
				articles: z.array(
					z.object({ articleId: z.uuid(), slug: z.string(), ratio: z.string(), completed: z.boolean() }),
				),
				caller_complete: z.boolean(),
				owner_complete: z.boolean(),
				owner_reread: z.boolean(),
				seated_lead: z.boolean(),
			})
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		return {
			discoveryComplete: row.caller_complete,
			ownerRereadRequired: row.owner_reread,
			qualifyingReader: row.caller_complete && row.seated_lead,
			completionAtRatio: { owner: row.owner_complete, caller: row.caller_complete },
			phase: row.phase,
			articles: row.articles,
		} satisfies z.output<typeof statsResult>;
	});
}
export function recommendForPhase(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(recommendRequest, raw);
		const access = accessFor(authority);
		const where =
			input.phase == null
				? sql`(${access.owner.kind} <> 'plant' OR p.phase = (SELECT phase FROM plant WHERE id = ${access.owner.id}::uuid))`
				: sql`p.phase = ${input.phase}`;
		const result = await db.execute(catalogQuery(access, sourceOf(input.source), where, { body: false }));
		const row = z
			.object({
				allowed: z.boolean(),
				plant_phase: z.number().int().nullable(),
				discovery_planter: z.boolean(),
				articles: z.array(z.record(z.string(), z.unknown())).nullable(),
			})
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const articles = (row.articles ?? []).map(present);
		const discovery = input.phase == null && row.discovery_planter;
		return {
			phase: input.phase ?? row.plant_phase,
			articles: discovery ? discoverySuggestions(articles) : articles,
		} satisfies z.output<typeof recommendResult>;
	});
}
function finished(article: WikiArticle) {
	return article.completed && Number(article.observedFraction) > 0.8;
}
function discoverySuggestions(articles: readonly WikiArticle[]) {
	const open = articles.filter((article) => !article.hidden && !finished(article));
	const foundations = foundationArticles.flatMap((id) => open.filter((article) => article.articleId === id));
	if (foundations.length > 0) return foundations;
	const next = open.filter((article) => article.phase === 1);
	return next.length > 0 ? next : open;
}
const CRAWLER = /facebookexternalhit|Twitterbot|Slackbot|LinkedInBot|Googlebot|bingbot/i;
function isCrawler(userAgent: string | undefined): boolean {
	if (!userAgent) return false;
	return userAgent === "crawler" || CRAWLER.test(userAgent);
}
function wikiPath(path: string): boolean {
	return /^\/wiki(\/|$)/.test(path);
}
function preview(value: {
	publicPreviewAllowed: boolean;
	crawler: boolean;
	title: string | null;
	excerpt?: string | null;
}) {
	return previewResult.parse({ excerpt: null, ...value });
}
export async function publicPreviewMetadata(_db: Database, raw: unknown) {
	const input = parse(publicPreviewRequest, raw);
	const allowed = wikiPath(input.path);
	return {
		status: "ok" as const,
		value: preview({
			publicPreviewAllowed: allowed,
			crawler: isCrawler(input.userAgent),
			title: allowed ? "Wiki" : null,
		}),
	};
}
export async function renderGlobalPreview(db: Database, raw: unknown) {
	const input = parse(publicPreviewRequest, raw);
	const allowed = wikiPath(input.path);
	const crawler = isCrawler(input.userAgent);
	if (!allowed) return { status: "ok" as const, value: preview({ publicPreviewAllowed: false, crawler, title: null }) };
	let slug = "";
	try {
		slug = decodeURIComponent(input.path.replace(/^\/wiki\/?/, "").replace(/\/$/, ""));
	} catch {
		return { status: "ok" as const, value: preview({ publicPreviewAllowed: false, crawler, title: null }) };
	}
	if (!slug) return { status: "ok" as const, value: preview({ publicPreviewAllowed: true, crawler, title: "Wiki" }) };
	const result = await db.execute(sql`WITH release AS (
			SELECT a.release_id FROM reference_activation a ORDER BY a.activation_number DESC LIMIT 1
		)
		SELECT r.title, r.excerpt
		FROM article_revision r
		JOIN release rel ON r.release_id = rel.release_id
		WHERE r.tenant_id = ${GLOBAL}::uuid
			AND r.content_type = 'safe_mdx'
			AND r.published_at IS NOT NULL
			AND r.slug = ${slug}
		ORDER BY r.revision_number DESC
		LIMIT 1`);
	const row = z.object({ title: z.string(), excerpt: z.string().nullable() }).safeParse(result.rows[0]);
	return {
		status: "ok" as const,
		value: preview({
			publicPreviewAllowed: true,
			crawler,
			title: row.success ? row.data.title : null,
			excerpt: row.success ? row.data.excerpt : null,
		}),
	};
}

function deniedExport() {
	return {
		bytes: null,
		html: null,
		errorCode: "content_access_denied",
		fontFailureOffersPrintFallback: false,
	} satisfies z.output<typeof exportResult>;
}
function exportMeta(article: WikiArticle) {
	return {
		filename: pdfFilename(article.slug),
		credit: article.sourceKind === "global" ? humanCredit(article.credit) : null,
	};
}
async function visibleBody(db: Database, authority: RequestActor, raw: unknown) {
	const input = parse(articleRequest, raw);
	const page = await readPage(
		db,
		accessFor(authority),
		sourceOf(input.source),
		1,
		sql`p.article_id = ${input.articleId}::uuid`,
	);
	const article = page.articles[0];
	if (!article || article.hidden || article.body == null) return null;
	return { ...article, body: article.body };
}
export function exportPdf(db: Database, authority: RequestActor, raw: unknown, render: PdfRenderer) {
	return runRead(async () => {
		const article = await visibleBody(db, authority, raw);
		if (!article) return deniedExport();
		const meta = exportMeta(article);
		const blocks = wikiBlocks(article.contentType, article.body);
		try {
			const bytes = Buffer.from(render(article.title, blocks, meta)).toString("base64");
			return {
				bytes,
				html: null,
				errorCode: null,
				fontFailureOffersPrintFallback: false,
			} satisfies z.output<typeof exportResult>;
		} catch {
			return {
				bytes: null,
				html: printHtml(article.title, blocks, meta),
				errorCode: null,
				fontFailureOffersPrintFallback: true,
			} satisfies z.output<typeof exportResult>;
		}
	});
}
export function printArticle(db: Database, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const article = await visibleBody(db, authority, raw);
		if (!article) return deniedExport();
		const meta = exportMeta(article);
		return {
			bytes: null,
			html: printHtml(article.title, wikiBlocks(article.contentType, article.body), meta),
			errorCode: null,
			fontFailureOffersPrintFallback: false,
		} satisfies z.output<typeof exportResult>;
	});
}

const pickedStepsRow = z.object({
	source_id: z.uuid(),
	source_kind: z.enum(["church", "network", "global"]),
	state: z.string(),
	name: z.string().nullable(),
	steps: z.unknown(),
	slug: z.string(),
	title: z.string(),
});
type PickedSteps = {
	source: { kind: "global" } | { kind: "organization"; organizationId: string; name: string };
	steps: unknown;
	slug: string;
	title: string;
};
export async function pickedSteps(
	db: Pick<Database, "execute">,
	access: CorpusAccess,
	articleId: string,
	source: SourceView,
): Promise<PickedSteps | null> {
	const result = await db.execute(sql`WITH ${corpusCtes(access, source)}
		SELECT p.source_id, p.source_kind, p.state, o.name, p.slug, p.title, CASE WHEN p.hidden THEN '[]'::jsonb ELSE r.steps END AS steps
		FROM picked p
		LEFT JOIN article_revision r ON r.id = p.revision_id AND r.tenant_id = p.source_id AND p.state = 'published'
		LEFT JOIN organization o ON o.id = p.source_id
		WHERE p.article_id = ${articleId}::uuid AND NOT (p.order_required AND p.source_kind = 'church')`);
	if (!result.rows[0]) return null;
	const row = pickedStepsRow.parse(result.rows[0]);
	const article = { slug: row.slug, title: row.title };
	if (row.source_kind === "global" || row.state === "inherited" || row.name === null || row.steps === null)
		return { source: { kind: "global" }, steps: null, ...article };
	return {
		source: { kind: "organization", organizationId: row.source_id, name: row.name },
		steps: row.steps,
		...article,
	};
}
