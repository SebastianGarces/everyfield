import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readLocalApp } from "../../../tools/app/state.ts";
import { QA_LOGINS } from "../../../tools/qa/qa-guard.ts";

const panelOf = (s) => s.page.getByRole("dialog", { name: "Evry" });

export async function reopen(s) {
	const panel = panelOf(s);
	if (!(await panel.isVisible())) {
		await s.page.getByRole("button", { name: "Ask Evry" }).filter({ visible: true }).first().click();
		await panel.waitFor();
	}
	return panel;
}

export async function openEvry(s, path) {
	if (path) await s.go(path);
	const panel = await reopen(s);
	await panel.getByRole("button", { name: "History" }).click();
	await panel.getByRole("button", { name: "New chat" }).click();
	await panel.getByLabel("Message Evry").waitFor();
	return panel;
}

export async function ask(s, said, { path = "/overview" } = {}) {
	const panel = await openEvry(s, path);
	const box = panel.getByLabel("Message Evry");
	await box.fill(said);
	await box.press("Enter");
	await panel.getByRole("list", { name: "Messages" }).getByText(said).first().waitFor({ timeout: 30_000 });
	const deadline = Date.now() + 120_000;
	let answer = "";
	for (let same = 0; same < 3;) {
		assert.ok(Date.now() < deadline, `Evry did not finish answering "${said}"`);
		await s.page.waitForTimeout(300);
		const all = (await panel.innerText()).replace(/\s+/g, " ");
		const now = all.includes("Evry is answering")
			? ""
			: all
					.slice(all.lastIndexOf(said) + said.length)
					.split(" Using this page")[0]
					.trim();
		same = now && now === answer ? same + 1 : 0;
		answer = now;
	}
	const card = panel.getByRole("region", { name: /^Review before (saving|sending)$/ });
	return { panel, answer, card, cards: await card.count() };
}

export async function approve(asked) {
	const { panel, card } = asked;
	await card.getByRole("button", { name: "Approve" }).click({ timeout: 30_000 });
	const saved = panel.getByRole("region", { name: /^(Saved|Sent)\b/ }).last();
	await saved.waitFor({ timeout: 60_000 });
	return (await saved.innerText()).replace(/\s+/g, " ");
}

export async function closeEvry(s) {
	const panel = panelOf(s);
	if (await panel.isVisible()) {
		await s.page.keyboard.press("Escape");
		await panel.waitFor({ state: "hidden" });
	}
}

export function sql(app, query) {
	const { container } = readLocalApp(app.repo);
	const out = spawnSync(
		"docker",
		["exec", container, "psql", "-U", "ci", "-d", "everyfield_ci", "-X", "-A", "-t", "-F", "\t", "-c", query],
		{ encoding: "utf8" },
	);
	assert.equal(out.status, 0, out.stderr);
	return out.stdout
		.split("\n")
		.filter((line) => line !== "")
		.map((line) => line.split("\t"));
}

export const quoted = (text) => `'${String(text).replaceAll("'", "''")}'`;

export const accountOf = (app, persona) =>
	sql(
		app,
		`SELECT a.id FROM account a JOIN auth_user u ON u.id::text=a.auth_user_id::text WHERE lower(u.email)=lower(${quoted(QA_LOGINS[persona])})`,
	)[0]?.[0];
