import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { down, status, up } from "../local.ts";
import { lockLifecycle } from "../ownership.ts";
import { writeLocalApp, type LocalApp } from "../state.ts";

test("INV-app: startup excludes competing up and down, stale state cannot adopt or signal a live server", async (t) => {
	const root = mkdtempSync(join(tmpdir(), "app-lifecycle-"));
	const repo = { root, common: join(root, ".git"), name: "test" };
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const unrelated = spawn(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			`
		import { createServer } from "node:http";
		let signals = 0;
		process.on("SIGTERM", () => signals++);
		const server = createServer((_, res) => res.end(String(signals)));
		server.listen(0, "127.0.0.1", () => console.log(server.address().port));
	`,
		],
		{ detached: true, stdio: ["ignore", "pipe", "inherit"] },
	);
	t.after(() => {
		unrelated.kill("SIGKILL");
	});
	const [port] = await once(unrelated.stdout!, "data");
	const origin = "http://127.0.0.1:" + Number(port);
	const app: LocalApp = {
		worktree: root,
		origin,
		mode: "dev",
		head: "test",
		ports: { app: Number(port), pg: 0, bucket: 0 },
		container: "fixture",
		image: "fixture",
		phase: "seed",
		startedAt: new Date().toISOString(),
		launchId: "previous-launch",
	};
	writeLocalApp(repo, app);
	const options = { mode: "dev", timeoutSeconds: 1 };
	const lock = lockLifecycle(repo);
	try {
		assert.match(await status(repo), /starting \(seed\)/);
		await assert.rejects(up(repo, options), /in progress/);
		assert.throws(() => down(repo), /in progress/);
	} finally {
		lock.close();
	}
	const stale = { ...app, phase: "ready", pid: unrelated.pid };
	writeLocalApp(repo, stale);
	assert.match(await status(repo), /down \(stopped/);
	await assert.rejects(up(repo, options), /no node_modules/);
	writeLocalApp(repo, { ...stale, launchId: undefined });
	assert.equal(down(repo), `down ${origin}`);
	assert.equal(await (await fetch(origin + "/access")).text(), "0");
});
