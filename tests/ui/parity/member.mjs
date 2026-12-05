import assert from "node:assert/strict";
import { button, RUN, writeMessage } from "./owner.mjs";
import { act } from "./rows.mjs";

async function guestPressed(s, meetingId, guest) {
	await s.go(`/meetings/${meetingId}/check-in`);
	return s
		.main()
		.getByRole("button", { name: new RegExp(`^${guest}`) })
		.getAttribute("aria-pressed");
}

export const MEMBER_ROWS = [
	act("owner", "Tasks", "assign a task to Ruth Allen", "the task is in Ruth's list", async ({ as, state }) => {
		const s = await (await as("owner")).go("/tasks");
		state.memberTask = `Parity task for Ruth ${RUN}`;
		await button(s.main(), "New task").click();
		const form = s.page.getByRole("dialog", { name: "New task" });
		await form.getByRole("textbox", { name: "Title" }).fill(state.memberTask);
		await form.getByRole("combobox", { name: "Assigned to" }).click();
		await s.page.getByRole("option", { name: /^Ruth Allen/ }).click();
		await button(form, "Add task").click();
		await form.waitFor({ state: "hidden" });
	}),
	act(
		"member",
		"Tasks",
		"complete a task assigned to them",
		"the task is closed after a reload",
		async ({ as, state }) => {
			const s = await (await as("member")).go("/tasks");
			await s
				.main()
				.getByRole("checkbox", { name: `Complete ${state.memberTask}` })
				.click();
			await s
				.main()
				.getByRole("checkbox", { name: `Reopen ${state.memberTask}` })
				.waitFor();
			await s.go("/tasks");
			await s.main().getByRole("button", { name: "Remove Status filter" }).click();
			await s
				.main()
				.getByRole("checkbox", { name: `Reopen ${state.memberTask}`, checked: true })
				.waitFor();
			await s.shot("task-done");
		},
	),
	act("member", "Wiki", "read an article to the end", "the article counts as read after a reload", async ({ as }) => {
		const s = await (await as("member")).go("/wiki/discovery/finding-a-coach-mentor");
		await s.readToEnd();
		await s.reload();
		await s.main().getByRole("link", { name: "Finding a Coach/Mentor , read" }).first().waitFor();
	}),
	act(
		"member",
		"Documents",
		"open the church's Bylaws",
		"reads it, with no edit or archive control",
		async ({ as }) => {
			const s = await (await as("member")).go("/documents/church");
			await s
				.main()
				.getByRole("link", { name: /^Bylaws/ })
				.first()
				.click();
			await s.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}/);
			await s.sees("Bylaws");
			assert.equal(
				await s
					.main()
					.getByRole("button", { name: /^(Archive|Rename|Edit)/ })
					.count(),
				0,
			);
			await s.shot("church-document");
		},
	),
	act("member", "Settings", "turn off overdue task email", "the switch stays off after a reload", async ({ as }) => {
		const s = await (await as("member")).go("/settings/notifications");
		const toggle = () => s.page.getByRole("switch", { name: "Overdue tasks, email" });
		const before = await toggle().getAttribute("aria-checked");
		await toggle().click();
		const save = s.page.getByRole("button", { name: "Save", exact: true });
		if (await save.count()) await save.click();
		await s.page.waitForTimeout(500);
		await s.reload();
		assert.notEqual(await toggle().getAttribute("aria-checked"), before);
		await s.shot("settings");
	}),
	act(
		"member",
		"Meetings",
		"paste the vision meeting check-in link",
		"refused, and the guest list is unchanged",
		async ({ as }) => {
			const owner = await (await as("owner")).go("/meetings");
			await owner
				.main()
				.getByRole("link", { name: /QA vision meeting/ })
				.first()
				.click();
			await owner.page.waitForURL(/\/meetings\/[0-9a-f-]{36}/);
			const id = owner.path().split("/")[2];
			const before = await guestPressed(owner, id, "Leo Pratt");
			const s = await (await as("member")).go(`/meetings/${id}/check-in`);
			assert.equal(
				await s
					.main()
					.getByRole("button", { name: /^Leo Pratt/ })
					.count(),
				0,
				"the Member can tap guests",
			);
			assert.equal(await guestPressed(owner, id, "Leo Pratt"), before);
		},
	),
	act(
		"member",
		"Messages",
		"paste the compose link of an Owner's draft",
		"sees that the seat can't see Messages, cannot edit, and the draft is unchanged",
		async ({ as, state }) => {
			const owner = await as("owner");
			await draftOf(as, state);
			const s = await (await as("member")).go(`/communication?compose=${state.draftId}&step=write`);
			assert.equal(
				await s.main().getByRole("heading", { name: "Your seat can't see Messages" }).count(),
				1,
				"the Member does not see the locked state",
			);
			assert.ok(!(await s.main().innerText()).includes(state.draftSubject), "the Member sees the draft subject");
			assert.equal(
				await s.main().getByRole("textbox", { name: "Subject", exact: true }).count(),
				0,
				"the Member can edit the draft",
			);
			assert.equal(
				await s.main().getByRole("heading", { name: "Write the message" }).count(),
				0,
				"the Member reached the composer",
			);
			await owner.go(`/communication?compose=${state.draftId}&step=write`);
			assert.equal(
				await owner.main().getByRole("textbox", { name: "Subject", exact: true }).inputValue(),
				state.draftSubject,
			);
		},
	),
];

export async function draftOf(as, state) {
	if (state.draftId) return state.draftId;
	const owner = await as("owner");
	state.draftSubject = `Parity draft ${RUN}`;
	state.draftId = await writeMessage(owner, state.draftSubject);
	await button(owner.main(), "Save draft").click();
	await owner.page.waitForLoadState("networkidle");
	return state.draftId;
}
