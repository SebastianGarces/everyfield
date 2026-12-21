import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { spawnRunner } from "./check.ts";
import { assertLocalSettings, disposableUrl } from "../tests/support/test-settings.mts";
import { databaseEnv, sleepSync, startPostgres, watchProcess } from "./throwaway-postgres.ts";

export function freshDatabase(root: string) {
	assertLocalSettings();
	return startPostgres({
		root,
		run: spawnRunner,
		env: {},
		scope: `test-${randomUUID()}`,
		readyTimeoutMs: 60_000,
		sleep: sleepSync,
		watch: watchProcess,
	});
}

export function prepareDatabase() {
	assertLocalSettings();
	if (process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED) {
		Object.assign(process.env, databaseEnv(disposableUrl().href));
		return;
	}
	const db = freshDatabase(resolve(import.meta.dirname, ".."));
	Object.assign(process.env, databaseEnv(db.url));
	return db.stop;
}

if (import.meta.main) {
	const stop = prepareDatabase();
	try {
		const result = spawnSync(process.argv[2]!, process.argv.slice(3), { stdio: "inherit" });
		if (result.error) throw result.error;
		process.exitCode = result.status ?? 1;
	} finally {
		stop?.();
	}
}
