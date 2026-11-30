import { chromium } from "../../../apps/web/node_modules/playwright/index.mjs";
import { localApp, sessions } from "./app.mjs";
const app = localApp();
const browser = await chromium.launch();
const as = sessions(browser, app);
const [persona, ...paths] = process.argv.slice(2);
try {
	for (const path of paths) {
		const s = await (await as(persona)).go(path);
		console.log(`=== ${persona} ${path} -> ${s.path()}`);
		console.log((await s.text()).slice(0, 2500));
		const links = await s.main().locator("a[href]").evaluateAll((as) => as.map((a) => `${a.textContent.trim().slice(0,60)} -> ${a.getAttribute("href")}`));
		console.log("LINKS:", links.slice(0, 60).join("\n  "));
		const buttons = await s.main().getByRole("button").allInnerTexts();
		console.log("BUTTONS:", buttons.map((b) => b.trim()).filter(Boolean).slice(0, 40).join(" | "));
	}
} finally { await browser.close(); }
