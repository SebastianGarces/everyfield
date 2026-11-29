import { parseArgs } from "node:util";
import { closeDatabase, createDatabase, type Database } from "../../packages/db/src/client.ts";
import { assertDevelopmentDatabase, developmentHosts } from "../../packages/db/src/development.ts";
import { sql } from "../../packages/db/src/query.ts";
import { recoverLease } from "../../packages/domain/src/jobs/queue.ts";

const HELP = `Background jobs that need an operator, on the development database or a disposable one.
  jobs.mts list [--kind <kind>] [--church <id>] [--schema <name>]
      failed, unknown-outcome, interrupted and retrying jobs, newest first: church, kind, state, code, attempts
  jobs.mts recover --job <id> --reason <words> [--schema <name>]
      an interrupted job returns to its retry path; a failed job gets one more attempt now, and its
      worker rechecks the subject, permissions and lifecycle before any effect. A job whose outcome is unknown, or an
      Evry turn or effect, is refused: it reconciles itself, or the person retries it in Evry.
Reads DATABASE_URL_UNPOOLED or DATABASE_URL; refuses any database that is not development or disposable.`;

const SCHEMA = /^[a-z_][a-z0-9_]{0,62}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EVRY_KINDS = new Set(["assistant_turn", "evry_effect"]);

export type JobRow = {
	id: string;
	church_id: string;
	church: string | null;
	kind: string;
	state: string;
	code: string | null;
	attempts: number;
	max_attempts: number;
	eligible_at: string;
	next_attempt_at: string | null;
	finished_at: string | null;
};

const fields = sql`j.id, j.tenant_id AS church_id, coalesce(p.name, o.name) AS church, j.kind,
	CASE WHEN j.state='claimed' AND j.lease_until<=clock_timestamp() THEN 'interrupted' ELSE j.state END AS state,
	j.error_code AS code, j.attempt_count AS attempts, j.max_attempts,
	j.eligible_at::text AS eligible_at, j.next_attempt_at::text AS next_attempt_at, j.finished_at::text AS finished_at`;
const jobs = sql`FROM job j LEFT JOIN plant p ON p.id=j.tenant_id LEFT JOIN organization o ON o.id=j.tenant_id`;

export async function listJobs(db: Database, filter: { kind?: string; church?: string } = {}): Promise<JobRow[]> {
	const kind = filter.kind ? sql` AND j.kind=${filter.kind}` : sql``;
	const church = filter.church ? sql` AND j.tenant_id=${filter.church}::uuid` : sql``;
	const found = await db.execute<JobRow>(sql`SELECT ${fields} ${jobs}
	WHERE (j.state IN ('failed','reconcile') OR (j.state='claimed' AND j.lease_until<=clock_timestamp())
		OR (j.state='retry_wait' AND j.error_code IS NOT NULL))${kind}${church}
	ORDER BY coalesce(j.finished_at, j.next_attempt_at, j.eligible_at) DESC, j.id LIMIT 100`);
	return found.rows;
}

export type Recovery =
	| {
			recovered: string;
			kind: string;
			church: string | null;
			from: { state: string; code: string | null };
			to: string;
			reason: string;
	  }
	| { refused: "job_not_found" | "outcome_unknown" | "retry_in_evry" | "not_recoverable"; job: string; state?: string };

export async function recoverJob(db: Database, id: string, reason: string): Promise<Recovery> {
	const [job] = (
		await db.execute<JobRow & { checkpoint: string | null }>(
			sql`SELECT ${fields}, j.checkpoint_key AS checkpoint ${jobs} WHERE j.id=${id}::uuid`,
		)
	).rows;
	if (!job) return { refused: "job_not_found", job: id };
	const from = { state: job.state, code: job.code };
	const done = async (expected: boolean) => {
		const [now] = (await db.execute<{ state: string }>(sql`SELECT state FROM job WHERE id=${id}::uuid`)).rows;
		if (!expected || !now) return { refused: "not_recoverable" as const, job: id, state: now?.state ?? job.state };
		return { recovered: id, kind: job.kind, church: job.church, from, to: now.state, reason };
	};
	if (job.state === "interrupted") {
		await recoverLease(db);
		return done(true);
	}
	if (job.state === "reconcile" || (job.state === "failed" && job.checkpoint === "external"))
		return { refused: "outcome_unknown", job: id, state: job.state };
	if (EVRY_KINDS.has(job.kind)) return { refused: "retry_in_evry", job: id, state: job.state };
	if (job.state !== "failed") return { refused: "not_recoverable", job: id, state: job.state };
	const reopened =
		await db.execute(sql`UPDATE job SET state='ready', max_attempts=attempt_count+1, eligible_at=clock_timestamp(),
		next_attempt_at=NULL, error_code=NULL, finished_at=NULL,
		claim_generation=claim_generation+1, revision=revision+1
		WHERE id=${id}::uuid AND state='failed' AND checkpoint_key IS DISTINCT FROM 'external'`);
	return done(reopened.rowCount === 1);
}

function connect(schema: string | undefined) {
	const url = assertDevelopmentDatabase(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
	if (developmentHosts.has(url.hostname)) url.searchParams.set("sslmode", "verify-full");
	if (schema !== undefined && !SCHEMA.test(schema)) throw Error("schema_invalid");
	return createDatabase({
		connectionString: url.href,
		max: 1,
		...(schema ? { options: `-c search_path=${schema},public,pg_catalog,pg_temp` } : {}),
	});
}

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: {
			kind: { type: "string" },
			church: { type: "string" },
			job: { type: "string" },
			reason: { type: "string" },
			schema: { type: "string" },
			help: { type: "boolean" },
		},
	});
	const [command] = positionals;
	if (values.help || (command !== "list" && command !== "recover")) {
		console.log(HELP);
		process.exitCode = values.help ? 0 : 2;
		return;
	}
	for (const id of [values.church, values.job]) if (id !== undefined && !UUID.test(id)) throw Error("id_invalid");
	const db = connect(values.schema);
	try {
		if (command === "list") {
			for (const row of await listJobs(db, { kind: values.kind, church: values.church }))
				console.log(JSON.stringify(row));
			return;
		}
		const reason = values.reason?.trim() ?? "";
		if (!values.job || reason.length < 3) {
			console.log(HELP);
			process.exitCode = 2;
			return;
		}
		const result = await recoverJob(db, values.job, reason);
		console.log(JSON.stringify(result));
		if ("refused" in result) process.exitCode = 1;
	} finally {
		await closeDatabase(db);
	}
}

if (import.meta.main) await main();
