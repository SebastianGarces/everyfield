import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SOURCE = fileURLToPath(new URL("../select.ts", import.meta.url));
const SUITE = fileURLToPath(new URL("./select.test.ts", import.meta.url));
const LINE = "for (const test of reached) add(testWhy, test, `reached ${path}`);";

test("INV-ci-select: a selection that drops the tests reaching a changed file fails the selection tests", (t) => {
	const source = readFileSync(SOURCE, "utf8");
	assert.equal(source.split(LINE).length, 2, "select.ts adds each reaching test exactly once");
	const dir = mkdtempSync(join(tmpdir(), "evf-sabotage-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const broken = join(dir, "select.ts");
	writeFileSync(broken, source.replace(LINE, "/* sabotaged: reaching tests dropped */"));

	const env = Object.fromEntries(
		Object.entries(process.env).filter(([k]) => k !== "CI_SELECT_MODULE" && k !== "NODE_TEST_CONTEXT"),
	);
	const sabotaged = spawnSync(process.execPath, ["--test", "--test-reporter=spec", SUITE], {
		encoding: "utf8",
		env: { ...env, CI_SELECT_MODULE: broken },
	});
	assert.notEqual(sabotaged.status, 0, `the selection tests pass on a sabotaged selection:\n${sabotaged.stdout}`);
	assert.match(
		sabotaged.stdout,
		/✖ INV-ci-select: a tools\/qa source change runs only the tests that reached it/,
		sabotaged.stdout,
	);
	assert.match(
		sabotaged.stdout,
		/✖ INV-ci-select: a changed source file selects every test file that reached it/,
		sabotaged.stdout,
	);
	const real = spawnSync(process.execPath, ["--test", "--test-reporter=spec", SUITE], { encoding: "utf8", env });
	assert.equal(real.status, 0, real.stdout);
});
