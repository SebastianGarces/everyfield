import "../../../tests/support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const tool = resolve(import.meta.dirname, "../ci-timing.ts");

const fakeGh = `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const args = process.argv.slice(2);
fs.appendFileSync(path.join(process.env.FAKE_GH, 'calls.jsonl'), JSON.stringify(args) + '\\n');
const refuse = (why) => { process.stderr.write('WRITE REFUSED: ' + why + '\\n'); process.exit(99); };
if (args[0] !== 'api') refuse('not an api read');
for (let i = 1; i < args.length; i++) {
  const a = args[i];
  if (a === '--method' || a === '-X') { if (args[i + 1] !== 'GET') refuse('method ' + args[i + 1]); i++; continue; }
  if (/^(--method|-X)=?/.test(a) && !/^(--method=|-X)GET$/.test(a)) refuse('method ' + a);
  if (['-f', '-F', '--field', '--raw-field', '--input'].includes(a) || /^(-f|-F|--field=|--raw-field=|--input=)/.test(a)) refuse('field ' + a);
}
const route = args.filter((a) => !a.startsWith('-') && a !== 'api' && a !== 'GET').pop();
const fixture = JSON.parse(fs.readFileSync(path.join(process.env.FAKE_GH, 'routes.json'), 'utf8'))[route];
if (!fixture) { process.stderr.write('gh: Not Found (HTTP 404)\\n'); process.exit(1); }
if (fixture.status) { process.stderr.write('gh: ' + fixture.status + ' (HTTP ' + fixture.status + ')\\n'); process.exit(1); }
// Like gh 2.103, refuse to print terminal escape sequences unless allowed.
if (typeof fixture.body === 'string' && fixture.body.includes('\\x1b') && !args.includes('--allow-escape-sequences')) {
  process.stderr.write('the response contains terminal escape sequences; pass --allow-escape-sequences to output it anyway\\n');
  process.exit(1);
}
process.stdout.write(typeof fixture.body === 'string' ? fixture.body : JSON.stringify(fixture.body));
`;

const t = (s: number) => new Date(Date.UTC(2026, 10, 4, 12, 0, s)).toISOString();
const step = (name: string, from: number, to: number | null, conclusion = "success") => ({
	name,
	conclusion,
	started_at: t(from),
	completed_at: to === null ? null : t(to),
});
const R = "repos/{owner}/{repo}/actions";

function fixture() {
	const root = mkdtempSync(join(tmpdir(), "ci-timing-"));
	const bin = join(root, "bin");
	mkdirSync(bin);
	writeFileSync(join(bin, "gh"), fakeGh);
	chmodSync(join(bin, "gh"), 0o755);
	const routes = {
		[`${R}/workflows/ci.yml/runs?status=completed&per_page=2`]: {
			body: {
				workflow_runs: [
					{ id: 1, created_at: t(0) },
					{ id: 2, created_at: t(0) },
				],
			},
		},
		[`${R}/runs/1/jobs?per_page=100`]: {
			body: {
				jobs: [
					{
						id: 11,
						name: "app",
						created_at: t(0),
						started_at: t(2),
						steps: [
							step("Set up job", 2, 3),
							step("Run actions/checkout@v7", 3, 4),
							step("Run pnpm/action-setup@v6", 4, 5),
							step("Run actions/setup-node@v7", 5, 6),
							step("pnpm in the corepack cache (retries registry errors)", 6, 7),
							step("Run pnpm install --frozen-lockfile", 7, 8),
							step("Run actions/cache@v6", 8, 9),
							step("Run actions/cache/restore@v6", 9, 10),
							step("Chromium for render tests", 10, 11),
							step("Types", 11, 41),
							step("Install the world", 41, 61),
							step("Statement census part", 61, 61, "skipped"),
							step("Post Run actions/checkout@v7", 61, 62),
							step("Complete job", 62, 63),
						],
					},
					{
						id: 12,
						name: "docs",
						created_at: t(0),
						started_at: t(5),
						steps: [step("Set up job", 5, 7), step("Documentation checks", 7, null)],
					},
				],
			},
		},
		[`${R}/jobs/11/logs`]: {
			body: [
				"2026-11-04T12:00:05Z Cache restored from key: node-cache-Linux-x64-pnpm-abc",
				"2026-11-04T12:00:08Z Cache not found for input keys: next-Linux-abc, next-Linux-",
				"2026-11-04T12:00:09Z Cache restored from key: next-Linux-abc",
				"2026-11-04T12:00:10Z \x1b[36;1munrelated coloured line\x1b[0m",
			].join("\n"),
		},
		[`${R}/jobs/12/logs`]: { status: 410 },
		[`${R}/runs/2/jobs?per_page=100`]: {
			body: {
				jobs: [
					{
						id: 21,
						name: "app",
						created_at: t(0),
						started_at: t(4),
						steps: [
							step("Set up job", 4, 6),
							step("pnpm from corepack (retries registry errors)", 6, 7),
							step("pnpm store cache", 7, 8),
							step("Types", 8, 18),
						],
					},
					{
						id: 22,
						name: "docs",
						created_at: t(0),
						started_at: t(1),
						steps: [step("Set up job", 1, 2), step("Documentation checks", 2, 5)],
					},
					{
						id: 23,
						name: "tooling",
						created_at: t(0),
						started_at: t(3),
						steps: [
							step("Set up job", 3, 4),
							step("Run actions/checkout@v7", 4, 5),
							step("Shared setup (Node, pnpm, node_modules)", 5, 11),
							step("QA preview tool", 11, 31),
							step("Wiki tool install", 31, 32),
							step("Shared setup (save node_modules with the wiki tool's)", 32, 34),
							step("Run actions/cache@v6", 34, 35),
							step("Post Shared setup (Node, pnpm, node_modules)", 35, 36),
							step("Complete job", 36, 37),
						],
					},
					{
						id: 24,
						name: "ci",
						created_at: t(0),
						started_at: t(2),
						steps: [
							step("Set up job", 2, 3),
							step("Shared setup (Node)", 3, 5),
							step("Statement budgets over the union of the parts", 5, 9),
						],
					},
				],
			},
		},
		[`${R}/jobs/21/logs`]: { body: "Cache not found for input keys: x\npnpm cache is not found\n" },
		[`${R}/jobs/23/logs`]: {
			body: [
				"2026-11-04T12:00:05Z Cache restored from key: node-corepack-Linux-X64-24.22.1-pnpm@10.34.6",
				"2026-11-04T12:00:06Z pnpm@10.34.6 from the corepack cache, no registry request",
				"2026-11-04T12:00:07Z Cache not found for input keys: pnpm-modules-Linux-X64-node24.22.1-pnpm@10.34.6-abc",
				"2026-11-04T12:00:33Z Cache saved with key: pnpm-modules-Linux-X64-node24.22.1-pnpm@10.34.6-abc",
				"2026-11-04T12:00:34Z Cache restored from key: playwright-Linux-def",
			].join("\n"),
		},
		[`${R}/jobs/24/logs`]: { body: "2026-11-04T12:00:03Z Cache restored from key: node-Linux-X64-24.22.1\n" },
		[`${R}/workflows/ci.yml/runs?status=completed&per_page=4`]: {
			body: {
				workflow_runs: [
					{ id: 3, created_at: t(0), run_attempt: 2, conclusion: "success" },
					{ id: 4, created_at: t(0), run_attempt: 1, conclusion: "failure" },
					{ id: 5, created_at: t(0), run_attempt: 3, conclusion: "success" },
					{ id: 6, created_at: t(0), run_attempt: 1, conclusion: "cancelled" },
				],
			},
		},
		[`${R}/runs/3/jobs?per_page=100`]: {
			body: {
				jobs: [
					{ id: 32, name: "domain (census part 3)", conclusion: "success", steps: [step("Domain tests", 1, 9)] },
					{ id: 33, name: "ci", conclusion: "success", steps: [step("Every check passed", 9, 10)] },
				],
			},
		},
		[`${R}/runs/3/attempts/1`]: { body: { id: 3, run_attempt: 1, conclusion: "failure" } },
		[`${R}/runs/3/attempts/1/jobs?per_page=100`]: {
			body: {
				jobs: [
					{
						id: 30,
						name: "domain (census part 3)",
						conclusion: "failure",
						steps: [step("Set up job", 0, 1), step("Domain tests", 1, 9, "failure"), step("Complete job", 9, 9)],
					},
					{ id: 31, name: "ci", conclusion: "failure", steps: [step("Every check passed", 9, 10, "failure")] },
				],
			},
		},
		[`${R}/runs/4/jobs?per_page=100`]: {
			body: {
				jobs: [
					{
						id: 40,
						name: "tooling",
						conclusion: "failure",
						steps: [
							step("Feature maps (routes, proofs and diagrams)", 1, 3, "failure"),
							step("QA preview tool", 3, 4, "failure"),
						],
					},
					{ id: 41, name: "docs", conclusion: "cancelled", steps: [step("Documentation checks", 1, 2, "cancelled")] },
				],
			},
		},
		[`${R}/runs/5/jobs?per_page=100`]: {
			body: {
				jobs: [{ id: 52, name: "domain (census part 3)", conclusion: "success", steps: [step("Domain tests", 1, 9)] }],
			},
		},
		[`${R}/runs/5/attempts/1`]: { body: { id: 5, run_attempt: 1, conclusion: "failure" } },
		[`${R}/runs/5/attempts/1/jobs?per_page=100`]: {
			body: {
				jobs: [
					{
						id: 50,
						name: "domain (census part 3)",
						conclusion: "failure",
						steps: [step("Domain tests", 1, 9, "failure")],
					},
					{ id: 51, name: "local stack", conclusion: "timed_out", steps: [] },
				],
			},
		},
		[`${R}/runs/6/jobs?per_page=100`]: {
			body: {
				jobs: [
					{ id: 60, name: "app", conclusion: "cancelled", steps: [step("Types", 1, 2, "cancelled")] },
					{ id: 61, name: "ci", conclusion: "failure", steps: [step("Every check passed", 2, 3, "failure")] },
				],
			},
		},
	};
	writeFileSync(join(root, "routes.json"), JSON.stringify(routes));
	const run = (...args: string[]) =>
		spawnSync(process.execPath, [tool, ...args], {
			encoding: "utf8",
			env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FAKE_GH: root },
		});
	const calls = () =>
		readFileSync(join(root, "calls.jsonl"), "utf8")
			.trim()
			.split("\n")
			.map((l) => JSON.parse(l) as string[]);
	return { root, gh: join(bin, "gh"), run, calls, close: () => rmSync(root, { recursive: true, force: true }) };
}

test("INV-ci-timing: ci-timing splits queue, setup and run per job, counts cache lines and totals per job name", () => {
	const f = fixture();
	try {
		const r = f.run("--last", "2", "--json");
		assert.equal(r.status, 0, r.stderr);
		assert.deepEqual(JSON.parse(r.stdout), {
			runs: [
				{
					id: 1,
					createdAt: t(0),
					attempts: 1,
					firstAttempt: { conclusion: null, failed: false, failedSteps: [] },
					jobs: [
						{ id: 11, name: "app", queueMs: 2000, setupMs: 11_000, runMs: 50_000, cacheHits: 2, cacheMisses: 1 },
						{ id: 12, name: "docs", queueMs: 5000, setupMs: 2000, runMs: null, cacheHits: null, cacheMisses: null },
					],
				},
				{
					id: 2,
					createdAt: t(0),
					attempts: 1,
					firstAttempt: { conclusion: null, failed: false, failedSteps: [] },
					jobs: [
						{ id: 21, name: "app", queueMs: 4000, setupMs: 4000, runMs: 10_000, cacheHits: 0, cacheMisses: 2 },
						{ id: 22, name: "docs", queueMs: 1000, setupMs: 1000, runMs: 3000, cacheHits: null, cacheMisses: null },
						{ id: 23, name: "tooling", queueMs: 3000, setupMs: 13_000, runMs: 21_000, cacheHits: 2, cacheMisses: 1 },
						{ id: 24, name: "ci", queueMs: 2000, setupMs: 3000, runMs: 4000, cacheHits: 1, cacheMisses: 0 },
					],
				},
			],
			totals: [
				{ name: "app", jobs: 2, queueMs: 6000, setupMs: 15_000, runMs: 60_000, cacheHits: 2, cacheMisses: 3 },
				{ name: "tooling", jobs: 1, queueMs: 3000, setupMs: 13_000, runMs: 21_000, cacheHits: 2, cacheMisses: 1 },
				{ name: "docs", jobs: 2, queueMs: 6000, setupMs: 3000, runMs: 3000, cacheHits: null, cacheMisses: null },
				{ name: "ci", jobs: 1, queueMs: 2000, setupMs: 3000, runMs: 4000, cacheHits: 1, cacheMisses: 0 },
			],
			firstAttempts: { runs: 2, cancelled: 0, failed: 0, rerun: 0, steps: [] },
		});
	} finally {
		f.close();
	}
});

test("INV-ci-timing: ci-timing counts first-attempt failures, reruns and each failing step from attempt 1's jobs", () => {
	const f = fixture();
	try {
		const r = f.run("--last", "4", "--json");
		assert.equal(r.status, 0, r.stderr);
		const out = JSON.parse(r.stdout);
		assert.deepEqual(
			out.runs.map((run: { id: number; attempts: number; firstAttempt: unknown; jobs: { id: number }[] }) => ({
				id: run.id,
				attempts: run.attempts,
				firstAttempt: run.firstAttempt,
				jobs: run.jobs.map((job) => job.id),
			})),
			[
				{
					id: 3,
					attempts: 2,
					firstAttempt: {
						conclusion: "failure",
						failed: true,
						failedSteps: ["domain (census part 3) / Domain tests"],
					},
					jobs: [32, 33],
				},
				{
					id: 4,
					attempts: 1,
					firstAttempt: {
						conclusion: "failure",
						failed: true,
						failedSteps: ["tooling / Feature maps (routes, proofs and diagrams)", "tooling / QA preview tool"],
					},
					jobs: [40, 41],
				},
				{
					id: 5,
					attempts: 3,
					firstAttempt: {
						conclusion: "failure",
						failed: true,
						failedSteps: ["domain (census part 3) / Domain tests", "local stack"],
					},
					jobs: [52],
				},
				{
					id: 6,
					attempts: 1,
					firstAttempt: { conclusion: "cancelled", failed: false, failedSteps: [] },
					jobs: [60, 61],
				},
			],
		);
		assert.deepEqual(out.firstAttempts, {
			runs: 4,
			cancelled: 1,
			failed: 3,
			rerun: 2,
			steps: [
				{ step: "domain (census part 3) / Domain tests", count: 2 },
				{ step: "local stack", count: 1 },
				{ step: "tooling / Feature maps (routes, proofs and diagrams)", count: 1 },
				{ step: "tooling / QA preview tool", count: 1 },
			],
		});
		const text = f.run("--last", "4");
		assert.equal(text.status, 0, text.stderr);
		assert.match(text.stdout, /^Run 3 \(.+, 2 attempt\(s\); first attempt failed\)$/m);
		assert.match(text.stdout, /^Run 6 \(.+, 1 attempt\(s\); first attempt cancelled\)$/m);
		assert.match(
			text.stdout,
			/^First attempts across 3 run\(s\) not cancelled \(1 cancelled\): 3 had a failed job, 2 were rerun$/m,
		);
		assert.match(text.stdout, /^ +2 {2}domain \(census part 3\) \/ Domain tests$/m);
		assert.match(text.stdout, /^ +1 {2}local stack$/m);
		assert.doesNotMatch(text.stdout, /Every check passed/);
	} finally {
		f.close();
	}
});

test("INV-ci-timing: ci-timing prints no data for a missing signal, never 0", () => {
	const f = fixture();
	try {
		const r = f.run("--last", "2");
		assert.equal(r.status, 0, r.stderr);
		const lines = r.stdout.split("\n");
		const docs = lines.find((l) => l.trimStart().startsWith("docs ") && l.includes("run   no data"));
		assert.ok(docs, r.stdout);
		assert.match(docs, /cache hits no data misses no data$/);
		assert.match(
			lines.find((l) => l.includes("app (2)")) ?? "",
			/queue +6\.0 s +setup +15\.0 s +run +1\.0 min +cache hits 2 misses 3$/,
		);
		assert.match(lines.find((l) => l.includes("docs (2)")) ?? "", /run +3\.0 s +cache hits no data misses no data$/);
	} finally {
		f.close();
	}
});

test("INV-ci-timing: ci-timing sends only GET reads to GitHub", () => {
	const f = fixture();
	try {
		assert.equal(f.run("--last", "2").status, 0);
		const calls = f.calls();
		assert.equal(calls.length, 9);
		for (const call of calls) {
			assert.deepEqual(call.slice(0, 3), ["api", "--method", "GET"]);
			const isLog = call.at(-1)?.endsWith("/logs");
			assert.deepEqual(call.slice(3, -1), isLog ? ["--allow-escape-sequences"] : []);
		}
		for (const write of [
			["--method", "POST"],
			["-X", "PATCH"],
			["-f", "a=b"],
			["-F", "a=b"],
			["--input", "x"],
		]) {
			const r = spawnSync(f.gh, ["api", ...write, "repos/x"], {
				encoding: "utf8",
				env: { ...process.env, FAKE_GH: f.root },
			});
			assert.equal(r.status, 99, write.join(" "));
		}
	} finally {
		f.close();
	}
});
