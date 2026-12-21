import "../support/check-local.mts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = new URL("../../", import.meta.url);
const path = (relative) => fileURLToPath(new URL(relative, root));
const NAME = "[a-z][A-Za-z]*(?:\\.[a-z][A-Za-z]*)+";

function discoverOperations() {
	const found = new Set();
	const adapters = path("packages/evry/src/adapters/");
	for (const group of readdirSync(adapters, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
		for (const kind of ["reads", "commands"]) {
			let files;
			try {
				files = readdirSync(`${adapters}${group.name}/${kind}`).filter((f) => /\.ts$/.test(f) && !/\.test\./.test(f));
			} catch {
				continue;
			}
			for (const file of files) {
				const source = readFileSync(`${adapters}${group.name}/${kind}/${file}`, "utf8");
				for (const chunk of source.split(/^export /m).slice(1)) {
					for (const m of chunk.matchAll(new RegExp(`\\boperation:\\s*"(${NAME})"\\s*,`, "g"))) found.add(m[1]);
					for (const m of chunk.matchAll(new RegExp(`\\b[A-Za-z]\\w*\\(\\s*"(${NAME})"\\s*\\)`, "g"))) found.add(m[1]);
				}
			}
		}
	}
	return [...found].sort();
}

function discoverCatalogTools() {
	const source = readFileSync(path("packages/evry/src/catalog/catalog.ts"), "utf8");
	return [...source.matchAll(/^export const \w+\s*=\s*"(evry\.[a-z][A-Za-z]*)"/gm)].map((m) => m[1]).sort();
}

function registered() {
	const script = `
		const catalog = await import(${JSON.stringify(path("packages/evry/src/catalog/catalog.ts"))});
		const writes = await import(${JSON.stringify(path("packages/evry/src/proposals/store.ts"))});
		console.log(JSON.stringify({
			operations: [...Object.values(catalog.READ_DOMAINS).flat().map((a) => a.operation), ...Object.keys(writes.REVIEWED_WRITES)].sort(),
			tools: Object.values(catalog).filter((v) => typeof v === "string" && v.startsWith("evry.")).sort(),
		}));`;
	const out = execFileSync(process.execPath, ["--conditions=react-server", "--input-type=module", "-e", script], {
		encoding: "utf8",
	});
	return JSON.parse(out);
}

function coveredOperations() {
	const dir = path("tests/evry/evals/");
	const covered = new Set();
	for (const file of readdirSync(dir).filter((f) => f.endsWith(".cases.json"))) {
		const walk = (node) => {
			if (Array.isArray(node)) node.forEach(walk);
			else if (node && typeof node === "object") {
				if (typeof node.operation === "string") covered.add(node.operation);
				Object.values(node).forEach(walk);
			}
		};
		walk(JSON.parse(readFileSync(`${dir}${file}`, "utf8")));
	}
	return covered;
}

function coverageProblems(operations, covered) {
	return operations
		.filter((op) => !covered.has(op))
		.map(
			(op) =>
				`${op} has no eval case: record one in tests/evry/evals/*.cases.json (.agents/skills/test-standard/SKILL.md)`,
		);
}

test("INV-OPS102: discovery finds exactly the operations and catalog tools the package registers", () => {
	const { operations, tools } = registered();
	assert.deepEqual(discoverOperations(), operations);
	assert.deepEqual(discoverCatalogTools(), tools);
});

test("INV-OPS102: every adapter operation and catalog tool has an eval case", () => {
	const names = [...discoverOperations(), ...discoverCatalogTools()];
	assert.deepEqual(coverageProblems(names, coveredOperations()), []);
});

test("INV-OPS102: an uncovered operation or catalog tool fails by name", () => {
	assert.deepEqual(coverageProblems(["people.a", "people.b", "evry.pickRows"], new Set(["people.a"])), [
		"people.b has no eval case: record one in tests/evry/evals/*.cases.json (.agents/skills/test-standard/SKILL.md)",
		"evry.pickRows has no eval case: record one in tests/evry/evals/*.cases.json (.agents/skills/test-standard/SKILL.md)",
	]);
});
