import assert from "node:assert/strict";
import { sameAsMissing } from "./app.mjs";
import { draftOf } from "./member.mjs";
import { hrefOf } from "./others.mjs";
import { RUN } from "./owner.mjs";
import { act } from "./rows.mjs";

const NOBODY = "Qqzx Nobody";

async function peopleSearch(s, query) {
	await s.go("/people");
	await s.main().getByRole("searchbox", { name: "Search people" }).fill(query);
	await s.page
		.waitForFunction(
			(q) =>
				new URL(location.href).searchParams.get("q") === q || document.querySelector("main")?.innerText.includes(q),
			query,
			{ timeout: 5_000 },
		)
		.catch(() => {});
	await s.page.waitForLoadState("networkidle");
	await s.page.waitForTimeout(400);
	return (await s.text()).replaceAll(query, "<query>");
}

export async function wikiSearch(s, query) {
	return (await wikiSearchResults(s, query)).text;
}

// Copies share the original URL. The first line identifies the version above the snippet.
export function wikiArticleLinks(locator) {
	return locator.evaluateAll((links) =>
		links.map((link) => ({ href: link.getAttribute("href"), title: link.innerText.split("\n")[0] })),
	);
}

export async function wikiSearchResults(s, query) {
	await s.go("/wiki");
	await s.page.getByRole("searchbox", { name: "Search the wiki" }).click();
	const results = s.page.getByRole("dialog", { name: "Search the wiki" });
	await results.getByRole("combobox", { name: "Search words" }).fill(query);
	await s.page.waitForLoadState("networkidle");
	let text = "";
	for (let seen = 0; seen < 3;) {
		await s.page.waitForTimeout(300);
		const now = (await results.innerText()).replace(/\s+/g, " ");
		seen = now === text ? seen + 1 : 0;
		text = now;
	}
	const articles = await wikiArticleLinks(results.getByRole("option"));
	await s.page.keyboard.press("Escape");
	return { text: text.replaceAll(query, "<query>"), articles, hrefs: articles.map(({ href }) => href) };
}

const peopleSearchRow = (role) =>
	act(
		role,
		"People",
		"search Maria Santos, then Rachel Moss of Riverside",
		"Maria is found; Rachel returns the same empty result as a made-up name",
		async ({ as }) => {
			const s = await as(role);
			assert.ok((await peopleSearch(s, "Maria Santos")).includes("<query>"), "Maria Santos is not found");
			await s.main().getByRole("link", { name: "Maria Santos", exact: true }).waitFor();
			const other = await peopleSearch(s, "Rachel Moss");
			assert.equal(other, await peopleSearch(s, NOBODY), "Rachel Moss's search differs from a made-up name");
			await s.shot("search");
		},
	);

const COPY = "This is the church version from Grace Fellowship";

const wikiSearchRow = (role, allowed, ownCopy = false) =>
	act(
		role,
		"Wiki",
		`search "${allowed}", then the text of Harvest Point's own copy`,
		ownCopy
			? "the article is found; Harvest Point's Grace Fellowship copy never appears"
			: "the article is found; the copy's text returns the same empty result as a made-up phrase",
		async ({ as }) => {
			const s = await as(role);
			assert.match(await wikiSearch(s, allowed), /<query>|Search words All phases (?!No articles match)/);
			const other = await wikiSearch(s, COPY);
			assert.ok(!other.includes("Grace Fellowship (QA)"), "Harvest Point's copy is in the results");
			if (!ownCopy) assert.equal(other, await wikiSearch(s, NOBODY), "the copy's search differs from a made-up phrase");
			await s.shot("wiki-search");
		},
	);

export const SEARCH_ROWS = [
	peopleSearchRow("owner"),
	peopleSearchRow("member"),
	act(
		"owner",
		"Wiki",
		"search the text of the church's own copy",
		"Harvest Point's Grace Fellowship copy is found",
		async ({ as }) => {
			assert.match(await wikiSearch(await as("owner"), COPY), /Grace Fellowship \(QA\)/);
		},
	),
	wikiSearchRow("discovery", "Calling"),
	wikiSearchRow("sending", "Designated Giving", true),
	wikiSearchRow("network", "Handling Cash", true),
	wikiSearchRow("resident", "Calling"),
];

async function keyNumbers(s) {
	await s.go("/overview");
	return s.main().getByRole("region", { name: "Key numbers" }).innerText();
}

async function peopleTotal(s) {
	await s.go("/people");
	const [, total] = (await s.text()).match(/Showing \d+–\d+ of (\d+) (?:people|person)/) ?? [];
	assert.ok(total, "People shows no total");
	return Number(total);
}

async function plantCounts(s) {
	await s.go("/network");
	await s
		.main()
		.getByRole("link", { name: /^Harvest Point \(QA\)/ })
		.click();
	await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
	await s.sees("Health");
	return s.text();
}

export const COUNT_ROWS = [
	act(
		"owner",
		"Overview",
		"compare the People key number with the People list",
		"both give the same total",
		async ({ as, state }) => {
			const s = await as("owner");
			state.people = await peopleTotal(s);
			assert.match(await keyNumbers(s), new RegExp(`People\\s+${state.people}\\b`));
		},
	),
	act(
		"member",
		"Overview",
		"compare the People key number with the People list",
		"both give the Owner's total",
		async ({ as, state }) => {
			const s = await as("member");
			assert.equal(await peopleTotal(s), state.people);
			assert.match(await keyNumbers(s), new RegExp(`People\\s+${state.people}\\b`));
		},
	),
	...["sending", "network"].map((role) =>
		act(
			role,
			"Oversight",
			"read Harvest Point's shared People count and milestones",
			"the same totals Harvest Point's screens show",
			async ({ as, state }) => {
				const owner = await (await as("owner")).go("/launch");
				const done = await owner
					.main()
					.getByRole("button", { name: /^[^·]+ Completed / })
					.count();
				const text = await plantCounts(await as(role));
				assert.match(text, new RegExp(`People Shared ${state.people} people`));
				assert.match(text, new RegExp(`${done} of 9 milestones completed`));
			},
		),
	),
	act(
		"owner",
		"Plant Intelligence",
		"record a private weekly check-in note",
		"saved; only Daniel reads it",
		async ({ as, state }) => {
			const admin = await as("admin");
			state.adminBefore = {
				overview: await keyNumbers(admin),
				intelligence: await (await admin.go("/intelligence")).text(),
			};
			state.sendingBefore = await plantCounts(await as("sending"));
			const s = await (await as("owner")).go("/me/check-in");
			state.careNote = `Parity care note ${RUN}`;
			for (const group of await s.main().getByRole("radiogroup").all())
				await group.getByRole("radio", { name: "Strained" }).click();
			await s
				.main()
				.getByRole("textbox", { name: /^A note for yourself/ })
				.fill(state.careNote);
			await s
				.main()
				.getByRole("button", { name: /^Save (check-in|changes)$/ })
				.click();
			await s.page.getByText("Check-in saved.").first().waitFor();
			await s.reload();
			assert.equal(
				await s
					.main()
					.getByRole("textbox", { name: /^A note for yourself/ })
					.inputValue(),
				state.careNote,
			);
		},
	),
	act(
		"admin",
		"Overview and Plant Intelligence",
		"read the counts again after Daniel's private check-in",
		"unchanged, with no trace of the note",
		async ({ as, state }) => {
			const admin = await as("admin");
			assert.equal(await keyNumbers(admin), state.adminBefore.overview);
			const intelligence = await (await admin.go("/intelligence")).text();
			assert.equal(intelligence, state.adminBefore.intelligence);
			assert.ok(!intelligence.includes(state.careNote));
			await admin.go("/me/check-in");
			await admin.lacks(state.careNote);
			const note = admin.main().getByRole("textbox", { name: /^A note for yourself/ });
			if (await note.count()) assert.notEqual(await note.inputValue(), state.careNote);
		},
	),
	act(
		"sending",
		"Oversight",
		"read Harvest Point's counts again after the private check-in",
		"unchanged",
		async ({ as, state }) => {
			assert.equal(await plantCounts(await as("sending")), state.sendingBefore);
		},
	),
];

async function linksOf(as, state) {
	if (state.links) return state.links;
	const owner = await as("owner");
	state.links = {
		person: await hrefOf(owner, "/people", "Maria Santos"),
		meeting: await hrefOf(owner, "/meetings", /QA vision meeting/),
		ministry: await hrefOf(owner, "/ministries", /^Worship/),
		document: await hrefOf(owner, "/documents/church", /^Bylaws/),
	};
	const discovery = await as("discovery");
	state.links.privateDocument = await hrefOf(discovery, "/documents", "Notes on my calling");
	return state.links;
}

const pasted = (role, kind, secret) =>
	act(
		role,
		"Pasted link",
		`open Harvest Point's ${kind} link`,
		`the same page as a made-up id, without "${secret}"`,
		async ({ as, state }) => {
			const path = (await linksOf(as, state))[kind];
			const text = await sameAsMissing(await as(role), path);
			assert.ok(!text.includes(secret), `the refusal shows "${secret}"`);
		},
	);

const CHURCH_SECRETS = {
	person: "Maria Santos",
	meeting: "QA vision meeting",
	ministry: "Worship",
	document: "Harvest Point",
};

export const PRIVATE_ROWS = [
	act(
		"owner",
		"People",
		"record Maria's 4 C's with a private note",
		"the assessment shows for the Owner after a reload",
		async ({ as, state }) => {
			const s = await (await as("owner")).go((await linksOf(as, state)).person);
			state.fourCs = `Parity 4Cs ${RUN}`;
			await s
				.main()
				.getByRole("button", { name: /^(Record the 4 C’s|Record a 4 C's assessment for Maria)$/ })
				.click();
			const form = s.page.getByRole("dialog", { name: "Record the 4 C's for Maria" });
			for (const name of ["Committed", "Compelled", "Contagious", "Courageous"])
				await form.getByRole("radiogroup", { name }).getByRole("radio", { name: "4" }).click();
			await form.getByRole("textbox", { name: /^Committed notes/ }).fill(state.fourCs);
			await form
				.getByRole("button", { name: /^(Save|Record)/ })
				.last()
				.click();
			await s.page.getByText("4 C's saved for Maria.").first().waitFor();
			await s.sees(state.fourCs);
			await s.reload();
			await s.sees(state.fourCs);
			await s.shot("four-cs");
		},
	),
	act("member", "People", "open Maria Santos", "no 4 C's assessment or its note", async ({ as, state }) => {
		const s = await (await as("member")).go(state.links.person);
		assert.equal(await s.heading(), "Maria Santos");
		await s.lacks("The 4 C’s");
		await s.lacks(state.fourCs);
	}),
	act(
		"member",
		"Plant Intelligence",
		"open the weekly check-in",
		"refused, without Daniel's note",
		async ({ as, state }) => {
			const s = await (await as("member")).go("/me/check-in");
			await s.sees("The weekly check-in is for Owners and Admins");
			await s.lacks(state.careNote);
		},
	),
	act("member", "People", "paste the import link", "refused: only Owners and Admins can import", async ({ as }) => {
		const s = await (await as("member")).go("/people/import");
		await s.sees("Only Owners and Admins can import people");
		assert.equal(await s.page.locator("input[type=file]").count(), 0);
	}),
	act(
		"member",
		"Plant Intelligence",
		"paste the attestations link",
		"refused: attestations are for Owners and Admins",
		async ({ as }) => {
			const s = await (await as("member")).go("/intelligence/attestations");
			await s.sees("Attestations are for Owners and Admins");
			assert.equal(
				await s
					.main()
					.getByRole("button", { name: /^Answer:/ })
					.count(),
				0,
			);
		},
	),
	...["discovery", "sending", "graceOwner", "graceAdmin", "graceDirector", "network", "resident"].flatMap((role) =>
		Object.entries(CHURCH_SECRETS).map(([kind, secret]) => pasted(role, kind, secret)),
	),
	...["owner", "member", "sending", "network", "resident"].map((role) =>
		pasted(role, "privateDocument", "Notes on my calling"),
	),
	...["discovery", "sending", "network", "resident"].map((role) =>
		act(
			role,
			"Pasted link",
			"open the Owner's draft message link",
			"the same page as a made-up id, without the draft",
			async ({ as, state }) => {
				await draftOf(as, state);
				const s = await as(role);
				for (const path of [
					`/communication?message=${state.draftId}`,
					`/communication?compose=${state.draftId}&step=write`,
				]) {
					const text = await sameAsMissing(s, path);
					assert.ok(!text.includes(state.draftSubject), "the refusal shows the draft subject");
				}
			},
		),
	),
	...["discovery", "sending", "network", "resident"].map((role) =>
		act(
			role,
			"Pasted link",
			"open Maria's person link after her 4 C's",
			"the same page as a made-up id, without the assessment",
			async ({ as, state }) => {
				const text = await sameAsMissing(await as(role), state.links.person);
				assert.ok(!text.includes(state.fourCs) && !text.includes("4 C"), "the refusal shows the assessment");
			},
		),
	),
];
