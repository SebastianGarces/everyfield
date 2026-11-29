import assert from "node:assert/strict";
import { RUN } from "./owner.mjs";
import { act } from "./rows.mjs";

const button = (scope, name) => scope.getByRole("button", { name, exact: true });

export async function hrefOf(s, path, name) {
	await s.go(path);
	return new URL(await s.main().getByRole("link", { name }).first().getAttribute("href"), "http://x").pathname;
}

async function flip(s, path, name) {
	await s.go(path);
	const box = () => s.main().getByRole("checkbox", { name, exact: true });
	const before = await box().isChecked();
	await box().click();
	await s.main().getByRole("checkbox", { name, exact: true, checked: !before }).waitFor();
	await s.page.waitForTimeout(500);
	await s.reload();
	assert.equal(await box().isChecked(), !before, "the change did not survive a reload");
}

export const DISCOVERY_ROWS = [
	act("discovery", "Wiki", "read a foundations article to the end", "Discovery home marks it read", async ({ as }) => {
		const s = await (await as("discovery")).go("/wiki/discovery/defining-your-church-values");
		await s.readToEnd();
		await s.go("/my-discovery");
		await s.main().getByRole("link", { name: "Defining Your Church Values (read)" }).waitFor();
		await s.shot("home");
	}),
	act("discovery", "Tasks", "tick a starter step", "the step keeps its new state after a reload", async ({ as }) => {
		await flip(await as("discovery"), "/tasks", "List the people already praying for this plant");
		await (await as("discovery")).shot("starter-steps");
	}),
	act(
		"discovery",
		"Documents",
		"start a private document from the Prayer Letter template",
		"it is in Your documents after a reload",
		async ({ as, state }) => {
			const s = await (await as("discovery")).go("/documents");
			const before = await s
				.main()
				.getByRole("link", { name: /^Prayer Letter/ })
				.count();
			await button(s.main(), "Use Prayer Letter").click();
			await s.page.waitForURL(/\/documents\/written\/[0-9a-f-]{36}/);
			state.discoveryDocument = s.path();
			await s.go("/documents");
			assert.equal(
				await s
					.main()
					.getByRole("link", { name: /^Prayer Letter/ })
					.count(),
				before + 1,
			);
			await s.shot("documents");
		},
	),
	act(
		"discovery",
		"Shell",
		"read the main navigation",
		"Home, Wiki and Documents only: no church screen is offered",
		async ({ as }) => {
			const s = await (await as("discovery")).go("/my-discovery");
			const links = await s.page.getByRole("navigation", { name: "Main" }).getByRole("link").allInnerTexts();
			assert.deepEqual(
				links.map((t) => t.trim()),
				["Home", "Wiki", "Documents"],
			);
		},
	),
];

export const DIRECTOR_ROWS = [
	act(
		"sending",
		"Oversight",
		"open the linked church Harvest Point",
		"sees its shared counts and launch date, with no names or notes",
		async ({ as, state }) => {
			const s = await (await as("sending")).go("/network");
			await s
				.main()
				.getByRole("link", { name: /^Harvest Point \(QA\)/ })
				.click();
			await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
			state.plantView = s.path();
			await s.sees("Counts only. Names and notes are never shared.");
			await s.sees("Planned Launch Sunday");
			for (const name of ["Maria Santos", "James Okafor", "Ruth Allen"]) await s.lacks(name);
			await s.shot("plant");
		},
	),
	act(
		"sending",
		"Wiki",
		"open the church's own Wiki copy",
		"reads Designated Giving Policies (Grace Church (QA))",
		async ({ as }) => {
			const s = await (await as("sending")).go("/wiki");
			await s
				.main()
				.getByRole("link", { name: /^Designated Giving Policies \(Grace Church \(QA\)\)/ })
				.first()
				.click();
			await s.page.waitForURL(/\/wiki\/.+/);
			assert.equal(await s.heading(), "Designated Giving Policies (Grace Church (QA))");
			await s.shot("wiki-copy");
		},
	),
	act(
		"graceOwner",
		"Pipeline",
		"add a person to the pipeline",
		"the person is on the pipeline after a reload",
		async ({ as, state }) => {
			const s = await (await as("graceOwner")).go("/organization/pipeline");
			state.pipelinePerson = `Parity Leader ${RUN}`;
			await button(s.main(), "Add person").click();
			const form = s.page.getByRole("dialog", { name: "Add a person" });
			await form.getByRole("textbox", { name: "Name" }).fill(state.pipelinePerson);
			await button(form, "Add person").click();
			await form.waitFor({ state: "hidden" });
			await s.go("/organization/pipeline");
			await s.main().getByRole("link", { name: "People" }).click();
			await s.main().getByText(state.pipelinePerson).first().waitFor();
			await s.shot("pipeline");
		},
	),
	act(
		"graceAdmin",
		"Pipeline",
		"find the new person in the pipeline people",
		"Luis sees the person Dana added",
		async ({ as, state }) => {
			const s = await (await as("graceAdmin")).go("/organization/pipeline");
			await s.main().getByRole("link", { name: "People" }).click();
			await s.main().getByText(state.pipelinePerson).first().waitFor();
			await s.shot("pipeline-people");
		},
	),
	act(
		"resident",
		"My residency",
		"mark a milestone done",
		"it waits for Ana Ruiz to confirm after a reload",
		async ({ as }) => {
			const s = await (await as("resident")).go("/my-residency");
			const mark = s.main().getByRole("button", { name: "Mark done" });
			if (await mark.count()) {
				await mark.first().click();
				await s.page.waitForTimeout(500);
			}
			await s.reload();
			await s.sees("Waiting for Ana Ruiz to confirm");
			await s.shot("milestone");
		},
	),
	act(
		"graceDirector",
		"Programs",
		"add feedback on Casey Lee's milestone",
		"Casey reads it on My residency",
		async ({ as, state }) => {
			const s = await (await as("graceDirector")).go("/organization/pipeline/programs");
			await s.main().getByRole("link", { name: "Church planting residency" }).click();
			await s.main().getByRole("link", { name: "Casey Lee" }).click();
			await s.page.waitForURL(/enrollments\/[0-9a-f-]{36}/);
			state.feedback = `Parity feedback ${RUN}`;
			await button(s.main(), "Add feedback").first().click();
			const box = s
				.main()
				.getByRole("region", { name: /^Feedback on / })
				.first();
			await box.getByRole("textbox", { name: /^Feedback on / }).fill(state.feedback);
			await button(box, "Add feedback").click();
			await box.getByText(state.feedback).first().waitFor();
			await box.getByRole("textbox", { name: /^Feedback on / }).waitFor({ state: "hidden" });
			await s.page.waitForLoadState("networkidle");
			await s.reload();
			await s.sees(state.feedback);
			await s.shot("feedback");
			const resident = await (await as("resident")).go("/my-residency");
			await resident.sees(state.feedback);
		},
	),
	act(
		"network",
		"Oversight",
		"open the linked church Harvest Point",
		"sees its shared counts, with no names",
		async ({ as }) => {
			const s = await (await as("network")).go("/network");
			await s
				.main()
				.getByRole("link", { name: /^Harvest Point \(QA\)/ })
				.click();
			await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
			await s.sees("Plant health");
			for (const name of ["Maria Santos", "James Okafor", "Ruth Allen"]) await s.lacks(name);
			await s.shot("plant");
		},
	),
	act(
		"network",
		"Network Intelligence",
		"open Network Intelligence",
		"shows only the network's own results, none run yet",
		async ({ as }) => {
			const s = await (await as("network")).go("/network/intelligence");
			await s.sees("Network Intelligence hasn't run yet");
			await s.lacks("Harvest Point (QA) Intelligence");
			await s.shot("intelligence");
		},
	),
];
