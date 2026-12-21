import "../../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { encode } from "../encode.mjs";

test("BUG-964488948: light gray stays distinct from white through VP8 and captioned MP4", (t) => {
	if (spawnSync("ffmpeg", ["-version"]).error) return t.skip("Requires local recording tools");
	const dir = mkdtempSync(join(tmpdir(), "qa-color-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const caption = join(dir, "caption.png");
	function frame(...args: string[]) {
		return execFileSync("ffmpeg", ["-v", "error", ...args]);
	}
	frame("-f", "lavfi", "-i", "color=black:s=128x48", "-frames:v", "1", caption);
	for (const range of ["pc", "tv"]) {
		const webm = join(dir, range + ".webm");
		const mp4 = join(dir, range + ".mp4");
		frame(
			"-f",
			"lavfi",
			"-i",
			"color=0xf2f4f7:s=128x64,drawbox=x=64:w=64:h=64:c=white:t=fill,scale=out_range=" + range,
			"-frames:v",
			"1",
			"-c:v",
			"libvpx",
			"-color_range",
			range,
			webm,
		);
		encode(webm, caption, mp4);
		const pixels = frame("-i", mp4, "-pix_fmt", "rgb24", "-f", "rawvideo", "-");
		for (const [x, expected] of [
			[32, [242, 244, 247]],
			[96, [255, 255, 255]],
		] as const) {
			const start = (80 * 128 + x) * 3;
			expected.forEach((value, i) =>
				assert.ok(
					Math.abs(pixels.readUInt8(start + i) - value) <= 4,
					range + " " + pixels.subarray(start, start + 3).toString("hex"),
				),
			);
		}
	}
});
