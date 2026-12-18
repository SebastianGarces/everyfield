import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE, ENGINES, fixture, signIn, withPage } from "../setup.mjs";

const reads = [
	[
		"PLNT.02.GU",
		"/settings/church",
		async (page) => {
			const field = page.getByRole("textbox", { name: "Church name" });
			await field.waitFor();
			const name = await field.inputValue();
			assert.equal(name, "Harvest Point");
			return name;
		},
	],
	[
		"SEAT.01.GU",
		"/settings/seats",
		async (page) => {
			const roster = page.getByRole("dialog");
			await roster.getByText("Mia Torres", { exact: true }).first().waitFor();
			const text = await roster.innerText();
			assert.match(text, /Dana Ortiz/);
			return text;
		},
	],
	[
		"CONN.04.GU",
		"/settings/sharing#connections",
		async (page) => {
			await page.getByText("Connected with Hill Country Network", { exact: true }).first().waitFor();
			return page.getByText(/^Connected with /).allInnerTexts();
		},
	],
	[
		"SHAR.01.GU",
		"/settings/sharing",
		async (page) => {
			const list = page.getByRole("list", { name: "What Hill Country Network can see" });
			await list.waitFor();
			const choices = await list.innerText();
			assert.match(choices, /Not shared/);
			assert.match(choices, /Shared/);
			return choices;
		},
	],
];

for (const [engineName, engine] of ENGINES) {
	test(`INV-privacy: opened seat invitation at 1440px (${engineName})`, async (t) => {
		const { guest, seats } = fixture("oversight");
		await withPage(engine, async (invitation, context) => {
			assert.equal(await invitation.evaluate(() => innerWidth), 1440);
			const opened = await invitation.goto(guest.link).catch(() => {
				throw Error("Invitation navigation failed");
			});
			assert.equal(opened.status(), 200);
			async function pending() {
				await invitation.getByRole("button", { name: "Create account and join" }).waitFor();
				assert.equal(await invitation.getByLabel("Email").inputValue(), guest.email);
			}
			await pending();
			const visitor = await context.newPage();
			await withPage(engine, async (owner, ownerContext) => {
				await signIn(ownerContext, seats.harvestPointOwner.cookie);
				for (const [id, path, read] of reads) {
					await t.test(`INV-privacy: ${id} prompts sign-in and preserves the Owner view`, async () => {
						const reopen = async () => {
							assert.equal((await owner.goto(BASE + path)).status(), 200);
							return read(owner);
						};
						const before = await reopen();
						assert.equal((await visitor.goto(BASE + path)).status(), 200);
						await visitor.getByRole("heading", { name: "Welcome back" }).waitFor();
						assert.equal(new URL(visitor.url()).pathname, "/signin");
						assert.doesNotMatch(
							await visitor.locator("body").innerText(),
							/Harvest Point|Round Rock|Dana Ortiz|Mia Torres|Hill Country Network|Grace Austin|Connected with|Not shared/i,
						);
						assert.deepEqual(await reopen(), before);
						await pending();
					});
				}
			});
		});
	});
}
