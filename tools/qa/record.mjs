import { execFileSync } from "node:child_process";
import { readdirSync, symlinkSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import { homedir } from "node:os";
import { timeline } from "./timeline.mjs";

const [file, seat, scenario, check, widthArg = "1440", pauseArg = "1350", keyArg = "175"] = process.argv.slice(2);
const width = Number(widthArg);
const pause = Number(pauseArg);
const key = Number(keyArg);
if (
	!file ||
	![seat, scenario, check].every((x) => x && /^[\w-]+$/.test(x)) ||
	![1440, 390].includes(width) ||
	![pause, key].every((x) => Number.isSafeInteger(x) && x > 0)
) {
	throw Error("Usage: node tools/qa/record.mjs script.mjs seat scenario check [1440|390] [pause-ms] [key-ms]");
}
const status = execFileSync("bin/app", ["status"], { encoding: "utf8" });
const origin = status.match(/^(http:\/\/127\.0\.0\.1:\d+) .*up \(ready\)/m)?.[1];
if (!origin) throw Error("Start the local QA app with bin/app up first.");
const run = (await import(pathToFileURL(resolve(file)).href)).default;
const root = dirname(
	execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim(),
);
const directory = join(root, ".notes", "qa-videos");
mkdirSync(directory, { recursive: true });
const name = [seat, scenario, check].join("-");
const scratch = mkdtempSync(join(directory, ".capture-"));
const viewport = { width, height: width === 390 ? 844 : 900 };
const caption = join(scratch, "caption.png");

// Burn the caption into every frame, including redirects, without covering app controls.
async function makeCaption(browser) {
	const strip = await browser.newPage({ viewport: { width, height: 48 } });
	await strip.setContent(
		'<body style="margin:0;background:#11283c;color:white;display:grid;place-items:center;font:600 18px system-ui"><span style="white-space:nowrap"></span></body>',
	);
	await strip.locator("span").evaluate(
		(label, title) => {
			label.textContent = title;
			if (label.offsetWidth > innerWidth - 16) label.style.fontSize = "14px";
			if (label.offsetWidth > innerWidth - 16) throw Error("Shorten the scenario or check ID to fit the caption.");
		},
		scenario + "   ·   " + check,
	);
	await strip.screenshot({ path: caption });
	await strip.close();
}

async function capture(browser) {
	const context = await browser.newContext({
		baseURL: origin,
		viewport,
		recordVideo: { dir: scratch, size: viewport },
	});
	const page = await context.newPage();
	page.setDefaultTimeout(20000);
	const video = page.video();
	const start = performance.now();
	const index = timeline(name);
	const hold = () => wait(pause);
	async function click(target) {
		await target.hover();
		const box = await target.boundingBox();
		if (!box) throw Error("Click target disappeared");
		const x = Math.max(0, box.x) + (Math.min(width, box.x + box.width) - Math.max(0, box.x)) / 2;
		const y = Math.max(0, box.y) + (Math.min(viewport.height, box.y + box.height) - Math.max(0, box.y)) / 2;
		await page.evaluate(
			({ x, y }) => {
				const ring = document.createElement("div");
				ring.style.cssText = `position:fixed;pointer-events:none;z-index:2147483647;left:${x - 18}px;top:${y - 18}px;width:36px;height:36px;box-sizing:border-box;border-radius:50%;border:4px solid #ff3366;box-shadow:0 0 0 2px white,0 1px 6px #0008;background:#ff336622`;
				document.body.append(ring);
				setTimeout(() => ring.remove(), 950);
			},
			{ x, y },
		);
		await wait(550);
		await page.mouse.click(x, y);
		await hold();
	}
	await run({
		page,
		width,
		click,
		wait,
		step: index.step,
		problem: index.problem,
		async go(path) {
			if (new URL(path, origin).origin !== origin) throw Error("Expected a local app path");
			await page.goto(path);
			await hold();
		},
		async type(target, text) {
			await click(target);
			await target.pressSequentially(text, { delay: key });
			await hold();
		},
		async press(keyName) {
			await page.keyboard.press(keyName);
			await hold();
		},
	});
	const elapsedMs = performance.now() - start;
	await context.close();
	return { source: await video.path(), index, elapsedMs };
}

try {
	// The bundled macOS encoder can have an invalid signature. Use PATH's ffmpeg
	// in a private Playwright cache without changing other seats' installations.
	if (process.platform === "darwin") {
		const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), "Library/Caches/ms-playwright");
		for (const entry of readdirSync(cache)) {
			if (entry.startsWith("chromium")) symlinkSync(join(cache, entry), join(scratch, entry));
			if (entry.startsWith("ffmpeg-")) {
				mkdirSync(join(scratch, entry));
				symlinkSync(execFileSync("which", ["ffmpeg"], { encoding: "utf8" }).trim(), join(scratch, entry, "ffmpeg-mac"));
			}
		}
		process.env.PLAYWRIGHT_BROWSERS_PATH = scratch;
	}
	const { chromium } = await import("../../apps/web/node_modules/playwright/index.mjs");
	const browser = await chromium.launch();
	let recording;
	try {
		await makeCaption(browser);
		recording = await capture(browser);
	} finally {
		await browser.close();
	}
	const { source, index, elapsedMs } = recording;
	const output = join(scratch, name + ".mp4");
	execFileSync("ffmpeg", [
		"-loglevel",
		"error",
		"-i",
		source,
		"-i",
		caption,
		"-filter_complex",
		"[0:v]pad=iw:ih+48:0:48[app];[app][1:v]overlay=0:0",
		"-c:v",
		"libx264",
		"-pix_fmt",
		"yuv420p",
		"-movflags",
		"+faststart",
		output,
	]);
	const seconds = Number(
		execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", output], {
			encoding: "utf8",
		}),
	);
	if (!(seconds > 0)) throw Error("Missing video duration");
	writeFileSync(join(scratch, name + ".md"), index.markdown(elapsedMs, seconds));
	for (const ext of [".mp4", ".md"]) {
		const path = join(directory, name + ext);
		renameSync(join(scratch, name + ext), path);
		console.log(path);
	}
} finally {
	rmSync(scratch, { recursive: true, force: true });
}
