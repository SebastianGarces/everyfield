import type { Owner } from "@everyfield/contracts/common";
import {
	defaultSourceOption,
	defaultSourceResult,
	defaultSourceView,
	setDefaultSourceRequest,
	type DefaultSourceView,
	type WikiReply,
} from "@everyfield/contracts/wiki";
import type { Database } from "@everyfield/db/client";
import { sql, type SQL } from "@everyfield/db/query";
import "server-only";
import { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import { deny, meSql, parse, runRead, runWrite, WikiOutcome } from "./core.ts";

type PlantSeat = { authority: RequestActor; plant: Owner & { kind: "plant" } };

function plantSeat(authority: RequestActor): PlantSeat | null {
	const context = authority.actor.context;
	if (context.kind !== "seat" || context.owner.kind !== "plant") return null;
	return { authority, plant: { kind: "plant", id: context.owner.id } };
}

function linksSql({ authority, plant }: PlantSeat): SQL {
	return sql`${meSql(authority, plant)},
		links AS (
			SELECT o.id, o.kind, o.name, f.accepted_at
			FROM affiliation f
			JOIN organization o ON o.id = f.organization_id
			WHERE f.plant_id = ${plant.id}::uuid
				AND f.ended_at IS NULL
				AND f.share_wiki
				AND o.kind IN ('sending_church', 'sending_network')
				AND EXISTS (SELECT FROM me)
		)`;
}

const viewRow = z.object({
	allowed: z.boolean(),
	options: z.array(defaultSourceOption),
	saved: z.boolean(),
	saved_organization: z.uuid().nullable(),
	lapsed: z.string().nullable(),
	preferred: z.string(),
	plant: z.string().nullable(),
});

export async function readDefaultSource(
	db: Database,
	authority: RequestActor,
): Promise<WikiReply<DefaultSourceView | null>> {
	const seat = plantSeat(authority);
	if (!seat) return { status: "ok", value: null };
	return runRead(async () => {
		const result = await db.execute(sql`WITH ${linksSql(seat)},
			stored AS (
				SELECT d.organization_id
				FROM wiki_default_source d
				WHERE d.account_id = (SELECT account_id FROM me)
					AND d.plant_id = ${seat.plant.id}::uuid
			),
			saved AS (
				SELECT organization_id FROM stored
				WHERE organization_id IS NULL OR organization_id IN (SELECT id FROM links)
			),
			pref AS (
				SELECT result FROM audit_event
				WHERE tenant_id = ${seat.plant.id}::uuid AND action = 'wiki.source_order_changed'
				ORDER BY occurred_at DESC, id DESC
				LIMIT 1
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				CASE WHEN EXISTS (SELECT FROM links) THEN
					jsonb_build_array(jsonb_build_object('kind', 'global', 'organizationId', NULL, 'name', 'Everyfield'))
					|| COALESCE((
						SELECT json_agg(json_build_object(
							'kind', CASE WHEN l.kind = 'sending_church' THEN 'church' ELSE 'network' END,
							'organizationId', l.id,
							'name', l.name
						) ORDER BY l.kind = 'sending_network', l.name, l.id)
						FROM links l
					), '[]'::json)::jsonb
				ELSE '[]'::jsonb END AS options,
				EXISTS (SELECT FROM saved) AS saved,
				(SELECT organization_id FROM saved) AS saved_organization,
				(
					SELECT o.name FROM stored s JOIN organization o ON o.id = s.organization_id
					WHERE NOT EXISTS (SELECT FROM saved)
				) AS lapsed,
				COALESCE((
					SELECT l.name FROM links l LEFT JOIN pref p ON true
					ORDER BY
						l.kind = 'sending_network',
						array_position(
							ARRAY(SELECT jsonb_array_elements_text(COALESCE(
								p.result->(CASE WHEN l.kind = 'sending_church' THEN 'churches' ELSE 'networks' END),
								'[]'::jsonb
							))::uuid),
							l.id
						) NULLS LAST,
						l.accepted_at,
						l.id
					LIMIT 1
				), 'Everyfield') AS preferred,
				(SELECT pl.name FROM plant pl WHERE pl.id = ${seat.plant.id}::uuid AND EXISTS (SELECT FROM me)) AS plant`);
		const row = viewRow.parse(result.rows[0]);
		if (!row.allowed) deny("access_denied");
		if (row.options.length === 0) return null;
		return defaultSourceView.parse({
			options: row.options,
			chosen: !row.saved
				? { kind: "preferred" }
				: row.saved_organization
					? { kind: "organization", organizationId: row.saved_organization }
					: { kind: "global" },
			preferred: row.preferred,
			plant: row.plant ?? "",
			lapsed: row.lapsed,
		});
	});
}

type Saved = z.infer<typeof defaultSourceResult>;

export async function setDefaultSource(db: Database, authority: RequestActor, raw: unknown): Promise<WikiReply<Saved>> {
	const input = parse(setDefaultSourceRequest, raw);
	const seat = plantSeat(authority);
	if (!seat) return { status: "ok", value: { errorCode: "access_denied", written: false } };
	const source = input.input.source;
	const organizationId = source.kind === "organization" ? source.organizationId : null;
	const account: Owner = { kind: "account", id: authority.actor.accountId };
	return runWrite(db, authority, account, "wiki.setDefaultSource", input, defaultSourceResult, async (tx) => {
		const result = await tx.execute(sql`WITH ${linksSql(seat)},
			permitted AS (
				SELECT EXISTS (SELECT FROM links)
					AND (${organizationId}::uuid IS NULL OR EXISTS (SELECT FROM links WHERE id = ${organizationId}::uuid)) AS ok
			),
			cleared AS (
				DELETE FROM wiki_default_source d
				WHERE ${source.kind} = 'preferred'
					AND (SELECT ok FROM permitted)
					AND d.account_id = (SELECT account_id FROM me)
					AND d.plant_id = ${seat.plant.id}::uuid
				RETURNING 1
			),
			saved AS (
				INSERT INTO wiki_default_source (account_id, plant_id, organization_id, updated_at)
				SELECT m.account_id, ${seat.plant.id}::uuid, ${organizationId}::uuid, clock_timestamp()
				FROM me m
				WHERE ${source.kind} <> 'preferred' AND (SELECT ok FROM permitted)
				ON CONFLICT (account_id, plant_id) DO UPDATE SET
					organization_id = EXCLUDED.organization_id,
					updated_at = EXCLUDED.updated_at
				RETURNING 1
			)
			SELECT
				EXISTS (SELECT FROM me) AS allowed,
				(SELECT ok FROM permitted) AS ok,
				(SELECT count(*) FROM cleared) + (SELECT count(*) FROM saved) > 0 AS written`);
		const row = z.object({ allowed: z.boolean(), ok: z.boolean(), written: z.boolean() }).parse(result.rows[0]);
		if (!row.allowed) throw new WikiOutcome({ errorCode: "access_denied", written: false });
		if (!row.ok) throw new WikiOutcome({ errorCode: "source_unavailable", written: false });
		return { errorCode: null, written: row.written };
	});
}
