import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { cookieFor } from "../../../tools/app/local.ts";
import { readLocalApp, repoAt } from "../../../tools/app/state.ts";
import { one, quoted } from "./evry.mjs";

const MADE_UP_ID = "00000000-0000-4000-8000-00000000abcd";
const WIDE = { width: 1440, height: 900 };
const NARROW = { width: 390, height: 844 };

export function localApp() {
	const repo = repoAt(process.cwd());
	const app = readLocalApp(repo);
	assert.ok(app?.phase === "ready", "No local app is up for this worktree. Run bin/app up first.");
	return { repo, base: app.origin };
}

export async function inOutbox(s, app, subject) {
	const deadline = Date.now() + 60_000;
	while (!one(app, `SELECT 1 FROM dev_outbox WHERE subject = ${quoted(subject)} AND NOT cancelled LIMIT 1`)) {
		assert.ok(Date.now() < deadline, `no mail with "${subject}" reached dev_outbox`);
		await s.page.waitForTimeout(1_000);
	}
}

export function sessions(browser, { repo, base }, shots) {
	const open = new Map();
	return async function as(persona) {
		if (!open.has(persona)) {
			const context = await browser.newContext({ viewport: WIDE, reducedMotion: "reduce", ignoreHTTPSErrors: true });
			if (persona !== "visitor") {
				const cookie = cookieFor(repo, persona, false);
				await context.addCookies([{ name: cookie.name, value: cookie.value, url: base, httpOnly: true }]);
			}
			open.set(persona, session(persona, await context.newPage(), base, shots));
		}
		return open.get(persona);
	};
}

const settle = (page) => page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});

function session(persona, page, base, shots) {
	const s = {
		persona,
		page,
		main: () => page.locator("main").first(),
		async go(path) {
			await page.goto(base + path);
			await settle(page);
			if (await page.locator("[data-product-root]").count())
				await page.locator("[data-product-root][data-hydrated]").waitFor({ state: "attached", timeout: 30_000 });
			return s;
		},
		async reload() {
			const url = page.url();
			assert.equal(new URL(url).hash, "", `reload of ${url} would stay in the document`);
			await page.goto(url);
			await settle(page);
			return s;
		},
		path: () => new URL(page.url()).pathname,
		async text() {
			return (await s.main().innerText()).replace(/\s+/g, " ").trim();
		},
		async heading() {
			return (await s.main().locator("h1").first().innerText({ timeout: 10_000 })).replace(/\s+/g, " ").trim();
		},
		async sees(text, timeout = 10_000) {
			const deadline = Date.now() + timeout;
			while (!(await s.text()).includes(text)) {
				assert.ok(Date.now() < deadline, `the page does not show "${text}"`);
				await page.waitForTimeout(250);
			}
		},
		async lacks(text) {
			const body = await s.text();
			assert.ok(!body.includes(text), `the page shows "${text}"`);
		},
		async refusal(path) {
			await s.go(path);
			return (await s.text()).replaceAll(path.match(/[0-9a-f-]{36}/)?.[0] ?? "\0", "<id>");
		},
		async readToEnd() {
			for (let step = 0; step < 50; step += 1) {
				const left = await page.evaluate(() => {
					const column = [...document.querySelectorAll("main div")]
						.filter((el) => getComputedStyle(el).overflowY === "auto" && el.scrollHeight > el.clientHeight + 10)
						.sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
					const target = column ?? document.scrollingElement;
					target.scrollBy(0, 400);
					return target.scrollHeight - target.scrollTop - target.clientHeight;
				});
				await page.waitForTimeout(80);
				if (left <= 1) break;
			}
			await page.waitForResponse((r) => r.url().includes("/api/wiki/progress"), { timeout: 5_000 }).catch(() => {});
		},
		async shot(name, frame = async () => {}) {
			if (!shots) return;
			mkdirSync(shots, { recursive: true });
			const file = `${persona}-${name}`.replace(/[^\w.-]+/g, "-");
			await frame(WIDE.width);
			await page.screenshot({ path: join(shots, `${file}-1440.png`) });
			await page.setViewportSize(NARROW);
			await settle(page);
			await frame(NARROW.width);
			await page.screenshot({ path: join(shots, `${file}-390.png`) });
			await page.setViewportSize(WIDE);
		},
	};
	return s;
}

export async function sameAsMissing(s, path) {
	const missing = path.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/, MADE_UP_ID);
	assert.notEqual(missing, path, `${path} holds no record id to swap`);
	const seen = await s.refusal(path);
	const none = await s.refusal(missing);
	assert.equal(seen, none, `${path} differs from the page for a made-up id`);
	return seen;
}
