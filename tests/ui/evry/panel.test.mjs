import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE, ENGINES, fixture, hydrated, signIn, withPage } from "../setup.mjs";

const focusReturned = (page) =>
	page
		.waitForFunction(
			() => document.activeElement?.tagName === "BUTTON" && document.activeElement.textContent?.trim() === "Ask Evry",
			undefined,
			{ timeout: 2_000 },
		)
		.then(
			() => true,
			() => false,
		);

const OPENERS = [
	{ how: "tap", width: 390, height: 844 },
	{ how: "keyboard", width: 1440, height: 900 },
];

for (const [engine, launcher] of ENGINES)
	for (const { how, width, height } of OPENERS)
		test(`AC:UI45-005 INV-panel-focus: one panel keeps its conversation and unsent text, returns focus to Ask Evry, and confirming twice across a reconnect saves once (${engine}, ${how} at ${width})`, () =>
			withPage(
				launcher,
				async (page, context) => {
					const people = fixture("people");
					await signIn(context, people.owner.cookie);
					const approvals = [];
					await context.route("**/api/evry/proposals/*/approve", async (route) => {
						const response = await route.fetch();
						approvals.push(await response.json());
						if (approvals.length === 1) await route.abort("connectionreset");
						else await route.fulfill({ response });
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
					await panel.getByRole("button", { name: "Leave out" }).click();
					await panel.getByText("Page left out").waitFor();
					await panel.getByRole("button", { name: "Include page" }).click();
					await panel.getByText("Using this page").waitFor();
					await panel.getByRole("button", { name: "History" }).click();
					await panel.getByRole("button", { name: "New chat" }).click();
					let streams = 0;
					await context.route("**/api/evry/conversations/*/stream*", (route) =>
						++streams === 1 ? route.abort("connectionreset") : route.continue(),
					);
					const box = panel.getByLabel("Message Evry");
					const city = `Waco ${engine} ${width} ${Date.now().toString(36)}`;
					const asked = panel.getByText(`Change Maria's city to ${city}`);
					await box.fill(`Change Maria's city to ${city}`);
					await box.press("Enter");
					await box.fill("Tomorrow");
					const card = panel.getByRole("region", { name: "Review before saving" });
					const approve = card.getByRole("button", { name: "Approve" });
					await approve.waitFor({ timeout: 60_000 });
					await panel.getByRole("button", { name: "Stop" }).waitFor({ state: "hidden", timeout: 60_000 });
					assert.ok(streams >= 2, "the first stream connection was lost and the panel reconnected");
					assert.equal(await page.getByRole("dialog", { name: "Evry" }).count(), 1);
					assert.equal(await box.inputValue(), "Tomorrow");
					assert.equal(await asked.count(), 1);
					assert.equal(await card.count(), 1);

					if (how === "keyboard") await page.keyboard.press("Escape");
					else await panel.getByRole("button", { name: "Close" }).click();
					await panel.waitFor({ state: "hidden" });
					assert.equal(await focusReturned(page), true, "focus is back on Ask Evry");

					await open();
					assert.equal(await box.inputValue(), "Tomorrow");
					await approve.waitFor({ timeout: 15_000 });
					assert.equal(await card.count(), 1);
					assert.equal(await asked.count(), 1);

					await approve.dblclick();
					const saved = panel.getByRole("region", { name: "Saved" });
					await saved.waitFor({ timeout: 15_000 });
					assert.equal(await saved.count(), 1);
					assert.deepEqual(
						approvals.map((a) => a.replayed),
						[false, true],
						"the first confirm saved the change and the second saved nothing again",
					);
					assert.match(await saved.innerText(), new RegExp(city));
					assert.equal(await box.inputValue(), "Tomorrow");

					if (how === "keyboard") await page.keyboard.press("Escape");
					else await panel.getByRole("button", { name: "Close" }).click();
					await panel.waitFor({ state: "hidden" });
					assert.equal(await focusReturned(page), true, "focus is back on Ask Evry");
					const person = await page.evaluate(
						(id) => fetch(`/people/${id}`).then((r) => r.text()),
						people.people["Maria Santos"],
					);
					assert.match(person, new RegExp(city));
				},
				{ width, height },
			));
