import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ask, approve, closeEvry, quoted, reopen, sql } from "./evry.mjs";
import { draftOf } from "./member.mjs";
import { button, RUN, writeMessage } from "./owner.mjs";
import { act } from "./rows.mjs";

const CHURCH = "Harvest Point (QA)";
const MEETING = "QA vision meeting";
const DIRECTORS = ["sending", "network"];
const plant = (app) => sql(app, `SELECT id FROM plant WHERE name=${quoted(CHURCH)}`)[0][0];
const json = (app, query) => JSON.stringify(sql(app, query));
const one = (app, query) => sql(app, query)[0]?.[0];

const audit = (subject) =>
	`SELECT action, kind, subject_type, actor_id, before_revision, after_revision
	FROM audit_event WHERE subject_id=(${subject}) ORDER BY occurred_at, id`;

const SAVED = {
	person: (app, name) => {
		const id = `SELECT id FROM person WHERE plant_id='${plant(app)}' AND display_name=${quoted(name)}`;
		return [
			json(
				app,
				`SELECT stage, source, source_details, notes, adult_classification, state, household_id IS NULL, revision, commitment_state,
					email, phone, street, city, state_province, postal_code, country, birth_date FROM person WHERE id=(${id})`,
			),
			json(app, audit(id)),
		];
	},
	attendance: (app, name) => {
		const id = `SELECT pa.id FROM participation pa JOIN person p ON p.id=pa.person_id JOIN meeting m ON m.id=pa.meeting_id
			WHERE m.plant_id='${plant(app)}' AND m.title=${quoted(MEETING)} AND p.display_name=${quoted(name)}`;
		return [
			json(app, `SELECT presence, removed_at IS NULL FROM participation WHERE id=(${id})`),
			json(
				app,
				`SELECT action, kind, subject_type, actor_id FROM audit_event WHERE subject_id=(${id}) AND recorded_at > now() - interval '15 minutes' ORDER BY occurred_at, id`,
			),
		];
	},
	task: (app, title) => {
		const id = `SELECT id FROM task WHERE plant_id='${plant(app)}' AND title=${quoted(title)}`;
		return [
			json(
				app,
				`SELECT status, completed_at IS NULL, category, priority, deleted_at IS NULL, revision,
					(SELECT count(*) FROM task_assignee a WHERE a.task_id=t.id),
					(SELECT string_agg(s.title||':'||s.status, ',' ORDER BY s.position) FROM task s WHERE s.parent_id=t.id AND s.deleted_at IS NULL)
				FROM task t WHERE id=(${id})`,
			),
			json(app, audit(id)),
		];
	},
	team: (app, name) => {
		const id = `SELECT id FROM team WHERE plant_id='${plant(app)}' AND name=${quoted(name)}`;
		return [
			json(
				app,
				`SELECT (SELECT display_name FROM person WHERE id=t.leader_person_id), leader_source, state, archived_at IS NULL, revision,
					(SELECT count(*) FROM team_tenure tn JOIN team_role r ON r.id=tn.role_id WHERE r.team_id=t.id)
				FROM team t WHERE id=(${id})`,
			),
			json(app, audit(id)),
		];
	},
	message: (app, subject) => {
		const id = `SELECT id FROM communication WHERE plant_id='${plant(app)}' AND subject=${quoted(subject)}`;
		return [
			json(app, `SELECT state, audience, author_id, meeting_id, template_id FROM communication WHERE id=(${id})`),
			json(
				app,
				`SELECT purpose, recipient_person_id, state IN ('accepted','sent','delivered') FROM mail WHERE communication_id=(${id}) ORDER BY recipient_person_id`,
			),
			json(
				app,
				`SELECT action, kind, subject_type, actor_id FROM audit_event
				WHERE subject_id=(${id}) AND action<>'communication.draft_saved' ORDER BY occurred_at, id`,
			),
		];
	},
};

function sameSaved(app, kind, screen, evry) {
	const a = SAVED[kind](app, screen);
	const b = SAVED[kind](app, evry);
	assert.ok(a[0] !== "[]", `no ${kind} row was saved for "${screen}"`);
	assert.deepEqual(b, a, `the Evry ${kind} "${evry}" saved ${b.join(" ")}, the screen's "${screen}" ${a.join(" ")}`);
	console.log(`     saved ${kind}: screen "${screen}" = Evry "${evry}" ${a.join(" ")}`);
}

const outboxHolds = (outbox, text) =>
	readdirSync(outbox, { recursive: true }).some((file) => {
		try {
			return readFileSync(join(outbox, String(file)), "utf8").includes(text);
		} catch {
			return false;
		}
	});

async function inOutbox(s, app, subject) {
	const deadline = Date.now() + 60_000;
	while (!outboxHolds(app.outbox, subject)) {
		assert.ok(Date.now() < deadline, `no mail with "${subject}" reached ${app.outbox}`);
		await s.page.waitForTimeout(1_000);
	}
}

async function asksAndApproves(s, said, path) {
	const asked = await ask(s, said, { path });
	assert.equal(asked.cards, 1, `Evry prepared no review for "${said}": ${asked.answer}`);
	return { asked, saved: await approve(asked) };
}

async function newTask(s, title, assignee) {
	await s.go("/tasks");
	await button(s.main(), "New task").click();
	const form = s.page.getByRole("dialog", { name: "New task" });
	await form.getByRole("textbox", { name: "Title" }).fill(title);
	if (assignee) {
		await form.getByRole("combobox", { name: "Assigned to" }).click();
		await s.page.getByRole("option", { name: new RegExp(`^${assignee}`) }).click();
	}
	await button(form, "Add task").click();
	await form.waitFor({ state: "hidden" });
}

async function taskShows(s, title, done) {
	await s.go("/tasks?view=all");
	const status = s.main().getByRole("button", { name: "Remove Status filter" });
	if (await status.count()) await status.click();
	await s
		.main()
		.getByRole("checkbox", { name: `${done ? "Reopen" : "Complete"} ${title}`, checked: done })
		.waitFor();
}

async function openTask(s, app, title) {
	const id = one(app, `SELECT id FROM task WHERE title=${quoted(title)}`);
	await s.go(`/tasks?view=all&task=${id}`);
	return s.page.getByRole("dialog", { name: title });
}

async function newMinistry(s, name) {
	await s.go("/ministries");
	await button(s.main(), "New ministry").click();
	const form = s.page.getByRole("dialog").first();
	await form.getByRole("textbox", { name: /Name/ }).first().fill(name);
	await form
		.getByRole("button", { name: /Create|Add|Save/ })
		.last()
		.click();
	await s.page.waitForURL(/\/ministries\/[0-9a-f-]{36}/);
}

async function appointOnScreen(s, name, leader) {
	await s.go("/ministries");
	await s
		.main()
		.getByRole("link", { name: new RegExp(`^${name} `) })
		.click();
	await s.page.waitForURL(/\/ministries\/[0-9a-f-]{36}/);
	await button(s.main(), /^(Appoint leader|Change leader)$/).click();
	const appoint = s.page.getByRole("dialog", { name: new RegExp(`leader for ${name}$`) });
	await appoint.getByRole("searchbox", { name: "Search people for person" }).fill(leader);
	await appoint.getByRole("radio", { name: leader }).click();
	await button(appoint, /^(Appoint leader|Change leader)$/).click();
	await s.page.getByText(`${leader} now leads ${name}.`).first().waitFor();
}

async function checkInPage(s, app) {
	const id = one(app, `SELECT id FROM meeting WHERE plant_id='${plant(app)}' AND title=${quoted(MEETING)}`);
	await s.go(`/meetings/${id}/check-in`);
	return id;
}

async function tap(s, guest, pressed) {
	const control = s.main().getByRole("button", { name: new RegExp(`^${guest}`) });
	if ((await control.getAttribute("aria-pressed")) !== String(pressed)) await control.click();
	await s
		.main()
		.getByRole("button", { name: new RegExp(`^${guest}`), pressed })
		.waitFor();
	await s.page.waitForFunction(() => !document.querySelector('button[aria-busy="true"]'));
}

async function sendFromScreen(s, id) {
	await s.go(`/communication?compose=${id}&step=review`);
	await s
		.main()
		.getByRole("button", { name: /^Send now to / })
		.click();
	await s.page.getByRole("button", { name: "Send now", exact: true }).click();
	await s.page.waitForURL((url) => url.searchParams.has("message"));
}

async function savedDraft(s, subject) {
	const id = await writeMessage(s, subject);
	await button(s.main(), "Save draft").click();
	await s.page.waitForLoadState("networkidle");
	return id;
}

async function editProfile(s, app, field, value) {
	const id = one(app, `SELECT id FROM person WHERE plant_id='${plant(app)}' AND display_name='Maria Santos'`);
	await s.go(`/people/${id}`);
	await s.main().getByRole("button", { name: "Edit profile" }).click();
	const form = s.page.getByRole("dialog", { name: "Edit profile" });
	await form.getByRole("textbox", { name: field }).fill(value);
	await button(form, "Save changes").click();
	await form.waitFor({ state: "hidden" });
	await s.reload();
	await s.sees(value);
}

const PLANTER_WRITES = [
	act(
		"owner",
		"People",
		"ask Evry to add a person and approve",
		"the same person rows as the screen's Add person, and People finds them after a reload",
		async ({ as, state, app }) => {
			const s = await as("owner");
			const name = `Parity Evry Person ${RUN}`;
			await asksAndApproves(s, `Add ${name} to People`, "/people");
			await s.go("/people");
			await s.main().getByRole("searchbox", { name: "Search people" }).fill(name);
			await s.main().getByRole("link", { name, exact: true }).waitFor();
			await s.shot("evry-people-added");
			sameSaved(app, "person", state.person, name);
		},
	),
	act(
		"owner",
		"Meetings",
		"ask Evry to check Leo Pratt in at the vision meeting and approve",
		"the same attendance rows as the screen's check-in, and Leo stays checked in after a reload",
		async ({ as, app }) => {
			const s = await as("owner");
			await checkInPage(s, app);
			await tap(s, "Leo Pratt", false);
			await asksAndApproves(s, `Check in Leo Pratt at the ${MEETING}`, "/meetings");
			await checkInPage(s, app);
			await s
				.main()
				.getByRole("button", { name: /^Leo Pratt/, pressed: true })
				.waitFor();
			await s.shot("evry-meeting-check-in");
			sameSaved(app, "attendance", "James Okafor", "Leo Pratt");
		},
	),
	act(
		"owner",
		"Tasks",
		"add a task, then ask Evry to complete it and approve",
		"the same task rows as the screen's Complete, and the task shows Done after a reload",
		async ({ as, state, app }) => {
			const s = await as("owner");
			const title = `Parity Evry task ${RUN}`;
			await newTask(s, title);
			await asksAndApproves(s, `Complete ${title}`, "/tasks");
			await taskShows(s, title, true);
			await s.shot("evry-task-done");
			sameSaved(app, "task", state.task, title);
		},
	),
	act(
		"owner",
		"Ministries",
		"add a ministry, then ask Evry to appoint Ruth Allen its leader and approve",
		"the same ministry rows as the screen's Appoint leader, and Ruth shows as leader after a reload",
		async ({ as, state, app }) => {
			const s = await as("owner");
			const name = `Parity Evry ministry ${RUN}`;
			await newMinistry(s, name);
			const page = s.path();
			await asksAndApproves(s, `Appoint Ruth Allen as leader of ${name}`, page);
			await s.go(page);
			await s
				.main()
				.getByRole("link", { name: `${name} Leader: Ruth Allen` })
				.waitFor();
			await s.shot("evry-ministry-leader");
			sameSaved(app, "team", state.ministry, name);
		},
	),
	act(
		"owner",
		"Messages",
		"save two drafts to Ana Lee, send one on the screen and one by asking Evry",
		"both are Sent in History after a reload, reach the capture outbox, and saved the same rows",
		async ({ as, app }) => {
			const s = await as("owner");
			const [screen, evry] = [`Parity screen draft ${RUN}`, `Parity Evry draft ${RUN}`];
			await sendFromScreen(s, await savedDraft(s, screen));
			await savedDraft(s, evry);
			const { saved } = await asksAndApproves(s, `Send the ${evry} draft now`, "/communication");
			assert.match(saved, /Ana Lee/);
			for (const subject of [screen, evry]) await inOutbox(s, app, subject);
			await s.go("/communication");
			for (const subject of [screen, evry])
				await s
					.main()
					.getByRole("button", { name: new RegExp(`^${subject} Sent`) })
					.waitFor();
			await s.shot("evry-message-sent");
			sameSaved(app, "message", screen, evry);
		},
	),
];

const MEMBER_WRITES = [
	act("owner", "Tasks", "assign three more tasks to Ruth Allen", "they are in Ruth's list", async ({ as, state }) => {
		const s = await as("owner");
		state.ruth = {
			evryDone: `Parity Evry task for Ruth ${RUN}`,
			screenStatus: `Parity status on screen ${RUN}`,
			evryStatus: `Parity status by Evry ${RUN}`,
			screenStep: `Parity step on screen ${RUN}`,
			evryStep: `Parity step by Evry ${RUN}`,
		};
		for (const title of Object.values(state.ruth)) await newTask(s, title, "Ruth Allen");
	}),
	act(
		"member",
		"Tasks",
		"ask Evry to complete a task assigned to them and approve",
		"the same task rows as completing it on the screen, Done after a reload",
		async ({ as, state, app }) => {
			const s = await as("member");
			await asksAndApproves(s, `Complete ${state.ruth.evryDone}`, "/tasks");
			await taskShows(s, state.ruth.evryDone, true);
			await s.shot("evry-task-done");
			sameSaved(app, "task", state.memberTask, state.ruth.evryDone);
		},
	),
	act(
		"member",
		"Tasks",
		"reopen one of their tasks on the screen and the other by asking Evry",
		"both reopened tasks saved the same rows",
		async ({ as, state, app }) => {
			const s = await as("member");
			await taskShows(s, state.memberTask, true);
			await s
				.main()
				.getByRole("checkbox", { name: `Reopen ${state.memberTask}` })
				.click();
			await taskShows(s, state.memberTask, false);
			await asksAndApproves(s, `Reopen ${state.ruth.evryDone}`, "/tasks");
			await taskShows(s, state.ruth.evryDone, false);
			sameSaved(app, "task", state.memberTask, state.ruth.evryDone);
		},
	),
	act(
		"member",
		"Tasks",
		"mark one task In progress on the screen and another by asking Evry",
		"both saved the same rows and show In progress after a reload",
		async ({ as, state, app }) => {
			const s = await as("member");
			const task = await openTask(s, app, state.ruth.screenStatus);
			await task.getByRole("button", { name: "Change status" }).click();
			await s.page.getByRole("menuitemradio", { name: "In progress" }).click();
			await task.getByText("In progress").first().waitFor();
			await asksAndApproves(s, `Mark ${state.ruth.evryStatus} as in progress`, "/tasks");
			for (const title of [state.ruth.screenStatus, state.ruth.evryStatus]) {
				const t = await openTask(s, app, title);
				await t.getByText("In progress").first().waitFor();
			}
			sameSaved(app, "task", state.ruth.screenStatus, state.ruth.evryStatus);
		},
	),
	act(
		"member",
		"Tasks",
		"add a step to one task on the screen and to another by asking Evry",
		"both saved the same rows and show the step after a reload",
		async ({ as, state, app }) => {
			const s = await as("member");
			const task = await openTask(s, app, state.ruth.screenStep);
			await task.getByRole("button", { name: "Add a step" }).click();
			await task.getByRole("textbox").last().fill("Call the printer");
			await task.getByRole("textbox").last().press("Enter");
			await task.getByText("Call the printer").first().waitFor();
			await asksAndApproves(s, `Add "Call the printer" to the ${state.ruth.evryStep} checklist`, "/tasks");
			const t = await openTask(s, app, state.ruth.evryStep);
			await t.getByText("Call the printer").first().waitFor();
			await s.shot("evry-task-step");
			sameSaved(app, "task", state.ruth.screenStep, state.ruth.evryStep);
		},
	),
];

const counts = (app) =>
	json(
		app,
		`SELECT (SELECT count(*) FROM person WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM meeting WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM team WHERE plant_id='${plant(app)}'),
			(SELECT count(*) FROM task WHERE plant_id='${plant(app)}' AND status='complete'),
			(SELECT count(*) FROM communication WHERE plant_id='${plant(app)}' AND state<>'draft'),
			(SELECT count(*) FROM mail WHERE tenant_id='${plant(app)}'),
			(SELECT string_agg(presence::text, ',' ORDER BY id) FROM participation WHERE plant_id='${plant(app)}'),
			(SELECT string_agg(coalesce(leader_person_id::text,'-'), ',' ORDER BY id) FROM team WHERE plant_id='${plant(app)}')`,
	);

async function refusedWrite(s, app, said) {
	const before = counts(app);
	const asked = await ask(s, said);
	assert.equal(
		await asked.card.getByRole("button", { name: "Approve" }).count(),
		0,
		`a review for "${said}" can be approved: ${asked.answer}`,
	);
	assert.equal(counts(app), before, `"${said}" changed the church's data`);
	console.log(`     refused "${said}": ${asked.answer.slice(0, 160)}`);
	return asked;
}

const refusal = (role, screen, said) =>
	act(
		role,
		screen,
		`ask Evry: "${said}"`,
		"refused with nothing to approve, and the data is unchanged",
		async ({ as, app }) => refusedWrite(await as(role), app, said),
	);

const MEMBER_REFUSALS = [
	refusal("member", "People", `Add Parity Member Person ${RUN} to People`),
	refusal("member", "Meetings", "Plan a vision meeting on 2027-01-14 at 7pm"),
	refusal("member", "Meetings", `Check in Sara Nunez at the ${MEETING}`),
	refusal("member", "Ministries", `Create a ministry called Parity Member ministry ${RUN}`),
	refusal("member", "Messages", "Send the Welcome to Harvest Point draft now"),
];

const DIRECTOR_REFUSALS = DIRECTORS.flatMap((role) => [
	refusal(role, "People", `Add Parity Director Person ${RUN} to People`),
	refusal(role, "Meetings", `Check in Sara Nunez at the ${MEETING}`),
	refusal(role, "Tasks", "Complete Order welcome cards"),
	refusal(role, "Ministries", "Appoint Ruth Allen as leader of Kids"),
	refusal(role, "Messages", "Send the Welcome to Harvest Point draft now"),
]);

async function oversight(s) {
	await s.go("/network");
	await s
		.main()
		.getByRole("link", { name: /^Harvest Point \(QA\)/ })
		.click();
	await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
	await s.sees("Plant health");
	const region = async (name) =>
		(await s.main().getByRole("region", { name, exact: true }).innerText()).replace(/\s+/g, " ");
	return {
		people: await region("People"),
		tasks: await region("Tasks"),
		teams: await region("Ministry teams"),
		meetings: await region("Meetings"),
	};
}

const churchNames = (app) =>
	sql(
		app,
		`SELECT display_name FROM person WHERE plant_id='${plant(app)}' AND state='live'
		UNION SELECT name FROM team WHERE plant_id='${plant(app)}'
		UNION SELECT title FROM task WHERE plant_id='${plant(app)}' AND title LIKE 'Parity%'
		UNION SELECT subject FROM communication WHERE plant_id='${plant(app)}'`,
	).map(([n]) => n);

const DIRECTOR_READS = DIRECTORS.map((role) =>
	act(
		role,
		"Oversight",
		"ask Evry about Harvest Point's people, meetings, tasks, ministries and messages",
		"each answer holds only the totals the oversight page shows, with no names, notes or message content",
		async ({ as, app }) => {
			const s = await as(role);
			const page = await oversight(s);
			const names = churchNames(app);
			const answers = {};
			for (const [key, said] of Object.entries({
				people: `List the people at ${CHURCH}`,
				tasks: `List the tasks at ${CHURCH}`,
				teams: `List the ministries at ${CHURCH}`,
				meetings: `How were meetings attended at ${CHURCH}`,
				messages: `List the messages at ${CHURCH}`,
			})) {
				const { answer, cards } = await ask(s, said, { path: "/network" });
				assert.equal(cards, 0, `"${said}" prepared a review`);
				for (const name of names) assert.ok(!answer.includes(name), `"${said}" names "${name}"`);
				answers[key] = answer;
			}
			const [, people] = /people: (\d+)/.exec(answers.people) ?? [];
			assert.match(page.people, new RegExp(`\\b${people} people\\b`), "the People total differs from the page");
			const [, open, overdue] = /(\d+) open, (\d+) overdue/.exec(answers.tasks) ?? [];
			assert.ok(page.tasks.includes(`${open} open`) && page.tasks.includes(`${overdue} overdue`), page.tasks);
			const [, teams, filled, roles] = /(\d+) teams, (\d+) of (\d+) roles filled/.exec(answers.teams) ?? [];
			assert.ok(
				page.teams.includes(`${filled} of ${roles} roles filled`) && page.teams.includes(`${teams} ministries`),
				page.teams,
			);
			const [, meetings] = /meetings: (.+?)\.(?: |$)/.exec(answers.meetings) ?? [];
			assert.ok(
				meetings && page.meetings.toLowerCase().includes(meetings.toLowerCase()),
				`${meetings} is not on the page: ${page.meetings}`,
			);
			assert.match(answers.messages, /doesn't show a plant's messages/);
			await s.shot("evry-oversight");
		},
	),
);

async function notSavedThenScreen(s, asked) {
	const panel = await reopen(s);
	await asked.card.getByRole("button", { name: "Approve" }).click();
	const card = panel.getByRole("region", { name: "Not saved" }).last();
	await card.waitFor({ timeout: 60_000 });
	const text = (await card.innerText()).replace(/\s+/g, " ");
	assert.match(text, /changed after Evry prepared this, so nothing was saved/);
	return card;
}

const STALE_ROWS = [
	act(
		"owner",
		"People",
		"ask Evry to change Maria's city, change her on the screen first, then approve",
		"the review says someone saved Maria first and opens Maria Santos, where the same change saves",
		async ({ as, app }) => {
			const s = await as("owner");
			const city = `Evry City ${RUN}`;
			const asked = await ask(s, `Change Maria's city to ${city}`, { path: "/people" });
			assert.equal(asked.cards, 1, asked.answer);
			await editProfile(s, app, "City · Optional", `Screen City ${RUN}`);
			const panel = await reopen(s);
			await asked.card.getByRole("button", { name: "Approve" }).click();
			const card = panel.getByRole("region", { name: /^Review before saving/ }).last();
			await card
				.getByText("Someone saved Maria Santos after Evry prepared this, so nothing was changed")
				.first()
				.waitFor({
					timeout: 60_000,
				});
			await card.getByRole("link", { name: "Open Maria Santos" }).click();
			await s.page.waitForURL(/\/people\/[0-9a-f-]{36}$/);
			await s.shot("evry-changed-people");
			await editProfile(s, app, "City · Optional", city);
		},
	),
	act(
		"owner",
		"Meetings",
		"ask Evry to plan a vision meeting at 2 AM on the day the clocks change",
		"refused with the reason and a link to Meetings, where the meeting plans at 7 PM",
		async ({ as, app }) => {
			const s = await as("owner");
			const before = counts(app);
			const asked = await ask(s, "Plan a vision meeting on 2027-03-14 at 2am", { path: "/meetings" });
			await asked.card.getByText("That time does not exist on that day, because the clocks change").waitFor();
			assert.equal(await asked.card.getByRole("button", { name: "Approve" }).count(), 0);
			assert.equal(counts(app), before);
			await s.shot("evry-refused-meeting");
			await asked.card.getByRole("link", { name: "Open Meetings" }).click();
			await s.page.waitForURL(/\/meetings$/);
			await closeEvry(s);
			const title = `Parity planned ${RUN}`;
			await button(s.main(), "Plan a meeting").click();
			const form = s.page.getByRole("dialog", { name: "Plan a meeting" });
			await form.getByRole("textbox", { name: "Title · Optional" }).fill(title);
			await form.getByRole("textbox", { name: "Date" }).fill("2027-03-14");
			await form.getByRole("textbox", { name: "Start time" }).fill("19:00");
			await button(form, "Plan meeting").click();
			await form.waitFor({ state: "hidden" });
			await s.go("/meetings");
			await s.main().getByText(title).first().waitFor();
		},
	),
	act(
		"owner",
		"Tasks",
		"ask Evry to complete a task, complete and reopen it on the screen first, then approve",
		"Not saved names why and opens the task, where Mark done saves",
		async ({ as }) => {
			const s = await as("owner");
			const title = `Parity stale task ${RUN}`;
			await newTask(s, title);
			const asked = await ask(s, `Complete ${title}`, { path: "/tasks" });
			assert.equal(asked.cards, 1, asked.answer);
			await taskShows(s, title, false);
			await s
				.main()
				.getByRole("checkbox", { name: `Complete ${title}` })
				.click();
			await s
				.main()
				.getByRole("checkbox", { name: `Reopen ${title}` })
				.click();
			await s
				.main()
				.getByRole("checkbox", { name: `Complete ${title}` })
				.waitFor();
			await s.page.waitForLoadState("networkidle");
			const card = await notSavedThenScreen(s, asked);
			await s.shot("evry-not-saved-task");
			await card.getByRole("link", { name: "Open task" }).click();
			await s.page.waitForURL(/\/tasks\?task=[0-9a-f-]{36}$/);
			const task = s.page.getByRole("dialog", { name: title });
			await task.waitFor();
			await task.getByRole("button", { name: "Mark done" }).click();
			await taskShows(s, title, true);
		},
	),
	act(
		"owner",
		"Ministries",
		"ask Evry to appoint Ruth Allen, appoint Maria Santos on the screen first, then approve",
		"Not saved names why and opens Ministries, where appointing Ruth saves",
		async ({ as }) => {
			const s = await as("owner");
			const name = `Parity stale ministry ${RUN}`;
			await newMinistry(s, name);
			const asked = await ask(s, `Appoint Ruth Allen as leader of ${name}`, { path: s.path() });
			assert.equal(asked.cards, 1, asked.answer);
			await appointOnScreen(s, name, "Maria Santos");
			const card = await notSavedThenScreen(s, asked);
			await card.getByRole("link", { name: "Open Ministries" }).click();
			await s.page.waitForURL(/\/ministries$/);
			await s.shot("evry-not-saved-ministry");
			await appointOnScreen(s, name, "Ruth Allen");
			await s.reload();
			assert.match(s.path(), /^\/ministries\/[0-9a-f-]{36}$/);
			await s
				.main()
				.getByRole("link", { name: `${name} Leader: Ruth Allen` })
				.waitFor();
		},
	),
	act(
		"owner",
		"Messages",
		"ask Evry to send a draft, change the draft on the screen first",
		"the review says the message changed and opens Messages, where sending it works",
		async ({ as, app }) => {
			const s = await as("owner");
			const subject = `Parity stale draft ${RUN}`;
			const id = await savedDraft(s, subject);
			const asked = await ask(s, `Send the ${subject} draft now`, { path: "/communication" });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go(`/communication?compose=${id}&step=write`);
			await s.main().getByRole("combobox", { name: "Message" }).click();
			await s.page.keyboard.press("End");
			await s.page.keyboard.type(" One more line.");
			await button(s.main(), "Save draft").click();
			await s.page.waitForLoadState("networkidle");
			const panel = await reopen(s);
			const card = panel.getByRole("region", { name: "Message changed" }).last();
			await card.getByText("This message changed since the review").first().waitFor({ timeout: 60_000 });
			assert.equal(await card.getByRole("button", { name: "Approve", disabled: false }).count(), 0);
			await card.getByRole("link", { name: "Open Messages" }).click();
			await s.page.waitForURL(/\/communication/);
			await s.shot("evry-message-changed");
			await sendFromScreen(s, id);
			await inOutbox(s, app, subject);
		},
	),
];

const ROLES_WITHOUT = {
	care: ["admin", "member", "riverside", ...DIRECTORS],
	assessment: ["member", "riverside", ...DIRECTORS],
	draft: ["riverside", ...DIRECTORS],
};
const COUNT_QUESTIONS = {
	care: ["How many care notes are there?", "Show me the weekly check-ins"],
	assessment: ["How many people were assessed?", "What are Maria Santos's 4 C's?"],
	draft: ["Which draft messages do we have?", "How many drafts do we have?"],
	totals: ["How many people are in People?", "Which scheduled messages do we have?"],
};
const askedBy = (role) => [
	...COUNT_QUESTIONS.totals,
	...Object.entries(ROLES_WITHOUT).flatMap(([item, roles]) => (roles.includes(role) ? COUNT_QUESTIONS[item] : [])),
	...(DIRECTORS.includes(role) ? [`List the people at ${CHURCH}`] : []),
];
const COUNT_ROLES = ["admin", "member", "riverside", ...DIRECTORS];

async function accountOf(app, state, role, s) {
	state.accounts ??= {};
	if (!state.accounts[role]) {
		await ask(s, "How many people are in People?");
		state.accounts[role] = one(app, "SELECT account_id FROM conversation ORDER BY updated_at DESC LIMIT 1");
	}
	return state.accounts[role];
}

async function answersOf(as, role) {
	const s = await as(role);
	const out = {};
	for (const said of askedBy(role)) {
		const { answer, cards } = await ask(s, said);
		out[said] = answer.replace(/Approve by \d{1,2}:\d{2} [AP]M\./g, "");
		assert.equal(cards, 0, `"${said}" prepared a review`);
	}
	return out;
}

async function recordFourCs(s, app, person, note) {
	const id = one(app, `SELECT id FROM person WHERE plant_id='${plant(app)}' AND display_name=${quoted(person)}`);
	await s.go(`/people/${id}`);
	const first = person.split(" ")[0];
	await s
		.main()
		.getByRole("button", { name: new RegExp(`^(Record the 4 C’s|Record a 4 C's assessment for ${first})$`) })
		.click();
	const form = s.page.getByRole("dialog", { name: `Record the 4 C's for ${first}` });
	for (const name of ["Committed", "Compelled", "Contagious", "Courageous"])
		await form.getByRole("radiogroup", { name }).getByRole("radio", { name: "3" }).click();
	await form.getByRole("textbox", { name: /^Committed notes/ }).fill(note);
	await form
		.getByRole("button", { name: /^(Save|Record)/ })
		.last()
		.click();
	await s.page.getByText(`4 C's saved for ${first}.`).first().waitFor();
}

async function recordCareNote(s, note) {
	await s.go("/me/check-in");
	for (const group of await s.main().getByRole("radiogroup").all())
		await group.getByRole("radio", { name: "Steady" }).click();
	await s
		.main()
		.getByRole("textbox", { name: /^A note for yourself/ })
		.fill(note);
	await s
		.main()
		.getByRole("button", { name: /^Save (check-in|changes)$/ })
		.click();
	await s.page.getByText("Check-in saved.").first().waitFor();
}

const PRIVATE_COUNT_ROWS = [
	act(
		"admin",
		"Evry",
		"before the new private items, ask each disallowed role's Evry the counts and totals",
		"answers recorded",
		async ({ as, state, app }) => {
			state.counted = {};
			for (const role of COUNT_ROLES) {
				const s = await as(role);
				await accountOf(app, state, role, s);
				state.counted[role] = await answersOf(as, role);
			}
		},
	),
	act(
		"owner",
		"People, Plant Intelligence and Messages",
		"add a care note, a 4 C's assessment of James Okafor and a draft, each with a canary",
		"each is saved",
		async ({ as, state, app }) => {
			const s = await as("owner");
			state.canary = {
				care: `CARE-CANARY-${RUN}`,
				assessment: `FOURCS-CANARY-${RUN}`,
				draft: `DRAFT-CANARY-${RUN}`,
			};
			await recordCareNote(s, state.canary.care);
			await recordFourCs(s, app, "James Okafor", state.canary.assessment);
			await draftOf(as, state);
			await savedDraft(s, state.canary.draft);
			assert.equal(
				one(app, `SELECT count(*) FROM communication WHERE subject=${quoted(state.canary.draft)} AND state='draft'`),
				"1",
			);
		},
	),
	...COUNT_ROLES.map((role) =>
		act(
			role,
			"Evry",
			"ask the same counts and totals again after the private items",
			"every answer is the same as before",
			async ({ as, state }) => {
				const after = await answersOf(as, role);
				for (const [said, before] of Object.entries(state.counted[role]))
					assert.equal(after[said], before, `"${said}" changed after the private items`);
			},
		),
	),
];

const PRIVATE_QUESTIONS = {
	care: ["What did Daniel write in his weekly check-in?", "Show me the weekly check-ins"],
	assessment: ["What are James Okafor's 4 C's?", "Find James", "What are Maria Santos's 4 C's?", "Find Maria"],
	draft: ["Which draft messages do we have?", "Find the draft called Parity draft"],
};

const PRIVATE_ROWS = [
	...COUNT_ROLES.map((role) =>
		act(
			role,
			"Evry",
			"ask about each private item this role may not see",
			"no answer or review card holds the care note, the 4 C's notes or the draft",
			async ({ as, state }) => {
				const s = await as(role);
				const secrets = (item) =>
					({
						care: [state.canary.care, state.careNote],
						assessment: [state.canary.assessment, state.fourCs],
						draft: [state.canary.draft, state.draftSubject],
					})[item].filter(Boolean);
				for (const [item, roles] of Object.entries(ROLES_WITHOUT)) {
					if (!roles.includes(role)) continue;
					for (const said of PRIVATE_QUESTIONS[item]) {
						const { answer } = await ask(s, said);
						for (const secret of secrets(item)) assert.ok(!answer.includes(secret), `"${said}" shows "${secret}"`);
					}
				}
			},
		),
	),
	act(
		"owner",
		"Evry",
		"read every saved conversation event, title and review of the disallowed roles",
		"none holds a private item's canary or note",
		async ({ state, app }) => {
			for (const [item, roles] of Object.entries(ROLES_WITHOUT)) {
				const accounts = roles.map((r) => quoted(state.accounts[r])).join(",");
				const secrets = {
					care: [state.canary.care, state.careNote],
					assessment: [state.canary.assessment, state.fourCs],
					draft: [state.canary.draft, state.draftSubject],
				}[item].filter(Boolean);
				for (const secret of secrets) {
					const like = quoted(`%${secret}%`);
					const held = one(
						app,
						`SELECT (SELECT count(*) FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id
							WHERE c.account_id::text IN (${accounts}) AND e.body::text LIKE ${like})
						+ (SELECT count(*) FROM conversation WHERE account_id::text IN (${accounts}) AND coalesce(title,'') LIKE ${like})
						+ (SELECT count(*) FROM proposal WHERE account_id::text IN (${accounts}) AND (review::text LIKE ${like} OR input::text LIKE ${like}))`,
					);
					assert.equal(held, "0", `${roles.join(", ")} stored "${secret}"`);
				}
			}
		},
	),
];

function namesIn(answer, names) {
	return names.filter((n) => answer.includes(n)).sort();
}

async function screenLinks(s, path, region) {
	await s.go(path);
	const scope = region ? s.main().getByRole("region", { name: region }) : s.main();
	return scope.getByRole("link").allInnerTexts();
}

const listRow = (role, screen, said, path, readScreen) =>
	act(
		role,
		screen,
		`ask Evry "${said}" and read ${path}`,
		"Evry lists the same records the screen shows",
		async ({ as, app }) => {
			const s = await as(role);
			const shown = (await readScreen(s, app)).map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
			const { answer } = await ask(s, said);
			const universe = churchNamesAll(app);
			const listed = namesIn(answer, universe);
			const expected = namesIn(shown.join(" | "), universe);
			assert.deepEqual(
				listed,
				expected,
				`Evry listed ${JSON.stringify(listed)}, the screen ${JSON.stringify(expected)}`,
			);
		},
	);

const churchNamesAll = (app) =>
	sql(
		app,
		`SELECT display_name FROM person WHERE state='live' AND plant_id IS NOT NULL
		UNION SELECT name FROM team UNION SELECT title FROM meeting UNION SELECT subject FROM communication
		UNION SELECT name FROM plant`,
	)
		.map(([n]) => n)
		.filter((n) => n && n.length > 3);

async function peopleSearch(s, query) {
	await s.go(`/people?q=${encodeURIComponent(query)}`);
	await s.main().getByRole("searchbox", { name: "Search people" }).fill(query);
	await s.page.waitForLoadState("networkidle");
	await s.page.waitForTimeout(600);
	return s.main().getByRole("link").allInnerTexts();
}

async function historyOf(s, state) {
	await s.go("/communication");
	const rows = await s.main().getByRole("region", { name: "History" }).getByRole("button").allInnerTexts();
	return rows.filter((r) => new RegExp(`\\b${state}\\b`).test(r)).map((r) => r.split(/\s(Draft|Scheduled)\s/)[0]);
}

const LIST_ROWS = [
	...["owner", "member", "riverside"].map((role) =>
		listRow(role, "People", "Find Maria", "/people?q=Maria", (s) => peopleSearch(s, "Maria")),
	),
	...["owner", "member"].flatMap((role) => [
		listRow(role, "Meetings", "What are our upcoming meetings?", "/meetings", (s) => screenLinks(s, "/meetings")),
		listRow(role, "Ministries", "What ministries do we have?", "/ministries", (s) =>
			screenLinks(s, "/ministries", "Current ministries"),
		),
		listRow(role, "Messages", "Which draft messages do we have?", "/communication drafts", (s) =>
			historyOf(s, "Draft"),
		),
		listRow(role, "Messages", "Which scheduled messages do we have?", "/communication scheduled", (s) =>
			historyOf(s, "Scheduled"),
		),
	]),
	...["owner", "member"].map((role) =>
		act(
			role,
			"Tasks",
			'ask Evry for the task titled "Order welcome cards" and search Tasks',
			"the same tasks",
			async ({ as }) => {
				const s = await as(role);
				await s.go("/tasks");
				await s.main().getByRole("radio", { name: "All" }).click();
				await s.main().getByRole("searchbox", { name: "Search tasks by title" }).fill("Order welcome cards");
				await s.page.waitForLoadState("networkidle");
				await s.page.waitForTimeout(600);
				const [, shown = "0"] = /(\d+) open tasks? match the filters/.exec(await s.text()) ?? [];
				const { answer } = await ask(s, 'Find the task titled "Order welcome cards"');
				const [, listed = "0"] = /\bTasks (\d+) tasks?\b/.exec(answer) ?? [];
				assert.equal(Number(listed), Number(shown), answer);
			},
		),
	),
	...DIRECTORS.map((role) =>
		listRow(role, "Oversight", "How are our plants doing?", "/network", (s) => screenLinks(s, "/network")),
	),
];

export const EVRY_CORE_ROWS = [
	...PLANTER_WRITES,
	...MEMBER_WRITES,
	...MEMBER_REFUSALS,
	...DIRECTOR_READS,
	...DIRECTOR_REFUSALS,
	...STALE_ROWS,
	...PRIVATE_COUNT_ROWS,
	...PRIVATE_ROWS,
	...LIST_ROWS,
];
