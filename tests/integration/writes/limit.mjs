import { execFileSync, spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { behaviorFailure, censusTimedOut, duration, limitFailure, stoppedPhase } from "./failures.mjs";

const reporter = fileURLToPath(new URL("./progress.mjs", import.meta.url));

const RETRY_ROOM = 60_000;
const CHECK_MARGIN = 3 * 60_000;

export class CensusStopped extends Error {
	constructor(stop) {
		super(stoppedPhase(stop));
		Object.assign(this, stop);
	}
}

export function censusPhases({ directory, cwd, env, files }) {
	const phases = [];
	const progress = [];
	let active;
	let stopping;
	return {
		directory,
		async run(label, args, nodeOptions) {
			const evidence = join(directory, label + ".log");
			if (stopping) throw new CensusStopped({ label, reason: stopping, evidence, log: "" });
			phases.push({ label, at: Date.now() });
			const child = spawn(process.execPath, args, {
				cwd,
				env: { ...env, NODE_OPTIONS: nodeOptions.join(" ") },
				stdio: ["ignore", "pipe", "pipe"],
			});
			let log = "";
			for (const stream of [child.stdout, child.stderr])
				stream.on("data", (chunk) => {
					log += chunk;
					appendFileSync(evidence, chunk);
				});
			const exited = new Promise((resolve, reject) => {
				child.once("error", reject);
				child.once("exit", (code, signal) => resolve({ code, signal }));
			});
			active = { child, exited };
			const { code, signal } = await exited;
			active = undefined;
			if (stopping) throw new CensusStopped({ label, reason: stopping, evidence, log });
			return { exit: code, signal, log, evidence };
		},
		reporters(label) {
			const destination = join(directory, label + ".progress.jsonl");
			progress.push(destination);
			return [
				"--test-reporter=spec",
				"--test-reporter-destination=stdout",
				"--test-reporter=" + reporter,
				"--test-reporter-destination=" + destination,
			];
		},
		rows() {
			return progress
				.filter((file) => existsSync(file))
				.flatMap((file) => readFileSync(file, "utf8").split("\n").slice(0, -1))
				.map((line) => JSON.parse(line));
		},
		failure(limit) {
			return limitFailure({ limit, directory, phases, files, rows: this.rows(), now: Date.now(), load: loadavg() });
		},
		failed() {
			return [...new Set(this.rows().flatMap((row) => (row.event === "fail" ? [row.file] : [])))];
		},
		unfinished() {
			const finished = new Set(this.rows().flatMap((row) => (row.event === "finish" ? [row.file] : [])));
			return files.filter((file) => !finished.has(file));
		},
		async stop(reason) {
			stopping ??= reason;
			if (!active?.child.pid) return;
			killTree(active.child.pid);
			await active.exited;
		},
		resume() {
			stopping = undefined;
		},
	};
}

const elapse = (ms) =>
	new Promise((resolve) => AbortSignal.timeout(Math.max(0, ms)).addEventListener("abort", resolve, { once: true }));

export async function withinLimit(
	{ limit, deadline = Infinity, phases, now = Date.now, expire = elapse, log = console.log },
	body,
) {
	try {
		for (let attempt = 1; ; attempt++) {
			const room = Math.min(limit, deadline - now());
			const pending = phases.unfinished();
			const began = now();
			if (attempt > 1) log(`Census retry: running the ${pending.length} suite files that had not finished, once`);
			const outcome = await attemptWithin({ room, phases, expire }, () => body(pending, attempt));
			if (attempt > 1)
				log(
					`Census retry: ${pending.length} suite files ${outcome.reached ? "stopped" : "ran"} in ${duration(now() - began)}`,
				);
			if (!outcome.error) return outcome.value;
			const failed = phases.failed();
			if (failed.length) outcome.error.message += "\nFailed suite files:\n  " + failed.join("\n  ");
			if (!outcome.reached || !(outcome.error instanceof CensusStopped)) throw outcome.error;
			if (failed.length)
				throw Error(behaviorFailure(outcome.error.evidence, outcome.error.log) + "\n" + outcome.error.message);
			const directory = phases.directory;
			if (attempt > 1) throw Error(censusTimedOut({ when: "after its retry", diagnosis: outcome.reached, directory }));
			if (deadline - now() < RETRY_ROOM)
				throw Error(
					censusTimedOut({
						when: "before evf's check timeout, with no time left to retry",
						diagnosis: outcome.reached,
						directory,
					}),
				);
			log(outcome.reached);
			phases.resume();
		}
	} finally {
		await phases.stop("the census ended");
	}
}

async function attemptWithin({ room, phases, expire }, run) {
	let reached;
	const work = run().then(
		(value) => ({ value }),
		(error) => ({ error }),
	);
	const limited = expire(room).then(async () => {
		reached = phases.failure(room);
		await phases.stop(`it reached its ${duration(room)} limit`);
		return work;
	});
	const outcome = await Promise.race([work, limited]);
	return { ...outcome, reached };
}

export function evfCheckDeadline({ toml, elapsed, now }) {
	const census = toml.split("[[check]]").find((block) => /^\s*name\s*=\s*"census"\s*$/m.test(block));
	const minutes = Number(/^\s*timeout_minutes\s*=\s*(\d+)\s*$/m.exec(census ?? "")?.[1]);
	if (!minutes || elapsed === undefined || elapsed >= minutes * 60_000) return Infinity;
	return now - elapsed + minutes * 60_000 - CHECK_MARGIN;
}

export function etimeMs(etime) {
	const match = /^(?:(?:(\d+)-)?(\d+):)?(\d+):(\d+)$/.exec(etime.trim());
	if (!match) return undefined;
	const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
	return (((days * 24 + hours) * 60 + minutes) * 60 + seconds) * 1000;
}

export function checkElapsed(pid = process.pid) {
	const ps = (field, of) => execFileSync("ps", ["-o", field + "=", "-p", String(of)], { encoding: "utf8" }).trim();
	try {
		return etimeMs(ps("etime", ps("pgid", pid)));
	} catch {
		return undefined;
	}
}

export function killTree(root) {
	const frozen = new Set();
	try {
		for (let found = [root]; found.length; found = childrenOf(frozen).filter((pid) => !frozen.has(pid)))
			for (const pid of found) {
				frozen.add(pid);
				sendSignal(pid, "SIGSTOP");
			}
	} finally {
		for (const pid of frozen) sendSignal(pid, "SIGKILL");
	}
}

function childrenOf(parents) {
	const { error, status, stdout, stderr } = spawnSync("pgrep", ["-P", [...parents].join(",")], { encoding: "utf8" });
	if (error) throw error;
	if (status === 1) return [];
	if (status !== 0) throw Error("Cannot list census children: " + stderr);
	const children = stdout.trim().split(/\s+/).map(Number);
	if (!children.every((pid) => Number.isSafeInteger(pid) && pid > 1)) throw Error("Invalid census child PID");
	return children;
}

export function sendSignal(pid, name) {
	try {
		return process.kill(pid, name);
	} catch (error) {
		if (error.code !== "ESRCH") throw error;
		return false;
	}
}
