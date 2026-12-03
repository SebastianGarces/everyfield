import { stepList } from "@everyfield/contracts/tasks";
import {
	dismissSharingPromptRequest,
	organizationArticles,
	organizationArticlesRequest,
	sharingPromptDismissed,
	sharingPromptsResult,
	wikiSectionName,
} from "@everyfield/contracts/wiki";
import type { Database, Transaction } from "@everyfield/db/client";
import { sql } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { organizationSeatContext } from "../access/organization-seat.ts";
import { deny, GLOBAL, meSql, parse, runRead } from "./core.ts";

const PROMPT_SECTION = "wiki_sharing_prompt";

const listRow = z.object({
	allowed: z.boolean(),
	name: z.string(),
	articles: z.unknown(),
	sections: z.unknown(),
	editing: z.unknown(),
});
const json = (raw: unknown) => (typeof raw === "string" ? JSON.parse(raw) : raw);
const sectionRows = z.array(z.object({ id: z.string(), key: z.string() }));
const namedSections = (raw: unknown) =>
	sectionRows
		.parse(json(raw))
		.map((s) => ({ id: s.id, name: wikiSectionName(s.key) ?? "Unnamed section" }))
		.sort((a, b) => a.name.localeCompare(b.name, "en"));

export function listOrganizationArticles(db: Database | Transaction, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(organizationArticlesRequest, raw);
		const context = organizationSeatContext(authority);
		if (!context) deny("access_denied");
		const owner = context.owner;
		const canWrite =
			(context.role === "owner" || context.role === "admin") &&
			(owner.organizationKind === "sending_church" || owner.organizationKind === "sending_network");
		const result = await db.execute(sql`
			WITH ${meSql(authority, owner)},
			own AS (
				SELECT e.article_id, e.state, e.revision::text AS revision, r.title, r.slug, r.phase, r.excerpt, r.section_id,
					r.body, r.steps,
					NOT EXISTS (
						SELECT FROM article_revision g WHERE g.article_id = e.article_id AND g.tenant_id = ${GLOBAL}::uuid
					) AS original
				FROM article_editor_state e
				JOIN article_revision r ON r.tenant_id = e.organization_id AND r.id = CASE
					WHEN ${canWrite} THEN COALESCE(e.draft_revision_id, e.current_revision_id)
					ELSE e.current_revision_id
				END
				WHERE e.organization_id = ${owner.id}::uuid
					AND e.state IN ('published', 'hide', 'draft')
					AND EXISTS (SELECT FROM me)
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT name FROM organization WHERE id = ${owner.id}::uuid) AS name,
				COALESCE((
					SELECT json_agg(json_build_object(
						'articleId', o.article_id, 'slug', o.slug, 'title', o.title, 'phase', o.phase,
						'state', o.state, 'original', o.original
					) ORDER BY o.original DESC, o.title, o.article_id)
					FROM own o
				), '[]'::json) AS articles,
				COALESCE((
					SELECT json_agg(json_build_object('id', i.id, 'key', i.canonical_key) ORDER BY i.canonical_key)
					FROM reference_item i
					WHERE ${canWrite} AND i.kind = 'section' AND i.tenant_id = ${GLOBAL}::uuid AND EXISTS (SELECT FROM me)
				), '[]'::json) AS sections,
				(
					SELECT json_build_object(
						'articleId', o.article_id, 'slug', o.slug, 'title', o.title, 'phase', o.phase,
						'sectionId', o.section_id, 'excerpt', COALESCE(o.excerpt, ''), 'body', o.body,
						'steps', COALESCE(o.steps, '[]'::jsonb), 'revision', o.revision, 'state', o.state
					)
					FROM own o
					WHERE ${canWrite} AND o.original AND o.slug = ${input.slug ?? null}::text
					LIMIT 1
				) AS editing`);
		const row = listRow.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		return organizationArticles.parse({
			organizationName: row.name,
			canWrite,
			articles: json(row.articles),
			sections: namedSections(row.sections),
			editing: row.editing == null ? null : { ...json(row.editing), steps: stepList.parse(json(row.editing).steps) },
		});
	});
}

function promptScope(authority: RequestActor) {
	const context = authority.actor.context;
	if (context.kind !== "seat" || context.owner.kind !== "plant" || context.role === "member") return null;
	return { owner: context.owner, seatId: context.seatId };
}

const dismissed = (accountId: string, plantId: string) => sql`EXISTS (
	SELECT FROM audit_event d
	WHERE d.actor_id = ${accountId}::uuid AND d.tenant_id = ${plantId}::uuid AND d.action = 'settings.changed'
		AND d.metadata->>'section' = ${PROMPT_SECTION} AND d.metadata->>'organization' = a.organization_id::text
)`;

export function readSharingPrompts(db: Database | Transaction, authority: RequestActor) {
	return runRead(async () => {
		const scope = promptScope(authority);
		if (!scope) return sharingPromptsResult.parse({ prompts: [] });
		const accountId = authority.actor.accountId;
		const result = await db.execute(sql`
			WITH ${meSql(authority, scope.owner, true)}
			SELECT COALESCE((
				SELECT json_agg(json_build_object(
					'organizationId', o.id, 'organizationKind', o.kind, 'name', o.name, 'relationshipId', a.id,
					'revision', a.revision::text, 'consentRevision', a.consent_revision::text
				) ORDER BY o.name, o.id)
				FROM affiliation a
				JOIN organization o ON o.id = a.organization_id
				WHERE a.plant_id = ${scope.owner.id}::uuid
					AND a.ended_at IS NULL
					AND a.invitation_id IS NOT NULL
					AND NOT a.share_wiki
					AND o.kind IN ('sending_church', 'sending_network')
					AND EXISTS (
						SELECT FROM article_editor_state e
						WHERE e.organization_id = o.id AND e.state = 'published' AND e.current_revision_id IS NOT NULL
					)
					AND NOT ${dismissed(accountId, scope.owner.id)}
					AND EXISTS (SELECT FROM me)
			), '[]'::json) AS prompts`);
		const row = z.object({ prompts: z.unknown() }).parse(result.rows[0]);
		return sharingPromptsResult.parse({ prompts: json(row.prompts) });
	});
}

export function dismissSharingPrompt(db: Database, authority: RequestActor, raw: unknown) {
	return runRead(async () => {
		const input = parse(dismissSharingPromptRequest, raw);
		const scope = promptScope(authority);
		if (!scope) deny("access_denied");
		const accountId = authority.actor.accountId;
		const result = await db.execute(sql`
			WITH ${meSql(authority, scope.owner, true)},
			target AS (
				SELECT a.organization_id FROM affiliation a
				WHERE a.plant_id = ${scope.owner.id}::uuid AND a.organization_id = ${input.organizationId}::uuid
					AND a.ended_at IS NULL AND EXISTS (SELECT FROM me)
			),
			fresh AS (
				SELECT a.organization_id FROM target a WHERE NOT ${dismissed(accountId, scope.owner.id)}
			),
			ins AS (
				INSERT INTO audit_event (tenant_id, actor_id, action, kind, subject_type, subject_id, metadata)
				SELECT ${scope.owner.id}::uuid, ${accountId}::uuid, 'settings.changed', 'edit', 'seat', ${scope.seatId}::uuid,
					jsonb_build_object(
						'section', ${PROMPT_SECTION}::text,
						'fields', jsonb_build_array('dismissedPrompts'),
						'organization', f.organization_id::text
					)
				FROM fresh f
				RETURNING id
			)
			SELECT EXISTS (SELECT FROM target) AS found, (SELECT count(*)::int FROM ins) AS written`);
		const row = z.object({ found: z.boolean(), written: z.number().int() }).parse(result.rows[0]);
		if (!row.found) deny("access_denied");
		return sharingPromptDismissed.parse({ outcome: row.written === 1 ? "changed" : "noop" });
	});
}
