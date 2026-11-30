import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, watch } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { limitFailure, overrunNotice } from "./failures.mjs";

const reporter = fileURLToPath(new URL("./progress.mjs", import.meta.url));

export function censusPhases({ directory, cwd, env, files }) {
	const phases = [];
	const progress = join(directory, "progress.jsonl");
	let active;
	let stopped = false;
	return {
		async run(label, args, nodeOptions) {
			if (stopped) throw Error(`The census stopped before its ${label} phase`);
			phases.push({ label, at: Date.now() });
			const child = spawn(process.execPath, args, {
				cwd,
				env: { ...env, NODE_OPTIONS: nodeOptions.join(" ") },
				stdio: ["ignore", "pipe", "pipe"],
			});
			const evidence = join(directory, label + ".log");
			let log = "";
			for (const stream of [child.stdout, child.stderr])
				stream.on("data", (chunk) => {
					log += chunk;
					appendFileSync(evidence, chunk);
				});
			const exited = new Promise((resolve, reject) => {
				child.once("error", reject);
				child.once("exit", resolve);
			});
			active = { child, exited };
			const exit = await exited;
			active = undefined;
			return { exit, log, evidence };
		},
		reporters: [
			"--test-reporter=spec",
			"--test-reporter-destination=stdout",
			"--test-reporter=" + reporter,
			"--test-reporter-destination=" + progress,
		],
		rows() {
			const log = existsSync(progress) ? readFileSync(progress, "utf8") : "";
			return log
				.split("\n")
				.slice(0, -1)
				.map((line) => JSON.parse(line));
		},
		failure(limit) {
			return limitFailure({ limit, directory, phases, files, rows: this.rows(), now: Date.now(), load: loadavg() });
		},
		watch(change, signal) {
			// A folder watch reports new files only, not appends, so the progress file gets its own watch once it exists.
			let watched = false;
			const follow = () => {
				if (watched || !existsSync(progress)) return;
				watched = true;
				watch(progress, { signal }, change);
			};
			watch(directory, { signal }, () => {
				follow();
				change();
			});
			follow();
		},
		failed() {
			return [...new Set(this.rows().flatMap((row) => (row.event === "fail" ? [row.file] : [])))];
		},
		async stop() {
			stopped = true;
			if (!active?.child.pid) return;
			killTree(active.child.pid);
			await active.exited;
		},
	};
}

// Outside evf the limit fails the census. Under an evf check (`overrun`), a census past its limit with no failing test
// prints the same diagnosis and keeps running: evf's own check timeout then ends it as an environment failure, which evf
// retries by itself, while a suite that fails past the limit still stops it as a change failure (D-3255).
export async function withinLimit({ limit, phases, overrun = false }, body) {
	const deadline = AbortSignal.timeout(limit);
	const watching = new AbortController();
	let reached;
	let failed = [];
	const limited = new Promise((resolve) => {
		const stopOnFailure = () => {
			failed = phases.failed();
			if (failed.length) resolve();
			return failed.length > 0;
		};
		deadline.addEventListener(
			"abort",
			() => {
				reached = phases.failure(limit);
				if (!overrun || stopOnFailure()) return resolve();
				console.log(overrunNotice(reached));
				phases.watch(stopOnFailure, watching.signal);
			},
			{ once: true },
		);
	});
	const work = body().then(
		(value) => ({ value }),
		(error) => ({ error }),
	);
	try {
		const stopped = limited.then(() => phases.stop()).then(() => (overrun ? work : {}));
		const outcome = await Promise.race([work, stopped]);
		// Stopped at the limit outside evf, the body's own error is only the stop's echo, and it may never settle.
		if (reached && !overrun) throw Error(reached);
		if (outcome.error && failed.length) outcome.error.message += "\nFailed suite files:\n  " + failed.join("\n  ");
		if (outcome.error) throw outcome.error;
		return outcome.value;
	} finally {
		watching.abort();
		await phases.stop();
	}
}

function killTree(root) {
	const frozen = new Set();
	for (let found = [root]; found.length; found = childrenOf(frozen).filter((pid) => !frozen.has(pid)))
		for (const pid of found) {
			frozen.add(pid);
			signal(pid, "SIGSTOP");
		}
	for (const pid of frozen) signal(pid, "SIGKILL");
}

function childrenOf(parents) {
	return execFileSync("ps", ["-Ao", "pid=,ppid="], { encoding: "utf8" })
		.trim()
		.split("\n")
		.map((line) => line.trim().split(/\s+/).map(Number))
		.filter(([, parent]) => parents.has(parent))
		.map(([pid]) => pid);
}

function signal(pid, name) {
	try {
		process.kill(pid, name);
	} catch (error) {
		if (error.code !== "ESRCH") throw error;
	}
}
