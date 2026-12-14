import { QA_LOGINS, QA_PASSWORD } from "./qa-guard.ts";

export default async function walkthrough({ page, width, step, go, type, click, wait, press }) {
	const role = (kind, name) => page.getByRole(kind, { name, exact: true });
	const button = (name) => role("button", name);
	step("Sign in as Daniel Reyes, the Harvest Point QA owner");
	await go("/signin");
	await wait(3000);
	await type(page.getByLabel("Email"), QA_LOGINS.owner);
	await type(page.getByLabel("Password", { exact: true }), QA_PASSWORD);
	await click(button("Sign in"));
	await role("heading", "Overview").waitFor();
	step("Review the signed-in Overview");
	await wait(width === 390 ? 4500 : 10500);
	if (width === 390) return;

	step("Read the next steps and key numbers");
	await press("PageDown");
	await wait(5500);
	await press("Home");
	step("Open People and find Mia Hall");
	await click(role("link", "People"));
	await role("link", "Mia Hall").waitFor();
	await wait(5500);
	await type(role("searchbox", "Search people"), "Mia Hall");
	await wait(3000);
	step("Review Mia’s profile");
	await click(role("link", "Mia Hall"));
	await role("heading", "Mia Hall").waitFor();
	await wait(7000);
	step("Edit the profile summary");
	await click(button("Edit profile"));
	await wait(4000);
	const field = page.getByRole("textbox", { name: /^Summary/ });
	const summary =
		(await field.inputValue()) === "Interested in helping with the welcome team."
			? "Interested in greeting visitors on Sundays."
			: "Interested in helping with the welcome team.";
	await click(field);
	await wait(2500);
	if (await field.inputValue()) {
		await press("ControlOrMeta+a");
		await press("Backspace");
	}
	await type(field, summary);
	await wait(3000);
	step("Save changes and check the updated profile");
	await click(button("Save changes"));
	const saved = page.getByText(summary, { exact: true });
	await saved.waitFor();
	await saved.scrollIntoViewIfNeeded();
	await wait(6000);
	step("Reopen the editor to verify the saved summary");
	await click(button("Edit profile"));
	await click(field);
	if ((await field.inputValue()) !== summary) throw Error("Summary did not persist");
	await wait(4000);
	await click(button("Cancel"));
	step("Ask Evry which tasks are overdue");
	await click(button("Ask Evry"));
	await wait(3500);
	await type(role("textbox", "Message Evry"), "Which tasks are overdue for our team right now?");
	await click(button("Send"));
	await role("list", "Messages")
		.locator(":scope > li")
		.last()
		.getByText(/^No task is overdue\./)
		.waitFor();
	step("Read Evry’s answer and the separate follow-ups");
	await wait(12000);
}
