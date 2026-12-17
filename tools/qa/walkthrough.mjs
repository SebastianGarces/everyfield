import { QA_LOGINS, QA_PASSWORD } from "./qa-guard.ts";

export const title = "People: update Mia Hall’s profile and ask Evry about tasks";
export const description =
	"Sign in and review the Overview. Find Mia in People, save and reopen her summary, then ask Evry which team tasks are overdue.";

export default async function walkthrough({ page, step, go, type, click, wait, press }) {
	const role = (kind, name) => page.getByRole(kind, { name, exact: true });
	const button = (name) => role("button", name);
	step("Sign in as Daniel Reyes, the Harvest Point QA owner");
	await go("/signin");
	await wait(1000);
	await type(page.getByLabel("Email"), QA_LOGINS.owner);
	await type(page.getByLabel("Password", { exact: true }), QA_PASSWORD);
	await click(button("Sign in"), role("heading", "Overview"));
	step("Review the signed-in Overview");
	await wait(3500);

	step("Read the next steps and key numbers");
	await press("PageDown");
	await wait(1750);
	await press("Home");
	step("Open People and find Mia Hall");
	await click(role("link", "People"));
	await role("link", "Mia Hall").waitFor();
	await wait(1750);
	await type(role("searchbox", "Search people"), "Mia Hall");
	await wait(1000);
	step("Review Mia’s profile");
	await click(role("link", "Mia Hall"));
	await role("heading", "Mia Hall").waitFor();
	await wait(2250);
	step("Edit the profile summary");
	await click(button("Edit profile"));
	await wait(1250);
	const field = page.getByRole("textbox", { name: /^Summary/ });
	const welcome = "Interested in helping with the welcome team. Available on the first Sunday of each month.";
	const summary = (await field.inputValue()) === welcome ? "Interested in greeting visitors on Sundays." : welcome;
	await click(field);
	await wait(750);
	if (await field.inputValue()) {
		await press("ControlOrMeta+a");
		await press("Backspace");
	}
	step("Enter the new summary");
	await type(field, summary);
	await wait(1000);
	step("Save changes and check the updated profile");
	const saved = page.getByText(summary, { exact: true });
	await click(button("Save changes"), saved);
	await saved.scrollIntoViewIfNeeded();
	await wait(2000);
	step("Reopen the editor to verify the saved summary");
	await click(button("Edit profile"));
	await click(field);
	if ((await field.inputValue()) !== summary) throw Error("Summary did not persist");
	await wait(1250);
	await click(button("Cancel"));
	step("Ask Evry which tasks are overdue");
	await click(button("Ask Evry"));
	await wait(1250);
	await type(role("textbox", "Message Evry"), "Which tasks are overdue for our team right now?");
	const answer = role("list", "Messages")
		.locator(":scope > li")
		.last()
		.getByText(/^No task is overdue\./);
	await click(button("Send"), answer);
	step("Read Evry’s answer and the separate follow-ups");
	await wait(4000);
}
