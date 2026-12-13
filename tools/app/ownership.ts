import { createHash } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { AppError, appDir, EXIT, type LocalApp, type Repo } from "./state.ts";

// SQLite holds an OS lock even while the launcher blocks in spawnSync. A crash
// releases it without requiring a process list or stale PID recovery.
function busy(error: unknown): boolean {
	return error instanceof Error && "errcode" in error && error.errcode === 5; // SQLITE_BUSY
}

function acquire(path: string) {
	const db = new DatabaseSync(path);
	try {
		db.exec("BEGIN EXCLUSIVE");
		return db;
	} catch (error) {
		db.close();
		if (busy(error)) throw new AppError(EXIT.noTarget, "another app up or down is in progress for this worktree");
		throw error;
	}
}

function held(path: string): boolean {
	if (!existsSync(path)) return false;
	const db = new DatabaseSync(path, { readOnly: true });
	try {
		db.exec("SELECT name FROM sqlite_schema");
		return false;
	} catch (error) {
		if (busy(error)) return true;
		throw error;
	} finally {
		db.close();
	}
}

// Keep the lifecycle lock outside the directory that up and down replace.
const lifecycle = (repo: Repo) => join(repo.common, "evf-app-locks", repo.name);
export const starting = (repo: Repo) => held(lifecycle(repo));

export function lockLifecycle(repo: Repo) {
	mkdirSync(join(repo.common, "evf-app-locks"), { recursive: true, mode: 0o700 });
	return acquire(lifecycle(repo));
}

export function supervisorPath(repo: Repo, app: LocalApp) {
	const identity = JSON.stringify([repo.root, app.launchId, app.pid, app.origin, app.mode, app.fingerprint]);
	return join(appDir(repo), createHash("sha256").update(identity).digest("hex") + ".lock");
}

export function serving(repo: Repo, app: LocalApp): boolean {
	return app.worktree === repo.root && !!app.launchId && !!app.pid && held(supervisorPath(repo, app));
}

export function lockSupervisor(repo: Repo, app: LocalApp) {
	const path = supervisorPath(repo, { ...app, pid: process.pid });
	const lock = acquire(path);
	process.once("exit", () => lock.close());
	return path;
}
