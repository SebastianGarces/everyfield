import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

const contracts = createRequire(new URL("../../../packages/contracts/package.json", import.meta.url));
const { counted, countWord, namesText } = (await import(
	pathToFileURL(contracts.resolve("@everyfield/contracts/common")).href
)) as typeof import("../../../packages/contracts/src/common/index.ts");

test("counted writes the number and the word, grouping digits from 1,000", () => {
	assert.deepEqual(
		[0, 1, 2, 1234].map((n) => counted(n, "task")),
		["0 tasks", "1 task", "2 tasks", "1,234 tasks"],
	);
	assert.deepEqual(
		[0, 1, 2, 1234].map((n) => counted(n, "person", "people")),
		["0 people", "1 person", "2 people", "1,234 people"],
	);
});

test("countWord writes only the word for the count", () => {
	assert.deepEqual(
		[0, 1, 2, 1234].map((n) => countWord(n, "task")),
		["tasks", "task", "tasks", "tasks"],
	);
	assert.deepEqual(
		[0, 1, 2, 1234].map((n) => countWord(n, "person", "people")),
		["people", "person", "people", "people"],
	);
});

test("namesText quotes up to three names and counts the rest, even past the names it was given", () => {
	assert.deepEqual(
		[[["A"]], [["A", "B"]], [["A", "B", "C"]], [["A", "B", "C", "D", "E"]], [["A", "B", "C"], 12]].map(
			([names, total]) => namesText(names as string[], total as number | undefined),
		),
		["“A”", "“A” and “B”", "“A”, “B” and “C”", "“A”, “B”, “C” and 2 more", "“A”, “B”, “C” and 9 more"],
	);
});
