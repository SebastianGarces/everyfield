import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE, ENGINES, fixture, hydrated, signIn, withPage } from "../setup.mjs";
import { viewers } from "./viewers.mjs";

const cases = [["OW", "Owner", "restore"], ["AD", "Admin", "restore"], ...viewers];

for (const [browser, engine] of ENGINES) {
	for (const [code, role, access] of cases) {
		const allowed = access === "restore";
		const outcome = allowed
			? "confirms Restore person and the person becomes active"
			: "sees no Restore and the person stays retired";
		test(`INV-people: PERS.06.${code} ${role} ${outcome} (${browser} desktop)`, async () => {
			await withPage(engine, async (page, context) => {
				const { actors, people } = fixture("people");
				const name = "Guest 01";
				const path = "/people/" + people[name];
				const retired = page.getByRole("heading", { name: name + " is retired" });
				const active = page.getByRole("button", { name: "Change stage" });
				const restore = page.getByRole("button", { name: "Restore person" });
				async function openAs(actor) {
					await context.clearCookies();
					if (actor !== "SO") await signIn(context, actors[actor]);
					await page.goto(BASE + path, { timeout: 60000 });
				}
				await openAs("OW");
				await hydrated(page);
				await active.or(retired).waitFor();
				if (await active.isVisible()) {
					await page.getByRole("button", { name: "More actions" }).click();
					await page.getByRole("menuitem", { name: "Retire person" }).click();
					await page.getByLabel("Reason").fill("Moved away");
					await page.getByRole("button", { name: "Retire person" }).click();
				}
				await retired.waitFor();
				await openAs(code);
				if (allowed || access === "read") {
					await hydrated(page);
					await retired.waitFor();
				} else if (access === "signin") {
					await page.getByRole("heading", { name: "Welcome back" }).waitFor();
					await page.waitForURL((url) => url.pathname === "/signin" && url.searchParams.get("returnTo") === path);
				} else {
					await page.getByRole("heading", { name: access }).waitFor();
				}
				if (allowed) {
					await restore.click();
					await page.getByRole("heading", { name: "Restore " + name + "?" }).waitFor();
					await restore.click();
					await active.waitFor();
				} else {
					assert.equal(
						await page
							.getByRole("button", { name: /restore/i })
							.or(page.getByRole("link", { name: /restore/i }))
							.or(page.getByRole("menuitem", { name: /restore/i }))
							.count(),
						0,
					);
				}
				await openAs("OW");
				await hydrated(page);
				assert.equal(new URL(page.url()).pathname, path);
				await page.getByRole("heading", { name, exact: true }).waitFor();
				await (allowed ? active : retired).waitFor();
				assert.equal(await retired.isVisible(), !allowed);
			});
		});
	}
}
