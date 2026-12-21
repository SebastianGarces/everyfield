import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const select = (await import(process.env.CI_SELECT_MODULE ?? "../select.ts")) as typeof import("../select.ts");
const { CHECKS, NO_CENSUS, RULES, censusDecision, parseCoverageMap, selectChecks, unreachable } = select;
type Selection = import("../select.ts").Selection;
type Context = import("../select.ts").Context;

const NOW = new Date("2026-11-09T12:00:00Z");
const TESTS = [
	".github/scripts/fail-forward.test.cjs",
	"ops/actionable-watch/test/io.test.mts",
	"ops/actionable-watch/test/observe.test.mts",
	"tests/workflow/dev.test.mjs",
	"tests/workflow/evry-evals-coverage.test.mjs",
	"tests/workflow/nightly.test.ts",
	"tests/workflow/role-prompts.test.mjs",
	"tests/workflow/server-logs.test.mjs",
	"tests/workflow/setup-step.test.mjs",
	"tests/workflow/stack.test.mjs",
	"tools/ci/tests/select.test.ts",
	"tools/qa/tests/qa.test.ts",
];
const context: Context = {
	testFiles: TESTS,
	now: NOW,
	unitTests: { "tests/unit/people/picker.test.mts": "@everyfield/domain" },
	packages: [
		{
			dir: "apps/web",
			name: "@everyfield/web",
			scripts: { "test:unit": "node --test ../../tests/unit/tasks/model.test.mjs" },
		},
		{
			dir: "packages/db",
			name: "@everyfield/db",
			scripts: {
				"test:unit": "node --test ../../tests/integration/db/*.test.mts",
				"test:db": "tsx --test ../../tests/integration/db/baseline.test.mts",
			},
		},
		{ dir: "packages/domain", name: "@everyfield/domain", scripts: { "test:db": "pnpm test:writes" } },
		{
			dir: "packages/evry",
			name: "@everyfield/evry",
			scripts: {
				"test:unit": "node --test ../../tests/evry/evals/*.test.mts",
				"test:db": "node --test ../../tests/evry/runtime/*.test.mts",
			},
		},
		{ dir: "packages/evry-scripted", name: "@everyfield/evry-scripted", scripts: { lint: "oxlint ." } },
		{ dir: "packages/ui", name: "@everyfield/ui", scripts: { lint: "eslint .", typecheck: "tsc --noEmit" } },
	],
};
const map = {
	head: "0123456789abcdef0123456789abcdef01234567",
	createdAt: "2026-11-08T03:00:00Z",
	tests: {
		".github/scripts/fail-forward.test.cjs": [".github/scripts/fail-forward.cjs"],
		"ops/actionable-watch/test/io.test.mts": ["ops/actionable-watch/io.mts", "ops/actionable-watch/observe.mts"],
		"ops/actionable-watch/test/observe.test.mts": ["ops/actionable-watch/observe.mts"],
		"tests/workflow/dev.test.mjs": ["scripts/browser.ts", "scripts/dev.ts"],
		"tests/workflow/evry-evals-coverage.test.mjs": [],
		"tests/workflow/nightly.test.ts": ["scripts/nightly.ts"],
		"tests/workflow/role-prompts.test.mjs": [],
		"tests/workflow/server-logs.test.mjs": [],
		"tests/workflow/setup-step.test.mjs": ["scripts/setup-step.mjs", "scripts/stack.mjs"],
		"tests/workflow/stack.test.mjs": ["scripts/stack.mjs"],
		"tools/ci/tests/select.test.ts": ["tools/ci/select.ts"],
		"tools/qa/tests/qa.test.ts": ["tools/qa/qa.ts", "tools/qa/store.ts"],
	},
};

function assertSelected(
	s: Selection,
	want: { checks: Record<string, string>; tests: Record<string, string>; filters?: string[] },
) {
	assert.equal(s.mode, "selected");
	assert.deepEqual(s.fullReasons, []);
	assert.deepEqual(
		s.checks,
		Object.fromEntries(
			Object.keys(CHECKS).map((id) => [
				id,
				id in want.checks
					? { run: true, reason: want.checks[id] }
					: { run: false, reason: "no changed path selects it" },
			]),
		),
	);
	assert.deepEqual(
		s.tests,
		Object.fromEntries(
			TESTS.map((f) => [
				f,
				f in want.tests ? { run: true, reason: want.tests[f] } : { run: false, reason: "no changed file reached it" },
			]),
		),
	);
	assert.deepEqual(s.packageFilters, want.filters ?? []);
}

function assertFull(s: Selection, reasons: string[]) {
	const why = `full run: ${reasons.join("; ")}`;
	assert.deepEqual(s, {
		mode: "full",
		fullReasons: reasons,
		checks: Object.fromEntries(Object.keys(CHECKS).map((id) => [id, { run: true, reason: why }])),
		tests: Object.fromEntries(TESTS.map((f) => [f, { run: true, reason: why }])),
		packageFilters: [],
	});
}

test("INV-ci-select: selection table: docs, one package, tools, lockfile, workflow file, unknown path, empty diff", async (t) => {
	await t.test("INV-ci-select: backend code selects the statement census and a docs-only change skips it", () => {
		for (const path of [
			"packages/domain/src/people/people.ts",
			"apps/web/src/server/jobs/mail.ts",
			"apps/web/src/features/people/server.ts",
			"apps/web/src/features/people/routes.tsx",
			"tests/integration/db/baseline.test.mts",
		]) {
			const want = { run: true, reason: `backend or database code: ${path}` };
			assert.deepEqual(selectChecks([path], map, context).checks.census, want);
			assert.deepEqual(censusDecision(["docs/plan/context.md", path]), want, "bin/dev census decides the same");
		}
		for (const path of ["docs/plan/context.md", "apps/web/src/features/people/PersonCard.tsx"])
			assert.deepEqual(censusDecision([path]), { run: false, reason: NO_CENSUS });
		assert.deepEqual(censusDecision([]), { run: false, reason: NO_CENSUS });
		assert.deepEqual(censusDecision(null), { run: true, reason: "the diff could not be read" });
	});
	await t.test("INV-ci-select: a docs-only change runs only the documentation check", () =>
		assertSelected(selectChecks(["docs/plan/context.md"], map, context), {
			checks: { docs: "documentation: docs/plan/context.md" },
			tests: {},
		}),
	);
	await t.test("INV-ci-select: a change in one package runs the package checks for it and its dependents", () =>
		assertSelected(selectChecks(["packages/ui/src/controls/Button.tsx"], map, context), {
			checks: {
				lint: "package source: packages/ui/src/controls/Button.tsx",
				typecheck: "package source: packages/ui/src/controls/Button.tsx",
				"test:unit": "package source: packages/ui/src/controls/Button.tsx",
				"test:db": "package source: packages/ui/src/controls/Button.tsx",
				"feature-maps": "feature map input: packages/ui/src/controls/Button.tsx",
			},
			tests: {},
			filters: ["...@everyfield/ui"],
		}),
	);
	await t.test("INV-ci-select: a database package change runs its package checks, the database tests too", () =>
		assertSelected(selectChecks(["packages/db/src/client.ts"], map, context), {
			checks: {
				lint: "package source: packages/db/src/client.ts",
				typecheck: "package source: packages/db/src/client.ts",
				"test:unit": "package source: packages/db/src/client.ts",
				"test:db": "package source: packages/db/src/client.ts",
				"feature-maps": "feature map input: packages/db/src/client.ts",
				census: "backend or database code: packages/db/src/client.ts",
			},
			tests: {},
			filters: ["...@everyfield/db"],
		}),
	);
	await t.test("INV-ci-select: a tools/qa source change runs only the tests that reached it", () =>
		assertSelected(selectChecks(["tools/qa/store.ts"], map, context), {
			checks: { "tools-qa": "runs tools/qa/tests/qa.test.ts" },
			tests: { "tools/qa/tests/qa.test.ts": "reached tools/qa/store.ts" },
		}),
	);
	await t.test("INV-ci-select: a tools/ci support file runs its suite", () =>
		assertSelected(selectChecks(["tools/ci/tests/fixture.json"], map, context), {
			checks: { "tools-ci": "runs tools/ci/tests/select.test.ts" },
			tests: { "tools/ci/tests/select.test.ts": "CI tool test support: tools/ci/tests/fixture.json" },
		}),
	);
	await t.test("INV-ci-select: an actionable watcher source change runs the ops-watch suite and nothing else", () =>
		assertSelected(selectChecks(["ops/actionable-watch/io.mts"], map, context), {
			checks: {
				"ops-watch": "runs ops/actionable-watch/test/io.test.mts; runs ops/actionable-watch/test/observe.test.mts",
			},
			tests: {
				"ops/actionable-watch/test/io.test.mts":
					"reached ops/actionable-watch/io.mts; actionable watcher: ops/actionable-watch/io.mts",
				"ops/actionable-watch/test/observe.test.mts": "actionable watcher: ops/actionable-watch/io.mts",
			},
		}),
	);
	await t.test("INV-ci-select: the lockfile runs everything", () =>
		assertFull(selectChecks(["pnpm-lock.yaml"], map, context), ["pnpm-lock.yaml is a shared input"]),
	);
	await t.test("INV-ci-select: a workflow file runs everything", () =>
		assertFull(selectChecks([".github/workflows/ci.yml"], map, context), [
			".github/workflows/ci.yml is a shared input",
		]),
	);
	await t.test("INV-ci-select: a path no rule covers runs everything", () =>
		assertFull(selectChecks(["ops/maintenance/cli.mts"], map, context), ["no rule covers ops/maintenance/cli.mts"]),
	);
	await t.test("INV-ci-select: an empty diff runs everything", () =>
		assertFull(selectChecks([], map, context), ["the diff is empty, so nothing narrows the run"]),
	);
});

test("INV-ci-select: the map selects through child-process coverage and package tests reach their owners", async (t) => {
	await t.test("INV-ci-select: a changed source file selects every test file that reached it", () =>
		assertSelected(selectChecks(["scripts/dev.ts", ".github/scripts/fail-forward.cjs"], map, context), {
			checks: {
				workflow: "runs tests/workflow/dev.test.mjs",
				"github-scripts": "runs .github/scripts/fail-forward.test.cjs",
			},
			tests: {
				"tests/workflow/dev.test.mjs": "reached scripts/dev.ts",
				".github/scripts/fail-forward.test.cjs": "reached .github/scripts/fail-forward.cjs",
			},
		}),
	);
	await t.test("INV-ci-select: a test file the map has never seen always runs", () => {
		const { "tests/workflow/dev.test.mjs": _, ...older } = map.tests;
		assertSelected(selectChecks(["docs/a.md"], { ...map, tests: older }, context), {
			checks: { docs: "documentation: docs/a.md", workflow: "runs tests/workflow/dev.test.mjs" },
			tests: { "tests/workflow/dev.test.mjs": "not in the coverage map from 0123456789ab" },
		});
	});
	await t.test("INV-ci-select: a package test outside its package runs the owning package's checks", () =>
		assertSelected(selectChecks(["tests/integration/db/unit.test.mts"], map, context), {
			checks: {
				lint: "package test outside its package: tests/integration/db/unit.test.mts",
				typecheck: "package test outside its package: tests/integration/db/unit.test.mts",
				"test:unit": "package test outside its package: tests/integration/db/unit.test.mts",
				"test:db": "package test outside its package: tests/integration/db/unit.test.mts",
				"feature-maps": "feature map input: tests/integration/db/unit.test.mts",
				"ci-coverage": "package test outside its package: tests/integration/db/unit.test.mts",
				census: "backend or database code: tests/integration/db/unit.test.mts",
			},
			tests: {},
			filters: ["...@everyfield/db"],
		}),
	);
	await t.test("INV-ci-select: a tests/evry database test runs the checks of the package whose test:db names it", () =>
		assertSelected(selectChecks(["tests/evry/runtime/turn.test.mts"], map, context), {
			checks: {
				lint: "package test outside its package: tests/evry/runtime/turn.test.mts",
				typecheck: "package test outside its package: tests/evry/runtime/turn.test.mts",
				"test:unit": "package test outside its package: tests/evry/runtime/turn.test.mts",
				"test:db": "package test outside its package: tests/evry/runtime/turn.test.mts",
				"feature-maps": "feature map input: tests/evry/runtime/turn.test.mts",
				"ci-coverage": "package test outside its package: tests/evry/runtime/turn.test.mts",
			},
			tests: {},
			filters: ["...@everyfield/evry"],
		}),
	);
	await t.test("INV-ci-select: a tests/unit test runs the checks of the package whose test:unit names it", () =>
		assertSelected(selectChecks(["tests/unit/tasks/model.test.mjs"], map, context), {
			checks: {
				lint: "package test outside its package: tests/unit/tasks/model.test.mjs",
				typecheck: "package test outside its package: tests/unit/tasks/model.test.mjs",
				"test:unit": "package test outside its package: tests/unit/tasks/model.test.mjs",
				"test:db": "package test outside its package: tests/unit/tasks/model.test.mjs",
				"feature-maps": "feature map input: tests/unit/tasks/model.test.mjs",
				"ci-coverage": "package test outside its package: tests/unit/tasks/model.test.mjs",
			},
			tests: {},
			filters: ["...@everyfield/web"],
		}),
	);
	await t.test(
		"INV-ci-select: a tests/unit test no script names runs the checks of the package test-unit finds it for",
		() =>
			assertSelected(selectChecks(["tests/unit/people/picker.test.mts"], map, context), {
				checks: {
					lint: "package test outside its package: tests/unit/people/picker.test.mts",
					typecheck: "package test outside its package: tests/unit/people/picker.test.mts",
					"test:unit": "package test outside its package: tests/unit/people/picker.test.mts",
					"test:db": "package test outside its package: tests/unit/people/picker.test.mts",
					"feature-maps": "feature map input: tests/unit/people/picker.test.mts",
					"ci-coverage": "package test outside its package: tests/unit/people/picker.test.mts",
				},
				tests: {},
				filters: ["...@everyfield/domain"],
			}),
	);
});

test("INV-ci-select: the scripted Evry model runs the Evry and domain suites that use it, not only its own checks", () => {
	const why =
		"package source: packages/evry-scripted/src/scripted.ts; scripted Evry model and the suites that run it: packages/evry-scripted/src/scripted.ts";
	assertSelected(selectChecks(["packages/evry-scripted/src/scripted.ts"], map, context), {
		checks: {
			lint: why,
			typecheck: why,
			"test:unit": why,
			"test:db": why,
			"feature-maps": "feature map input: packages/evry-scripted/src/scripted.ts",
		},
		tests: {},
		filters: ["...@everyfield/domain", "...@everyfield/evry", "...@everyfield/evry-scripted"],
	});
});

test("INV-ci-select: tests that read files as text are selected when those files change", async (t) => {
	await t.test("INV-ci-select: an adapter operation runs the eval coverage guard as well as its package checks", () =>
		assertSelected(selectChecks(["packages/evry/src/adapters/people/reads/list.ts"], map, context), {
			checks: {
				lint: "package source: packages/evry/src/adapters/people/reads/list.ts",
				typecheck: "package source: packages/evry/src/adapters/people/reads/list.ts",
				"test:unit": "package source: packages/evry/src/adapters/people/reads/list.ts",
				"test:db": "package source: packages/evry/src/adapters/people/reads/list.ts",
				"feature-maps": "feature map input: packages/evry/src/adapters/people/reads/list.ts",
				workflow: "runs tests/workflow/evry-evals-coverage.test.mjs",
			},
			tests: {
				"tests/workflow/evry-evals-coverage.test.mjs":
					"adapter operations and their eval cases: packages/evry/src/adapters/people/reads/list.ts",
			},
			filters: ["...@everyfield/evry"],
		}),
	);
	await t.test("INV-ci-select: an eval case file no package script names runs everything, the guard included", () =>
		assertFull(selectChecks(["tests/evry/evals/classify.cases.json"], map, context), [
			"no package owns tests/evry/evals/classify.cases.json",
		]),
	);
	await t.test("INV-ci-select: the preview config runs both tests that read it", () =>
		assertSelected(selectChecks(["scripts/preview.json"], map, context), {
			checks: { workflow: "runs tests/workflow/setup-step.test.mjs; runs tests/workflow/stack.test.mjs" },
			tests: {
				"tests/workflow/stack.test.mjs": "preview config: scripts/preview.json",
				"tests/workflow/setup-step.test.mjs": "preview config: scripts/preview.json",
			},
		}),
	);
	await t.test("INV-ci-select: a web app change runs the dev-server log test", () =>
		assertSelected(selectChecks(["apps/web/src/features/settings/actions.ts"], map, context), {
			checks: {
				lint: "package source: apps/web/src/features/settings/actions.ts",
				typecheck: "package source: apps/web/src/features/settings/actions.ts",
				"test:unit": "package source: apps/web/src/features/settings/actions.ts",
				"test:db": "package source: apps/web/src/features/settings/actions.ts",
				"feature-maps": "feature map input: apps/web/src/features/settings/actions.ts",
				census: "backend or database code: apps/web/src/features/settings/actions.ts",
				workflow: "runs tests/workflow/server-logs.test.mjs",
			},
			tests: {
				"tests/workflow/server-logs.test.mjs": "web app under a dev server: apps/web/src/features/settings/actions.ts",
			},
			filters: ["...@everyfield/web"],
		}),
	);
	await t.test("INV-ci-select: a feature map or the operation catalog runs the feature-maps check", () => {
		const featureMap = "apps/web/src/features/people/feature-map.json";
		const catalog = "docs/catalog/operations.json";
		assertSelected(selectChecks([featureMap, catalog], map, context), {
			checks: {
				lint: `package source: ${featureMap}`,
				typecheck: `package source: ${featureMap}`,
				"test:unit": `package source: ${featureMap}`,
				"test:db": `package source: ${featureMap}`,
				docs: `documentation: ${catalog}`,
				"feature-maps": `feature map input: ${featureMap}; feature map input: ${catalog}`,
				workflow: "runs tests/workflow/server-logs.test.mjs",
			},
			tests: { "tests/workflow/server-logs.test.mjs": `web app under a dev server: ${featureMap}` },
			filters: ["...@everyfield/web"],
		});
	});
	await t.test("INV-ci-select: a file read as text, or under a listed directory, reaches the test via the map", () =>
		assertSelected(
			selectChecks(
				["tools/qa/qa-preview.md", "tools/qa/fixtures/new.json"],
				{
					...map,
					tests: { ...map.tests, "tools/qa/tests/qa.test.ts": ["tools/qa/fixtures/", "tools/qa/qa-preview.md"] },
				},
				context,
			),
			{
				checks: { "tools-qa": "runs tools/qa/tests/qa.test.ts" },
				tests: {
					"tools/qa/tests/qa.test.ts": "reached tools/qa/qa-preview.md; reached tools/qa/fixtures/new.json",
				},
			},
		),
	);
});

test("INV-ci-select: fail safe: each doubt runs every check, with the reason", async (t) => {
	const cases: [string, string[] | null, Parameters<typeof selectChecks>[1], string][] = [
		["an unreadable diff", null, map, "the diff could not be read"],
		["a path with no rule", [".claude/settings.json"], map, "no rule covers .claude/settings.json"],
		["a new test file", ["tools/ci/tests/new.test.ts"], map, "test file tools/ci/tests/new.test.ts is new or changed"],
		[
			"a changed test file",
			["tests/workflow/dev.test.mjs"],
			map,
			"test file tests/workflow/dev.test.mjs is new or changed",
		],
		["a missing map", ["scripts/dev.ts"], parseCoverageMap(null), "the coverage map is missing"],
		["an unreadable map", ["scripts/dev.ts"], parseCoverageMap("{not json"), "the coverage map is not JSON"],
		[
			"a map with no tests",
			["scripts/dev.ts"],
			parseCoverageMap('{"head":"a","createdAt":"2026-11-08T00:00:00Z"}'),
			"the coverage map has no tests",
		],
		[
			"a map over 7 days old",
			["scripts/dev.ts"],
			{ ...map, createdAt: "2026-11-02T11:59:59Z" },
			"the coverage map from 2026-11-02T11:59:59Z is over 7 days old",
		],
		["pnpm-lock.yaml", ["pnpm-lock.yaml"], map, "pnpm-lock.yaml is a shared input"],
		["the root package.json", ["package.json"], map, "package.json is a shared input"],
		["pnpm-workspace.yaml", ["pnpm-workspace.yaml"], map, "pnpm-workspace.yaml is a shared input"],
		["tsconfig.base.json", ["tsconfig.base.json"], map, "tsconfig.base.json is a shared input"],
		["a root config file", [".prettierrc"], map, ".prettierrc is a shared input"],
		[
			"a workflow file",
			[".github/workflows/fail-forward.yml"],
			map,
			".github/workflows/fail-forward.yml is a shared input",
		],
		["the selector and its rules", ["tools/ci/select.ts"], map, "tools/ci/select.ts is a shared input"],
		[
			"a package test no package script names",
			["tests/integration/helpers/x.ts"],
			map,
			"no package owns tests/integration/helpers/x.ts",
		],
	];
	for (const [name, changed, m, reason] of cases)
		await t.test(name, () => assertFull(selectChecks(changed, m, context), [reason]));
	await t.test("INV-ci-select: a map exactly 7 days old still selects", () =>
		assert.equal(selectChecks(["docs/a.md"], { ...map, createdAt: "2026-11-02T12:00:00Z" }, context).mode, "selected"),
	);
	await t.test("INV-ci-select: one doubtful path among narrow ones still runs everything", () =>
		assertFull(selectChecks(["docs/a.md", "ops/x.mts", "scripts/dev.ts"], map, context), ["no rule covers ops/x.mts"]),
	);
});

test("INV-ci-select: reachability lint: every selectable test file and configured check can be reached", () => {
	const root = fileURLToPath(new URL("../../..", import.meta.url));
	const listed = spawnSync("git", ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
		encoding: "utf8",
	});
	assert.equal(listed.status, 0);
	assert.deepEqual(unreachable(listed.stdout.split("\0").filter(Boolean)), []);
	assert.deepEqual(
		unreachable([
			"tools/ci/tests/new.test.mjs",
			"tests/workflow/sub/deep.test.mjs",
			"tests/workflow/check.test.ts",
			"tests/workflow/containers-agent.test.ts",
			"tests/workflow/containers.test.ts",
			"tests/workflow/cron-cadence.test.mjs",
			"tests/workflow/dev.test.mjs",
			"tests/workflow/evry-evals-coverage.test.mjs",
			"tests/workflow/formal.test.ts",
			"tests/workflow/integration-timing.test.mjs",
			"tests/workflow/lint-rule-coverage.test.mjs",
			"tests/workflow/lint-rules.test.mjs",
			"tests/workflow/nightly.test.ts",
			"tests/workflow/role-prompts.test.mjs",
			"tests/workflow/server-logs.test.mjs",
			"tests/workflow/setup-step.test.mjs",
			"tests/workflow/stack.test.mjs",
		]),
		[
			"tools/ci/tests/new.test.mjs is a test file no suite runs; widen a suite's files in tools/ci/select.ts",
			"tests/workflow/sub/deep.test.mjs is a test file no suite runs; widen a suite's files in tools/ci/select.ts",
		],
	);
	assert.deepEqual(
		unreachable(
			[
				...TESTS,
				"tests/workflow/check.test.ts",
				"tests/workflow/containers-agent.test.ts",
				"tests/workflow/containers.test.ts",
				"tests/workflow/cron-cadence.test.mjs",
				"tests/workflow/formal.test.ts",
				"tests/workflow/integration-timing.test.mjs",
				"tests/workflow/lint-rule-coverage.test.mjs",
				"tests/workflow/lint-rules.test.mjs",
			],
			RULES.filter((rule) => !rule.checks?.includes("docs")),
		),
		["check docs is selected by no rule"],
	);
	assert.deepEqual(unreachable([]), [
		'rule "role prompts and evf roles" names tests/workflow/role-prompts.test.mjs, which no suite runs',
		'rule "dev command" names tests/workflow/dev.test.mjs, which no suite runs',
		'rule "formal checks" names tests/workflow/formal.test.ts, which no suite runs',
		'rule "preview config" names tests/workflow/stack.test.mjs, which no suite runs',
		'rule "preview config" names tests/workflow/setup-step.test.mjs, which no suite runs',
		'rule "adapter operations and their eval cases" names tests/workflow/evry-evals-coverage.test.mjs, which no suite runs',
		'rule "web app under a dev server" names tests/workflow/server-logs.test.mjs, which no suite runs',
		'rule "lint rules and their baselines" names tests/workflow/lint-rules.test.mjs, which no suite runs',
		'rule "lint rule coverage" names tests/workflow/lint-rule-coverage.test.mjs, which no suite runs',
		'rule "integration timing guard" names tests/workflow/integration-timing.test.mjs, which no suite runs',
		'rule "cron schedule" names tests/workflow/cron-cadence.test.mjs, which no suite runs',
		'rule "coverage read tracer" names tests/workflow/nightly.test.ts, which no suite runs',
		'rule "task containers, their sweep and the scratch Postgres" names tests/workflow/containers.test.ts, which no suite runs',
		'rule "task containers, their sweep and the scratch Postgres" names tests/workflow/containers-agent.test.ts, which no suite runs',
		'rule "task containers, their sweep and the scratch Postgres" names tests/workflow/check.test.ts, which no suite runs',
	]);
});

test("INV-ci-select: the sweep, the label helper and the scratch Postgres select their tests", () => {
	for (const path of ["containers.ts", "containers-command.ts", "scratch-postgres.ts", "throwaway-postgres.ts"]) {
		const tests = RULES.filter((rule) => rule.paths.includes(`scripts/${path}`)).flatMap((rule) => rule.tests ?? []);
		for (const name of ["containers", "containers-agent", "check"])
			assert.ok(tests.includes(`tests/workflow/${name}.test.ts`), `${path} selects ${name}`);
	}
});
