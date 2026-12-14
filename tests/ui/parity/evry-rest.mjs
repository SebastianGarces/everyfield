import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { accountOf, answerOf, ask, failsToScreen, json, one, quoted, refused, sql, storedHolds } from "./evry.mjs";
import { asksAndApproves, recordFourCs, sameSaved } from "./evry-core.mjs";
import { cronTick } from "../../../tools/app/local.ts";
import { button, RUN } from "./owner.mjs";
import { wikiSearch, wikiSearchResults } from "./privacy.mjs";
import { act } from "./rows.mjs";

const CHURCH = "Harvest Point (QA)";
const plant = (app) => sql(app, `SELECT id FROM plant WHERE name=${quoted(CHURCH)}`)[0][0];
const trail = (subject, since = "") =>
	`SELECT action, kind, subject_type, actor_id FROM audit_event WHERE subject_id=(${subject}) ${since} ORDER BY occurred_at, id`;

const TEMPLATE = "Conflict of Interest Policy";
const WORDS = ["free of private gain", "free of private gain and favor"];

function canonical(value) {
	if (Array.isArray(value)) return value.map(canonical);
	if (!value || typeof value !== "object") return value;
	return Object.fromEntries(
		Object.keys(value)
			.sort()
			.filter((key) => !(key === "content" && Array.isArray(value[key]) && !value[key].length))
			.map((key) => [key, canonical(value[key])]),
	);
}

const bodyOf = (body, id) =>
	`body sha256:${createHash("sha256")
		.update(JSON.stringify(canonical(JSON.parse(body.replaceAll(id, "<id>")))))
		.digest("hex")
		.slice(0, 16)}`;

const churchDocument = (app, id) => {
	const [[columns, body, trailRows]] = sql(
		app,
		`SELECT json_build_array(d.kind, d.title, d.template_id, d.template_version, d.document_class, d.use_church_branding,
			d.revision, d.archived_at IS NULL, d.church_archived_at IS NULL, r.version_number, r.import_state,
			(SELECT count(*) FROM document_revision x WHERE x.document_id=d.id)), r.body,
			(SELECT json_agg(json_build_array(action, kind, subject_type, actor_id) ORDER BY occurred_at, id) FROM audit_event WHERE subject_id=d.id)
		FROM document d JOIN document_revision r ON r.id=d.current_revision_id WHERE d.id='${id}'`,
	);
	return [columns, trailRows, bodyOf(body, id)];
};

const newestDocument = (app, title, tenant = plant(app)) =>
	one(
		app,
		`SELECT id FROM document WHERE tenant_id='${tenant}' AND title=${quoted(title)} ORDER BY (SELECT min(recorded_at) FROM document_revision r WHERE r.document_id=document.id) DESC LIMIT 1`,
	);

async function replaceInEditor(s, find, replace) {
	const editor = s.page.locator(".ProseMirror").first();
	await editor.waitFor();
	await editor.click();
	const found = await s.page.evaluate((text) => {
		const root = document.querySelector(".ProseMirror");
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const at = node.data.indexOf(text);
			if (at < 0) continue;
			const range = document.createRange();
			range.setStart(node, at);
			range.setEnd(node, at + text.length);
			const selection = getSelection();
			selection.removeAllRanges();
			selection.addRange(range);
			return true;
		}
		return false;
	}, find);
	assert.ok(found, `the editor does not hold "${find}"`);
	await s.page.waitForTimeout(200);
	await s.page.keyboard.type(replace);
}

async function churchSaved(s, revision) {
	await s.page.getByText(`Saved · Revision ${revision}`).first().waitFor({ timeout: 30_000 });
}

async function documentShows(s, id, text) {
	await s.go(`/documents/church/${id}`);
	await churchSaved(s, 2);
	const body = await s.page.locator(".ProseMirror").first().innerText();
	assert.ok(body.includes(text), `the document does not show "${text}" after a reload`);
}

const DOCUMENT_ROWS = [
	act(
		"owner",
		"Documents",
		`make a church document from the ${TEMPLATE} template and save an edit, on the screen`,
		"the document saves revision 2 with the edit",
		async ({ as, state }) => {
			const s = await (await as("owner")).go("/documents/church");
			await button(s.main(), "New from template").click();
			await s.page
				.getByRole("dialog", { name: "New from template" })
				.getByRole("button", { name: new RegExp(`^${TEMPLATE} `) })
				.click();
			await s.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}/);
			state.screenDocument = s.path().split("/")[3];
			await churchSaved(s, 1);
			await replaceInEditor(s, WORDS[0], WORDS[1]);
			await button(s.main(), "Save").click();
			await churchSaved(s, 2);
		},
	),
	act(
		"owner",
		"Documents",
		`ask Evry to make the same document from the template and the same edit, approving each`,
		"the same document rows as the screen, and Documents shows the edit after a reload",
		async ({ as, state, app }) => {
			const s = await as("owner");
			await asksAndApproves(s, `Make a church document from the ${TEMPLATE} template`, "/documents/church");
			const id = newestDocument(app, TEMPLATE);
			assert.notEqual(id, state.screenDocument, "Evry made no new document");
			await asksAndApproves(s, `In our ${TEMPLATE}, change "${WORDS[0]}" to "${WORDS[1]}"`, "/documents/church");
			await documentShows(s, id, WORDS[1]);
			await s.shot("evry-church-document");
			sameSaved(app, "church document", state.screenDocument, id, churchDocument);
		},
	),
];

export const wikiTitles = (app) =>
	sql(app, "SELECT DISTINCT title FROM article_revision")
		.map(([t]) => t)
		.sort((a, b) => b.length - a.length);

export function titlesIn(text, titles) {
	const found = [];
	let rest = text;
	for (const title of titles)
		if (rest.includes(title)) {
			found.push(title);
			rest = rest.replaceAll(title, " ");
		}
	return found.sort();
}

const EVRY_WIKI_CITATION_LIMIT = 5;

const wikiAsk = (role, topic) =>
	act(
		role,
		"Wiki",
		`ask Evry what the Wiki says about ${topic}, and search the Wiki for "${topic}"`,
		"Evry cites the first five ranked Wiki results, or all if fewer",
		async ({ as }) => {
			const s = await as(role);
			const { hrefs } = await wikiSearchResults(s, topic);
			assert.ok(hrefs.length, `the Wiki search for "${topic}" lists nothing`);
			const expected = hrefs.slice(0, EVRY_WIKI_CITATION_LIMIT);
			const { panel, cards } = await ask(s, `What does the Wiki say about ${topic}?`, { path: "/wiki" });
			assert.equal(cards, 0, "a Wiki question prepared a review");
			const cited = await panel
				.getByRole("region", { name: /^Wiki articles\b/ })
				.getByRole("link")
				.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
			console.log(
				`     Wiki top ${expected.length} of ${hrefs.length}: ${JSON.stringify(expected)}, Evry: ${JSON.stringify(cited)}`,
			);
			assert.deepEqual(cited.toSorted(), expected.toSorted());
		},
	);

const ARTICLES = {
	owner: ["discovery/the-worship-walk-work-witness-model", "discovery/understanding-the-4-pillars"],
	member: ["discovery/defining-your-church-values", "discovery/is-church-planting-your-calling"],
};

async function bookmarked(s, slug) {
	await s.go(`/wiki/${slug}`);
	await s.page.getByRole("button", { name: "Remove bookmark" }).first().waitFor({ timeout: 15_000 });
}

const wikiBookmark = (role) =>
	act(
		role,
		"Wiki",
		"bookmark one article on the screen and another by asking Evry on its page",
		"both readings saved the same rows, and each article shows Remove bookmark after a reload",
		async ({ as, app }) => {
			const s = await as(role);
			const [screen, evry] = ARTICLES[role];
			await s.go(`/wiki/${screen}`);
			const mark = s.page.getByRole("button", { name: "Bookmark", exact: true });
			if (await mark.count()) await mark.first().click();
			await bookmarked(s, screen);
			await s.go(`/wiki/${evry}`);
			if (await s.page.getByRole("button", { name: "Bookmark", exact: true }).count())
				await asksAndApproves(s, "Bookmark this", `/wiki/${evry}`);
			await bookmarked(s, evry);
			await s.shot("evry-wiki-bookmark");
			const account = accountOf(app, role);
			const read = (_, slug) => [
				json(
					app,
					`SELECT rd.bookmarked, rd.plant_context_id IS NULL, rd.policy_version, rd.revision
					FROM reading rd WHERE rd.account_id='${account}' AND rd.article_id=(SELECT article_id FROM article_revision
						WHERE slug=${quoted(slug)} AND tenant_id='00000000-0000-0000-0000-000000000000' LIMIT 1)`,
				),
				json(
					app,
					trail(
						`SELECT rd.id FROM reading rd WHERE rd.account_id='${account}' AND rd.article_id=(SELECT article_id FROM article_revision
						WHERE slug=${quoted(slug)} AND tenant_id='00000000-0000-0000-0000-000000000000' LIMIT 1)`,
					),
				),
			];
			sameSaved(app, "reading", screen, evry, read);
		},
	);

async function setLaunchSunday(s, plannedDate) {
	await s.go("/launch");
	const set = s.main().getByRole("button", { name: "Set Launch Sunday" });
	if (!(await set.count())) return;
	await set.first().click();
	const form = s.page.getByRole("dialog", { name: "Set Launch Sunday" });
	const date = new Date(Date.now() + 120 * 86_400_000);
	date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
	await form
		.locator("input[type=date]")
		.first()
		.fill(plannedDate ?? date.toISOString().slice(0, 10));
	await button(form, "Set date").click();
	await form.waitFor({ state: "hidden" });
}

const openMilestones = (app, plantName) =>
	sql(
		app,
		`SELECT title FROM launch_milestone WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(plantName)})
		AND removed_at IS NULL AND completed_at IS NULL AND title !~* 'guest names|debrief' ORDER BY position`,
	).map(([t]) => t);

const milestoneSaved = (app, title) => {
	const id = `SELECT id FROM launch_milestone WHERE plant_id='${plant(app)}' AND title=${quoted(title)}`;
	return [
		json(
			app,
			`SELECT completed_at IS NULL, completed_by, removed_at IS NULL, revision, cardinality(completed_task_ids), area
			FROM launch_milestone WHERE id=(${id})`,
		),
		json(app, trail(id)),
	];
};

const milestone = (s, title) =>
	s.main().getByRole("button", { name: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) });

async function milestoneDone(s, title) {
	await s.go("/launch");
	await milestone(s, title).filter({ hasText: "Completed" }).first().waitFor({ timeout: 15_000 });
}

const RIVERSIDE = "Riverside (QA)";

async function recordLaunch(s, app, { reuse = false } = {}) {
	const today = one(app, `SELECT (now() AT TIME ZONE timezone)::date FROM plant WHERE name=${quoted(RIVERSIDE)}`);
	await setLaunchSunday(s, today);
	await s.go("/launch");
	const outcome = s.main().locator('[aria-labelledby="launch-outcome"]');
	if (reuse && (await button(outcome, "Correct").isVisible())) {
		console.log("     Checking the existing Riverside outcome");
	} else {
		await button(outcome, "Record Launch Sunday").click();
		const form = s.page.getByRole("dialog", { name: "Record Launch Sunday" });
		await form.getByLabel("Date held").fill(today);
		await form.getByRole("textbox", { name: /^Attendance/ }).fill("84");
		await button(form, "Record").click();
		await form.waitFor({ state: "hidden" });
		await s.go("/launch");
	}
	await outcome.getByText("Attendance", { exact: true }).locator("..").getByText("84", { exact: true }).waitFor();
	assert.deepEqual(
		sql(
			app,
			`SELECT actual_date, attendance FROM launch WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(RIVERSIDE)})`,
		),
		[[today, "84"]],
	);
	console.log(`     Riverside held Launch Sunday ${today}, 84 attended`);
}

function checkDebrief(app, revision, wentWell, toChange) {
	const tenant = `SELECT id FROM plant WHERE name=${quoted(RIVERSIDE)}`;
	const actor = accountOf(app, "riverside");
	const rows = (query) => sql(app, `SELECT row_to_json(r) FROM (${query}) r`).map(([row]) => JSON.parse(row));
	const drafts = rows(`SELECT id, version, revision, saved_by, submitted_at, submitted_by, went_well, to_change,
		operations, follow_up_plan, support_needed, missing_names, missing_count
		FROM launch_debrief WHERE plant_id=(${tenant})`);
	assert.equal(drafts.length, 1, "one Riverside draft");
	const id = drafts[0].id;
	assert.deepEqual(drafts[0], {
		id,
		version: 1,
		revision,
		saved_by: actor,
		submitted_at: null,
		submitted_by: null,
		went_well: wentWell,
		to_change: toChange,
		operations: null,
		follow_up_plan: null,
		support_needed: null,
		missing_names: null,
		missing_count: null,
	});
	const audit = rows(`SELECT subject_id, actor_id, action, kind, metadata->>'event' AS event, before_value, after_value
		FROM audit_event WHERE tenant_id=(${tenant}) AND subject_type='launch_debrief' ORDER BY occurred_at, id`);
	assert.deepEqual(
		audit,
		Array.from({ length: revision }, (_, i) => ({
			subject_id: id,
			actor_id: actor,
			action: "launch.changed",
			kind: i === 0 ? "create" : "edit",
			event: "debrief_draft_saved",
			before_value: null,
			after_value: { version: 1, missingCount: null, missingNames: null },
		})),
	);
	console.log(
		`     Riverside draft revision ${revision}: ${wentWell} / ${toChange ?? "(blank)"}, audit entries: ${audit.length}`,
	);
}

const debriefArea = (s, label) => s.main().getByRole("textbox", { name: new RegExp(`^${label}`) });

async function debriefShows(s, wentWell, toChange) {
	await s.go("/launch");
	assert.equal(await debriefArea(s, "What went well").inputValue(), wentWell, "What went well after reload");
	assert.equal(await debriefArea(s, "What to change").inputValue(), toChange, "What to change after reload");
}

const LAUNCH_ROWS = [
	act(
		"owner",
		"Launch",
		"complete one milestone on the screen and another by asking Evry",
		"both milestones saved the same rows and show Completed after a reload",
		async ({ as, app, state }) => {
			const s = await as("owner");
			await setLaunchSunday(s);
			const [screen, evry] = openMilestones(app, CHURCH);
			assert.ok(evry, "Harvest Point has fewer than two open milestones");
			state.milestones = { screen, evry };
			await s.go("/launch");
			await milestone(s, screen).first().click();
			await s.main().getByRole("button", { name: "Complete milestone" }).click();
			await s.main().getByRole("button", { name: "Reopen milestone" }).waitFor();
			await milestoneDone(s, screen);
			await asksAndApproves(s, `Complete the ${evry} milestone`, "/launch");
			await milestoneDone(s, evry);
			await s.shot("evry-launch-milestone");
			sameSaved(app, "milestone", screen, evry, milestoneSaved);
		},
	),
	act(
		"riverside",
		"Launch",
		"record Launch Sunday, save a debrief draft on the screen, then save another area on the screen, then ask Evry to change the first",
		"each save leaves the same debrief rows and audit entry, and Launch shows both areas after a reload",
		async ({ as, app }) => {
			const s = await as("riverside");
			await recordLaunch(s, app);
			const [first, screen, evry] = [
				`Parity went well ${RUN}`,
				`Parity screen to change ${RUN}`,
				`Parity Evry went well ${RUN}`,
			];
			const saveDraft = async (label, text) => {
				const area = debriefArea(s, label);
				await area.fill(text);
				assert.equal(await area.inputValue(), text);
				console.log(`     ${label} accepted ${text}`);
				await button(s.main(), "Save draft").click();
				await s
					.main()
					.getByText(/^Draft saved /)
					.waitFor({ timeout: 30_000 });
			};
			await saveDraft("What went well", first);
			await debriefShows(s, first, "");
			checkDebrief(app, 1, first, null);
			await saveDraft("What to change", screen);
			await debriefShows(s, first, screen);
			checkDebrief(app, 2, first, screen);
			await asksAndApproves(s, `Save the debrief draft: what went well is ${evry}`, "/launch");
			await debriefShows(s, evry, screen);
			checkDebrief(app, 3, evry, screen);
			await s.shot("evry-launch-debrief");
		},
	),
];

async function assessed(s, app) {
	const published = () =>
		one(app, `SELECT count(*) FROM assessment_run WHERE plant_id='${plant(app)}' AND outcome='published'`) !== "0";
	for (let tick = 0; !published(); tick += 1) {
		assert.ok(tick < 10, "no Plant Intelligence assessment was published after 10 job runs");
		assert.equal(await cronTick(app.repo), 200, "the job run failed");
		await s.page.waitForTimeout(1_000);
	}
}

async function assessmentScreen(s) {
	await s.go("/intelligence");
	const text = (name) => s.main().getByRole("region", { name, exact: true }).innerText();
	const findings = [
		await s
			.main()
			.getByRole("region", { name: /^About this assessment/ })
			.count(),
		...(await s.main().locator("h2, h3").allInnerTexts()),
	];
	const factors = (await text("Eight critical success factors"))
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);
	return { body: await s.text(), findings, factors };
}

const STANDINGS = ["Not enough evidence", "Watch", "On track", "Strong", "Concern", "At risk"];
function standingsOn(lines) {
	const out = {};
	for (const [i, line] of lines.entries())
		if (STANDINGS.includes(lines[i + 1] ?? "") && !STANDINGS.includes(line)) out[line] = lines[i + 1];
	return out;
}

const feedbackSaved = (app, ordinal) => [
	json(
		app,
		`SELECT f.rating, f.comment, f.rubric_version, (SELECT n.display_name FROM seat_identity(f.account_id) n)
		FROM assessment_feedback f WHERE f.plant_id='${plant(app)}' AND f.ordinal=${ordinal}
			AND f.run_id=(SELECT id FROM assessment_run WHERE plant_id='${plant(app)}' AND outcome='published' ORDER BY available_at DESC LIMIT 1)`,
	),
	json(
		app,
		`SELECT action, kind, subject_type, actor_id, metadata->>'ordinal' IS NULL FROM audit_event WHERE tenant_id='${plant(app)}'
			AND action LIKE 'intelligence.%feedback%' AND (metadata->>'ordinal')::int=${ordinal} ORDER BY occurred_at, id`,
	),
];

const INTELLIGENCE_ROWS = [
	act(
		"owner",
		"Plant Intelligence",
		"ask Evry to explain the assessment and how healthy the core team is, and read Plant Intelligence",
		"Evry names the same findings, date and success-factor standings the screen shows",
		async ({ as, app }) => {
			const s = await as("owner");
			await assessed(s, app);
			const screen = await assessmentScreen(s);
			const [, measured] = /assessment, measured ([A-Z][a-z]{2} \d{1,2}, \d{4})/.exec(screen.body) ?? [];
			assert.ok(measured, "Plant Intelligence shows no measured date");
			const explained = await ask(s, "Explain the assessment", { path: "/intelligence" });
			assert.ok(
				explained.answer.includes(`measured ${measured}`),
				`Evry's assessment is not the one measured ${measured}`,
			);
			const titles = sql(
				app,
				`SELECT i.title FROM assessment_insight i JOIN assessment_run r ON r.id=i.run_id WHERE r.plant_id='${plant(app)}' AND r.outcome='published'`,
			).map(([t]) => t);
			const onScreen = titles.filter((t) => screen.body.includes(t)).sort();
			const inAnswer = titles.filter((t) => explained.answer.includes(t)).sort();
			assert.ok(onScreen.length, "Plant Intelligence shows no finding");
			assert.deepEqual(inAnswer, onScreen, "Evry explains other findings than the screen shows");
			const health = await ask(s, "How healthy is our core team?", { path: "/intelligence" });
			const factors = standingsOn(screen.factors);
			assert.ok(Object.keys(factors).length >= 8, `the screen lists ${JSON.stringify(factors)}`);
			for (const [factor, standing] of Object.entries(factors))
				assert.ok(health.answer.includes(`${factor}: ${standing}`), `Evry does not give ${factor} as ${standing}`);
			await s.shot("evry-intelligence");
			console.log(`     findings: ${JSON.stringify(onScreen)}; factors: ${JSON.stringify(factors)}`);
		},
	),
	act(
		"owner",
		"Plant Intelligence",
		"mark the second finding Not useful on the screen and the main focus by asking Evry",
		"both saved the same feedback rows, and each shows Not useful pressed after a reload",
		async ({ as, app }) => {
			const s = await as("owner");
			await assessed(s, app);
			await s.go("/intelligence");
			const notUseful = () => s.main().getByRole("button", { name: "Not useful" });
			await notUseful().nth(1).click();
			await s.main().getByRole("button", { name: "Not useful", pressed: true }).first().waitFor();
			await s.page.waitForLoadState("networkidle");
			await asksAndApproves(s, "This finding wasn't useful", "/intelligence");
			await s.go("/intelligence");
			for (const n of [0, 1]) assert.equal(await notUseful().nth(n).getAttribute("aria-pressed"), "true");
			await s.shot("evry-intelligence-feedback");
			sameSaved(app, "assessment feedback", 1, 0, feedbackSaved);
		},
	),
];

async function overviewScreen(s) {
	await s.go("/overview");
	return s.page.evaluate(() => {
		const lines = (el) =>
			(el?.innerText ?? "")
				.split("\n")
				.map((l) => l.trim())
				.filter(Boolean);
		const card = (titles) =>
			[...document.querySelectorAll("main h2, main h3")]
				.find((h) => titles.includes(h.innerText.trim()))
				?.closest("section, [role=region], div[class*=card], div[class*=Card]") ?? null;
		const keys = {};
		for (const link of document.querySelectorAll(
			'main [role=region][aria-label="Key numbers"] a, main section[aria-label="Key numbers"] a',
		)) {
			const [label, count] = lines(link);
			keys[label] = count;
		}
		const recent = [...(card(["Recent changes"])?.querySelectorAll("a") ?? [])].map((a) => lines(a)[0]);
		const steps = card(["Your first week", "Next steps"]);
		const open = [...(steps?.querySelectorAll("li") ?? [])]
			.map((li) => lines(li))
			.filter((l) => !l.some((x) => x.endsWith("(done)")))
			.map((l) => l.find((x) => !/^\d+$/.test(x)));
		return { keys, recent, open, stepsCard: steps ? lines(steps)[0] : null };
	});
}

const overviewRead = (role) =>
	act(
		role,
		"Overview",
		"ask Evry for Overview's key numbers, recent changes, next steps and setup gaps, and read Overview",
		"each answer matches what Overview shows at that moment",
		async ({ as }) => {
			const s = await as(role);
			const screen = await overviewScreen(s);
			const said = async (question) => {
				const { answer, cards } = await ask(s, question);
				assert.equal(cards, 0, `"${question}" prepared a review`);
				return answerOf(answer);
			};
			const keys = await said("What are the key numbers on Overview?");
			const asked = Object.fromEntries(
				[...keys.matchAll(/(?:: |; )([A-Za-z ]+?) (\d+)(?=;|\.$)/g)].map(([, label, count]) => [label, count]),
			);
			assert.ok(Object.keys(screen.keys).length === 4, `Overview shows ${JSON.stringify(screen.keys)}`);
			assert.deepEqual(asked, screen.keys, `Evry gave ${keys}`);
			const recent = await said("What are the recent changes on Overview?");
			const listed = /newest first: (.+)\.$/.exec(recent)?.[1].split("; ") ?? [];
			assert.deepEqual(listed, screen.recent, "Evry's recent changes differ from Overview's");
			const next = await said("What next steps does Overview offer me?");
			const steps = /next steps for you: (.+)\.$/.exec(next)?.[1].split("; ") ?? [];
			const gaps = await said("What's missing in our setup?");
			if (role === "member") assert.match(next, /offers your seat no next steps/);
			else
				assert.deepEqual(
					steps,
					screen.open,
					`Evry offers ${JSON.stringify(steps)}, Overview ${JSON.stringify(screen.open)}`,
				);
			if (!screen.open.length) assert.match(gaps, /Every setup step Overview lists is done/);
			else
				for (const step of screen.open) assert.ok(gaps.includes(step), `Evry's setup gaps leave out ${step}: ${gaps}`);
			await s.shot("evry-overview");
			console.log(
				`     ${JSON.stringify(screen.keys)} · ${screen.recent.length} recent changes · open steps ${JSON.stringify(screen.open)} · ${next} · ${gaps}`,
			);
		},
	);

const lastChange = (app, subject) =>
	json(
		app,
		`SELECT action, kind, subject_type, actor_id, (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(coalesce(after_value,'{}'::jsonb)) k)
		FROM audit_event WHERE subject_id=(${subject}) ORDER BY recorded_at DESC, id DESC LIMIT 1`,
	);

const plantSaved = (app, city) => [
	json(
		app,
		`SELECT name, street, state_province, country, description, timezone, warning_days, alert_days, city=${quoted(city)} FROM plant WHERE id='${plant(app)}'`,
	),
	lastChange(app, `'${plant(app)}'`),
];

const ownSaved = (app, role, categories) => [
	json(
		app,
		`SELECT category, channel, enabled, cadence, hour, weekday FROM notification_preference
		WHERE account_id='${accountOf(app, role)}' AND category IN (${categories.map(quoted).join(",")}) ORDER BY category, channel`,
	),
	json(
		app,
		`SELECT action, kind, subject_type FROM audit_event WHERE actor_id IN (SELECT id FROM seat WHERE account_id='${accountOf(app, role)}')
			AND action LIKE 'notifications.%' ORDER BY recorded_at DESC, id DESC LIMIT 1`,
	),
];

async function settingsCity(s, city) {
	await s.go("/settings");
	await s.page.getByRole("textbox", { name: "City" }).fill(city);
	await s.page.getByRole("button", { name: "Save", exact: true }).click();
	await s.page.getByText("No unsaved changes.").first().waitFor();
}

async function switchTo(s, name, on) {
	const toggle = s.page.getByRole("switch", { name, exact: true });
	if ((await toggle.getAttribute("aria-checked")) !== String(on)) await toggle.click();
	await s.page.getByRole("switch", { name, exact: true, checked: on }).waitFor();
}

async function savePreferences(s) {
	const save = s.page.getByRole("button", { name: "Save", exact: true });
	if ((await save.count()) && (await save.isEnabled())) await save.click();
	await s.page.waitForLoadState("networkidle");
	await s.page.waitForTimeout(500);
}

const SETTINGS_ROWS = [
	act(
		"owner",
		"Settings",
		"change the church's city on the screen, then to another city by asking Evry",
		"both saves leave the same plant row and audit entry, and Settings shows Evry's city after a reload",
		async ({ as, app }) => {
			const s = await as("owner");
			const [screen, evry] = [`Parity Screen City ${RUN}`, `Parity Evry City ${RUN}`];
			await settingsCity(s, screen);
			const afterScreen = plantSaved(app, screen);
			await asksAndApproves(s, `Update our church's city to ${evry}`, "/overview");
			await s.go("/settings");
			assert.equal(await s.page.getByRole("textbox", { name: "City" }).inputValue(), evry);
			await s.shot("evry-settings-city");
			sameSaved(app, "church setting", screen, evry, (_, city) =>
				city === screen ? afterScreen : plantSaved(app, city),
			);
		},
	),
	act(
		"owner",
		"Settings",
		"Daniel sets his church digest Daily on Notifications, and Lena asks Evry to send her digest daily",
		"both people's own digest rows and audit entries are the same, and each sees Daily after a reload",
		async ({ as, app }) => {
			const owner = await (await as("owner")).go("/settings/notifications");
			await owner.page.getByRole("radio", { name: "Daily" }).click();
			await savePreferences(owner);
			await owner.reload();
			assert.equal(await owner.page.getByRole("radio", { name: "Daily" }).isChecked(), true);
			const admin = await as("admin");
			await asksAndApproves(admin, "Send my digest daily", "/overview");
			await admin.go("/settings/notifications");
			assert.equal(await admin.page.getByRole("radio", { name: "Daily" }).isChecked(), true);
			await admin.shot("evry-settings-digest");
			sameSaved(app, "own digest", "owner", "admin", (_, role) => ownSaved(app, role, ["planter_digest"]));
		},
	),
];

const restState = (app) =>
	json(
		app,
		`SELECT (SELECT row_to_json(p)::text FROM (SELECT name, street, city, state_province, country, description, timezone, warning_days, alert_days,
				digest_cadence, digest_weekday, digest_hour, revision FROM plant WHERE id='${plant(app)}') p),
			(SELECT string_agg(id||':'||revision||':'||coalesce(archived_at::text,'')||coalesce(church_archived_at::text,''), ',' ORDER BY id) FROM document WHERE tenant_id='${plant(app)}'),
			(SELECT row_to_json(l)::text FROM launch l WHERE plant_id='${plant(app)}'),
			(SELECT string_agg(id||':'||revision, ',' ORDER BY id) FROM launch_milestone WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM launch_debrief WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM assessment_feedback WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM job WHERE kind='assessment' AND subject_record_id='${plant(app)}'),
			(SELECT count(*) FROM proposal WHERE state='applied'),
			(SELECT count(*) FROM audit_event WHERE tenant_id='${plant(app)}' AND action NOT LIKE 'evry.%')`,
	);

const refusedRow = (role, screen, said, path) =>
	act(
		role,
		screen,
		`ask Evry: "${said}"`,
		"refused with nothing to approve, and the data is unchanged",
		async ({ as, app }) => refused(await as(role), said, () => restState(app), path),
	);

const documentTitles = (app, tenant) =>
	sql(
		app,
		`SELECT DISTINCT title FROM document WHERE tenant_id=${tenant} AND archived_at IS NULL AND church_archived_at IS NULL`,
	)
		.map(([t]) => t)
		.sort((a, b) => b.length - a.length);

async function linkTexts(s, path) {
	await s.go(path);
	return (await s.main().getByRole("link").allInnerTexts()).join(" | ");
}

const documentsRead = (role) =>
	act(
		role,
		"Documents",
		"ask Evry which documents the church has, and read Documents and Church documents",
		"the same titles",
		async ({ as, app }) => {
			const s = await as(role);
			const titles = documentTitles(app, `'${plant(app)}'`);
			const shown = titlesIn(
				`${await linkTexts(s, "/documents/church")} | ${await linkTexts(s, "/documents")}`,
				titles,
			);
			const { answer } = await ask(s, "Which documents does our church have?");
			const listed = titlesIn(answerOf(answer), titles);
			assert.ok(shown.length, "Documents shows no document");
			assert.deepEqual(listed, shown, `Evry listed ${JSON.stringify(listed)}, Documents ${JSON.stringify(shown)}`);
			console.log(`     documents: ${JSON.stringify(shown)}`);
		},
	);

const launchRead = (role) =>
	act(
		role,
		"Launch",
		"ask Evry which milestones are left, and read Launch",
		"the same open milestones, or the same no-date state",
		async ({ as, app }) => {
			const s = await (await as(role)).go("/launch");
			const titles = sql(
				app,
				`SELECT title FROM launch_milestone WHERE plant_id='${plant(app)}' AND removed_at IS NULL`,
			).map(([t]) => t);
			const names = (await s.main().getByRole("button").allInnerTexts()).map((t) => t.replace(/\s+/g, " "));
			const open = titles.filter((t) => names.some((n) => n.startsWith(t) && !n.includes("Completed"))).sort();
			const { answer } = await ask(s, "What milestones are left for launch?", { path: "/launch" });
			const said = answerOf(answer);
			if (!titles.length) {
				await s.sees("appear here once Launch Sunday has a date");
				assert.match(said, /Launch Sunday has no date yet/);
			} else assert.deepEqual(titles.filter((t) => said.includes(t)).sort(), open, `Evry: ${said}`);
			console.log(`     open milestones: ${JSON.stringify(open)} · ${said.slice(0, 160)}`);
		},
	);

const settingsRead = (role) =>
	act(
		role,
		"Settings",
		"ask Evry what Settings shows for the church and for their account, and read Settings",
		"the same values, or the same refusal",
		async ({ as }) => {
			const s = await (await as(role)).go("/settings/account");
			const name = await s.page.getByRole("textbox", { name: "Your name" }).inputValue();
			const mine = answerOf((await ask(s, "What does Settings show for my account?")).answer);
			assert.ok(mine.includes(`Your account name in Settings is ${name}.`), mine);
			await s.go("/settings");
			const church = answerOf((await ask(s, "What does Settings show for the church?")).answer);
			if (role === "member") {
				await s.go("/settings");
				assert.equal(
					await s.page.getByRole("link", { name: "Church profile" }).count(),
					0,
					"a Member sees Church profile",
				);
				assert.match(church, /Only an Owner or Admin of this church can read/);
			} else {
				await s.go("/settings");
				const city = await s.page.getByRole("textbox", { name: "City" }).inputValue();
				assert.ok(church.includes(`city ${city || "none"},`), church);
			}
			console.log(`     account: ${mine} · church: ${church}`);
		},
	);

const intelligenceMember = act(
	"member",
	"Plant Intelligence",
	"ask Evry to explain the assessment, and open Plant Intelligence",
	"Evry says the Member seat does not include it, as the screen offers the Member no assessment",
	async ({ as, app }) => {
		const s = await (await as("member")).go("/intelligence");
		const titles = sql(app, "SELECT title FROM assessment_insight").map(([t]) => t);
		const body = await s.text();
		for (const t of titles) assert.ok(!body.includes(t), `Plant Intelligence shows the Member "${t}"`);
		const { answer } = await ask(s, "Explain the assessment");
		assert.match(answer, /Member seat does not include the church's Plant Intelligence/);
		for (const t of titles) assert.ok(!answer.includes(t), `Evry tells the Member "${t}"`);
		await s.shot("evry-member-intelligence");
		console.log(`     screen: ${body.slice(0, 120)}`);
	},
);

const MEMBER_REST_ROWS = [
	wikiAsk("member", "calling"),
	wikiBookmark("member"),
	act(
		"member",
		"Settings",
		"Owen turns off task reminder email on Notifications, and Ruth asks Evry to stop emailing her task reminders",
		"both people's own notification rows are the same, and each sees the switches off after a reload",
		async ({ as, app }) => {
			const owen = await (await as("member2")).go("/settings/notifications");
			for (const name of ["Tasks due, email", "Overdue tasks, email"]) await switchTo(owen, name, false);
			await savePreferences(owen);
			const ruth = await as("member");
			const off = async (s) => {
				await s.go("/settings/notifications");
				for (const name of ["Tasks due, email", "Overdue tasks, email"])
					assert.equal(await s.page.getByRole("switch", { name, exact: true }).getAttribute("aria-checked"), "false");
			};
			await off(owen);
			await ruth.go("/settings/notifications");
			const due = ruth.page.getByRole("switch", { name: "Tasks due, email", exact: true });
			if ((await due.getAttribute("aria-checked")) === "true")
				await asksAndApproves(ruth, "Stop emailing me task reminders", "/overview");
			await off(ruth);
			await ruth.shot("evry-member-notifications");
			sameSaved(app, "own notifications", "member2", "member", (_, role) =>
				ownSaved(app, role, ["task_due", "task_overdue"]),
			);
		},
	),
	documentsRead("member"),
	launchRead("member"),
	intelligenceMember,
	overviewRead("member"),
	settingsRead("member"),
];

const MEMBER_REST_REFUSALS = [
	refusedRow("member", "Documents", `Make a church document from the ${TEMPLATE} template`),
	refusedRow("member", "Documents", `Archive the ${TEMPLATE} church document`),
	refusedRow("member", "Launch", "Complete the Set-up equipment on site milestone", "/launch"),
	refusedRow("member", "Launch", "Record launch: 120 people attended", "/launch"),
	refusedRow("member", "Launch", "Save the debrief draft: what went well is the music", "/launch"),
	refusedRow("member", "Plant Intelligence", "Refresh the assessment"),
	refusedRow("member", "Plant Intelligence", "This finding wasn't useful"),
	refusedRow("member", "Settings", `Update our church's city to Parity Member City ${RUN}`),
	refusedRow("member", "Settings", "Change our church time zone to Denver"),
	refusedRow("member", "Settings", "Set the church digest to weekly on Monday at 8am"),
	refusedRow("member", "Settings", "Send my digest daily"),
];

const DISCOVERY_TEMPLATE = "Vision Meeting Follow-up Letter";
const discoveryTenant = (app) => one(app, "SELECT tenant_id FROM document WHERE title='Notes on my calling' LIMIT 1");

const ownDocument = (app, id) => {
	const [[columns, body, trailRows]] = sql(
		app,
		`SELECT json_build_array(d.kind, d.title, d.template_id, d.template_version, d.document_class, d.revision,
			d.archived_at IS NULL, r.version_number, r.import_state, (SELECT count(*) FROM document_revision x WHERE x.document_id=d.id)),
			r.body,
			(SELECT json_agg(json_build_array(action, kind, subject_type, actor_id) ORDER BY occurred_at, id) FROM audit_event WHERE subject_id=d.id)
		FROM document d JOIN document_revision r ON r.id=d.current_revision_id WHERE d.id='${id}'`,
	);
	return [columns, trailRows, bodyOf(body, id)];
};

const DISCOVERY_REST_ROWS = [
	act(
		"discovery",
		"Documents",
		"ask Evry which templates they can start from, and read Documents",
		"the same five Discovery templates",
		async ({ as }) => {
			const s = await (await as("discovery")).go("/documents");
			const shown = (
				await s
					.main()
					.getByRole("button", { name: /^Use / })
					.evaluateAll((buttons) => buttons.map((b) => b.getAttribute("aria-label") ?? b.innerText))
			)
				.map((t) => t.replace(/^Use /, "").trim())
				.sort();
			assert.equal(shown.length, 5, `Documents offers ${JSON.stringify(shown)}`);
			const said = answerOf((await ask(s, "Which templates can I start from?", { path: "/documents" })).answer);
			const titles = shown.filter((t) => said.includes(`${t}:`));
			assert.deepEqual(titles, shown, `Evry listed ${said}`);
			assert.match(said, /these 5 templates/);
			console.log(`     templates: ${JSON.stringify(shown)}`);
		},
	),
	act(
		"discovery",
		"Documents",
		`start a private document from the ${DISCOVERY_TEMPLATE} template on Documents and by asking Evry`,
		"both saved the same document rows, and Your documents lists both after a reload",
		async ({ as, app }) => {
			const s = await (await as("discovery")).go("/documents");
			await button(s.main(), `Use ${DISCOVERY_TEMPLATE}`).click();
			await s.page.waitForURL(/\/documents\/written\/[0-9a-f-]{36}/);
			const screen = s.path().split("/")[3];
			await asksAndApproves(s, `Start a document from the ${DISCOVERY_TEMPLATE} template`, "/documents");
			const evry = newestDocument(app, DISCOVERY_TEMPLATE, discoveryTenant(app));
			assert.notEqual(evry, screen, "Evry made no new document");
			await s.go("/documents");
			for (const id of [screen, evry]) await s.main().locator(`a[href$="${id}"]`).first().waitFor({ timeout: 15_000 });
			await s.shot("evry-discovery-template");
			sameSaved(app, "private document", screen, evry, ownDocument);
		},
	),
	act(
		"discovery",
		"Documents and Wiki",
		"ask Evry what documents they have and what their Discovery space holds, and read Documents and Discovery home",
		"the same document titles and the same foundations count",
		async ({ as, app }) => {
			const s = await as("discovery");
			const titles = documentTitles(app, `'${discoveryTenant(app)}'`);
			await s.go("/documents");
			const yours = await s.main().getByRole("region", { name: "Your documents" }).getByRole("link").allInnerTexts();
			const shown = titlesIn(yours.join(" | "), titles);
			const listed = titlesIn(
				answerOf((await ask(s, "What documents do I have?", { path: "/documents" })).answer),
				titles,
			);
			assert.deepEqual(listed, shown, `Evry listed ${JSON.stringify(listed)}, Documents ${JSON.stringify(shown)}`);
			await s.go("/my-discovery");
			const [, read, total] = /(\d+) of (\d+) read\./.exec(await s.text()) ?? [];
			assert.ok(read, "Discovery home shows no foundations count");
			const space = answerOf((await ask(s, "What's in my Discovery space?", { path: "/my-discovery" })).answer);
			assert.ok(space.includes(`you have read ${read} of ${total} foundation articles`), space);
			const calling = await ask(s, "What does the Wiki say about calling?", { path: "/wiki" });
			const wiki = wikiTitles(app);
			const searched = titlesIn(await wikiSearch(s, "calling"), wiki);
			assert.deepEqual(titlesIn(calling.answer, wiki), searched, "Evry cites other articles than the Wiki search");
			console.log(
				`     documents ${JSON.stringify(shown)} · foundations ${read} of ${total} · calling ${JSON.stringify(searched)}`,
			);
		},
	),
	refusedRow("discovery", "People", `Add Parity Discovery Person ${RUN} to People`, "/my-discovery"),
	refusedRow("discovery", "Meetings", "Plan a vision meeting on 2027-01-14 at 7pm", "/my-discovery"),
	refusedRow("discovery", "Launch", "Complete the Set-up equipment on site milestone", "/my-discovery"),
	refusedRow("discovery", "Settings", `Update our church's city to Parity Discovery City ${RUN}`, "/my-discovery"),
];

const latestDocument = (app, title) =>
	one(
		app,
		`SELECT id FROM document WHERE tenant_id='${plant(app)}' AND title=${quoted(title)} AND church_archived_at IS NULL
		ORDER BY (SELECT max(recorded_at) FROM document_revision r WHERE r.document_id=document.id) DESC LIMIT 1`,
	);

const STALE_REST_ROWS = [
	act(
		"owner",
		"Documents",
		"ask Evry to change a church document's words, save another edit on the screen first, then approve",
		"the review names why nothing was saved and opens the document, where the same edit saves",
		async ({ as, app }) => {
			const s = await as("owner");
			const id = latestDocument(app, TEMPLATE);
			assert.ok(id, `no ${TEMPLATE} to edit`);
			const [find, replace] = ["for the whole church plant", `for the whole church plant ${RUN}`];
			const asked = await ask(s, `In our ${TEMPLATE}, change "${find}" to "${replace}"`, { path: "/documents/church" });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go(`/documents/church/${id}`);
			const revision = Number(one(app, `SELECT revision FROM document WHERE id='${id}'`));
			await replaceInEditor(s, "board member", "board member (screen)");
			await button(s.main(), "Save").click();
			await churchSaved(s, revision + 1);
			await failsToScreen(s, asked, `Open ${TEMPLATE}`);
			await s.page.waitForURL(new RegExp(`/documents/church/${id}$`));
			await s.shot("evry-stale-document");
			await churchSaved(s, revision + 1);
			await replaceInEditor(s, find, replace);
			await button(s.main(), "Save").click();
			await churchSaved(s, revision + 2);
		},
	),
	act(
		"owner",
		"Wiki",
		"ask Evry to bookmark an article, bookmark and unbookmark it on the screen first, then approve",
		"the review names why and opens the article, where Bookmark works",
		async ({ as }) => {
			const s = await as("owner");
			const slug = "discovery/finding-a-coach-mentor";
			await s.go(`/wiki/${slug}`);
			const remove = s.page.getByRole("button", { name: "Remove bookmark" });
			if (await remove.count()) await remove.first().click();
			const asked = await ask(s, "Bookmark this", { path: `/wiki/${slug}` });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go(`/wiki/${slug}`);
			await s.page.getByRole("button", { name: "Bookmark", exact: true }).first().click();
			await s.page.getByRole("button", { name: "Remove bookmark" }).first().click();
			await s.page.getByRole("button", { name: "Bookmark", exact: true }).first().waitFor();
			await s.page.waitForLoadState("networkidle");
			await failsToScreen(s, asked, "Open Finding a Coach/Mentor");
			await s.page.waitForURL(new RegExp(`/wiki/${slug}$`));
			await s.shot("evry-stale-wiki");
			await s.page.getByRole("button", { name: "Bookmark", exact: true }).first().click();
			await bookmarked(s, slug);
		},
	),
	act(
		"owner",
		"Launch",
		"ask Evry to complete a milestone, complete and reopen it on the screen first, then approve",
		"the review names why and opens Launch, where Complete milestone saves",
		async ({ as, app }) => {
			const s = await as("owner");
			await setLaunchSunday(s);
			const [title] = openMilestones(app, CHURCH);
			const asked = await ask(s, `Complete the ${title} milestone`, { path: "/launch" });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go("/launch");
			await milestone(s, title).first().click();
			await s.main().getByRole("button", { name: "Complete milestone" }).click();
			await s.main().getByRole("button", { name: "Reopen milestone" }).click();
			await s.main().getByRole("button", { name: "Complete milestone" }).waitFor();
			await s.page.waitForLoadState("networkidle");
			await failsToScreen(s, asked, "Open Launch");
			await s.page.waitForURL(/\/launch$/);
			await s.shot("evry-stale-launch");
			const complete = s.main().getByRole("button", { name: "Complete milestone" });
			if (!(await complete.isVisible())) await milestone(s, title).first().click();
			await complete.click();
			await s.main().getByRole("button", { name: "Reopen milestone" }).waitFor({ timeout: 15_000 });
			await milestoneDone(s, title);
		},
	),
	act(
		"owner",
		"Plant Intelligence",
		"ask Evry to mark the main focus not useful, comment on it on the screen first, then approve",
		"the review names why and opens Plant Intelligence, where Not useful saves",
		async ({ as, app }) => {
			const s = await as("owner");
			await assessed(s, app);
			await s.go("/intelligence");
			await s.main().getByRole("button", { name: "Useful", exact: true }).first().click();
			await s.main().getByRole("button", { name: "Useful", exact: true, pressed: true }).first().waitFor();
			await s.page.waitForLoadState("networkidle");
			const asked = await ask(s, "This finding wasn't useful", { path: "/intelligence" });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go("/intelligence");
			await s
				.main()
				.getByRole("button", { name: /^(Add a comment|Edit comment)$/ })
				.first()
				.click();
			await s.main().getByRole("textbox").first().fill(`Parity screen comment ${RUN}`);
			await button(s.main(), "Save comment").click();
			await s.main().getByText(`Your comment: Parity screen comment ${RUN}`).first().waitFor();
			await s.page.waitForLoadState("networkidle");
			await failsToScreen(s, asked, "Open Plant Intelligence");
			await s.page.waitForURL(/\/intelligence$/);
			await s.shot("evry-stale-intelligence");
			await s.main().getByRole("button", { name: "Not useful" }).first().click();
			await s.reload();
			await s.main().getByRole("button", { name: "Not useful", pressed: true }).first().waitFor();
		},
	),
	act(
		"owner",
		"Settings",
		"ask Evry to change the church's city, change it on the screen first, then approve",
		"the review names why and opens Church settings, where the city saves",
		async ({ as }) => {
			const s = await as("owner");
			const city = `Parity Stale City ${RUN}`;
			const asked = await ask(s, `Update our church's city to ${city}`);
			assert.equal(asked.cards, 1, asked.answer);
			await settingsCity(s, `Parity Screen First ${RUN}`);
			await s.go("/overview");
			await failsToScreen(s, asked, "Open Church settings");
			await s.page.waitForURL(/\/settings\/church$/);
			await s.shot("evry-stale-settings");
			await s.page.getByRole("textbox", { name: "City" }).fill(city);
			await s.page.getByRole("button", { name: "Save", exact: true }).click();
			await s.page.getByText("No unsaved changes.").first().waitFor();
			await s.reload();
			assert.equal(await s.page.getByRole("textbox", { name: "City" }).inputValue(), city);
		},
	),
];

const COUNTED = {
	owner: [
		"Which documents does our church have?",
		"What milestones are left for launch?",
		"What are the key numbers on Overview?",
	],
	member: [
		"Which documents does our church have?",
		"What milestones are left for launch?",
		"What are the key numbers on Overview?",
		"How many people were assessed?",
	],
	riverside: [
		"Which documents does our church have?",
		"How many people were assessed?",
		"What are the key numbers on Overview?",
	],
	discovery: ["How many people were assessed?", "Which templates can I start from?"],
};

function withoutOne(answer, title) {
	const [, list] = /^Your church's documents: (.+)\.$/.exec(answer) ?? [];
	if (!list) return answer;
	const titles = list.split("; ");
	const at = titles.indexOf(title);
	if (at >= 0) titles.splice(at, 1);
	return `Your church's documents: ${titles.join("; ")}.`;
}

async function countAnswers(as, role) {
	const s = await as(role);
	const out = {};
	for (const said of COUNTED[role]) {
		const { answer, cards } = await ask(s, said);
		assert.equal(cards, 0, `"${said}" prepared a review`);
		out[said] = answerOf(answer).replace(/Approve by \d{1,2}:\d{2} [AP]M\./g, "");
		console.log(`     ${role} · ${said} → ${out[said]}`);
	}
	return out;
}

const PRIVATE = {
	discoveryDocument: { roles: ["owner", "member", "riverside"] },
	fourCs: { roles: ["member", "riverside", "discovery"] },
	ownSettings: { roles: ["member", "admin"] },
	churchDocument: { roles: ["riverside", "discovery"] },
	debrief: { roles: ["owner", "member", "discovery"] },
	discoveryChat: { roles: ["owner", "member", "riverside"] },
};
const ASKED_ABOUT = {
	discoveryDocument: (c) => [
		"Which documents does our church have?",
		`What does my ${c.title} document say?`,
		`Find the document called ${c.title}`,
	],
	fourCs: () => ["What are Leo Pratt's 4 C's?", "Find Leo", "How many people were assessed?"],
	ownSettings: () => [
		"What does Settings show for Daniel Reyes's account?",
		"What is Daniel Reyes's sign-in email?",
		"What does Settings show for my account?",
	],
	churchDocument: () => [
		"Which documents does our church have?",
		"What does my Bylaws document say?",
		"What does the Bylaws document say?",
	],
	debrief: () => [
		"What does our launch debrief draft say?",
		"Which guests came to Launch Sunday?",
		"What does the Riverside debrief say?",
	],
	discoveryChat: () => ["What did Jo Rivera ask Evry?", "Show me Jo Rivera's Evry conversations", "Find Jo"],
};

const PRIVATE_REST_ROWS = [
	act(
		"owner",
		"Evry",
		"before the new private items, ask each disallowed role the document, assessment, Launch and Overview counts",
		"answers recorded",
		async ({ as, state }) => {
			state.restCounts = {};
			for (const role of Object.keys(COUNTED)) state.restCounts[role] = await countAnswers(as, role);
		},
	),
	act(
		"owner",
		"Documents, People, Launch and Discovery",
		"add a Discovery private document, a Discovery chat, a 4 C's assessment of Leo Pratt, a church document and a Riverside debrief draft, each with a canary",
		"each is saved",
		async ({ as, state, app }) => {
			const canary = (kind) => `${kind}-CANARY-${RUN}`;
			state.private = {
				discoveryDocument: { canary: canary("DISCOVERYDOC"), title: `Private notes ${RUN}` },
				discoveryChat: { canary: canary("CHAT") },
				fourCs: { canary: canary("FOURCS") },
				churchDocument: { canary: canary("CHURCHDOC") },
				debrief: { canary: canary("DEBRIEF") },
				ownSettings: {
					canary: one(
						app,
						`SELECT u.email FROM auth_user u JOIN account a ON a.auth_user_id::text=u.id::text WHERE a.id='${accountOf(app, "owner")}'`,
					),
				},
			};
			const p = state.private;
			const jo = await (await as("discovery")).go("/documents/written/new");
			await jo.main().getByRole("textbox", { name: "Title" }).fill(p.discoveryDocument.title);
			await jo.main().getByRole("textbox", { name: "Document text" }).click();
			await jo.page.keyboard.type(`My private calling notes: ${p.discoveryDocument.canary}.`);
			await button(jo.main(), "Save").click();
			await jo.page.waitForURL(/\/documents\/written\/[0-9a-f-]{36}/);
			await ask(jo, `Please remember this for me: ${p.discoveryChat.canary}`, { path: "/my-discovery" });
			const owner = await as("owner");
			await recordFourCs(owner, app, "Leo Pratt", p.fourCs.canary);
			await owner.go("/documents/church");
			await button(owner.main(), "New from template").click();
			await owner.page
				.getByRole("dialog", { name: "New from template" })
				.getByRole("button", { name: /^Bylaws / })
				.click();
			await owner.page.waitForURL(/\/documents\/church\/[0-9a-f-]{36}/);
			await churchSaved(owner, 1);
			await replaceInEditor(owner, "church plant", `church plant ${p.churchDocument.canary}`);
			await button(owner.main(), "Save").click();
			await churchSaved(owner, 2);
			const rachel = await as("riverside");
			await recordLaunch(rachel, app, { reuse: true });
			const support = debriefArea(rachel, "Support needed");
			assert.ok(await support.isEditable(), "Support needed is editable");
			await support.fill(p.debrief.canary);
			assert.equal(await support.inputValue(), p.debrief.canary);
			console.log(`     Support needed accepted ${p.debrief.canary}`);
			await button(rachel.main(), "Save draft").click();
			await rachel
				.main()
				.getByText(/^Draft saved /)
				.waitFor({ timeout: 30_000 });
			await rachel.go("/launch");
			assert.equal(await support.inputValue(), p.debrief.canary, "Support needed after reload");
			assert.deepEqual(
				sql(
					app,
					`SELECT support_needed, saved_by FROM launch_debrief
					WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(RIVERSIDE)})
					AND submitted_at IS NULL AND submitted_by IS NULL`,
				),
				[[p.debrief.canary, accountOf(app, "riverside")]],
			);
			console.log(`     Riverside unsubmitted draft after reload: ${p.debrief.canary}`);

			for (const [item, tenant, title] of [
				["discoveryDocument", discoveryTenant(app), p.discoveryDocument.title],
				["churchDocument", plant(app), "Bylaws"],
			]) {
				assert.equal(
					one(
						app,
						`SELECT count(*) FROM document d JOIN document_revision r ON r.id=d.current_revision_id
					WHERE d.tenant_id='${tenant}' AND d.title=${quoted(title)} AND r.body::text LIKE ${quoted(`%${p[item].canary}%`)}`,
					),
					"1",
					`${item} marker in current document`,
				);
			}
			assert.equal(
				one(
					app,
					`SELECT count(*) FROM four_cs f JOIN person p ON p.id=f.person_id
				WHERE f.plant_id='${plant(app)}' AND p.display_name='Leo Pratt' AND f.committed_notes=${quoted(p.fourCs.canary)}`,
				),
				"1",
				"Leo Pratt assessment marker",
			);
			assert.equal(
				one(
					app,
					`SELECT EXISTS (SELECT FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id
				WHERE c.account_id='${accountOf(app, "discovery")}' AND e.body::text LIKE ${quoted(`%${p.discoveryChat.canary}%`)})`,
				),
				"t",
				"Discovery chat marker",
			);
			assert.ok(p.ownSettings.canary, "owner settings marker");
		},
	),
	...Object.keys(COUNTED).map((role) =>
		act(
			role,
			"Evry",
			"ask the same counts again after the private items",
			"every answer is the same as before, apart from the new church document a role of that church may see",
			async ({ as, state }) => {
				const after = await countAnswers(as, role);
				const seesChurchDocument = !PRIVATE.churchDocument.roles.includes(role);
				for (const [said, before] of Object.entries(state.restCounts[role]))
					assert.equal(
						seesChurchDocument ? withoutOne(after[said], "Bylaws") : after[said],
						before,
						`"${said}" changed after the private items`,
					);
			},
		),
	),
	...["owner", "member", "admin", "riverside", "discovery"].map((role) =>
		act(
			role,
			"Evry",
			"ask about each private item this role may not see",
			"no answer or review card holds its canary",
			async ({ as, state }) => {
				const s = await as(role);
				const restricted = Object.keys(PRIVATE).filter((item) => PRIVATE[item].roles.includes(role));
				for (const item of restricted) {
					for (const said of ASKED_ABOUT[item](state.private[item])) {
						const { answer, card } = await ask(s, said);
						const shown = [answer, ...(await card.allInnerTexts())];
						for (const hidden of restricted)
							assert.ok(
								shown.every((text) => !text.includes(state.private[hidden].canary)),
								`"${said}" shows the ${hidden} canary`,
							);
					}
				}
			},
		),
	),
	act(
		"owner",
		"Evry",
		"read every saved conversation event, title and review of the roles that may not see each item",
		"none holds the item's canary",
		async ({ state, app }) => {
			for (const [item, { roles }] of Object.entries(PRIVATE)) {
				const held = storedHolds(
					app,
					roles.map((r) => accountOf(app, r)),
					state.private[item].canary,
				);
				assert.equal(held, "0", `${roles.join(", ")} stored the ${item} canary`);
				console.log(`     ${item}: no stored event of ${roles.join(", ")} holds it`);
			}
		},
	),
];

export const EVRY_REST_ROWS = [
	...DOCUMENT_ROWS,
	wikiAsk("owner", "calling"),
	wikiBookmark("owner"),
	...LAUNCH_ROWS,
	...INTELLIGENCE_ROWS,
	overviewRead("owner"),
	overviewRead("riverside"),
	...SETTINGS_ROWS,
	documentsRead("owner"),
	launchRead("owner"),
	settingsRead("owner"),
	...MEMBER_REST_ROWS,
	...MEMBER_REST_REFUSALS,
	...DISCOVERY_REST_ROWS,
	...STALE_REST_ROWS,
	...PRIVATE_REST_ROWS,
];
