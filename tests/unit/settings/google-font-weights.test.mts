import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "../../..");
const SOURCE = join(ROOT, "apps/web/src");
const FONT_CALL = /\b([A-Z][A-Za-z0-9_]*)\(\s*\{[^}]*?\bweight:\s*\[([^\]]*)\]/g;

function sourceFiles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return sourceFiles(path);
		return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
	});
}

function fixedWeightLists(): string[] {
	return sourceFiles(SOURCE).flatMap((path) => {
		const text = readFileSync(path, "utf8");
		if (!text.includes('from "next/font/google"')) return [];
		return [...text.matchAll(FONT_CALL)]
			.filter(([, , weights]) => weights!.split(",").filter((weight) => weight.trim() !== "").length > 1)
			.map(([, font]) => `${relative(ROOT, path)}: ${font}`);
	});
}

const CAUSE =
	"Asking Google for several fixed weights of a variable font can return static copies built on the fly at " +
	"fonts.gstatic.com/l/font?kit=…&skey=… URLs. Turbopack's next/font replacer then fails the build with " +
	'"next/font/google queries have exactly one entry", first seen in CI run 47273598285; a rerun passed only ' +
	"when Google answered with /s/ URLs. Load a variable font as its whole range, or one fixed weight.";

test("no next/font/google call asks for several fixed weights", () => {
	const found = fixedWeightLists();
	assert.deepEqual(found, [], `${found.join(", ")} asks for several fixed weights. ${CAUSE}`);
});
