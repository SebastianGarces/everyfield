import "../../../tests/support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
	accessSync,
	constants,
	existsSync,
	globSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { copyWorkspace } from "../typecheck-corpus.ts";

const repo = resolve(import.meta.dirname, "../../..");
const tool = join(repo, "tools/ci/typecheck.ts");
const rootPkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
const PACKAGES = [
	"apps/web",
	"packages/contracts",
	"packages/db",
	"packages/domain",
	"packages/evry",
	"packages/evry-scripted",
	"packages/reference",
	"packages/ui",
];
const scriptsOf = (dir: string): Record<string, string> =>
	JSON.parse(readFileSync(join(repo, dir, "package.json"), "utf8")).scripts;
const bunScript = scriptsOf("packages/ui")["typecheck:bun"]!;

const BUN_BINARIES = new Set(["bun", "bunx"]);

function pathWithoutBun(t: { after: (fn: () => void) => void }): string {
	return (process.env.PATH ?? "")
		.split(delimiter)
		.map((dir) => {
			try {
				accessSync(join(dir, "bun"), constants.X_OK);
			} catch {
				return dir;
			}
			const dirWithoutBun = mkdtempSync(join(tmpdir(), "path-without-bun-"));
			t.after(() => rmSync(dirWithoutBun, { recursive: true, force: true }));
			for (const name of readdirSync(dir)) {
				if (!BUN_BINARIES.has(name)) symlinkSync(join(dir, name), join(dirWithoutBun, name));
			}
			return dirWithoutBun;
		})
		.join(delimiter);
}

type Fixture = { root: string; state: string; close: () => void };

function workspace(
	packages: Record<string, { scripts: Record<string, string>; files?: Record<string, string> }>,
	rootScripts: Record<string, string> = {},
): Fixture {
	const root = mkdtempSync(join(tmpdir(), "typecheck-"));
	const state = mkdtempSync(join(tmpdir(), "typecheck-state-"));
	writeFileSync(join(root, "pnpm-workspace.yaml"), "packages:\n  - apps/*\n  - packages/*\n");
	writeFileSync(join(root, "package.json"), JSON.stringify({ name: "fixture", private: true, scripts: rootScripts }));
	for (const [dir, { scripts, files }] of Object.entries(packages)) {
		mkdirSync(join(root, dir), { recursive: true });
		writeFileSync(join(root, dir, "package.json"), JSON.stringify({ name: dir.replace("/", "-"), scripts }));
		for (const [file, content] of Object.entries(files ?? {})) {
			mkdirSync(join(root, dir, file, ".."), { recursive: true });
			writeFileSync(join(root, dir, file), content);
		}
	}
	return {
		root,
		state,
		close: () => {
			rmSync(root, { recursive: true, force: true });
			rmSync(state, { recursive: true, force: true });
		},
	};
}

function tools(f: Fixture, projects: Record<string, string>): string {
	mkdirSync(join(f.root, "node_modules/typescript-7/bin"), { recursive: true });
	writeFileSync(join(f.root, "node_modules/typescript-7/bin/tsc"), '#!/bin/sh\nexec sh "$3"\n', { mode: 0o755 });
	for (const [project, body] of Object.entries(projects)) {
		mkdirSync(join(f.root, project, ".."), { recursive: true });
		writeFileSync(join(f.root, project), body);
	}
	const pkg = JSON.parse(readFileSync(join(f.root, "package.json"), "utf8"));
	pkg.scripts["typecheck:tools"] = `node tools/ci/typecheck.ts typecheck:tools -p ${Object.keys(projects).join(" ")}`;
	writeFileSync(join(f.root, "package.json"), JSON.stringify(pkg));
	return pkg.scripts["typecheck:tools"];
}

function checkable(root: string, dir: string) {
	symlinkSync(join(repo, "node_modules"), join(root, "node_modules"));
	writeFileSync(
		join(root, dir, "tsconfig.json"),
		JSON.stringify({ compilerOptions: { strict: true, noEmit: true, types: [] }, include: ["src"] }),
	);
}

function env(extra: Record<string, string | undefined> = {}): NodeJS.ProcessEnv {
	const out: NodeJS.ProcessEnv = { ...process.env, ...extra };
	for (const key of Object.keys(out)) if (out[key] === undefined) delete out[key];
	return out;
}

function typecheck(f: Fixture, extra: Record<string, string | undefined> = {}, script = "typecheck", timeout?: number) {
	return spawnSync(process.execPath, [tool, script], {
		cwd: f.root,
		encoding: "utf8",
		timeout,
		env: env({ CI: undefined, XDG_STATE_HOME: f.state, ...extra }),
	});
}

const PASS = "exit 0";

test("INV-typecheck: a failed package fixture keeps inherited values out of the test report", (t) => {
	const bin = mkdtempSync(join(tmpdir(), "typecheck-report-"));
	t.after(() => rmSync(bin, { recursive: true, force: true }));
	const marker = randomUUID();
	writeFileSync(
		join(bin, "sh"),
		`#!/bin/sh
case "$PWD" in
  */packages/p) echo unexpected-compiler-diagnostic; exit 1 ;;
  */packages/q) [ "$FIXTURE_LABEL" = "${marker}" ] && touch "$(dirname "$0")/received" ;;
esac
exec /bin/sh "$@"
`,
		{ mode: 0o755 },
	);
	const report = spawnSync(
		process.execPath,
		["--test", "--test-reporter=spec", "--test-name-pattern=^INV-typecheck: a package ", import.meta.filename],
		{ encoding: "utf8", env: { PATH: [bin, "/usr/bin", "/bin"].join(delimiter), FIXTURE_LABEL: marker } },
	);
	assert.equal(existsSync(join(bin, "received")), true, "the probe inherited the marker");
	assert.equal(report.status, 1);
	assert.ok(report.stdout.includes("INV-typecheck: a package "));
	assert.ok(report.stdout.includes("TS2322"), "the expected compiler diagnostic was missing");
	assert.equal(report.stdout.includes(marker), false, "marker in reporter stdout");
	assert.equal(report.stderr.includes(marker), false, "marker in reporter stderr");
});

test("INV-typecheck: pnpm typecheck exits 1 when any package's tsc finds errors, crashes, times out or is missing", (t) => {
	const cases: Array<[string, string, RegExp]> = [
		["exits 1", "printf 'src/a.ts(3,5): error TS2322: Type mismatch.\\n'; exit 1", /packages\/a: type errors/],
		["exits 2", "printf 'src/a.ts(3,5): error TS2322: Type mismatch.\\n'; exit 2", /packages\/a: type errors/],
		["crashes", "kill -SEGV $$", /packages\/a: crashed/],
		["exits 3", "exit 3", /packages\/a: crashed \(exit 3\)/],
		["times out", "sleep 30", /packages\/a: timed out/],
		["is missing", "../../node_modules/typescript-7/bin/no-such-tsc --noEmit", /packages\/a: tsc is missing/],
	];
	for (const [name, script, why] of cases) {
		const f = workspace({
			"packages/a": { scripts: { typecheck: script } },
			"packages/b": { scripts: { typecheck: PASS } },
		});
		t.after(f.close);
		const run = typecheck(f, { TYPECHECK_TIMEOUT_MS: "1000" }, "typecheck", 20_000);
		assert.equal(run.status, 1, `tsc ${name}, a hung checker is stopped by the timeout: ${run.stdout}${run.stderr}`);
		assert.match(run.stderr, why, name);
		assert.match(run.stderr, /typecheck failed in 1 of 2 packages/);
		if (script.includes("TS2322"))
			assert.match(run.stdout, /^packages\/a typecheck: src\/a\.ts\(3,5\): error TS2322: Type mismatch\.$/m);
	}
	const clean = workspace({
		"packages/a": { scripts: { typecheck: PASS } },
		"packages/b": { scripts: { typecheck: PASS } },
	});
	t.after(clean.close);
	const run = typecheck(clean);
	assert.equal(run.status, 0, run.stderr);
	assert.match(run.stderr, /typecheck: tsc found no type errors in 2 packages/);
});

test("INV-typecheck: pnpm typecheck runs no bun check, prints no shadow line and writes no shadow log", (t) => {
	const f = workspace({
		"packages/a": { scripts: { typecheck: PASS, "typecheck:bun": "touch ../../bun-ran; exit 1" } },
		"packages/b": { scripts: { typecheck: PASS } },
	});
	t.after(f.close);
	tools(f, { "tsconfig.tools.json": PASS });
	const run = typecheck(f, { HOME: f.state });
	assert.equal(run.status, 0, run.stderr);
	assert.equal(existsSync(join(f.root, "bun-ran")), false, "typecheck:bun never ran");
	assert.doesNotMatch(run.stdout + run.stderr, /shadow|bun/);
	assert.deepEqual(readdirSync(f.state), [], "nothing is written to the state directory");
});

test("INV-typecheck: pnpm typecheck:bun runs each package's bun check and no tsc or typecheck:tools", (t) => {
	const FAIL = "printf 'src/a.ts(3,5): error TS2322: Type mismatch.\\n'; exit 1";
	const toolsRan = { "tsconfig.tools.json": "touch tools-ran; exit 2" };
	const f = workspace({
		"packages/a": { scripts: { typecheck: "touch ../../tsc-ran; exit 1", "typecheck:bun": FAIL } },
		"packages/b": { scripts: { typecheck: PASS, "typecheck:bun": PASS } },
		"packages/c": { scripts: { typecheck: PASS } },
	});
	t.after(f.close);
	tools(f, toolsRan);
	const run = typecheck(f, {}, "typecheck:bun");
	assert.equal(run.status, 1, run.stderr);
	assert.match(run.stdout, /^packages\/a typecheck:bun: src\/a\.ts\(3,5\): error TS2322: Type mismatch\.$/m);
	assert.match(run.stderr, /typecheck:bun failed in 1 of 2 packages:\n  packages\/a: type errors/);
	for (const marker of ["tsc-ran", "tools-ran"]) assert.equal(existsSync(join(f.root, marker)), false, marker);
	const clean = workspace({ "packages/b": { scripts: { "typecheck:bun": PASS } } });
	t.after(clean.close);
	tools(clean, toolsRan);
	const passed = typecheck(clean, {}, "typecheck:bun");
	assert.equal(passed.status, 0, passed.stderr);
	assert.match(passed.stderr, /typecheck:bun: bun check found no type errors in 1 packages/);
	assert.equal(existsSync(join(clean.root, "tools-ran")), false);
	const wrong = spawnSync(process.execPath, [tool, "typecheck:tsc"], { cwd: clean.root, encoding: "utf8" });
	assert.equal(wrong.status, 2);
	assert.match(
		wrong.stderr,
		/usage: node tools\/ci\/typecheck\.ts \[typecheck\|typecheck:bun\|typecheck:tools -p <tsconfig\.json>\.\.\.\]/,
	);
});

test("INV-typecheck: a failing typecheck:tools project fails the run after every package's tsc and every other project", (t) => {
	const FAIL = "printf 'src/a.ts(3,5): error TS2322: Type mismatch.\\n'; exit 1";
	const TOOLS_FAIL = "printf 'tools/qa/a.ts(1,1): error TS2322: Type mismatch.\\n'; exit 2";
	const cases: Array<[string, string, number]> = [
		[PASS, "exit 0", 0],
		[PASS, TOOLS_FAIL, 2],
		[FAIL, "exit 2", 1],
		[FAIL, "exit 0", 1],
	];
	for (const [pkg, first, status] of cases) {
		const f = workspace({
			"packages/a": { scripts: { typecheck: pkg } },
			"packages/b": { scripts: { typecheck: PASS } },
		});
		t.after(f.close);
		tools(f, { "tsconfig.tools.json": first, "tests/unit/tsconfig.json": "touch second-ran" });
		const run = typecheck(f);
		assert.equal(run.status, status, `${pkg} / ${first}: ${run.stderr}`);
		assert.equal(existsSync(join(f.root, "second-ran")), true, "the next project still runs");
		if (status === 2) {
			assert.match(run.stderr, /^typecheck:tools failed in tsconfig\.tools\.json \(exit 2\)\.$/m);
			assert.match(run.stdout, /^typecheck:tools: tools\/qa\/a\.ts\(1,1\): error TS2322/m);
		}
	}
});

test("INV-typecheck: typecheck:tools run alone checks each project in turn and prints tsc's lines unprefixed", (t) => {
	const f = workspace({});
	t.after(f.close);
	const script = tools(f, {
		"tsconfig.tools.json": "printf 'tools/qa/a.ts(1,1): error TS2322: Type mismatch.\\n'; exit 2",
		"tests/unit/tsconfig.json": "touch second-ran",
	});
	const run = spawnSync("sh", ["-c", script.replace(/^node tools\/ci\/typecheck\.ts/, `node ${tool}`)], {
		cwd: f.root,
		encoding: "utf8",
		env: env(),
	});
	assert.equal(run.status, 2, run.stdout + run.stderr);
	assert.match(run.stdout, /^tsc -p tsconfig\.tools\.json\ntools\/qa\/a\.ts\(1,1\): error TS2322/m);
	assert.match(run.stdout, /^tsc -p tests\/unit\/tsconfig\.json$/m);
	assert.equal(existsSync(join(f.root, "second-ran")), true);
});

test("INV-typecheck: a typecheck:tools script outside the shared -p form fails the run naming the form", (t) => {
	const f = workspace({ "packages/a": { scripts: { typecheck: PASS } } }, { "typecheck:tools": "tsc -b x.json" });
	t.after(f.close);
	const run = typecheck(f);
	assert.equal(run.status, 1, run.stderr);
	assert.match(run.stderr, /typecheck:tools must read `node tools\/ci\/typecheck\.ts typecheck:tools -p/);
});

test("INV-typecheck: a hung typecheck:tools project is killed with its process group and the run fails naming it", (t) => {
	const f = workspace({ "packages/a": { scripts: { typecheck: PASS } } });
	t.after(f.close);
	tools(f, { "tests/slow/tsconfig.json": "sleep 30 & sleep 30", "tests/unit/tsconfig.json": "touch next-ran" });
	const run = typecheck(f, { TYPECHECK_TOOLS_TIMEOUT_MS: "1000" }, "typecheck", 20_000);
	assert.equal(
		run.status,
		1,
		`the background sleep holds the output pipe, so only a process-group kill ends the run before the 20 s limit: ${run.stdout}${run.stderr}`,
	);
	assert.match(
		run.stderr,
		/^typecheck:tools timed out after 1000 ms in tests\/slow\/tsconfig\.json; its process group was killed\.$/m,
	);
	assert.match(run.stdout, /^typecheck:tools: tsc -p tests\/slow\/tsconfig\.json$/m);
	assert.equal(existsSync(join(f.root, "next-ran")), false, "the spent budget starts no further project");
});

test("INV-typecheck: each checker's start line and output reach the log while it is still running", async (t) => {
	const f = workspace({ "packages/a": { scripts: { typecheck: "echo checking-a; sleep 30" } } });
	t.after(f.close);
	tools(f, { "tests/stuck/tsconfig.json": "echo checking-stuck; sleep 30" });
	const seen = async (timeoutMs: string, wanted: RegExp[]) => {
		const child = spawn(process.execPath, [tool], {
			cwd: f.root,
			env: env({ CI: undefined, XDG_STATE_HOME: f.state, TYPECHECK_TIMEOUT_MS: timeoutMs }),
		});
		let out = "";
		const exited = new Promise((done) => child.on("close", done));
		const running = await new Promise<boolean>((done) => {
			child.stdout.on("data", (chunk: Buffer) => {
				out += chunk;
				if (wanted.every((re) => re.test(out))) done(true);
			});
			child.on("close", () => done(false));
		});
		child.kill("SIGKILL");
		await exited;
		return { out, running };
	};
	const pkg = await seen("20000", [/^packages\/a typecheck: started$/m, /^packages\/a typecheck: checking-a$/m]);
	assert.ok(pkg.running, `the package lines were printed before its checker ended: ${pkg.out}`);
	const stuck = await seen("500", [
		/^typecheck:tools: tsc -p tests\/stuck\/tsconfig\.json$/m,
		/^typecheck:tools: checking-stuck$/m,
	]);
	assert.ok(stuck.running, `the tools lines were printed before the project's tsc ended: ${stuck.out}`);
});

test("INV-typecheck: pnpm typecheck builds tsconfig.tools.json over scripts, tools/ci, tools/qa and ops/actionable-watch, the own tsconfig.json of each typechecked tests folder, and one program for every typechecked integration folder", () => {
	const projects = [
		"tsconfig.tools.json",
		"tests/unit/tsconfig.json",
		"tests/ui/tsconfig.json",
		"tests/evry/tsconfig.json",
		"tests/integration/tsconfig.json",
	];
	assert.equal(
		rootPkg.scripts["typecheck:tools"],
		`node tools/ci/typecheck.ts typecheck:tools -p ${projects.join(" ")}`,
		"one tsc process per project in turn, so only one program is in memory at a time",
	);
	assert.deepEqual(
		globSync("tests/integration/*/tsconfig.json", { cwd: repo }),
		[],
		"an integration folder joins tests/integration/tsconfig.json's include, not a program of its own",
	);
	const included: string[] = JSON.parse(readFileSync(join(repo, "tests/integration/tsconfig.json"), "utf8")).include;
	const folders = [...new Set(included.map((glob) => glob.split("/")[1]))];
	assert.ok(folders.length > 0, "the integration program lists a folder");
	const files = projects.flatMap((project) => {
		const listed = spawnSync(join(repo, "node_modules/typescript-7/bin/tsc"), ["-p", project, "--listFilesOnly"], {
			cwd: repo,
			encoding: "utf8",
		});
		assert.equal(listed.status, 0, listed.stderr);
		return listed.stdout.split("\n").map((file) => file.trim().slice(repo.length + 1));
	});
	for (const file of [
		"scripts/fast-check.ts",
		"tools/ci/typecheck.ts",
		"tools/ci/tests/typecheck.test.ts",
		"tools/qa/qa.ts",
		"tools/qa/tests/qa.test.ts",
		"ops/actionable-watch/run.mts",
		"ops/actionable-watch/test/run.test.mts",
		"tests/unit/client/read.test.mts",
		"tests/ui/people/seed.mts",
		"tests/evry/runtime/runs.test.mts",
	])
		assert.ok(files.includes(file), `${file} is in the tools program`);
	for (const folder of folders)
		assert.ok(
			files.some((file) => file.startsWith(`tests/integration/${folder}/`) && /\.m?ts$/.test(file)),
			`tests/integration/${folder}/ is in the tools program`,
		);
});

test("INV-typecheck: no tests/integration file declares a global, augments a module, references a declaration file or is one, so one folder's types never satisfy another folder in the shared integration program", () => {
	const files = globSync("tests/integration/**/*.{ts,mts,cts}", { cwd: repo });
	assert.ok(files.length > 0);
	assert.deepEqual(
		files.filter((file) => /\.d\.[mc]?ts$/.test(file)),
		[],
		"declaration files under tests/integration",
	);
	assert.deepEqual(
		files.filter((file) =>
			/\bdeclare\s+(?:global|module)\b|^\s*\/\/\/\s*<reference\b/m.test(readFileSync(join(repo, file), "utf8")),
		),
		[],
		"declare global, declare module or a triple-slash reference under tests/integration",
	);
});

test("INV-typecheck: every package's typecheck runs tsc, and its typecheck:bun the pinned bun 1.4.4, never a global bun", (t) => {
	assert.equal(rootPkg.devDependencies.bun, "1.4.4");
	assert.equal(rootPkg.scripts.typecheck, "node tools/ci/typecheck.ts");
	assert.equal(rootPkg.scripts["typecheck:bun"], "node tools/ci/typecheck.ts typecheck:bun");
	for (const dir of PACKAGES) {
		const scripts = scriptsOf(dir);
		const project = dir === "apps/web" ? " -p tsconfig.typecheck.json" : "";
		assert.equal(scripts.typecheck, `../../node_modules/typescript-7/bin/tsc --noEmit${project}`, dir);
		assert.equal(
			scripts["typecheck:bun"],
			`../../node_modules/.bin/bun check${project} --no-script --no-pretty --all`,
			dir,
		);
		assert.equal("typecheck:tsc" in scripts, false, dir);
	}
	assert.equal("typecheck:tsc" in rootPkg.scripts, false);
	const fake = mkdtempSync(join(tmpdir(), "global-bun-"));
	t.after(() => rmSync(fake, { recursive: true, force: true }));
	const marker = join(fake, "called");
	writeFileSync(join(fake, "bun"), `#!/bin/sh\ntouch '${marker}'\nexit 99\n`, { mode: 0o755 });
	const withoutBun = pathWithoutBun(t);
	const PATH = [fake, withoutBun].join(delimiter);
	const stripped = spawnSync("sh", ["-c", "command -v bun"], {
		encoding: "utf8",
		env: env({ PATH: withoutBun }),
	});
	assert.notEqual(stripped.status, 0, "the stripped PATH has no bun");
	for (const bin of ["pnpm", "node"]) {
		const found = spawnSync("sh", ["-c", `command -v ${bin} && ${bin} --version`], {
			encoding: "utf8",
			env: env({ PATH: withoutBun }),
		});
		assert.equal(found.status, 0, `${bin} resolves and runs on the stripped PATH: ${found.stderr}`);
	}
	const version = spawnSync("sh", ["-c", `${bunScript.split(" ")[0]} --version`], {
		cwd: join(repo, "packages/ui"),
		encoding: "utf8",
		env: env({ PATH: withoutBun }),
	});
	assert.equal(version.stdout.trim(), "1.4.4");
	const run = spawnSync("pnpm", ["run", "typecheck:bun"], {
		cwd: join(repo, "packages/ui"),
		encoding: "utf8",
		env: env({ PATH }),
	});
	assert.equal(run.status, 0, run.stdout + run.stderr);
	assert.match(run.stdout + run.stderr, /No type errors in \d+ files/);
	assert.equal(existsSync(marker), false, "the global bun never ran");
});

test("INV-typecheck: typecheck:bun at the root and in a package never starts a check script", (t) => {
	const f = workspace(
		{
			"packages/p": {
				scripts: { check: "touch ../../package-check-ran", "typecheck:bun": bunScript },
				files: { "src/a.ts": "export const a: number = 1;\n" },
			},
			"packages/q": { scripts: { "typecheck:bun": PASS } },
		},
		{ check: "touch root-check-ran", "typecheck:bun": `node ${tool} typecheck:bun` },
	);
	t.after(f.close);
	checkable(f.root, "packages/p");
	const markers = [join(f.root, "root-check-ran"), join(f.root, "package-check-ran")];
	const atRoot = spawnSync("pnpm", ["run", "typecheck:bun"], { cwd: f.root, encoding: "utf8", env: env() });
	assert.equal(atRoot.status, 0, atRoot.stdout + atRoot.stderr);
	assert.match(atRoot.stdout, /packages\/p typecheck:bun: .*No type errors/);
	const inPackage = spawnSync("pnpm", ["run", "typecheck:bun"], {
		cwd: join(f.root, "packages/p"),
		encoding: "utf8",
		env: env(),
	});
	assert.equal(inPackage.status, 0, inPackage.stdout + inPackage.stderr);
	assert.match(inPackage.stdout + inPackage.stderr, /No type errors/);
	for (const marker of markers) assert.equal(existsSync(marker), false, `${marker} must not exist`);
	spawnSync(join(repo, "node_modules/.bin/bun"), ["check"], { cwd: join(f.root, "packages/p"), env: env() });
	assert.equal(existsSync(markers[1]!), true, "control: bun check without --no-script runs the check script");
});

test("INV-typecheck: a package .env reaches no checker, child process or output", (t) => {
	const sentinel = "t53-sentinel-4f1c9e";
	const packageEnv = `T53_SENTINEL=${sentinel}\nFORCE_COLOR=1\n`;
	const f = workspace({
		"packages/p": {
			scripts: { "typecheck:bun": bunScript },
			files: {
				".env": packageEnv,
				".env.local": packageEnv,
				"runtime.vars": packageEnv,
				"src/a.ts": "export const a: number = 'one';\n",
				"print.ts": "console.log(String(process.env.T53_SENTINEL));\n",
			},
		},
		"packages/q": { scripts: { "typecheck:bun": 'test -z "${T53_SENTINEL+x}" && echo sentinel-absent' } },
	});
	t.after(f.close);
	checkable(f.root, "packages/p");
	writeFileSync(join(f.root, "packages/q/.env"), `T53_SENTINEL=${sentinel}\n`);
	const env0 = { T53_SENTINEL: undefined, FORCE_COLOR: undefined, NO_COLOR: undefined };
	const run = typecheck(f, env0, "typecheck:bun");
	assert.equal(run.status, 1);
	assert.equal((run.stdout + run.stderr).includes(sentinel), false, "the sentinel reaches no output");
	assert.ok(run.stdout.includes("packages/q typecheck:bun: sentinel-absent"), "packages/q must see no sentinel");
	assert.ok(
		run.stdout.includes("packages/p typecheck:bun: src/a.ts(1,14): error TS2322"),
		"packages/p typecheck:bun expected TS2322 at src/a.ts(1,14)",
	);
	assert.equal(run.stdout.includes("\x1b["), false, "bun check did not take FORCE_COLOR from .env");
	const coloured = spawnSync("pnpm", ["run", "typecheck:bun"], {
		cwd: join(f.root, "packages/p"),
		encoding: "utf8",
		env: env({ ...env0, FORCE_COLOR: "1" }),
	});
	assert.equal((coloured.stdout + coloured.stderr).includes("\x1b["), true);
	const runtime = spawnSync(join(repo, "node_modules/.bin/bun"), ["--env-file=runtime.vars", "./print.ts"], {
		cwd: join(f.root, "packages/p"),
		encoding: "utf8",
		env: env(env0),
	});
	assert.equal(runtime.status, 0, "Bun runtime failed");
	assert.equal(runtime.stdout.trim() === sentinel, true, "Bun runtime did not print exactly the file marker");
});

test("INV-typecheck: a type error seeded in any one of the 8 packages fails pnpm typecheck, and typecheck:bun too", (t) => {
	const copy = mkdtempSync(join(tmpdir(), "typecheck-seeded-"));
	t.after(() => rmSync(copy, { recursive: true, force: true }));
	const before = spawnSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" }).stdout;
	copyWorkspace(repo, copy, PACKAGES);
	const copyPkg = JSON.parse(readFileSync(join(copy, "package.json"), "utf8"));
	delete copyPkg.scripts["typecheck:tools"];
	writeFileSync(join(copy, "package.json"), JSON.stringify(copyPkg));
	const run = () => spawnSync(process.execPath, [tool], { cwd: copy, encoding: "utf8" });
	const clean = run();
	assert.equal(clean.status, 0, `control: the unseeded copy passes\n${clean.stdout}${clean.stderr}`);
	const seeded = "src/__seeded__/t110.ts";
	for (const dir of PACKAGES) {
		const file = join(copy, dir, seeded);
		mkdirSync(join(file, ".."), { recursive: true });
		writeFileSync(file, 'export const seeded: number = "seeded";\n');
		const failed = run();
		assert.equal(failed.status, 1, `${dir}: ${failed.stdout}${failed.stderr}`);
		assert.match(failed.stdout, new RegExp(`^${dir} typecheck: ${seeded}\\(1,14\\): error TS2322`, "m"), dir);
		assert.match(failed.stderr, new RegExp(`typecheck failed in 1 of 8 packages:\\n  ${dir}: type errors`), dir);
		rmSync(join(copy, dir, "src/__seeded__"), { recursive: true });
	}
	writeFileSync(join(copy, "packages/ui", "src/t110-seeded.ts"), 'export const seeded: number = "seeded";\n');
	const bun = spawnSync(process.execPath, [tool, "typecheck:bun"], { cwd: copy, encoding: "utf8" });
	assert.equal(bun.status, 1, bun.stdout + bun.stderr);
	assert.match(bun.stdout, /^packages\/ui typecheck:bun: src\/t110-seeded\.ts\(1,14\): error TS2322/m);
	assert.equal(
		spawnSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" }).stdout,
		before,
		"tree unchanged",
	);
});
