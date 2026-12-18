import assert from "node:assert/strict";
import { test } from "node:test";
import { guestChecks } from "./guest-actions.mjs";
import { BASE, ENGINES, fixture, signIn, withPage } from "../setup.mjs";

async function deletionSchedule(page, email, password) {
	await page.context().clearCookies();
	assert.equal((await page.goto(BASE + "/workspace-deletion")).status(), 200);
	await page.locator('input[name="email"]').fill(email);
	await page.locator('input[name="password"]').fill(password);
	await page.getByRole("button", { name: "Continue" }).click();
	await page.getByRole("heading", { name: /is scheduled for deletion/ }).waitFor();
	const schedule = await page.getByText(/You can cancel until/).innerText();
	assert.match(schedule, /You can cancel until .+\. After that/);
	return schedule;
}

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
		"/settings/sharing",
		async (page) => {
			await page.getByText("Connected with Hill Country Network", { exact: true }).first().waitFor();
			await page.getByRole("button", { name: "Withdraw the invitation to Gulf Coast Network" }).waitFor();
			return {
				history: await page.getByText(/^Connected with /).allInnerTexts(),
				pending: await page.getByText(/^Pending, expires/).allInnerTexts(),
			};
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
			const activity = list.getByRole("switch", { name: "Share Activity updates with Hill Country Network" });
			assert.equal(await activity.getAttribute("aria-checked"), "false");
			return choices;
		},
	],
];

for (const [engineName, engine] of ENGINES) {
	test(`INV-privacy: opened seat invitation at 1440px (${engineName})`, async (t) => {
		const data = fixture("oversight");
		const { guest, seats } = data;
		await withPage(engine, async (invitation, context) => {
			assert.equal(await invitation.evaluate(() => innerWidth), 1440);
			await context.setExtraHTTPHeaders({ "x-vercel-forwarded-for": "198.51.100.191" });
			const opened = await invitation.goto(guest.link).catch(() => {
				throw Error("Invitation navigation failed");
			});
			assert.equal(opened.status(), 200);
			async function pending() {
				await invitation.getByRole("button", { name: "Create account and join" }).waitFor();
				assert.equal(await invitation.getByLabel("Email").inputValue(), guest.email);
			}
			await pending();
			t.diagnostic("Owner invitation opened at 1440px, HTTP 200, recipient matched pending join form");
			const { state, actions, scheduled, attempt } = await guestChecks(t, data, invitation);
			const visitor = await context.newPage();
			await withPage(engine, async (owner, ownerContext) => {
				const views = new Map(reads.map(([id, path, read]) => [id.split(".")[0], { path, read }]));
				const checks = reads.map(([id]) => [id]);
				for (const [id, run, code] of [...checks, ...actions]) {
					const area = id.split(".")[0];
					const { path, read } = views.get(area === "SINV" ? "SEAT" : area);
					await t.test(`INV-privacy: ${id} prompts sign-in and preserves the Owner view`, async () => {
						const cancellation = id === "PLNT.05.GU";
						if (cancellation) await scheduled();
						const reopen = async () => {
							if (cancellation) return deletionSchedule(owner, data.guestPlant.deletion.email, data.password);
							await signIn(ownerContext, seats.harvestPointOwner.cookie);
							assert.equal((await owner.goto(BASE + path)).status(), 200);
							return read(owner);
						};
						const stored = await state();
						const original = await reopen();
						try {
							if (run) await attempt(run, code);

							assert.equal((await visitor.goto(BASE + (id === "PLNT.01.GU" ? "/onboarding" : path))).status(), 200);
							await visitor.getByRole("heading", { name: "Welcome back" }).waitFor();
							assert.equal(new URL(visitor.url()).pathname, "/signin");
							assert.doesNotMatch(
								await visitor.locator("body").innerText(),
								/Lake View|Pat Fields|Harvest Point|Round Rock|Dana Ortiz|Mia Torres|Hill Country Network|Gulf Coast Network|Grace Austin|Private Street|@oversight-preview\.example\.test|Marcus Hill|Connected with|Not shared/i,
							);
						} finally {
							assert.deepEqual(await reopen(), original);
							assert.deepEqual(await state(), stored);
						}
						if (id.startsWith("SINV.")) {
							const response = await invitation.reload();
							assert.equal(response.status(), 200);
						}
						await pending();
					});
				}
			});
		});
	});
}
