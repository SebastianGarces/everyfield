import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const run = fileURLToPath(new URL("./run", import.meta.url));

for (const args of [
	["/network", "network"],
	["/settings/seats", "settings/seats", "--persona", "member"],
]) {
	test("BUG-cac6f4a4c: refuse to score a locked " + args[0], () => {
		const result = spawnSync(run, args, { encoding: "utf8" });
		assert.equal(result.status, 1, result.stdout);
		assert.match(result.stderr, /unavailable for this persona/i);
		assert.doesNotMatch(result.stdout, /%/);
	});
}

test("BUG-cac6f4a4c: score the permitted Network directory", () => {
	const result = spawnSync(run, ["/network", "network", "--persona", "network"], { encoding: "utf8" });
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /Goal [\d.]+%/);
});
