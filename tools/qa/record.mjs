import { readLocalApp, repoAt } from "../app/state.ts";
import { encode } from "./encode.mjs";
import { execFileSync } from "node:child_process";
import { readdirSync, symlinkSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runSteps } from "./steps.mjs";
import { homedir } from "node:os";
import { timeline } from "./timeline.mjs";
import { publish } from "./publish.mjs";

const [file, seat, scenario, check, id, pauseArg = "450", keyArg = "85"] = process.argv.slice(2);
const width = 1440;
const pause = Number(pauseArg);
const key = Number(keyArg);
if (
	!file ||
	![seat, scenario, check].every((x) => x && /^[\w-]+$/.test(x)) ||
	!/^qa-\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ||
	![pause, key].every((x) => Number.isSafeInteger(x) && x > 0)
) {
	throw Error("Usage: node tools/qa/record.mjs script.mjs seat scenario check qa-YYYY-MM-DD-name [pause-ms] [key-ms]");
}
const status = execFileSync("bin/app", ["status"], { encoding: "utf8" });
const [, origin, sha] = status.match(/^(http:\/\/127\.0\.0\.1:\d+) \w+ ([a-f0-9]+) · up \(ready\)/m) ?? [];
if (!origin) throw Error("Start the local QA app with bin/app up first.");
const repo = repoAt(process.cwd());
const app = readLocalApp(repo);
function verifyBuild() {
	const current = readLocalApp(repo);
	const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
	if (
		!app ||
		current?.launchId !== app.launchId ||
		app.origin !== origin ||
		!head.startsWith(sha) ||
		status.includes("stale:")
	)
		throw Error("Local app changed. Restart the app on this build.");
	if (app.qaId && app.qaId !== id) throw Error("Use this app's campaign ID: " + app.qaId);
	execFileSync("git", ["diff", "--quiet", "HEAD", "--", "apps/web/src", "packages"]);
	return head;
}
const { default: run, title, description } = await import(pathToFileURL(resolve(file)).href);
if (!title?.trim() || !description?.trim()) throw Error("Export a title and description from the scenario.");
const started = new Date().toISOString();
const metadata = {
	id,
	title: id.slice(14).replaceAll("-", " "),
	started_at: started,
	build: verifyBuild(),
	base_url: origin,
};
const root = dirname(
	execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim(),
);
const directory = join(root, ".notes", "qa-videos");
mkdirSync(directory, { recursive: true });
const name = [sha, seat, scenario, check].join("-");
const scratch = mkdtempSync(join(directory, ".capture-"));
const viewport = { width, height: 900 };
const caption = join(scratch, "caption.png");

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
		sha + "   ·   " + scenario + "   ·   " + check,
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
	const index = timeline();
	const stopped = await runSteps(index, async ({ step, wait }) => {
		async function hold(result) {
			if (result) await result.waitFor();
			await wait(result ? Math.max(1000, pause) : pause);
		}
		async function click(target, result) {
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
					setTimeout(() => ring.remove(), 450);
				},
				{ x, y },
			);
			await wait(200);
			await page.mouse.click(x, y);
			await hold(result);
		}
		await run({
			page,
			click,
			wait,
			step,
			problem: index.problem,
			async go(path, result) {
				if (new URL(path, origin).origin !== origin) throw Error("Expected a local app path");
				await page.goto(path);
				await hold(result);
			},
			async type(target, text, result) {
				await click(target);
				await target.pressSequentially(text, { delay: key });
				await hold(result);
			},
			async press(keyName, result) {
				await page.keyboard.press(keyName);
				await hold(result);
			},
		});
	});
	const elapsedMs = performance.now() - start;
	await page.screenshot({ path: join(scratch, name + ".png") });
	await context.close();
	if (stopped) {
		console.error(stopped);
		process.exitCode = 1;
	}
	return { source: await video.path(), index, elapsedMs };
}

try {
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
	encode(source, caption, output);
	const seconds = Number(
		execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", output], {
			encoding: "utf8",
		}),
	);
	if (!(seconds > 0)) throw Error("Missing video duration");
	verifyBuild();
	const paths = await publish(
		directory,
		metadata,
		{
			title,
			description,
			seat,
			scenario,
			check_id: check,
			viewport: "desktop",
			file: name + ".mp4",
			screenshot: name + ".png",
			duration_s: seconds,
			recorded_at: started,
		},
		index.finish(elapsedMs, seconds),
		output,
	);
	console.log(paths.join("\n"));
} finally {
	rmSync(scratch, { recursive: true, force: true });
}
