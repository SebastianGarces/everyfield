import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const web = new URL("../../../apps/web/", import.meta.url);
const require = createRequire(new URL("package.json", web));
const { chromium } = require("playwright");
const tailwind = require("@tailwindcss/postcss");
const postcss = createRequire(require.resolve("@tailwindcss/postcss"))("postcss");

function layout(panel) {
	const header = panel.querySelector("h2").parentElement.parentElement;
	const overlay = panel.parentElement.matches(".ef-scrim") ? panel.parentElement : panel.previousElementSibling;
	function styles(el) {
		if (!el) return null;
		const { padding, gap, position, translate, backgroundColor, backdropFilter, alignItems } = getComputedStyle(el);
		return {
			padding,
			gap,
			position,
			anchor: ["top", "right", "bottom", "left"].map((side) => String(el.computedStyleMap().get(side))),
			translate,
			backgroundColor,
			backdropFilter,
			alignItems,
		};
	}
	return {
		panel: styles(panel),
		overlay: styles(overlay),
		header: styles(header),
		body: styles(header.nextElementSibling),
		footer: styles(panel.lastElementChild),
	};
}

test("INV-dialog: layout survives content changes and Escape restores the opener", async (t) => {
	const from = fileURLToPath(new URL("src/styles/marketing.css", web));
	const { css } = await postcss([tailwind({ base: fileURLToPath(web) })]).process(readFileSync(from, "utf8"), { from });
	const script = execFileSync(
		"bun",
		[
			"-e",
			`const result=await Bun.build({entrypoints:["dialog.jsx"],files:{"dialog.jsx":await Bun.stdin.text()},minify:true});console.log(await result.outputs[0].text())`,
		],
		{ cwd: web, input: readFileSync(new URL("dialog.jsx", import.meta.url)), encoding: "utf8" },
	);
	const browser = await chromium.launch();
	t.after(() => browser.close());
	for (const width of [390, 1440]) {
		for (const name of [
			"standard",
			"side",
			"companion",
			"plain",
			"review",
			"consequences",
			"sm",
			"md",
			"lg",
			"settings",
			"drawer",
		]) {
			await t.test(`${name} at ${width}`, async (t) => {
				const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
				t.after(() => page.close());
				await page.addStyleTag({ content: css });
				await page.addScriptTag({ content: script });
				const show = (icon, details = name) =>
					page.evaluate(([name, icon, details]) => window.show(name, icon, details), [name, icon, details]);
				await show(false);
				const opener = await page.waitForSelector("#open");
				await opener.click();
				const panel = page.locator('[role="dialog"],[role="alertdialog"]');
				await panel.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
				const before = await panel.evaluate(layout);
				const icons = panel.locator("svg");
				const count = await icons.count();
				for (const icon of [true, false]) {
					await show(icon);

					assert.equal(await icons.count(), count + Number(icon));
					assert.deepEqual(await panel.evaluate(layout), before);
				}
				if (["plain", "review", "consequences"].includes(name)) {
					let body;
					for (const details of ["review", "consequences", "plain"]) {
						await show(false, details);
						assert.equal(await panel.getByText("Review details").count(), Number(details === "review"));
						assert.equal(await panel.getByText("Change").count(), Number(details === "consequences"));
						const after = await panel.evaluate(layout);
						if (details !== "plain") {
							body ??= after.body;
							assert.deepEqual(after.body, body);
						}
						assert.deepEqual(after.header, before.header);
						assert.deepEqual(after.footer, before.footer);
					}
				}
				await page.keyboard.press("Escape");
				await panel.waitFor({ state: "detached" });
				await page.waitForFunction((el) => document.activeElement === el, opener);
			});
		}
	}
});
