import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cronTick } from "../../../tools/app/local.ts";
import { addPerson, COLLISION_ROWS, newTeam } from "./collisions.mjs";
import { quoted, sql } from "./evry.mjs";
import { download, exportPeople, textOf } from "./files.mjs";
import { button, RUN } from "./owner.mjs";
import { act } from "./rows.mjs";

const today = (app) =>
	sql(app, "SELECT to_char(now() AT TIME ZONE timezone,'YYYY-MM-DD') FROM plant WHERE name='Harvest Point (QA)'")[0][0];

function outbox(app) {
	const files = new Map();
	if (!existsSync(app.outbox)) return files;
	for (const name of readdirSync(app.outbox, { recursive: true }).map(String)) {
		const path = join(app.outbox, name);
		if (!statSync(path).isFile()) continue;
		const bytes = readFileSync(path);
		files.set(name, { hash: createHash("sha256").update(bytes).digest("hex"), text: bytes.toString("utf8") });
	}
	return files;
}

function mailKept(before, after, stale) {
	for (const [name, { hash }] of before) {
		assert.ok(after.has(name), `sent mail ${name} is gone after the correction`);
		assert.equal(after.get(name).hash, hash, `sent mail ${name} changed after the correction`);
	}
	const added = [...after.keys()].filter((name) => !before.has(name));
	for (const name of added)
		for (const old of stale)
			assert.equal(after.get(name).text.includes(old), false, `new mail ${name} repeats the old value "${old}"`);
	const naming = stale.length ? `, none naming ${stale.map((v) => `"${v}"`).join(" or ")}` : "";
	return `outbox: ${before.size} sent messages byte-identical after the correction, ${added.length} new${naming}`;
}

async function settleJobs(app) {
	for (let n = 0; n < 3; n += 1) assert.equal(await cronTick(app.repo), 200, "the job run failed");
}

async function stored(app, s, query, what) {
	for (let n = 0; n < 80; n += 1) {
		if (sql(app, query).length) return;
		await s.page.waitForTimeout(250);
	}
	assert.fail(`${what} was not stored`);
}

const exportNames = async (s, adult) =>
	(await exportPeople(s, `/people?adult=${adult}`)).rows.map((r) => `${r.first_name} ${r.last_name}`);

const exportHeader = async (s) =>
	(await exportPeople(s)).bytes
		.toString()
		.replace(/^\ufeff/, "")
		.split(/\r?\n/)[0];

function report(lines) {
	for (const line of lines) console.log(`     ${line}`);
}

async function personPage(s, id) {
	await s.go(`/people/${id}`);
	await s.main().getByRole("heading", { level: 1 }).waitFor();
	return s.text();
}

async function menuItem(s, menu, item) {
	await button(s.main(), menu).click();
	await s.page.getByRole("menuitem", { name: item }).click();
}

async function classify(app, s, id, value, reason) {
	await s.go(`/people/${id}`);
	await menuItem(s, "More actions", /^(Record|Correct) adult or child$/);
	const form = s.page.getByRole("dialog", { name: /adult or child$/ });
	await form.getByRole("combobox", { name: "Adult or child" }).click();
	await s.page.getByRole("option", { name: value, exact: true }).click();
	await form.getByLabel("As of").fill(today(app));
	await form.getByRole("textbox", { name: "Reason" }).fill(reason);
	await button(form, "Save correction").or(button(form, "Record")).first().click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(
		app,
		s,
		`SELECT 1 FROM person WHERE id=${quoted(id)} AND adult_classification=${quoted(value.toLowerCase())}`,
		`${value} for the person`,
	);
}

async function commit(app, s, id) {
	await s.go(`/people/${id}`);
	await button(s.main(), "Record commitment").click();
	const form = s.page.getByRole("dialog", { name: /commitment$/ });
	await button(form, "Save commitment").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(app, s, `SELECT 1 FROM person WHERE id=${quoted(id)} AND stage='core_group'`, "the commitment");
}

async function household(app, s, headId, memberId, memberFirst, name) {
	await s.go(`/people/${headId}`);
	await button(s.main(), "Start a household").click();
	const start = s.page.getByRole("dialog", { name: "Start a household" });
	await start.getByRole("textbox", { name: "Household name" }).fill(name);
	await button(start, "Start household").click();
	await start.waitFor({ state: "hidden", timeout: 30_000 });
	await s.go(`/people/${memberId}`);
	await button(s.main(), "Add to a household").click();
	const join = s.page.getByRole("dialog", { name: `Add ${memberFirst} to a household` });
	await join.getByRole("searchbox", { name: "Search households" }).fill(name);
	await join.getByRole("radio", { name }).click();
	await join.getByRole("combobox", { name: `${memberFirst}'s role in ${name}` }).click();
	await s.page.getByRole("option", { name: "Other", exact: true }).click();
	await button(join, "Add to household").click();
	await join.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(
		app,
		s,
		`SELECT 1 FROM person WHERE id=${quoted(memberId)} AND household_id IS NOT NULL`,
		"the household",
	);
}

async function listed(s, filter, name) {
	await s.go(`/people?adult=${filter}&q=${encodeURIComponent(name)}`);
	await s.main().getByRole("heading", { level: 1 }).waitFor();
	await s.page.waitForTimeout(300);
	const link = s.main().getByRole("link", { name, exact: true });
	return (await link.count()) > 0;
}

async function committedAdults(s) {
	await s.go("/intelligence");
	const text = await s.text();
	const found = /Committed adults known so far:? (\d+)/.exec(text) ?? /(\d+) committed adults? known so far/.exec(text);
	assert.ok(found, "Plant Intelligence shows no committed-adult count");
	return Number(found[1]);
}

const ADULT_ROW = act(
	"admin",
	"People",
	"correct a person recorded as an adult to a child",
	"People lists and filters, the person's page, the household, Plant Intelligence's committed adults and the people export CSV show a child; sent mail keeps its bytes",
	async ({ as, app }) => {
		const s = await as("admin");
		const kid = { first: "Kit", name: `Kit Parity${RUN}` };
		const head = { name: `Pat Parity${RUN}` };
		kid.id = await addPerson(s, app, kid.name);
		head.id = await addPerson(s, app, head.name);
		await commit(app, s, kid.id);
		await classify(app, s, kid.id, "Adult", "Entered from the sign-up card");
		await classify(app, s, head.id, "Adult", "Leads the household");
		await household(app, s, head.id, kid.id, kid.first, `Parity${RUN} household`);
		await settleJobs(app);

		const before = {
			page: await personPage(s, kid.id),
			adults: await listed(s, "adult", kid.name),
			children: await listed(s, "child", kid.name),
			intelligence: await committedAdults(s),
			adultExport: await exportNames(s, "adult"),
			childExport: await exportNames(s, "child"),
		};
		assert.match(before.page, /Adult or child Adult/);
		assert.equal(before.adults, true, "before: the Adult filter misses the person");
		assert.equal(before.children, false, "before: the Child filter lists the person");
		assert.ok(before.adultExport.includes(kid.name) && !before.childExport.includes(kid.name));
		const mail = outbox(app);

		await classify(app, s, kid.id, "Child", "Kit is nine; the card was a parent's");
		await settleJobs(app);

		const after = {
			page: await personPage(s, kid.id),
			adults: await listed(s, "adult", kid.name),
			children: await listed(s, "child", kid.name),
			intelligence: await committedAdults(s),
			adultExport: await exportNames(s, "adult"),
			childExport: await exportNames(s, "child"),
		};
		assert.match(after.page, /Adult or child Child/, "the person's page");
		assert.match(
			after.page,
			new RegExp(`${kid.first} is marked as a child`),
			"the household card on the person's page",
		);
		assert.equal(after.adults, false, "the Adult filter still lists the person");
		assert.equal(after.children, true, "the Child filter misses the person");
		assert.equal(after.intelligence, before.intelligence - 1, "Plant Intelligence's committed adults");
		assert.ok(!after.adultExport.includes(kid.name), "the Adult people export still holds the person");
		await s.go("/overview");
		await s.lacks("adult");
		assert.ok(after.childExport.includes(kid.name), "the Child people export misses the person");
		const kept = mailKept(mail, outbox(app), []);
		report([
			"screens: the person's page (Adult or child, household card), People filtered Adult and Child, Plant Intelligence committed adults",
			"files: people export CSV filtered Adult and Child (the CSV has no adult column; the filter decides who is in it)",
			"not carried: Overview shows no adult count (its text and dashboard read hold none)",
			kept,
		]);
	},
);

async function planMeeting(app, s, title, guests, at) {
	await s.go("/meetings");
	await button(s.main(), "Plan a meeting").click();
	const form = s.page.getByRole("dialog", { name: "Plan a meeting" });
	await form.getByRole("combobox", { name: "Kind of meeting" }).click();
	await s.page.getByRole("option", { name: "Vision meeting", exact: true }).click();
	await form.getByRole("textbox", { name: "Title" }).fill(title);
	await form.getByLabel("Date").fill(at.date);
	await form.getByLabel("Start time").fill(at.time);
	await button(form, "Plan meeting").click();
	await s.page.waitForURL(/\/meetings\/[0-9a-f-]{36}$/, { timeout: 30_000 });
	const id = s.path().split("/")[2];
	await button(s.main(), "Add guest").first().click();
	const add = s.page.getByRole("dialog", { name: "Add guest" });
	for (const name of guests) {
		await add.getByLabel("Search people for guests").fill(name);
		await add.getByRole("checkbox", { name }).check();
	}
	await button(add, guests.length > 1 ? `Add ${guests.length} guests` : "Add guest").click();
	await add.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(
		app,
		s,
		`SELECT 1 FROM participation WHERE meeting_id=${quoted(id)} HAVING count(*)=${guests.length}`,
		"the guests",
	);
	return id;
}

async function markAttended(app, s, id, names) {
	await s.go(`/meetings/${id}`);
	for (const name of names) {
		await button(s.main(), `Actions for ${name}`).click();
		await s.page.getByRole("menuitem", { name: "Mark as attended" }).click();
		await s.main().getByText("Attended").first().waitFor();
	}
	await s.go(`/meetings/${id}?tab=results`);
	await button(s.main(), "Finalize attendance").click();
	const form = s.page.getByRole("dialog", { name: "Finalize attendance" });
	await button(form, "Finalize").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await s.main().getByText(`${names.length} attended`).first().waitFor();
	for (const step of ["Mark as completed", "Start the meeting", "Mark as completed"]) {
		if (sql(app, `SELECT 1 FROM meeting WHERE id=${quoted(id)} AND status='completed'`).length) return;
		await s.go(`/meetings/${id}`);
		await s
			.main()
			.getByRole("button", { name: /^Status / })
			.click();
		const item = s.page.getByRole("menuitem", { name: step });
		if (!(await item.count())) {
			await s.page.keyboard.press("Escape");
			continue;
		}
		await item.click();
		const confirm = s.page.getByRole("alertdialog");
		if (await confirm.isVisible().catch(() => false)) await confirm.getByRole("button").last().click();
		await s.page.waitForTimeout(1000);
	}
	await stored(app, s, `SELECT 1 FROM meeting WHERE id=${quoted(id)} AND status='completed'`, "the held meeting");
}

async function correctAttendance(s, id, untick, reason) {
	await s.go(`/meetings/${id}?tab=results`);
	await button(s.main(), "Correct attendance").click();
	const form = s.page.getByRole("dialog", { name: "Correct attendance" });
	await form.getByRole("checkbox", { name: untick }).uncheck();
	await form.getByRole("textbox", { name: "Reason" }).fill(reason);
	await button(form, "Save correction").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
}

async function attendanceScreens(s, meetingId, people) {
	await s.go(`/meetings/${meetingId}?tab=results`);
	const results = await s.text();
	const pages = {};
	for (const p of people) pages[p.name] = await personPage(s, p.id);
	await s.go("/tasks/follow-ups");
	const followUps = await s.text();
	await s.go("/overview");
	const overview = await s.text();
	await s.go("/intelligence/journey");
	const intelligence = await s.text();
	await s.go("/meetings");
	const meetings = await s.text();
	return { results, pages, followUps, overview, intelligence, meetings };
}

const attendedCount = (text) => Number(/(\d+) attended/.exec(text)?.[1]);

const minutesAgo = (app, minutes) => {
	const [date, time] = sql(
		app,
		`SELECT to_char(now() AT TIME ZONE p.timezone - interval '${minutes} minutes','YYYY-MM-DD HH24:MI') FROM plant p WHERE p.name='Harvest Point (QA)'`,
	)[0][0].split(" ");
	return { date, time };
};

async function agendaText(s, meetingId) {
	const response = await s.page.context().request.get(new URL(`/meetings/${meetingId}/agenda`, s.page.url()).href);
	assert.equal(response.status(), 200, "the agenda PDF did not download");
	return textOf("pdf", await response.body());
}

const reportRow = (text, title) => Number(new RegExp(`${title}, \\w{3} \\w{3} \\d+ (\\d+) `).exec(text)?.[1]);
const seenTwice = (text) => /(\d+) then (\d+) attended\./.exec(text)?.slice(1).map(Number);

const ATTENDANCE_ROW = act(
	"admin",
	"Meeting attendance",
	"correct a wrong attendance mark on the latest held Vision meeting",
	"the meeting, the person's page, follow-ups, Overview, Plant Intelligence and the Vision meeting report show the corrected mark; no file carries a mark; sent mail keeps its bytes",
	async ({ as, app }) => {
		const s = await as("admin");
		const title = `Parity vision ${RUN}`;
		const people = [{ name: `Ada Attend${RUN}` }, { name: `Bo Absent${RUN}` }];
		for (const p of people) p.id = await addPerson(s, app, p.name);
		const earlier = await planMeeting(app, s, `Parity first vision ${RUN}`, [people[0].name], minutesAgo(app, 3));
		await markAttended(app, s, earlier, [people[0].name]);
		const meetingId = await planMeeting(
			app,
			s,
			title,
			people.map((p) => p.name),
			minutesAgo(app, 2),
		);
		await markAttended(
			app,
			s,
			meetingId,
			people.map((p) => p.name),
		);
		await settleJobs(app);
		const before = await attendanceScreens(s, meetingId, people);
		const agendaBefore = await agendaText(s, meetingId);
		const csvHeader = await exportHeader(s);
		assert.equal(attendedCount(before.results), 2, "before: the meeting does not count two attended");
		assert.match(
			before.pages[people[1].name],
			new RegExp(`Follow up with ${people[1].name}`),
			"before: Bo's page has no follow-up",
		);
		assert.match(
			before.followUps,
			new RegExp(`Follow up with ${people[1].name}`),
			"before: no follow-up for the wrong mark",
		);
		assert.equal(seenTwice(before.intelligence)?.[1], 2, "before: Plant Intelligence's latest Vision meeting");
		assert.equal(reportRow(before.meetings, title), 2, "before: the Vision meeting report");
		const mail = outbox(app);

		await correctAttendance(s, meetingId, people[1].name, "Bo was on the sign-in sheet by mistake");
		await settleJobs(app);
		const after = await attendanceScreens(s, meetingId, people);
		const agendaAfter = await agendaText(s, meetingId);
		assert.equal(attendedCount(after.results), 1, "the meeting's attended count");
		assert.match(after.pages[people[1].name], /No longer needed/, "Bo's follow-up on his page");
		assert.doesNotMatch(after.pages[people[1].name], new RegExp(`Follow up with ${people[1].name}`), "Bo's page");
		assert.doesNotMatch(after.followUps, new RegExp(`Follow up with ${people[1].name}`), "the follow-ups list");
		assert.match(after.overview, new RegExp(`Attendance corrected for ${title}`), "Overview's recent changes");
		assert.deepEqual(
			seenTwice(after.intelligence),
			[seenTwice(before.intelligence)[0], 1],
			"Plant Intelligence's last two Vision meetings",
		);
		assert.equal(reportRow(after.meetings, title), 1, "the Vision meeting report");
		for (const text of [agendaBefore, agendaAfter])
			assert.ok(text.includes(people[1].name), "the agenda lists invited guests");
		assert.doesNotMatch(csvHeader, /attend|presence/i, "the people export has an attendance column");
		const kept = mailKept(mail, outbox(app), []);
		report([
			"screens: the meeting's Results (attended count), Bo's page (follow-up closed as no longer needed), Follow-ups, Overview recent changes, Plant Intelligence Journey (last two Vision meetings' attendance), Meetings' Vision meeting report",
			"not carried: the meeting agenda PDF lists invited guests, not marks (Bo is on it before and after); the people export CSV has no attendance column (header read); no other download reads participation",
			kept,
		]);
	},
);

async function leadRole(app, s, teamId, role) {
	await s.go(`/ministries/${teamId}`);
	await button(s.main(), "Add role").click();
	await s.page.getByRole("menuitem", { name: "New blank role" }).click();
	const form = s.page.getByRole("dialog", { name: "New role" });
	await form.getByRole("textbox", { name: "Name" }).fill(role);
	await form.getByRole("checkbox", { name: /Leadership role/ }).check();
	await button(form, "Add role").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(app, s, `SELECT 1 FROM team_role WHERE team_id=${quoted(teamId)} AND name=${quoted(role)}`, "the role");
}

const tenure = (teamId, person, ended) =>
	`SELECT 1 FROM team_tenure t JOIN team_role r ON r.id=t.role_id WHERE r.team_id=${quoted(teamId)} AND t.person_id=${quoted(person.id)} AND t.ended_on ${ended}`;

async function fillRole(app, s, teamId, role, person) {
	await s.go(`/ministries/${teamId}`);
	await s
		.main()
		.getByRole("button", { name: `Fill ${role}` })
		.click();
	const form = s.page.getByRole("dialog", { name: `Fill ${role}` });
	await form.getByLabel(/^Search people/).fill(person.name);
	await form.getByRole("radio", { name: person.name }).click();
	await button(form, "Fill role").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(app, s, tenure(teamId, person, "IS NULL"), `${person.name} in ${role}`);
}

async function removeFromTeam(app, s, teamId, person) {
	await s.go(`/ministries/${teamId}`);
	await s
		.main()
		.getByRole("tab", { name: /^People/ })
		.click();
	await s
		.main()
		.getByRole("button", { name: `Remove ${person.name} from ministry` })
		.click();
	const confirm = s.page.getByRole("alertdialog").or(s.page.getByRole("dialog", { name: /^Remove / }));
	await button(confirm, "Remove from ministry").click();
	await confirm.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(app, s, tenure(teamId, person, "IS NOT NULL"), `${person.name}'s ended place`);
}

async function teamPage(s, teamId) {
	await s.go(`/ministries/${teamId}`);
	const roles = await s.text();
	await s
		.main()
		.getByRole("tab", { name: /^People/ })
		.click();
	await s
		.main()
		.getByText(/^(Serving now|No one serves)/)
		.first()
		.waitFor();
	return `${roles} ${await s.text()}`;
}

async function orgChartFiles(s) {
	await s.go("/ministries?view=chart");
	const svg = await download(s, () => button(s.main(), "Download SVG").click());
	const pdf = await download(s, () => button(s.main(), "Download PDF").click());
	const svgText = svg.bytes
		.toString()
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ");
	return { svg: svgText, pdf: await textOf("pdf", pdf.bytes), screen: await s.text() };
}

async function ministryCounts(s, teams) {
	await s.go("/ministries");
	const list = await s.text();
	const serving = {};
	for (const team of teams) {
		const card = (await s.main().locator(`a[href="/ministries/${team.id}"]`).first().innerText()).replace(/\s+/g, " ");
		serving[team.name] = Number(/Serving (\d+) (person|people)/.exec(card)?.[1]);
	}
	const leaderless = /(\d+) ministries have no leader/.exec(list)?.[1] ?? (/ has no leader/.test(list) ? 1 : 0);
	return { list, serving, rolesFilled: Number(/Roles filled (\d+)/.exec(list)?.[1]), leaderless: Number(leaderless) };
}

async function directorTeamCounts(app, as) {
	const counts = {};
	for (const who of ["sending", "network"]) {
		const d = await as(who);
		await d.go(`/network/plants/${harvestId(app)}`);
		await d.main().getByRole("heading", { level: 1 }).waitFor();
		counts[who] = /(\d+ of \d+) roles filled/.exec(await d.text())?.[1];
		assert.ok(counts[who], `${who}'s plant view shows no Ministry teams roles filled count`);
	}
	return counts;
}

const leads = (text, team, person) => new RegExp(`${team} (Forming )?(\\S+ )?Leader: ${person}`).test(text);

const TEAM_ROW = act(
	"admin",
	"Ministries",
	"move a person off the wrong ministry: remove them from one leadership role and fill the right one",
	"both ministries' pages, the person's Ministry roles, the Ministries list and its counts, the directors' Ministry teams counts, the organization view, and the organization chart SVG and PDF downloaded before and after show the corrected placement; no other file carries it; sent mail keeps its bytes",
	async ({ as, app }) => {
		const s = await as("admin");
		const person = { name: `Tia Teams${RUN}` };
		person.id = await addPerson(s, app, person.name);
		const role = `Lead ${RUN}`;
		const wrong = { name: `Parity Green ${RUN}` };
		const right = { name: `Parity Blue ${RUN}` };
		for (const team of [wrong, right]) {
			team.id = await newTeam(s, team.name);
			await leadRole(app, s, team.id, role);
		}
		await fillRole(app, s, wrong.id, role, person);
		const read = async () => ({
			wrong: await teamPage(s, wrong.id),
			right: await teamPage(s, right.id),
			person: await personPage(s, person.id),
			...(await ministryCounts(s, [wrong, right])),
			directors: await directorTeamCounts(app, as),
			chart: await orgChartFiles(s),
		});
		const before = await read();
		assert.deepEqual(before.serving, { [wrong.name]: 1, [right.name]: 0 }, "before: the ministry cards' people counts");
		assert.match(
			before.wrong,
			new RegExp(`Serving now.*${person.name}`),
			"before: the wrong ministry lacks the person",
		);
		assert.doesNotMatch(before.right, new RegExp(person.name), "before: the right ministry lists the person");
		assert.match(
			before.person,
			new RegExp(`Ministry roles.*${role}.*${wrong.name}`),
			"before: the person's Ministry roles",
		);
		for (const text of [before.list, before.chart.screen, before.chart.svg, before.chart.pdf])
			assert.ok(
				leads(text, wrong.name, person.name) && !leads(text, right.name, person.name),
				"before: the wrong leader",
			);
		const mail = outbox(app);

		await removeFromTeam(app, s, wrong.id, person);
		await fillRole(app, s, right.id, role, person);
		await settleJobs(app);
		const after = await read();
		assert.doesNotMatch(
			after.wrong.split("Served before")[0],
			new RegExp(person.name),
			"the wrong ministry still serves the person",
		);
		assert.match(after.wrong, new RegExp(`Served before.*${person.name}`), "the wrong ministry's history");
		assert.match(after.right, new RegExp(`Serving now.*${person.name}`), "the right ministry's roster");
		assert.match(after.person, new RegExp(`Ministry roles.*${role}.*${right.name}`), "the person's Ministry roles");
		for (const [where, text] of [
			["the Ministries list", after.list],
			["the Organization view", after.chart.screen],
			["the organization chart SVG", after.chart.svg],
			["the organization chart PDF", after.chart.pdf],
		]) {
			assert.equal(
				leads(text, wrong.name, person.name),
				false,
				`${where} still names the person leader of ${wrong.name}`,
			);
			assert.equal(
				leads(text, right.name, person.name),
				true,
				`${where} does not name the person leader of ${right.name}`,
			);
		}
		assert.deepEqual(after.serving, { [wrong.name]: 0, [right.name]: 1 }, "the ministry cards' people counts");
		assert.equal(after.rolesFilled, before.rolesFilled, "Ministries' Roles filled counts the ended place");
		assert.equal(after.leaderless, before.leaderless, "Ministries' leaderless count after a move");
		assert.deepEqual(after.directors, before.directors, "the directors' Ministry teams roles filled after a move");
		const csvHeader = await exportHeader(s);
		assert.doesNotMatch(csvHeader, /team|ministr|role/i, "the people export has a ministry column");
		const kept = mailKept(mail, outbox(app), []);
		report([
			"screens: both ministries' pages (roles, Serving now, Served before), the person's Ministry roles, Ministries list, Organization view",
			`counts: ministry cards' Serving 1/0 -> 0/1; Ministries' Roles filled ${after.rolesFilled} and leaderless ${after.leaderless}, unchanged by a move; directors' Ministry teams roles filled sending ${after.directors.sending}, network ${after.directors.network}, unchanged`,
			"files: organization chart SVG and PDF downloaded before and after",
			"not carried: the people export CSV has no ministry column (header read); a generated document's pastor reads only the Senior pastor template role (documents/access.ts seniorPastorName), which this custom role is not; the agenda's role column lists roles only for a team meeting's attendees (documents/meeting-read.ts), and the person attends no meeting",
			kept,
		]);
	},
);

const HARVEST = "Harvest Point (QA)";
const harvestId = (app) => sql(app, `SELECT id FROM plant WHERE name=${quoted(HARVEST)}`)[0][0];
const launchCard = (s) => s.main().locator('[aria-labelledby="launch-outcome"]');

async function scheduleLaunch(app, s) {
	await s.go("/launch");
	const sunday = new Date(today(app));
	sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay());
	const held = sunday.toISOString().slice(0, 10);
	await button(s.main(), "Set Launch Sunday").first().click();
	const form = s.page.getByRole("dialog", { name: "Set Launch Sunday" });
	await form.getByLabel("Launch Sunday").fill(held);
	await button(form, "Set date").click();
	await form.waitFor({ state: "hidden" });
	await stored(
		app,
		s,
		`SELECT 1 FROM launch WHERE plant_id=${quoted(harvestId(app))} AND status='scheduled'
		AND target_date=${quoted(held)} AND actual_date IS NULL`,
		"the scheduled Launch Sunday",
	);
	return held;
}

async function launchOutcome(app, s, held, attendance, reason) {
	await s.go("/launch");
	const correcting = reason !== undefined;
	await button(launchCard(s), correcting ? "Correct" : "Record Launch Sunday").click();
	const form = s.page.getByRole("dialog", { name: correcting ? "Correct Launch Sunday" : "Record Launch Sunday" });
	if (!correcting) await form.getByLabel("Date held").fill(held);
	await form.getByRole("textbox", { name: /^Attendance/ }).fill(String(attendance));
	if (correcting) await form.getByRole("textbox", { name: /^Reason/ }).fill(reason);
	await button(form, correcting ? "Save correction" : "Record").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(
		app,
		s,
		`SELECT 1 FROM launch WHERE plant_id=${quoted(harvestId(app))} AND actual_date=${quoted(held)} AND attendance=${attendance}`,
		"the attendance",
	);
}

async function debrief(app, s, missing, note) {
	await s.go("/launch");
	const form = s.main().locator('[aria-labelledby="launch-debrief"]');
	if (!missing) await button(form, "Correct debrief").click();
	await form.getByRole("textbox", { name: "What went well" }).fill(note);
	await form.getByRole("radio", { name: missing ? "Yes" : "No", exact: true }).click();
	if (missing)
		await form
			.getByRole("textbox", { name: "How many?" })
			.or(form.getByRole("spinbutton", { name: "How many?" }))
			.fill(String(missing));
	await button(form, missing ? "Submit debrief" : "Submit correction").click();
	await stored(
		app,
		s,
		`SELECT 1 FROM launch_debrief WHERE plant_id=${quoted(harvestId(app))} AND submitted_at IS NOT NULL AND went_well=${quoted(note)}
		AND missing_names=${quoted(missing ? "yes" : "no")}`,
		"the debrief",
	);
}

async function checkAttendance(card, attendance, where) {
	const count = card.locator('dt:text-is("Attendance") + dd');
	await count.waitFor();
	assert.equal(await count.innerText(), String(attendance), where);
}

async function launchScreens(app, as, attendance, corrected) {
	const owner = await as("owner");
	await owner.go("/launch");
	await checkAttendance(launchCard(owner), attendance, "Launch Sunday");
	const debrief = owner.main().locator('[aria-labelledby="launch-debrief"]');
	const submitted = debrief.getByRole("region", { name: "Submitted debrief" });
	const answer = submitted.locator('dt:has-text("entered by name") + dd');
	await answer.waitFor();
	assert.equal(await answer.innerText(), corrected ? "No" : "Yes, 3", "submitted guest answer");
	const evidence = debrief.getByRole("listitem").filter({ hasText: "Guest names entered" });
	assert.match(
		await evidence.innerText(),
		corrected ? /The debrief says every guest is in People/ : /3 remaining, as the debrief says/,
	);
	if (corrected) assert.doesNotMatch(await debrief.innerText(), /remaining|Yes, 3/);

	const message = corrected ? "Every guest is in People." : "3 guests still need to be entered in People.";
	const summary = owner.main().locator('[aria-labelledby="launch-summary"]');
	await summary.getByRole("textbox", { name: /^Summary/ }).fill(message);
	await button(summary, "Preview").click();
	await summary.getByRole("region", { name: "Preview" }).getByText(message, { exact: true }).waitFor();
	await button(summary, corrected ? "Publish new version" : "Publish").click();
	await summary.getByRole("region", { name: "Published" }).getByText(message, { exact: true }).waitFor();

	await owner.go("/intelligence/journey");
	const entry = owner
		.main()
		.getByRole("listitem")
		.filter({ has: owner.page.getByText("Launch Sunday held", { exact: true }) });
	const result = entry.locator("p").filter({ hasText: /attended|People/ });
	await result.waitFor();
	assert.equal(await result.innerText(), `${attendance} attended. ${message}`, "Plant Intelligence Journey");
	await owner.shot(corrected ? "journey-corrected" : "journey-initial", () => entry.scrollIntoViewIfNeeded());
	for (const who of ["sending", "network"]) {
		const d = await as(who);
		await d.go(`/network/plants/${harvestId(app)}`);
		await d.main().getByRole("heading", { level: 1, name: HARVEST }).waitFor();
		await checkAttendance(d.main().getByRole("region", { name: "Launch Sunday" }), attendance, who);
		const published = d.main().getByRole("region", { name: "Launch summary" });
		await published.getByText(message, { exact: true }).waitFor();
		if (corrected) assert.doesNotMatch(await published.innerText(), /guests still need/);
	}
	const [guests, missing] = sql(
		app,
		`SELECT facts->'criteria'->>'guest_data_entered', coalesce(facts->'debrief'->>'missingCount','') FROM assessment_run
		WHERE plant_id=${quoted(harvestId(app))} AND outcome='published' ORDER BY recorded_at DESC LIMIT 1`,
	)[0];
	return { guests, missing: missing ? Number(missing) : null };
}

const LAUNCH_ROW = act(
	"owner",
	"Launch",
	"correct a wrong Launch debrief answer (guests not yet in People) and the Launch Sunday attendance",
	"Launch, Plant Intelligence and the sending-church and network directors' plant views show the corrected answers; no file carries them; sent mail keeps its bytes",
	async ({ as, app }) => {
		const s = await as("owner");
		const wrong = 40 + (parseInt(RUN, 36) % 40);
		const right = wrong + 7;
		const held = await scheduleLaunch(app, s);
		await launchOutcome(app, s, held, wrong);
		await s.go("/launch");
		await checkAttendance(launchCard(s), wrong, "initial recording");
		await debrief(app, s, 3, `Went well ${RUN}`);
		await settleJobs(app);
		const before = await launchScreens(app, as, wrong, false);
		assert.deepEqual(before, { guests: "not_met", missing: 3 }, "before: Plant Intelligence's latest run");
		const mail = outbox(app);

		await debrief(app, s, 0, `Went well ${RUN}`);
		const reason = "Counted the nursery";
		await launchOutcome(app, s, held, right, reason);
		await button(s.main(), "Show history").click();
		const correction = s.main().getByRole("listitem").filter({ hasText: "Launch Sunday corrected" });
		await correction.getByText(`Attendance: ${wrong} → ${right}`, { exact: true }).waitFor();
		await correction.getByText(`Reason: ${reason}`, { exact: true }).waitFor();
		await settleJobs(app);
		const after = await launchScreens(app, as, right, true);
		assert.deepEqual(after, { guests: "met", missing: null }, "Plant Intelligence's latest run");
		const kept = mailKept(mail, outbox(app), [`Yes, 3`, `${wrong} people`]);
		report([
			`Launch Sunday held ${held}, attendance ${wrong} → ${right} (${reason}), submitted Yes, 3 → No`,
			"Journey and both directors' plant views showed both changes. Directors saw the owner's published summaries. Latest assessment changed from not_met with 3 missing to met with none.",
			"not carried: no download reads launch_debrief or the outcome; library documents read only the launch date (documents/access.ts launch_date), which the correction leaves alone",
			kept,
		]);
	},
);

async function setRegion(app, s, city, area) {
	await s.go("/settings");
	await s
		.main()
		.getByRole("button", { name: /^(Choose|Change) Region$/ })
		.click();
	const form = s.page.getByRole("dialog", { name: "Reporting Region" });
	await form.getByRole("textbox", { name: "City" }).fill(city);
	await form.getByRole("textbox", { name: "State" }).fill("TX");
	await form.getByRole("textbox", { name: "Country" }).fill("US");
	await button(form, "Find areas").click();
	await form.getByRole("radiogroup", { name: "Reporting Region" }).getByRole("radio", { name: area }).click();
	await button(form, "Save Region").click();
	await form.waitFor({ state: "hidden", timeout: 30_000 });
	await stored(
		app,
		s,
		`SELECT 1 FROM plant_geography g WHERE g.plant_id=${quoted(harvestId(app))} AND g.city=${quoted(city)}
		AND g.id=(SELECT x.id FROM plant_geography x WHERE x.plant_id=g.plant_id ORDER BY x.effective_at DESC, x.id DESC LIMIT 1)`,
		`the ${city} Region`,
	);
}

async function networkRun(app, s) {
	await s.go("/network/intelligence");
	const refresh = button(s.main(), "Refresh");
	if (await refresh.count()) {
		await refresh.click();
		await settleJobs(app);
		await s.go("/network/intelligence");
	}
	await s
		.main()
		.getByRole("navigation", { name: "Group by" })
		.getByRole("link", { name: "Region", exact: true })
		.click();
	await s.page.waitForURL(/level=region/);
	await s.main().locator('nav[aria-label="Group by"] a[aria-current="page"]', { hasText: "Region" }).waitFor();
	return s.text();
}

async function regionScreens(app, as) {
	const owner = await (await as("owner")).go("/settings");
	const settings = await owner.text();
	const views = {};
	for (const who of ["sending", "network"]) {
		const d = await as(who);
		await d.go("/network");
		const directory = await d.text();
		await d.go(`/network/plants/${harvestId(app)}`);
		await d.main().getByRole("heading", { level: 1 }).waitFor();
		views[who] = { directory, plant: await d.text(), intelligence: await networkRun(app, d) };
	}
	return { settings, views };
}

const SCREEN = { directory: "plant directory", plant: "plant view", intelligence: "Network Intelligence by Region" };
const DALLAS = "Dallas-Fort Worth-Arlington, TX (metro area)";
const AUSTIN = "Austin-Round Rock-San Marcos, TX (metro area)";

const REGION_ROW = act(
	"owner",
	"Settings",
	"correct the church's wrong Reporting Region",
	"Settings, the sending-church and network directors' directory and plant views, and Network Intelligence's regional results show the corrected Region; no file carries it; sent mail keeps its bytes",
	async ({ as, app }) => {
		const s = await as("owner");
		await setRegion(app, s, "Dallas", DALLAS);
		await settleJobs(app);
		const before = await regionScreens(app, as);
		assert.match(before.settings, new RegExp(`Reporting Region .*${DALLAS.split(",")[0]}`), "before: Settings");
		const mail = outbox(app);

		await setRegion(app, s, "Austin", AUSTIN);
		await settleJobs(app);
		const after = await regionScreens(app, as);
		assert.ok(after.settings.includes(AUSTIN.split(" (")[0]), "Settings");
		assert.ok(!after.settings.includes("Dallas"), "Settings still shows Dallas");
		for (const who of ["sending", "network"])
			for (const [k, where] of Object.entries(SCREEN)) {
				assert.ok(before.views[who][k].includes(DALLAS), `before: ${who}'s ${where}`);
				assert.ok(after.views[who][k].includes(AUSTIN), `${who}'s ${where} lacks the corrected Region`);
				assert.ok(!after.views[who][k].includes(DALLAS), `${who}'s ${where} still shows the wrong Region`);
			}
		const kept = mailKept(mail, outbox(app), [DALLAS]);
		report([
			"screens: Settings (Reporting Region), and for the sending-church and network directors: the plant directory, the plant view and Network Intelligence grouped by Region after a refreshed run",
			"not carried: no export or document holds a Region (oversight and Network Intelligence have no download; documents merge only church name, pastor and dates)",
			kept,
		]);
	},
);

export const CORRECTION_ROWS = [...COLLISION_ROWS, ATTENDANCE_ROW, TEAM_ROW, ADULT_ROW, LAUNCH_ROW, REGION_ROW];
