import { createRequire } from "node:module";
import { catalog, select, verify, preview, unbuilt } from "./reference.mjs";
import { readFile, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { cookieFor, personaKey } from "../app/local.ts";
import { repoAt, readLocalApp } from "../app/state.ts";
import { score } from "./score.mjs";

const requireWeb = createRequire(new URL("../../apps/web/package.json", import.meta.url));
const { chromium } = requireWeb("playwright");
const sharp = requireWeb("sharp");
const viewport = { width: 1440, height: 900 };
const raw = { ...viewport, channels: 3 };
const root = join(homedir(), "dev/everyfield_v3/.notes/design-audit-2026-12-14/fidelity");
const seeds = {
	harvest: ["owner", "admin", "member", "member2"],
	hope: ["hopeOwner", "hopeAdmin", "hopeMember"],
	empty: ["hopeEmpty"],
	riverside: ["riverside"],
};

async function launch() {
	const args = ["--disable-gpu-rasterization", "--disable-gpu-compositing"];
	try {
		return { browser: await chromium.launch({ channel: "chrome", headless: false, args }), mode: "headed Chrome" };
	} catch {
		console.error("Headed Chrome unavailable. Using headless Chromium.");
		return { browser: await chromium.launch({ args }), mode: "headless Chromium" };
	}
}

async function openApp(browser, options, route, persona) {
	const repo = repoAt(process.cwd());
	const local = readLocalApp(repo);
	if (local?.phase !== "ready" || !/^http:\/\/127\.0\.0\.1:\d+$/.test(local.origin))
		throw Error("Start this worktree with bin/app up first.");
	const target = new URL(route, local.origin);
	if (!route.startsWith("/") || target.origin !== local.origin || target.username || target.password)
		throw Error("Use a local route beginning with /.");
	const page = await browser.newPage(options);
	const cookies = [{ name: "ef-theme", value: options.colorScheme, url: local.origin }];
	if (persona !== "none") {
		try {
			cookies.push({ ...cookieFor(repo, persona, false), url: local.origin });
		} catch {
			throw Error("Sign-in failed. Check bin/app personas and refresh the local app.");
		}
	}
	await page.context().addCookies(cookies);
	const response = await page.goto(target.href).catch(() => {
		throw Error("App route unavailable. Check bin/app status.");
	});
	if (!response?.ok()) throw Error("App route failed with HTTP " + response?.status());
	return { page, local, target };
}

async function checkRoute(page, target) {
	const url = new URL(page.url());
	if (url.href !== target.href) throw Error("App redirected. Check the route and sign-in for this persona.");
	const locked = await page.locator('[data-tone="lock"]:visible').evaluateAll((panels) =>
		panels.some((panel) => {
			const section = panel.closest('[role="dialog"] [role="region"][aria-label="Section content"]');
			if (section) return section.innerText.trim() === panel.innerText.trim();
			if (panel.querySelector("h1")) return true;
			const main = panel.closest("main");
			const heading = panel.querySelector("h2");
			if (!main || !heading || heading.innerText === "This is not available") return false;
			if (location.pathname.startsWith("/wiki/")) return true;
			const header = main.querySelector("header:has(h1)");
			const content = header?.parentElement ?? main;
			return (
				content.contains(panel) &&
				content.innerText.replace(header?.innerText ?? "", "").trim() === panel.innerText.trim()
			);
		}),
	);
	if (locked) throw Error("App route unavailable for this persona. Check the route and seat.");
	const failure =
		/not found$|page not found|is not part of your seat|you do not have access|did not load|something went wrong|application error|access denied|not authorized/i;
	if (
		(await page.locator("[role=alert][data-tone=error]:visible").count()) ||
		failure.test(await page.title()) ||
		(await page.getByRole("heading", { name: failure }).count()) ||
		!(await page.locator("body").innerText()).trim()
	)
		throw Error("App route returned an error or empty page.");
}

const dock = ".doc-dock {visibility:hidden !important}";
const mask =
	'*:not([class*="hgi-"]), input::placeholder, textarea::placeholder { -webkit-text-fill-color: transparent !important; text-shadow:none !important } [class*="hgi-"] { -webkit-text-fill-color:currentColor !important }';
async function capture(page, theme, reference) {
	await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {
		throw Error("Page did not finish loading.");
	});
	const fonts = await page.evaluate(async () => {
		window.scrollTo(0, 0);
		await document.fonts.ready;
		return Array.from(document.fonts)
			.filter((f) => f.status !== "unloaded" || f.family.includes("hugeicons"))
			.map((f) => ({ family: f.family, status: f.status }));
	});
	if (
		fonts.some((f) => f.status === "error") ||
		(reference &&
			(!fonts.some((f) => f.family.includes("DM Sans")) || !fonts.some((f) => f.family.includes("hugeicons"))))
	)
		throw Error("Font loading failed. Check reference CDN access.");
	const shot = () => page.screenshot({ animations: "disabled", caret: "hide", style: reference ? dock : "" });
	const source = reference ? "Design" : "App";
	for (let attempt = 0; attempt < 6; attempt++) {
		const original = await settled(shot, source + " original");
		const style = await page.addStyleTag({ content: mask });
		let layout;
		try {
			layout = await settled(shot, source + " glyph-hidden view");
		} finally {
			await style.evaluate((node) => node.remove());
		}
		if (!(await restored(original, await shot()))) continue;
		const state = await page.evaluate(
			(reference) => ({
				theme:
					(reference ? document.documentElement : document.querySelector("[data-product-root]"))?.dataset.theme ??
					"light",
				x: scrollX,
				y: scrollY,
				scale: devicePixelRatio,
			}),
			reference,
		);
		if (state.theme !== theme || state.x || state.y || state.scale !== 1)
			throw Error("Theme, scale or scroll mismatch. Check theme support.");
		return { original, layout, fonts };
	}
	throw Error(source + " changed between original and glyph-hidden captures. Viewport did not settle.");
}

async function settled(shot, view) {
	let last = await shot();
	let repeats = 0;
	for (let i = 0; i < 8; i++) {
		await wait(300);
		const next = await shot();
		repeats = next.equals(last) ? repeats + 1 : 0;
		if (repeats === 2) return next;
		last = next;
	}
	throw Error(view + " did not settle. No score.");
}

async function decode(png) {
	const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	if (info.width !== raw.width || info.height !== raw.height || info.channels !== 3)
		throw Error("Unexpected screenshot size.");
	return data;
}

async function restored(original, recheck) {
	if (original.equals(recheck)) return true;
	const before = await decode(original);
	const after = await decode(recheck);
	// Light Settings repainted 439 pixels (0.0339%) by up to five levels after glyph restoration.
	const limit = Math.floor(raw.width * raw.height * 0.0004);
	let changed = 0;
	for (let i = 0; i < before.length; i += 3) {
		const delta = Math.max(
			Math.abs(before[i] - after[i]),
			Math.abs(before[i + 1] - after[i + 1]),
			Math.abs(before[i + 2] - after[i + 2]),
		);
		if (delta > 5) return false;
		if (delta > 0 && ++changed > limit) return false;
	}
	return true;
}

async function save(inputs, app, design, exclusions, comparable) {
	const images = { app: app.original, design: design.original, appLayout: app.layout, designLayout: design.layout };
	const decoded = {};
	for (const [key, png] of Object.entries(images)) decoded[key] = await decode(png);
	const parent = join(root, inputs.screen.name.replaceAll("/", "-"));
	await mkdir(parent, { recursive: true });
	const dir = await mkdtemp(join(parent, Date.now() + "-"));
	for (const [key, png] of Object.entries(images)) await writeFile(join(dir, key + ".png"), png);
	await sharp({ create: { ...raw, width: raw.width * 2, background: "white" } })
		.composite([
			{ input: app.original, left: 0, top: 0 },
			{ input: design.original, left: raw.width, top: 0 },
		])
		.png()
		.toFile(join(dir, "pair.png"));
	if (inputs.screen.placeholder) throw Error("Design placeholder. No comparable pixels. Captures in " + dir);
	const { result, diff } = score(raw.width, raw.height, decoded, exclusions, comparable);
	await sharp(diff, { raw }).png().toFile(join(dir, "diff.png"));
	await writeFile(
		join(dir, "score.json"),
		JSON.stringify({ ...result, inputs, fonts: { app: app.fonts, design: design.fonts }, mask }, null, 2) + "\n",
	);
	console.log(inputs.mode, dir, inputs.state.role, inputs.state.data);
	console.log("Raw " + result.raw.toFixed(4) + "% | structural " + result.structural.toFixed(4) + "%");
	console.log("Goal " + result.goal.toFixed(4) + "% (" + result.method + "). " + result.rationale);
	console.log(result.calculation);
	for (const label of new Set(exclusions.map((a) => a.feature + " — " + a.reason)))
		console.log("Not built yet:", label);
}

async function main() {
	const string = { type: "string" };
	const {
		positionals: [route, name, ...extra],
		values: { theme = "light", seed, persona, comparable, exclude },
	} = parseArgs({
		allowPositionals: true,
		options: { theme: string, seed: string, persona: string, comparable: { type: "boolean" }, exclude: string },
	});
	if (extra.length || (route === "list" ? name !== undefined : !name))
		throw Error("Use list or /route screen. See tools/design-fidelity/README.md.");
	if (!["light", "dark"].includes(theme)) throw Error("Choose light or dark.");
	if (seed !== undefined && !Object.hasOwn(seeds, seed))
		throw Error("Unknown seed. Choose " + Object.keys(seeds).join(", "));
	const actor = persona === "none" ? "none" : personaKey(persona ?? seeds[seed ?? "harvest"][0]);
	const actorSeed = Object.keys(seeds).find((key) => seeds[key].includes(actor)) ?? "qa";
	if (seed && actorSeed !== seed) throw Error("Persona does not belong to that seed.");
	const { browser, mode } = await launch();
	try {
		const options = {
			viewport,
			deviceScaleFactor: 1,
			colorScheme: theme,
			reducedMotion: "reduce",
			locale: "en-US",
			timezoneId: "America/New_York",
		};
		const reference = await browser.newPage(options);
		const screens = await catalog(reference);
		if (route === "list") {
			for (const s of screens)
				console.log(s.name, "#/" + s.path, s.placeholder ? "placeholder" : s.panel ? "panel" : "page");
			return;
		}
		const screen = await select(reference, screens, name, theme);
		const { page, local, target } = await openApp(browser, options, route, actor);
		if (actor !== "none" && /^\/(access|signin)(\/|$)/.test(new URL(page.url()).pathname))
			throw Error("Sign-in failed. Refresh the persona with bin/app login --fresh.");
		const app = await capture(page, theme, false);
		await checkRoute(page, target);
		const state = await preview(reference, screen, page, actor);
		await verify(reference, screen);
		const design = await capture(reference, theme, true);
		await verify(reference, screen);
		const exclusions = exclude ? JSON.parse(await readFile(exclude, "utf8")) : [];
		if (!Array.isArray(exclusions)) throw Error("Expected a JSON array of unbuilt areas.");
		exclusions.push(...(await unbuilt(reference, screen)));
		await save(
			{
				route,
				screen,
				state,
				dock,
				persona: actor,
				seed: actorSeed,
				appHead: local.head,
				appMode: local.mode,
				mode,
				version: browser.version(),
				...options,
				scroll: [0, 0],
			},
			app,
			design,
			exclusions,
			comparable,
		);
	} finally {
		await browser.close();
	}
}
main().catch((e) => {
	console.error(e.message.split("\n")[0]);
	process.exitCode = 1;
});
