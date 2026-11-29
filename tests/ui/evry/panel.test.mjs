import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE, ENGINES, fixture, hydrated, signIn, withPage } from "../setup.mjs";

const focusedName = (page) =>
	page.evaluate(() => {
		const el = document.activeElement;
		return el ? `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.trim()}` : null;
	});

const OPENERS = [
	{ how: "tap", width: 390, height: 844 },
	{ how: "keyboard", width: 1440, height: 900 },
];

for (const [engine, launcher] of ENGINES)
	for (const { how, width, height } of OPENERS)
		test(`AC:UI45-005 INV-panel-focus: one panel keeps its conversation and unsent text, returns focus to Ask Evry, and a double approval saves once (${engine}, ${how} at ${width})`, () =>
			withPage(
				launcher,
				async (page, context) => {
					const people = fixture("people");
					await signIn(context, people.owner.cookie);
					const isApprove = (r) =>
						r.method() === "POST" && /\/api\/evry\/proposals\/[^/]+\/approve$/.test(new URL(r.url()).pathname);
					let sent = 0;
					const approvals = [];
					page.on("request", (r) => void (isApprove(r) && sent++));
					page.on("requestfinished", async (r) => {
						if (isApprove(r)) approvals.push(await (await r.response())?.json());
					});
					await page.goto(`${BASE}/people`);
					await hydrated(page);
					const opener = page.getByRole("button", { name: "Ask Evry" });
					const panel = page.getByRole("dialog", { name: "Evry" });
					const open = async () => {
						if (how === "keyboard") {
							await opener.focus();
							await page.keyboard.press("Enter");
						} else await opener.click();
						await panel.waitFor();
					};

					await open();
					await panel.getByRole("button", { name: "History" }).click();
					await panel.getByRole("button", { name: "New chat" }).click();
					const box = panel.getByLabel("Message Evry");
					const city = `Waco ${engine} ${width} ${Date.now().toString(36)}`;
					await box.fill(`Change Maria's city to ${city}`);
					await box.press("Enter");
					const card = panel.getByRole("region", { name: "Review before saving" });
					const approve = card.getByRole("button", { name: "Approve" });
					await approve.waitFor({ timeout: 60_000 });
					await panel.getByRole("button", { name: "Stop" }).waitFor({ state: "hidden", timeout: 60_000 });
					await box.fill("Tomorrow");

					if (how === "keyboard") await page.keyboard.press("Escape");
					else await panel.getByRole("button", { name: "Close" }).click();
					await panel.waitFor({ state: "hidden" });
					assert.equal(await focusedName(page), "BUTTON Ask Evry");

					await open();
					assert.equal(await box.inputValue(), "Tomorrow");
					assert.equal(await card.count(), 1);
					assert.equal(await panel.getByText(`Change Maria's city to ${city}`).count(), 1);

					await context.setOffline(true);
					await page.evaluate(() => window.dispatchEvent(new Event("offline")));
					await context.setOffline(false);
					await page.evaluate(() => window.dispatchEvent(new Event("online")));
					await panel.getByText("Reconnecting…").waitFor({ state: "hidden", timeout: 15_000 });
					assert.equal(await page.getByRole("dialog", { name: "Evry" }).count(), 1);
					assert.equal(await box.inputValue(), "Tomorrow");
					assert.equal(await card.count(), 1);
					assert.equal(await panel.getByText(`Change Maria's city to ${city}`).count(), 1);

					await approve.dblclick();
					const saved = panel.getByRole("region", { name: "Saved" });
					await saved.waitFor({ timeout: 15_000 });
					while (approvals.length < sent) await new Promise((r) => setTimeout(r, 100));
					assert.equal(await saved.count(), 1);
					assert.ok(sent >= 1);
					assert.equal(approvals.filter((a) => a?.replayed === false).length, 1, "one approval saved the change");
					assert.match(await saved.innerText(), new RegExp(city));
					assert.equal(await box.inputValue(), "Tomorrow");

					if (how === "keyboard") await page.keyboard.press("Escape");
					else await panel.getByRole("button", { name: "Close" }).click();
					await panel.waitFor({ state: "hidden" });
					assert.equal(await focusedName(page), "BUTTON Ask Evry");
					const person = await page.evaluate(
						(id) => fetch(`/people/${id}`).then((r) => r.text()),
						people.people["Maria Santos"],
					);
					assert.match(person, new RegExp(city));
				},
				{ width, height },
			));
