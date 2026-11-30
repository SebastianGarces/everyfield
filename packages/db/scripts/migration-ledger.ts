import { appendFileSync, readdirSync } from "node:fs";
import pg from "pg";
import { migrationDirectory, migrationName } from "../src/schema/artifacts.ts";

export const LEDGER_ENV = "MIGRATION_LEDGER_DATABASE_URL";
const RUNBOOK = 'docs/runbooks/release.md, "Production migration ledger"';

export class LedgerError extends Error {}

type Env = Readonly<Record<string, string | undefined>>;
export type Ledger = { applied: number; expected: number; missing: string[] };

export function compareLedger(files: readonly string[], ledger: readonly string[]): Ledger {
	const applied = new Set(ledger);
	return {
		applied: applied.size,
		expected: files.length,
		missing: files.filter((name) => !applied.has(name)).sort(),
	};
}

export async function readLedger(raw: string): Promise<string[]> {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new LedgerError(`${LEDGER_ENV} is not a URL. Nothing read.`);
	}
	url.searchParams.set("sslmode", "verify-full");
	const client = new pg.Client({ connectionString: url.href, connectionTimeoutMillis: 15_000 });
	client.on("error", () => {});
	try {
		await client.connect();
		await client.query("BEGIN READ ONLY");
		const mode = await client.query<{ read_only: string }>(
			"SELECT current_setting('default_transaction_read_only') AS read_only",
		);
		if (mode.rows[0]?.read_only !== "on")
			throw new LedgerError(
				`the ${LEDGER_ENV} login does not default to read-only sessions. Run ALTER ROLE <login> SET default_transaction_read_only = on (${RUNBOOK}). Nothing read.`,
			);
		const { rows } = await client.query<{ name: string }>("SELECT name FROM schema_migration ORDER BY name");
		await client.query("COMMIT");
		return rows.map((row) => row.name);
	} catch (error) {
		if (error instanceof LedgerError) throw error;
		const code = (error as { code?: unknown }).code;
		const shown = typeof code === "string" && /^[A-Z0-9_]{1,40}$/.test(code) ? code : "no error code";
		throw new LedgerError(`could not read the production ledger (${shown}). Nothing read. See ${RUNBOOK}.`);
	} finally {
		await client.end().catch(() => {});
	}
}

export async function run({
	env,
	files,
	read = readLedger,
	out = (line: string) => console.log(line),
}: {
	env: Env;
	files: readonly string[];
	read?: (url: string) => Promise<string[]>;
	out?: (line: string) => void;
}): Promise<number> {
	const lines: string[] = [];
	const say = (line: string) => {
		lines.push(line);
		out(line);
	};
	const summary = env.GITHUB_STEP_SUMMARY;
	const finish = (code: number) => {
		if (summary) appendFileSync(summary, lines.map((line) => `${line}\n`).join(""));
		return code;
	};
	const raw = env[LEDGER_ENV]?.trim();
	if (!raw) {
		say(
			`migration ledger: skipped, ${LEDGER_ENV} is not set. Nothing compared until the owner creates it (${RUNBOOK}).`,
		);
		return finish(0);
	}
	let ledger: string[];
	try {
		ledger = await read(raw);
	} catch (error) {
		say(
			`migration ledger: ${error instanceof LedgerError ? error.message : "could not read the production ledger. Nothing read."}`,
		);
		return finish(1);
	}
	const { applied, expected, missing } = compareLedger(files, ledger);
	say(
		`migration ledger: ${applied} applied on production, ${expected} expected at this commit, ${missing.length} missing.`,
	);
	for (const name of missing) say(`missing: ${name}`);
	if (missing.length)
		say(`Production is behind this commit. The owner migrates it by hand (${RUNBOOK}), then re-runs this workflow.`);
	return finish(missing.length ? 1 : 0);
}

export const migrationFiles = () =>
	readdirSync(migrationDirectory)
		.filter((name) => migrationName.test(name))
		.sort();

if (import.meta.main) process.exitCode = await run({ env: process.env, files: migrationFiles() });
