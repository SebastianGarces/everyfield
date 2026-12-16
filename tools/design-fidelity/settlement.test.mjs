import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

// Use a disposable reference under the checkout so the CLI still finds the seeded app.
function redraw(t, change, width = 439) {
	const cwd = mkdtempSync(resolve("tools/design-fidelity/fixture-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	mkdirSync(join(cwd, "design"));
	const file = "design/everyfield-ui.html";
	const fixture = `<script>
		const surface = document.createElement("div");
		surface.style.cssText = "position:fixed;inset:0;background:white;z-index:2147483647";
		const line = document.createElement("div");
		line.style.cssText = "width:${width}px;height:1px;background:black";
		surface.append(line);
		document.body.append(surface);
		let alternate = false;
		new MutationObserver(records => {
			for (const record of records) for (const node of record.addedNodes) {
				if (node.tagName !== "STYLE") continue;
				alternate = !alternate;
				${change}
			}
		}).observe(document.head, { childList: true });
	</script>`;
	writeFileSync(join(cwd, file), readFileSync(file, "utf8") + fixture);
	return spawnSync(
		resolve("bin/dev"),
		[
			"browser",
			"run",
			"--",
			process.execPath,
			resolve("tools/design-fidelity/main.mjs"),
			"/settings/church",
			"settings/church",
		],
		{ cwd, encoding: "utf8" },
	);
}

test("BUG-584e3d24f: score after a five-level redraw of 439 pixels", (t) => {
	const result = redraw(t, 'line.style.background = alternate ? "rgb(5,5,5)" : "black";');
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /Raw [\d.]+% \| structural [\d.]+%/);
});

for (const [description, change, width] of [
	["a one-pixel shift", 'line.style.marginLeft = alternate ? "1px" : "0";', 439],
	["a one-level change across 519 pixels", 'line.style.background = alternate ? "rgb(0,1,0)" : "black";', 519],
]) {
	test("INV-fidelity: " + description + " on every mask application stops the run without a score", (t) => {
		const result = redraw(t, change, width);
		assert.equal(result.status, 1, result.stdout);
		assert.match(result.stderr, /Design changed between original and glyph-hidden captures/);
		assert.doesNotMatch(result.stdout + result.stderr, /%/);
	});
}
