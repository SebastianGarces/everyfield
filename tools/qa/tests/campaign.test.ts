import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";

test("INV-qa: offline setup failure removes the disposable worktree without hosted provisioning", (t) => {
	const home = realpathSync(mkdtempSync(join(tmpdir(), "qa-campaign-")));
	t.after(() => rmSync(home, { recursive: true, force: true }));
	const cwd = join(home, "source");
	mkdirSync(cwd);
	const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" });
	git("init", "-q");
	git("-c", "user.email=qa@example.test", "-c", "user.name=QA", "commit", "-qm", "fixture", "--allow-empty");
	const before = git("worktree", "list", "--porcelain");
	const marker = join(home, "hosted");
	for (const tool of ["corepack", "neonctl", "vercel"]) {
		const action = tool === "corepack" ? 'echo "offline install failed" >&2' : 'touch "$HOME/hosted"';
		writeFileSync(join(home, tool), `#!/bin/sh\n${action}\nexit 1\n`, { mode: 0o755 });
	}
	const result = spawnSync(
		process.execPath,
		[join(import.meta.dirname, "../main.ts"), "campaign", "qa-2026-12-21-failure"],
		{ cwd, encoding: "utf8", env: { HOME: home, PATH: home + delimiter + process.env.PATH } },
	);
	assert.equal(result.status, 1);
	assert.match(result.stderr, /offline install failed/);
	assert.equal(existsSync(marker), false);
	assert.equal(git("worktree", "list", "--porcelain"), before);
});
