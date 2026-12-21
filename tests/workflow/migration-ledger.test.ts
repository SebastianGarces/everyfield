import "../support/check-local.mts";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { LEDGER_ENV, migrationFiles, readLedger, run } from "../../packages/db/scripts/migration-ledger.ts";

const FILES = ["0001_early_access.sql", "0002_baseline.sql", "20261120000000_a.sql", "20261121000000_b.sql"];
const URL_PARTS = ["ledger_user", "hunter2pw", "ledgerdb", "127.0.0.1", "secret-host", "postgres://"];

async function check(ledger: string[] | (() => Promise<string[]>), env: Record<string, string> = {}) {
	const dir = mkdtempSync(join(tmpdir(), "migration-ledger-"));
	try {
		const summary = join(dir, "summary.md");
		const lines: string[] = [];
		const code = await run({
			env: {
				[LEDGER_ENV]: "postgres://ledger_user:hunter2pw@127.0.0.1:5432/ledgerdb",
				GITHUB_STEP_SUMMARY: summary,
				...env,
			},
			files: FILES,
			read: async () => (typeof ledger === "function" ? ledger() : ledger),
			out: (line) => lines.push(line),
		});
		let written = "";
		try {
			written = readFileSync(summary, "utf8");
		} catch {}
		return { code, lines, summary: written };
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

test("a production ledger with every migration file passes and says so", async () => {
	const { code, lines, summary } = await check([...FILES]);
	assert.equal(code, 0);
	assert.deepEqual(lines, ["migration ledger: 4 applied on production, 4 expected at this commit, 0 missing."]);
	assert.equal(summary, `${lines[0]}\n`);
});

test("a ledger one migration behind fails and names the missing file", async () => {
	const { code, lines, summary } = await check(FILES.slice(0, 3));
	assert.equal(code, 1);
	assert.deepEqual(lines.slice(0, 2), [
		"migration ledger: 3 applied on production, 4 expected at this commit, 1 missing.",
		"missing: 20261121000000_b.sql",
	]);
	assert.match(lines[2]!, /^Production is behind this commit\. The owner migrates it by hand/);
	assert.equal(summary, lines.map((line) => `${line}\n`).join(""));
});

test("a ledger several migrations behind fails and names each missing file in order", async () => {
	const { code, lines } = await check(["0002_baseline.sql"]);
	assert.equal(code, 1);
	assert.deepEqual(lines.slice(0, 4), [
		"migration ledger: 1 applied on production, 4 expected at this commit, 3 missing.",
		"missing: 0001_early_access.sql",
		"missing: 20261120000000_a.sql",
		"missing: 20261121000000_b.sql",
	]);
});

test("a ledger ahead of the files at this commit passes", async () => {
	const { code, lines } = await check([...FILES, "20261130000000_newer.sql"]);
	assert.equal(code, 0);
	assert.deepEqual(lines, ["migration ledger: 5 applied on production, 4 expected at this commit, 0 missing."]);
});

test("with the read-only secret unset the check prints one skip line naming it and passes", async () => {
	for (const value of ["", "   "]) {
		let read = false;
		const lines: string[] = [];
		const code = await run({
			env: { [LEDGER_ENV]: value },
			files: FILES,
			read: async () => ((read = true), []),
			out: (line) => lines.push(line),
		});
		assert.equal(code, 0);
		assert.equal(read, false);
		assert.equal(lines.length, 1);
		assert.match(lines[0]!, /^migration ledger: skipped, MIGRATION_LEDGER_DATABASE_URL is not set\./);
	}
});

test("a connection failure fails the check without printing any part of the URL", async () => {
	for (const url of [
		"postgres://ledger_user:hunter2pw@127.0.0.1:1/ledgerdb",
		"postgres://ledger_user:hunter2pw@secret-host.invalid:5432/ledgerdb",
		"not a url ledger_user:hunter2pw@secret-host",
	]) {
		const lines: string[] = [];
		const code = await run({
			env: { [LEDGER_ENV]: url },
			files: FILES,
			read: readLedger,
			out: (line) => lines.push(line),
		});
		assert.equal(code, 1, url);
		assert.equal(lines.length, 1, url);
		assert.match(
			lines[0]!,
			/^migration ledger: (could not read the production ledger|MIGRATION_LEDGER_DATABASE_URL is not a URL)/,
		);
		for (const part of URL_PARTS) assert.ok(!lines[0]!.includes(part), `${lines[0]} leaks ${part}`);
	}
});

test("an unexpected reader error is reported without its message", async () => {
	const { code, lines } = await check(async () => {
		throw new Error("connect to postgres://ledger_user:hunter2pw@secret-host failed");
	});
	assert.equal(code, 1);
	assert.deepEqual(lines, ["migration ledger: could not read the production ledger. Nothing read."]);
});

test("the expected names are the migration files in packages/db/migrations", () => {
	const files = migrationFiles();
	assert.ok(files.includes("0001_early_access.sql"));
	assert.ok(files.every((name) => name.endsWith(".sql")));
	assert.ok(!files.includes("frozen.json"));
	assert.deepEqual(files, [...files].sort());
});
