import { spawn } from "node:child_process";
import {
	appendFileSync,
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { inEastern, readStop, STOP_FILE, writeState, type Stop } from "./stop.ts";
import {
	cronSecretPath,
	driveLockPath,
	drivePid,
	driveRunPath,
	driverLogPath,
	fail,
	heardPath,
	previewsPath,
	readFile,
	eligible,
	stopStatePath,
} from "./store.ts";

const VERCEL_PROJECT = { orgId: "team_JKEPRxDWACtp9hugEthW215I", projectId: "prj_N6MhFGqi0UW5Iaa6RBDpusMKxMwu" };
const ROUTE = "/api/cron/jobs";
const MAX_SECONDS = "330";
const MARK = "qa-cron-http:";
const STOP_ROUTE = "/api/qa/stop";
const HEARTBEAT_ROUTE = "/api/qa/heartbeat";

type Pushed = "stopped" | "open" | "unsupported";
type Driven = {
	deployment: string;
	secret: string;
	header: string;
	log: string;
	pushed?: Pushed;
	pushing?: boolean;
	beatDue: number | "unsupported";
	beating?: boolean;
	heard?: boolean;
};

export function drive(root: string, runArg: string): number {
	const run = resolve(runArg);
	const registry = previewsPath(root);
	if (!statSync(run, { throwIfNoEntry: false })?.isDirectory())
		fail(`qa drive --run needs an existing run folder; ${run} is not one.`);
	const minute = Number(process.env.QA_DRIVE_MINUTE_MS) || 60_000;
	const offset = Math.round(minute / 30);
	const scanMs = Math.min(5_000, Math.round(minute / 5));
	const beatEvery = Math.round(minute / 2);
	const beatMs = beatEvery - scanMs;
	const tickLog = process.env.QA_DRIVE_TICK_LOG;
	const note = (line: string, at = Date.now()) => {
		if (tickLog) appendFileSync(tickLog, `${at} ${line}\n`);
	};

	const lock = driveLockPath(root);
	takeLock(root, lock);
	writeFileSync(driveRunPath(root), `${run}\n`, { mode: 0o600 });

	const dir = mkdtempSync(join(tmpdir(), "evf-qa-cron-"));
	const cleanup = () => {
		rmSync(dir, { recursive: true, force: true });
		try {
			if (readFileSync(lock, "utf8").trim() === String(process.pid)) {
				rmSync(driveRunPath(root), { force: true });
				rmSync(lock, { force: true });
			}
		} catch {}
	};
	process.on("exit", cleanup);
	mkdirSync(join(dir, ".vercel"));
	writeFileSync(join(dir, ".vercel/project.json"), JSON.stringify(VERCEL_PROJECT));

	const driven = new Map<string, Driven>();
	const write = (d: Driven, line: string) =>
		appendFileSync(d.log, `${new Date().toISOString()} ${line.split(d.secret).join("<redacted>")}\n`, { mode: 0o600 });

	function stopOne(id: string, why: string): void {
		const d = driven.get(id);
		if (!d) return;
		driven.delete(id);
		write(d, `stopped: ${why}`);
		rmSync(d.header, { force: true });
		console.log(`qa drive: stopped ${id}: ${why}`);
	}

	function current(id: string, d: Driven) {
		try {
			const row = readFile(registry).previews.find((r) => r.id === id);
			return (
				row &&
				row.deployment === d.deployment &&
				eligible(row, run) &&
				existsSync(join(dirname(registry), id + ".cron-secret"))
			);
		} catch {
			return false;
		}
	}

	function tick(id: string, d: Driven, due: number | "now"): void {
		if (!current(id, d)) return;
		note(`call ${id} ${due}`);
		const child = spawn(
			"vercel",
			[
				"curl",
				ROUTE,
				"--deployment",
				d.deployment,
				"--",
				"--silent",
				"--show-error",
				"--max-time",
				MAX_SECONDS,
				"--header",
				`@${d.header}`,
				"--write-out",
				`\n${MARK}%{http_code}\n`,
			],
			{ cwd: dir, stdio: ["ignore", "pipe", "pipe"] },
		);
		let out = "",
			err = "";
		child.stdout.on("data", (chunk) => (out += chunk));
		child.stderr.on("data", (chunk) => (err += chunk));
		const record = (line: string) => driven.get(id) === d && write(d, line);
		child.on("error", (error: NodeJS.ErrnoException) =>
			record(`failed: vercel could not start (${error.code ?? error.name})`),
		);
		child.on("close", (code) => {
			const at = out.lastIndexOf(MARK);
			const status = at === -1 ? "" : out.slice(at + MARK.length).trim();
			const body = (at === -1 ? out : out.slice(0, at)).trim().replace(/\s+/g, " ").slice(0, 300);
			if (status === "200") record(`ok: HTTP 200 ${body}`);
			else if (code !== null || status)
				record(
					`failed: ${status ? `HTTP ${status} ${body}` : `vercel curl exit ${code}`} ${err.trim().split("\n").slice(-3).join(" | ").slice(0, 300)}`.trim(),
				);
		});
	}

	function post(d: Driven, route: string, body: string | undefined, done: (status: string, failure?: string) => void) {
		const json = body === undefined ? [] : ["--header", "Content-Type: application/json", "--data", body];
		const child = spawn(
			"vercel",
			[
				"curl",
				route,
				"--deployment",
				d.deployment,
				"--",
				"--silent",
				"--show-error",
				"--max-time",
				"30",
				"--request",
				"POST",
				"--header",
				`@${d.header}`,
				...json,
				"--write-out",
				`\n${MARK}%{http_code}\n`,
			],
			{ cwd: dir, stdio: ["ignore", "pipe", "pipe"] },
		);
		let out = "",
			finished = false;
		const finish = (status: string, failure?: string) => {
			if (finished) return;
			finished = true;
			done(status, failure);
		};
		child.stdout.on("data", (chunk) => (out += chunk));
		child.stderr.on("data", () => {});
		child.on("error", (error: NodeJS.ErrnoException) =>
			finish("", `vercel could not start (${error.code ?? error.name})`),
		);
		child.on("close", () => {
			const at = out.lastIndexOf(MARK);
			finish(at === -1 ? "" : out.slice(at + MARK.length).trim());
		});
	}

	function push(id: string, d: Driven, stop: Stop): void {
		const state = writeState(stop, id);
		const target = state === "stopped" ? "stopped" : "open";
		if (d.pushing || d.pushed === target || d.pushed === "unsupported") return;
		if (!current(id, d)) return;
		d.pushing = true;
		note(`push ${id} ${target}`);
		const settle = (pushed: Pushed | undefined, line: string) => {
			d.pushing = false;
			if (driven.get(id) !== d) return;
			write(d, line);
			if (!pushed) return;
			d.pushed = pushed;
			writeFileSync(stopStatePath(root, id), `${pushed}\n`, { mode: 0o600 });
			console.log(`qa drive: ${inEastern(new Date())} ${id}: ${line}`);
		};
		post(d, STOP_ROUTE, JSON.stringify({ stopped: target === "stopped" }), (status, failure) => {
			const why = !stop.raised
				? `no ${STOP_FILE} in ${run}`
				: state === "exempt"
					? `a STOP-P0-EXEMPT-*.md in ${run} names ${id}`
					: `${stop.file}, raised ${inEastern(stop.since)}`;
			if (failure) settle(undefined, `stop push failed: ${failure}`);
			else if (status === "200")
				settle(
					target,
					`${target === "stopped" ? "stop pushed: writes refused" : "lift pushed: writes open"} at ${inEastern(new Date())} (${why})`,
				);
			else if (status === "404")
				settle(
					"unsupported",
					`stop push failed: HTTP 404, this deployment has no ${STOP_ROUTE} (built before T-847), so STOP-P0 cannot reach it`,
				);
			else settle(undefined, `stop push failed: ${status ? `HTTP ${status}` : "no answer"}; retrying`);
		});
	}

	function beat(id: string, d: Driven): void {
		const started = Date.now();
		if (d.beating || d.beatDue === "unsupported" || started < d.beatDue) return;
		if (!current(id, d)) return;
		d.beating = true;
		note(`beat ${id}`);
		post(d, HEARTBEAT_ROUTE, undefined, (status, failure) => {
			d.beating = false;
			if (driven.get(id) !== d) return;
			const at = new Date();
			if (status === "200") {
				d.beatDue = started + beatMs;
				writeFileSync(heardPath(root, id), `${at.toISOString()}\n`, { mode: 0o600 });
				if (!d.heard) write(d, `heartbeat ok at ${inEastern(at)}: writes open unless STOP-P0 applies`);
				d.heard = true;
			} else if (status === "404") {
				d.beatDue = "unsupported";
				writeFileSync(heardPath(root, id), "unsupported\n", { mode: 0o600 });
				write(
					d,
					`heartbeat failed: HTTP 404, this deployment has no ${HEARTBEAT_ROUTE} (built before T-852), so it does not fail closed`,
				);
			} else {
				d.beatDue = Date.now();
				d.heard = false;
				write(
					d,
					`heartbeat failed at ${inEastern(at)}: ${failure ?? (status ? `HTTP ${status}` : "no answer")}; retrying`,
				);
			}
		});
	}

	function sync(): void {
		note("scan");
		let records;
		try {
			records = readFile(registry).previews.filter((r) => eligible(r, run));
		} catch {
			return;
		}
		const ids = new Map(records.map((r) => [r.id, r.deployment]));
		for (const id of [...driven.keys()])
			if (ids.get(id) !== driven.get(id)?.deployment) stopOne(id, "preview no longer eligible");
			else if (!existsSync(cronSecretPath(root, id))) stopOne(id, "bin/qa down removed the preview");
		for (const r of records) {
			if (driven.has(r.id) || !r.deployment) continue;
			let secret: string;
			try {
				secret = readFileSync(cronSecretPath(root, r.id), "utf8").trim();
			} catch {
				continue;
			}
			const header = join(dir, `${r.id}.header`);
			writeFileSync(header, `Authorization: Bearer ${secret}\n`, { mode: 0o600 });
			const d: Driven = { deployment: r.deployment, secret, header, log: driverLogPath(root, r.id), beatDue: 0 };
			driven.set(r.id, d);
			write(
				d,
				`started: qa drive pid ${process.pid}, ${ROUTE} every minute and ${HEARTBEAT_ROUTE} every ${beatEvery / 1000} seconds on ${r.deployment}`,
			);
			console.log(`qa drive: driving ${r.id} (${r.deployment}). Log: ${d.log}`);
			tick(r.id, d, "now");
		}
		for (const [id, d] of driven) beat(id, d);

		const stop = readStop(run);
		for (const [id, d] of driven) push(id, d, stop);
	}

	function schedule(): void {
		const now = Date.now();
		const next = Math.ceil((now - offset + 1) / minute) * minute + offset;
		note(`next ${next}`, now);
		setTimeout(() => {
			for (const [id, d] of driven) tick(id, d, next);
			schedule();
		}, next - now);
	}

	let stopping = false;
	const stop = (signal: string) => {
		if (stopping) return;
		stopping = true;
		for (const id of [...driven.keys()]) stopOne(id, `qa drive ended (${signal})`);
		cleanup();
		console.log(`qa drive: stopped (${signal}).`);
		process.exit(0);
	};
	for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"] as const) process.on(signal, () => stop(signal));

	console.log(
		`qa drive: pid ${process.pid} calls ${ROUTE} once a minute for eligible previews in ${previewsPath(root)}. Stop it with Ctrl-C.`,
	);
	console.log(
		`qa drive: watching ${run} for ${STOP_FILE}: while it exists, every preview no STOP-P0-EXEMPT-*.md names refuses writes.`,
	);
	console.log(
		`qa drive: sends each preview a heartbeat every ${beatEvery / 1000} seconds at most. A QA preview that has not heard one for 2 minutes refuses writes.`,
	);
	sync();
	schedule();
	setInterval(sync, scanMs);
	return 0;
}

function takeLock(root: string, lock: string): void {
	mkdirSync(dirname(lock), { recursive: true, mode: 0o700 });
	const draft = `${lock}.${process.pid}`;
	writeFileSync(draft, `${process.pid}\n`, { mode: 0o600 });
	try {
		for (let attempt = 0; ; attempt++) {
			try {
				linkSync(draft, lock);
				return;
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
				const held = drivePid(root);
				if (held)
					fail(`qa drive already runs for this repository (pid ${held}). Stop it with Ctrl-C in its terminal first.`);
				if (attempt) fail(`${lock} could not be replaced. If no qa drive runs, remove that file.`);
				rmSync(lock, { force: true });
			}
		}
	} finally {
		rmSync(draft, { force: true });
	}
}
