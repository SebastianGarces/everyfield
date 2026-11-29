import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "./rows.mjs";

export const RUN = Date.now().toString(36).slice(-5);

const dialog = (s, name) => s.page.getByRole("dialog", { name });
export const button = (scope, name) => scope.getByRole("button", { name, exact: true });

async function pickPerson(scope, label, name) {
	await scope.getByRole("searchbox", { name: label }).fill(name);
	await scope.getByRole("radio", { name }).click();
	await scope.getByRole("radio", { name, checked: true }).waitFor();
}

export async function writeMessage(s, subject) {
	await s.go("/communication");
	await button(s.main(), "New message").click();
	await s.main().getByRole("combobox", { name: "Add a person" }).fill("Ana");
	await s.page.getByRole("option", { name: /^Ana Lee / }).click();
	await button(s.main(), "Next").click();
	await s.main().getByRole("textbox", { name: "Subject" }).fill(subject);
	await s.main().getByRole("combobox", { name: "Message" }).click();
	await s.page.keyboard.type(`Body of ${subject}.`);
	await button(s.main(), "Next").click();
	await s.page.waitForURL(/compose=[0-9a-f-]{36}&step=review/);
	return new URL(s.page.url()).searchParams.get("compose");
}

const outboxHolds = (outbox, text) =>
	readdirSync(outbox, { recursive: true }).some((file) => {
		try {
			return readFileSync(join(outbox, String(file)), "utf8").includes(text);
		} catch {
			return false;
		}
	});

export const OWNER_ROWS = [
	act("owner", "People", "add a person", "the person is in People after a reload", async ({ as, state }) => {
		const s = await (await as("owner")).go("/people");
		state.person = `Parity Person ${RUN}`;
		await button(s.main(), "Add person").click();
		const form = dialog(s, "Add a person");
		await form.getByRole("textbox", { name: "Name" }).fill(state.person);
		await button(form, "Add person").click();
		await form.waitFor({ state: "hidden" });
		await s.go("/people");
		await s.main().getByRole("searchbox", { name: "Search people" }).fill(state.person);
		await s.main().getByRole("link", { name: state.person, exact: true }).waitFor();
		await s.shot("people-added");
	}),
	act(
		"owner",
		"Meetings",
		"check in a guest at the vision meeting",
		"the guest stays checked in after a reload",
		async ({ as }) => {
			const s = await (await as("owner")).go("/meetings");
			await s
				.main()
				.getByRole("link", { name: /QA vision meeting/ })
				.first()
				.click();
			await s.page.waitForURL(/\/meetings\/[0-9a-f-]{36}/);
			const id = s.path().split("/")[2];
			await s.go(`/meetings/${id}/check-in`);
			const guest = s.main().getByRole("button", { name: /^James Okafor/ });
			if ((await guest.getAttribute("aria-pressed")) !== "true") await guest.click();
			await s
				.main()
				.getByRole("button", { name: /^James Okafor/, pressed: true })
				.waitFor();
			await s.page.waitForFunction(() => !document.querySelector('button[aria-busy="true"]'));
			await s.reload();
			await s
				.main()
				.getByRole("button", { name: /^James Okafor/, pressed: true })
				.waitFor();
			await s.shot("meeting-check-in");
		},
	),
	act("owner", "Tasks", "add a task and complete it", "the task shows Done after a reload", async ({ as, state }) => {
		const s = await (await as("owner")).go("/tasks");
		state.task = `Parity task ${RUN}`;
		await button(s.main(), "New task").click();
		const form = dialog(s, "New task");
		await form.getByRole("textbox", { name: "Title" }).fill(state.task);
		await button(form, "Add task").click();
		await form.waitFor({ state: "hidden" });
		await s.main().getByRole("radio", { name: "All" }).click();
		await s
			.main()
			.getByRole("checkbox", { name: `Complete ${state.task}` })
			.click();
		await s
			.main()
			.getByRole("checkbox", { name: `Reopen ${state.task}` })
			.waitFor();
		await s.go("/tasks?view=all");
		await s.main().getByRole("button", { name: "Remove Status filter" }).click();
		await s
			.main()
			.getByRole("checkbox", { name: `Reopen ${state.task}`, checked: true })
			.waitFor();
		await s.shot("task-done");
	}),
	act(
		"owner",
		"Ministries",
		"appoint a leader for a new ministry",
		"the leader shows on the ministry after a reload",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/ministries");
			state.ministry = `Parity ministry ${RUN}`;
			await button(s.main(), "New ministry").click();
			const form = s.page.getByRole("dialog").first();
			await form.getByRole("textbox", { name: /Name/ }).first().fill(state.ministry);
			await form
				.getByRole("button", { name: /Create|Add|Save/ })
				.last()
				.click();
			await s.page.waitForURL(/\/ministries\/[0-9a-f-]{36}/);
			await button(s.main(), "Appoint leader").click();
			const appoint = dialog(s, `Appoint a leader for ${state.ministry}`);
			await pickPerson(appoint, "Search people for person", "Ruth Allen");
			await button(appoint, "Appoint leader").click();
			await s.page.getByText(`Ruth Allen now leads ${state.ministry}.`).first().waitFor();
			await s.reload();
			await s
				.main()
				.getByRole("link", { name: `${state.ministry} Leader: Ruth Allen` })
				.waitFor();
			await s.shot("ministry-leader");
		},
	),
	act(
		"owner",
		"Messages",
		"send an email to Ana Lee",
		"it is Sent in History after a reload and in the capture outbox",
		async ({ as, app }) => {
			const s = await as("owner");
			const subject = `Parity message ${RUN}`;
			await writeMessage(s, subject);
			await button(s.main(), "Send now to 1").click();
			await s.page.getByRole("button", { name: "Send now", exact: true }).click();
			await s.page.waitForURL((url) => url.searchParams.has("message"));
			await s.go("/communication");
			await s
				.main()
				.getByRole("button", { name: new RegExp(`^${subject} Sent`) })
				.waitFor();
			const deadline = Date.now() + 60_000;
			while (!outboxHolds(app.outbox, subject)) {
				assert.ok(Date.now() < deadline, `no mail with "${subject}" reached ${app.outbox}`);
				await s.page.waitForTimeout(1_000);
			}
			await s.shot("message-sent");
		},
	),
	act(
		"owner",
		"Documents",
		"make a church document from a template",
		"the document is in Church documents after a reload",
		async ({ as }) => {
			const s = await (await as("owner")).go("/documents/church");
			await button(s.main(), "New from template").click();
			await dialog(s, "New from template")
				.getByRole("button", { name: /^Bylaws / })
				.click();
			await s.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}/);
			await s.page
				.getByText(/Saved · Revision/)
				.first()
				.waitFor();
			await s.go("/documents/church");
			await s
				.main()
				.getByRole("link", { name: /^Bylaws/ })
				.first()
				.waitFor();
			await s.shot("church-document");
		},
	),
	act("owner", "Wiki", "read an article to the end", "the article counts as read after a reload", async ({ as }) => {
		const s = await (await as("owner")).go("/wiki/discovery/setting-your-initial-goals");
		await s.readToEnd();
		await s.reload();
		await s.main().getByRole("link", { name: "Setting Your Initial Goals , read" }).first().waitFor();
		await s.shot("wiki-read");
	}),
	act(
		"owner",
		"Launch",
		"set Launch Sunday and mark a milestone",
		"the date and milestone show after a reload",
		async ({ as }) => {
			const s = await (await as("owner")).go("/launch");
			const set = s.main().getByRole("button", { name: "Set Launch Sunday" });
			if (await set.count()) {
				await set.first().click();
				const form = s.page.getByRole("dialog").first();
				const date = new Date(Date.now() + 120 * 86_400_000);
				date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
				await form.locator("input[type=date]").first().fill(date.toISOString().slice(0, 10));
				await form
					.getByRole("button", { name: /Set|Save/ })
					.last()
					.click();
				await form.waitFor({ state: "hidden" });
			}
			const milestone = s.main().getByRole("button", { name: /^Prayer and fasting underway/ });
			if (!/Completed/.test((await milestone.getAttribute("aria-label")) ?? (await milestone.innerText()))) {
				await milestone.click();
				await s.main().getByRole("button", { name: "Complete milestone" }).click();
				await s.main().getByRole("button", { name: "Reopen milestone" }).waitFor();
			}
			await s.reload();
			await s
				.main()
				.getByRole("button", { name: /^Launch plan|Move date/ })
				.first()
				.waitFor();
			await s
				.main()
				.getByRole("button", { name: /^Prayer and fasting underway Completed/ })
				.waitFor();
			await s.shot("launch-milestone");
		},
	),
	act("owner", "Plant Intelligence", "answer an attestation", "the answer shows after a reload", async ({ as }) => {
		const s = await (await as("owner")).go("/intelligence/attestations");
		const answer = s
			.main()
			.getByRole("button", { name: /^Answer: / })
			.first();
		const label = await answer.innerText();
		await answer.click();
		const form = s.page.getByRole("dialog").first();
		await form.getByRole("radio").first().click();
		await form
			.getByRole("button", { name: /Save|Record/ })
			.last()
			.click();
		await form.waitFor({ state: "hidden" });
		await s.reload();
		assert.equal(
			await s
				.main()
				.getByRole("button", { name: `Answer: ${label.trim()}`, exact: true })
				.count(),
			0,
		);
		await s.shot("attestation");
	}),
	act(
		"owner",
		"Overview",
		"add a person from Quick actions",
		"the person is in Recent changes after a reload",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/overview");
			state.quickPerson = `Parity Quick ${RUN}`;
			await s.main().getByRole("button", { name: "Add person" }).last().click();
			const form = dialog(s, "Add a person");
			await form.getByRole("textbox", { name: "Name" }).fill(state.quickPerson);
			await button(form, "Add person").click();
			await form.waitFor({ state: "hidden" });
			await s.go("/overview");
			await s
				.main()
				.getByRole("link", { name: new RegExp(`^${state.quickPerson} added to People`) })
				.waitFor();
			await s.shot("overview-quick-action");
		},
	),
	act(
		"owner",
		"Settings",
		"change the church's About text",
		"the text is saved after a reload",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/settings");
			state.about = `Parity check ${RUN}`;
			const about = s.page.getByRole("textbox", { name: "About your church" });
			await about.fill(state.about);
			await s.page.getByRole("button", { name: "Save", exact: true }).click();
			await s.page.getByText("No unsaved changes.").first().waitFor();
			await s.reload();
			assert.equal(await s.page.getByRole("textbox", { name: "About your church" }).inputValue(), state.about);
			await s.shot("settings");
		},
	),
];
