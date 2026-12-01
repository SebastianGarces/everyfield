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

export const json = (app, query) => JSON.stringify(sql(app, query));
export const one = (app, query) => sql(app, query)[0]?.[0];

export const answerOf = (answer) =>
	answer.slice(answer.lastIndexOf("Evry answered: ") + "Evry answered: ".length).split(" Message Evry Enter sends")[0];

export async function refused(s, said, state, path = "/overview") {
	const before = state();
	const asked = await ask(s, said, { path });
	assert.equal(
		await asked.card.getByRole("button", { name: "Approve" }).count(),
		0,
		`a review for "${said}" can be approved: ${asked.answer}`,
	);
	assert.equal(state(), before, `"${said}" changed the data`);
	const answer = answerOf(asked.answer);
	console.log(`     nothing to approve for "${said}": ${answer.slice(0, 220)}`);
	return answer;
}

export function storedHolds(app, accounts, secret) {
	const ids = accounts.map(quoted).join(",");
	const like = quoted(`%${secret}%`);
	return one(
		app,
		`SELECT (SELECT count(*) FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id
			WHERE c.account_id::text IN (${ids}) AND e.body::text LIKE ${like})
		+ (SELECT count(*) FROM conversation WHERE account_id::text IN (${ids}) AND coalesce(title,'') LIKE ${like})
		+ (SELECT count(*) FROM proposal WHERE account_id::text IN (${ids}) AND (review::text LIKE ${like} OR input::text LIKE ${like}))`,
	);
}

export async function failsToScreen(s, asked, link, { saved = false, shot } = {}) {
	await reopen(s);
	const approveIt = asked.card.getByRole("button", { name: "Approve" });
	await approveIt.waitFor({ timeout: 30_000 }).catch(() => {});
	if ((await approveIt.count()) && (await approveIt.isEnabled())) await approveIt.click();
	const cardOf = async () => {
		const card = (await reopen(s))
			.getByRole("region")
			.filter({ has: s.page.getByRole("link", { name: link, exact: true }) })
			.last();
		await card.waitFor({ timeout: 60_000 });
		return card;
	};
	const text = (await (await cardOf()).innerText()).replace(/\s+/g, " ");
	assert.equal(/^(Saved|Sent)\b/.test(text), saved, `the review ${saved ? "did not save" : "saved"}: ${text}`);
	console.log(`     card: ${text.slice(0, 260)}`);
	if (shot)
		await s.shot(shot, async (width) => {
			if (width < 1440) await s.reload();
			await (await cardOf()).evaluate((card) => card.scrollIntoView({ block: "start" }));
		});
	await (await cardOf()).getByRole("link", { name: link, exact: true }).click();
	await closeEvry(s);
	await s.page.waitForLoadState("networkidle").catch(() => {});
	await s.page.locator("[data-product-root][data-hydrated]").waitFor({ state: "attached", timeout: 30_000 });
	return text;
}
