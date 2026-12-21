import "../../tests/support/check-local.mts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const run = fileURLToPath(new URL("./run", import.meta.url));

for (const args of [
	["/network", "network"],
	["/settings/church", "settings/church", "--persona", "member"],
	["/settings/seats", "settings/seats", "--persona", "member"],
	["/wiki/t1033-missing-article", "wiki"],
	["/wiki/t1033-missing-article/edit", "wiki-edit"],
]) {
	test("INV-fidelity: refuse to score unavailable content at " + args[0], () => {
		const result = spawnSync(run, args, { encoding: "utf8" });
		assert.equal(result.status, 1, result.stdout);
		assert.match(result.stderr, /unavailable for this persona/i);
		assert.doesNotMatch(result.stdout + result.stderr, /%/);
	});
}

for (const args of [
	["/network", "network", "--persona", "network"],
	["/settings/church", "settings/church", "--persona", "owner"],
]) {
	test("INV-fidelity: score permitted content at " + args[0], () => {
		const result = spawnSync(run, args, { encoding: "utf8" });
		assert.equal(result.status, 0, result.stderr);
		assert.match(result.stdout, /Goal [\d.]+%/);
	});
}
