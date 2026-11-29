import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { chromium } from "../../../apps/web/node_modules/playwright/index.mjs";
import { localApp, sessions } from "./app.mjs";

const { values } = parseArgs({
	options: {
		out: { type: "string" },
		throttle: { type: "string", default: "4" },
		runs: { type: "string", default: "3" },
	},
});
const LIMIT_MS = 200;
const SETUP = {
	cpuThrottling: Number(values.throttle),
	viewport: "1440x900",
	engine: "chromium",
	persona: "owner (Harvest Point)",
	page: "/overview",
};

function observe() {
	const perf = { events: [], long: [], frames: [], scrolls: [] };
	window.__perf = perf;
	new PerformanceObserver((list) => {
		for (const e of list.getEntries())
			if (e.interactionId)
				perf.events.push({ name: e.name, id: e.interactionId, start: e.startTime, duration: e.duration });
	}).observe({ type: "event", durationThreshold: 16, buffered: true });
	new PerformanceObserver((list) => {
		for (const e of list.getEntries()) perf.long.push({ start: e.startTime, duration: e.duration });
	}).observe({ type: "longtask", buffered: true });
	new PerformanceObserver((list) => {
		for (const e of list.getEntries()) perf.frames.push({ start: e.startTime, duration: e.duration });
	}).observe({ type: "long-animation-frame", buffered: true });
	addEventListener(
		"wheel",
		(event) => {
			const at = event.timeStamp;
			requestAnimationFrame(() => requestAnimationFrame((frame) => perf.scrolls.push(frame - at)));
		},
		{ capture: true, passive: true },
	);
}

const max = (list) => Math.round(Math.max(0, ...list));

async function measure(page) {
	await page.goto(`${app.base}/overview`);
	await page.locator("[data-product-root][data-hydrated]").waitFor({ state: "attached", timeout: 60_000 });
	await page.waitForLoadState("networkidle");
	await page.waitForTimeout(1_000);
	const ready = await page.evaluate(() => performance.now());
	const at = () => page.evaluate(() => performance.now());

	const scroll = { from: await at() };
	await page.getByRole("heading", { name: "Recent changes" }).hover();
	for (let step = 0; step < 12; step += 1) {
		await page.mouse.wheel(0, 250);
		await page.waitForTimeout(120);
	}
	for (let step = 0; step < 12; step += 1) {
		await page.mouse.wheel(0, -250);
		await page.waitForTimeout(120);
	}
	scroll.to = await at();

	const quick = { from: await at() };
	await page.getByRole("heading", { name: "Quick actions" }).scrollIntoViewIfNeeded();
	await page.getByRole("main").getByRole("button", { name: "Add person" }).last().click();
	await page.getByRole("dialog", { name: "Add a person" }).waitFor();
	await page.waitForTimeout(500);
	await page.keyboard.press("Escape");
	await page.getByRole("dialog", { name: "Add a person" }).waitFor({ state: "hidden" });
	await page.waitForTimeout(300);
	quick.to = await at();

	const card = { from: await at() };
	await page.getByRole("heading", { name: "Recent changes" }).scrollIntoViewIfNeeded();
	const first = page
		.getByRole("main")
		.getByRole("link", { name: / added to People / })
		.first();
	await first.click();
	await page.waitForURL(/\/people\/[0-9a-f-]{36}/);
	await page.locator("main h1").first().waitFor();
	await page.waitForTimeout(800);
	card.to = await at();

	const perf = await page.evaluate(() => window.__perf);
	const within = (list, { from, to }) => list.filter((e) => e.start >= from && e.start <= to);
	const interaction = (window) => {
		const byId = new Map();
		for (const e of within(perf.events, window)) byId.set(e.id, Math.max(byId.get(e.id) ?? 0, e.duration));
		return max([...byId.values()]);
	};
	return {
		scrollToNextPaintMs: max(perf.scrolls),
		quickActionToNextPaintMs: interaction(quick),
		openCardToNextPaintMs: interaction(card),
		longestTaskAfterLoadMs: max(perf.long.filter((e) => e.start >= ready).map((e) => e.duration)),
		longestFrameAfterLoadMs: max(perf.frames.filter((e) => e.start >= ready).map((e) => e.duration)),
		longestTaskDuringLoadMs: max(perf.long.filter((e) => e.start < ready).map((e) => e.duration)),
		windows: { scroll, quick, card },
	};
}

const app = localApp();
const browser = await chromium.launch();
const as = sessions(browser, app);
const runs = [];
try {
	const s = await as("owner");
	await s.page.context().addInitScript(observe);
	const cdp = await s.page.context().newCDPSession(s.page);
	await cdp.send("Emulation.setCPUThrottlingRate", { rate: SETUP.cpuThrottling });
	for (let run = 0; run < Number(values.runs); run += 1) runs.push(await measure(s.page));
} finally {
	await browser.close();
}

const keys = ["scrollToNextPaintMs", "openCardToNextPaintMs", "quickActionToNextPaintMs", "longestTaskAfterLoadMs"];
const worst = Object.fromEntries(
	[...keys, "longestFrameAfterLoadMs", "longestTaskDuringLoadMs"].map((key) => [
		key,
		Math.max(...runs.map((r) => r[key])),
	]),
);
const failed = keys.filter((key) => worst[key] > LIMIT_MS);
const report = {
	setup: SETUP,
	limitMs: LIMIT_MS,
	measuredAt: new Date().toISOString(),
	worst,
	runs,
	passed: failed.length === 0,
};
const text = JSON.stringify(report, null, "\t");
if (values.out) writeFileSync(values.out, text);
console.log(text);
for (const key of failed) console.log(`failed: ${key} ${worst[key]} ms > ${LIMIT_MS} ms`);
process.exit(failed.length ? 1 : 0);
