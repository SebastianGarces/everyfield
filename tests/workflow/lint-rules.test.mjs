import "../support/check-local.mts";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
	LOOSE_CONTRACTS,
	PRODUCT_TIMERS,
	RAW_ERROR_SITES,
	REFUSAL_MECHANISMS,
} from "../../scripts/lint/everyfield-plugin.mjs";

const repo = fileURLToPath(new URL("../..", import.meta.url));
const OXLINT = join(repo, "packages/evry/node_modules/.bin/oxlint");
const PLUGIN = join(repo, "scripts/lint/everyfield-plugin.mjs");
const CHECK = join(repo, "scripts/lint/check-comments.mjs");
const CONFIGS = [".oxlintrc.json", "apps/web/.oxlintrc.json", "tools/.oxlintrc.json"];
const DISABLE = ["eslint", "disable-next-line"].join("-");
const OX_DISABLE = ["oxlint", "disable"].join("-");
const EXPECT_ERROR = ["@ts", "expect-error"].join("-");

const SCRIPTS = {
	lint: "pnpm -r --if-present lint && pnpm run lint:web && pnpm run lint:repo && pnpm run lint:tools",
	"lint:web": `cd apps/web && ${OXLINT} -c .oxlintrc.json --max-warnings=0 .`,
	"lint:repo": `${OXLINT} -c .oxlintrc.json --max-warnings=0 packages tests/unit`,
	"lint:tools": `${OXLINT} -c tools/.oxlintrc.json --max-warnings=0 tools`,
};

const temps = [];
test.after(() => temps.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const put = (dir, path, content) => {
	mkdirSync(dirname(join(dir, path)), { recursive: true });
	writeFileSync(join(dir, path), typeof content === "string" ? content : `${JSON.stringify(content, null, "\t")}\n`);
};

function sandbox(files = {}, lintData = {}) {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "lint-rules-")));
	temps.push(dir);
	for (const config of CONFIGS)
		put(dir, config, { ...JSON.parse(readFileSync(join(repo, config), "utf8")), jsPlugins: [PLUGIN] });
	for (const data of ["exemptions.json", "boundaries/_layout.json"])
		put(dir, `scripts/lint/${data}`, JSON.parse(readFileSync(join(repo, "scripts/lint", data), "utf8")));
	put(dir, "package.json", { scripts: SCRIPTS });
	put(dir, "scripts/lint/lint-scripts.json", { "package.json": SCRIPTS });
	put(dir, "pnpm-workspace.yaml", "packages: []\n");
	for (const root of ["packages/ui/src/index.ts", "tests/unit/index.ts", "tools/index.ts"])
		put(dir, root, "export {};\n");
	for (const [path, content] of Object.entries(files)) put(dir, path, content);
	for (const [path, content] of Object.entries(lintData)) put(dir, `scripts/lint/${path}`, content);
	return dir;
}

const env = (dir, extra = {}) => {
	const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GITHUB_")));
	return { ...clean, EVERYFIELD_ROOT: dir, EVERYFIELD_LINT_DIR: join(dir, "scripts/lint"), ...extra };
};

const GROUPS = [
	{ config: "apps/web/.oxlintrc.json", cwd: "apps/web", owns: (path) => path.startsWith("apps/web/") },
	{ config: "tools/.oxlintrc.json", cwd: ".", owns: (path) => path.startsWith("tools/") },
	{ config: ".oxlintrc.json", cwd: ".", owns: () => true },
];

function lintIn(dir, paths, code = /^everyfield\(([\w-]+)\)$/, messages = false) {
	const hits = [];
	for (const group of GROUPS) {
		const mine = paths.filter((path) => GROUPS.find((g) => g.owns(path)) === group);
		if (!mine.length) continue;
		const cwd = join(dir, group.cwd);
		const ran = spawnSync(
			OXLINT,
			["-c", relative(cwd, join(dir, group.config)), "-f", "json", ...mine.map((p) => relative(cwd, join(dir, p)))],
			{ cwd, encoding: "utf8", env: env(dir) },
		);
		for (const d of JSON.parse(ran.stdout.slice(ran.stdout.indexOf("{"))).diagnostics) {
			const rule = code.exec(d.code ?? "")?.[1];
			if (rule && rule !== "resend-senders")
				hits.push(
					`${relative(dir, resolve(cwd, d.filename))}:${d.labels?.[0]?.span.line ?? 1} ${rule}${messages ? ` ${d.message}` : ""}`,
				);
		}
	}
	return hits.sort();
}

const lint = (files, lintData, messages) => lintIn(sandbox(files, lintData), Object.keys(files), undefined, messages);

const EFFECTS = `import * as R from "react";
import React2, { useEffect as ue, useLayoutEffect } from "react";
export { useInsertionEffect } from "react";
export * from "react";
const { useEffect: picked } = R;
const hook = ue;
const required = require("react").useLayoutEffect;
export function Panel() {
	ue(() => {}, []);
	useLayoutEffect(() => {});
	R.useEffect(() => {});
	React2.useInsertionEffect(() => {});
	return [hook, picked, required];
}
`;

test("INV-sql-name: a value pasted into sql.raw is a fixed name, never string, in product code", () => {
	const reach = `import { sql, sql as s, type SqlLiteral } from "@everyfield/db/query";
export const a = (alias: string) => sql.raw(\`\${alias}.id\`);
export const b = (alias) => sql.raw(alias);
export const c = <A extends string>(alias: SqlLiteral<A>) => sql.raw(\`\${alias}.id\`);
export const d = (alias: "m" | "n") => sql.raw(alias);
export const e = (on: boolean) => sql.raw(on ? "x" : "y");
const literal = (v: string) => v;
export const f = (v: string) => sql.raw(literal(v));
export const g = (row: { from: string }) => sql.raw(row.from);
export const h = <F extends string>(row: { from: SqlLiteral<F> }) => sql.raw(row.from);
export function i(col: string) { return sql\`\${sql.raw(\`r.\${col}\`)}\`; }
export const j = (v: string) => sql.raw(String(v));
export const k = (v: string) => sql.raw(\`\${String(v)}.id\`);
export const l = (v: string) => s.raw(v);
const r = sql.raw;
export const m = (v: string) => r(v);
type Row = { name: string };
export const n = (v: Row["name"]) => sql.raw(v);
export const o = (v: keyof Record<string, 1>) => sql.raw(v);
export const p = (v: string) => { const x = v; return sql.raw(x); };
export const q = () => { let y = "a"; return sql.raw(y); };
const COLS = ["a", "b"] as const;
export const t = (v: (typeof COLS)[number]) => sql.raw(v);
export const u = () => { const z = \`\${COLS[0]}.id\`; return sql.raw(z); };
`;
	const reported = [2, 3, 9, 11, 12, 13, 14, 16, 18, 19, 20, 21];
	assert.deepEqual(
		lint({
			"packages/domain/src/people/reach.ts": reach,
			"apps/web/src/features/x/reach.ts": reach,
			"tests/integration/x/reach.test.mts": reach,
		}),
		[
			"apps/web/src/features/x/reach.ts:1 web-database-imports",
			...["apps/web/src/features/x/reach.ts", "packages/domain/src/people/reach.ts"].flatMap((file) =>
				reported.map((line) => `${file}:${line} raw-sql-literal`),
			),
		].sort(),
	);
});

test("INV-lint: every import form of an effect hook is reported", () => {
	const hits = lint({ "packages/ui/src/effects.tsx": EFFECTS });
	assert.deepEqual(
		hits.map((hit) => hit.replace("packages/ui/src/effects.tsx:", "")),
		[
			"11 no-effects",
			"12 no-effects",
			"3 no-effects",
			"4 no-effects",
			"5 no-effects",
			"6 no-effects",
			"7 no-effects",
			"9 no-effects",
			"10 no-effects",
		].sort(),
	);
});

test("INV-privacy: server code logs only through the log module", () => {
	const reach = `export const a = (error) => console.error(String(error));
export const b = () => console.log("warm");
const c = console;
const { warn } = console;
import nodeConsole from "node:console";
import { error as err } from "console";
export const e = () => globalThis.console.error("x");
export const f = () => globalThis["console"].error("x");
export const g = () => self.console.error("x");
export const h = () => window.console.error("x");
export const i = () => process.stderr.write("x");
export const j = () => process.stdout.write("x");
export const k = () => require("node:console");
export const l = () => import("node:console");
export const m = () => globalThis.process.stderr.write("x");
import proc from "node:process";
export const n = () => proc.stderr.write("x");
import { stderr } from "process";
const { stdout } = process;
const { error } = console;
export const d = [c, warn, nodeConsole, err, stderr, stdout, error];
`;
	const lines = [...Array.from({ length: 15 }, (_, n) => n + 1), 17, 18, 19, 20];
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/server.ts": reach,
			"packages/domain/src/people/reach.ts": reach,
			"packages/evry/src/runtime/reach.ts": reach,
			"apps/web/src/features/x/Panel.tsx": `"use client";\n${reach}`,
			"packages/domain/src/log.ts": reach,
			"tests/integration/x/reach.test.mts": reach,
		}).filter((hit) => hit.endsWith(" server-log")),
		["apps/web/src/features/x/server.ts", "packages/domain/src/people/reach.ts", "packages/evry/src/runtime/reach.ts"]
			.flatMap((file) => lines.map((line) => `${file}:${line} server-log`))
			.sort(),
	);
});

test("INV-privacy: a caught error's text or a secret never reaches a log, error text or stored record, and the exempt list only shrinks", () => {
	const source = `import { asLogWord, logFailure, logLine } from "@everyfield/domain/log";
export async function a(run: () => Promise<void>, token: string, password: string) {
	try {
		await run();
	} catch (error) {
		const failure = error;
		logLine({ event: "x", why: asLogWord(\`\${error}\`) });
		throw new Error(failure.message);
	}
	try {
		await run();
	} catch ({ stack }) {
		return stack;
	}
	run().catch((e) => String(e));
	run().then(undefined, (e) => JSON.stringify(e.cause));
	process.on("unhandledRejection", (reason) => "x" + reason);
	logLine({ event: "x", key: asLogWord(password) });
	throw new Error(\`refused \${token}\`);
}
export const b = (error: unknown) => (error instanceof Error ? error.stack : null);
export async function c(run: () => Promise<void>, items: { message: string }[]) {
	try {
		await run();
	} catch (error) {
		logFailure({ event: "x" }, error);
		if (error instanceof RangeError && error.name === "RangeError") throw new Error("refused", { cause: error });
		throw error;
	}
	return items.map((e) => \`\${e.message}\`);
}
export function d(run: () => void) {
	try {
		run();
	} catch (error) {
		const typed = error as Error;
		const name = (error as Error).message;
		const trace = typed.stack;
		const inner = error!.cause!.message;
		return [name, trace, inner, (error satisfies unknown)["message"]];
	}
}
`;
	const lines = [7, 8, 12, 15, 16, 17, 18, 19, 21, 37, 38, 39, 40];
	const listed = Object.keys(RAW_ERROR_SITES)[0];
	assert.deepEqual(
		lint({
			"packages/domain/src/x.ts": source,
			"apps/web/src/features/x/server.ts": source,
			"ops/x/run.mts": source,
			"tools/prod-identity/x.ts": source,
			"tools/ci/x.ts": source,
			"tests/integration/x/x.test.mts": source,
			[listed]: source,
		}).filter((hit) => hit.endsWith(" no-raw-error-log")),
		[
			`${listed}:1 no-raw-error-log`,
			...[
				"packages/domain/src/x.ts",
				"apps/web/src/features/x/server.ts",
				"ops/x/run.mts",
				"tools/prod-identity/x.ts",
			].flatMap((file) => lines.map((line) => `${file}:${line} no-raw-error-log`)),
		].sort(),
	);
	const entries = Object.values(RAW_ERROR_SITES);
	assert.ok(entries.length <= 5 && entries.reduce((n, e) => n + e.sites, 0) <= 7, "RAW_ERROR_SITES only shrinks");
	assert.ok(entries.every((e) => e.why.length > 40));
});

test("INV-lint: a fifth state hook in a component or hook is reported, a nested callback's is not", () => {
	const five = (name) =>
		`export function ${name}() {\n\tconst a = useState(0);\n\tconst b = useState(0);\n\tconst c = React.useState(0);\n\tconst [d] = useReducer((s) => s, 0);\n\tconst [e] = useState(0);\n\tconst nested = () => useState(0);\n\treturn [a, b, c, d, e, nested];\n}\n`;
	const source = `import React, { useReducer, useState } from "react";\n${five("Panel")}${five("useThing")}${five("helper")}export default function () {\n\tconst a = useState(0), b = useState(0), c = useState(0), d = useState(0), e = useState(0);\n\treturn [a, b, c, d, e];\n}\n`;
	assert.deepEqual(lint({ "apps/web/src/features/x/state.tsx": source }), [
		"apps/web/src/features/x/state.tsx:16 max-state",
		"apps/web/src/features/x/state.tsx:30 max-state",
		"apps/web/src/features/x/state.tsx:7 max-state",
	]);
});

test("INV-mint: only the settings credentials module reaches the restricted deletion session mint, in product code", () => {
	const reach = `import { issueRestrictedDeletionSession as mint } from "./deletion.ts";
export { issueRestrictedDeletionSession } from "./deletion.ts";
import * as deletion from "./deletion.ts";
export const a = deletion.issueRestrictedDeletionSession;
export const b = deletion["issueRestrictedDeletionSession"];
export const c = async () => (await import("./deletion.ts")).issueRestrictedDeletionSession;
export const d = mint;
`;
	assert.deepEqual(
		lint({
			"packages/domain/src/settings/reach.ts": reach,
			"apps/web/src/features/x/reach.ts": reach,
			"packages/domain/src/settings/credentials.ts": reach,
			"packages/domain/src/settings/deletion.ts": "export async function issueRestrictedDeletionSession() {}\n",
			"tests/integration/x/reach.test.mts": reach,
		}).filter((hit) => hit.endsWith(" mint-callers")),
		[1, 2, 4, 5, 6]
			.flatMap((line) => [
				`apps/web/src/features/x/reach.ts:${line} mint-callers`,
				`packages/domain/src/settings/reach.ts:${line} mint-callers`,
			])
			.sort(),
	);
});

test("INV-lint: timers, fixed waits and flushSync are reported in product code and not in tests or tools", () => {
	const timers = `import { flushSync } from "react-dom";
import { setTimeout as sleep, scheduler } from "node:timers/promises";
import * as timers from "node:timers/promises";
export async function run() {
	setTimeout(() => {}, 0);
	window.requestAnimationFrame(() => {});
	globalThis.queueMicrotask(() => {});
	setImmediate(() => {});
	await sleep(10);
	await timers.setTimeout(10);
	await scheduler.wait(10);
	flushSync(() => {});
}
`;
	const lines = [5, 6, 7, 8, 9, 10, 11, 12];
	const places = [
		"apps/web/src/features/x/Panel.tsx",
		"apps/web/src/server/jobs/retry.ts",
		"packages/domain/src/retry.ts",
	];
	const files = Object.fromEntries(
		[...places, "tests/integration/retry.test.mts", "tools/ci/retry.ts", "apps/web/scripts/retry.mjs"].map((p) => [
			p,
			timers,
		]),
	);
	assert.deepEqual(lint(files), places.flatMap((p) => lines.map((line) => `${p}:${line} no-timers`)).sort());
});

test("INV-lint: the Evry stream keep-alive is the one listed product timer: one heartbeat setInterval in conversationStreamGet, any other timer there is reported", () => {
	const stream = `export const conversationStreamGet = () => {
	const heartbeat = setInterval(() => {}, 15_000);
	setTimeout(() => {}, 0);
	const second = setInterval(() => {}, 15_000);
	const viaGlobal = globalThis.setInterval(() => {}, 15_000);
	return [heartbeat, second, viaGlobal];
};
export const other = () => setInterval(() => {}, 15_000);
`;
	assert.deepEqual(
		lint({
			"apps/web/src/server/evry/http.ts": stream,
			"apps/web/src/server/evry/index.ts": stream,
		}).filter((hit) => hit.endsWith(" no-timers")),
		[
			...[3, 4, 5, 8].map((line) => `apps/web/src/server/evry/http.ts:${line} no-timers`),
			...[2, 3, 4, 5, 8].map((line) => `apps/web/src/server/evry/index.ts:${line} no-timers`),
		],
	);
});

test("INV-lint: each listed product timer exempts its one call site, a new timer in the same file is reported and a listed timer that is gone is reported as stale", () => {
	assert.deepEqual(
		Object.entries(PRODUCT_TIMERS).flatMap(([path, sites]) =>
			sites.map((s) => `${path} ${s.timer} ${s.within} ${s.delay}`),
		),
		[
			"apps/web/src/server/evry/http.ts setInterval conversationStreamGet 15_000",
			"packages/evry/src/runtime/turn.ts setTimeout run LIMITS.wallMs",
			"packages/evry/src/runtime/model.ts setTimeout transientRetry ms",
			"packages/evry/src/runtime/observe.ts setTimeout timerPause ms",
			"packages/db/src/schema/validate-file.ts setTimeout parser STARTUP_MS",
			"packages/db/src/schema/validate-file.ts setTimeout parseOnce parseMs",
		],
	);
	const paths = Object.keys(PRODUCT_TIMERS);
	const added = "export const later = () => setTimeout(() => {}, 0);\n";
	const real = Object.fromEntries(paths.map((p) => [p, readFileSync(join(repo, p), "utf8") + added]));
	const lastLine = (p) => real[p].split("\n").length - 1;
	const timerHits = (files) => lint(files).filter((hit) => hit.endsWith(" no-timers"));
	assert.deepEqual(timerHits(real), paths.map((p) => `${p}:${lastLine(p)} no-timers`).sort());
	const twice = `export async function parser() {
	if (retry) {
		const timer = setInterval(() => {}, 1);
		return timer;
	}
	const again = setTimeout(() => {}, STARTUP_MS);
	const timer = setTimeout(() => {}, STARTUP_MS);
	if (retry) {
		const timer = setTimeout(() => {}, STARTUP_MS);
		return timer;
	}
	return [timer, again];
}
export function parseOnce() {
	const timer = defer(setTimeout);
	return [timer, setTimeout(() => {}, 1)];
}
export function other() {
	const timer = setTimeout(() => {}, 1);
	return timer;
}
`;
	assert.deepEqual(
		timerHits({
			"packages/db/src/schema/validate-file.ts": twice,
			"packages/evry/src/runtime/turn.ts": "export const gone = 1;\n",
		}),
		[
			...[1, 3, 6, 7, 9, 15, 16, 19].map((line) => `packages/db/src/schema/validate-file.ts:${line} no-timers`),
			"packages/evry/src/runtime/turn.ts:1 no-timers",
		].sort(),
	);
});

test("INV-lint: a listed product timer is exempt only while exactly one call matches it, so a same-delay copy added shallower in the real function reports both calls with a message that names the listed timer and asks to remove the copy", () => {
	const path = "packages/evry/src/runtime/model.ts";
	const real = readFileSync(join(repo, path), "utf8");
	const site = "\t\t\tconst timer = setTimeout(resolve, ms);\n";
	const body = "): LanguageModelV4Middleware {\n";
	const copied = real.replace(body, `${body}\tconst timer = setTimeout(() => 1, ms);\n`);
	const line = (text, at) => text.slice(0, text.indexOf(at)).split("\n").length;
	const message =
		"2 calls match the listed product timer setTimeout timer in transientRetry with delay ms, which exempts exactly one. One of them is the listed product timer: keep it. Remove the copy that was added, or give a new timer its own binding and delay and its own reason.";
	assert.deepEqual(
		lint({ [path]: copied }, undefined, true).filter((hit) => hit.includes(" no-timers ")),
		[line(copied, site), line(copied, body) + 1].map((n) => `${path}:${n} no-timers ${message}`).sort(),
	);
});

test("INV-lint: a listed product timer exempts only the call with its callee, binding, delay and nearest named function, so a timer in a nested function is reported and two matching calls are both reported", () => {
	const turn = `export async function run() {
	if (retry) {
		const wall = setTimeout(() => {}, LIMITS.wallMs);
		clearTimeout(wall);
	}
	const kick = () => {
		const wall = setTimeout(() => {}, LIMITS.wallMs);
		return wall;
	};
	const wall = setTimeout(() => {}, LIMITS.wallMs);
	return [wall, kick];
}
`;
	const observe = `export const timerPause = () => {
	const helper = () => {
		const timer = setTimeout(() => {}, ms);
		return timer;
	};
	return helper;
};
`;
	const validate = `export function parser() {
	function parser() {
		const timer = setTimeout(() => {}, STARTUP_MS);
		return timer;
	}
	return parser;
}
export function parseOnce() {
	return new Promise((resolve) => {
		const timer = setTimeout(resolve, parseMs);
		return timer;
	});
}
`;
	const model = `export const transientRetry = memo(
	(
		sleep = (ms) =>
			new Promise((resolve) => {
				const timer = setTimeout(resolve, ms);
				return timer;
			}),
	) => {
		const timer = setTimeout(sleep, 0);
		return timer;
	},
);
`;
	const stream = `export const conversationStreamGet = (ready) => {
	if (ready) {
		const heartbeat = setInterval(() => {}, 15_000);
		return heartbeat;
	} else {
		const heartbeat = setInterval(() => {}, 15_000);
		return heartbeat;
	}
};
`;
	assert.deepEqual(
		lint({
			"packages/evry/src/runtime/turn.ts": turn,
			"packages/evry/src/runtime/observe.ts": observe,
			"packages/db/src/schema/validate-file.ts": validate,
			"packages/evry/src/runtime/model.ts": model,
			"apps/web/src/server/evry/http.ts": stream,
		}).filter((hit) => hit.endsWith(" no-timers")),
		[
			"apps/web/src/server/evry/http.ts:3 no-timers",
			"apps/web/src/server/evry/http.ts:6 no-timers",
			"packages/db/src/schema/validate-file.ts:1 no-timers",
			"packages/db/src/schema/validate-file.ts:3 no-timers",
			"packages/evry/src/runtime/model.ts:9 no-timers",
			"packages/evry/src/runtime/observe.ts:1 no-timers",
			"packages/evry/src/runtime/observe.ts:3 no-timers",
			"packages/evry/src/runtime/turn.ts:10 no-timers",
			"packages/evry/src/runtime/turn.ts:3 no-timers",
			"packages/evry/src/runtime/turn.ts:7 no-timers",
		],
	);
});

test("INV-lint: every comment except a shebang and a bundler ignore inside import() is reported, JSX comments included", () => {
	const source = `#!/usr/bin/env node
// prose
/* block */
/** doc */
// ${DISABLE} no-console
// ${EXPECT_ERROR} reason
const view = <div>{/* jsx */}</div>;
export const load = () => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "./x.mjs");
export const kept = () => [/* webpackIgnore: true */ view];
`;
	assert.deepEqual(
		lint({ "tools/x.tsx": source }),
		[2, 3, 4, 5, 6, 7, 9].map((line) => `tools/x.tsx:${line} no-comments`).sort(),
	);
});

test("INV-lint: call-site cursor classes and pointer handlers on non-control elements are reported", () => {
	const source = `export const ROW = "flex cursor-pointer";
export function Row({ on }) {
	return (
		<ul>
			<li role="option" aria-selected onClick={on} onKeyDown={on}>a</li>
			<div role="presentation" onClick={on} className={\`p-2 hover:cursor-default \${on}\`} />
			<button onClick={on} className="cursor-grab cursor-progress">b</button>
			<a href="/x" onClick={on}>c</a>
			<a onClick={on}>d</a>
			<label onClick={on}>
				<input type="text" />
			</label>
		</ul>
	);
}
`;
	assert.deepEqual(lint({ "apps/web/src/features/x/Row.tsx": source, "packages/ui/src/Row.tsx": source }), [
		"apps/web/src/features/x/Row.tsx:1 no-cursor-utility",
		"apps/web/src/features/x/Row.tsx:10 clickable-host",
		"apps/web/src/features/x/Row.tsx:6 clickable-host",
		"apps/web/src/features/x/Row.tsx:6 no-cursor-utility",
		"apps/web/src/features/x/Row.tsx:9 clickable-host",
		"packages/ui/src/Row.tsx:1 no-cursor-utility",
		"packages/ui/src/Row.tsx:6 no-cursor-utility",
	]);
});

test("INV-lint: a pointer handler on a motion element or in its capture phase is a clickable host like any other", () => {
	const source = `import { motion } from "motion/react";
import { m } from "@/components/motion/m";
export function Card({ on }) {
	return (
		<section>
			<motion.div onClick={on} />
			<m.span onPointerDownCapture={on} />
			<div onClickCapture={on} />
			<motion.button onClick={on} />
			<m.a href="/x" onClickCapture={on} />
			<motion.div role="button" onClick={on} />
		</section>
	);
}
`;
	assert.deepEqual(lint({ "apps/web/src/features/x/Card.tsx": source }), [
		"apps/web/src/features/x/Card.tsx:6 clickable-host",
		"apps/web/src/features/x/Card.tsx:7 clickable-host",
		"apps/web/src/features/x/Card.tsx:8 clickable-host",
	]);
});

test("INV-lint: history writes, popstate, the Navigation API, the address fragment and an in-app address carrying a one-time link value are reported outside the location store, in every spelling", () => {
	const source = `export function go(mode, href) {
	window.history.pushState(null, "", href);
	history.replaceState(null, "", href);
	window.history[mode === "push" ? "pushState" : "replaceState"](null, "", href);
	onTraversal("popstate");
	window.onpopstate = null;
	const { pushState } = window.history;
	listen(\`popstate\`);
	history["push" + "State"](null, "", href);
	window.navigation.navigate(href);
	navigation.addEventListener("navigate", go);
	const proof = window.location.hash.slice(1) || location.hash || document.location.hash;
	const links = ["/invitation#proof=" + proof, \`/reset-password?token=\${proof}\`, "/connections/respond?invitation=1#x", "/invitation", "/reset-password?step=2", \`\${origin}/invitation#proof=\${proof}\`];
	const built = ["/reset-password?" + "token=" + proof, links]; const { hash } = location;
	return pushState;
}
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/go.ts": source,
			"packages/ui/src/foundations/go.ts": source,
			"apps/web/src/components/location.ts": source,
			"apps/web/src/components/one-time-link.ts": `export const take = () => (window.history.replaceState(null, "", "/"), location.hash);\n`,
			"apps/web/src/server/mail/link.ts":
				"export const link = (origin, proof) => `${origin}/invitation#proof=${proof}`;\n",
		}),
		[
			"apps/web/src/features/x/go.ts:2 no-raw-history",
			"apps/web/src/features/x/go.ts:3 no-raw-history",
			"apps/web/src/features/x/go.ts:4 no-raw-history",
			"apps/web/src/features/x/go.ts:4 no-raw-history",
			"apps/web/src/features/x/go.ts:4 no-raw-history",
			"apps/web/src/features/x/go.ts:5 no-raw-history",
			"apps/web/src/features/x/go.ts:6 no-raw-history",
			"apps/web/src/features/x/go.ts:6 no-global-listeners",
			"apps/web/src/features/x/go.ts:7 no-raw-history",
			"apps/web/src/features/x/go.ts:8 no-raw-history",
			"apps/web/src/features/x/go.ts:9 no-raw-history",
			"apps/web/src/features/x/go.ts:10 no-raw-history",
			"apps/web/src/features/x/go.ts:10 no-raw-history",
			"apps/web/src/features/x/go.ts:11 no-raw-history",
			"apps/web/src/features/x/go.ts:12 no-raw-history",
			"apps/web/src/features/x/go.ts:12 no-raw-history",
			"apps/web/src/features/x/go.ts:12 no-raw-history",
			"apps/web/src/features/x/go.ts:13 no-raw-history",
			"apps/web/src/features/x/go.ts:13 no-raw-history",
			"apps/web/src/features/x/go.ts:13 no-raw-history",
			"apps/web/src/features/x/go.ts:13 no-raw-history",
			"apps/web/src/features/x/go.ts:14 no-raw-history",
			"apps/web/src/features/x/go.ts:14 no-raw-history",
			...[2, 3, 4, 4, 4, 5, 6, 7, 8, 9, 10, 10, 11, 12, 12, 12, 13, 13, 13, 13, 14, 14].map(
				(line) => `packages/ui/src/foundations/go.ts:${line} no-raw-history`,
			),
			"packages/ui/src/foundations/go.ts:6 no-global-listeners",
		].sort(),
	);
});

test("INV-lint: an in-app address carrying a one-time link value is reported when it names an origin, or is built with URL, URLSearchParams or a pathname object", () => {
	const source = `export function links(proof) {
	const absolute = ["https://everyfield.app/invitation#proof=" + proof, "//everyfield.app/reset-password?token=1", "https://everyfield.app/reset-password?step=2"];
	const reset = new URL("/reset-password", window.location.origin);
	reset.searchParams.set("token", proof);
	const verify = new URL("https://everyfield.app/verify-email");
	verify.search = \`?token=\${proof}\`;
	const invite = new URL(\`\${origin}/invitation\`);
	invite.hash = \`proof=\${proof}\`;
	const query = new URLSearchParams({ token: proof });
	const later = new URLSearchParams();
	later.append("token", proof);
	const step = new URLSearchParams({ step: "2" });
	const built = ["/reset-password?" + query, \`/verify-email?\${later.toString()}\`, \`/reset-password?\${new URLSearchParams([["token", proof]])}\`, "/reset-password?" + step];
	const pages = [{ pathname: "/verify-email", query: { token: proof } }, { pathname: "/invitation", hash: proof }, { pathname: "/reset-password", query: { step: 2 } }];
	const other = new URL("/documents", origin);
	other.searchParams.set("token", proof);
	return [absolute, reset, verify, invite, built, pages, other];
}
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/links.ts": source,
			"apps/web/src/server/mail/links.ts": source,
		}),
		[
			"apps/web/src/features/x/links.ts:2 no-raw-history",
			"apps/web/src/features/x/links.ts:2 no-raw-history",
			"apps/web/src/features/x/links.ts:4 no-raw-history",
			"apps/web/src/features/x/links.ts:6 no-raw-history",
			"apps/web/src/features/x/links.ts:8 no-raw-history",
			"apps/web/src/features/x/links.ts:13 no-raw-history",
			"apps/web/src/features/x/links.ts:13 no-raw-history",
			"apps/web/src/features/x/links.ts:13 no-raw-history",
			"apps/web/src/features/x/links.ts:14 no-raw-history",
			"apps/web/src/features/x/links.ts:14 no-raw-history",
		].sort(),
	);
});

test("INV-lint: window and document listeners, and onTraversal or onNavigation held for a component's lifetime, are reported outside the location store and the page-event registry", () => {
	const source = `export function mount(node, run) {
	window.addEventListener("keydown", run);
	document.removeEventListener("click", run);
	const add = globalThis.addEventListener;
	addEventListener("beforeunload", run);
	window.document.addEventListener("click", run);
	node.addEventListener("click", run);
	const w = window;
	w.addEventListener("resize", run);
	document.body.addEventListener("click", run);
	const { addEventListener: listen } = window;
	window.onresize = run;
	document.onclick = run;
	node.ownerDocument.addEventListener("keydown", run);
	window.visualViewport.addEventListener("resize", run);
	const scroller = node.root ?? window;
	scroller.addEventListener("scroll", run);
	(node.scrolls ? node : window).removeEventListener("scroll", run);
	const view = (node.root || document.defaultView) as Window;
	view.addEventListener("resize", run);
	let later;
	later = node.root ?? window;
	later.addEventListener("scroll", run);
	(0, window).addEventListener("scroll", run);
	const frame = node.ownerDocument?.defaultView;
	frame.addEventListener("resize", run);
	return [add, listen];
}
`;
	const registries = `import { addAddressRule, onNavigation, onTraversal } from "../../components/location.ts";
addAddressRule("ok", () => null);
export function Screen() {
	addAddressRule("bad", () => null);
	const go = () => onTraversal(() => {});
	onNavigation(() => {});
	const leave = () => onNavigation(() => {});
	return <button ref={(node) => (node ? onTraversal(() => {}) : undefined)} onClick={go} onBlur={leave} />;
}
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/mount.ts": source,
			"apps/web/src/features/x/Screen.tsx": registries,
			"apps/web/src/components/save/leave.ts": source,
			"apps/web/src/components/location.ts": source,
		}),
		[
			...[2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 17, 18, 20, 23, 24, 26].map(
				(line) => `apps/web/src/features/x/mount.ts:${line} no-global-listeners`,
			),
			"apps/web/src/features/x/Screen.tsx:4 no-global-listeners",
			"apps/web/src/features/x/Screen.tsx:8 no-effects",
			"apps/web/src/features/x/Screen.tsx:6 no-global-listeners",
			"apps/web/src/features/x/Screen.tsx:8 no-global-listeners",
			"apps/web/src/features/x/Screen.tsx:8 stable-ref",
		].sort(),
	);
});

test("INV-lint: zustand is reached only through store files and the store helper, never at module level", () => {
	const store = `import { createStore } from "zustand/vanilla";
export const shared = createStore()(() => ({}));
export const createPanelStore = () => createStore()(() => ({}));
`;
	const evasions = `import { createStore as make } from "zustand/vanilla";
import * as z from "zustand/vanilla";
export { createStore } from "zustand/vanilla";
export const a = make()(() => ({}));
export const b = z.createStore()(() => ({}));
export const c = (() => make()(() => ({})))();
export const createOtherStore = () => make()(() => ({}));
const alias = make;
export const d = alias()(() => ({}));
export const e = createOtherStore();
`;
	const component = `import { create } from "zustand";
import { createStore } from "zustand/vanilla";
import { persist } from "zustand/middleware";
import { useStore } from "zustand";
import { createPanelStore } from "./Panel.store.ts";
import * as Panel from "./Panel.store.ts";
export const used = [create, createStore, persist, useStore];
export const viaSpace = Panel.createPanelStore();
export const shared = createPanelStore();
export function Panel() {
	return createPanelStore();
}
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/Panel.store.ts": store,
			"apps/web/src/features/x/Other.store.ts": evasions,
			"apps/web/src/features/x/Panel.tsx": component,
			"apps/web/src/components/store.ts": `import { useStore } from "zustand";\nexport { useShallow } from "zustand/react/shallow";\nexport { useStore };\n`,
		}),
		[
			"apps/web/src/features/x/Other.store.ts:3 zustand-shape",
			"apps/web/src/features/x/Other.store.ts:4 zustand-shape",
			"apps/web/src/features/x/Other.store.ts:5 zustand-shape",
			"apps/web/src/features/x/Other.store.ts:6 zustand-shape",
			"apps/web/src/features/x/Other.store.ts:9 zustand-shape",
			"apps/web/src/features/x/Other.store.ts:10 zustand-shape",
			"apps/web/src/features/x/Panel.store.ts:2 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:1 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:2 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:3 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:4 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:8 zustand-shape",
			"apps/web/src/features/x/Panel.tsx:9 zustand-shape",
		].sort(),
	);
});

test("INV-lint: a model module that imports React, the server or the database, or reads the clock or the browser, is reported", () => {
	const impure = `"use client";
import { useState } from "react";
import "server-only";
import type { Database } from "@everyfield/db/client";
import { db } from "@everyfield/db/client";
export const at = () => Date.now();
export const day = () => new Date();
export const stored = () => window.localStorage;
export const parsed = (iso: string, d: Database) => [new Date(iso), d, useState, db];
`;
	const pure = `import type { ReactNode } from "react";
import { parse } from "../../components/dates.ts";
export const later = (now: Date, ms: number) => new Date(now.getTime() + ms);
export const label = (node: ReactNode) => [node, parse];
`;
	assert.deepEqual(lint({ "apps/web/src/components/save/model.ts": impure }), [
		"apps/web/src/components/save/model.ts:1 model-module",
		"apps/web/src/components/save/model.ts:2 model-module",
		"apps/web/src/components/save/model.ts:3 model-module",
		"apps/web/src/components/save/model.ts:5 model-module",
		"apps/web/src/components/save/model.ts:6 model-module",
		"apps/web/src/components/save/model.ts:7 model-module",
		"apps/web/src/components/save/model.ts:8 model-module",
	]);
	assert.deepEqual(lint({ "apps/web/src/components/save/model.ts": pure }), []);
	for (const file of ["apps/web/src/features/tasks/fresh-model.ts", "apps/web/src/features/wiki/page-state.ts"])
		assert.deepEqual(lint({ [file]: "export const at = () => Date.now();\n" }), [`${file}:1 model-module`]);
	const disguised = `const D = Date;
const { now } = performance;
const tick = Date.now;
export const reads = () => [
	Date(),
	D.now(),
	new D(),
	Date["now"](),
	now(),
	tick(),
	new globalThis.Date(),
	self.performance.now(),
	location.href,
	history.length,
];
export const typed = (node: import("react").ReactNode, at: number) => [node, Date.UTC(2026, 0, 1), new Date(at)];
`;
	assert.deepEqual(lint({ "apps/web/src/components/save/model.ts": disguised }), [
		"apps/web/src/components/save/model.ts:10 model-module",
		"apps/web/src/components/save/model.ts:11 model-module",
		"apps/web/src/components/save/model.ts:11 model-module",
		"apps/web/src/components/save/model.ts:12 model-module",
		"apps/web/src/components/save/model.ts:12 model-module",
		"apps/web/src/components/save/model.ts:13 model-module",
		"apps/web/src/components/save/model.ts:14 model-module",
		"apps/web/src/components/save/model.ts:5 model-module",
		"apps/web/src/components/save/model.ts:6 model-module",
		"apps/web/src/components/save/model.ts:7 model-module",
		"apps/web/src/components/save/model.ts:8 model-module",
		"apps/web/src/components/save/model.ts:9 model-module",
	]);
});

test("INV-lint: a createRead or useLocalRead loader only loads its key: a call of a read, optionally mapped, and nothing else", () => {
	const source = `import { createRead } from "../../components/read.tsx";
import { loadThing, markSeen } from "./actions.ts";
export const a = createRead((id) => loadThing(id), { failed: () => null });
export const b = createRead((id) => fetch("/x?id=" + id).then((r) => r.json()), { failed: () => null });
export const c = createRead(() => loadThing().catch(() => null), { failed: () => null });
export const d = createRead(async (id) => { markSeen(id); return loadThing(id); }, { failed: () => null });
export const e = createRead(loadThing, { failed: () => null });
export const f = createRead((id) => (markSeen(id), loadThing(id)), { failed: () => null });
export const g = createRead((id) => loadThing(id).then((r) => { markSeen(id); return r; }), { failed: () => null });
export const useH = (id) => useLocalRead((key) => loadThing(key), { failed: () => null }, id);
export const useI = (id) => useLocalRead(async (key) => { markSeen(key); return loadThing(key); }, { failed: () => null }, id);
`;
	assert.deepEqual(lint({ "apps/web/src/features/x/reads.ts": source }), [
		"apps/web/src/features/x/reads.ts:11 read-loader",
		"apps/web/src/features/x/reads.ts:6 read-loader",
		"apps/web/src/features/x/reads.ts:8 read-loader",
		"apps/web/src/features/x/reads.ts:9 read-loader",
	]);
});

test("INV-link: a one-time link value never keys a read, directly or through a value derived from it", () => {
	const source = `import { useOneTimeLinkValue, currentOneTimeLinkValue } from "../../components/location.ts";
import { createRead, useLocalRead, useRead, useReadWith } from "../../components/read.tsx";
import { people } from "./reads.ts";
const reads = createRead((id) => load(id, currentOneTimeLinkValue("invitation")), { failed: () => null });
export function A({ id }) {
	const linked = useOneTimeLinkValue("invitation");
	const proof = linked ?? "";
	const { value } = { value: proof };
	const a = useRead(reads, id, proof);
	const b = useRead(reads, id, value);
	const c = useLocalRead(load, options, useOneTimeLinkValue("invitation"));
	const d = useRead(reads, id, currentOneTimeLinkValue("invitation"));
	const e = useReadWith(reads, [id, linked]);
	let later;
	later = linked;
	const f = useRead(reads, id, later);
	const readAs = useRead;
	const g = readAs(reads, id, linked);
	reads.prefetch(id, linked);
	people.get(id, proof);
	const [held] = useState(linked);
	const h = useRead(reads, id, held);
	const fine = useRead(reads, id);
	const alsoFine = useLocalRead((key) => load(key, currentOneTimeLinkValue("invitation")), options, id);
	reads.prefetch(id);
	return [a, b, c, d, e, f, g, h, fine, alsoFine, proof];
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Respond.tsx": source }),
		[9, 10, 11, 12, 13, 16, 18, 19, 20, 22]
			.map((line) => `apps/web/src/features/x/Respond.tsx:${line} link-value-key`)
			.sort(),
	);
});

function cursorRuleSelectors(css, cursor) {
	const rule = css.match(new RegExp(`(:where\\((?:[^{}])*?)\\{\\s*cursor:\\s*${cursor};`));
	assert.ok(rule, `controls.css has a :where() rule that sets cursor: ${cursor}`);
	const text = rule[1].slice(":where(".length);
	const items = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < text.length && depth >= 0; i++) {
		if (text[i] === "(") depth++;
		else if (text[i] === ")") depth--;
		if ((text[i] === "," && depth === 0) || depth < 0) {
			items.push(text.slice(start, i).trim());
			start = i + 1;
		}
	}
	return items;
}

test("INV-cursor: the base pointer rule covers exactly the hosts and roles clickable-host accepts, plus labels, which take no handler", async () => {
	const { INTERACTIVE_HOSTS, INTERACTIVE_ROLES } = await import(PLUGIN);
	const css = readFileSync(join(repo, "packages/ui/src/controls/controls.css"), "utf8");
	const hostOf = (item) => item.match(/^[a-z]+(?:\[href\])?/)?.[0];
	const roleOf = (item) => item.match(/^\[role="([a-z]+)"\]$/)?.[1];
	const pointer = cursorRuleSelectors(css, "pointer");
	const pointerHosts = [...new Set(pointer.map(hostOf).filter(Boolean))].sort();
	assert.deepEqual(pointerHosts, [...INTERACTIVE_HOSTS, "label"].sort());
	assert.deepEqual(pointer.map(roleOf).filter(Boolean).sort(), [...INTERACTIVE_ROLES].sort());
	const disabled = cursorRuleSelectors(css, "not-allowed");
	const disabledHosts = new Set(disabled.map(hostOf).filter(Boolean));
	assert.deepEqual(
		INTERACTIVE_HOSTS.filter((host) => !disabledHosts.has(host)),
		[],
	);
	assert.deepEqual(disabled.map(roleOf).filter(Boolean).sort(), [...INTERACTIVE_ROLES].sort());
});

test("INV-lint: a baseline allows its count, refuses growth and refuses a stale entry; a survivor covers only its function", () => {
	const path = "packages/ui/src/Panel.tsx";
	const effects = (n) =>
		`import { useEffect } from "react";\nexport function Panel() {\n${"\tuseEffect(() => {});\n".repeat(n)}}\n`;
	const baseline = (n) => ({ "baseline/no-effects/packages-ui.json": { [path]: n } });
	assert.deepEqual(lint({ [path]: effects(2) }, baseline(2)), []);
	assert.deepEqual(lint({ [path]: effects(1) }, baseline(2)), []);
	assert.deepEqual(
		lint({ [path]: effects(3) }, baseline(2)),
		[3, 4, 5].map((l) => `${path}:${l} no-effects`),
	);
	assert.deepEqual(lint({ [path]: effects(0) }, baseline(2)), [`${path}:1 no-effects`]);
	const survivor = (fn) => ({
		"survivors/packages-ui.json": {
			"no-effects": { [path]: [{ function: fn, count: 1, reason: "a reason long enough to read" }] },
		},
	});
	assert.deepEqual(lint({ [path]: effects(1) }, survivor("Panel")), []);
	assert.deepEqual(lint({ [path]: effects(1) }, survivor("Other")), [`${path}:1 no-effects`, `${path}:3 no-effects`]);
});

const BOUNDARY_DATA = {
	"boundaries/_layout.json": {
		layers: { contracts: [], domain: ["contracts"] },
		compositionFeatures: { shell: "the product frame composes every feature" },
		compositionRoots: { "apps/web/src/server/jobs/scheduled.ts": "the scheduler runs every feature's step" },
		exceptions: [],
		platformFolders: { jobs: "jobs every feature schedules through" },
		thickRoutes: {},
		packages: {
			domain: { kernel: { access: "the authority kernel every module checks with" }, entries: ["index.ts"] },
		},
	},
	"boundaries/apps-web-features-tasks.json": { public: { "model.ts": "task texts other features show" } },
	"boundaries/packages-domain.json": { public: ["people/core.ts"] },
};

test("INV-lint: imports across feature, route, platform and package boundaries are reported unless they go through a public file", () => {
	const files = {
		"packages/domain/package.json": { name: "@everyfield/domain", exports: { "./people": "./src/people/index.ts" } },
		"packages/contracts/package.json": { name: "@everyfield/contracts", exports: { ".": "./src/index.ts" } },
		"apps/web/src/features/tasks/model.ts": "export const a = 1;\n",
		"apps/web/src/features/tasks/private.ts": "export const b = 1;\n",
		"apps/web/src/features/shell/Frame.tsx": "export const d = 1;\n",
		"apps/web/src/components/dates.ts": `import { a } from "../features/tasks/model";\nexport const c = a;\n`,
		"apps/web/src/features/people/Panel.tsx": `import { a } from "../tasks/model";
import { b } from "@/features/tasks/private";
import { c } from "../../components/dates";
import { d } from "../shell/Frame";
import { e } from "@everyfield/domain/people/internal";
import type { F } from "../../app/x/page";
export const all: F[] = [a, b, c, d, e];
`,
		"apps/web/src/app/x/page.tsx": `import { a } from "@/features/tasks/model";
import { all } from "@/features/people/Panel";
export const dynamic = "force-dynamic";
export default function Page() {
	return [a, all];
}
`,
		"apps/web/src/features/people/Hidden.ts": `type T = typeof import("@/features/tasks/private");
import legacy = require("../tasks/private");
export const load = () => import(\`@/features/tasks/private\`);
export const typed: T | typeof legacy | null = null;
`,
		"apps/web/src/app/x/helpers.tsx": `import { a } from "@/features/tasks/model";\nimport { all } from "@/features/people/Panel";\nexport const both = [a, all];\n`,
		"apps/web/src/app/x/opengraph-image.tsx": `import { a } from "@/features/tasks/model";\nimport { all } from "@/features/people/Panel";\nexport default function Image() {\n\treturn [a, all];\n}\n`,
		"apps/web/src/server/jobs/mail.ts": `import { a } from "../../features/tasks/model";\nexport const m = a;\n`,
		"apps/web/src/server/jobs/scheduled.ts": `import { a } from "../../features/tasks/model";\nexport const s = a;\n`,
		"apps/web/src/server/tasks/index.ts": "export const t = 1;\n",
		"packages/domain/src/people/core.ts": `import { a } from "../../../../apps/web/src/features/tasks/model";
import { contract } from "@everyfield/contracts";
export const core = [a, contract];
`,
		"packages/domain/src/people/rows.ts": "export const q = 1;\n",
		"packages/domain/src/access/session.ts": "export const s = 1;\n",
		"packages/contracts/src/index.ts": `import { core } from "@everyfield/domain/people";\nexport const contract = core;\n`,
		"packages/domain/src/tasks/writes.ts": `import { core } from "../people/core";
import { q } from "../people/rows";
import { s } from "../access/session";
import { contract } from "../../../contracts/src/index";
export const w = [core, q, s, contract];
`,
	};
	assert.deepEqual(
		lint(files, BOUNDARY_DATA),
		[
			"apps/web/src/app/x/helpers.tsx:1",
			"apps/web/src/app/x/helpers.tsx:2",
			"apps/web/src/app/x/opengraph-image.tsx:2",
			"apps/web/src/app/x/page.tsx:2",
			"apps/web/src/app/x/page.tsx:4",
			"apps/web/src/components/dates.ts:1",
			"apps/web/src/features/people/Hidden.ts:1",
			"apps/web/src/features/people/Hidden.ts:2",
			"apps/web/src/features/people/Hidden.ts:3",
			"apps/web/src/features/people/Panel.tsx:2",
			"apps/web/src/features/people/Panel.tsx:4",
			"apps/web/src/features/people/Panel.tsx:5",
			"apps/web/src/features/people/Panel.tsx:6",
			"apps/web/src/server/jobs/mail.ts:1",
			"apps/web/src/server/tasks/index.ts:1",
			"packages/contracts/src/index.ts:1",
			"packages/domain/src/people/core.ts:1",
			"packages/domain/src/tasks/writes.ts:2",
			"packages/domain/src/tasks/writes.ts:4",
		].map((at) => `${at} feature-boundaries`),
	);
});

test("INV-lint: the boundary data check refuses a public entry that names nothing, a kernel outside the layout file and a package dependency its layer forbids", () => {
	const dir = sandbox(
		{
			"apps/web/src/features/tasks/model.ts": "export const a = 1;\n",
			"packages/domain/src/index.ts": "export {};\n",
			"packages/domain/package.json": {
				name: "@everyfield/domain",
				dependencies: { "@everyfield/contracts": "workspace:*" },
			},
			"packages/contracts/package.json": {
				name: "@everyfield/contracts",
				dependencies: { "@everyfield/domain": "workspace:*" },
			},
		},
		{
			...BOUNDARY_DATA,
			"boundaries/packages-domain.json": { kernel: { tasks: "a kernel outside the gated layout file" }, public: [] },
			"boundaries/apps-web-features-tasks.json": { public: { "gone.ts": "a file that was moved away" } },
		},
	);
	const ran = spawnSync(process.execPath, [join(repo, "scripts/lint/check-boundaries.mjs")], {
		cwd: dir,
		encoding: "utf8",
		env: env(dir),
	});
	assert.equal(ran.status, 1);
	assert.match(ran.stderr, /apps-web-features-tasks\.json public gone\.ts: names nothing/);
	assert.match(ran.stderr, /packages-domain\.json: unknown key kernel/);
	assert.match(
		ran.stderr,
		/packages\/contracts\/package\.json depends on @everyfield\/domain, which .* does not allow/,
	);
});

function check(dir, args = [], extra = {}) {
	const ran = spawnSync(process.execPath, [CHECK, ...args], { cwd: dir, encoding: "utf8", env: env(dir, extra) });
	return { status: ran.status, out: ran.stdout + ran.stderr };
}

const git = (dir, ...args) =>
	execFileSync("git", ["-c", "user.email=t@example.test", "-c", "user.name=t", "-c", "commit.gpgsign=false", ...args], {
		cwd: dir,
		encoding: "utf8",
	}).trim();

const commitAll = (dir, message) => {
	git(dir, "add", "-A");
	git(dir, "commit", "-q", "--allow-empty", "-m", message);
	return git(dir, "rev-parse", "HEAD");
};

test("INV-lint: the comment check finds CSS, JSONC, YAML, shell, Python, plist, ignore-file and new migration comments, except a migration's contract marker with a reason, and every directive", () => {
	const files = {
		"packages/ui/src/a.css": `a { color: red; } /* why */\n.b::after { content: "/* not */"; }\n`,
		"tsconfig.x.json": `{\n\t// why\n\t"a": "http://x"\n}\n`,
		".github/workflows/x.yml": `name: x # why\non: "#not"\n`,
		"bin/tool": `#!/bin/sh\n# why\necho "#not"\n`,
		".gitignore": `# why\nnode_modules\n`,
		"packages/db/migrations/20990101000000_new.sql": `select '--not';\n-- why\n-- contract: nothing reads it\n-- contract:\n`,
		"packages/ui/src/b.ts": `export const a = 1;\n// ${DISABLE} x\n/* ${OX_DISABLE} */\n`,
		"docs/x.css": `/* exempt */\n`,
		"tools/x.py": `#!/usr/bin/env python3\nprint(f"PR #{1}", '#not', """\n# not\n""")  # why\n`,
		"ops/x.plist": `<plist><string>&lt;!-- not --&gt;</string>\n<!-- why -->\n</plist>\n`,
		"docs/x.py": `# exempt\n`,
	};
	const dir = sandbox();
	git(dir, "init", "-q");
	const base = commitAll(dir, "base");
	for (const [path, content] of Object.entries(files)) put(dir, path, content);
	const { status, out } = check(dir, ["--base", base]);
	assert.equal(status, 1);
	const failed = out
		.split("\n")
		.filter((line) => /^[\w./-]+(:\d+)?: \d+ /.test(line))
		.map((line) => line.replace(/;.*| comments.*| lint or.*/, ""))
		.sort();
	assert.deepEqual(failed, [
		".github/workflows/x.yml:1: 1",
		".gitignore:1: 1",
		"bin/tool:2: 1",
		"ops/x.plist:2: 1",
		"packages/db/migrations/20990101000000_new.sql:2: 2",
		"packages/ui/src/a.css:1: 1",
		"packages/ui/src/b.ts: 2",
		"tools/x.py:4: 1",
		"tsconfig.x.json:2: 1",
	]);
});

test("INV-lint: an oxlint override that turns a rule off needs its reason, and the code rules stay on", () => {
	const dir = sandbox();
	const config = JSON.parse(readFileSync(join(dir, "apps/web/.oxlintrc.json"), "utf8"));
	config.overrides.push({ files: ["src/x.tsx"], rules: { "everyfield/no-effects": "off" } });
	config.rules["everyfield/max-state"] = "warn";
	put(dir, "apps/web/.oxlintrc.json", config);
	git(dir, "init", "-q");
	const { status, out } = check(dir, ["--no-base"]);
	assert.equal(status, 1);
	assert.match(out, /override for src\/x\.tsx, rule everyfield\/no-effects needs its reason/);
	assert.match(out, /everyfield\/max-state must be "error" in the top-level rules/);
});

test("INV-mail: only the two mail modules that read or store the mail_request row name ProviderKey, in product code", () => {
	const source = `import type { ProviderKey as PK } from "@everyfield/contracts/common";
import type * as common from "@everyfield/contracts/common";
import { type ProviderKey } from "@everyfield/contracts/common";
export type { ProviderKey } from "@everyfield/contracts/common";
type Local = PK;
export const a = "x" as Local;
export const b = "x" as unknown as common.ProviderKey[];
export const c = (k: string): k is import("@everyfield/contracts/common").ProviderKey => k.length > 0;
export const d = (k: unknown) => k as ProviderKey | undefined;
export const e: string = "x";
`;
	const hits = (path) =>
		lint({ [path]: source, "tests/integration/x.test.mts": source })
			.filter((hit) => hit.endsWith("provider-key-mint"))
			.map((hit) => Number.parseInt(hit.split(":")[1], 10));
	assert.deepEqual(hits("packages/domain/src/notifications/x.ts"), [1, 3, 4, 7, 8]);
	assert.deepEqual(hits("apps/web/src/features/x/mail.ts"), [1, 3, 4, 7, 8]);
	assert.deepEqual(hits("packages/domain/src/communication/delivery.ts"), []);
	assert.deepEqual(hits("packages/domain/src/jobs/mail.ts"), []);
});

test("INV-actor: only the session module builds a RequestActor from a session, in product code; tests may forge one", () => {
	const forge = `import { RequestActor, RequestActor as RA } from "@everyfield/domain/access";
import * as access from "@everyfield/domain/access";
import type { RequestActor as Typed } from "@everyfield/domain/access";
export const a = (s: string, x: never) => RequestActor.of(s, x);
export const b = (s: string, x: never) => RequestActor["of"](s, x);
export const c = (s: string, x: never) => RA.of(s, x);
export const d = (s: string, x: never) => access.RequestActor.of(s, x);
export const e = (s: string, x: never) => RequestActor[\`of\`](s, x);
export const f = (k: "of") => RequestActor[k];
export const g = () => Reflect.get(RequestActor, "of");
export const { of } = RequestActor;
export const h = RA;
export const i = access.RequestActor;
export const j = (s: string) => RequestActor.resolve({} as never, s);
export const k = (s: string) => access.RequestActor.claimWrite({} as never, s, {} as never);
export type Held = Typed | RequestActor;
export { RequestActor as Authority } from "@everyfield/domain/access";
export { RA as Authority2, RequestActor };
export const l = async () => (await import("@everyfield/domain/access")).RequestActor.claimWrite;
export const m = async () => {
	const { RequestActor: R } = await import("@everyfield/domain/access");
	return R;
};
export const n = () => Reflect.construct(RequestActor.prototype.constructor, []);
`;
	const reported = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 18, 21, 24];
	assert.deepEqual(
		lint({
			"packages/domain/src/wiki/forge.ts": forge,
			"apps/web/src/features/x/forge.ts": forge,
			"packages/domain/src/access/session.ts": forge,
			"tests/integration/x/forge.test.mts": forge,
		}),
		["apps/web/src/features/x/forge.ts", "packages/domain/src/wiki/forge.ts"]
			.flatMap((file) => reported.map((line) => `${file}:${line} request-actor`))
			.sort(),
	);
});

test("INV-lint: a survivor whose reason marks it temporary must name the evf task that removes it", () => {
	const path = "packages/ui/src/Panel.tsx";
	const run = (reason) => {
		const dir = sandbox(
			{ [path]: "export {};\n" },
			{ "survivors/packages-ui.json": { "no-effects": { [path]: [{ function: "Panel", count: 1, reason }] } } },
		);
		git(dir, "init", "-q");
		return check(dir, ["--no-base"]);
	};
	const refused = run("Temporary: the effect goes once the shared hook lands");
	assert.equal(refused.status, 1);
	assert.match(
		refused.out,
		/packages-ui\.json: no-effects packages\/ui\/src\/Panel\.tsx: a temporary entry must name the evf task/,
	);
	assert.match(run("Temporary: the effect goes once the shared hook lands (T-123)").out, /check-comments: passed/);
	assert.match(run("The effect follows the panel's lifetime, so it stays").out, /check-comments: passed/);
});

function history() {
	const path = "packages/ui/src/Panel.tsx";
	const renamed = "packages/ui/src/Moved.tsx";
	const dir = sandbox({ [path]: "export {};\n", "packages/ui/src/Other.tsx": "export {};\n" }, {});
	git(dir, "init", "-q", "-b", "main");
	const write = (entries) => put(dir, "scripts/lint/baseline/no-effects/packages-ui.json", entries);
	write({ [path]: 2 });
	const base = commitAll(dir, "base");
	return { dir, path, renamed, write, base };
}

test("INV-storage: only the storage module imports the object store's URL signer, in any linted file", () => {
	const reach = `import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
export const later = () => import("@aws-sdk/s3-request-presigner");
export const signer = getSignedUrl;
`;
	const files = [
		"packages/db/src/schema/presign.ts",
		"packages/db/scripts/presign.ts",
		"apps/web/src/features/x/presign.ts",
		"tests/integration/x/presign.test.mts",
		"tools/x/presign.ts",
	];
	assert.deepEqual(
		lint(Object.fromEntries([...files, "packages/db/src/schema/storage.ts"].map((path) => [path, reach]))),
		files.flatMap((path) => [`${path}:1 storage-client`, `${path}:2 storage-client`]).sort(),
	);
});

test("INV-storage: only the storage module reaches the object store client and its URL signer, in product code", () => {
	const reach = `import { S3Client } from "@aws-sdk/client-s3";
export { getSignedUrl } from "@aws-sdk/s3-request-presigner";
export const later = () => import("@aws-sdk/client-s3");
export type Client = import("@aws-sdk/client-s3").S3Client;
export const client = S3Client;
`;
	assert.deepEqual(
		lint({
			"packages/domain/src/documents/reach.ts": reach,
			"apps/web/src/features/x/reach.ts": reach,
			"packages/db/src/schema/storage.ts": reach,
			"tests/integration/x/reach.test.mts": reach,
		}),
		[
			"apps/web/src/features/x/reach.ts:1 storage-client",
			"apps/web/src/features/x/reach.ts:2 storage-client",
			"apps/web/src/features/x/reach.ts:3 storage-client",
			"apps/web/src/features/x/reach.ts:4 storage-client",
			"packages/domain/src/documents/reach.ts:1 storage-client",
			"packages/domain/src/documents/reach.ts:2 storage-client",
			"packages/domain/src/documents/reach.ts:3 storage-client",
			"packages/domain/src/documents/reach.ts:4 storage-client",
			"tests/integration/x/reach.test.mts:2 storage-client",
		],
	);
});

test("INV-deployment: only the deployment module reads VERCEL or VERCEL_ENV, in product code", () => {
	const reach = `export const a = process.env.VERCEL_ENV === "production";
export const b = process.env["VERCEL"] === "1";
export const c = (env) => env.VERCEL_ENV;
const { VERCEL_ENV: named } = process.env;
export const d = process.env[\`VERCEL_ENV\`];
const key = "VERCEL_ENV";
export const e = z.object({ VERCEL: z.literal("1") }).safeParse(process.env).success;
export const f = [named, key, process.env.VERCEL_URL];
`;
	const lines = [1, 2, 3, 4, 5, 6, 7];
	assert.deepEqual(
		lint({
			"packages/domain/src/mail/reach.ts": reach,
			"apps/web/src/features/x/reach.ts": reach,
			"packages/db/src/deployment.ts": "export const named = (env) => env.VERCEL_ENV ?? env.VERCEL;\n",
			"tests/integration/x/reach.test.mts": reach,
		}).filter((hit) => hit.endsWith(" deployment-env")),
		["apps/web/src/features/x/reach.ts", "packages/domain/src/mail/reach.ts"]
			.flatMap((file) => lines.map((line) => `${file}:${line} deployment-env`))
			.sort(),
	);
});

test("INV-config: web code reads the server environment only through the config module, and never parses all of it per call", () => {
	const reach = `import { serverEnv } from "../../server/config.ts";
export const a = process.env.IDENTITY_DATABASE_URL;
export const b = process.env["CRON_SECRET"];
const { PGOPTIONS } = process.env;
export const c = globalThis.process.env.IDENTITY_ORIGIN;
export const d = z.object({ CRON_SECRET: z.string() }).safeParse(serverEnv());
export const e = schema.parse(serverEnv());
export const f = process.env.NEXT_RUNTIME === "nodejs";
export const g = serverEnv().CRON_SECRET;
export const h = (process) => process.env.X;
export function i(source = serverEnv()) {
	return schema.safeParse(source);
}
const copy = serverEnv();
export const j = schema.parse(copy);
export const k = schema.parse({ ...serverEnv(), EXTRA: "1" });
export const l = Reflect.get(process, "env");
const { env } = process;
export const m = process.cwd();
export const n = schema.parse({ CRON_SECRET: serverEnv().CRON_SECRET });
export const o = { process: 1 };
`;
	const imports = `import nodeProcess from "node:process";
import { env as named } from "process";
export const p = require("node:process").env;
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/reach.ts": reach,
			"apps/web/src/server/config.ts":
				"export const serverEnv = () => process.env;\nexport const all = schema.parse(process.env);\n",
			"packages/domain/src/x/reach.ts": "export const a = process.env.IDENTITY_DATABASE_URL;\n",
			"apps/web/src/features/x/imports.ts": imports,
			"tests/integration/x/reach.test.mts": reach,
		}),
		[
			...[1, 2, 3].map((line) => `apps/web/src/features/x/imports.ts:${line} server-config`),
			...[2, 3, 4, 5, 6, 7, 12, 15, 16, 17, 18].map((line) => `apps/web/src/features/x/reach.ts:${line} server-config`),
		].sort(),
	);
});

test("INV-lint: the meetings next-step table is a model module", () => {
	const file = "apps/web/src/features/meetings/next-step.ts";
	assert.deepEqual(lint({ [file]: 'import "server-only";\nexport const at = () => Date.now();\n' }), [
		`${file}:1 model-module`,
		`${file}:2 model-module`,
	]);
	assert.deepEqual(
		lint({ [file]: 'import type { MeetingStatus } from "./model.ts";\nexport const s = (m: MeetingStatus) => m;\n' }),
		[],
	);
});

test("INV-lint: a follow-up outcome action never revalidates or refreshes, in any import form; the overlay rule still holds there", () => {
	const rules = /^(?:everyfield|eslint)\(([\w-]+)\)$/;
	const actions = "apps/web/src/features/followups/actions.ts";
	const code = `import { revalidatePath } from "next/cache";
import { revalidateTag as tag } from "next/cache";
import * as cache from "next/cache";
export { refresh } from "next/cache";
import { unstable_cache } from "next/cache";
import { EvryPanel } from "./EvryPanel.tsx";
export const used = [revalidatePath, tag, cache, unstable_cache, EvryPanel];
`;
	const dir = sandbox({
		[actions]: code,
		"apps/web/src/features/followups/EvryPanel.tsx": "export const EvryPanel = 1;\n",
	});
	assert.deepEqual(
		lintIn(dir, [actions], rules).filter((hit) => hit.endsWith(" no-restricted-imports")),
		[1, 2, 3, 4, 6].map((line) => `${actions}:${line} no-restricted-imports`),
	);
	const tasks = "apps/web/src/features/tasks/actions.ts";
	assert.deepEqual(
		lint({ [tasks]: 'import { revalidatePath } from "next/cache";\nexport const r = revalidatePath;\n' }).filter(
			(hit) => hit.endsWith(" no-restricted-imports"),
		),
		[],
	);
});

test("INV-lint: only the outbox route imports the dev outbox reader, and only the dev outbox route imports the outbox route, through any import form", () => {
	const outbox = "apps/web/src/features/communication/outbox.ts";
	const route = "apps/web/src/features/communication/outbox-route.ts";
	const dev = "apps/web/src/app/api/dev/outbox/route.ts";
	const send = "apps/web/src/features/communication/send.ts";
	const capture = "apps/web/src/server/mail/capture.ts";
	const files = {
		[outbox]: "export const readOutbox = () => [];\n",
		[route]: 'import { readOutbox } from "./outbox.ts";\nexport const outboxRoute = () => readOutbox();\n',
		[dev]: 'export { outboxRoute as GET } from "../../../../features/communication/outbox-route";\n',
		[send]: `import { readOutbox } from "./outbox";
export const later = () => import("./outbox.ts");
export type R = typeof import("@/features/communication/outbox-route");
export const used = readOutbox;
`,
		[capture]: 'export { readOutbox } from "../../features/communication/outbox.ts";\n',
	};
	assert.deepEqual(
		lint(files).filter((hit) => hit.endsWith(" private-importers")),
		[
			`${send}:1 private-importers`,
			`${send}:2 private-importers`,
			`${send}:3 private-importers`,
			`${capture}:1 private-importers`,
		],
	);
});

test("INV-web-sql: apps/web imports no database module", () => {
	const code = `import { sql } from "@everyfield/db/query";
import * as t from "@everyfield/db/tables";
import { eq } from "drizzle-orm";
export { and } from "drizzle-orm/sql";
export type Q = import("@everyfield/db/query").SQL;
import type { Database } from "@everyfield/db/client";
import { privateStorage } from "@everyfield/db/schema";
export const later = () => import("@everyfield/db/query");
export const used = [sql, t, eq, privateStorage, pgTable] as unknown as Database;
import { pgTable } from "@everyfield/db/columns";
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/server.ts": code,
			"packages/domain/src/x/index.ts": code,
		}).filter((hit) => hit.endsWith(" web-database-imports")),
		[1, 2, 3, 4, 5, 8, 10].map((line) => `apps/web/src/features/x/server.ts:${line} web-database-imports`).sort(),
	);
});

test("INV-lint: apps/web shows an error or warning notice through the shared Alert, never a hand-written magenta or amber box, in cn object syntax, literal concatenation or an amber token tint too", () => {
	const code = `export const A = () => <p className="rounded-md bg-magenta-50 px-3.5 py-2.5 text-sm text-magenta-600">x</p>;
export const B = (more) => \`flex bg-magenta-50 \${more} text-magenta-600\`;
export const C = { error: "bg-magenta-50 text-magenta-600" };
export const D = "bg-magenta-500 text-magenta-600";
export const E = "bg-magenta-50 text-ink-2";
export const F = () => <div role="alert" className="flex gap-3 rounded-md bg-amber-100 px-4 py-3 text-sm text-ink">x</div>;
export const G = (on) => (on ? "m-0 rounded-card bg-amber-50 px-3 py-2.5 text-sm" : "text-ink");
export const H = { amber: "bg-amber-100 text-amber-600" };
export const I = () => <span className="rounded-md bg-amber-100 px-2.5 py-1 text-amber-600">x</span>;
export const J = () => <span className="rounded-full bg-amber-100 px-3 py-3 text-amber-600">x</span>;
export const K = () => <fieldset className="flex flex-col gap-1 rounded-md bg-amber-50 px-4 py-3">x</fieldset>;
export const L = "data-[highlight=true]:*:bg-amber-50 rounded-md py-3";
export const M = () => <p className="rounded-lg bg-amber-50 p-3 text-sm">x</p>;
export const N = () => <p className="rounded bg-amber-100/80 px-4 py-4">x</p>;
export const O = ({ c }) => <p className={cn("rounded-xl px-4 py-2", c && "text-sm", "bg-amber-50")}>x</p>;
export const P = (on) => cn("rounded-md p-2", on ? "bg-amber-100" : "bg-surface-2");
export const Q = (more) => cn(\`rounded-md px-3 \${more}\`, "bg-amber-50/60");
export const R = () => <span className={cn("inline-flex h-6 rounded-md px-2", "bg-amber-100 text-amber-600")}>x</span>;
export const S = () => <span className="rounded-pill bg-amber-100 px-2.5 py-0.5">x</span>;
export const T = () => <span className="rounded-md bg-amber-50 p-1">x</span>;
export const U = () => <i className="size-2 rounded bg-amber-100 p-2" />;
export const V = { amber: "bg-amber-50 text-amber-600 border-b-amber-300 px-4" };
export const W = () => cn(memo(() => "rounded-md p-3"), "bg-amber-50");
export const X = () => <p className={cn("rounded-md px-3 py-2", "bg-magenta-50", "text-magenta-600")}>x</p>;
export const Y = () => <div className="h-full rounded-md bg-amber-50 p-4">x</div>;
export const Z = () => <fieldset className="rounded-md bg-magenta-50 px-4 py-3 text-magenta-600">x</fieldset>;
export const AA = () => <p role="alert" className="rounded-md bg-magenta-100 px-3 py-2 text-sm text-magenta-600">x</p>;
export const AB = () => <p className="m-0 rounded-lg bg-magenta-100 px-3 py-2.5 text-sm text-ink">x</p>;
export const AC = ({ t }) => <p className={cn("flex rounded-md px-3.5 py-3", t === "error" ? "bg-magenta-100" : "bg-green-100")}>x</p>;
export const AD = () => <div className="rounded-md bg-magenta-50 px-4 py-3 text-ink-2">x</div>;
export const AE = { magenta: "bg-magenta-100 text-magenta-600" };
export const AF = () => <span className="grid size-[34px] place-items-center rounded-pill bg-magenta-100 text-magenta-600">x</span>;
export const AG = () => <span className="rounded-md bg-magenta-100 px-2 py-0.5 text-magenta-600">x</span>;
export const AH = "px-4 py-3.5 bg-magenta-100 text-mk-danger-ink";
export const AI = (on) => cn("rounded-md px-4 py-3", { "bg-amber-50": on });
export const AJ = () => <p className="rounded-md bg-[var(--ef-amber-50)] px-4 py-3">x</p>;
export const AK = () => <p className="rounded-lg bg-(--ef-amber-100)/80 p-3">x</p>;
export const AL = (on) => cn("rounded-md px-4 py-3", { "bg-surface-2": on, open: on });
export const AM = () => <span className="rounded-pill bg-[var(--ef-amber-100)] px-2 py-0.5">x</span>;
export const AN = (on) => cn("rounded-md px-4 py-3", { ["bg-amber-50"]: on });
export const AO = (on) => cn("rounded-lg p-3", { [\`bg-magenta-100\`]: on });
export const AP = (on, tone) => cn("rounded-md px-4 py-3", { [tone]: on });
export const AQ = (on) => cn("rounded-md px-4 py-3", { ["bg-amber-" + "50"]: on });
export const AR = (on) => cn("rounded-lg p-3", { ["bg-" + "magenta-" + \`100\`]: on });
export const AS = (on, t) => cn("rounded-md px-4 py-3", { ["bg-amber-" + t]: on, ["bg-amber-50" + t]: on, ["bg-amber-" + \`\${t}50\`]: on });
export const AT = (on) => cn("rounded-md px-4 py-3", { ["bg-surface-" + "2"]: on, ["bg-amber-" == "50"]: on });
export const AU = () => cn("rounded-md px-3", "bg-amber-" + "50");
export const AV = "rounded-md bg-amber-" + "100 px-4" + " py-3";
export const AW = () => <p className={"rounded-md bg-amber-50 px-4 py-3" + " text-sm"}>x</p>;
export const AX = (on) => cn("rounded-md px-4 py-3", { ["bg-amber-" + 50]: on });
export const AY = (on) => cn("rounded-lg p-3", { ["bg-magenta-" + 1 + 0 + 0]: on });
export const AZ = (on) => cn("rounded-md px-4 py-3", { ["bg-amber-" + (5 + 0)]: on, [5 + 0 + "bg-amber-50"]: on });
export const BA = (on) => cn("rounded-md px-4 py-3", { ["bg-amber-" + (1 + "00")]: on });
`;
	const reported = lint({
		"apps/web/src/features/x/Notice.tsx": code,
		"packages/ui/src/controls/x.tsx": code,
	}).filter((hit) => hit.endsWith(" shared-notice"));
	assert.deepEqual(
		reported.sort(),
		[1, 2, 3, 6, 7, 13, 14, 15, 16, 17, 24, 25, 26, 27, 28, 29, 30, 35, 36, 37, 40, 41, 43, 44, 47, 48, 49, 50, 51, 53]
			.map((line) => `apps/web/src/features/x/Notice.tsx:${line} shared-notice`)
			.sort(),
	);
});

test("INV-lint: apps/web shows a problem line through ProblemText, InlineAlert or Alert, never a hand-written role=alert element with magenta or red text on it or inside it; only the four kept list and send-state lines pass, once each", () => {
	const code = `export const A = () => <p role="alert" className="text-sm text-magenta-600">x</p>;
export const B = () => <p role="alert" className="mt-1 text-red-700">x</p>;
export const C = () => <div role="alert" className="flex gap-2"><span>!</span><p className="text-sm text-magenta-600">x</p></div>;
export const D = ({ x }) => <p role={x ? "alert" : "status"} className="text-xs text-magenta-600">x</p>;
export const E = ({ on }) => <p role="alert" className={cn("text-sm", on ? "text-magenta-600" : "text-text-3")}>x</p>;
export const F = () => <p role="alert" className="text-sm sm:text-red-600 hover:!text-magenta-700">x</p>;
export const G = () => <p role="status" className="text-sm text-magenta-600">x</p>;
export const H = () => <p role="alert" className="text-sm text-text-2">x</p>;
export const I = () => <div role="alert" className="text-ink"><p className="text-sm">x</p></div>;
export const J = () => <ProblemText className="px-3 py-2">x</ProblemText>;
export const K = () => <Alert role="alert" className="text-magenta-600">x</Alert>;
export const L = () => <Card role="alert" className="text-magenta-600">x</Card>;
export const M = () => <p className="text-sm text-magenta-600">x</p>;
export const N = () => <p role="alert" className="text-sm bg-magenta-600 text-ink">x</p>;
`;
	const kept = {
		task: `export const A = () => <p className="px-1 py-2 text-sm text-magenta-600" role="alert">x</p>;\n`,
		commitment: `export const A = () => <p role="alert" className="px-2 py-3 text-sm text-magenta-600">x</p>;\n`,
		evry: `export const A = () => (
	<div role="alert" className="flex max-w-[85%] flex-col items-end gap-2 text-right text-sm text-magenta-600">
		<p>x</p>
	</div>
);
`,
	};
	const reported = lint({
		"apps/web/src/features/x/Problem.tsx": code,
		"packages/ui/src/controls/x.tsx": code,
		"apps/web/src/features/tasks/TaskDialog.tsx": kept.task,
		"apps/web/src/features/people/assessments/CommitmentDialogs.tsx": kept.commitment,
		"apps/web/src/features/meetings/dialogs.tsx": `${kept.commitment}${kept.commitment.replace("A", "B")}`,
		"apps/web/src/features/evry/conversation/EvryPanel.tsx": `${kept.evry}export const B = () => <p role="alert" className="text-xs text-magenta-600">x</p>;\n`,
	}).filter((hit) => hit.endsWith(" shared-notice"));
	assert.deepEqual(reported, [
		"apps/web/src/features/evry/conversation/EvryPanel.tsx:6 shared-notice",
		"apps/web/src/features/meetings/dialogs.tsx:2 shared-notice",
		...[1, 2, 3, 4, 5, 6].map((line) => `apps/web/src/features/x/Problem.tsx:${line} shared-notice`),
	]);
	const [message] = lint({ "apps/web/src/features/x/Problem.tsx": code }, undefined, true);
	assert.match(
		message,
		/ProblemText \(a control-level line\) or InlineAlert or Alert \(a section-level line\) from @everyfield\/ui\/controls/,
	);
});

test("INV-a11y: a live region in apps/web or packages/ui (an output element included) is never hidden, invisible, inert or aria-hidden, nor inside an element that is (a portal ends that search), so it stays in the accessibility tree", () => {
	const code = `export const A = ({ m }) => <div aria-live="polite" className="empty:hidden">{m}</div>;
export const B = ({ m }) => <p role="status" className={cn("text-sm", !m && "hidden")}>{m}</p>;
export const C = ({ m, tone }) => <div role={tone ? "alert" : "status"} hidden={!m}>{m}</div>;
export const D = ({ m, live }) => <div aria-live={live} className="mt-3 max-sm:hidden!">{m}</div>;
export const E = ({ m }) => <div aria-live="polite" className="empty:sr-only">{m}</div>;
export const F = ({ m }) => <div aria-live="off" className="empty:hidden">{m}</div>;
export const G = ({ m }) => <div role="note" className="empty:hidden overflow-hidden">{m}</div>;
export const H = ({ m }) => <div role="status" className="text-sm empty:invisible">{m}</div>;
export const I = ({ m }) => <p aria-live="polite" className={cn(!m && "invisible")}>{m}</p>;
export const J = ({ m }) => <div role="alert" aria-hidden="true">{m}</div>;
export const K = ({ m, open }) => <div role="status" aria-hidden={!open}>{m}</div>;
export const L = ({ m }) => <div role="status" hidden={false} aria-hidden={false}>{m}</div>;
export const M = ({ m }) => <div aria-live="polite" aria-hidden="false" className="visible">{m}</div>;
export const N = ({ m }) => <div role="status" hidden="false">{m}</div>;
export const O = ({ m, busy }) => <div aria-live="polite" inert={busy}>{m}</div>;
export const P = ({ m }) => <output className="empty:hidden">{m}</output>;
export const Q = ({ m }) => <div role="status" inert={false}>{m}</div>;
export const R = ({ m }) => <output aria-live="off" className="hidden">{m}</output>;
export const S = ({ m }) => <output role="presentation" hidden>{m}</output>;
export const T = ({ m }) => <output inert>{m}</output>;
export const U = ({ m }) => <section className="hidden">{m}</section>;
export const V = ({ m }) => <section inert><div role="status">{m}</div></section>;
export const W = ({ m }) => <div role="status" inert={undefined} hidden={undefined} aria-hidden={undefined}>{m}</div>;
export const X = ({ items }) => <div aria-hidden="true"><ul>{items.map((i) => <li key={i} role="status">{i}</li>)}</ul></div>;
export const Y = ({ m }) => <div className="hidden md:block"><p aria-live="polite">{m}</p></div>;
export const Z = ({ m }) => <div className="empty:hidden"><div role="alert">{m}</div></div>;
export const AA = ({ m, open }) => <div hidden={!open}><p role="alert">{m}</p></div>;
export const AB = ({ m, done }) => <div className={cn("grid", done && "invisible")}><p role="status">{m}</p></div>;
export const AC = ({ m }) => <Panel hidden><p role="status">{m}</p></Panel>;
export const AD = () => <div hidden title={<span role="status" />}>x</div>;
export const AE = ({ m }) => <section inert={false}><output>{m}</output></section>;
export const AF = ({ m }) => <div className={cn("hidden", "md:flex")}><output>{m}</output></div>;
export const AG = ({ m }) => <div aria-hidden={undefined} hidden={undefined}><output>{m}</output></div>;
export const AH = ({ m }) => <div className={\`invisible\`}><output>{m}</output></div>;
export const AI = ({ m }) => (
	<div inert="">
		<p role="status">{m}</p>
	</div>
);
export const AJ = ({ m }) => <div className="sm:hidden max-md:hidden group-hover:hidden"><p role="status">{m}</p></div>;
export const AK = ({ m }) => <div className="data-[state=closed]:hidden before:hidden [&:empty]:hidden"><output>{m}</output></div>;
export const AL = ({ m }) => <div className={cn("grid", clsx("invisible"))}><output>{m}</output></div>;
export const AM = ({ m }) => <div hidden><Panel><p role="status">{m}</p></Panel></div>;
export const AN = ({ m }) => <div hidden><Dialog.Portal><p role="status">{m}</p></Dialog.Portal></div>;
export const AO = ({ m }) => <div inert><FloatingPortal><p role="alert">{m}</p></FloatingPortal></div>;
export const AP = ({ m }) => <div aria-hidden="true">{createPortal(<p role="status">{m}</p>, document.body)}</div>;
export const AQ = ({ m }) => <div className="invisible">{ReactDOM.createPortal(<output>{m}</output>, document.body)}</div>;
export const AR = ({ m }) => <div hidden><Portal><div hidden={false}><p role="status">{m}</p></div></Portal></div>;
export const AS = ({ m }) => <Menu.Portal><div inert><output>{m}</output></div></Menu.Portal>;
export const AT = ({ m }) => <div hidden>{portal(<p role="status">{m}</p>)}</div>;
export const AU = ({ m }) => <div hidden><PortalHost><p role="status">{m}</p></PortalHost></div>;
`;
	const reported = lint({
		"apps/web/src/features/x/Notice.tsx": code,
		"packages/ui/src/controls/x.tsx": code,
		"packages/domain/src/x.tsx": code,
	}).filter((hit) => hit.endsWith(" live-region-in-tree"));
	assert.deepEqual(
		reported.sort(),
		["apps/web/src/features/x/Notice.tsx", "packages/ui/src/controls/x.tsx"]
			.flatMap((path) =>
				[1, 2, 3, 4, 8, 9, 10, 11, 14, 15, 16, 20, 22, 24, 25, 32, 34, 37, 42, 43, 49, 50, 51].map(
					(line) => `${path}:${line} live-region-in-tree`,
				),
			)
			.sort(),
	);
});

test("INV-failures: a server catch rethrows, returns the error handed on, or logs without answering lost", () => {
	const code = `import "server-only";
import { logFailure, logLine } from "@everyfield/domain/log";
export async function a(run) {
	try {
		return await run();
	} catch {
		return null;
	}
}
export const b = (run) => run().catch(() => null);
export const c = (run, handler) => run().catch(handler);
export const d = (run) => run().then((v) => v, () => null);
export async function e(run) {
	try {
		return await run();
	} catch (error) {
		void String(error);
		return null;
	}
}
export async function f(run) {
	try {
		return await run();
	} catch (error) {
		return null;
		throw error;
	}
}
export async function g(run) {
	try {
		return await run();
	} catch (error) {
		logFailure({ component: "x", outcome: "failed" }, error);
		return { status: "lost" };
	}
}
export async function h(run) {
	try {
		return await run();
	} catch (error) {
		if (!(error instanceof TypeError)) throw error;
		return null;
	}
}
export async function i(run) {
	try {
		return await run();
	} catch (error) {
		logFailure({ component: "x", outcome: "failed" }, error);
		return { status: "unknown" };
	}
}
export const j = (run, answer) => run().catch((error) => answer(error));
export const k = (run) => run().catch(() => logLine({ component: "x", outcome: "error" }));
export const l = (schema) => schema.catch("fallback");
export async function m(run, refusalOf) {
	try {
		return await run();
	} catch (error) {
		return refusalOf(error);
	}
}
`;
	const hits = [6, 10, 11, 12, 16, 24, 32];
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/server.ts": code,
			"apps/web/src/server/jobs/x.ts": code.replace('import "server-only";\n', ""),
			"packages/domain/src/jobs/x.ts": code.replace('import "server-only";\n', ""),
			"packages/domain/src/people/x.ts": code.replace('import "server-only";\n', ""),
			"apps/web/src/features/x/Client.tsx": `"use client";\n${code.replace('import "server-only";\n', "")}`,
			"apps/web/src/server/platform/transient.ts": code,
		}).filter((hit) => hit.endsWith(" no-silent-catch")),
		[
			...hits.map((line) => `apps/web/src/features/x/server.ts:${line} no-silent-catch`),
			...hits.map((line) => `apps/web/src/server/jobs/x.ts:${line - 1} no-silent-catch`),
			...hits.map((line) => `packages/domain/src/jobs/x.ts:${line - 1} no-silent-catch`),
		].sort(),
	);
});

test("INV-lint: a baseline entry new to the base or larger than at the base fails, and a rename carries its entry", () => {
	const { dir, path, renamed, write, base } = history();
	const growth = (entries, ...moves) => {
		git(dir, "reset", "-q", "--hard", base);
		for (const [from, to] of moves) git(dir, "mv", from, to);
		write(entries);
		commitAll(dir, "change");
		return check(dir, ["--base", base]).out;
	};
	assert.match(growth({ [path]: 3 }), /no-effects: packages\/ui\/src\/Panel\.tsx grew from 2 to 3/);
	assert.match(growth({ [path]: 2, "packages/ui/src/Other.tsx": 1 }), /Other\.tsx is new to the baseline/);
	assert.match(growth({ [path]: 1 }), /check-comments: passed/);
	assert.match(growth({ [renamed]: 2 }, [path, renamed]), /check-comments: passed/);
	assert.match(growth({ [renamed]: 3 }, [path, renamed]), /Moved\.tsx grew from 2 to 3/);
});

test("INV-lint: a rule new against main is held to what it reports on main's tree, so merging main and regenerating stays legal", () => {
	const dir = sandbox({ "packages/ui/src/Panel.tsx": "export {};\n" });
	git(dir, "init", "-q", "-b", "main");
	commitAll(dir, "main without the rule");
	git(dir, "switch", "-q", "-c", "feature");
	commitAll(dir, "branch work");
	git(dir, "switch", "-q", "main");
	put(dir, "packages/ui/src/Panel.tsx", "export const later = () => setTimeout(() => {}, 1);\n");
	commitAll(dir, "main gains a timer");
	git(dir, "switch", "-q", "feature");
	git(dir, "merge", "-q", "--no-edit", "main");
	put(dir, "scripts/lint/baseline/no-timers/packages-ui.json", { "packages/ui/src/Panel.tsx": 1 });
	commitAll(dir, "regenerate after merging main");
	const main = git(dir, "rev-parse", "main");
	const regenerated = check(dir, ["--base", main]).out;
	assert.match(
		regenerated,
		/no-timers: the rule is new against \w+; its baseline is held to what the rule reports on that tree/,
	);
	assert.doesNotMatch(regenerated, /no-timers: .*(grew|new to the baseline)/);
	put(dir, "scripts/lint/baseline/no-timers/packages-ui.json", { "packages/ui/src/Panel.tsx": 2 });
	assert.match(check(dir, ["--base", main]).out, /no-timers: packages\/ui\/src\/Panel\.tsx grew from 1 to 2/);
	put(dir, "scripts/lint/baseline/no-timers/packages-ui.json", {
		"packages/ui/src/Panel.tsx": 1,
		"packages/ui/src/index.ts": 1,
	});
	assert.match(check(dir, ["--base", main]).out, /no-timers: packages\/ui\/src\/index\.ts is new to the baseline/);
});

test("INV-lint: in CI the growth check compares with main, through HEAD^1 or, for a stacked pull request, the merge base", () => {
	const { dir: origin, path, write } = history();
	git(origin, "switch", "-q", "-c", "lower");
	write({ [path]: 1 });
	commitAll(origin, "lower shrinks");
	git(origin, "switch", "-q", "-c", "upper");
	write({ [path]: 2 });
	commitAll(origin, "upper regrows within main");
	git(origin, "switch", "-q", "main");
	commitAll(origin, "main moves on");

	const clone = realpathSync(mkdtempSync(join(tmpdir(), "lint-clone-")));
	temps.push(clone);
	execFileSync("git", ["clone", "-q", "--depth", "2", "--no-local", "--branch", "upper", `file://${origin}`, clone]);
	const ci = (target) =>
		check(clone, [], { GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "pull_request", GITHUB_BASE_REF: target }).out;
	const stacked = ci("lower");
	assert.match(stacked, /merge base of HEAD and main \(the pull request is stacked on lower\)/);
	assert.match(stacked, /check-comments: passed/);

	git(clone, "fetch", "-q", "origin", "main");
	git(clone, "switch", "-q", "--detach", "origin/main");
	git(clone, "merge", "-q", "--no-ff", "--no-edit", "upper");
	const direct = ci("main");
	assert.match(direct, /the first parent of the pull_request commit/);
	assert.match(direct, /check-comments: passed/);
});

test("INV-lint: baseline --shrink moves a renamed file's entries to its new path and area, and the growth check accepts them", () => {
	const effect = `import { useEffect } from "react";\nexport function Panel() {\n\tuseEffect(() => {});\n}\n`;
	const dir = sandbox(
		{ "packages/ui/src/Panel.tsx": effect },
		{ "baseline/no-effects/packages-ui.json": { "packages/ui/src/Panel.tsx": 1 } },
	);
	git(dir, "init", "-q", "-b", "main");
	const base = commitAll(dir, "base");
	mkdirSync(join(dir, "packages/ui/src/controls"));
	git(dir, "mv", "packages/ui/src/Panel.tsx", "packages/ui/src/controls/Panel.tsx");
	const shrink = spawnSync(process.execPath, [join(repo, "scripts/lint/baseline.mjs"), "--shrink", "--base", base], {
		cwd: dir,
		encoding: "utf8",
		env: env(dir),
	});
	assert.equal(shrink.status, 0, shrink.stderr);
	const baseline = join(dir, "scripts/lint/baseline/no-effects");
	assert.deepEqual(JSON.parse(readFileSync(join(baseline, "packages-ui-controls.json"), "utf8")), {
		"packages/ui/src/controls/Panel.tsx": 1,
	});
	assert.equal(existsSync(join(baseline, "packages-ui.json")), false);
	commitAll(dir, "move");
	assert.match(check(dir, ["--base", base]).out, /check-comments: passed/);
});

const configFails = (edit, pattern) => {
	const dir = sandbox();
	const path = join(dir, "apps/web/.oxlintrc.json");
	const config = JSON.parse(readFileSync(path, "utf8"));
	edit(config);
	put(dir, "apps/web/.oxlintrc.json", config);
	git(dir, "init", "-q");
	const { status, out } = check(dir, ["--no-base"]);
	assert.equal(status, 1, out);
	assert.match(out, pattern);
};

test("INV-lint: every override block is checked, so a second block with the same files cannot switch a rule off", () =>
	configFails((config) => {
		const blocks = config.overrides.filter((block) => block.files.join() === "src/**");
		assert.ok(blocks.length > 1);
		blocks[0].rules["everyfield/no-effects"] = "off";
	}, /override for src\/\*\*, rule everyfield\/no-effects needs its reason/));

test("INV-lint: any severity below error for an Everyfield rule needs its reason", () => {
	for (const severity of ["allow", 0, "warn", 1, ["off"], ["warn", {}]])
		configFails(
			(config) =>
				config.overrides.push({ files: ["src/features/x/**"], rules: { "everyfield/no-comments": severity } }),
			/override for src\/features\/x\/\*\*, rule everyfield\/no-comments needs its reason/,
		);
});

test("INV-lint: ignore files, ignored tracked files and lint flags cannot hide a file or a rule", () => {
	const fails = (files, pattern, scripts = {}, setup = () => {}) => {
		const dir = sandbox(files);
		put(dir, "package.json", { scripts: { ...SCRIPTS, ...scripts } });
		git(dir, "init", "-q");
		setup(dir);
		const { status, out } = check(dir, ["--no-base"]);
		assert.equal(status, 1, out);
		assert.match(out, pattern);
	};
	fails({ "apps/web/.eslintignore": "src/x/**\n" }, /apps\/web\/\.eslintignore: lint ignore files/);
	fails({ ".oxlintignore": "src/x/**\n" }, /^\.oxlintignore: lint ignore files/m);
	fails(
		{ "packages/ui/.oxlintrc.json": "{}\n" },
		/packages\/ui\/\.oxlintrc\.json: lint ignore files and extra Oxlint configs/,
	);
	fails(
		{ ".gitignore": "hidden/\n", "packages/ui/src/hidden/a.ts": "export {};\n" },
		/hidden\/a\.ts: git ignores this tracked file/,
		{},
		(dir) => git(dir, "add", "-f", "packages/ui/src/hidden/a.ts"),
	);
	for (const flag of [
		"-A everyfield/no-effects",
		"--allow everyfield/no-effects",
		"--ignore-path x",
		"--ignore-pattern x",
		"--no-ignore",
	])
		fails({}, /flag -/, { "lint:repo": `${OXLINT} -c .oxlintrc.json --max-warnings=0 ${flag} packages tests/unit` });
	fails({ "other.json": "{}\n" }, /must pass -c with one of/, {
		"lint:repo": `${OXLINT} -c other.json --max-warnings=0 packages tests/unit`,
	});
	fails({}, /needs --max-warnings=0/, { "lint:repo": `${OXLINT} -c .oxlintrc.json packages tests/unit` });
	fails({}, /must run every package's lint/, {
		lint: "pnpm run lint:web && pnpm run lint:repo && pnpm run lint:tools",
	});
});

test("INV-lint: a JS or TS file that no lint run covers fails", () => {
	const dir = sandbox({
		"tests/zzgroup/a.ts": "export {};\n",
		"lib/b.tsx": "export {};\n",
		"bin/zz.mjs": "export {};\n",
	});
	git(dir, "init", "-q");
	const { status, out } = check(dir, ["--no-base"]);
	assert.equal(status, 1, out);
	const uncovered = out
		.split("\n")
		.filter((line) => line.includes("no lint run covers"))
		.map((line) => line.split(":")[0]);
	assert.deepEqual(uncovered.sort(), ["bin/zz.mjs", "lib/b.tsx", "tests/zzgroup/a.ts"]);
});

test("INV-lint: effect, state and timer hooks are reported as references, not only as calls", () => {
	const source = `import React, * as R from "react";
import { useState as us } from "react";
const run = R.useEffect;
React["useEffect"](() => {});
export async function load() {
	(await import("react")).useLayoutEffect(() => {});
	return run;
}
const s = us;
export function Wide() {
	const a = s(0), b = React["useState"](0), c = us(0), d = us(0), e = s(0);
	return [a, b, c, d, e];
}
const t = setTimeout;
const { setTimeout: w } = window;
globalThis["setTimeout"](() => {}, 1);
setTimeout.call(null, () => {}, 1);
export const o = { schedule: requestAnimationFrame };
scheduler.postTask(() => {}, { delay: 10 });
scheduler.postTask(() => {});
AbortSignal.timeout(10);
export function own(setTimeout) {
	setTimeout(() => {});
}
export type Handle = ReturnType<typeof setTimeout>;
export { t, w };
`;
	assert.deepEqual(
		lint({ "packages/ui/src/sneaky.tsx": source }).map((hit) => hit.replace("packages/ui/src/sneaky.tsx:", "")),
		[
			"3 no-effects",
			"4 no-effects",
			"6 no-effects",
			"6 no-effects",
			"11 max-state",
			"14 no-timers",
			"15 no-timers",
			"16 no-timers",
			"17 no-timers",
			"18 no-timers",
			"19 no-timers",
		].sort(),
	);
});

test("INV-lint: an Oxlint config holds only known keys, so extends cannot pull in an override that turns rules off", () => {
	configFails((config) => {
		config.extends = ["../../tools/x.json"];
	}, /apps\/web\/\.oxlintrc\.json: the key extends is not allowed/);
	configFails((config) => {
		config.overrides.push({ files: ["src/**"], extends: ["x.json"], rules: {} });
	}, /the override for src\/\*\* may not set extends/);
});

test("INV-lint: ESLint configs carry no ignores beyond the expected ones and live only where expected", () => {
	const fails = (files, pattern) => {
		const dir = sandbox(files);
		git(dir, "init", "-q");
		const { status, out } = check(dir, ["--no-base"]);
		assert.equal(status, 1, out);
		assert.match(out, pattern);
	};
	fails(
		{ "apps/web/eslint.config.mjs": 'export default [{ ignores: ["src/features/x/**"] }];\n' },
		/apps\/web\/eslint\.config\.mjs:1: an ESLint ignore outside the expected ones/,
	);
	fails({ "lib/eslint.config.mjs": "export default [];\n" }, /lib\/eslint\.config\.mjs: an ESLint config outside/);
});

test("INV-lint: the lint scripts match their expected values exactly, so no step can be dropped, reordered or made optional", () => {
	for (const lint of [
		`${SCRIPTS.lint} || true`,
		`${SCRIPTS.lint}; true`,
		"pnpm -r --if-present lint && pnpm run lint:repo && pnpm run lint:web && pnpm run lint:tools",
		"pnpm -r --if-present lint && pnpm run lint:web && pnpm run lint:repo",
	]) {
		const dir = sandbox();
		put(dir, "package.json", { scripts: { ...SCRIPTS, lint } });
		git(dir, "init", "-q");
		const { status, out } = check(dir, ["--no-base"]);
		assert.equal(status, 1, out);
		assert.match(out, /package\.json: the lint script differs from scripts\/lint\/lint-scripts\.json/);
	}
	const step = " && node scripts/lint/check-comments.mjs";
	const dir = sandbox();
	put(dir, "scripts/lint/lint-scripts.json", {
		"package.json": { ...SCRIPTS, "lint:repo": SCRIPTS["lint:repo"] + step },
	});
	git(dir, "init", "-q");
	assert.match(check(dir, ["--no-base"]).out, /package\.json: the lint:repo script differs/);
});

test("INV-lint: the base tree is linted at its real path, so path exemptions hold on a symlinked TMPDIR", () => {
	const dir = sandbox({
		"packages/ui/src/a.ts": "// kept\nexport {};\n",
		"apps/web/scripts/render-share-images.mjs": "// exempt bytes\nexport {};\n",
	});
	git(dir, "init", "-q", "-b", "main");
	const base = commitAll(dir, "base");
	put(dir, "scripts/lint/baseline/no-comments/packages-ui.json", { "packages/ui/src/a.ts": 1 });
	commitAll(dir, "baseline");
	const real = realpathSync(mkdtempSync(join(tmpdir(), "lint-tmp-")));
	const linked = `${real}-link`;
	symlinkSync(real, linked);
	temps.push(real, linked);
	assert.match(check(dir, ["--base", base], { TMPDIR: linked }).out, /check-comments: passed/);
	put(dir, "scripts/lint/baseline/no-comments/apps-web.json", { "apps/web/scripts/render-share-images.mjs": 1 });
	assert.match(
		check(dir, ["--base", base], { TMPDIR: linked }).out,
		/no-comments: apps\/web\/scripts\/render-share-images\.mjs is new to the baseline/,
	);
});

test("INV-lint: in the app a caught failure never becomes an empty list, a zero or an ok result", () => {
	const source = `export async function f(read: () => Promise<string[]>) {
	try {
		return { status: "ok", value: await read() };
	} catch {
		return { status: "ok", value: [] } as const;
	}
}
export const g = (read: () => Promise<string[]>) => read().catch(() => []);
export const h = (read: () => Promise<number>) => read().catch(function () { return 0; });
export async function i(read: () => Promise<string[]>) {
	let names: string[] | null = null;
	try {
		names = await read();
	} catch {
		names = [];
	}
	try {
		return await read();
	} catch (e) {
		if (e) return [];
		throw e;
	}
}
export async function j(read: () => Promise<string[]>) {
	try {
		return await read();
	} catch {
		const none: string[] = [];
		return none;
	}
}
export async function k(read: () => Promise<string[]>) {
	try {
		return await read();
	} catch (e) {
		if ((e as { code?: string }).code === "ENOENT") return new Array<string>();
		return e ? [] : [];
	}
}
export const l = (read: () => Promise<string[]>) => read().then((x) => x, () => []);
export const m = (read: () => Promise<{ items: string[] }>) => read().catch(() => ({ items: [] }));
export const n = (read: () => Promise<string[]>) => read().catch(() => new Array<string>());
export async function o(read: () => Promise<string[]>) {
	try {
		return await read();
	} catch (error) {
		if (error instanceof RangeError) return [];
		return { status: "lost" } as const;
	}
}
export const p = (read: () => Promise<string[] | null>) => read().catch(() => null);
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/server.ts": source, "packages/domain/src/x.ts": source }).filter((hit) =>
			hit.endsWith("failure-not-empty"),
		),
		[5, 8, 9, 15, 20, 28, 37, 40, 41, 42]
			.map((line) => `apps/web/src/features/x/server.ts:${line} failure-not-empty`)
			.sort(),
	);
});

test("INV-lint: product code that recognises a caught error by its message text, by comparison or pattern, is reported", () => {
	const source = `export function f(error: unknown, p: Promise<void>) {
	if (error instanceof Error && error.message === "unavailable") return 1;
	try {
		return 2;
	} catch (e) {
		if (["invalid_file"].includes(e.message)) return 3;
	}
	p.catch((err) => err.message.startsWith("stale"));
	const parsed = { message: "x" };
	if (error instanceof Error && /^[a-z_]+$/.test(error.message)) return 4;
	if (error instanceof Error && error.message.match(/stale/)) return 5;
	return /x/.test(parsed.message) && error instanceof Error && error.message;
}
`;
	assert.deepEqual(
		lint({ "packages/domain/src/m.ts": source, "tests/unit/m.test.mts": source }).filter((hit) =>
			hit.endsWith(" no-error-message-match"),
		),
		[
			"packages/domain/src/m.ts:10 no-error-message-match",
			"packages/domain/src/m.ts:11 no-error-message-match",
			"packages/domain/src/m.ts:2 no-error-message-match",
			"packages/domain/src/m.ts:6 no-error-message-match",
			"packages/domain/src/m.ts:8 no-error-message-match",
		],
	);
});

test("INV-lint: a domain module that hand-builds a refusal class, retry or refusal reply is reported; defineRefusals and the listed mechanisms are not, and a listed file that no longer needs its entry is reported too", () => {
	const source = `import { defineRefusals } from "./operations/refusals.ts";
class Refusal extends Error {}
export const Other = class TaskRefused extends Error {};
const RETRY = { stale: "same_request", gone: "never" };
const retries = new Map([["stale", "refresh"]]);
export function reply(code: string, late: boolean) {
	if (late) return { status: "refused" as const, error: { code, retry: "never" } };
	return { status: late ? "ok" : "refused", error: { code, retry: late ? "refresh" : "never" } };
}
const refusals = defineRefusals(schema);
export const { deny, refused, settle } = refusals;
class RenderFailed extends Error {}
export const ok = { status: "ok", retry: refusals, retryAt: "never" };
export { Refusal, RETRY, retries, RenderFailed };
`;
	assert.deepEqual(
		lint({
			"packages/domain/src/m.ts": source,
			"packages/domain/src/operations/refusals.ts": source,
			"packages/domain/src/feedback/index.ts": source,
			"packages/domain/src/dashboard/index.ts": "export const none = 1;\n",
			"packages/evry/src/m.ts": source,
			"apps/web/src/features/x/server.ts": source,
		}).filter((hit) => hit.endsWith("domain-refusals")),
		[
			"packages/domain/src/dashboard/index.ts:1 domain-refusals",
			...[2, 3, 4, 5, 7, 7, 8, 8].map((line) => `packages/domain/src/m.ts:${line} domain-refusals`),
		],
	);
	assert.ok(Object.keys(REFUSAL_MECHANISMS).length <= 10, "REFUSAL_MECHANISMS only shrinks");
});

test("INV-lint: a hand-written sign-in redirect in web code is reported, signIn and other redirects are not", () => {
	const source = `import { redirect as go, notFound } from "next/navigation";
import * as nav from "next/navigation";
import { signIn } from "@/server/sign-in";
const TO = "/signin?returnTo=%2Fhome";
const BASE = "/signin";
let moving = "/signin?returnTo=%2Fx";
export function gate(path: string, out: boolean) {
	if (out) go(\`/signin?returnTo=\${encodeURIComponent(path)}\`);
	if (!path) go("/signin?returnTo=%2Fhome");
	if (path === "/x") go("/signin?returnTo=" + encodeURIComponent(path));
	if (path === "/a") nav.redirect(\`/signin?returnTo=\${path}\`);
	if (path === "/b") go(TO);
	if (path === "/c") go("/signin" + "?returnTo=" + path);
	if (path === "/d") nav.permanentRedirect(\`\${BASE}?returnTo=\${path}\`);
	if (path === "/y") go("/signin");
	if (path === "/z") go("/home");
	if (path === "/m") go(moving);
	if (out) signIn(path);
	notFound();
}
`;
	assert.deepEqual(lint({ "apps/web/src/features/x/routes.tsx": source, "apps/web/src/server/sign-in.ts": source }), [
		"apps/web/src/features/x/routes.tsx:10 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:11 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:12 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:13 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:14 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:8 sign-in-redirect",
		"apps/web/src/features/x/routes.tsx:9 sign-in-redirect",
	]);
});

test("INV-lint: a hand-written organization seat check in web or domain code is reported outside the shared helper, through a destructured kind, a renamed owner or an alias of either, assigned with = or a logical assignment, too, and a same-named parameter in another function is not an owner", () => {
	const source = `import type { RequestActor } from "@everyfield/domain/access";
export function a(authority: RequestActor | null) {
	const context = authority?.actor.context;
	if (!authority || context?.kind !== "seat" || context.owner.kind !== "organization") return null;
	return context.owner;
}
export function b(authority: RequestActor) {
	const context = authority.actor.context;
	if (context.kind != "seat") return [];
	return [1].filter(() => "organization" === context.owner.kind);
}
export function c(authority: RequestActor) {
	const context = authority.actor.context;
	switch (context.kind) {
		case "seat":
			switch (context.owner.kind) {
				case "organization":
					return context.owner;
			}
	}
	return null;
}
export function d(authority: RequestActor) {
	const context = authority.actor.context;
	if (context.kind !== "seat") return null;
	const { owner } = context;
	return owner.kind === "organization" ? owner : null;
}
export function e(authority: RequestActor) {
	const context = authority.actor.context;
	return context.kind === "seat" && context.owner.kind === "plant";
}
export function f(owner: { kind: string }, seat: { kind: string }) {
	return owner.kind === "organization" && seat.kind !== "account";
}
export function g(authority: RequestActor) {
	const { kind, owner } = authority.actor.context;
	if (kind !== "seat") return null;
	return owner.kind === "organization" ? owner : null;
}
export function h(authority: RequestActor) {
	const context = authority.actor.context;
	if (context.kind !== "seat") return null;
	const { owner: home } = context;
	return home.kind === "organization" ? home : null;
}
export function i(authority: RequestActor) {
	const context = authority.actor.context;
	const holder = context.kind === "seat" ? context.owner : null;
	return holder?.kind === "organization";
}
export function j(authority: RequestActor) {
	const { kind: seatKind, owner: { kind: ownerKind } } = authority.actor.context;
	return seatKind === "seat" && ownerKind === "organization";
}
export function k(authority: RequestActor, kind: string) {
	const { owner } = authority.actor.context;
	return kind === "seat" && owner.kind === "plant";
}
export function l(authority: RequestActor) {
	const context = authority.actor.context;
	return context.kind === "seat" && late.kind === "organization";
}
const late = current.owner;
export function m(authority: RequestActor, fallback: Owner) {
	const context = authority.actor.context;
	const either = fallback || context.owner;
	return context.kind === "seat" && either.kind === "organization";
}
export function n(authority: RequestActor, fallback: Owner) {
	const context = authority.actor.context;
	const { owner: defaulted = fallback } = context;
	return context.kind === "seat" && defaulted.kind === "organization";
}
export function o(authority: RequestActor) {
	const context = authority.actor.context;
	const aliasedKind = context.owner.kind;
	return context.kind === "seat" && aliasedKind === "organization";
}
export function p(authority: RequestActor) {
	const context = authority.actor.context;
	const cast = context.owner as Owner;
	const forced = context.owner!;
	const castKind = context.owner.kind as string;
	if (context.kind !== "seat") return null;
	return [cast.kind === "organization", forced.kind === "organization", castKind === "organization"];
}
export function q(authority: RequestActor) {
	const context = authority.actor.context;
	const nestedKind = (context.owner as Owner).kind;
	const { kind: spreadKind } = context.owner as Owner;
	if (context.kind !== "seat") return null;
	return [nestedKind === "organization", spreadKind === "organization", (context.owner as Owner).kind === "organization"];
}
export function r(authority: RequestActor) {
	const picked = authority.actor.context.owner;
	const { kind: pickedKind } = authority.actor.context.owner;
	return [picked, pickedKind];
}
export function s(picked: Owner, pickedKind: string, item: { kind: string }) {
	return item.kind === "seat" && (picked.kind === "organization" || pickedKind === "organization");
}
export function t(authority: RequestActor) {
	const context = authority.actor.context;
	const { owner: o } = context;
	const o2 = o;
	const o3 = o2 as Owner;
	const kind2 = o3.kind;
	const kind3 = kind2;
	const { kind: kind4 } = o2;
	if (context.kind !== "seat") return null;
	return [o2.kind === "organization", o3.kind === "organization", kind3 === "organization", kind4 === "organization"];
}
export function u(authority: RequestActor, fallback: Owner) {
	const context = authority.actor.context;
	const { kind: seatKind, owner: o } = context;
	const seatKind2 = seatKind;
	let o2;
	o2 = fallback ?? o;
	let o3: Owner;
	({ owner: o3 } = context);
	const o4 = seatKind2 ? fallback : o3;
	return seatKind2 === "seat" && [o2.kind === "organization", o3.kind === "organization", o4.kind === "organization"];
}
export function v(authority: RequestActor, o: Owner) {
	const context = authority.actor.context;
	const o2 = o;
	let o3 = o2;
	o3 = o3;
	let label = "the ";
	label += context.owner.kind;
	return context.kind === "seat" && [o2.kind === "organization", o3.kind === "organization", label === "organization"];
}
export function w(authority: RequestActor, item: { kind: string }) {
	const context = authority.actor.context;
	const { owner: o } = context;
	const o2 = o;
	const check = (o2: { kind: string }) => o2.kind === "organization";
	return context.kind === "seat" && o2 && check(item);
}
export function x(authority: RequestActor, fallback: Owner | null) {
	const context = authority.actor.context;
	const { owner: o } = context;
	let o5: Owner;
	if (!fallback) o5 = o;
	else o5 = fallback;
	const o6 = fallback ? fallback : (o as Owner);
	let tag = fallback;
	tag = tag;
	return tag === "seat" && context.kind === "seat" && [o5.kind === "organization", o6.kind === "organization"];
}
export function y(authority: RequestActor, fallback: Owner | null, item: { kind: string }, other: { kind: string }) {
	const context = authority.actor.context;
	const { owner: o } = context;
	let o2 = fallback;
	o2 ??= o;
	let o3 = fallback;
	o3 ||= o;
	let o4 = fallback;
	o4 &&= o;
	const ownerKind = o.kind;
	let k = item.kind;
	k = ownerKind;
	let k2 = o.kind;
	k2 = item.kind;
	let k3 = item.kind;
	k3 ??= ownerKind;
	let k4 = o.kind;
	k4 = context.owner.kind;
	let k5 = item.kind;
	k5 = other.kind;
	if (context.kind !== "seat") return null;
	switch (k) {
		case "organization":
			return null;
	}
	return [
		o2.kind === "organization",
		o3.kind === "organization",
		o4.kind === "organization",
		k === "organization",
		k2 === "organization",
		k3 === "organization",
		k4 === "organization",
		k5 === "organization",
	];
}
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/server.ts": source,
			"packages/domain/src/access/organization-seat.ts": source,
			"packages/domain/src/x/index.ts": source,
			"packages/contracts/src/x/index.ts": source,
		}),
		[
			"apps/web/src/features/x/server.ts:10 organization-seat",
			"apps/web/src/features/x/server.ts:112 organization-seat",
			"apps/web/src/features/x/server.ts:112 organization-seat",
			"apps/web/src/features/x/server.ts:112 organization-seat",
			"apps/web/src/features/x/server.ts:112 organization-seat",
			"apps/web/src/features/x/server.ts:123 organization-seat",
			"apps/web/src/features/x/server.ts:123 organization-seat",
			"apps/web/src/features/x/server.ts:123 organization-seat",
			"apps/web/src/features/x/server.ts:150 organization-seat",
			"apps/web/src/features/x/server.ts:150 organization-seat",
			"apps/web/src/features/x/server.ts:17 organization-seat",
			"apps/web/src/features/x/server.ts:174 organization-seat",
			"apps/web/src/features/x/server.ts:178 organization-seat",
			"apps/web/src/features/x/server.ts:179 organization-seat",
			"apps/web/src/features/x/server.ts:180 organization-seat",
			"apps/web/src/features/x/server.ts:181 organization-seat",
			"apps/web/src/features/x/server.ts:182 organization-seat",
			"apps/web/src/features/x/server.ts:183 organization-seat",
			"apps/web/src/features/x/server.ts:184 organization-seat",
			"apps/web/src/features/x/server.ts:27 organization-seat",
			"apps/web/src/features/x/server.ts:39 organization-seat",
			"apps/web/src/features/x/server.ts:4 organization-seat",
			"apps/web/src/features/x/server.ts:45 organization-seat",
			"apps/web/src/features/x/server.ts:50 organization-seat",
			"apps/web/src/features/x/server.ts:54 organization-seat",
			"apps/web/src/features/x/server.ts:62 organization-seat",
			"apps/web/src/features/x/server.ts:68 organization-seat",
			"apps/web/src/features/x/server.ts:73 organization-seat",
			"apps/web/src/features/x/server.ts:78 organization-seat",
			"apps/web/src/features/x/server.ts:86 organization-seat",
			"apps/web/src/features/x/server.ts:86 organization-seat",
			"apps/web/src/features/x/server.ts:86 organization-seat",
			"apps/web/src/features/x/server.ts:93 organization-seat",
			"apps/web/src/features/x/server.ts:93 organization-seat",
			"apps/web/src/features/x/server.ts:93 organization-seat",
			"packages/domain/src/x/index.ts:10 organization-seat",
			"packages/domain/src/x/index.ts:112 organization-seat",
			"packages/domain/src/x/index.ts:112 organization-seat",
			"packages/domain/src/x/index.ts:112 organization-seat",
			"packages/domain/src/x/index.ts:112 organization-seat",
			"packages/domain/src/x/index.ts:123 organization-seat",
			"packages/domain/src/x/index.ts:123 organization-seat",
			"packages/domain/src/x/index.ts:123 organization-seat",
			"packages/domain/src/x/index.ts:150 organization-seat",
			"packages/domain/src/x/index.ts:150 organization-seat",
			"packages/domain/src/x/index.ts:17 organization-seat",
			"packages/domain/src/x/index.ts:174 organization-seat",
			"packages/domain/src/x/index.ts:178 organization-seat",
			"packages/domain/src/x/index.ts:179 organization-seat",
			"packages/domain/src/x/index.ts:180 organization-seat",
			"packages/domain/src/x/index.ts:181 organization-seat",
			"packages/domain/src/x/index.ts:182 organization-seat",
			"packages/domain/src/x/index.ts:183 organization-seat",
			"packages/domain/src/x/index.ts:184 organization-seat",
			"packages/domain/src/x/index.ts:27 organization-seat",
			"packages/domain/src/x/index.ts:39 organization-seat",
			"packages/domain/src/x/index.ts:4 organization-seat",
			"packages/domain/src/x/index.ts:45 organization-seat",
			"packages/domain/src/x/index.ts:50 organization-seat",
			"packages/domain/src/x/index.ts:54 organization-seat",
			"packages/domain/src/x/index.ts:62 organization-seat",
			"packages/domain/src/x/index.ts:68 organization-seat",
			"packages/domain/src/x/index.ts:73 organization-seat",
			"packages/domain/src/x/index.ts:78 organization-seat",
			"packages/domain/src/x/index.ts:86 organization-seat",
			"packages/domain/src/x/index.ts:86 organization-seat",
			"packages/domain/src/x/index.ts:86 organization-seat",
			"packages/domain/src/x/index.ts:93 organization-seat",
			"packages/domain/src/x/index.ts:93 organization-seat",
			"packages/domain/src/x/index.ts:93 organization-seat",
		],
	);
	assert.deepEqual(lint({ "packages/domain/src/access/organization-seat.ts": "export const seat = 1;\n" }), [
		"packages/domain/src/access/organization-seat.ts:1 organization-seat",
	]);
});

test("INV-lint: a cast to SitePath is reported in any linted file, a typed literal or template is not", () => {
	const source = `import type { SitePath, SitePath as Path } from "@everyfield/contracts/identity";
import type * as identity from "@everyfield/contracts/identity";
type Back = Path | null;
type Many = Back[];
export function paths<T extends SitePath>(raw: string, id: string) {
	const a = raw as SitePath;
	const b = <Path>raw;
	const c = raw as unknown as Back;
	const d = [raw] as Many;
	const e = raw as identity.SitePath;
	const f = raw as import("@everyfield/contracts/identity").SitePath;
	const g = raw as T;
	const h: SitePath = \`/documents/\${id}\`;
	const i = "/wiki" satisfies SitePath;
	const j = raw as string;
	return [a, b, c, d, e, f, g, h, i, j];
}
`;
	const hits = (path) =>
		lint({ [path]: source })
			.filter((hit) => hit.endsWith("site-path-cast"))
			.map((hit) => Number.parseInt(hit.split(":")[1], 10))
			.sort((a, b) => a - b);
	assert.deepEqual(hits("apps/web/src/features/x/server.ts"), [6, 7, 8, 9, 10, 11, 12]);
	assert.deepEqual(hits("packages/contracts/src/identity/x.ts"), [6, 7, 8, 9, 10, 11, 12]);
});

test("INV-lint: a local generic Outcome type is reported unless it specializes the shared Outcome", () => {
	const specialized = `import type { Outcome as Shared } from "@everyfield/contracts/common";
export type Outcome<T> = Shared<T, "access_denied", { reason?: string }>;
`;
	const copy = `export type Outcome<T> = { status: "ok"; value: T } | { status: "lost" };\n`;
	const foreign = `import type { Outcome as Other } from "./other.ts";
export type Outcome<T> = Other<T>;
`;
	const plain = `export type Outcome = "lost" | "passed";\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/types.ts": specialized,
			"apps/web/src/features/x/copy.ts": copy,
			"apps/web/src/features/x/foreign.ts": foreign,
			"apps/web/src/features/x/other.ts": copy.replace("Outcome", "Other"),
			"apps/web/src/features/x/plain.ts": plain,
			"packages/domain/src/m.ts": copy,
			"packages/contracts/src/common/values.ts": copy,
		}).filter((hit) => hit.endsWith(" shared-outcome")),
		[
			"apps/web/src/features/x/copy.ts:1 shared-outcome",
			"apps/web/src/features/x/foreign.ts:2 shared-outcome",
			"packages/domain/src/m.ts:1 shared-outcome",
		],
	);
});

test("INV-lint: a local union of any name with the ok value / refused / lost statuses is reported; other status unions are not", () => {
	const source = `import type { Outcome } from "@everyfield/contracts/common";
export type SignalOutcome<T> = { status: "ok"; value: T } | { status: "refused"; error: string } | { status: "lost" };
type Answer = { status: "ok"; value: number } | ({ status: "refused" } & { code: string }) | { status: "signed_out" | "lost" };
export type Specialized<T> = Outcome<T, "access_denied", { error: string }> | { status: "signed_out" };
type NoLost<T> = { status: "ok"; value: T } | { status: "refused"; code: string };
type NoRefusal = { status: "ok"; value: number } | { status: "denied" | "lost" };
type Polled = { status: "ok"; receipt: number } | { status: "refused" } | { status: "lost" };
type Kind = { kind: "ok"; value: number } | { kind: "refused" } | { kind: "lost" };
type Loose = { status: "ok" | "refused" | "lost"; value: number };
type Swapped = { status: "ok"; receipt: number } | { status: "refused"; value: number } | { status: "lost" };
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/model.ts": source, "packages/domain/src/m.ts": source }).filter((hit) =>
			hit.endsWith("shared-outcome"),
		),
		[
			"apps/web/src/features/x/model.ts:2 shared-outcome",
			"apps/web/src/features/x/model.ts:3 shared-outcome",
			"packages/domain/src/m.ts:2 shared-outcome",
			"packages/domain/src/m.ts:3 shared-outcome",
		],
	);
});

test("INV-lint: an ok value / refused / lost union is reported when its parts are interfaces; an interface without the ok value is not", () => {
	const source = `import type { Lost } from "@everyfield/contracts/common";
interface Ok<T> { status: "ok"; value: T }
export interface No { "status": "refused"; code: string }
interface Gone { status: "lost" }
interface Receipt { status: "ok"; receipt: number }
interface Kind { kind: "ok"; value: number }
export type Load<T> = Ok<T> | No | Gone;
type Shared<T> = Ok<T> | No | Lost;
type Polled = Receipt | No | Gone;
type Kinds = Kind | No | Gone;
async function read(): Promise<Ok<number> | No | Gone> {}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/model.ts": source, "packages/domain/src/m.ts": source }).filter((hit) =>
			hit.endsWith("shared-outcome"),
		),
		["apps/web/src/features/x/model.ts", "packages/domain/src/m.ts"]
			.flatMap((path) => [7, 8, 11].map((line) => `${path}:${line} shared-outcome`))
			.sort(),
	);
});

test("INV-lint: an interface Outcome part is read with every block of its name and the same-file interfaces and aliases it extends", () => {
	const source = `import type { Lost } from "@everyfield/contracts/common";
interface Base { status: "ok" }
interface Ok<T> extends Base { value: T }
interface Valued<T> { value: T }
interface Merged<T> { value: T }
interface Merged<T> { status: "ok" }
type Tagged = { status: "refused" };
interface No extends Tagged { code: string }
interface Deep<T> extends Ok<T>, Valued<T> {}
interface Loop extends Loop2 { status: "ok" }
interface Loop2 extends Loop { receipt: number }
interface Elsewhere extends Imported { status: "ok" }
export type A<T> = Ok<T> | No | Lost;
type B<T> = Merged<T> | No | Lost;
type C<T> = Deep<T> | No | Lost;
type D = Loop | No | Lost;
type E = Elsewhere | No | Lost;
type F<T> = Valued<T> | No | Lost;
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/model.ts": source, "packages/domain/src/m.ts": source }).filter((hit) =>
			hit.endsWith("shared-outcome"),
		),
		["apps/web/src/features/x/model.ts", "packages/domain/src/m.ts"]
			.flatMap((path) => [13, 14, 15].map((line) => `${path}:${line} shared-outcome`))
			.sort(),
	);
});

test("INV-lint: an inline ok value / refused / lost union in any annotation, alias body, generic default or cast, nested in arrays, tuples, intersections or type arguments, is reported through local aliases and the shared Lost under any local name; shared and imported replies are not", () => {
	const source = `import type { Lost as Gone, Outcome } from "@everyfield/contracts/common";
import type { MeetingsReply } from "@everyfield/domain/meetings";
async function read(): Promise<Reply<number> | { status: "lost" }> {}
function take(answer: { status: "ok"; value: number } | { status: "refused" } | Gone) {}
const held: Array<{ status: "ok"; value: number } | { status: "refused" | "lost" }> = [];
type Holder = { answer: Reply<string> | Gone };
export type Load<T> = { status: "ok"; value: T } | { status: "refused" } | Gone;
const shared = (): Promise<Outcome<number> | { status: "deleted" }> => read();
function imported(reply: MeetingsReply<number> | Gone) {}
let noValue: { status: "ok"; receipt: number } | { status: "refused" } | Gone;
const plain: Reply<number> = read();
type Reply<T> = { status: "ok"; value: T } | { status: "refused"; error: { code: string } };
type Self = Self | { status: "lost" };
const arr: (Ok | No | Gone)[] = [];
const frozen: readonly (Ok | No | Gone)[] = [];
async function maybe(): Promise<Ok | No | Gone> | null {}
const pair: [Ok | No | Gone, number] = [read(), 1];
const named: [answer?: Ok | No | Gone] = [];
const extra: (Ok | No | Gone) & { extra: 1 } = read();
type Later = Promise<Ok | No | Gone>;
type Keyed = Record<string, Ok | No | Gone>;
function pick<T = Ok | No | Gone>() {}
type Defaulted<T = Ok | No | Gone> = T;
const cast = read() as Ok | No | Gone;
const checked = read() satisfies Ok | No | Gone;
const old = <Ok | No | Gone>read();
const rest: [...(Ok | No | Gone)[]] = [];
const fine: (Outcome<number> | { status: "deleted" })[] = [];
type Ok = { status: "ok"; value: number };
type No = { status: "refused" };
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/server.ts": source, "packages/domain/src/m.ts": source }).filter((hit) =>
			hit.endsWith("shared-outcome"),
		),
		["apps/web/src/features/x/server.ts", "packages/domain/src/m.ts"]
			.flatMap((path) =>
				[3, 4, 5, 6, 7, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27].map(
					(line) => `${path}:${line} shared-outcome`,
				),
			)
			.sort(),
	);
});

test("INV-lint: a union that writes part of the ok value / refused / lost shape beside a contracts reply, a namespace Lost or under quoted keys and template statuses is reported; a union of contracts replies and the shared Lost alone is not", () => {
	const source = `import type { Lost, Reply as Base } from "@everyfield/contracts/common";
import type * as common from "@everyfield/contracts/common";
import type { MeetingsReply, meetingsError } from "@everyfield/contracts/meetings";
import type * as teams from "@everyfield/contracts/teams";
import type { DomainReply } from "@everyfield/domain/meetings";
type Composed<T> = MeetingsReply<T> | Lost;
type Spaced<T> = teams.TeamsReply<T> | common.Lost;
type Extra<T> = MeetingsReply<T> | Lost | { status: "deleted" };
type Through<T> = Composed<T> | { status: "signed_out" };
type Shared<T> = common.Outcome<T> | { status: "deleted" };
type HandLost<T> = MeetingsReply<T> | { status: "lost" };
type SpacedHand<T> = teams.TeamsReply<T> | { status: "lost" };
type BaseHand<T> = Base<T, string> | { status: "lost" };
type SpacedBase<T> = common.Reply<T, string> | { status: "lost" };
type HandReply<T> = { status: "ok"; value: T } | { status: "refused" } | common.Lost;
type Quoted<T> = { "status": "ok"; ["value"]: T } | { 'status': "refused" } | { "status": "lost" };
type Template<T> = { status: \`ok\`; value: T } | { status: \`refused\` } | { status: \`lost\` };
type Foreign<T> = DomainReply<T> | { status: "lost" };
type NotReply = meetingsError | { status: "refused" } | { status: "lost" };
type OtherSpace<T> = other.MeetingsReply<T> | { status: "lost" };
type Numeric<T> = { status: 1; value: T } | { status: "refused" } | Lost;
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/server.ts": source }).filter((hit) => hit.endsWith("shared-outcome")),
		[11, 12, 13, 14, 15, 16, 17].map((line) => `apps/web/src/features/x/server.ts:${line} shared-outcome`),
	);
});

test("INV-lint: an onConfirm that awaits a call as a statement and never returns a value is reported, inline or through a local function or const; one that returns, awaits in a branch or only awaits a value is not", () => {
	const source = `import { ConfirmDialog } from "@everyfield/ui/controls";
async function named() {
	await handler();
}
const wrapped = async () => {
	await handler();
	close();
};
let later = async () => { await handler(); };
const made = make();
export function A({ handler, x }) {
	return [
		<ConfirmDialog onConfirm={async () => { await handler(); }} />,
		<ConfirmDialog onConfirm={named} />,
		<ConfirmDialog onConfirm={wrapped} />,
		<ConfirmDialog onConfirm={async function () { await handler(); }} />,
		<ConfirmDialog onConfirm={async () => { const run = async () => { return 1; }; await run(); }} />,
		<ConfirmDialog onConfirm={async () => { await handler(); return; }} />,
		<ConfirmDialog onConfirm={() => handler()} />,
		<ConfirmDialog onConfirm={async () => { return await handler(); }} />,
		<ConfirmDialog onConfirm={async () => { const r = await handler(); if (r) return r; }} />,
		<ConfirmDialog onConfirm={async () => { if (x) await handler(); }} />,
		<ConfirmDialog onConfirm={async () => { await prepare(); return handler(); }} />,
		<ConfirmDialog onConfirm={async () => { await handler; }} />,
		<ConfirmDialog onConfirm={later} />,
		<ConfirmDialog onConfirm={made} />,
		<ConfirmDialog onCancel={async () => { await handler(); }} />,
	];
}
`;
	const hits = (path) =>
		lint({ [path]: source })
			.filter((hit) => hit.endsWith(" confirm-keeps-refusal"))
			.map((hit) => Number.parseInt(hit.split(":")[1], 10))
			.sort((a, b) => a - b);
	assert.deepEqual(hits("apps/web/src/features/x/Confirm.tsx"), [3, 6, 13, 16, 17, 18]);
	assert.deepEqual(hits("packages/ui/src/controls/Confirm.tsx"), [3, 6, 13, 16, 17, 18]);
	assert.deepEqual(hits("packages/domain/src/x/Confirm.tsx"), []);
});

test("INV-lint: an onConfirm that settles, voids, guards in try, optionally awaits, awaits into an unread const or never awaits a call is reported; a read const, a guarded void, a sync call, a call after an await or a returned value is not", () => {
	const source = `import { ConfirmDialog } from "@everyfield/ui/controls";
const guarded = async () => {
	try {
		await handler();
	} finally {
		close();
	}
};
const cleaned = async () => {
	try {
		close();
	} finally {
		await handler?.();
	}
};
const idle = async () => {
	setBusy(true);
	handler();
};
export function A({ handler, x }) {
	return [
		<ConfirmDialog onConfirm={() => { handler().then(close); }} />,
		<ConfirmDialog onConfirm={() => { handler?.().catch(close); }} />,
		<ConfirmDialog onConfirm={guarded} />,
		<ConfirmDialog onConfirm={cleaned} />,
		<ConfirmDialog onConfirm={async () => { await handler?.(); }} />,
		<ConfirmDialog onConfirm={async () => { const r = await handler(); }} />,
		<ConfirmDialog onConfirm={() => void handler()} />,
		<ConfirmDialog onConfirm={() => { void handler?.(); }} />,
		<ConfirmDialog onConfirm={async () => { handler(); }} />,
		<ConfirmDialog onConfirm={async () => { const { status } = await handler(); }} />,
		<ConfirmDialog onConfirm={idle} />,
		<ConfirmDialog onConfirm={async () => { const r = await handler(); show(r); }} />,
		<ConfirmDialog onConfirm={async () => { const r = await handler; }} />,
		<ConfirmDialog onConfirm={() => void (x && handler())} />,
		<ConfirmDialog onConfirm={() => { handler(); }} />,
		<ConfirmDialog onConfirm={async () => { show(await prepare()); handler(); }} />,
		<ConfirmDialog onConfirm={async () => { try { close(); } catch { await handler(); } }} />,
		<ConfirmDialog onConfirm={() => handler().then(close)} />,
		<ConfirmDialog onConfirm={() => { store.getState().actions.discard(); }} />,
		<ConfirmDialog onConfirm={() => !handler()} />,
	];
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Confirm.tsx": source })
			.filter((hit) => hit.endsWith(" confirm-keeps-refusal"))
			.map((hit) => Number.parseInt(hit.split(":")[1], 10))
			.sort((a, b) => a - b),
		[4, 13, 18, 22, 23, 26, 27, 28, 29, 30, 31],
	);
});

test("INV-lint: an onConfirm reads a plain nested block like its body, and a never-awaiting async handler is reported at its last call that is not the setter of a same-file useState", () => {
	const source = `import React, { useState } from "react";
const setLater = (value) => value;
export function A({ handler, setOpen }) {
	const [busy, setBusy] = useState(false);
	const [count, setCount] = React.useState(0);
	const [setFirst] = useState(null);
	const { setX } = useStore();
	const [, setMemo] = useMemo(() => [], []);
	const [, setPair] = pair;
	const [open, toggle] = useState(false);
	return [
		<ConfirmDialog onConfirm={async () => { { await handler(); } }} />,
		<ConfirmDialog onConfirm={async () => { { { handler().then(close); } } }} />,
		<ConfirmDialog onConfirm={async () => { handler(); setBusy(true); }} />,
		<ConfirmDialog onConfirm={async () => { setOpen(false); }} />,
		<ConfirmDialog onConfirm={async () => { setLater(1); }} />,
		<ConfirmDialog onConfirm={async () => { setFirst(1); }} />,
		<ConfirmDialog onConfirm={async () => { setX(1); }} />,
		<ConfirmDialog onConfirm={async () => { setMemo(1); }} />,
		<ConfirmDialog onConfirm={async () => { setBusy(true); }} />,
		<ConfirmDialog onConfirm={async () => { bump(count); setCount(0); }} />,
		<ConfirmDialog onConfirm={async () => { { setBusy(true); } }} />,
		<ConfirmDialog onConfirm={async () => { { if (busy) await handler(); } }} />,
		<ConfirmDialog onConfirm={async () => { { await handler(); } return handler(); }} />,
		<ConfirmDialog onConfirm={async () => { setCount(1); }} />,
		<ConfirmDialog onConfirm={async () => { setPair(1); }} />,
		<ConfirmDialog onConfirm={async () => { toggle(!open); }} />,
		<ConfirmDialog onConfirm={async () => { handler?.(); }} />,
		<ConfirmDialog onConfirm={async () => { setBusy?.(true); }} />,
	];
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Confirm.tsx": source })
			.filter((hit) => hit.endsWith(" confirm-keeps-refusal"))
			.map((hit) => Number.parseInt(hit.split(":")[1], 10))
			.sort((a, b) => a - b),
		[12, 13, 14, 15, 16, 17, 18, 19, 21, 26, 28],
	);
});

test("INV-lint: a context value built during render is reported through aliases, casts, conditionals and outer bindings; every context and alias of one is a const named *Context; stable values are not", () => {
	const source = `import React, { createContext, useCallback, useMemo } from "react";
type T = { theme: string };
const ThemeContext = createContext<object | null>(null);
const Store = { Provider: ThemeContext };
export function A({ theme, on, children }: { theme: string; on: boolean; children: unknown }) {
	const stable = useMemo(() => ({ theme }), [theme]);
	const change = useCallback(() => theme, [theme]);
	const alias = { theme };
	const twice = alias;
	const pick = on ? stable : null;
	return (
		<>
			<ThemeContext value={{ theme }}>{children}</ThemeContext>
			<Store.Provider value={[theme]}>{children}</Store.Provider>
			<ThemeContext value={() => theme}>{children}</ThemeContext>
			<ThemeContext value={twice}>{children}</ThemeContext>
			<ThemeContext value={{ theme } as T}>{children}</ThemeContext>
			<ThemeContext value={on ? { theme } : null}>{children}</ThemeContext>
			<ThemeContext value={(on && [theme]) || null}>{children}</ThemeContext>
			<ThemeContext value={stable}>{children}</ThemeContext>
			<ThemeContext value={change}>{children}</ThemeContext>
			<ThemeContext value={pick}>{children}</ThemeContext>
			<Store.Provider value={theme}>{children}</Store.Provider>
		</>
	);
}
export function B({ children, ...rest }: { children: unknown; a: string }) {
	return <ThemeContext value={rest}>{children}</ThemeContext>;
}
export const Seat = createContext(null);
export const Flag = React.createContext(false);
export const SeatContext = createContext(null);
const Settled = { theme: "fixed" };
export function C({ items, theme, children }: { items: string[]; theme: string; children: unknown }) {
	const outer = { theme };
	const kept = useMemo(() => ({ theme }), [theme]);
	return items.map((item) => (
		<ThemeContext key={item} value={outer}>
			<ThemeContext value={kept}>{children}</ThemeContext>
			<ThemeContext value={Settled}>{children}</ThemeContext>
			{[item].map((outer) => <ThemeContext key={outer} value={outer}>{children}</ThemeContext>)}
		</ThemeContext>
	));
}
const Alias = ThemeContext;
const AliasContext = ThemeContext as typeof ThemeContext;
export default createContext(null);
export const contexts = { Ctx: createContext(null) };
export const CastContext = createContext(null) as object;
`;
	assert.deepEqual(lint({ "packages/ui/src/x.tsx": source }), [
		"packages/ui/src/x.tsx:13 stable-context-value",
		"packages/ui/src/x.tsx:14 stable-context-value",
		"packages/ui/src/x.tsx:15 stable-context-value",
		"packages/ui/src/x.tsx:16 stable-context-value",
		"packages/ui/src/x.tsx:17 stable-context-value",
		"packages/ui/src/x.tsx:18 stable-context-value",
		"packages/ui/src/x.tsx:19 stable-context-value",
		"packages/ui/src/x.tsx:28 stable-context-value",
		"packages/ui/src/x.tsx:30 stable-context-value",
		"packages/ui/src/x.tsx:31 stable-context-value",
		"packages/ui/src/x.tsx:38 stable-context-value",
		"packages/ui/src/x.tsx:45 stable-context-value",
		"packages/ui/src/x.tsx:47 stable-context-value",
		"packages/ui/src/x.tsx:48 stable-context-value",
	]);
});

test("INV-lint: comments inside SQL templates and query strings are reported, a listed marker is not", () => {
	const source = `import { sql as q } from "drizzle-orm";
export const sql = (s: TemplateStringsArray, ...v: unknown[]) => [s, v];
export const a = sql\`SELECT 1 -- why
 FROM x WHERE y = '-- not' /* also */\`;
export const b = q\`SELECT \${1} -- aliased\`;
export const run = (client: { query(text: string): void }) => {
	client.query("BEGIN /* evf:retry */");
	client.query(\`SELECT 2 -- in a query\`);
	client.query("SELECT '/* text */'");
};
`;
	assert.deepEqual(lint({ "packages/domain/src/q.ts": source }), [
		"packages/domain/src/q.ts:3 no-sql-comments",
		"packages/domain/src/q.ts:4 no-sql-comments",
		"packages/domain/src/q.ts:5 no-sql-comments",
		"packages/domain/src/q.ts:8 no-sql-comments",
	]);
});

test("INV-lint: an insert into a single-writer table is reported outside its owning module, in SQL text or through the query builder", () => {
	const source = `import { sql } from "drizzle-orm";
export const a = sql\`INSERT INTO phase_transition(plant_id) VALUES (1)\`;
export const b = (db, t) => db.insert(t.phase_transition).values({});
export const c = sql\`insert into "public"."phase_transition" (plant_id) select 1\`;
export const d = sql\`SELECT kind FROM phase_transition\`;
export const e = sql\`UPDATE phase_transition SET reason = 'yes'\`;
`;
	const named = `import { phase_transition, plant } from "@everyfield/db/schema";
import * as t from "@everyfield/db/schema";
export const f = (db) => db.insert(phase_transition).values({});
const pt = t.phase_transition;
const { phase_transition: other } = t;
export const g = (db) => [db.insert(pt).values({}), db.insert(other).values({}), db.insert(plant).values({})];
`;
	assert.deepEqual(
		lint({
			"packages/domain/src/tasks/x.ts": source,
			"packages/domain/src/phases/x.ts": source,
			"packages/domain/src/tasks/named.ts": named,
			"packages/domain/src/phases/named.ts": named,
		}).filter((hit) => hit.endsWith("table-writers")),
		[
			"packages/domain/src/tasks/named.ts:3 table-writers",
			"packages/domain/src/tasks/named.ts:6 table-writers",
			"packages/domain/src/tasks/named.ts:6 table-writers",
			"packages/domain/src/tasks/x.ts:2 table-writers",
			"packages/domain/src/tasks/x.ts:3 table-writers",
			"packages/domain/src/tasks/x.ts:4 table-writers",
		],
	);
});

test("INV-lint: an object schema in packages/contracts or packages/evry is a z.strictObject with no strip, passthrough, loose or catchall, called, bound, aliased (the namespace too), destructured or re-exported (export * included), unless LOOSE_CONTRACTS lists it with a reason, and a listed schema that turns strict is reported", () => {
	const loose = `import { z } from "zod";
import * as zz from "zod/v4";
import { object as plain } from "zod";
export const a = z.object({ id: z.string() });
export const b = z
	.object({ id: z.string() })
	.strip();
export const c = zz.looseObject({ id: z.string() });
export const d = plain({ id: z.string() });
export const e = z.strictObject({ id: z.string(), item: z.strictObject({}) });
export const f = z.strictObject({}).strip();
export const g = z.strictObject({}).passthrough();
export const h = z.strictObject({}).loose();
export const i = z.strictObject({}).catchall(z.unknown());
export const j = z.strictObject({}).strip.bind(z.strictObject({}))();
const { object: o, strictObject } = z;
export const k = o({});
const aliased = z.object;
export const l = aliased({});
export { looseObject } from "zod";
export const m = strictObject({ id: z.string() });
const { looseObject: viaCast } = z as typeof z;
const y = z;
export const n = y.object({});
const w = y as typeof z;
export const o2 = w.strictObject({ id: y.string() });
export * from "zod";
export * as zod from "zod/v4";
const other = { object: (shape) => shape };
const q = other;
export const p = q.object({});
export * from "./more";
`;
	const reported = (files) => lint(files).filter((hit) => hit.endsWith(" strict-contracts"));
	const hits = [11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 27, 28, 4, 5, 5, 8, 9];
	assert.deepEqual(
		reported({
			"packages/contracts/src/x/index.ts": loose,
			"packages/evry/src/adapters/x/commands/index.ts": loose,
			"packages/domain/src/x.ts": loose,
		}),
		["packages/contracts/src/x/index.ts", "packages/evry/src/adapters/x/commands/index.ts"].flatMap((path) =>
			hits.map((line) => `${path}:${line} strict-contracts`),
		),
	);
	const listed = Object.values(LOOSE_CONTRACTS);
	assert.ok(
		listed.length <= 1 && listed.reduce((n, names) => n + Object.keys(names).length, 0) <= 1,
		"LOOSE_CONTRACTS only shrinks",
	);
	const [path, names] = Object.entries(LOOSE_CONTRACTS)[0];
	const [name] = Object.keys(names);
	assert.deepEqual(reported({ [path]: `import { z } from "zod";\nexport const ${name} = z.object({});\n` }), []);
	assert.deepEqual(reported({ [path]: `import { z } from "zod";\nexport const ${name} = z.strictObject({});\n` }), [
		`${path}:1 strict-contracts`,
	]);
	assert.deepEqual(
		reported({
			[path]: `import { z } from "zod";\nexport const ${name} = z.object({});\nexport const other = z.object({});\n`,
		}),
		[`${path}:3 strict-contracts`],
	);
});

test("INV-lint: only the job queue inserts job rows, through SQL text, an interpolated or raw table, MERGE, a wrapped or returned table or a re-export", () => {
	const insert = `import { sql } from "drizzle-orm";
export const a = sql\`INSERT INTO job (tenant_id) SELECT 1\`;
export const b = (db, t) => db.insert(t.job).values({});
export const c = sql\`INSERT INTO job_link (id) SELECT 1\`;
`;
	const reported = (files) => lint(files).filter((hit) => hit.endsWith(" table-writers"));
	assert.deepEqual(
		reported({
			"packages/domain/src/tasks/x.ts": insert,
			"packages/evry/src/x.ts": insert,
			"packages/domain/src/jobs/queue.ts": insert,
		}),
		[
			"packages/domain/src/tasks/x.ts:2 table-writers",
			"packages/domain/src/tasks/x.ts:3 table-writers",
			"packages/evry/src/x.ts:2 table-writers",
			"packages/evry/src/x.ts:3 table-writers",
		],
	);
	const forms = `import { sql } from "drizzle-orm";
import * as tables from "@everyfield/db/tables";
export const a = sql\`INSERT INTO \${tables.job} (tenant_id) SELECT 1\`;
export const b = sql\`insert into public.\${sql.raw("job")} (tenant_id) SELECT 1\`;
export const c = (db) => db.insert(tables.job as any).values({});
export const d = (db) => db.insert(tables.job!).values({});
const pick = () => tables.job;
export const e = (db) => db.insert(pick()).values({});
export const f = sql\`MERGE INTO job j USING x ON false WHEN NOT MATCHED THEN INSERT (tenant_id) VALUES (1)\`;
export { job as jobTable } from "@everyfield/db/tables";
export const g = sql\`SELECT id FROM \${tables.job} WHERE \${sql.raw("job")}.id IS NULL\`;
export const h = (db) => db.insert(later()).values({});
function later() {
	return tables.job;
}
`;
	assert.deepEqual(
		reported({ "packages/domain/src/tasks/forms.ts": forms, "packages/domain/src/jobs/queue.ts": forms }),
		[3, 4, 5, 6, 8, 9, 10, 12].map((line) => `packages/domain/src/tasks/forms.ts:${line} table-writers`).sort(),
	);
});

test("INV-lint: a React namespace alias, a class lifecycle method and a ref callback that never uses its node are effects", () => {
	const source = `import * as React from "react";
import { Component, useCallback } from "react";
const R = React;
R.useEffect(() => {});
export class Old extends Component {
	componentDidMount() {}
	componentDidUpdate = () => {};
	componentWillUnmount() {}
	componentDidCatch() {}
	render() {
		return null;
	}
}
export function Panel({ start, keep }) {
	const mount = useCallback(() => start(), [start]);
	const sized = (node) => keep(node);
	return (
		<div>
			<span ref={() => start()} />
			<span ref={(node) => { if (node) start(); }} />
			<span ref={(node) => (node ? start() : undefined)} />
			<span ref={mount} />
			<span ref={(node) => node?.focus()} />
			<span ref={sized} />
			<span ref={useCallback((node) => keep(node), [keep])} />
			<span ref={(node) => { if (node !== null) start(); }} />
			<span ref={React.useCallback(() => start(), [start])} />
			<span ref={attach} />
			<span ref={React.useCallback((node) => keep(node), [keep])} />
			<span ref={(node) => { if (node !== null) node.focus(); }} />
		</div>
	);
}
function attach(node) {
	if (undefined != node) report("attached");
}
`;
	const hits = lint({ "apps/web/src/features/x/Old.tsx": source }).filter((hit) => hit.endsWith(" no-effects"));
	assert.deepEqual(hits, [
		"apps/web/src/features/x/Old.tsx:19 no-effects",
		"apps/web/src/features/x/Old.tsx:20 no-effects",
		"apps/web/src/features/x/Old.tsx:21 no-effects",
		"apps/web/src/features/x/Old.tsx:22 no-effects",
		"apps/web/src/features/x/Old.tsx:26 no-effects",
		"apps/web/src/features/x/Old.tsx:27 no-effects",
		"apps/web/src/features/x/Old.tsx:28 no-effects",
		"apps/web/src/features/x/Old.tsx:4 no-effects",
		"apps/web/src/features/x/Old.tsx:6 no-effects",
		"apps/web/src/features/x/Old.tsx:7 no-effects",
		"apps/web/src/features/x/Old.tsx:8 no-effects",
	]);
});

test("INV-lint: a timer on any window, motion's frame loop and an await of a value already there are timers", () => {
	const source = `import { frame, useAnimationFrame as useLoop, delay, cancelFrame } from "motion/react";
export async function run(node, input) {
	node.ownerDocument.defaultView.requestAnimationFrame(() => {});
	const view = window;
	view.setTimeout(() => {}, 1);
	const { setTimeout: later } = view;
	frame.update(() => {}, true);
	frame.render(() => {});
	delay(() => {}, 10);
	await null;
	await undefined;
	await Promise.resolve();
	Promise.resolve().then(() => {});
	await scheduler.yield();
	await Promise.resolve(input);
	await input;
	cancelFrame(run);
	return [later, useLoop];
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/loop.ts": source }).map((hit) =>
			hit.replace("apps/web/src/features/x/loop.ts:", ""),
		),
		[
			"3 no-timers",
			"5 no-timers",
			"6 no-timers",
			"7 no-timers",
			"8 no-timers",
			"9 no-timers",
			"10 no-timers",
			"11 no-timers",
			"12 no-timers",
			"13 no-timers",
			"14 no-timers",
			"18 no-timers",
		].sort(),
	);
});

test("INV-lint: media query listeners, page observers and observers made at module load are global listeners, in packages/ui too", () => {
	const source = `const pages = new MutationObserver(() => {});
export function watch(node, run) {
	window.matchMedia("(min-width: 1px)").addEventListener("change", run);
	const query = matchMedia("(prefers-reduced-motion: reduce)");
	query.onchange = run;
	pages.observe(document.body, { childList: true });
	new ResizeObserver(run).observe(node.ownerDocument.documentElement);
	const own = new ResizeObserver(run);
	own.observe(node);
	own.observe(node.contentDocument.documentElement);
	return own;
}
`;
	const hits = lint({ "apps/web/src/features/x/watch.ts": source, "packages/ui/src/foundations/watch.ts": source });
	assert.deepEqual(
		hits,
		["apps/web/src/features/x/watch.ts", "packages/ui/src/foundations/watch.ts"]
			.flatMap((path) => [1, 3, 5, 6, 7].map((line) => `${path}:${line} no-global-listeners`))
			.sort(),
	);
});

test("INV-lint: a write to module state while rendering is reported, directly, through a module function or in a render-time initializer", () => {
	const source = `import { useMemo, useState } from "react";
import { unread } from "./reads.ts";
const shown = new Set();
let renders = 0;
const cache = { last: null };
function firstShow(id) {
	if (shown.has(id)) return false;
	shown.add(id);
	return true;
}
const markShown = (id) => firstShow(id);
export function Card({ id, count }) {
	renders++;
	cache.last = id;
	const [fresh] = useState(() => markShown(id));
	useState(() => unread.seed(count));
	const sorted = useMemo(() => [...shown].sort(), []);
	const onClick = () => {
		shown.delete(id);
		renders = 0;
	};
	return <button onClick={onClick}>{String(fresh) + sorted.length}</button>;
}
export function useCount() {
	const local = new Set();
	local.add(1);
	return firstShow(0);
}
markShown("boot");
function seedAll(ids) {
	ids.forEach((id) => shown.add(id));
}
export function List({ ids }) {
	ids.map((id) => [id]).forEach(([id]) => shown.add(id));
	useState(() => seedAll(ids));
	return <button onClick={() => ids.forEach((id) => shown.delete(id))}>{ids.length}</button>;
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Card.tsx": source, "packages/ui/src/Card.tsx": source }),
		[
			...["apps/web/src/features/x/Card.tsx", "packages/ui/src/Card.tsx"].flatMap((path) =>
				[13, 14, 15, 16, 27, 34, 35].map((line) => `${path}:${line} no-render-writes`),
			),
		].sort(),
	);
});

test("INV-lint: a module write that runs only later, in a handler, a subscription or a route handler, is not a render write", () => {
	const later = `import { useSyncExternalStore } from "react";
const listeners = new Set();
let value = 0;
function subscribe(cb) {
	listeners.add(cb);
	return () => listeners.delete(cb);
}
function useBump() {
	return () => {
		value++;
	};
}
function makeBump() {
	return () => listeners.clear();
}
function useValue() {
	return useSyncExternalStore((cb) => subscribe(cb), () => value);
}
export function Counter() {
	const bump = useBump();
	const reset = makeBump();
	const shown = useValue();
	return <button onClick={() => (bump(), reset())}>{shown}</button>;
}
`;
	const route = `const hits = new Map();
export async function POST() {
	hits.set("a", 1);
	return new Response(null);
}
export function Report() {
	hits.clear();
	return null;
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Counter.tsx": later, "apps/web/src/app/api/x/route.ts": route }).filter((hit) =>
			hit.endsWith("no-render-writes"),
		),
		[],
	);
});

test("INV-lint: a store read with getState() while rendering is reported, also through a destructured, defaulted, assigned, bound or passed getState; a read in a handler, a callback, a subscription snapshot or of the store's actions is not, and a same-named binding elsewhere is not an alias", () => {
	const source = `import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { useStore } from "@/components/store";
export function Card({ store, ids }) {
	const count = store.getState().count;
	const [first] = useState(() => store.getState().first);
	const sorted = useMemo(() => store.getState().items.slice(), [store]);
	const rows = ids.map((id) => store.getState().rows[id]);
	const { actions } = store.getState();
	const save = store.getState().actions.save;
	const shown = useSyncExternalStore(store.subscribe, () => store.getState().shown);
	const picked = useStore(store, (s) => s.picked);
	const hold = useCallback(() => store.getState().actions.hold(), [store]);
	const latest = () => store.getState().count;
	return (
		<button key={store.getState().id} onClick={() => save(store.getState().draft)} onBlur={hold}>
			{String(count) + first + sorted + rows + actions + shown + picked + latest}
		</button>
	);
}
export function useDraft(store) {
	return store.getState().draft;
}
export function draftOf(store) {
	return store.getState().draft;
}
export function Aliased({ store }) {
	const { getState } = store;
	const read = store.getState;
	const onClick = () => read().count;
	return <button onClick={onClick}>{getState().count + read().count}</button>;
}
export function Bound({ store, getState: given }) {
	const bound = store.getState.bind(store);
	let later;
	later = store.getState;
	const { getState: fallback = null } = store;
	const onClick = () => bound().count + later().count;
	const a = store.getState.bind(store)().a;
	const b = bound().b;
	const c = later().c;
	const d = fallback().d;
	const e = given().e;
	const f = store.getState.call(store).f;
	return <button onClick={onClick}>{a + b + c + d + e + f}</button>;
}
export function Handler({ store }) {
	const pick = store.getState;
	return <button onClick={() => pick().count}>Go</button>;
}
export function Unrelated({ pick }) {
	return <p>{pick()}</p>;
}
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/x/Card.tsx": source, "packages/ui/src/Card.tsx": source }).filter((hit) =>
			hit.endsWith("no-render-get-state"),
		),
		["apps/web/src/features/x/Card.tsx", "packages/ui/src/Card.tsx"]
			.flatMap((path) =>
				[4, 5, 6, 7, 15, 21, 30, 30, 38, 39, 40, 41, 42, 43].map((line) => `${path}:${line} no-render-get-state`),
			)
			.sort(),
	);
});

test("INV-lint: only an overlay's lazy entry imports it, so no static chain from a product page reaches it; the parts its sections share import freely", () => {
	const settings = "apps/web/src/features/settings";
	const files = {
		[`${settings}/LazySettingsDialog.tsx`]:
			'import type { SettingsDialogProps } from "./SettingsDialog";\nexport const load = () => import("./SettingsDialog");\nexport type P = SettingsDialogProps;\n',
		[`${settings}/sections/ChurchSection.tsx`]:
			'import { SectionBody } from "../SettingsDialog";\nimport { SaveFooter } from "../SectionParts";\nexport const parts = [SectionBody, SaveFooter];\n',
		[`${settings}/brand/BrandSection.tsx`]:
			'import { SectionBody } from "../SettingsDialog";\nexport const parts = [SectionBody];\n',
		[`${settings}/preview/SettingsPreview.tsx`]:
			'import { SettingsDialog } from "../SettingsDialog";\nimport { LazySettingsDialog } from "../LazySettingsDialog";\nexport const dialogs = [SettingsDialog, LazySettingsDialog];\n',
		"apps/web/src/features/evry/conversation/panel.tsx":
			'import { SettingsDialog } from "../../settings/SettingsDialog";\nexport const load = () => import("./EvryPanel.tsx");\nexport const dialog = SettingsDialog;\n',
		"apps/web/src/features/shell/Frame.tsx":
			'import { ChurchSection } from "../settings/sections/ChurchSection";\nexport const section = ChurchSection;\n',
	};
	assert.deepEqual(lintIn(sandbox(files), Object.keys(files), /^eslint\((no-restricted-imports)\)$/), [
		"apps/web/src/features/evry/conversation/panel.tsx:1 no-restricted-imports",
		`${settings}/brand/BrandSection.tsx:1 no-restricted-imports`,
		`${settings}/preview/SettingsPreview.tsx:1 no-restricted-imports`,
		`${settings}/sections/ChurchSection.tsx:1 no-restricted-imports`,
	]);
});

test("INV-lint: a page, a layout or a GET route handler that imports a server action module is reported, a route that also writes is not", () => {
	const actions = `"use server";\nexport async function save() {}\n`;
	const reads = `export async function load() {}\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": actions,
			"apps/web/src/features/x/reads.ts": reads,
			"apps/web/src/app/x/page.tsx": `export { save as default } from "@/features/x/actions";\n`,
			"apps/web/src/app/x/layout.tsx": `export { load as default } from "@/features/x/reads";\n`,
			"apps/web/src/app/x/read/route.ts": `export { save as GET } from "../../../features/x/actions";\n`,
			"apps/web/src/app/x/write/route.ts": `export { save as GET, save as POST } from "@/features/x/actions";\n`,
		}).filter((hit) => hit.endsWith("route-reads")),
		["apps/web/src/app/x/page.tsx:1 route-reads", "apps/web/src/app/x/read/route.ts:1 route-reads"],
	);
});

test("INV-lint: a runtime or dynamic segment export that repeats Next's default is reported, one that changes behavior is not", () => {
	const get = `export async function GET() {\n\treturn new Response("ok");\n}\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/app/(product)/x/page.tsx": `export const dynamic = "force-dynamic";\nexport default function Page() {\n\treturn null;\n}\n`,
			"apps/web/src/app/(product)/x/[id]/route.ts": `export const runtime = "nodejs";\nexport const dynamic = "force-dynamic";\n${get}`,
			"apps/web/src/app/api/x/route.ts": `export const dynamic = "force-dynamic";\n${get}export const POST = GET;\n`,
			"apps/web/src/app/api/auto/route.ts": `export const dynamic = "auto";\n${get}`,
			"apps/web/src/app/api/fixed/route.ts": `export const dynamic = "force-dynamic";\nexport const maxDuration = 60;\n${get}`,
			"apps/web/src/app/api/static/route.ts": `export const dynamic = "force-static";\n${get}`,
			"apps/web/src/app/(marketing)/y/page.tsx": `export const dynamic = "force-dynamic";\nexport default function Page() {\n\treturn null;\n}\n`,
		}).filter((hit) => hit.endsWith("route-segment-defaults")),
		[
			"apps/web/src/app/(product)/x/[id]/route.ts:1 route-segment-defaults",
			"apps/web/src/app/(product)/x/[id]/route.ts:2 route-segment-defaults",
			"apps/web/src/app/(product)/x/page.tsx:1 route-segment-defaults",
			"apps/web/src/app/api/auto/route.ts:1 route-segment-defaults",
			"apps/web/src/app/api/x/route.ts:1 route-segment-defaults",
		],
	);
});

test("INV-lint: a route module or server-only module that calls a server action is reported, one that passes it on or a client store that calls it is not", () => {
	const actions = `"use server";\nexport async function read() {}\nexport async function save() {}\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": actions,
			"apps/web/src/features/x/routes.tsx": `import { read, save } from "./actions";\nexport async function Page() {\n\tawait read();\n\treturn save;\n}\n`,
			"apps/web/src/features/x/server.ts": `import "server-only";\nimport * as A from "./actions";\nexport const load = () => A.read();\n`,
			"apps/web/src/features/x/store.ts": `import { read } from "./actions";\nexport const load = () => read();\n`,
		}).filter((hit) => hit.endsWith("render-reads")),
		["apps/web/src/features/x/routes.tsx:3 render-reads", "apps/web/src/features/x/server.ts:3 render-reads"],
	);
});

test("INV-lint: a read exported from a server action module, under its own name or renamed, or declared as an inline server action is reported, a write or a server-only read is not", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": `"use server";\nexport async function readThing() {}\nexport const listThings = async () => [];\nexport async function saveThing() {}\nexport async function reader() {}\nasync function loadInner() {}\nexport { loadInner as loadAlias };\nexport const { findOne, saveOne } = { findOne: async () => 1, saveOne: async () => 2 };\n`,
			"apps/web/src/features/x/default.ts": `"use server";\nexport default async function readDefault() {}\n`,
			"apps/web/src/features/x/hidden.ts": `"use server";\nasync function readHidden() {}\nasync function reloadRow() {}\nexport { readHidden as default, reloadRow as saveRow };\nexport async function downloadFile() {}\n`,
			"apps/web/src/features/x/all.ts": `"use server";\nexport * from "./reads.ts";\n`,
			"apps/web/src/features/x/reads.ts": `export async function readFromAll() {}\n`,
			"apps/web/src/features/x/Card.tsx": `export function Card() {\n\tasync function readInline() {\n\t\t"use server";\n\t}\n\tasync function saveInline() {\n\t\t"use server";\n\t}\n\treturn [readInline, saveInline];\n}\n`,
			"apps/web/src/features/x/server.ts": `import "server-only";\nexport async function readThing() {}\n`,
		}).filter((hit) => hit.endsWith("no-read-actions")),
		[
			"apps/web/src/features/x/Card.tsx:2 no-read-actions",
			"apps/web/src/features/x/actions.ts:2 no-read-actions",
			"apps/web/src/features/x/actions.ts:3 no-read-actions",
			"apps/web/src/features/x/actions.ts:7 no-read-actions",
			"apps/web/src/features/x/actions.ts:8 no-read-actions",
			"apps/web/src/features/x/all.ts:2 no-read-actions",
			"apps/web/src/features/x/default.ts:2 no-read-actions",
			"apps/web/src/features/x/hidden.ts:4 no-read-actions",
			"apps/web/src/features/x/hidden.ts:4 no-read-actions",
			"apps/web/src/features/x/hidden.ts:5 no-read-actions",
		],
	);
});

test("INV-lint: a resolve read action is reported unless SELECTION_READS names it for its file, and a named read that is gone is reported", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/communication/actions.ts": `"use server";\nexport async function resolveAudience() {}\nexport async function resolveOther() {}\n`,
			"apps/web/src/features/teams/training/actions.ts": `"use server";\nexport async function saveRoster() {}\n`,
			"apps/web/src/features/x/actions.ts": `"use server";\nexport async function previewRoster() {}\n`,
		}).filter((hit) => hit.endsWith("no-read-actions")),
		[
			"apps/web/src/features/communication/actions.ts:3 no-read-actions",
			"apps/web/src/features/teams/training/actions.ts:1 no-read-actions",
			"apps/web/src/features/x/actions.ts:2 no-read-actions",
		],
	);
});

test("INV-lint: a server action parameter typed as a trusted shape is reported, also wrapped in a call or re-exported, unknown, primitives, FormData and their unions are not", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": `"use server";\ntype Input = { id: string };\nexport async function save(input: Input) {}\nexport async function mode(kind: "a" | "b") {}\nexport async function list(ids: string[]) {}\nexport const arrow = async ({ id }: { id: string }) => id;\nasync function hidden(input: Input) {}\nexport { hidden as renamed };\nexport async function fine(a: unknown, b: string, c: number | null, d?: boolean, e: FormData = new FormData(), f = "now") {}\nasync function local(input: Input) {}\n`,
			"apps/web/src/features/x/Card.tsx": `export function Card() {\n\tasync function inline(input: { id: string }) {\n\t\t"use server";\n\t}\n\treturn inline;\n}\n`,
			"apps/web/src/features/x/server.ts": `import "server-only";\nexport async function save(input: { id: string }) {}\n`,
			"apps/web/src/features/x/wrapped.ts": `"use server";\nconst wrap = <T>(f: T) => f;\nexport const saved = wrap(async (input: { id: string }) => input);\nconst inner = wrap(async (ids: string[]) => ids);\nexport { inner };\nexport const fine = wrap(async (input: unknown) => input);\n`,
			"apps/web/src/features/x/again.ts": `"use server";\nexport { save } from "./server.ts";\nexport * from "./server.ts";\n`,
		}).filter((hit) => hit.endsWith("action-params-unknown")),
		[
			"apps/web/src/features/x/Card.tsx:2 action-params-unknown",
			"apps/web/src/features/x/actions.ts:3 action-params-unknown",
			"apps/web/src/features/x/actions.ts:4 action-params-unknown",
			"apps/web/src/features/x/actions.ts:5 action-params-unknown",
			"apps/web/src/features/x/actions.ts:6 action-params-unknown",
			"apps/web/src/features/x/actions.ts:7 action-params-unknown",
			"apps/web/src/features/x/again.ts:2 action-params-unknown",
			"apps/web/src/features/x/again.ts:3 action-params-unknown",
			"apps/web/src/features/x/wrapped.ts:3 action-params-unknown",
			"apps/web/src/features/x/wrapped.ts:4 action-params-unknown",
		],
	);
});

test("INV-lint: a server action that takes who is asking from the caller is reported in any case, destructured or wrapped, its subject ids and non-action modules are not", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": `"use server";\nexport async function a(accountId: string) {}\nexport async function b(input: unknown, ACTOR: unknown) {}\nexport const c = async ({ workspace, note }: unknown) => note;\nexport async function d({ input: { sessionId } }: unknown) {}\nexport async function e(...session: unknown[]) {}\nconst wrap = <T>(f: T) => f;\nexport const f = wrap(async (Account: unknown) => Account);\nasync function g(workspaceId = "w") {}\nexport { g };\nexport async function h({ actorId: who }: unknown) {}\nexport async function fine(personId: string, { invitationId, accountName }: unknown, workspaces: unknown) {}\nasync function local(accountId: string) {}\n`,
			"apps/web/src/features/x/Card.tsx": `export function Card() {\n\tasync function inline(actor: unknown) {\n\t\t"use server";\n\t}\n\treturn inline;\n}\nexport const view = (session: unknown) => session;\n`,
			"apps/web/src/features/x/server.ts": `import "server-only";\nexport async function save(accountId: string) {}\n`,
		}).filter((hit) => hit.endsWith("action-identity-params")),
		[
			"apps/web/src/features/x/Card.tsx:2 action-identity-params",
			"apps/web/src/features/x/actions.ts:11 action-identity-params",
			"apps/web/src/features/x/actions.ts:2 action-identity-params",
			"apps/web/src/features/x/actions.ts:3 action-identity-params",
			"apps/web/src/features/x/actions.ts:4 action-identity-params",
			"apps/web/src/features/x/actions.ts:5 action-identity-params",
			"apps/web/src/features/x/actions.ts:6 action-identity-params",
			"apps/web/src/features/x/actions.ts:8 action-identity-params",
			"apps/web/src/features/x/actions.ts:9 action-identity-params",
		],
	);
});

test("INV-lint: a server action module that takes, parses or forwards a link proof is reported, a proof it reads from no input and non-action modules are not", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": `"use server";\nimport { respondInvitationRequest } from "@everyfield/contracts/organizations";\nimport * as I from "@everyfield/contracts/identity";\nimport { inviteSeatRequest } from "@everyfield/contracts/identity";\nexport async function a(proof: string) {}\nexport async function b({ invitationProof }: unknown) {}\nexport async function c(raw: unknown) {\n\treturn I.verifyEmailRequest.safeParse(raw);\n}\nexport async function d(raw: { proof: string }, token: string) {\n\treturn save({ proof: token, other: raw.proof });\n}\nexport async function e(raw: unknown) {\n\treturn save({ proof: await readProof() });\n}\nexport async function f(raw: unknown) {\n\treturn inviteSeatRequest.parse(raw);\n}\nconst save = async (x: unknown) => x;\nconst readProof = async () => "cookie";\n`,
			"apps/web/src/features/x/later.ts": `"use server";\nexport async function g(raw: unknown) {\n\tconst { respondSeatInvitationRequest: r } = await import("@everyfield/contracts/identity");\n\treturn r;\n}\nexport async function h() {\n\treturn (await import("@everyfield/contracts/organizations")).acceptInvitationRequest;\n}\n`,
			"apps/web/src/features/x/handler.ts": `import { respondInvitationRequest } from "@everyfield/contracts/organizations";\nexport const route = (body: { proof: string }) => respondInvitationRequest.parse(body.proof);\n`,
		}).filter((hit) => hit.endsWith("action-proofs")),
		[
			"apps/web/src/features/x/actions.ts:11 action-proofs",
			"apps/web/src/features/x/actions.ts:11 action-proofs",
			"apps/web/src/features/x/actions.ts:2 action-proofs",
			"apps/web/src/features/x/actions.ts:5 action-proofs",
			"apps/web/src/features/x/actions.ts:6 action-proofs",
			"apps/web/src/features/x/actions.ts:8 action-proofs",
			"apps/web/src/features/x/later.ts:3 action-proofs",
			"apps/web/src/features/x/later.ts:7 action-proofs",
			"apps/web/src/features/x/later.ts:7 action-proofs",
		],
	);
});

test("INV-lint: an unsubscribe module that imports the session, request headers or a viewer is reported in any import form, other modules are not", () => {
	const reaching = `import { getViewer } from "@/server/request-context";\nimport { requestAuth } from "../../server/identity/index.ts";\nimport { cookies } from "next/headers";\nimport { getSessionCookie } from "better-auth/cookies";\nimport { viewerOf } from "./mount.ts";\nimport { readRequestViewer } from "@everyfield/domain/access";\nimport { plantSeat as p } from "@/server/elsewhere";\nexport { viewerActor } from "@/server/request-context.ts";\nexport const later = () => import("@/server/request-context");\nimport { unsubscribeCall } from "./unsubscribe.ts";\nimport { serverEnv } from "../../server/config.ts";\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/communication/mount.ts": "export const viewerOf = 1;\n",
			"apps/web/src/server/request-context.ts": "export const getViewer = 1;\n",
			"apps/web/src/server/identity/index.ts": "export const requestAuth = 1;\n",
			"apps/web/src/server/config.ts": "export const serverEnv = 1;\n",
			"apps/web/src/features/communication/unsubscribe.ts": "export const unsubscribeCall = 1;\n",
			"apps/web/src/features/communication/unsubscribeActions.ts": reaching,
			"apps/web/src/features/communication/unsubscribeRoute.tsx": `import "next/headers";\n`,
			"apps/web/src/features/communication/unsubscribeOneClick.ts": `const r = require("@/server/request-context");\nexport { r };\n`,
			"apps/web/src/features/communication/actions.ts": reaching,
		}).filter((hit) => hit.endsWith("token-authority")),
		[
			...[1, 1, 2, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9].map(
				(line) => `apps/web/src/features/communication/unsubscribeActions.ts:${line} token-authority`,
			),
			"apps/web/src/features/communication/unsubscribeOneClick.ts:1 token-authority",
			"apps/web/src/features/communication/unsubscribeRoute.tsx:1 token-authority",
		].sort(),
	);
});

test("INV-lint: no server action module, whatever its file name, imports the PDF renderer or calls an operation that renders, except the one library generate call; other modules may", () => {
	const imports = `import { render } from "@formepdf/core";
import { PDFDocument } from "pdf-lib";
import { renderDocFile } from "@everyfield/domain/documents/render-doc";
import { docElement } from "../../../../../packages/domain/src/documents/layouts/doc.tsx";
export { renderPreview } from "../../../../../packages/domain/src/documents/library-render.ts";
export * from "@formepdf/react";
export const later = () => import("@formepdf/core");
`;
	const calls = `import { documentsWriter as writer } from "@everyfield/domain/documents";
import * as documents from "@everyfield/domain/documents";
export async function save(op: unknown) {
	await writer.exportNative();
	await writer["exportNative"]();
	await writer[\`readChurchFile\`]();
	const again = documents.documentsWriter;
	await again.generate();
	await writer?.generate();
	await writer[op as "saveNative"]();
}
export async function keep() {
	await writer.saveNative();
	return ticket.generate();
}
`;
	const library = `import { documentsWriter } from "@everyfield/domain/documents";
export async function generateDocument() {
	return documentsWriter.generate();
}
`;
	const twice = `export async function another() {
	return documentsWriter.generate();
}
export async function exportDocument() {
	return documentsWriter.exportNative();
}
`;
	const files = {
		"packages/domain/package.json": {
			name: "@everyfield/domain",
			exports: { "./documents": "./src/documents/index.ts", "./documents/render-doc": "./src/documents/doc-render.ts" },
		},
		"packages/domain/src/documents/doc-render.ts": "export {};\n",
		"apps/web/src/features/settings/region.ts": `"use server";\n${imports}`,
		"apps/web/src/features/documents/church/actions.ts": `"use server";\n${calls}`,
		"apps/web/src/features/documents/actions.ts": `"use server";\n${library}${twice}`,
		"apps/web/src/features/documents/church/server.ts": `${imports}${calls}`,
	};
	const hits = (code) => lintIn(sandbox(code), Object.keys(code)).filter((hit) => hit.endsWith("action-render"));
	assert.deepEqual(
		hits(files),
		[
			...[7, 10].map((line) => `apps/web/src/features/documents/actions.ts:${line}`),
			...[5, 6, 7, 9, 10, 11].map((line) => `apps/web/src/features/documents/church/actions.ts:${line}`),
			...[2, 3, 4, 5, 6, 7, 8].map((line) => `apps/web/src/features/settings/region.ts:${line}`),
		]
			.map((at) => `${at} action-render`)
			.sort(),
	);
	assert.deepEqual(hits({ "apps/web/src/features/documents/actions.ts": `"use server";\n${library}` }), []);
});

test("INV-lint: a wiki module that imports an MDX compiler is reported in any import form, other modules are not", () => {
	const code = `import { compile } from "@mdx-js/mdx";
import { MDXRemote } from "next-mdx-remote/rsc";
export * from "remark-mdx";
export const later = () => import("mdx-bundler");
import { articleBlocks } from "./model.ts";
export const all = [compile, MDXRemote, articleBlocks];
`;
	assert.deepEqual(
		lint({ "apps/web/src/features/wiki/prose.tsx": code, "apps/web/src/features/people/prose.tsx": code }),
		[1, 2, 3, 4].map((line) => `apps/web/src/features/wiki/prose.tsx:${line} wiki-no-mdx`),
	);
});

test("INV-lint: a notifications module that keeps state on globalThis or global is reported, a field or text of that name and another feature are not", () => {
	const code = `const KEY = Symbol.for("everyfield.notifications");
const kept = globalThis as { [KEY]?: object };
export const mount = () => (kept[KEY] ??= {});
export const other = () => (global as { [KEY]?: object })[KEY];
export const source = { global: "global", globalThis: 1 };
export const read = () => source.global;
`;
	assert.deepEqual(
		lint({
			"apps/web/src/features/notifications/server.ts": code,
			"apps/web/src/features/wiki/server.ts": code,
		}),
		[2, 4].map((line) => `apps/web/src/features/notifications/server.ts:${line} notification-mount`),
	);
});

test("INV-lint: a teams action module imports only its writers, write, seated and the roster preview, so a write never revalidates, redirects or reads the page again", () => {
	const good = `"use server";
import type { Outcome } from "@everyfield/contracts/common";
import { outcomeOf } from "@everyfield/contracts/common";
import { seated } from "@/server/request-context";
import { trainingWriter } from "@everyfield/domain/teams";
import type { WriteTx } from "@everyfield/domain/access";
import { write } from "../server.ts";
import { readRosterPreview } from "./server.ts";
export async function save() {
	return seated("unavailable", (viewer) => write(viewer, () => trainingWriter));
}
export async function previewRoster() {
	return seated("unavailable", (viewer) => readRosterPreview(viewer));
}
export type Saved = Outcome<WriteTx>;
export const kinds = [outcomeOf];
`;
	const bad = `import { revalidatePath } from "next/cache";
import * as cache from "next/cache";
import { redirect } from "next/navigation";
import { trainingReader } from "@everyfield/domain/teams";
import { loadTraining } from "./server.ts";
import { loadTeam, readCatalog } from "../server.ts";
export { loadTeams } from "../server.ts";
export async function saveAgain() {
	const { refresh } = await import("next/cache");
	return seated("unavailable", (viewer) => readRosterPreview(viewer));
}
`;
	const server = {
		"apps/web/src/features/teams/server.ts": "export {};\n",
		"apps/web/src/features/teams/training/server.ts": "export {};\n",
		"apps/web/src/server/request-context.ts": "export {};\n",
	};
	const at = "apps/web/src/features/teams/training/actions.ts";
	const hits = (code) =>
		lintIn(sandbox({ ...server, ...code }), Object.keys(code)).filter((hit) => hit.endsWith("teams-write-answer"));
	assert.deepEqual(hits({ [at]: good, "apps/web/src/features/people/actions.ts": `"use server";\n${bad}` }), []);
	assert.deepEqual(
		hits({ [at]: `${good}${bad}` }),
		[17, 18, 19, 20, 21, 22, 22, 23, 25, 26].map((line) => `${at}:${line} teams-write-answer`),
	);
});

test("INV-lint: a server action that mints its own request key is reported, a key from the client, other ids, previews and client modules are not", () => {
	assert.deepEqual(
		lint({
			"apps/web/src/features/x/actions.ts": `"use server";\nimport { newRequestKey } from "./model.ts";\nimport { randomUUID } from "node:crypto";\nexport async function markSubjectRead(raw: unknown) {\n\treturn save({ requestKey: newRequestKey(), expectedRevision: "1", input: raw });\n}\nexport async function undo(raw: unknown) {\n\treturn save({ requestKey: crypto.randomUUID(), input: raw });\n}\nexport async function again(raw: unknown) {\n\tconst requestKey = randomUUID();\n\treturn save({ requestKey, input: raw });\n}\nexport async function fine(request: unknown) {\n\treturn save(request);\n}\nexport async function note(requestKey: string) {\n\treturn save({ requestKey, input: { noteId: crypto.randomUUID() } });\n}\nexport async function previewIt(input: unknown) {\n\treturn previewWrite(() => save({ requestKey: crypto.randomUUID(), input }));\n}\nconst save = async (x: unknown) => x;\nconst previewWrite = async (f: () => unknown) => f();\n`,
			"apps/web/src/features/x/Card.tsx": `export const send = (save: (x: unknown) => void) => save({ requestKey: crypto.randomUUID() });\n`,
		}).filter((hit) => hit.endsWith("client-request-key")),
		[
			"apps/web/src/features/x/actions.ts:11 client-request-key",
			"apps/web/src/features/x/actions.ts:5 client-request-key",
			"apps/web/src/features/x/actions.ts:8 client-request-key",
		],
	);
});

test("INV-lint: a second top-level node:test before hook is reported in any import form, one before with other hooks, suite-level befores and a before destructured inside a function are not", () => {
	const named = `import test, { before, beforeEach, after, describe } from "node:test";
before(async () => {});
before(async () => {});
test.before(() => {});
beforeEach(() => {});
after(() => {});
describe("s", () => {
	before(() => {});
	before(() => {});
});
`;
	const aliased = `import { before as setupHook, test as t } from "node:test";
setupHook(() => {});
t.before(() => {});
`;
	const namespaced = `import * as nt from "node:test";
nt.before(() => {});
nt.test.before(() => {});
nt.default.before(() => {});
nt.it.before(() => {});
`;
	const viaIt = `import { it } from "node:test";
it.before(() => {});
it.before(() => {});
`;
	const destructured = `import test from "node:test";
const { before, after } = test;
const { before: setup } = test;
before(() => {});
setup(() => {});
after(() => {});
`;
	const bare = `import run from "node:test";
run.before(() => {});
await run.before(() => {});
`;
	const single = `import test, { before, beforeEach, after, describe } from "node:test";
before(async () => {});
beforeEach(() => {});
after(() => {});
test.beforeEach(() => {});
const config = { before: () => {} };
const { before: configured } = config;
configured();
describe("s", () => {
	before(() => {});
	before(() => {});
});
test("a", () => {});
`;
	const local = `const before = (f) => f();
before(() => {});
before(() => {});
`;
	const other = `import test, { before } from "./hooks.mts";
before(() => {});
test.before(() => {});
`;
	const scoped = `import test from "node:test";
import { before } from "./hooks.mts";
export const { before: exported } = test;
export function local() {
	const { before } = test;
	return before;
}
before(() => {});
before(() => {});
exported(() => {});
exported(() => {});
`;
	assert.deepEqual(
		lint({
			"tests/integration/x/named.test.mts": named,
			"tests/evry/x/aliased.test.mts": aliased,
			"tests/unit/x/namespaced.test.mts": namespaced,
			"tests/contracts/common/bare.test.mjs": bare,
			"tests/unit/x/it.test.mts": viaIt,
			"tests/unit/x/destructured.test.mts": destructured,
			"tests/workflow/single.test.mjs": single,
			"tests/ui/local.test.mts": local,
			"tests/ui/other.test.mts": other,
			"tests/ui/scoped.test.mts": scoped,
			"tools/ci/named.test.ts": named,
		}).filter((hit) => hit.endsWith(" one-top-level-before")),
		[
			"tests/contracts/common/bare.test.mjs:3 one-top-level-before",
			"tests/evry/x/aliased.test.mts:3 one-top-level-before",
			"tests/integration/x/named.test.mts:3 one-top-level-before",
			"tests/integration/x/named.test.mts:4 one-top-level-before",
			"tests/ui/scoped.test.mts:11 one-top-level-before",
			"tests/unit/x/destructured.test.mts:5 one-top-level-before",
			"tests/unit/x/it.test.mts:3 one-top-level-before",
			"tests/unit/x/namespaced.test.mts:3 one-top-level-before",
			"tests/unit/x/namespaced.test.mts:4 one-top-level-before",
			"tests/unit/x/namespaced.test.mts:5 one-top-level-before",
			"tools/ci/named.test.ts:3 one-top-level-before",
			"tools/ci/named.test.ts:4 one-top-level-before",
		],
	);
});

test("INV-explicit-database: a parameter never defaults to the database() pool in packages or apps/web/src", () => {
	const flagged = `import { database, type Database } from "./client.ts";
export async function expireAccessRequests(db: Database = database()) {
	return db;
}
export const arrow = async (id: string, db: Database = database()) => [id, db];
export class Store {
	read(db: Database = database()) {
		return db;
	}
}
`;
	const allowed = `import { database, type Database } from "@everyfield/db";
export async function body() {
	const db = database();
	return db;
}
export async function fallback(dependencies: { db?: Database }) {
	const db = dependencies.db ?? database();
	return db;
}
`;
	assert.deepEqual(
		lint({
			"packages/db/src/old.ts": flagged,
			"packages/domain/src/allowed.ts": allowed,
			"apps/web/src/access/old.ts": flagged,
			"apps/web/src/access/allowed.ts": allowed,
		}).filter((hit) => hit.endsWith(" no-default-database")),
		[
			"apps/web/src/access/old.ts:2 no-default-database",
			"apps/web/src/access/old.ts:5 no-default-database",
			"apps/web/src/access/old.ts:7 no-default-database",
			"packages/db/src/old.ts:2 no-default-database",
			"packages/db/src/old.ts:5 no-default-database",
			"packages/db/src/old.ts:7 no-default-database",
		],
	);
});

test("INV-lint: hand-written count text in apps/web/src is refused, naming counted and countWord; choices on 1 that are not a singular and plural pair are allowed", () => {
	const source = `export const a = (n: number) => \`\${n} \${n === 1 ? "task" : "tasks"}\`;
export const b = (n: number) => \`\${n} follow-up\${n === 1 ? "" : "s"}\`;
export const c = (n: number) => \`\${n} row\${n !== 1 ? "s" : ""}\`;
export const d = (n: number) => \`\${n} \${n === 1 ? "person" : "people"}\`;
export const e = (n: number) => (n === 1 ? "1 note" : \`\${n} notes\`);
export const f = (n: number, one: string, many: string) => \`\${n} \${n === 1 ? one : many}\`;
export const g = (n: number) => \`\${n} \${n === 1 ? "task is" : "tasks are"}\`;
export const g2 = (n: number) => (n === 1 ? "This open task stays" : "These open tasks stay");
export const g3 = (n: number) => \`\${n} \${n === 1 ? "task does" : "tasks do"}\`;
export const h = (d: number) => (d === 1 ? "Yesterday" : "Earlier");
export const i = (v: number) => (v > 1 ? " · version 2" : "");
export const j = (s: number) => (s === 1 ? "" : " scale(2)");
export const k = (n: number, one: string) => (n === 1 ? one : "many");
export const l = (n: number) => (n === 1 ? "One task is" : \`\${n} tasks are\`);
`;
	const hits = lint({ "apps/web/src/features/x/count.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" count-text "),
	);
	assert.deepEqual(
		hits.map((hit) => Number.parseInt(hit.split(":")[1], 10)),
		[1, 2, 3, 4, 5, 6, 7, 8, 9],
	);
	assert.match(hits[0], /counted\(n, one, many\).*countWord\(n, one, many\).*@everyfield\/contracts\/common/);
});

test("INV-lint: the count-text rule allows the counted and countWord module itself", () => {
	const helper = `export const countWord = (n: number, one: string, many = \`\${one}s\`) => (n === 1 ? one : many);
`;
	assert.deepEqual(
		lint({
			"packages/contracts/src/common/text.ts": helper,
			"packages/contracts/src/common/other.ts": helper,
		}).filter((hit) => hit.endsWith(" count-text")),
		["packages/contracts/src/common/other.ts:1 count-text"],
	);
});

test("INV-lint: a hand-built lost outcome in apps/web/src is refused, naming lost and Lost; lost itself, wider objects and status checks pass", () => {
	const source = `import { lost } from "@everyfield/contracts/common";
export const a = () => ({ status: "lost" });
export const b = () => ({ status: "lost" }) as const;
export const c = () => ({ status: "lost" as const });
export type A = { status: "ok" } | { status: "lost" };
export const LOST = { status: "lost" };
export const d = () => lost;
export const e = () => ({ status: "lost", retry: true });
export const f = (r: { status: string }) => r.status === "lost";
export const g = "lost" as const;
`;
	const hits = lint({ "apps/web/src/features/x/lost.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" lost-outcome "),
	);
	assert.deepEqual(
		hits.map((hit) => Number.parseInt(hit.split(":")[1], 10)),
		[2, 3, 4, 5, 6],
	);
	assert.match(hits[0], /lost value.*Lost type.*@everyfield\/contracts\/common/);
});

test("INV-lint: the lost-outcome rule allows the module that defines lost", () => {
	const dir = sandbox({
		"packages/contracts/src/common/values.ts": `export const lost = Object.freeze({ status: "lost" });\n`,
		"packages/contracts/src/common/other.ts": `export const lost = Object.freeze({ status: "lost" });\n`,
	});
	put(dir, "lost-outcome.json", { jsPlugins: [PLUGIN], rules: { "everyfield/lost-outcome": "error" } });
	const ran = spawnSync(OXLINT, ["-c", "lost-outcome.json", "-f", "json", "packages/contracts/src/common"], {
		cwd: dir,
		encoding: "utf8",
		env: env(dir),
	});
	const files = JSON.parse(ran.stdout.slice(ran.stdout.indexOf("{")))
		.diagnostics.filter((d) => d.code === "everyfield(lost-outcome)")
		.map((d) => relative(dir, resolve(dir, d.filename)));
	assert.deepEqual(files, ["packages/contracts/src/common/other.ts"]);
});

test("INV-lint: a no-store header spelled by hand in apps/web/src is refused, naming the shared module; the fetch cache option and the shared values pass", () => {
	const source = `import { noStore } from "../../../server/platform/cache-control.ts";
export const a = { "Cache-Control": "private, no-store" };
export const b = { "cache-control": "no-store" };
export const c = \`private, no-store\`;
export const d = (headers: Headers) => headers.set("Cache-Control", "no-store");
export const e = (u: string) => fetch(u, { cache: "no-store" });
export const f = () => new Response(null, { headers: noStore });
export const g = { "Cache-Control": "private, no-cache" };
`;
	const hits = lint({ "apps/web/src/features/x/headers.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" no-store-header "),
	);
	assert.deepEqual(
		hits.map((hit) => Number.parseInt(hit.split(":")[1], 10)),
		[2, 3, 4, 5],
	);
	assert.match(hits[0], /privateNoStore, noStore or privateNoStoreNoTransform.*server\/platform\/cache-control\.ts/);
});

test("INV-lint: the no-store-header rule allows the shared cache-control module itself", () => {
	const shared = `export const noStore = Object.freeze({ "Cache-Control": "no-store" });\n`;
	assert.deepEqual(
		lint({
			"apps/web/src/server/platform/cache-control.ts": shared,
			"apps/web/src/server/platform/other.ts": shared,
		}).filter((hit) => hit.endsWith(" no-store-header")),
		["apps/web/src/server/platform/other.ts:1 no-store-header"],
	);
});

test("INV-lint: a hand-written revision bump in apps/web/src is refused, naming nextRevision; nextRevision, other sums and a decrement pass", () => {
	const source = `import { nextRevision } from "@everyfield/contracts/common";
declare const r: string;
declare const a: string;
declare const b: string;
declare const n: bigint;
export const c = String(BigInt(r) + 1n);
export const d = (BigInt(r) + 1n).toString();
export const e = 1n + BigInt(r);
export const f = nextRevision(r);
export const g = BigInt(a) + BigInt(b);
export const h = n + 1n;
export const i = BigInt(r) - 1n;
`;
	const hits = lint({ "apps/web/src/features/x/revision.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" revision-bump "),
	);
	assert.deepEqual(
		hits.map((hit) => Number.parseInt(hit.split(":")[1], 10)),
		[6, 7, 8],
	);
	assert.match(hits[0], /nextRevision.*@everyfield\/contracts\/common/);
});

test("INV-lint: a hand-written revision bump in packages/domain/src is refused; nextRevision and a decrement pass", () => {
	const source = `import { nextRevision } from "@everyfield/contracts/common";
declare const r: string;
export const c = String(BigInt(r) + 1n);
export const d = (BigInt(r) + 1n).toString();
export const f = nextRevision(r);
export const i = BigInt(r) - 1n;
`;
	const hits = lint({ "packages/domain/src/people/revision.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" revision-bump "),
	);
	assert.deepEqual(
		hits.map((hit) => Number.parseInt(hit.split(":")[1], 10)),
		[3, 4],
	);
});

test("INV-lint: a type assertion on a fetched .json() body is refused anywhere in apps/web/src, naming the route's schema; unknown reads, parses and other casts pass", () => {
	const source = `type T = { a: number };
declare const r: Response;
declare const schema: { safeParse(v: unknown): unknown };
declare const x: unknown;
export const a = async () => (await r.json()) as T;
export const b = async () => (await r.json().catch(() => null)) as T | null;
export const c = () => r.json() as Promise<T>;
export const d = async () => <T>(await r.json());
export const e = async () => { const y: unknown = await r.json(); return y; };
export const f = async () => schema.safeParse(await r.json());
export const g = () => JSON.stringify(x) as string;
export const h = "a" as const;
`;
	const files = {
		"apps/web/src/features/x/fetch.ts": source,
		"apps/web/src/marketing/fetch.ts": source,
		"packages/domain/src/fetch.ts": source,
	};
	const hits = lint(files, undefined, true).filter((hit) => hit.includes(" no-json-cast "));
	assert.deepEqual(
		hits.map((hit) => hit.slice(0, hit.indexOf(" "))),
		[
			"apps/web/src/features/x/fetch.ts:5",
			"apps/web/src/features/x/fetch.ts:6",
			"apps/web/src/features/x/fetch.ts:7",
			"apps/web/src/features/x/fetch.ts:8",
			"apps/web/src/marketing/fetch.ts:5",
			"apps/web/src/marketing/fetch.ts:6",
			"apps/web/src/marketing/fetch.ts:7",
			"apps/web/src/marketing/fetch.ts:8",
		],
	);
	assert.match(hits[0], /unknown.*route's schema/);
});

test("INV-lint: a type assertion on a variable that holds a fetched .json() body is refused; a parse of it passes", () => {
	const source = `type T = { a: number };
declare const r: Response;
declare const schema: { safeParse(v: unknown): unknown };
export const a = async () => { const j = await r.json(); return j as T; };
export const b = async () => { const j: unknown = await r.json().catch(() => null); return j as T; };
export const c = async () => { const j: unknown = await r.json(); return schema.safeParse(j); };
export const d = async () => { const j = await (r.json()); return (j) as T; };
export const e = async () => { const j: unknown = await r.text(); return j as T; };
`;
	const hits = lint({ "apps/web/src/features/x/fetch.ts": source }, undefined, true).filter((hit) =>
		hit.includes(" no-json-cast "),
	);
	assert.deepEqual(
		hits.map((hit) => hit.slice(0, hit.indexOf(" "))),
		["apps/web/src/features/x/fetch.ts:4", "apps/web/src/features/x/fetch.ts:5", "apps/web/src/features/x/fetch.ts:7"],
	);
	assert.match(hits[0], /unknown.*route's schema/);
});

test("INV-lint: a noon-UTC civil-day string is refused in app and package source, naming dayText, daysBetween, addDays and weekdayOf", () => {
	const source = `export const a = (d: string) => new Date(\`\${d}T12:00:00Z\`);
export const b = (d: string) => Date.parse(d + "T12:00:00Z");
export const c = (x: string, day: (v: string) => string) => day(x + "T12:00:00Z");
export const e = (d: string) => new Date(\`\${d}T12:00:00.000Z\`);
export const f = (d: string) => new Date(\`\${d}T12:00:00\`);
export const g = (d: string) => new Date(\`\${d}T09:30:00Z\`);
export const h = "T12:00:00";
`;
	const hits = lint(
		{ "apps/web/src/features/x/day.ts": source, "packages/evry/src/x/day.ts": source },
		undefined,
		true,
	).filter((hit) => hit.includes(" civil-day "));
	assert.deepEqual(
		hits.map((hit) => hit.split(" ")[0]),
		["apps/web/src/features/x/day.ts", "packages/evry/src/x/day.ts"].flatMap((file) =>
			[1, 2, 3, 4].map((line) => `${file}:${line}`),
		),
	);
	assert.match(hits[0], /dayText.*daysBetween.*addDays.*weekdayOf.*@everyfield\/contracts\/common/);
});

test("INV-lint: a midnight-UTC civil-day string is refused too, while a local wall-clock midnight passes", () => {
	const source = `export const a = (d: string) => new Date(\`\${d}T00:00:00Z\`);
export const b = (d: string) => Date.parse(d + "T00:00:00Z");
export const c = "T00:00:00.000Z";
export const e = (d: string) => \`\${d}T00:00:00\`;
export const f = (d: string) => new Date(\`\${d}T00:30:00Z\`);
`;
	const hits = lint({ "apps/web/src/features/x/day.ts": source, "packages/domain/src/x/day.ts": source }).filter(
		(hit) => hit.endsWith(" civil-day"),
	);
	assert.deepEqual(
		hits,
		["apps/web/src/features/x/day.ts", "packages/domain/src/x/day.ts"].flatMap((file) =>
			[1, 2, 3].map((line) => `${file}:${line} civil-day`),
		),
	);
});

test("INV-lint: the civil-day rule allows the day module itself", () => {
	const helper = `const noon = (d: string) => new Date(\`\${d}T12:00:00Z\`);
const midnight = (d: string) => Date.parse(d + "T00:00:00Z");
`;
	assert.deepEqual(
		lint({
			"packages/contracts/src/common/day.ts": helper,
			"packages/contracts/src/common/other.ts": helper,
		}).filter((hit) => hit.endsWith(" civil-day")),
		["packages/contracts/src/common/other.ts:1 civil-day", "packages/contracts/src/common/other.ts:2 civil-day"],
	);
});

const CHURCH_TIME_SOURCE = `export const a = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", o).format(d);
export const b = (d: Date) => d.toLocaleDateString("en-CA");
export const c = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-CA", o);
export const e = (d: Date, o: Intl.DateTimeFormatOptions) => new Date(d.toLocaleString("en-US", o));
export const f = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", o).format(d);
export const g = (d: Date) => d.toLocaleDateString("en-US", { timeZone: "UTC", month: "short" });
export const h = (n: number) => n.toLocaleString("en-US");
export const i = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-US", o);
`;

test("INV-lint: an en-CA civil-day format and a reparsed locale string are refused in app and package source, naming churchDay and churchMinute", () => {
	const files = ["apps/web/src/features/x/day.ts", "apps/web/src/components/x.ts", "packages/evry-scripted/src/x.ts"];
	const hits = lint(Object.fromEntries(files.map((file) => [file, CHURCH_TIME_SOURCE])), undefined, true).filter(
		(hit) => hit.includes(" church-time "),
	);
	assert.deepEqual(
		hits.map((hit) => hit.split(" ")[0]),
		files.toSorted().flatMap((file) => [1, 2, 3, 4].map((line) => `${file}:${line}`)),
	);
	assert.match(hits[0], /churchDay.*churchMinute.*@everyfield\/contracts\/common/);
});

test("INV-lint: the church-time rule allows the church-time and time modules themselves", () => {
	assert.deepEqual(
		lint({
			"packages/contracts/src/common/church-time.ts": CHURCH_TIME_SOURCE,
			"packages/contracts/src/common/time.ts": CHURCH_TIME_SOURCE,
			"packages/contracts/src/common/other.ts": CHURCH_TIME_SOURCE,
		}).filter((hit) => hit.endsWith(" church-time")),
		[1, 2, 3, 4].map((line) => `packages/contracts/src/common/other.ts:${line} church-time`),
	);
});

test("INV-lint: the root config refuses hand-written count text in package source, except packages/ui/src, which cannot import contracts", () => {
	const source = `export const a = (n: number) => (n === 1 ? "task" : "tasks");
`;
	assert.deepEqual(
		lint({
			"packages/domain/src/x/count.ts": source,
			"packages/evry/src/x/count.ts": source,
			"packages/ui/src/x/count.ts": source,
		}).filter((hit) => hit.endsWith(" count-text")),
		["packages/domain/src/x/count.ts:1 count-text", "packages/evry/src/x/count.ts:1 count-text"],
	);
});

test("INV-lint: package source writes no count text by hand, apart from the ui package's Pipeline display", () => {
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "lint-rules-")));
	temps.push(dir);
	put(dir, "count-text.json", { jsPlugins: [PLUGIN], rules: { "everyfield/count-text": "error" } });
	const packages = ["contracts", "db", "domain", "evry", "reference", "ui"].map((name) => `packages/${name}/src`);
	const ran = spawnSync(OXLINT, ["-c", join(dir, "count-text.json"), "-f", "json", ...packages], {
		cwd: repo,
		encoding: "utf8",
		env: env(repo),
	});
	const files = JSON.parse(ran.stdout.slice(ran.stdout.indexOf("{")))
		.diagnostics.filter((d) => d.code === "everyfield(count-text)")
		.map((d) => relative(repo, resolve(repo, d.filename)));
	assert.deepEqual([...new Set(files)], ["packages/ui/src/display/Pipeline.tsx"]);
});

test("INV-lint: Tasks parent saves cannot cast past the history contract", () => {
	const file = "apps/web/src/features/tasks/TasksScreen.store.ts";
	const source = `function commitParentSave() {
	return details(() => ({
		id: saved.receiptId as never,
		occurredAt: <never>new Date().toISOString(),
		actor: { accountId: viewer.accountId as AccountId },
	}));
}
function other() { return code as never; }
`;
	const hits = lint({ [file]: source }, undefined, true).filter((hit) => hit.includes(" no-double-cast "));
	assert.deepEqual(
		hits.map((hit) => hit.split(" ")[0]),
		[3, 4, 5].map((line) => `${file}:${line}`),
	);
});

test("INV-lint: a cast through unknown is refused in app and package source and allowed in tests, a single cast or satisfies is not", () => {
	const source = `type X = { id: string };
export const a = () => window as unknown as Record<symbol, X>;
export const b = (r: object) => (r as unknown as { id: string }).id;
export const c = <T,>(x: number) => <T>(<unknown>x);
export const d = (x: object) => x as X;
export const e = (x: number) => x as unknown;
export const f = { id: "a" } satisfies X;
`;
	const files = [
		"apps/web/src/components/x.ts",
		"packages/domain/src/x/cast.ts",
		"apps/web/src/components/x.test.ts",
		"packages/domain/src/test/cast.ts",
		"packages/evry/src/tests/cast.ts",
	];
	const hits = lint(Object.fromEntries(files.map((file) => [file, source])), undefined, true).filter((hit) =>
		hit.includes(" no-double-cast "),
	);
	assert.deepEqual(
		hits.map((hit) => hit.split(" ")[0]),
		["apps/web/src/components/x.ts", "packages/domain/src/x/cast.ts"].flatMap((file) =>
			[2, 3, 4].map((line) => `${file}:${line}`),
		),
	);
	assert.match(hits[0], /Type the value at its source, or narrow it with a check/);
});

test("INV-lint: a JSX ref made new on every render is reported, inline, declared in the component, in a branch, composed or returned by a call, in marketing too; stable refs pass", () => {
	const source = `import { useCallback, useMemo, useRef } from "react";
import { revealRef } from "@/components/motion/Reveal";
import { mergeRefs, useTarget } from "./refs.ts";
const focus = (el) => el?.focus();
const attachTo = (id) => (el) => el?.setAttribute("id", id);
const pick = (up) => (up ? focus : undefined);
const REFS = { focus };
const made = <p ref={(el) => el?.focus()} />;
export function Bad({ id, on, store, ref = (el) => el?.focus() }) {
	const attach = (el) => el?.focus();
	function declared(el) { el?.focus(); }
	const held = { attach };
	const uncached = useCallback((el) => el?.focus());
	let late = null;
	late = (el) => el?.focus();
	return [
		<p ref={(el) => void el} />,
		<p ref={(el) => revealRef()(el)} />,
		<p ref={attach} />,
		<p ref={declared} />,
		<p ref={on ? attach : undefined} />,
		<p ref={on && attach} />,
		<p ref={store.ref ?? attach} />,
		<p ref={mergeRefs(store.ref, focus)} />,
		<p ref={useTarget ? attachTo(id) : undefined} />,
		<p ref={store.compose(attach)} />,
		<p ref={focus.bind(null)} />,
		<p ref={held.attach} />,
		<p ref={uncached} />,
		<p ref={late} />,
		<p ref={ref} />,
		id.map((x) => <p ref={attach as never} key={x} />),
	];
}
export function Good({ on, store, ref, id }) {
	const box = useRef(null);
	const cached = useCallback((el) => revealRef()(el), []);
	const memo = useMemo(() => attachTo(id), [id]);
	const { track } = store;
	return [
		<p ref={focus} />,
		<p ref={box} />,
		<p ref={cached} />,
		<p ref={memo} />,
		<p ref={track} />,
		<p ref={store.actions.attach} />,
		<p ref={store.refFor(id)} />,
		<p ref={useTarget(id)} />,
		<p ref={revealRef(on)} />,
		<p ref={pick(on)} />,
		<p ref={on ? cached : undefined} />,
		<p ref={ref ?? box} />,
		<p ref={REFS.focus} />,
		<p onClick={() => focus(null)} />,
	];
}
export const make = (tag) => {
	const bind = (el) => el?.setAttribute("data-tag", tag);
	return function Made() {
		return <p ref={bind} />;
	};
};
`;
	const factory = `export const revealRef = (up) => (el) => el?.setAttribute("data-up", up);
export const Reveal = ({ up }) => <div ref={revealRef(up)} />;
`;
	const files = {
		"apps/web/src/features/x/Panel.tsx": source,
		"packages/ui/src/shell/Panel.tsx": source,
		"apps/web/src/components/motion/Reveal.tsx": factory,
		"apps/web/src/marketing/home/Panel.tsx": source,
	};
	const lines = Array.from({ length: 16 }, (_, i) => 17 + i);
	assert.deepEqual(
		lint(files).filter((hit) => hit.endsWith(" stable-ref")),
		[
			...[
				"apps/web/src/features/x/Panel.tsx",
				"packages/ui/src/shell/Panel.tsx",
				"apps/web/src/marketing/home/Panel.tsx",
			].flatMap((file) => lines.map((line) => `${file}:${line} stable-ref`)),
			"apps/web/src/components/motion/Reveal.tsx:2 stable-ref",
		].sort(),
	);
});

test("INV-lint: a read of the browser clock in the review card's folder is reported, called, aliased or passed on; formatting a server instant is not", () => {
	const source = `const { now: tick } = performance;
const read = Date.now;
export const reads = () => [
	Date.now(),
	new Date(),
	Date(),
	performance.now(),
	new globalThis.Date(),
];
export const passed = (start: (clock: () => number) => void) => start(Date.now);
export const shown = (iso: string, now: string) => [new Date(iso), Date.parse(now), Date.UTC(2026, 0, 1), tick, read];
`;
	const review = "apps/web/src/features/evry/review/ReviewCard.tsx";
	const hits = lint({ [review]: source, "apps/web/src/features/evry/conversation/Panel.tsx": source });
	assert.deepEqual(
		hits.filter((hit) => hit.endsWith(" server-clock")),
		[1, 2, 4, 5, 6, 7, 8, 10].map((line) => `${review}:${line} server-clock`).sort(),
	);
	assert.deepEqual(
		lint({ "apps/web/src/features/evry/review/model.ts": "export const at = () => new Date();\n" }).filter((hit) =>
			hit.endsWith(" server-clock"),
		),
		["apps/web/src/features/evry/review/model.ts:1 server-clock"],
	);
});

test("INV-lint: scrollIntoView in the Wiki is reported, called, optional, computed or destructured; setting scrollTop is not", () => {
	const source = `export function keep(el: HTMLElement, current: HTMLElement | null) {
	current?.scrollIntoView();
	el["scrollIntoView"]({ block: "nearest" });
	const { scrollIntoView } = el;
	el.scrollTop += 4;
	return scrollIntoView;
}
`;
	const wiki = "apps/web/src/features/wiki/client.tsx";
	assert.deepEqual(
		lint({ [wiki]: source, "apps/web/src/features/people/list.tsx": source }).filter((hit) =>
			hit.endsWith(" no-scroll-into-view"),
		),
		[2, 3, 4].map((line) => `${wiki}:${line} no-scroll-into-view`),
	);
});

test("INV-lint: a date formatted with no explicit time zone in meetings, launch or oversight is reported; a zoned date and a number are not", () => {
	const source = `const SHORT = { month: "short" } as const;
const ZONED = (zone: string) => ({ month: "short", timeZone: zone }) as const;
const F = Intl.DateTimeFormat;
export const bad = (x: string, at: Date, anything: { toLocaleString(a: string, b: object): string }) => [
	new Intl.DateTimeFormat("en-US", { month: "short" }).format(at),
	Intl.DateTimeFormat("en-US").format(at),
	new F("en-US", SHORT).format(at),
	new Date(x).toLocaleDateString("en-US"),
	at.toLocaleTimeString("en-US", { hour: "numeric" }),
	at.toLocaleString("en-US"),
	new Date(x).toLocaleString(),
	anything.toLocaleString("en-US", { dateStyle: "medium" }),
	at.toLocaleDateString("en-US", { timeZone: undefined }),
	at?.toLocaleDateString("en-US", ZONED),
];
export const good = (n: number, at: Date, timeZone: string) => {
	const options = { month: "short", timeZone } as const;
	return [
		n.toLocaleString("en-US"),
		n.toLocaleString("en-US", { style: "currency", currency: "USD" }),
		new Intl.NumberFormat("en-US").format(n),
		new Intl.DateTimeFormat("en-US", { month: "short", timeZone }).format(at),
		new Intl.DateTimeFormat("en-US", options).format(at),
		at.toLocaleDateString("en-US", { timeZone: "UTC" }),
		at.toLocaleString("en-US", { timeZone }),
	];
};
`;
	const folders = ["meetings", "launch", "oversight"].map((name) => `apps/web/src/features/${name}/Dates.tsx`);
	const files = Object.fromEntries([...folders, "apps/web/src/features/people/Dates.tsx"].map((f) => [f, source]));
	assert.deepEqual(
		lint(files).filter((hit) => hit.endsWith(" explicit-time-zone")),
		folders
			.flatMap((file) => [5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((line) => `${file}:${line} explicit-time-zone`))
			.sort(),
	);
});

test("INV-spend: only the composition root loads the scripted Evry package, and only by a dynamic import", () => {
	const code = `import { scriptedModel } from "@everyfield/evry-scripted";
export { scriptedDraft } from "@everyfield/evry-scripted";
export const load = () => import("@everyfield/evry-scripted");
export const model = scriptedModel;
`;
	const wiring = `import type { ScriptedReply } from "@everyfield/evry-scripted";
export const load = () => import("@everyfield/evry-scripted");
export type Reply = ScriptedReply;
`;
	assert.deepEqual(
		lint({
			"apps/web/src/server/evry/worker.ts": code,
			"packages/evry/src/runtime/model.ts": code,
			"apps/web/src/server/models.ts": wiring,
		}).filter((hit) => hit.endsWith(" scripted-model-wiring")),
		[
			"apps/web/src/server/models.ts:1 scripted-model-wiring",
			...["apps/web/src/server/evry/worker.ts", "packages/evry/src/runtime/model.ts"].flatMap((file) =>
				[1, 2, 3].map((line) => `${file}:${line} scripted-model-wiring`),
			),
		].sort(),
	);
});

test("INV-lint: a useSyncExternalStore call whose snapshot is thrown away is reported, bare, through React or behind void; a used snapshot and the call inside useEveryMinute are not", () => {
	const source = `import * as React from "react";
import { useSyncExternalStore } from "react";
const s = () => () => {};
const g = () => 0;
export function useBare() {
	useSyncExternalStore(s, g, g);
	React.useSyncExternalStore(s, g, g);
	void useSyncExternalStore(s, g, g);
}
export function useKept() {
	const v = useSyncExternalStore(s, g, g);
	return v + String(keep(useSyncExternalStore(s, g, g)));
}
export function useReturned() {
	return useSyncExternalStore(s, g, g);
}
function keep(value: number) {
	return value;
}
`;
	const everyMinute = `import { useSyncExternalStore } from "react";
const s = () => () => {};
const g = () => 0;
export function useEveryMinute(on: boolean) {
	useSyncExternalStore(on ? s : s, g, g);
}
export function useOther() {
	useSyncExternalStore(s, g, g);
}
`;
	const web = "apps/web/src/features/people/clock.tsx";
	const ui = "packages/ui/src/foundations/other.ts";
	const browser = "packages/ui/src/foundations/browser.ts";
	assert.deepEqual(
		lint({ [web]: source, [ui]: source, [browser]: everyMinute }).filter((hit) => hit.endsWith(" no-discarded-store")),
		[
			`${browser}:8 no-discarded-store`,
			...[6, 7, 8].flatMap((line) => [`${web}:${line} no-discarded-store`, `${ui}:${line} no-discarded-store`]),
		].sort(),
	);
});

test("INV-scripted-turn: only the turn module identifies user messages, handlers can still read history", () => {
	const source = 'const start = prompt.findLastIndex((m) => m.role === "user");';
	const handler = "packages/evry-scripted/src/handlers/people.ts";
	assert.deepEqual(
		lint({
			"packages/evry-scripted/src/scripted-turn.ts": source,
			"packages/evry/src/runtime/other.ts": source,
			[handler]: [
				source,
				'for (const m of prompt) if ("user" === m.role) break;',
				'const answer = history.findLast((m) => m.role === "assistant");',
				"const prior = userMessages(prompt).at(-2);",
			].join("\n"),
		}).filter((hit) => hit.endsWith(" scripted-turn")),
		[`${handler}:1 scripted-turn`, `${handler}:2 scripted-turn`],
	);
});

test("INV-scripted-turn: handlers share JSON results and joined system text but retain distinct reads", () => {
	const src = "packages/evry-scripted/src";
	const handler = `${src}/scripted-example.ts`;
	const copies = [
		'const results = afterUser(prompt).flatMap(m => m.role === "tool" ? m.content.flatMap(p => p.type === "tool-result" && p.output.type === "json" ? [p.output.value] : []) : []);',
		'const context = prompt.flatMap(m => m.role === "system" ? [m.content] : []).join("\\n");',
		'for (const m of afterUser(prompt)) { if ("tool" !== m.role) continue; read(m.content); }',
	].join("\n");
	assert.deepEqual(
		lint({
			[`${src}/scripted-turn.ts`]: copies,
			[handler]: [
				copies,
				"use(turnOutputs(prompt), systemText(prompt));",
				'const first = prompt.find(m => m.role === "system");',
			].join("\n"),
			[`${src}/scripted.ts`]:
				'const lastToolOutput = prompt => { const m = prompt.at(-1); if (m?.role !== "tool") return null; return m.content.at(-1); };',
			[`${src}/scripted-tasks.ts`]:
				'function outputs(prompt) { for (const m of afterUser(prompt)) { if (m.role !== "tool") continue; for (const p of m.content) found.push(p.output.type === "json" ? p.output.value : {error:p.output.type}); } }',
		}).filter((hit) => hit.endsWith(" scripted-turn")),
		[1, 2, 3].map((line) => `${handler}:${line} scripted-turn`),
	);
});
