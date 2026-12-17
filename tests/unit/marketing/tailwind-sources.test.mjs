import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import config from "../../../apps/web/postcss.config.mjs";

const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url));
const postcss = createRequire(web.resolve("@tailwindcss/postcss"))("postcss");

test("BUG-7178ee6a8: Tailwind in a check slot reads app and UI sources without build output", async (t) => {
	const temp = realpathSync(mkdtempSync(join(tmpdir(), "tailwind-")));
	t.after(() => rmSync(temp, { recursive: true, force: true }));
	const slot = join(temp, ".git/evf2/slots/s3");
	const base = join(slot, "apps/web");
	const from = join(base, "src/styles/marketing.css");
	for (const [file, content] of Object.entries({
		"apps/web/src/page.tsx": '"z-101"',
		"packages/ui/src/button.tsx": '"z-102"',
		"apps/web/src/marketing/logo-symbols.ts": '"z-103"',
		"apps/web/src/styles/example.ts": '"z-104"',
		"apps/web/scripts/example.ts": '"z-105"',
		"apps/web/dist/page.js": '"z-106"',
		"apps/web/.next/cache/turbopack/stale.sst": '"w-[100px_height:20px]"',
		"apps/web/src/styles/home.css": readFileSync(
			new URL("../../../apps/web/src/styles/home.css", import.meta.url),
			"utf8",
		),
		"design/handoff/tokens.css": "",
		"packages/ui/src/foundations/product.css": "",
		"packages/ui/src/controls/controls.css": "",
	})) {
		const path = join(slot, file);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}
	symlinkSync(new URL("../../../apps/web/node_modules", import.meta.url), join(slot, "apps/node_modules"), "dir");
	const css = readFileSync(new URL("../../../apps/web/src/styles/marketing.css", import.meta.url), "utf8");
	const plugins = Object.entries(config.plugins).map(([name, options]) => web(name)({ base, ...options }));
	const result = await postcss(plugins).process(css, { from });
	postcss.parse(result.css);
	assert.deepEqual(result.css.match(/\.z-10\d\b/g), [".z-101", ".z-102"]);
});
