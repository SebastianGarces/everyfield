import { freshDatabase } from "./test-postgres.ts";
import { databaseEnv } from "./throwaway-postgres.ts";
import { assertLocalSettings } from "../tests/support/test-settings.mts";
import { spawnSync } from "node:child_process";
import {
	appendFileSync,
	existsSync,
	globSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { availableParallelism, loadavg, tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { type CoverageMap, suiteOf } from "../tools/ci/select.ts";
import { ciHome, type Gh, REPO } from "./check.ts";

assertLocalSettings();

export type SuiteRun = { passed: number; failed: number };
export type Engine = "chromium" | "webkit";
export const ENGINES: readonly Engine[] = ["chromium", "webkit"];

export type NightlyDeps = {
	home: string;
	now: () => number;
	load: () => { load: number; cores: number };
	slot: (project: string) => Promise<string | null>;
	checkout: () => { head: string; worktree: string; remove(): void };
	preview: (worktree: string) => Promise<{ url: string; close(): void }>;
	ui: (worktree: string, url: string, engine: Engine) => SuiteRun;
	gh: Gh;
	log: (line: string) => void;
};

type Entry =
	| { type: "nightly_skipped"; at: string; head: string | null; suite: string; reason: string }
	| ({ type: "nightly_result"; at: string; head: string; suite: string; durationMs: number } & SuiteRun);

export const nightlyLog = (home: string) => join(home, "nightly.jsonl");

const MARKER = "<!-- everyfield-nightly -->";

export function reportFailure(
	home: string,
	gh: Gh,
	entry: Extract<Entry, { type: "nightly_result" }>,
): "opened" | "commented" | "known" {
	const key = `<!-- nightly:${entry.head}:${entry.suite} -->`;
	const ledgerFile = join(home, "nightly-reported.json");
	const ledger: string[] = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, "utf8")) : [];
	if (ledger.includes(key)) return "known";
	const text = `${key}\nNightly \`${entry.suite}\` failed on main at ${entry.head}: ${entry.failed} failed, ${entry.passed} passed in ${Math.round(entry.durationMs / 1000)} s. Rerun with \`bin/dev nightly\`; the full log is in ${nightlyLog(home)}.`;
	const listed = gh([
		"issue",
		"list",
		"--repo",
		REPO,
		"--state",
		"open",
		"--search",
		`"everyfield-nightly" in:body`,
		"--json",
		"number,body,comments",
		"--limit",
		"100",
	]);
	if (listed.status !== 0) throw new Error("gh issue list failed; the nightly failure is not reported yet.");
	const issue = (JSON.parse(listed.stdout) as { number: number; body: string; comments?: { body: string }[] }[]).find(
		(i) => i.body.includes(MARKER),
	);
	let outcome: "opened" | "commented" | "known";
	if (issue && [issue.body, ...(issue.comments ?? []).map((c) => c.body)].some((b) => b.includes(key)))
		outcome = "known";
	else if (issue) {
		if (gh(["issue", "comment", String(issue.number), "--repo", REPO, "--body", text]).status !== 0)
			throw new Error("gh issue comment failed.");
		outcome = "commented";
	} else {
		const body = `${MARKER}\n${text}\n\nEach later failed nightly suite and head adds one comment here. Close this when main is green.`;
		if (
			gh(["issue", "create", "--repo", REPO, "--title", "Nightly checks failed on main", "--body", body]).status !== 0
		)
			throw new Error("gh issue create failed.");
		outcome = "opened";
	}
	writeFileSync(ledgerFile, JSON.stringify([...ledger, key]) + "\n");
	return outcome;
}

export async function nightly(deps: NightlyDeps): Promise<Entry[]> {
	mkdirSync(deps.home, { recursive: true });
	const entries: Entry[] = [];
	const at = () => new Date(deps.now()).toISOString();
	const record = (entry: Entry) => {
		entries.push(entry);
		appendFileSync(nightlyLog(deps.home), JSON.stringify(entry) + "\n");
		deps.log(JSON.stringify(entry));
		if (entry.type === "nightly_result" && entry.failed > 0)
			deps.log(`reported ${entry.suite}: ${reportFailure(deps.home, deps.gh, entry)}`);
	};
	const skip = (head: string | null, suite: string, reason: string) =>
		record({ type: "nightly_skipped", at: at(), head, suite, reason });
	const result = (head: string, suite: string, startedAt: number, run: SuiteRun) => {
		const end = deps.now();
		record({
			type: "nightly_result",
			at: new Date(end).toISOString(),
			head,
			suite,
			...run,
			durationMs: end - startedAt,
		});
	};

	const { load, cores } = deps.load();
	const busy =
		load > 2 * cores ? `the 1-minute load ${load.toFixed(1)} is above 2 × ${cores} cores` : await deps.slot("nightly");
	if (busy !== null) {
		skip(null, "all", busy);
		return entries;
	}
	const { head, worktree, remove } = deps.checkout();
	let close: (() => void) | undefined;
	try {
		const preview = await deps.preview(worktree);
		close = preview.close;
		for (const engine of ENGINES) {
			const t0 = deps.now();
			result(head, `tests/ui ${engine}`, t0, deps.ui(worktree, preview.url, engine));
		}
		return entries;
	} finally {
		try {
			close?.();
		} finally {
			remove();
		}
	}
}

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (command: string, args: readonly string[], options: { cwd?: string; env?: NodeJS.ProcessEnv } = {}) => {
	const r = spawnSync(command, args, {
		cwd: options.cwd ?? root,
		env: options.env ?? process.env,
		encoding: "utf8",
		maxBuffer: 256 * 1024 * 1024,
	});
	return {
		status: r.status ?? 1,
		signal: r.signal,
		stdout: r.stdout ?? "",
		output: `${r.stdout ?? ""}${r.stderr ?? ""}`,
	};
};
const must = <R extends { status: number; output: string }>(r: R, what: string): R => {
	if (r.status !== 0) throw new Error(`${what} failed:\n${r.output.slice(-2000)}`);
	return r;
};
const lastCount = (output: string, name: string) =>
	[...output.matchAll(new RegExp(`^(?:ℹ|#) ${name} (\\d+)\\s*$`, "gm"))].at(-1)?.[1];
export const counts = (output: string): SuiteRun => {
	const tests = lastCount(output, "tests");
	return {
		passed: Number(lastCount(output, "pass") ?? 0),
		failed: Number(lastCount(output, "fail") ?? 0) + (tests === undefined ? 1 : 0),
	};
};

export type CoverageFailure = { file: string; reason: string; test: string | null; detail: string };

const FAILURE_REPORTER = `data:text/javascript,${encodeURIComponent(`
export default async function* (source) {
	const names = [];
	for await (const { type, data } of source) {
		if (type === "test:start") names[data.nesting] = data.name;
		if (type !== "test:fail") continue;
		const error = data.details.error ?? {};
		if (error.failureType === "subtestsFailed") continue;
		yield JSON.stringify({
			names: [...names.slice(0, data.nesting), data.name],
			file: data.file ?? null,
			line: data.line ?? null,
			failureType: error.failureType ?? null,
			error: String(error.cause ?? error.message ?? error),
			exitCode: error.exitCode ?? null,
			signal: error.signal ?? null,
		}) + "\\n";
	}
}
`)}`;
type ReportedFailure = {
	names: string[];
	file: string | null;
	line: number | null;
	failureType: string | null;
	error: string;
	exitCode: number | null;
	signal: string | null;
};

const tail = (text: string, lines: number) => text.trimEnd().split("\n").slice(-lines).join("\n");

function fileFailures(
	file: string,
	worktree: string,
	run: { status: number; signal: NodeJS.Signals | null; output: string },
	report: string,
): CoverageFailure[] {
	const output = `last output:\n${tail(run.output, 40) || "(none)"}`;
	const failures = report
		.split("\n")
		.flatMap((line): ReportedFailure[] => {
			try {
				return [JSON.parse(line) as ReportedFailure];
			} catch {
				return [];
			}
		})
		.map((f): CoverageFailure => {
			const at = f.file && f.line ? ` (${relative(worktree, f.file).split(sep).join("/")}:${f.line})` : "";
			if (f.exitCode !== null || f.signal !== null)
				return {
					file,
					test: null,
					reason: f.signal
						? `its test process was killed by ${f.signal}`
						: `its test process exited with code ${f.exitCode}`,
					detail: output,
				};
			const reason =
				f.failureType === "testTimeoutFailure"
					? "timed out"
					: f.failureType === "cancelledByParent"
						? "canceled when its parent test stopped"
						: "failed";
			return { file, test: f.names.join(" › ") + at, reason, detail: f.error };
		});
	if (lastCount(run.output, "tests") === undefined)
		failures.push({
			file,
			test: null,
			reason: run.signal
				? `killed by ${run.signal} before node:test printed its result`
				: `exited with status ${run.status} and printed no test result`,
			detail: output,
		});
	else if (counts(run.output).failed > 0 && failures.length === 0)
		failures.push({ file, test: null, reason: "failed with no failing test reported", detail: output });
	return failures;
}

const formatFailure = (f: CoverageFailure) =>
	`✖ ${f.reason}: ${f.file}${f.test ? ` › ${f.test}` : ""}\n${f.detail.replace(/^/gm, "    ")}`;

const TRACE_READS = pathToFileURL(fileURLToPath(new URL("./trace-reads.mjs", import.meta.url))).href;

export function coverageMap(
	worktree: string,
	node = process.execPath,
): SuiteRun & { tests: Record<string, string[]>; failures: CoverageFailure[] } {
	worktree = realpathSync(worktree);
	const tracked = new Set(run("git", ["-C", worktree, "ls-files", "-z"]).stdout.split("\0").filter(Boolean));
	const trackedDirs = new Set(
		[...tracked].flatMap((f) =>
			f
				.split("/")
				.slice(0, -1)
				.map((_, i, parts) => parts.slice(0, i + 1).join("/") + "/"),
		),
	);
	const inRepo = (absolute: string) => {
		const path = relative(worktree, absolute).split(sep).join("/");
		return path.startsWith("../") ? null : path;
	};
	const tests: Record<string, string[]> = {};
	const total = { passed: 0, failed: 0 };
	const failures: CoverageFailure[] = [];
	for (const file of [...tracked].filter((f) => suiteOf(f)).sort()) {
		const dir = mkdtempSync(join(tmpdir(), "evf-coverage-"));
		const reads = mkdtempSync(join(tmpdir(), "evf-reads-"));
		try {
			const { NODE_TEST_CONTEXT: _, ...env } = process.env;
			const options = `${env.NODE_OPTIONS ?? ""} --import=${TRACE_READS}`.trim();
			const report = join(dir, "failures.ndjson");
			const reporters = [
				"--test-reporter=spec",
				"--test-reporter-destination=stdout",
				`--test-reporter=${FAILURE_REPORTER}`,
				`--test-reporter-destination=${report}`,
			];
			const r = run(node, ["--test", ...reporters, file], {
				cwd: worktree,
				env: { ...env, NODE_V8_COVERAGE: dir, TRACE_READS_DIR: reads, NODE_OPTIONS: options },
			});
			const c = counts(r.output);
			total.passed += c.passed;
			total.failed += c.failed;
			failures.push(...fileFailures(file, worktree, r, existsSync(report) ? readFileSync(report, "utf8") : ""));
			const reached = new Set<string>();
			for (const name of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
				const { result } = JSON.parse(readFileSync(join(dir, name), "utf8")) as { result: { url: string }[] };
				for (const { url } of result) {
					if (!url.startsWith("file://")) continue;
					const path = inRepo(fileURLToPath(url));
					if (path && tracked.has(path) && path !== file) reached.add(path);
				}
			}
			for (const name of readdirSync(reads))
				for (const line of readFileSync(join(reads, name), "utf8").split("\n").filter(Boolean)) {
					const isDir = line.endsWith("/");
					let real = line;
					try {
						real = realpathSync(line) + (isDir ? "/" : "");
					} catch {}
					const path = inRepo(real.replace(/\/$/, ""));
					if (path === null || path === "") continue;
					if (isDir ? trackedDirs.has(path + "/") : tracked.has(path) && path !== file)
						reached.add(isDir ? path + "/" : path);
				}
			tests[file] = [...reached].sort();
		} finally {
			rmSync(dir, { recursive: true, force: true });
			rmSync(reads, { recursive: true, force: true });
		}
	}
	return { ...total, tests, failures };
}

const SLOTS = join(root, ".agents/skills/verify-preview/scripts/preview-slots.mjs");
const PREVIEW = join(root, ".agents/skills/verify-preview/scripts/preview.mjs");
export const TSX = "./packages/db/node_modules/tsx/dist/esm/index.mjs";

export const seedsOf = (worktree: string) =>
	globSync("tests/ui/**/*seed.mts", { cwd: worktree })
		.filter((f) => !f.endsWith("seed-env.mts"))
		.map((file) => ({
			file,
			name: basename(file) === "seed.mts" ? basename(dirname(file)) : basename(file).replace(/-seed\.mts$/, ""),
		}))
		.sort((a, b) => Number(b.name === "people") - Number(a.name === "people") || a.file.localeCompare(b.file));

export const uiTestFiles = (worktree: string) => globSync("tests/ui/**/*.test.mjs", { cwd: worktree }).sort();

function realDeps(): NightlyDeps {
	const common = run("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"]).stdout.trim();
	const main = dirname(common);
	const home = ciHome();
	const fixtures = join(home, `nightly-fixtures-${process.pid}`);
	let database: ReturnType<typeof databaseEnv>;
	const fixtureEnv = (worktree: string) =>
		Object.fromEntries(
			seedsOf(worktree).map(({ name }) => [`${name.toUpperCase()}_UI_FIXTURE`, join(fixtures, `${name}.json`)]),
		);
	const startPreview = (worktree: string) => {
		const r = must(
			run(process.execPath, [PREVIEW, worktree], { env: { ...process.env, ...database, EVF_PREVIEW_WAIT_MS: "1" } }),
			"preview.mjs",
		);
		return JSON.parse(r.stdout.slice(r.stdout.indexOf("{"))) as { id: string; url: string };
	};
	const seed = (worktree: string, action: "up" | "down", url?: string) => {
		for (const { file } of seedsOf(worktree))
			must(
				run(process.execPath, ["--conditions=react-server", "--import", TSX, file, action, ...(url ? [url] : [])], {
					cwd: worktree,
					env: { ...process.env, ...database, ...fixtureEnv(worktree) },
				}),
				`seed ${file} ${action}`,
			);
	};
	return {
		home,
		now: Date.now,
		load: () => ({ load: loadavg()[0]!, cores: availableParallelism() }),
		slot: async (project) => {
			const { ensurePreviewSlot } = (await import(SLOTS)) as {
				ensurePreviewSlot(o: object): Promise<unknown>;
			};
			try {
				await ensurePreviewSlot({ project, waitMs: 1, pollMs: 1, log: () => {} });
				return null;
			} catch (error) {
				return (error as Error).message;
			}
		},
		checkout: () => {
			must(run("git", ["-C", main, "fetch", "--quiet", "origin", "main"]), "git fetch");
			const head = must(run("git", ["-C", main, "rev-parse", "origin/main^{commit}"]), "git rev-parse").stdout.trim();
			const worktree = join(main, ".worktrees", `nightly-${head.slice(0, 12)}-${process.pid}`);
			const remove = () => {
				rmSync(fixtures, { recursive: true, force: true });
				rmSync(join(common, "evf-evidence", `verify-preview-${basename(worktree)}.json`), { force: true });
				run("git", ["-C", main, "worktree", "remove", "--force", worktree]);
			};
			if (!existsSync(worktree))
				must(run("git", ["-C", main, "worktree", "add", "--detach", worktree, head]), "git worktree add");
			try {
				must(run("corepack", ["pnpm", "install", "--frozen-lockfile"], { cwd: worktree }), "pnpm install");
			} catch (error) {
				remove();
				throw error;
			}
			return { head, worktree, remove };
		},
		preview: async (worktree) => {
			const db = freshDatabase(worktree);
			database = databaseEnv(db.url);
			let preview: ReturnType<typeof startPreview> | undefined;
			const stop = () => {
				if (preview) run("portless", ["preview", "down", preview.id]);
			};
			const close = () => {
				try {
					stop();
					seed(worktree, "down");
				} finally {
					db.stop();
				}
			};
			try {
				preview = startPreview(worktree);
				mkdirSync(fixtures, { recursive: true });
				seed(worktree, "up", preview.url);
				stop();
				preview = startPreview(worktree);
				return { url: preview.url, close };
			} catch (error) {
				close();
				throw error;
			}
		},
		ui: (worktree, url, engine) => {
			const files = uiTestFiles(worktree);
			const r = run(
				join(worktree, "bin/dev"),
				[
					"browser",
					"run",
					"--timeout",
					"7200",
					"--",
					process.execPath,
					"--conditions=react-server",
					"--test",
					"--test-concurrency=1",
					...files,
				],
				{
					cwd: worktree,
					env: { ...process.env, ...database, ...fixtureEnv(worktree), UI_BASE_URL: url, UI_ENGINE: engine },
				},
			);
			return counts(r.output);
		},
		gh: (args) => run("gh", args),
		log: (line) => console.log(line),
	};
}

export function coverageMapCommand(args: string[], checkout = root, now = () => new Date()): number {
	if (args.length !== 1) {
		console.error("usage: node scripts/nightly.ts coverage-map <file>");
		return 2;
	}
	const head = must(run("git", ["-C", checkout, "rev-parse", "HEAD"]), "git rev-parse").stdout.trim();
	const { tests, passed, failed, failures } = coverageMap(checkout);
	console.log(`coverage: ${passed} passed, ${failed} failed over ${Object.keys(tests).length} test files at ${head}`);
	for (const failure of failures) console.error(formatFailure(failure));
	if (failed > 0) {
		console.error("coverage had failures; no coverage map is written");
		return 1;
	}
	const map: CoverageMap = { head, createdAt: now().toISOString(), tests };
	const file = args[0]!;
	writeFileSync(file + ".tmp", JSON.stringify(map, null, 2) + "\n");
	renameSync(file + ".tmp", file);
	console.log(`coverage map: ${file}`);
	return 0;
}

if (import.meta.main) {
	const [command, ...rest] = process.argv.slice(2);
	process.exitCode = coverageMapCommand(command === "coverage-map" ? rest : []);
}

export async function nightlyCommand(args: string[]): Promise<number> {
	if (args[0] === "schedule") {
		const { scheduleCommand } = await import("./nightly-schedule.ts");
		try {
			const status = scheduleCommand(args.slice(1), root);
			if (status !== null) return status;
		} catch (error) {
			console.error(`dev nightly schedule: ${(error as Error).message}`);
			return 1;
		}
	}
	if (args.length) {
		console.error("usage: dev nightly [schedule install|status|uninstall]");
		return 2;
	}
	const entries = await nightly(realDeps());
	console.log(`nightly record: ${nightlyLog(ciHome())}`);
	return entries.some((e) => e.type === "nightly_result" && e.failed > 0) ? 1 : 0;
}
