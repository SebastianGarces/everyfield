import { createHash } from "node:crypto";
import type { Owner } from "@everyfield/contracts/common";
import { ownsStepKey } from "@everyfield/contracts/tasks";
import {
	feedbackGetMineRequest,
	feedbackListMineRequest,
	feedbackMine,
	feedbackMineList,
	feedbackSetMineRequest,
	organizationArticleCommand,
	organizationArticleResult,
	organizationDraft,
	organizationDraftRequest,
	upstreamReviewRequest,
	upstreamReviewResult,
	type OriginalArticle,
	type WikiReply,
} from "@everyfield/contracts/wiki";
import type { PeopleContext } from "@everyfield/contracts/people";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor, WriteTx } from "../access/session.ts";
import { organizationSeatContext } from "../access/organization-seat.ts";
import { queueJobsFor } from "../jobs/queue.ts";
import { stepsOf } from "../tasks/steps.ts";
import { corpusCtes } from "./corpus.ts";
import {
	GLOBAL,
	PAGE,
	claimedWrite,
	deny,
	meSql,
	ownWrite,
	parse,
	refused,
	runRead,
	runWrite,
	type Runner,
} from "./core.ts";

type OrgValue = z.infer<typeof organizationArticleResult>;
type Mine = z.infer<typeof feedbackMine>;

function mineValue(partial: Partial<Mine> & Pick<Mine, "articleId" | "currentVote" | "ownHistoryVotes">): Mine {
	return feedbackMine.parse({ phantomPlants: 0, foreignVoteBody: null, ...partial });
}
function orgValue(partial: Partial<OrgValue> = {}): OrgValue {
	return organizationArticleResult.parse({
		errorCode: null,
		publishedRevision: null,
		organizationId: null,
		additionalHistoryEntries: 0,
		publicationsAdded: 0,
		invalidationCalls: 0,
		state: null,
		...partial,
	});
}
function deniedOrg(): OrgValue {
	return orgValue({ errorCode: "editorial_access_denied" });
}
function orgEditor(authority: RequestActor, organizationId: string): Owner | null {
	const context = organizationSeatContext(authority);
	if (!context) return null;
	if (context.role !== "owner" && context.role !== "admin") return null;
	if (context.owner.id !== organizationId) return null;
	if (context.owner.organizationKind !== "sending_church" && context.owner.organizationKind !== "sending_network")
		return null;
	return context.owner;
}
const voteList = z.array(z.enum(["helpful", "unhelpful"]));
function votesOf(raw: unknown) {
	const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
	return voteList.parse(parsed ?? []);
}

export function getMine(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	const input = parse(feedbackGetMineRequest, raw);
	const context = authority.actor.context;
	const none = () => mineValue({ articleId: input.articleId, currentVote: null, ownHistoryVotes: [] });
	if (context.kind !== "seat" || context.owner.kind !== "plant") return runRead(async () => none());
	const owner = context.owner;
	return runRead(async () => {
		const result = await db.execute(sql`
			WITH ${meSql(authority, owner)}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				COALESCE((
					SELECT json_agg(a.result->>'currentVote' ORDER BY a.occurred_at, a.id)
					FROM audit_event a
					WHERE a.actor_id = (SELECT account_id FROM me)
						AND a.action = 'feedback.received'
						AND a.result->>'articleId' = ${input.articleId}
				), '[]'::json) AS votes`);
		const row = z.object({ allowed: z.boolean(), votes: z.unknown() }).parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const votes = votesOf(row.votes);
		return mineValue({
			articleId: input.articleId,
			currentVote: votes.at(-1) ?? null,
			ownHistoryVotes: votes,
		});
	});
}

export function listMine(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	const input = parse(feedbackListMineRequest, raw);
	const context = authority.actor.context;
	const none = { articles: [], total: 0, nextCursor: null };
	if (context.kind !== "seat" || context.owner.kind !== "plant")
		return runRead<z.output<typeof feedbackMineList>>(async () => none);
	const owner = context.owner;
	const page = input.page ?? 1;
	return runRead<z.output<typeof feedbackMineList>>(async () => {
		const result = await db.execute(sql`
			WITH ${corpusCtes({ authority, owner }, { kind: "current" })},
			votes AS (
				SELECT DISTINCT ON (a.result->>'articleId')
					a.result->>'articleId' AS article_id, a.result->>'currentVote' AS vote, a.occurred_at
				FROM audit_event a
				WHERE a.actor_id = (SELECT account_id FROM me) AND a.action = 'feedback.received'
					AND a.result->>'articleId' IS NOT NULL
				ORDER BY a.result->>'articleId', a.occurred_at DESC, a.id DESC
			),
			mine AS (
				SELECT p.article_id, p.revision_id, p.source_kind, p.title, p.slug, v.vote, v.occurred_at
				FROM votes v JOIN picked p ON p.article_id::text = v.article_id AND NOT p.hidden
				WHERE v.vote IS NOT NULL
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT count(*)::int FROM mine) AS total,
				COALESCE((
					SELECT json_agg(json_build_object(
						'articleId', m.article_id, 'revisionId', m.revision_id, 'sourceKind', m.source_kind,
						'title', m.title, 'slug', m.slug, 'vote', m.vote
					) ORDER BY m.occurred_at DESC, m.article_id)
					FROM (
						SELECT * FROM mine ORDER BY occurred_at DESC, article_id OFFSET ${(page - 1) * PAGE} LIMIT ${PAGE}
					) m
				), '[]'::json) AS articles`);
		const row = z
			.object({ allowed: z.boolean(), total: z.number().int(), articles: feedbackMineList.shape.articles })
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		return {
			articles: row.articles,
			total: row.total,
			nextCursor: page * PAGE < row.total ? String(page + 1) : null,
		};
	});
}

export function setMine(db: Database, authority: RequestActor, raw: unknown) {
	return saveVote(ownWrite(db, authority), authority, raw);
}
export async function setMineIn(tx: WriteTx, context: PeopleContext, raw: unknown) {
	const claimed = await claimedWrite(tx, context.session, context.selected);
	if (!claimed) return refused("access_denied");
	return saveVote(claimed.run, claimed.authority, raw);
}
function saveVote(run: Runner, authority: RequestActor, raw: unknown) {
	const input = parse(feedbackSetMineRequest, raw);
	const context = authority.actor.context;
	if (context.kind !== "seat" || context.owner.kind !== "plant") return Promise.resolve(refused("access_denied"));
	const owner = context.owner;
	return run(owner, "wiki.feedback.setMine", input, feedbackMine, async (tx) => {
		const result = await tx.execute(sql`
			WITH ${meSql(authority, owner)},
			prior AS (
				SELECT a.result->>'currentVote' AS vote, a.occurred_at, a.id
				FROM audit_event a
				WHERE a.actor_id = ${authority.actor.accountId}::uuid
					AND a.action = 'feedback.received'
					AND a.result->>'articleId' = ${input.input.articleId}
					AND EXISTS (SELECT FROM me)
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				COALESCE((SELECT json_agg(vote ORDER BY occurred_at, id) FROM prior), '[]'::json) AS votes`);
		const row = z.object({ allowed: z.boolean(), votes: z.unknown() }).parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const votes = [...votesOf(row.votes), input.input.vote];
		return mineValue({
			articleId: input.input.articleId,
			currentVote: input.input.vote,
			ownHistoryVotes: votes,
		});
	});
}

async function mutate(
	db: Database,
	authority: RequestActor,
	raw: unknown,
	mode: "add" | "edit" | "publish" | "hide",
): Promise<WikiReply<OrgValue>> {
	const parsed = organizationArticleCommand.safeParse(raw);
	if (!parsed.success) return refused("invalid_input");
	const input = parsed.data;
	const owner = orgEditor(authority, input.input.organizationId);
	if (!owner) return { status: "ok", value: deniedOrg() };
	if (input.input.adapter === "Evry") return { status: "ok", value: orgValue({ errorCode: "review_required" }) };
	if (mode !== "hide" && input.input.article)
		return writeOriginal(db, authority, owner, input, input.input.article, mode);
	if (mode !== "hide" && !input.input.body) return refused("invalid_input");
	const body = input.input.body ?? "";
	const contentHash = createHash("sha256").update(body).digest("hex");
	const operation = `wiki.organizationArticles.${mode}`;
	const steps = mode === "hide" ? undefined : input.input.steps;
	const stepsJson = steps ? JSON.stringify(steps) : null;
	const everyfield = new Set(stepsOf(input.input.articleId).map((s) => s.key));
	const notEveryfield = (steps ?? []).map((s) => s.key).filter((k) => !everyfield.has(k));
	const ownKeys = notEveryfield.filter((k) => ownsStepKey(owner.id, k));
	const heldEarlierKeys = notEveryfield.filter((k) => !ownsStepKey(owner.id, k));
	const keyed = notEveryfield.length
		? sql`SELECT NOT EXISTS (
				SELECT FROM unnest(${sql.param(heldEarlierKeys)}::text[]) k
				WHERE NOT EXISTS (
					SELECT FROM article_revision r CROSS JOIN LATERAL jsonb_array_elements(r.steps) s
					WHERE r.article_id = ${input.input.articleId}::uuid AND r.tenant_id = ${owner.id}::uuid
						AND r.steps IS NOT NULL AND s->>'key' = k
				)
			) AND NOT EXISTS (
				SELECT FROM article_revision r CROSS JOIN LATERAL jsonb_array_elements(r.steps) s
				WHERE r.tenant_id = ${owner.id}::uuid AND r.article_id <> ${input.input.articleId}::uuid
					AND r.steps IS NOT NULL AND s->>'key' = ANY(${sql.param(ownKeys)}::text[])
			) AS ok`
		: sql`SELECT true AS ok`;
	return runWrite(db, authority, owner, operation, input, organizationArticleResult, async (tx) => {
		if (mode === "hide") {
			const result = await tx.execute(sql`
				WITH ${meSql(authority, owner, true)},
				editor AS (
					SELECT id, revision::text AS revision
					FROM article_editor_state
					WHERE organization_id = ${owner.id}::uuid AND article_id = ${input.input.articleId}::uuid
					FOR UPDATE
				),
				updated AS (
					UPDATE article_editor_state e
					SET state = 'hide', revision = e.revision + 1
					FROM editor
					WHERE e.id = editor.id
						AND editor.revision = ${input.expectedRevision}
						AND EXISTS (SELECT FROM me)
					RETURNING e.state
				)
				SELECT
					EXISTS (SELECT FROM me) AS allowed,
					EXISTS (SELECT FROM editor) AS present,
					(SELECT revision FROM editor) AS stored_revision,
					(SELECT state FROM updated) AS state`);
			const row = z
				.object({
					allowed: z.boolean(),
					present: z.boolean(),
					stored_revision: z.string().nullable(),
					state: z.string().nullable(),
				})
				.parse(result.rows[0]);
			if (!row.allowed) deny("access_denied");
			if (!row.present || row.stored_revision !== input.expectedRevision) deny("conflict");
			if (row.state !== "hide") deny("conflict");
			return orgValue({ organizationId: owner.id, state: "hide" });
		}
		const result = await tx.execute(sql`
			WITH ${meSql(authority, owner, true)},
			base AS (
				SELECT r.id AS upstream_id, r.title, r.slug, r.excerpt, r.phase, r.position, r.section_id
				FROM article_revision r
				WHERE r.article_id = ${input.input.articleId}::uuid
					AND (
						r.tenant_id = ${owner.id}::uuid
						OR (r.tenant_id = ${GLOBAL}::uuid AND r.published_at IS NOT NULL)
					)
				ORDER BY (r.tenant_id = ${owner.id}::uuid) DESC, r.revision_number DESC
				LIMIT 1
			),
			editor AS (
				SELECT id, state, revision::text AS revision, current_revision_id, draft_revision_id, based_on_upstream_id
				FROM article_editor_state
				WHERE organization_id = ${owner.id}::uuid AND article_id = ${input.input.articleId}::uuid
				FOR UPDATE
			),
			keyed AS (${keyed}),
			prior AS (
				SELECT COALESCE(MAX(revision_number), 0) AS n,
					(SELECT steps FROM article_revision
						WHERE article_id = ${input.input.articleId}::uuid AND tenant_id = ${owner.id}::uuid
						ORDER BY revision_number DESC LIMIT 1) AS steps
				FROM article_revision
				WHERE article_id = ${input.input.articleId}::uuid AND tenant_id = ${owner.id}::uuid
			),
			ins AS (
				INSERT INTO article_revision (
					id, article_id, tenant_id, release_id, revision_number, upstream_revision_id, title, slug, excerpt,
					body, content_type, phase, position, content_hash, published_at, meaningful, meaningful_sequence, section_id,
					steps
				)
				SELECT
					gen_random_uuid(),
					${input.input.articleId}::uuid,
					${owner.id}::uuid,
					NULL,
					prior.n + 1,
					base.upstream_id,
					base.title,
					base.slug,
					base.excerpt,
					${body},
					'safe_nodes',
					base.phase,
					base.position,
					${contentHash},
					CASE WHEN ${mode} = 'publish' THEN clock_timestamp() ELSE NULL END,
					${mode === "publish"},
					prior.n + 1,
					base.section_id,
					COALESCE(${stepsJson}::jsonb, prior.steps)
				FROM base
				CROSS JOIN prior
				WHERE EXISTS (SELECT FROM me)
					AND (SELECT ok FROM keyed)
					AND (
						(NOT EXISTS (SELECT FROM editor) AND ${input.expectedRevision} = '0')
						OR (SELECT revision FROM editor) = ${input.expectedRevision}
					)
				RETURNING id, revision_number
			),
			saved AS (
				UPDATE article_editor_state e SET
					state = CASE
						WHEN ${mode} = 'publish' THEN 'published'
						WHEN e.state IN ('published', 'hide') THEN e.state
						ELSE 'draft'
					END,
					current_revision_id = CASE WHEN ${mode} = 'publish' THEN (SELECT id FROM ins) ELSE e.current_revision_id END,
					draft_revision_id = CASE WHEN ${mode} = 'publish' THEN NULL ELSE (SELECT id FROM ins) END,
					based_on_upstream_id = COALESCE(e.based_on_upstream_id, (SELECT upstream_id FROM base)),
					revision = e.revision + 1
				WHERE e.id = (SELECT id FROM editor) AND EXISTS (SELECT FROM ins)
				RETURNING e.state
			),
			created AS (
				INSERT INTO article_editor_state (
					id, organization_id, article_id, state, current_revision_id, draft_revision_id, based_on_upstream_id, revision
				)
				SELECT
					gen_random_uuid(),
					${owner.id}::uuid,
					${input.input.articleId}::uuid,
					CASE WHEN ${mode} = 'publish' THEN 'published' ELSE 'draft' END,
					CASE WHEN ${mode} = 'publish' THEN ins.id ELSE NULL END,
					CASE WHEN ${mode} = 'publish' THEN NULL ELSE ins.id END,
					(SELECT upstream_id FROM base),
					1
				FROM ins
				WHERE NOT EXISTS (SELECT FROM editor)
				RETURNING state
			)${
				mode === "publish"
					? sql`,
			embedding AS (${queueJobsFor(sql`FROM ins`, {
				kind: "wiki_embedding",
				tenant: sql`${owner.id}::uuid`,
				subject: sql`ins.id`,
				key: sql`'wiki_embedding/' || ins.id::text`,
				conflict: "skip",
			})})`
					: sql``
			}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				EXISTS (SELECT FROM base) AS has_base,
				(SELECT ok FROM keyed) AS keyed,
				EXISTS (SELECT FROM editor) AS has_editor,
				(SELECT revision FROM editor) AS stored_revision,
				(SELECT revision_number FROM ins) AS written_number,
				COALESCE((SELECT state FROM saved), (SELECT state FROM created)) AS state`);
		const row = z
			.object({
				allowed: z.boolean(),
				has_base: z.boolean(),
				keyed: z.boolean(),
				has_editor: z.boolean(),
				stored_revision: z.string().nullable(),
				written_number: z.number().int().nullable(),
				state: z.enum(["published", "hide", "draft", "inherited"]).nullable(),
			})
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		if (!row.has_base) deny("invalid_subject");
		if (!row.keyed) deny("invalid_input");
		const revisionOk = row.has_editor ? row.stored_revision === input.expectedRevision : input.expectedRevision === "0";
		if (!revisionOk || row.written_number == null || row.state == null) deny("conflict");
		return orgValue({
			publishedRevision: mode === "publish" ? row.written_number : null,
			organizationId: owner.id,
			additionalHistoryEntries: 1,
			state: row.state,
		});
	});
}

type OrgCommand = z.output<typeof organizationArticleCommand>;

function slugWords(title: string): string {
	const words = title
		.normalize("NFKD")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60)
		.replace(/-+$/, "");
	return words || "article";
}

function ownKeysCheck(owner: Owner, articleId: string, steps: readonly { key: string }[]): SQL {
	const keys = steps.map((s) => s.key);
	if (!keys.every((k) => ownsStepKey(owner.id, k))) return sql`SELECT false AS ok`;
	if (!keys.length) return sql`SELECT true AS ok`;
	return sql`SELECT NOT EXISTS (
		SELECT FROM article_revision r CROSS JOIN LATERAL jsonb_array_elements(r.steps) s
		WHERE r.tenant_id = ${owner.id}::uuid AND r.article_id <> ${articleId}::uuid
			AND r.steps IS NOT NULL AND s->>'key' = ANY(${sql.param(keys)}::text[])
	) AS ok`;
}

function writeOriginal(
	db: Database,
	authority: RequestActor,
	owner: Owner,
	input: OrgCommand,
	article: OriginalArticle,
	mode: "add" | "edit" | "publish",
): Promise<WikiReply<OrgValue>> {
	const title = article.title.trim();
	const excerpt = article.excerpt.trim() || null;
	const body = input.input.body ?? "";
	const steps = input.input.steps ?? [];
	if (!title) return Promise.resolve(refused("invalid_input"));
	if (mode === "publish" && (article.phase === null || !body.trim())) return Promise.resolve(refused("invalid_input"));
	const articleId = input.input.articleId;
	const publish = mode === "publish";
	const contentHash = createHash("sha256").update(body).digest("hex");
	const words = `${slugWords(title)}-${articleId.slice(0, 8)}`;
	return runWrite(
		db,
		authority,
		owner,
		`wiki.organizationArticles.${mode}`,
		input,
		organizationArticleResult,
		async (tx) => {
			const result = await tx.execute(sql`
			WITH ${meSql(authority, owner, true)},
			item AS (
				SELECT id, kind, tenant_id FROM reference_item WHERE id = ${articleId}::uuid
			),
			section AS (
				SELECT id, canonical_key FROM reference_item
				WHERE id = ${article.sectionId}::uuid AND kind = 'section' AND tenant_id = ${GLOBAL}::uuid
			),
			editor AS (
				SELECT id, state, revision::text AS revision
				FROM article_editor_state
				WHERE organization_id = ${owner.id}::uuid AND article_id = ${articleId}::uuid
				FOR UPDATE
			),
			prior AS (
				SELECT COALESCE(MAX(revision_number), 0) AS n,
					(SELECT slug FROM article_revision
						WHERE article_id = ${articleId}::uuid AND tenant_id = ${owner.id}::uuid
						ORDER BY revision_number LIMIT 1) AS slug
				FROM article_revision
				WHERE article_id = ${articleId}::uuid AND tenant_id = ${owner.id}::uuid
			),
			keyed AS (${ownKeysCheck(owner, articleId, steps)}),
			checked AS (
				SELECT
					EXISTS (SELECT FROM me)
					AND (
						NOT EXISTS (SELECT FROM item)
						OR EXISTS (SELECT FROM item WHERE kind = 'article' AND tenant_id = ${owner.id}::uuid)
					)
					AND NOT EXISTS (
						SELECT FROM article_revision g WHERE g.article_id = ${articleId}::uuid AND g.tenant_id <> ${owner.id}::uuid
					)
					AND EXISTS (SELECT FROM section)
					AND (SELECT ok FROM keyed)
					AND (
						(NOT EXISTS (SELECT FROM editor) AND ${input.expectedRevision} = '0')
						OR (SELECT revision FROM editor) = ${input.expectedRevision}
					) AS ok
			),
			item_ins AS (
				INSERT INTO reference_item (id, kind, canonical_key, tenant_id)
				SELECT ${articleId}::uuid, 'article', ${owner.id}::text || '/' || ${articleId}::text, ${owner.id}::uuid
				WHERE (SELECT ok FROM checked) AND NOT EXISTS (SELECT FROM item)
				RETURNING id
			),
			ins AS (
				INSERT INTO article_revision (
					id, article_id, tenant_id, release_id, revision_number, upstream_revision_id, title, slug, excerpt,
					body, content_type, phase, position, content_hash, published_at, meaningful, meaningful_sequence, section_id,
					steps
				)
				SELECT
					gen_random_uuid(), ${articleId}::uuid, ${owner.id}::uuid, NULL, prior.n + 1, NULL, ${title},
					COALESCE(prior.slug, section.canonical_key || '/' || ${words}), ${excerpt}, ${body}, 'safe_nodes',
					${article.phase}, 0, ${contentHash},
					CASE WHEN ${publish} THEN clock_timestamp() ELSE NULL END,
					${publish}, prior.n + 1, section.id, ${JSON.stringify(steps)}::jsonb
				FROM prior CROSS JOIN section
				WHERE (SELECT ok FROM checked)
				RETURNING id, revision_number, slug
			),
			saved AS (
				UPDATE article_editor_state e SET
					state = CASE WHEN ${publish} THEN 'published' WHEN e.state = 'published' THEN 'published' ELSE 'draft' END,
					current_revision_id = CASE WHEN ${publish} THEN (SELECT id FROM ins) ELSE e.current_revision_id END,
					draft_revision_id = CASE WHEN ${publish} THEN NULL ELSE (SELECT id FROM ins) END,
					revision = e.revision + 1
				WHERE e.id = (SELECT id FROM editor) AND EXISTS (SELECT FROM ins)
				RETURNING e.state
			),
			created AS (
				INSERT INTO article_editor_state (
					id, organization_id, article_id, state, current_revision_id, draft_revision_id, based_on_upstream_id, revision
				)
				SELECT
					gen_random_uuid(), ${owner.id}::uuid, ${articleId}::uuid,
					CASE WHEN ${publish} THEN 'published' ELSE 'draft' END,
					CASE WHEN ${publish} THEN ins.id ELSE NULL END,
					CASE WHEN ${publish} THEN NULL ELSE ins.id END,
					NULL, 1
				FROM ins
				WHERE NOT EXISTS (SELECT FROM editor)
				RETURNING state
			)${
				publish
					? sql`,
			embedding AS (${queueJobsFor(sql`FROM ins`, {
				kind: "wiki_embedding",
				tenant: sql`${owner.id}::uuid`,
				subject: sql`ins.id`,
				key: sql`'wiki_embedding/' || ins.id::text`,
				conflict: "skip",
			})})`
					: sql``
			}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT ok FROM checked) AS ok,
				EXISTS (SELECT FROM editor) AS has_editor,
				(SELECT revision FROM editor) AS stored_revision,
				(SELECT revision_number FROM ins) AS written_number,
				(SELECT slug FROM ins) AS slug,
				(SELECT count(*)::int FROM item_ins) AS items,
				COALESCE((SELECT state FROM saved), (SELECT state FROM created)) AS state`);
			const row = z
				.object({
					allowed: z.boolean(),
					ok: z.boolean(),
					has_editor: z.boolean(),
					stored_revision: z.string().nullable(),
					written_number: z.number().int().nullable(),
					slug: z.string().nullable(),
					items: z.number().int(),
					state: z.enum(["published", "draft"]).nullable(),
				})
				.parse(result.rows[0]);
			if (!row.allowed) deny("access_denied");
			const revisionOk = row.has_editor
				? row.stored_revision === input.expectedRevision
				: input.expectedRevision === "0";
			if (!revisionOk) deny("conflict");
			if (!row.ok || row.written_number == null || row.state == null || row.slug == null) deny("invalid_input");
			return orgValue({
				publishedRevision: publish ? row.written_number : null,
				organizationId: owner.id,
				additionalHistoryEntries: 1,
				state: row.state,
				slug: row.slug,
			});
		},
	);
}

export function addOrganizationArticle(db: Database, authority: RequestActor, raw: unknown) {
	return mutate(db, authority, raw, "add");
}
export function editOrganizationArticle(db: Database, authority: RequestActor, raw: unknown) {
	return mutate(db, authority, raw, "edit");
}
export function hideOrganizationArticle(db: Database, authority: RequestActor, raw: unknown) {
	return mutate(db, authority, raw, "hide");
}
export function publishOrganizationArticle(db: Database, authority: RequestActor, raw: unknown) {
	return mutate(db, authority, raw, "publish");
}

export function getOrganizationDraft(db: Database, authority: RequestActor, raw: unknown) {
	const input = parse(organizationDraftRequest, raw);
	const owner = orgEditor(authority, input.organizationId);
	if (!owner)
		return Promise.resolve({
			status: "ok" as const,
			value: {
				errorCode: "editorial_access_denied",
				articleId: input.articleId,
				organizationId: null,
				body: null,
				revisionNumber: null,
				state: null,
			} satisfies z.output<typeof organizationDraft>,
		});
	return runRead(async () => {
		const result = await db.execute(sql`
			WITH ${meSql(authority, owner, true)}
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				e.state,
				r.body,
				r.revision_number
			FROM article_editor_state e
			LEFT JOIN article_revision r ON r.id = e.draft_revision_id AND r.tenant_id = e.organization_id
			WHERE e.organization_id = ${owner.id}::uuid
				AND e.article_id = ${input.articleId}::uuid
				AND EXISTS (SELECT FROM me)`);
		const row = result.rows[0];
		if (!row) {
			const allowed = await db.execute(sql`
				WITH ${meSql(authority, owner, true)}
				SELECT EXISTS (SELECT FROM me) AS allowed`);
			if (!z.object({ allowed: z.boolean() }).parse(allowed.rows[0]).allowed) deny("access_denied");
			return organizationDraft.parse({
				errorCode: null,
				articleId: input.articleId,
				organizationId: owner.id,
				body: null,
				revisionNumber: null,
				state: null,
			});
		}
		const parsed = z
			.object({
				allowed: z.boolean(),
				state: z.enum(["published", "hide", "draft", "inherited"]).nullable(),
				body: z.string().nullable(),
				revision_number: z.number().int().nullable(),
			})
			.parse(row);
		if (!parsed.allowed) deny("access_denied");
		return {
			errorCode: null,
			articleId: input.articleId,
			organizationId: owner.id,
			body: parsed.body,
			revisionNumber: parsed.revision_number,
			state: parsed.state,
		} satisfies z.output<typeof organizationDraft>;
	});
}

export function emitUpstreamReview(db: Database, authority: RequestActor, raw: unknown) {
	const input = parse(upstreamReviewRequest, raw);
	const context = authority.actor.context;
	const owner = context.kind === "seat" ? context.owner : { kind: "account" as const, id: authority.actor.accountId };
	const plantId = context.kind === "seat" && context.owner.kind === "plant" ? context.owner.id : null;
	return runWrite(db, authority, owner, "wiki.emitUpstreamReview", input, upstreamReviewResult, async (tx) => {
		const result = await tx.execute(sql`
			WITH ${meSql(authority, owner)},
			globals AS (
				SELECT r.id, r.title, r.meaningful_sequence, r.revision_number
				FROM article_revision r
				WHERE r.article_id = ${input.input.articleId}::uuid
					AND r.tenant_id = ${GLOBAL}::uuid
					AND r.published_at IS NOT NULL
					AND EXISTS (SELECT FROM me)
			),
			custom AS (
				SELECT
					e.organization_id,
					COALESCE(
						(SELECT g.revision_number FROM globals g WHERE g.id = e.based_on_upstream_id),
						(SELECT MIN(revision_number) FROM globals)
					) AS forked
				FROM article_editor_state e
				WHERE e.article_id = ${input.input.articleId}::uuid
					AND e.state <> 'inherited'
			),
			editors AS (
				SELECT c.organization_id AS tenant_id, s.account_id, g.id AS revision_id, g.title, g.meaningful_sequence
				FROM custom c
				JOIN globals g ON g.revision_number > c.forked
				JOIN seat s ON s.organization_id = c.organization_id
					AND s.role IN ('owner', 'admin')
					AND s.ended_at IS NULL
					AND s.accepted_at <= clock_timestamp()
			),
			reader AS (
				SELECT ${plantId}::uuid AS tenant_id, ${authority.actor.accountId}::uuid AS account_id,
					g.id AS revision_id, g.title, g.meaningful_sequence
				FROM globals g
				WHERE ${plantId}::uuid IS NOT NULL
					AND g.revision_number > (SELECT MIN(revision_number) FROM globals)
			),
			inserted AS (
				INSERT INTO notice (
					tenant_id, recipient_id, category, purpose, logical_key, source_record_id, source_revision,
					title, eligible_at, created_at
				)
				SELECT n.tenant_id, n.account_id, 'reference_update', 'reference_update',
					n.tenant_id::text || '/wiki_upstream_review/' || n.revision_id::text || '/' || n.meaningful_sequence::text || '/published',
					n.tenant_id, n.meaningful_sequence, n.title, clock_timestamp(), clock_timestamp()
				FROM (
					SELECT * FROM editors
					UNION ALL
					SELECT * FROM reader
				) n
				ON CONFLICT (recipient_id, logical_key) DO NOTHING
				RETURNING recipient_id
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				COALESCE((SELECT json_agg(DISTINCT recipient_id) FROM inserted), '[]'::json) AS recipients,
				(SELECT count(*)::int FROM inserted) AS cues`);
		const row = z
			.object({ allowed: z.boolean(), recipients: z.unknown(), cues: z.number().int() })
			.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		const recipients = z
			.array(z.uuid())
			.parse(typeof row.recipients === "string" ? JSON.parse(row.recipients) : row.recipients);
		return {
			inAppCues: row.cues,
			emailIntents: 0,
			autoAdoptions: 0,
			recipientIds: recipients,
		} satisfies z.output<typeof upstreamReviewResult>;
	});
}
