import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { localJob } from "../app/local.ts";
import { readLocalApp, repoAt, run, type Repo } from "../app/state.ts";
import { pidAlive } from "./containers.ts";
import { readStop, writeState } from "./stop.ts";
import { fail } from "./store.ts";

const modes = ["read", "write", "fresh"];

async function command(cwd: string, program: string, args: string[], id?: string) {
	const child = spawn(program, args, {
		cwd,
		stdio: "inherit",
		detached: true,
		env: { PATH: process.env.PATH, HOME: homedir(), TMPDIR: process.env.TMPDIR, EVF_LOCAL_QA_ID: id },
	});
	await new Promise<void>((resolve, reject) => {
		child.once("error", reject);
		child.once("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${program} ${args[0]} failed`))));
	});
}

async function supervise(repo: Repo, folder: string, id: string) {
	if (readLocalApp(repo)?.qaId !== id) fail("Missing local campaign identity");
	let previous: boolean | undefined;
	let heard = 0;
	let nextJob = 0;
	let busy = false;
	let running = false;
	async function tick() {
		const stop = readStop(folder);
		if (!existsSync(folder)) fail("Lost campaign folder");
		const stopped = writeState(stop, id) === "stopped";
		if (previous !== stopped) {
			previous = undefined;
			const status = await localJob(repo, "/api/qa/stop", stopped);
			if (status !== 200) fail(`stop HTTP ${status}`);
			previous = stopped;
			console.log(id, "writes", writeState(stop, id));
		}
		if (Date.now() - heard >= 25000) {
			const status = await localJob(repo, "/api/qa/heartbeat");
			if (status !== 200) fail(`heartbeat HTTP ${status}`);
			heard = Date.now();
		}
		if (!busy && !stopped && Date.now() >= nextJob) {
			busy = true;
			nextJob = Date.now() + 60000;
			void localJob(repo, "/api/cron/jobs")
				.then(
					(status) => console.log(id, "jobs HTTP", status),
					() => console.error(id, "jobs failed"),
				)
				.finally(() => {
					busy = false;
				});
		}
	}
	await tick();
	const timer = setInterval(async () => {
		if (running) return;
		running = true;
		try {
			await tick();
		} catch {
			console.error(id, "supervision failed, retrying");
		} finally {
			running = false;
		}
	}, 5000);
	return () => clearInterval(timer);
}

export async function campaign(name: string, recover: boolean) {
	if (!/^qa-\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail("Expected qa-YYYY-MM-DD-name");
	const { root, common } = repoAt(process.cwd());
	const parent = join(homedir(), ".local", "share", "everyfield-qa");
	const folder = join(parent, name);
	const owner = join(folder, "owner.json");
	const build = run("git", ["rev-parse", "HEAD"]).stdout.trim();
	if (recover) {
		if (!existsSync(owner)) return;
		const saved = JSON.parse(readFileSync(owner, "utf8"));
		if (saved.common !== common || pidAlive(saved.pid)) fail("Another repository or live campaign owns this run");
	} else {
		mkdirSync(parent, { recursive: true, mode: 0o700 });
		if (existsSync(folder)) fail("Choose an unused campaign name");
		mkdirSync(folder);
		writeFileSync(owner, JSON.stringify({ common, build, pid: process.pid }));
	}
	const done = Promise.withResolvers<void>();
	let ending = recover;
	const stop = () => {
		ending = true;
		done.resolve();
	};
	for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, stop);
	const timers: (() => void)[] = [];
	console.log("RUN", folder, "pid", process.pid);
	try {
		for (const mode of modes) {
			if (ending) return;
			const id = name + "-" + mode;
			const cwd = join(folder, id);
			await command(root, "git", ["worktree", "add", "--detach", cwd, build]);
			if (ending) return;
			await command(cwd, "corepack", ["pnpm", "install", "--offline", "--frozen-lockfile", "--reporter=silent"]);
			if (ending) return;
			await command(cwd, "bin/app", ["up", "--mode", "dev"], id);
			timers.push(await supervise(repoAt(cwd), folder, id));
			console.log(mode, cwd);
		}
		console.log("Campaign ready. Ctrl-C to finish.");
		await done.promise;
	} finally {
		for (const cancel of timers) cancel();
		const results = await Promise.allSettled(
			modes.map(async (mode) => {
				const cwd = join(folder, name + "-" + mode);
				if (!existsSync(cwd)) return;
				const repo = repoAt(cwd);
				if (repo.common !== common || repo.root !== cwd) fail("Unexpected worktree");
				if (readLocalApp(repo)) await command(cwd, "bin/app", ["down"]);
				await command(root, "git", ["worktree", "remove", "--force", cwd]);
			}),
		);
		if (results.some((result) => result.status === "rejected"))
			fail(`Cleanup incomplete. Retry bin/qa recover ${name}`);
		rmSync(owner);
	}
}
