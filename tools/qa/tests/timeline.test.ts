import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { publish } from "../publish.mjs";
import { timeline } from "../timeline.mjs";

test("INV-qa: concurrent runs allocate distinct QAV IDs and preserve earlier clips, screenshots, and timed issues", async (t) => {
	const root = mkdtempSync(join(tmpdir(), "qa-video-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const run = {
		id: "qa-2026-12-14-sample",
		title: "Sample",
		started_at: "2026-12-14T05:00:00Z",
		base_url: "http://127.0.0.1:3000",
		build: "a".repeat(40),
	};
	function clip(seat: string) {
		return {
			title: "Edit People",
			description: "Change a summary.",
			seat,
			scenario: "people-edit",
			check_id: "G12",
			viewport: "desktop",
			file: seat + "-people-edit-G12.mp4",
			duration_s: 100,
			recorded_at: run.started_at,
		};
	}
	function video() {
		const output = join(mkdtempSync(join(root, ".capture-")), "video.mp4");
		writeFileSync(output, "video");
		return output;
	}
	let clock = 57000;
	const index = timeline(() => clock);
	index.step("Open People");
	clock += 54450;
	index.problem("Save is disabled");
	const marks = index.finish(90000, 100);
	const markdown = join(root, run.id, "index.md");
	const manifest = join(root, run.id, "manifest.json");
	const first = { ...clip("seat1"), screenshot: "people.png" };
	const output = video();
	const scratch = dirname(output);
	writeFileSync(join(scratch, first.screenshot), "image");
	const paths = await publish(root, run, first, marks, output);
	rmSync(scratch, { recursive: true });
	assert.deepEqual(paths, [join(root, run.id, "seat1-people-edit-G12.mp4"), markdown, manifest]);
	rmSync(join(root, ".last-id"));
	const other = { ...run, id: "qa-2026-12-14-other" };
	await Promise.all(
		[run, other].map((target) =>
			promisify(execFile)(process.execPath, [
				"--input-type=module",
				"-e",
				`import {publish} from "${new URL("../publish.mjs", import.meta.url).href}";
		await publish(...JSON.parse(process.argv[1]))`,
				JSON.stringify([root, target, clip("seat2"), [], video()]),
			]),
		),
	);
	const data = JSON.parse(readFileSync(manifest, "utf8"));
	const second = JSON.parse(readFileSync(join(root, other.id, "manifest.json"), "utf8"));
	assert.deepEqual([data.recordings[1].id, second.recordings[0].id].sort(), ["QAV-002", "QAV-003"]);
	assert.deepEqual(data, {
		version: 1,
		run,
		recordings: [
			{ id: "QAV-001", ...first, issues: [{ at_s: 60.5, text: "Save is disabled" }] },
			{ id: data.recordings[1].id, ...clip("seat2"), issues: [] },
		],
	});
	const review = readFileSync(markdown, "utf8");
	for (const [file, content] of [
		[first.file, "video"],
		[first.screenshot, "image"],
	] as const) {
		assert.equal(readFileSync(join(root, run.id, file), "utf8"), content);
		assert.ok(review.includes("](" + file + ")"));
	}
	assert.match(
		review,
		/seat1-people-edit-G12.mp4.*00:00  Open People.*01:00  \*\*Problem\*\* — Save is disabled.*seat2-people-edit-G12.mp4.*No problems observed/s,
	);
	await assert.rejects(publish(root, run, clip("seat1"), marks, video()), /Already recorded/);
	assert.deepEqual(JSON.parse(readFileSync(manifest, "utf8")), data);
});
