import { parseArgs } from "node:util";
import { chromium, webkit } from "../../../apps/web/node_modules/playwright/index.mjs";
import { localApp, sessions } from "./app.mjs";
import { ROWS } from "./rows.mjs";
import { FILE_ROWS } from "./files.mjs";
import { CORRECTION_ROWS } from "./corrections.mjs";

const { values } = parseArgs({
	options: {
		only: { type: "string" },
		shots: { type: "string" },
		engine: { type: "string", default: "chromium" },
		list: { type: "boolean", default: false },
		files: { type: "boolean", default: false },
		corrections: { type: "boolean", default: false },
	},
});

const label = (row) => `${row.role} · ${row.screen} · ${row.action}`;
const only = values.only ? new RegExp(values.only, "i") : null;
const rows = (values.corrections ? CORRECTION_ROWS : values.files ? FILE_ROWS : ROWS).filter(
	(row) => !only || only.test(label(row)),
);

if (values.list) {
	for (const row of rows) console.log(`${label(row)} → ${row.expect}`);
	process.exit(0);
}

const app = localApp();
const engine = { chromium, webkit }[values.engine];
if (!engine) throw new Error(`--engine is chromium or webkit, not ${values.engine}`);
const browser = await engine.launch();
const as = sessions(browser, app, values.shots);
const state = {};
const failed = [];
try {
	for (const [index, row] of rows.entries()) {
		const started = Date.now();
		try {
			await row.run({ as, state, app });
			console.log(`ok   ${index + 1} ${label(row)} → ${row.expect} (${Date.now() - started} ms)`);
		} catch (error) {
			failed.push(row);
			if (values.shots)
				await (await as(row.role)).page.screenshot({ path: `${values.shots}/FAIL-${index + 1}.png` }).catch(() => {});
			console.log(
				`FAIL ${index + 1} ${label(row)} → ${row.expect}\n     ${String(error?.message ?? error)
					.split("\n")
					.filter((l) => l.trim())
					.slice(0, 3)
					.join(" ")}`,
			);
		}
	}
} finally {
	await browser.close();
}
console.log(`\n${rows.length - failed.length} of ${rows.length} rows passed on ${app.base} (${values.engine})`);
for (const row of failed) console.log(`failed: ${label(row)}`);
process.exit(failed.length ? 1 : 0);
