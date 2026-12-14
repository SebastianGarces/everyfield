import { pathToFileURL } from "node:url";

export async function catalog(page) {
	await page.goto(pathToFileURL("design/everyfield-ui.html").href);
	// The router declares lexical globals, not properties of window.
	const { details, stubs } = await page.evaluate("({details: DETAIL, stubs: STUBS})");
	const screens = [];
	for (const name of await page.locator(".page[data-page]").evaluateAll((nodes) => nodes.map((n) => n.dataset.page))) {
		const routes = Object.entries(details).filter(([, [target]]) => target === name);
		if (!routes.length) screens.push({ name, path: name, page: name, nav: name, placeholder: name === "stub" });
		for (const [path, [, nav]] of routes) screens.push({ name, path, page: name, nav });
	}
	for (const [name, [title]] of Object.entries(stubs))
		screens.push({ name, path: name, page: "stub", nav: name, title, placeholder: true });
	for (const panel of await page
		.locator("[data-settings-section]")
		.evaluateAll((nodes) => nodes.map((n) => n.dataset.settingsSection))) {
		const path = "settings/" + panel;
		screens.push({ name: path, path, page: "overview", nav: "overview", panel });
	}
	return screens;
}

export async function select(page, screens, input, theme) {
	const key = input.toLowerCase().replace(/^#\//, "");
	const screen = screens.find((s) => s.path === key || s.name === key || (key === "settings" && s.panel === "church"));
	if (!screen) throw Error("Unknown design screen. Run with list to see names.");
	await page.evaluate(
		({ path, theme }) => {
			window.setTheme(theme, true);
			if (path.startsWith("settings/")) window.showPage("overview", "overview");
			location.hash = "#/" + path;
			window.route();
		},
		{ path: screen.path, theme },
	);
	return screen;
}

export async function verify(page, screen) {
	const valid = await page.evaluate(({ page, nav, panel, title, path }) => {
		const active = document.querySelector(".page[data-active=true]");
		const visible = (node) => node?.getClientRects().length > 0;
		const current = document.querySelector("[data-nav][aria-current=page]");
		const modal = document.querySelector("#settings[data-open=true]");
		return (
			location.hash === "#/" + path &&
			visible(active) &&
			active.dataset.page === page &&
			(!title || active.querySelector("[data-stub-title]").textContent === title) &&
			(current?.dataset.nav === nav || (!current && !document.querySelector('[data-nav="' + nav + '"]'))) &&
			(panel
				? visible(modal?.querySelector('[data-settings-section="' + panel + '"]:not([hidden])')) &&
					modal.querySelector("[data-settings-nav][aria-current]")?.dataset.settingsNav === panel
				: !modal)
		);
	}, screen);
	if (!valid) throw Error("Design did not activate " + screen.path);
}

// Choose the matching state with the prototype's own dock controls.
export async function preview(reference, screen, app, actor) {
	const role = ["member", "member2", "hopeMember"].includes(actor) ? "member" : "owner";
	let data = "live";
	if (
		screen.page === "overview" &&
		!screen.panel &&
		(await app.getByText("Your first week", { exact: true }).isVisible())
	)
		data = "firstweek";
	if (screen.page === "people" && actor === "hopeEmpty") data = "empty";
	await reference.evaluate(
		({ role, data }) => {
			for (const [key, value] of Object.entries({ role, data })) {
				document.querySelector('[data-pp="' + key + '"] [data-v="' + value + '"]').click();
				if (document.body.dataset[key] !== value) throw Error("Design preview state did not activate.");
			}
		},
		{ role, data },
	);
	return { role, data };
}

export async function unbuilt(reference, screen) {
	const rules = {
		people: [
			["Bulk selection", "The People list has no multi-row action.", '[data-page="people"] .table .check'],
			[
				"Plan interviews",
				"Interview records exist, but no batch scheduling flow.",
				'[data-page="people"] button:text-is("Plan interviews")',
			],
		],
		overview: [["Overview search", "Only People and Wiki have search handlers.", '.top-icon[title^="Search"]']],
	};
	const areas = [];
	const { width, height } = reference.viewportSize();
	for (const [feature, reason, selector] of rules[screen.name] ?? []) {
		for (const node of await reference.locator(selector).all()) {
			const box = await node.boundingBox();
			if (!box) continue;
			const x = Math.max(0, Math.floor(box.x)),
				y = Math.max(0, Math.floor(box.y));
			const w = Math.min(width, Math.ceil(box.x + box.width)) - x;
			const h = Math.min(height, Math.ceil(box.y + box.height)) - y;
			if (w > 0 && h > 0) areas.push({ feature, reason, rect: [x, y, w, h] });
		}
	}
	return areas;
}
