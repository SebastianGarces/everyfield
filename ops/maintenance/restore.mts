import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { deletionMachine, entryStates, fromStates } from "../../packages/contracts/src/machines/index.ts";
import { sql } from "../../packages/db/src/query.ts";
import { migrate, migrationArtifact } from "../../packages/db/src/schema/migrate.ts";
import type { Database } from "../../packages/db/src/client.ts";
import { ManifestRefused, validateCandidate } from "./recovery.mts";
const require = createRequire(new URL("../../packages/domain/package.json", import.meta.url));
const { z }: typeof import("../../packages/domain/node_modules/zod/index.js") = require("zod");

export const OPERATION = "maintenance.restoreWithCurrentManifest";
const IDENTIFIER = /^[a-z][a-z0-9_]{0,62}$/;
const HOUR = 3_600_000;
export const FALLBACK_HOURS = 24;
export const CLOSED_MARK = "everyfield isolated restore: closed";
const TARGET = { lossHours: 1, restoreHours: 4 };

const capability = z.strictObject({
	authority: z.literal("authorized_restricted_recovery_operator"),
	verified: z.literal(true),
	operation_ids: z.array(z.string()).refine((ids: string[]) => ids.includes(OPERATION)),
	environment: z.literal("isolated-test"),
});
const ACCESS: Record<string, { ends?: string; narrows: Record<string, (copy: string, live: string) => string> }> = {
	affiliation: {
		ends: "ended_at",
		narrows: both(
			"share_people",
			"share_meetings",
			"share_tasks",
			"share_ministry_teams",
			"share_wiki",
			"share_activity",
			"shared_findings",
		),
	},
	residency_link: { ends: "ended_at", narrows: both("share_foundations", "share_milestones") },
	pipeline_sharing: { narrows: both("share_pipeline_totals") },
	seat: {
		ends: "ended_at",
		narrows: {
			role: (copy, live) => `CASE WHEN 'member' IN (${copy},${live}) THEN 'member'
				WHEN 'admin' IN (${copy},${live}) THEN 'admin' ELSE ${copy} END`,
		},
	},
	platform_grant: {
		ends: "revoked_at",
		narrows: { expires_at: (copy, live) => `least(${copy},${live})` },
	},
};
function both(...columns: string[]) {
	return Object.fromEntries(columns.map((c) => [c, (copy: string, live: string) => `${copy} AND ${live}`]));
}
const access = Object.fromEntries(Object.keys(ACCESS).map((t) => [t, z.array(z.looseObject({ id: z.uuid() }))]));
const count = z.union([z.number().int().nonnegative(), z.string().regex(/^\d+$/)]).transform(BigInt);
const witness = z.looseObject({
	id: z.uuid(),
	kind: z.enum(["account", "plant", "organization"]),
	opaque_subject_id: z.uuid(),
	state: z.enum(deletionMachine.states),
	request_id: z.uuid().nullable(),
	request_revision: count,
	witness_checkpoint: count,
	cancel_until: z.string().nullable(),
	copy_expires_at: z.string().nullable(),
});
const currentManifest = z.strictObject({
	version: z.literal(1),
	checkpoint: count,
	witnesses: z.array(witness),
	mail: z.array(
		z.strictObject({
			id: z.uuid(),
			tenant_id: z.uuid(),
			purpose: z.string(),
			logical_key: z.string(),
			payload_hash: z.string(),
			audience_hash: z.string(),
			created_at: z.string(),
			state: z.string(),
			provider_message_id: z.string().nullable(),
			accepted_at: z.string().nullable(),
			sent_at: z.string().nullable(),
		}),
	),
	issues: z.array(z.looseObject({ id: z.uuid(), publication_state: z.string() })),
	access: z.strictObject(access),
});
export const imageSchema = z.strictObject({
	version: z.literal(1),
	tables: z.record(z.string().regex(IDENTIFIER), z.array(z.record(z.string(), z.unknown()))),
});

export type Snapshot = { manifest: unknown; image: Buffer; objects: ReadonlyMap<string, Uint8Array> };
export type RestoreDeps = {
	admin: Database;
	source: string;
	targetSchema: string;
	objects: { put(key: string, bytes: Uint8Array): Promise<void> };
	clock: () => Date;
};
export type RestoreInput = {
	capability: unknown;
	target: unknown;
	snapshot: Snapshot;
	current: () => Promise<unknown>;
	incidentAt?: Date;
};
export type Refusal =
	| "operator_unavailable"
	| "target_not_isolated"
	| "target_not_fresh"
	| "witness_missing"
	| "witness_stale"
	| "witness_unreadable"
	| "manifest_invalid"
	| "copy_expired_or_invalid"
	| "duplicate_manifest_identity"
	| "subject_expired_or_reset"
	| "database_mismatch"
	| "schema_mismatch"
	| "receipt_unreconciled"
	| "file_missing"
	| "file_mismatch"
	| "restore_failed";
export type RestoreSubject = {
	kind: string;
	id: string;
	state: string;
	cancel_until: string | null;
	copy_expiry: string | null;
};
export type RestoreResult = {
	restore_success: boolean;
	refusal: Refusal | null;
	file: string | null;
	target: string | null;
	service_opened: false;
	customer_data_gate: "blocked";
	subjects: RestoreSubject[];
	copy_age_hours: number | null;
	daily_fallback_eligible: boolean;
	guaranteed_disaster_RTO: null;
	observed_loss_hours: number | null;
	observed_restore_hours: number | null;
	internal_target_met: boolean;
	customer_SLA: null;
};

class Refused extends Error {
	code: Refusal;
	file: string | null;
	constructor(code: Refusal, file: string | null = null) {
		super(code);
		this.code = code;
		this.file = file;
	}
}
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const instant = (value: string | null) => (value ? new Date(value).toISOString().replace(/\.000Z$/, "Z") : null);
const OPEN_MAIL = sql.raw(`('pending','dispatched','unknown','accepted','scheduled')`);
const OPEN_ISSUE = sql.raw(`('pending','publishing','unknown')`);
const UNUSABLE_LINK = sql.raw(
	`encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex')`,
);
const ids = (rows: { id: string }[]) =>
	sql`(SELECT x::uuid FROM json_array_elements_text(${JSON.stringify(rows.map((r) => r.id))}::json) x)`;

export async function readCurrentManifest(db: Database): Promise<unknown> {
	const { rows } = await db.execute(sql`SELECT json_build_object(
 'version', 1,
 'checkpoint', (SELECT coalesce(sum(witness_checkpoint), 0)::text FROM lifecycle_witness),
 'witnesses', (SELECT coalesce(json_agg(w), '[]') FROM lifecycle_witness w),
 'mail', (SELECT coalesce(json_agg(json_build_object('id', id, 'tenant_id', tenant_id, 'purpose', purpose,
   'logical_key', logical_key, 'payload_hash', payload_hash, 'audience_hash', audience_hash, 'created_at', created_at,
   'state', state, 'provider_message_id', provider_message_id, 'accepted_at', accepted_at, 'sent_at', sent_at)), '[]') FROM mail),
 'issues', (SELECT coalesce(json_agg(json_build_object('id', id, 'publication_state', publication_state,
   'held_reason', held_reason, 'publication_payload', publication_payload, 'publication_hash', publication_hash,
   'repository_id', repository_id, 'repository_name', repository_name, 'issue_number', issue_number,
   'issue_url', issue_url, 'published_at', published_at)), '[]') FROM feedback),
 'access', json_build_object(${sql.raw(
		Object.keys(ACCESS)
			.map((table) => `'${table}', (SELECT coalesce(json_agg(a), '[]') FROM "${table}" a)`)
			.join(", "),
 )})) AS current`);
	return rows[0]?.current ?? null;
}

export async function schemaVersion() {
	return sha256(Buffer.from(JSON.stringify(await migrationArtifact())));
}

export async function restoreWithCurrentManifest(deps: RestoreDeps, input: RestoreInput): Promise<RestoreResult> {
	let subjects: RestoreSubject[] = [];
	const refuse = (refusal: Refusal, file: string | null = null): RestoreResult => ({
		restore_success: false,
		refusal,
		file,
		target: null,
		service_opened: false,
		customer_data_gate: "blocked",
		subjects,
		copy_age_hours: null,
		daily_fallback_eligible: false,
		guaranteed_disaster_RTO: null,
		observed_loss_hours: null,
		observed_restore_hours: null,
		internal_target_met: false,
		customer_SLA: null,
	});
	if (!capability.safeParse(input.capability).success) return refuse("operator_unavailable");
	const target = deps.targetSchema;
	if (input.target !== "isolated" || !IDENTIFIER.test(target) || target === deps.source)
		return refuse("target_not_isolated");
	const startedAt = deps.clock();

	let current: ReturnType<typeof currentManifest.parse>;
	try {
		const raw = await input.current();
		if (raw === null || raw === undefined) return refuse("witness_missing");
		current = currentManifest.parse(raw);
	} catch {
		return refuse("witness_unreadable");
	}
	subjects = current.witnesses
		.filter((w) => w.request_id !== null)
		.map((w) => ({
			kind: w.kind,
			id: w.opaque_subject_id,
			state: w.state,
			cancel_until: instant(w.cancel_until),
			copy_expiry: instant(w.copy_expires_at),
		}));

	const originalExpiries = new Map(
		current.witnesses.filter((w) => w.copy_expires_at).map((w) => [w.opaque_subject_id, w.copy_expires_at!]),
	);
	let manifest;
	try {
		manifest = validateCandidate(input.snapshot.manifest, startedAt, originalExpiries).manifest;
	} catch (error) {
		return refuse(error instanceof ManifestRefused ? (error.code as Refusal) : "manifest_invalid");
	}
	const image = input.snapshot.image;
	if (image.length !== manifest.database.bytes || sha256(image) !== manifest.database.sha256)
		return refuse("database_mismatch", manifest.database.id);
	if (manifest.schema !== (await schemaVersion())) return refuse("schema_mismatch");
	let tables: Record<string, Record<string, unknown>[]>;
	try {
		tables = imageSchema.parse(JSON.parse(image.toString("utf8"))).tables;
	} catch {
		return refuse("database_mismatch", manifest.database.id);
	}

	if (current.checkpoint < BigInt(manifest.witnessCheckpoint)) return refuse("witness_stale");
	const live = new Map(current.witnesses.map((w) => [`${w.kind}/${w.opaque_subject_id}`, w]));
	for (const old of tables.lifecycle_witness ?? []) {
		const now = live.get(`${old.kind}/${old.opaque_subject_id}`);
		if (!now) return refuse("witness_missing");
		if (now.witness_checkpoint < BigInt(String(old.witness_checkpoint))) return refuse("witness_stale");
	}

	const { admin } = deps;
	try {
		await admin.execute(sql.raw(`CREATE SCHEMA ${target}`));
	} catch {
		return refuse("target_not_fresh");
	}
	try {
		await pinClock(admin, target, startedAt);
		await migrate(admin, target);
		await admin.execute(
			sql.raw(`REVOKE ALL ON SCHEMA ${target} FROM PUBLIC, everyfield_runtime, everyfield_auth, everyfield_cleanup`),
		);
		const files = await admin.transaction(async (tx) => {
			await tx.execute(sql.raw(`SET LOCAL search_path TO ${target}, pg_catalog, pg_temp`));
			await tx.execute(sql`SET LOCAL session_replication_role = replica`);
			await load(tx, target, tables);
			await reconcile(tx, current);
			await applyWitnesses(tx, current.witnesses);
			await unreconciled(tx, current);
			const ready = await tx.execute<{ id: string; opaque_key: string; sha256: string; byte_count: string }>(
				sql`SELECT id, opaque_key, sha256, byte_count::text FROM file_object WHERE state='ready' ORDER BY id`,
			);
			const listed = new Map(manifest.objects.map((o) => [o.id, o]));
			return ready.rows.map((file) => {
				const entry = listed.get(file.id);
				if (!entry || entry.sha256 !== file.sha256) throw new Refused("file_mismatch", file.id);
				const bytes = input.snapshot.objects.get(file.id);
				if (!bytes) throw new Refused("file_missing", file.id);
				if (bytes.length !== Number(file.byte_count) || sha256(bytes) !== file.sha256)
					throw new Refused("file_mismatch", file.id);
				return { key: file.opaque_key, bytes };
			});
		});
		for (const file of files) await deps.objects.put(file.key, file.bytes);
		await admin.execute(sql.raw(`COMMENT ON SCHEMA ${target} IS '${CLOSED_MARK}'`));
	} catch (error) {
		await admin.execute(sql.raw(`DROP SCHEMA IF EXISTS ${target} CASCADE`)).catch(() => {});
		return error instanceof Refused ? refuse(error.code, error.file) : refuse("restore_failed");
	}

	const completedAt = deps.clock();
	const loss = input.incidentAt ? (input.incidentAt.getTime() - Date.parse(manifest.createdAt)) / HOUR : null;
	const age = (startedAt.getTime() - Date.parse(manifest.createdAt)) / HOUR;
	const restore = input.incidentAt ? (completedAt.getTime() - input.incidentAt.getTime()) / HOUR : null;
	return {
		...refuse("restore_failed"),
		restore_success: true,
		refusal: null,
		target,
		copy_age_hours: age,
		daily_fallback_eligible: age <= FALLBACK_HOURS,
		observed_loss_hours: loss,
		observed_restore_hours: restore,
		internal_target_met:
			loss !== null && restore !== null && loss <= TARGET.lossHours && restore <= TARGET.restoreHours,
	};
}

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

async function pinClock(admin: Database, target: string, at: Date) {
	const { rows } = await admin.execute<{ shift: string }>(
		sql`SELECT (${at.toISOString()}::timestamptz - pg_catalog.clock_timestamp())::text AS shift`,
	);
	for (const [fn, volatility] of [
		["clock_timestamp", "VOLATILE"],
		["statement_timestamp", "STABLE"],
		["transaction_timestamp", "STABLE"],
		["now", "STABLE"],
	])
		await admin.execute(
			sql.raw(`CREATE FUNCTION ${target}.${fn}() RETURNS timestamptz LANGUAGE sql ${volatility} PARALLEL SAFE
				AS $$ SELECT pg_catalog.${fn}() + '${rows[0]!.shift}'::interval $$`),
		);
}

async function load(tx: Tx, target: string, tables: Record<string, Record<string, unknown>[]>) {
	const present = (
		await tx.execute<{ name: string }>(sql`SELECT c.relname AS name FROM pg_class c
			JOIN pg_namespace n ON n.oid=c.relnamespace
			WHERE n.nspname=${target} AND c.relkind IN ('r','p') AND NOT c.relispartition AND c.relname<>'schema_migration'
			ORDER BY 1`)
	).rows.map((r) => r.name);
	if (JSON.stringify(present) !== JSON.stringify(Object.keys(tables).sort())) throw new Refused("schema_mismatch");
	await tx.execute(sql.raw(`TRUNCATE ${present.map((name) => `"${name}"`).join(",")}`));
	for (const name of present) {
		const rows = tables[name]!;
		if (rows.length === 0) continue;
		const columns = (
			await tx.execute<{ name: string }>(sql`SELECT attname AS name FROM pg_attribute
				WHERE attrelid=${`${target}."${name}"`}::regclass AND attnum>0 AND NOT attisdropped AND attgenerated=''
				ORDER BY attnum`)
		).rows.map((r) => `"${r.name}"`);
		const list = columns.join(",");
		await tx.execute(sql`INSERT INTO ${sql.raw(`"${name}"`)} (${sql.raw(list)}) OVERRIDING SYSTEM VALUE
			SELECT ${sql.raw(list)} FROM json_populate_recordset(NULL::${sql.raw(`"${name}"`)}, ${JSON.stringify(rows)}::json)`);
	}
}

async function reconcile(tx: Tx, current: ReturnType<typeof currentManifest.parse>) {
	const receipts = sql`json_to_recordset(${JSON.stringify(current.mail)}::json) AS r(id uuid, tenant_id uuid, purpose text,
		logical_key text, payload_hash text, audience_hash text, created_at timestamptz, state text, provider_message_id text,
		accepted_at timestamptz, sent_at timestamptz)`;
	await tx.execute(sql`UPDATE mail m SET state=r.state, provider_message_id=r.provider_message_id,
		accepted_at=r.accepted_at, sent_at=r.sent_at,
		refusal=CASE WHEN r.state='refused' THEN m.refusal END,
		guardian_mail_ids=CASE WHEN r.state='refused' THEN m.guardian_mail_ids END,
		scheduled_at=CASE WHEN r.state='scheduled' AND r.provider_message_id IS NULL THEN m.scheduled_at END
		FROM ${receipts} WHERE m.id=r.id AND (m.state, m.provider_message_id) IS DISTINCT FROM (r.state, r.provider_message_id)`);
	await tx.execute(sql`WITH sent AS (
		SELECT r.* FROM ${receipts} WHERE r.state NOT IN ('pending','refused','cancelled','failed')
		AND EXISTS(SELECT FROM tenant t WHERE t.id=r.tenant_id) AND NOT EXISTS(SELECT FROM mail m WHERE m.id=r.id)
	), recorded AS (
		INSERT INTO record (id, kind, tenant_id) SELECT id, 'mail', tenant_id FROM sent ON CONFLICT DO NOTHING
	) INSERT INTO mail (id, tenant_id, purpose, logical_key, payload_hash, audience_hash, state, provider_message_id,
		accepted_at, sent_at, created_at)
		SELECT id, tenant_id, purpose, logical_key, payload_hash, audience_hash,
		CASE state WHEN 'dispatched' THEN 'unknown' ELSE state END, provider_message_id, accepted_at, sent_at, created_at FROM sent ON CONFLICT DO NOTHING`);
	await tx.execute(sql`UPDATE feedback f SET publication_state=r.publication_state, held_reason=r.held_reason,
		publication_payload=r.publication_payload, publication_hash=r.publication_hash, repository_id=r.repository_id,
		repository_name=r.repository_name, issue_number=r.issue_number, issue_url=r.issue_url, published_at=r.published_at
		FROM json_populate_recordset(NULL::feedback, ${JSON.stringify(current.issues)}::json) r
		WHERE f.id=r.id AND f.publication_state IN ${OPEN_ISSUE}`);
	for (const [table, { ends, narrows }] of Object.entries(ACCESS)) {
		const set = [
			...(ends ? [`${ends}=coalesce(a.${ends}, r.${ends})`] : []),
			...Object.entries(narrows).map(([column, narrow]) => `${column}=${narrow(`a.${column}`, `r.${column}`)}`),
		].join(", ");
		const now = sql`json_populate_recordset(NULL::${sql.raw(table)}, ${JSON.stringify(current.access[table])}::json) r`;
		await tx.execute(sql`UPDATE ${sql.raw(table)} a SET ${sql.raw(set)} FROM ${now} WHERE a.id=r.id`);
	}
	await tx.execute(sql`UPDATE invitation SET token_hash=${UNUSABLE_LINK} WHERE state='pending'`);
	await tx.execute(sql`UPDATE participation SET rsvp_token_hash=${UNUSABLE_LINK} WHERE rsvp_token_hash IS NOT NULL`);
	await tx.execute(sql`UPDATE job j SET state='cancelled', error_code='stale', lease_owner=NULL, lease_until=NULL,
		next_attempt_at=NULL, finished_at=pg_catalog.clock_timestamp()
		WHERE j.state IN ('ready','claimed','retry_wait','reconcile') AND (
			(j.kind='mail' AND EXISTS(SELECT FROM mail m WHERE m.id=j.subject_record_id AND m.state NOT IN ('pending','refused')))
			OR (j.kind='feedback_publication' AND EXISTS(SELECT FROM feedback f
				WHERE f.id=j.subject_record_id AND f.publication_state<>'pending')))`);
}

async function applyWitnesses(tx: Tx, witnesses: ReturnType<typeof witness.parse>[]) {
	const purging = witnesses.filter((w) => w.state === "purging" || w.state === "purged");
	const rows = witnesses.map((w) => ({
		...w,
		request_revision: String(w.request_revision),
		witness_checkpoint: String(w.witness_checkpoint),
		...(purging.includes(w)
			? { state: "purging", cleanup_state: "in_progress", live_purged_at: null, copy_expires_at: null }
			: {}),
	}));
	await tx.execute(sql`DELETE FROM lifecycle_witness`);
	if (rows.length)
		await tx.execute(sql`INSERT INTO lifecycle_witness
			SELECT * FROM json_populate_recordset(NULL::lifecycle_witness, ${JSON.stringify(rows)}::json) r
			WHERE r.state = ANY(${sql.param(entryStates(deletionMachine, OPERATION))}::text[])`);
	await tx.execute(sql`SET LOCAL session_replication_role = origin`);
	for (const w of witnesses.filter((w) => w.state === "pending_deletion"))
		await tx.execute(sql`SELECT settings_suspend_subject(${w.id}::uuid, ${w.request_id}::uuid)`);
	for (const w of purging) {
		await tx.execute(
			sql`SELECT settings_purge_content(${w.id}::uuid, ${w.request_id}::uuid, ${String(w.request_revision)}::bigint)`,
		);
		for (const state of ["cleanup", "purged"])
			await tx.execute(sql`UPDATE file_object SET state=${state},
				purged_at=CASE WHEN ${state}='purged' THEN coalesce(purged_at, clock_timestamp()) END
				WHERE tenant_id=${w.opaque_subject_id}::uuid AND state<>'purged'`);
	}
	await tx.execute(sql`SET LOCAL session_replication_role = replica`);
	for (const w of purging)
		await tx.execute(sql`UPDATE lifecycle_witness SET state=${w.state}, cleanup_state=${String(w.cleanup_state)},
			live_purged_at=${w.live_purged_at as string | null}::timestamptz, copy_expires_at=${w.copy_expires_at}::timestamptz
			WHERE id=${w.id}::uuid
			AND state = ANY(${sql.param(fromStates(deletionMachine, OPERATION, w.state, { kind: w.kind, copy: true }))}::text[])`);
}

async function unreconciled(tx: Tx, current: ReturnType<typeof currentManifest.parse>) {
	const { rows } = await tx.execute<{ open: boolean }>(sql`SELECT
		EXISTS(SELECT FROM mail WHERE state IN ${OPEN_MAIL} AND id NOT IN ${ids(current.mail)})
		OR EXISTS(SELECT FROM feedback WHERE publication_state IN ${OPEN_ISSUE} AND id NOT IN ${ids(current.issues)}) AS open`);
	if (rows[0]?.open) throw new Refused("receipt_unreconciled");
}
