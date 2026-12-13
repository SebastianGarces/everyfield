import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { constants, homedir, tmpdir } from "node:os";
import { join } from "node:path";

const TAG = "EVF_BROWSER_RUN";
const AGENT_BROWSER_DIR = join(homedir(), ".agent-browser");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// macOS denies the setuid ps in a seat. Query our UID directly and only return
// PIDs with the exact inherited tag, including browsers in their own process groups.
const macTaggedProcesses = String.raw`
import ctypes as c, json, os, sys

lib = c.CDLL(None)
PROC_UID_ONLY = 4
CTL_KERN, KERN_PROCARGS2 = 1, 49
pids = (c.c_int * os.sysconf("SC_CHILD_MAX"))()
n = lib.proc_listpids(PROC_UID_ONLY, os.getuid(), pids, c.sizeof(pids))
if n <= 0 or n >= c.sizeof(pids):
    raise RuntimeError("incomplete process list")

args = c.create_string_buffer(os.sysconf("SC_ARG_MAX"))
tag = sys.argv[1].encode()
matches = []
for pid in pids[:n // c.sizeof(c.c_int)]:
    if pid <= 0 or pid == os.getpid():
        continue
    size = c.c_size_t(len(args))
    mib = (c.c_int * 3)(CTL_KERN, KERN_PROCARGS2, pid)
    if lib.sysctl(mib, 3, args, c.byref(size), None, 0) != 0:
        continue  # Exited or inaccessible.
    data = args[:size.value]
    if tag not in data:
        continue
    # KERN_PROCARGS2 lays out argc, executable path, padding, argv, then env.
    argc = int.from_bytes(data[:4], sys.byteorder)
    fields = data[4:].partition(b"\0")[2].lstrip(b"\0").split(b"\0")
    if tag in fields[argc:]:
        matches.append(pid)
print(json.dumps(matches))
`;

export function taggedProcesses(token: string): number[] {
	const needle = `${TAG}=${token}`;
	let pids: number[];
	if (process.platform === "linux") {
		pids = readdirSync("/proc")
			.filter((d) => /^\d+$/.test(d))
			.filter((d) => {
				try {
					return readFileSync(`/proc/${d}/environ`, "utf8").split("\0").includes(needle);
				} catch {
					return false;
				}
			})
			.map(Number);
	} else {
		const result = execFileSync("/usr/bin/python3", ["-I", "-c", macTaggedProcesses, needle], { encoding: "utf8" });
		pids = JSON.parse(result);
	}
	return pids.filter((pid) => pid !== process.pid);
}

function signal(pid: number, sig: NodeJS.Signals): void {
	try {
		process.kill(pid, sig);
	} catch {}
}

async function stopTagged(token: string): Promise<number[]> {
	for (const [sig, waitMs] of [
		["SIGTERM", 5000],
		["SIGKILL", 2000],
	] as const) {
		const pids = taggedProcesses(token);
		if (!pids.length) return [];
		for (const pid of pids) signal(pid, sig);
		for (let t = 0; t < waitMs && taggedProcesses(token).length; t += 100) await sleep(100);
	}
	return taggedProcesses(token);
}

export type BrowserRunOptions = { timeoutSeconds: number; session?: string };

export async function browserRun(argv: string[], opts: BrowserRunOptions): Promise<number> {
	const token = randomBytes(8).toString("hex"),
		tmp = mkdtempSync(join(tmpdir(), "browser-run-")),
		session = opts.session ?? `evf-${token}`;
	const env = {
		...process.env,
		[TAG]: token,
		TMPDIR: tmp,
		AGENT_BROWSER_SESSION: session,
		AGENT_BROWSER_IDLE_TIMEOUT_MS: process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS ?? "300000",
	};
	const child = spawn(argv[0]!, argv.slice(1), { detached: true, stdio: "inherit", env });
	let stopped: { reason: string; code: number } | undefined;
	const stop = (reason: string, code: number) => {
		stopped ??= { reason, code };
		if (child.pid) signal(-child.pid, "SIGTERM");
		setTimeout(() => child.pid && signal(-child.pid, "SIGKILL"), 5000).unref();
	};
	const timer = setTimeout(() => stop(`timed out after ${opts.timeoutSeconds}s`, 124), opts.timeoutSeconds * 1000);
	const handlers = (["SIGINT", "SIGTERM", "SIGHUP"] as const).map((sig) => {
		const h = () => stop(`received ${sig}`, 128 + constants.signals[sig]);
		process.on(sig, h);
		return [sig, h] as const;
	});
	const exit = await new Promise<number>((resolve) => {
		child.on("error", (e) => {
			console.error(`browser run: cannot start ${argv[0]}: ${e.message}`);
			resolve(127);
		});
		child.on("exit", (code, sig) => resolve(code ?? 128 + (sig ? constants.signals[sig] : 0)));
	});
	clearTimeout(timer);
	if (child.pid) signal(-child.pid, "SIGTERM");

	if (existsSync(join(AGENT_BROWSER_DIR, `${session}.pid`)))
		spawnSync("agent-browser", ["--session", session, "close"], { env, stdio: "ignore", timeout: 15000 });
	let left: number[];
	try {
		left = await stopTagged(token);
	} finally {
		if (!opts.session && existsSync(AGENT_BROWSER_DIR))
			for (const f of readdirSync(AGENT_BROWSER_DIR))
				if (f.startsWith(`${session}.`)) rmSync(join(AGENT_BROWSER_DIR, f), { force: true });
		for (const [sig, h] of handlers) process.off(sig, h);
		rmSync(tmp, { recursive: true, force: true });
	}

	if (stopped) console.error(`browser run: ${stopped.reason}; stopped the run.`);
	if (left.length) {
		console.error(`browser run: processes still running after SIGKILL: ${left.join(", ")}`);
		return exit || 1;
	}
	console.error("browser run: no browser process from this run is left.");
	return stopped?.code ?? exit;
}
