import assert from "node:assert/strict";
import { test } from "node:test";
import { changedSectionLabels, type EditorBlock } from "../../../apps/web/src/features/wiki/model.ts";

const section = (text: string, body: string): EditorBlock[] => [
	{ kind: "heading", level: 2, text },
	{ kind: "paragraph", text: body },
];

test("publish review keeps a removed section's body separate from the next unchanged heading", () => {
	const end = section("Visit", "Bring a friend");
	const before = [...section("Start", "Old"), ...section("Meet", "At noon"), ...end];
	const draft = [...section("Prepare", "New"), ...end];
	assert.deepEqual(changedSectionLabels(before, draft), [
		{
			label: "Prepare",
			prior: { heading: "Start", blocks: [before[1]] },
			current: { heading: "Prepare", blocks: [draft[1]] },
		},
		{ label: "Removed: Meet", prior: { heading: "Meet", blocks: [before[3]] } },
	]);
});

test("insertions have no previous text and body-only edits do not invent changed headings", () => {
	const before = section("Visit", "Old");
	const draft = section("Visit", "New");
	assert.deepEqual(changedSectionLabels(before, draft), []);
	const added = section("Prepare", "Check in");
	assert.deepEqual(changedSectionLabels(before, [...added, ...draft]), [
		{ label: "Prepare", current: { heading: "Prepare", blocks: added.slice(1) } },
	]);
});
