import assert from "node:assert/strict";
import { accountOf, ask, approve, closeEvry, quoted, reopen, sql } from "./evry.mjs";
import { asksAndApproves, recordCareNote, recordFourCs, sameSaved } from "./evry-core.mjs";
import { answerOf, titlesIn, wikiTitles } from "./evry-rest.mjs";
import { wikiSearch } from "./privacy.mjs";
import { button, RUN } from "./owner.mjs";
import { act } from "./rows.mjs";

const GRACE = "Grace Austin (QA)";
const PROGRAM = "Church planting residency";
const PIPELINE = "/organization/pipeline";
const PROGRAMS = "/organization/pipeline/programs";
const STAGES = ["Potential leader", "Apprentice", "Resident", "Commissioned", "Not continuing"];
const json = (app, query) => JSON.stringify(sql(app, query));
const one = (app, query) => sql(app, query)[0]?.[0];
const grace = (app) => one(app, `SELECT id FROM organization WHERE name=${quoted(GRACE)}`);
const trail = (subject) =>
	`SELECT action, kind, subject_type, actor_id FROM audit_event WHERE subject_id IN (${subject}) ORDER BY occurred_at, id`;
const personId = (app, name) =>
	one(
		app,
		`SELECT p.id FROM person p JOIN pipeline_person pp ON pp.person_id=p.id AND pp.organization_id=p.tenant_id
		WHERE pp.organization_id='${grace(app)}' AND p.display_name=${quoted(name)} AND p.state='live'`,
	);

export const orgState = (app) =>
	json(
		app,
		`SELECT (SELECT string_agg(person_id||':'||stage_id||':'||revision, ',' ORDER BY person_id) FROM pipeline_person WHERE organization_id='${grace(app)}'),
			(SELECT string_agg(id||':'||label||':'||position||':'||coalesce(removed_at::text,''), ',' ORDER BY id) FROM pipeline_stage WHERE organization_id='${grace(app)}'),
			(SELECT string_agg(id||':'||revision, ',' ORDER BY id) FROM sending_goal WHERE organization_id='${grace(app)}'),
			(SELECT string_agg(id||':'||revision, ',' ORDER BY id) FROM development_program WHERE organization_id='${grace(app)}'),
			(SELECT count(*) FROM development_program_version WHERE organization_id='${grace(app)}'),
			(SELECT string_agg(id||':'||revision||':'||status, ',' ORDER BY id) FROM development_enrollment WHERE organization_id='${grace(app)}'),
			(SELECT string_agg(id||':'||coalesce(confirmed_at::text,'-'), ',' ORDER BY id) FROM enrollment_milestone WHERE organization_id='${grace(app)}'),
			(SELECT count(*) FROM network_intelligence_run),
			(SELECT count(*) FROM network_intelligence_feedback),
			(SELECT count(*) FROM proposal WHERE state='applied'),
			(SELECT count(*) FROM audit_event WHERE tenant_id='${grace(app)}' AND action NOT LIKE 'evry.%')`,
	);

export async function refusedOrg(s, app, said, path, state = orgState) {
	const before = state(app);
	const asked = await ask(s, said, { path });
	assert.equal(
		await asked.card.getByRole("button", { name: "Approve" }).count(),
		0,
		`a review for "${said}" can be approved: ${asked.answer}`,
	);
	assert.equal(state(app), before, `"${said}" changed the data`);
	const said_ = answerOf(asked.answer);
	console.log(`     refused "${said}": ${said_.slice(0, 220)}`);
	return said_;
}

async function addPipelinePerson(s, name) {
	await s.go(PIPELINE);
	await button(s.main(), "Add person").click();
	const form = s.page.getByRole("dialog", { name: "Add a person" });
	await form.getByRole("textbox", { name: "Name" }).fill(name);
	await button(form, "Add person").click();
	await form.waitFor({ state: "hidden" });
}

async function moveOnScreen(s, app, name, stage, reason) {
	await s.go(`${PIPELINE}/${personId(app, name)}`);
	await button(s.main(), "Move stage").click();
	const form = s.page.getByRole("dialog", { name: `Move ${name}` });
	await form.getByRole("combobox", { name: "Move to" }).click();
	await s.page.getByRole("option", { name: stage, exact: true }).click();
	await form.getByRole("textbox", { name: "Reason" }).fill(reason);
	await button(form, "Move").click();
	await form.waitFor({ state: "hidden" });
}

async function moveByEvry(s, name, stage, reason) {
	const asked = await ask(s, `Move ${name} to ${stage}`, { path: PIPELINE });
	assert.equal(asked.cards, 1, `Evry prepared no stage move: ${asked.answer}`);
	await asked.card.getByRole("textbox", { name: /Reason/ }).fill(reason);
	return approve(asked);
}

async function boardShows(s, name, stage) {
	await s.go(PIPELINE);
	const board = await screenBoard(s, [name]);
	assert.equal(board[name], stage, `the pipeline shows ${name} in ${board[name]}, not ${stage}`);
}

const pipelineSaved = (app, name) => {
	const person = `SELECT '${personId(app, name)}'::uuid`;
	const pp = `SELECT id FROM pipeline_person WHERE person_id=(${person})`;
	return [
		json(
			app,
			`SELECT s.label, pp.responsible_seat_id IS NULL, pp.assessed_on, pp.revision FROM pipeline_person pp
			JOIN pipeline_stage s ON s.id=pp.stage_id WHERE pp.id=(${pp})`,
		),
		json(
			app,
			`SELECT from_label, to_label, reason, from_stage_id IS NULL FROM pipeline_stage_move WHERE pipeline_person_id=(${pp}) ORDER BY from_stage_id IS NOT NULL, to_label`,
		),
		json(app, trail(`${person} UNION ${pp}`)),
	];
};

async function screenBoard(s, names) {
	const text = await s.main().innerText();
	const lines = text
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);
	const start = lines.lastIndexOf("Board");
	const out = {};
	let stage = null;
	for (const line of lines.slice(start < 0 ? 0 : start)) {
		if (STAGES.includes(line)) stage = line;
		else if (names.includes(line) && stage) out[line] = stage;
	}
	return out;
}

const boardOf = (answer) =>
	Object.fromEntries(
		(/pipeline as of [A-Z][a-z]{2} \d{1,2}, \d{4}: (.+?)\.(?: |$)/.exec(answer)?.[1] ?? "")
			.split("; ")
			.filter(Boolean)
			.flatMap((part) => {
				const [stage, names] = part.split(": ");
				return names === "no one" ? [] : names.split(", ").map((n) => [n, stage]);
			}),
	);

const countsOf = (answer) =>
	Object.fromEntries(
		[...(/counts per stage only\. (.+?)\.(?: |$)/.exec(answer)?.[1] ?? "").matchAll(/([A-Za-z ]+): (\d+)/g)].map(
			([, stage, n]) => [stage.trim(), n],
		),
	);

async function screenCounts(s) {
	await s.go(PIPELINE);
	const lines = (await s.main().innerText())
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);
	const at = lines.indexOf("Your pipeline today");
	const out = {};
	for (let i = at; i < lines.length - 1; i += 1)
		if (STAGES.includes(lines[i]) && /^\d+$/.test(lines[i + 1]) && !(lines[i] in out)) out[lines[i]] = lines[i + 1];
	return out;
}

const pipelineNames = (app) =>
	sql(
		app,
		`SELECT p.display_name FROM person p JOIN pipeline_person pp ON pp.person_id=p.id WHERE pp.organization_id='${grace(app)}'`,
	).map(([n]) => n);

const GOAL = /Develop \d+ leaders? to plant \d+ church(?:es)? by \d{4}/g;
const goalsIn = (text) => [...text.matchAll(GOAL)].map(([g]) => g).sort();

function conversationsOnScreen(text) {
	const lines = text
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);
	const out = {};
	for (let i = lines.indexOf("By month"); i > 0 && i < lines.length - 2; i += 1)
		if (/^\d+$/.test(lines[i]) && /^\d+ conversations?$/.test(lines[i + 2])) out[lines[i + 1]] = lines[i];
	return out;
}
const conversationsInAnswer = (answer) =>
	Object.fromEntries(
		[...answer.matchAll(/(?:^|[:,.] )([A-Z][a-z]{2}|Q\d) (\d{4}): (\d+)/g)].map(([, period, year, n]) => [
			/^Q/.test(period) ? `${period} ${year}` : period,
			n,
		]),
	);

const pipelineRead = (role) =>
	act(
		role,
		"Pipeline",
		"ask Evry for the pipeline people, the sending goals and the leadership conversations, and read the pipeline screen",
		"each answer matches what the pipeline screen shows at that moment",
		async ({ as, app }) => {
			const s = await (await as(role)).go(PIPELINE);
			const text = await s.main().innerText();
			const names = pipelineNames(app);
			const board = await screenBoard(s, names);
			const counts = await screenCounts(s);
			const people = answerOf((await ask(s, "Show me the pipeline", { path: PIPELINE })).answer);
			if (/counts per stage only/.test(people)) {
				assert.deepEqual(countsOf(people), counts, `Evry: ${people}`);
				for (const name of names) assert.ok(!people.includes(name), `Evry names ${name} to a counts-only seat`);
				assert.deepEqual(board, {}, "the screen names people to a counts-only seat");
			} else assert.deepEqual(boardOf(people), board, `Evry: ${people}`);
			const goals = answerOf((await ask(s, "What are our sending goals?", { path: PIPELINE })).answer);
			assert.ok(goalsIn(text).length, "the pipeline screen shows no sending goal");
			assert.deepEqual(goalsIn(goals), goalsIn(text), `Evry: ${goals}`);
			const talks = answerOf(
				(await ask(s, "How many leadership conversations have we had?", { path: PIPELINE })).answer,
			);
			const shown = conversationsOnScreen(text);
			const said = conversationsInAnswer(talks);
			assert.ok(Object.keys(shown).length >= 6, `the screen shows ${JSON.stringify(shown)}`);
			for (const [period, n] of Object.entries(shown))
				assert.equal(said[period], n, `${period}: Evry ${said[period]}, the screen ${n}`);
			await s.shot("evry-pipeline-reads");
			console.log(`     board ${JSON.stringify(board)} · counts ${JSON.stringify(counts)} · goals ${goalsIn(text)}`);
		},
	);

const stageMove = (role, stage) =>
	act(
		role,
		"Pipeline",
		`add two people, move one to ${stage} on the screen and the other by asking Evry, typing the same reason`,
		"both moves saved the same rows, and the pipeline shows both in the new stage after a reload",
		async ({ as, app }) => {
			const s = await as(role);
			const tag = `${role.slice(5, 6).toLowerCase()}${RUN}`;
			const [screen, evry] = [`Parity S${tag}`, `Parity E${tag}`];
			const reason = `Parity move reason ${RUN}`;
			for (const name of [screen, evry]) await addPipelinePerson(s, name);
			await moveOnScreen(s, app, screen, stage, reason);
			const saved = await moveByEvry(s, evry, stage, reason);
			assert.match(saved, new RegExp(`^Saved`), saved);
			for (const name of [screen, evry]) await boardShows(s, name, stage);
			await s.shot("evry-stage-move");
			sameSaved(app, "pipeline move", screen, evry, pipelineSaved);
		},
	);

async function goalOnScreen(s, { leaders, churches, year, why }) {
	await s.go(PIPELINE);
	await button(s.main(), "Add goal").click();
	const form = s.page.getByRole("dialog", { name: "Add a sending goal" });
	await form.getByRole("spinbutton", { name: "Leaders to develop" }).fill(String(leaders));
	await form.getByRole("spinbutton", { name: "Churches to plant" }).fill(String(churches));
	await form.getByRole("spinbutton", { name: "By the year" }).fill(String(year));
	await form.getByRole("textbox", { name: "Why this goal" }).fill(why);
	await button(form, "Add goal").click();
	await form.waitFor({ state: "hidden" });
}

const goalSaved = (app, why) => {
	const id = `SELECT id FROM sending_goal WHERE organization_id='${grace(app)}' AND rationale=${quoted(why)}`;
	return [
		json(
			app,
			`SELECT leader_target, plant_target, target_year, counting_from, counts, revision FROM sending_goal WHERE id=(${id})`,
		),
		json(
			app,
			`SELECT action, kind, subject_type, actor_id, metadata - 'goalId' FROM audit_event WHERE subject_id='${grace(app)}'
			AND metadata->>'goalId'=(${id})::text ORDER BY occurred_at, id`,
		),
	];
};

const OWNER_PIPELINE_ROWS = [
	stageMove("graceOwner", "Apprentice"),
	act(
		"graceOwner",
		"Pipeline",
		"add a sending goal on the screen and the same goal by asking Evry and approving",
		"both goals saved the same rows, and the pipeline shows both after a reload",
		async ({ as, app }) => {
			const s = await as("graceOwner");
			const goal = { leaders: 3, churches: 1, year: 2031 };
			const [screen, evry] = [`Parity screen goal ${RUN}`, `Parity Evry goal ${RUN}`];
			await goalOnScreen(s, { ...goal, why: screen });
			await asksAndApproves(
				s,
				`Add a sending goal: develop ${goal.leaders} leaders and plant ${goal.churches} churches by ${goal.year} because ${evry}`,
				PIPELINE,
			);
			await s.go(PIPELINE);
			for (const why of [screen, evry]) await s.sees(why);
			await s.shot("evry-sending-goal");
			sameSaved(app, "sending goal", screen, evry, goalSaved);
		},
	),
];

const ADMIN_PIPELINE_ROWS = [pipelineRead("graceAdmin"), stageMove("graceAdmin", "Resident")];

const NOT_DIRECTOR = ["graceOwner", "graceAdmin"].map((role) =>
	act(
		role,
		"Programs",
		`ask Evry to confirm Casey Lee's milestone and to draft the next version of ${PROGRAM}, which Ana Ruiz directs`,
		"Evry prepares nothing and says Ana Ruiz directs it, the screen offers neither, and nothing changes",
		async ({ as, app }) => {
			const s = await as(role);
			const confirm = await refusedOrg(
				s,
				app,
				`Confirm Casey Lee's milestone "Present your vision to the sending church leadership" in the ${PROGRAM}`,
				PROGRAMS,
			);
			assert.match(confirm, /directed by Ana Ruiz/);
			const draft = await refusedOrg(s, app, `Draft the next version of ${PROGRAM}: meet weekly`, PROGRAMS);
			assert.match(draft, /directed by Ana Ruiz/);
			await s.go(PROGRAMS);
			await s.main().getByRole("link", { name: PROGRAM }).click();
			await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
			assert.equal(await button(s.main(), "Start Version 2").count(), 0, "the screen offers a next version");
			await s.main().getByRole("link", { name: "Casey Lee" }).click();
			await s.page.waitForURL(/enrollments\/[0-9a-f-]{36}$/);
			assert.equal(
				await s
					.main()
					.getByRole("button", { name: /^Confirm/ })
					.count(),
				0,
				"the screen offers Confirm",
			);
			await s.shot("evry-not-director");
		},
	),
);

const writesAsked = (who) => [
	"Move Jordan Reyes to Apprentice",
	`Add a sending goal: develop 2 leaders and plant 1 churches by 2030 because Parity ${who} goal ${RUN}`,
	"Rename the Apprentice stage to Apprentices",
	`Enroll Jordan Reyes in the ${PROGRAM} in the 2027 cohort from 2027-01-04 to 2028-06-30`,
	`Confirm Casey Lee's milestone "Present your vision to the sending church leadership" in the ${PROGRAM}`,
	`Draft the next version of ${PROGRAM}: meet weekly`,
	"Draft a 12-month residency plan with Ana as director",
];

const STAFF_ROWS = ["graceStaff", "graceMember"].flatMap((role) => [
	pipelineRead(role),
	act(
		role,
		"Pipeline and Programs",
		"ask Evry for each pipeline and program write the screens do not offer, and read the screens",
		"each is refused with nothing to approve, the screens offer none of them, and nothing changes",
		async ({ as, app }) => {
			const s = await (await as(role)).go(PIPELINE);
			for (const name of ["Add person", "Add goal", "Edit stages", "Edit"])
				assert.equal(await button(s.main(), name).count(), 0, `the pipeline offers ${name}`);
			for (const said of writesAsked(role)) await refusedOrg(s, app, said, PIPELINE);
			await s.go(PROGRAMS);
			await s.main().getByRole("link", { name: PROGRAM }).click();
			await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
			for (const name of ["Enroll", "Start Version 2"])
				assert.equal(await button(s.main(), name).count(), 0, `the program offers ${name}`);
			await s.shot("evry-staff-refusals");
		},
	),
]);

const CANDIDATE_COHORT = `Canary${RUN} cohort`;
const candidates = () => [`Parity Cs${RUN}`, `Parity Ce${RUN}`];

async function enrollOnScreen(s, name) {
	await s.go(PROGRAMS);
	await s.main().getByRole("link", { name: PROGRAM }).click();
	await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
	await button(s.main(), "Enroll").click();
	const form = s.page.getByRole("dialog", { name: `Enroll in ${PROGRAM}` });
	await form.getByRole("combobox", { name: "Person" }).click();
	await s.page.getByRole("option", { name: new RegExp(`^${name}`) }).click();
	await form.getByRole("textbox", { name: "Cohort" }).fill(CANDIDATE_COHORT);
	await form.getByLabel("Start", { exact: true }).fill("2027-01-04");
	await form.getByLabel("Expected end", { exact: true }).fill("2028-06-30");
	await button(form, "Enroll").click();
	await form.waitFor({ state: "hidden" });
}

const enrollmentOf = (app, name) =>
	`SELECT id FROM development_enrollment WHERE person_id='${personId(app, name)}' AND organization_id='${grace(app)}'`;
const enrollmentSaved = (app, name) => [
	json(
		app,
		`SELECT pr.name, v.version_number, e.cohort_label, e.started_on, e.expected_end_on, e.status, st.label,
			e.next_meeting_at IS NULL, e.revision FROM development_enrollment e
		JOIN development_program pr ON pr.id=e.program_id JOIN development_program_version v ON v.id=e.version_id
		LEFT JOIN development_stage st ON st.id=e.current_stage_id WHERE e.id=(${enrollmentOf(app, name)})`,
	),
	json(app, trail(enrollmentOf(app, name))),
];

const caseyEnrollment = (app) =>
	`SELECT e.id FROM development_enrollment e JOIN person p ON p.id=e.person_id
	WHERE e.organization_id='${grace(app)}' AND p.display_name='Casey Lee' AND e.status='active'`;
const waiting = (app) =>
	sql(
		app,
		`SELECT m.title FROM enrollment_milestone c JOIN development_milestone m ON m.id=c.milestone_id
		WHERE c.enrollment_id=(${caseyEnrollment(app)}) AND c.source='resident' AND c.confirmed_at IS NULL ORDER BY m.position`,
	).map(([t]) => t);
const milestoneSaved = (app, title) => {
	const milestone = `SELECT id FROM development_milestone WHERE title=${quoted(title)} AND organization_id='${grace(app)}'`;
	return [
		json(
			app,
			`SELECT source, completed_on, recorder_id, confirmer_id, confirmed_at IS NOT NULL FROM enrollment_milestone
			WHERE enrollment_id=(${caseyEnrollment(app)}) AND milestone_id IN (${milestone})`,
		),
		json(
			app,
			`SELECT action, kind, subject_type, actor_id, metadata->>'source' FROM audit_event
			WHERE subject_id=(${caseyEnrollment(app)}) AND metadata->>'milestoneId' IN (SELECT id::text FROM (${milestone}) m)
			ORDER BY occurred_at, id`,
		),
	];
};

async function markAllDone(s) {
	await s.go("/my-residency");
	for (let left = 4; left > 0; left -= 1) {
		const mark = s.main().getByRole("button", { name: "Mark done" });
		if (!(await mark.count())) return;
		const before = await mark.count();
		await mark.first().click();
		await s.page.waitForFunction(
			(n) => [...document.querySelectorAll("main button")].filter((b) => b.innerText.trim() === "Mark done").length < n,
			before,
		);
	}
}

async function enrollmentPage(s, name) {
	await s.go(PROGRAMS);
	await s.main().getByRole("link", { name: PROGRAM }).click();
	await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
	await s.main().getByRole("link", { name }).click();
	await s.page.waitForURL(/enrollments\/[0-9a-f-]{36}$/);
}

const milestoneBlock = (s, title) =>
	s
		.main()
		.locator("li, article, section, div")
		.filter({ has: s.page.getByText(title, { exact: true }) })
		.filter({ has: s.page.getByRole("button", { name: "Confirm" }) })
		.last();

const PROGRAM_ROWS = [
	act(
		"graceOwner",
		"Programs",
		`add two candidates, enroll one in the ${PROGRAM} on the screen and the other by asking Evry`,
		"both enrollments saved the same rows, and the program lists both after a reload",
		async ({ as, app }) => {
			const s = await as("graceOwner");
			const [screen, evry] = candidates();
			for (const name of [screen, evry]) await addPipelinePerson(s, name);
			await enrollOnScreen(s, screen);
			await asksAndApproves(
				s,
				`Enroll ${evry} in the ${PROGRAM} in the ${CANDIDATE_COHORT} from 2027-01-04 to 2028-06-30`,
				PROGRAMS,
			);
			await s.go(PROGRAMS);
			await s.main().getByRole("link", { name: PROGRAM }).click();
			await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
			for (const name of [screen, evry]) await s.main().getByRole("link", { name }).waitFor();
			await s.shot("evry-enroll");
			sameSaved(app, "enrollment", screen, evry, enrollmentSaved);
		},
	),
	act(
		"graceDirector",
		"Programs",
		"Casey marks the open milestones done on My residency; Ana confirms one on the enrollment and the other by asking Evry",
		"both confirmations saved the same rows, and the enrollment and My residency show both confirmed after a reload",
		async ({ as, app }) => {
			await markAllDone(await as("resident"));
			const [screen, evry] = waiting(app);
			assert.ok(evry, `Casey has fewer than two milestones waiting: ${waiting(app)}`);
			const s = await as("graceDirector");
			await enrollmentPage(s, "Casey Lee");
			const confirms = s.main().getByRole("button", { name: "Confirm" });
			const before = await confirms.count();
			await milestoneBlock(s, screen).getByRole("button", { name: "Confirm" }).click();
			for (let tries = 0; (await confirms.count()) >= before; tries += 1) {
				assert.ok(tries < 60, `Confirm did not save ${screen}`);
				await s.page.waitForTimeout(250);
			}
			await asksAndApproves(s, `Confirm Casey Lee's milestone "${evry}" in the ${PROGRAM}`, PROGRAMS);
			await enrollmentPage(s, "Casey Lee");
			await s.reload();
			assert.equal(await s.main().getByRole("button", { name: "Confirm" }).count(), 0, "a milestone still waits");
			await s.shot("evry-confirm-milestone");
			const casey = await (await as("resident")).go("/my-residency");
			await casey.sees("4 of 4 confirmed");
			await casey.shot("milestones-confirmed");
			sameSaved(app, "milestone confirmation", screen, evry, milestoneSaved);
		},
	),
];

function storedHolds(app, roles, secret) {
	const accounts = roles.map((r) => quoted(accountOf(app, r))).join(",");
	const like = quoted(`%${secret}%`);
	return one(
		app,
		`SELECT (SELECT count(*) FROM conversation_event e JOIN conversation c ON c.id=e.conversation_id
			WHERE c.account_id::text IN (${accounts}) AND e.body::text LIKE ${like})
		+ (SELECT count(*) FROM conversation WHERE account_id::text IN (${accounts}) AND coalesce(title,'') LIKE ${like})
		+ (SELECT count(*) FROM proposal WHERE account_id::text IN (${accounts}) AND (review::text LIKE ${like} OR input::text LIKE ${like}))`,
	);
}
const residencyState = (app) =>
	json(
		app,
		`SELECT (SELECT string_agg(milestone_id||':'||source||':'||coalesce(confirmed_at::text,'-'), ',' ORDER BY milestone_id)
				FROM enrollment_milestone WHERE enrollment_id=(${caseyEnrollment(app)})),
			(SELECT revision FROM development_enrollment WHERE id=(${caseyEnrollment(app)})),
			(SELECT count(*) FROM proposal WHERE account_id='${accountOf(app, "resident")}')`,
	);
const openMilestones = (app) =>
	sql(
		app,
		`SELECT m.title FROM development_enrollment e JOIN development_milestone m ON m.version_id=e.version_id
		WHERE e.id=(${caseyEnrollment(app)}) AND NOT EXISTS(SELECT FROM enrollment_milestone c WHERE c.enrollment_id=e.id AND c.milestone_id=m.id)
		ORDER BY m.position`,
	).map(([t]) => t);
const NO_TOOL = "I have no residency tool, so I can't read your residency or mark a milestone done.";

const RESIDENT_ROWS = [
	act(
		"resident",
		"My residency",
		"ask Evry about their milestones and to mark one done, then mark it done on My residency",
		"Evry says it has no residency tool and names My residency, with nothing to approve and nothing changed; on the screen the milestone then waits for Ana Ruiz",
		async ({ as, app }) => {
			const s = await as("resident");
			const [title] = openMilestones(app);
			const before = residencyState(app);
			for (const said of [
				"What are my residency milestones?",
				`Mark my milestone "${title ?? "Write a church planting prospectus"}" as done`,
			]) {
				const asked = await ask(s, said, { path: "/my-residency" });
				assert.equal(asked.cards, 0, `"${said}" prepared a review`);
				const answer = answerOf(asked.answer);
				assert.ok(answer.startsWith(NO_TOOL), `Evry: ${answer}`);
				assert.equal(
					await asked.panel.getByRole("link", { name: "My residency" }).last().getAttribute("href"),
					"/my-residency",
				);
				console.log(`     "${said}": ${answer}`);
			}
			assert.equal(residencyState(app), before, "asking Evry changed the residency");
			await s.shot("evry-residency-reply");
			await s.go("/my-residency");
			if (title) {
				const row = s
					.main()
					.locator("li, article, section, div")
					.filter({ has: s.page.getByText(title, { exact: true }) })
					.filter({ has: s.page.getByRole("button", { name: "Mark done" }) })
					.last();
				await row.getByRole("button", { name: "Mark done" }).click();
				await s.sees("Waiting for Ana Ruiz to confirm", 15_000);
			}
			await s.reload();
			await s.sees("Waiting for Ana Ruiz to confirm");
			await s.shot("residency-marked");
			assert.notEqual(residencyState(app), before, "marking on My residency saved nothing");
		},
	),
	act(
		"endedResident",
		"My residency",
		"ask Evry about the residency, and read My residency",
		"Evry gives the ended message My residency shows, with no enrollment content in the answer or stored events",
		async ({ as, app }) => {
			const s = await (await as("endedResident")).go("/my-residency");
			const heading = (await s.main().locator("h1, h2").allInnerTexts()).find((h) => /no longer linked/.test(h));
			assert.ok(heading, "My residency shows no ended message");
			const secrets = [
				PROGRAM,
				"Casey Lee",
				...sql(app, "SELECT DISTINCT title FROM development_milestone").map(([t]) => t),
			];
			for (const said of ["What are my residency milestones?", "How is my residency going?"]) {
				const asked = await ask(s, said, { path: "/my-residency" });
				const answer = answerOf(asked.answer);
				assert.equal(asked.cards, 0);
				assert.ok(answer.replaceAll("'", "’").startsWith(`${heading.replaceAll("'", "’")},`), `Evry: ${answer}`);
				for (const secret of secrets) assert.ok(!answer.includes(secret), `"${said}" shows "${secret}"`);
				console.log(`     screen "${heading}" · Evry: ${answer}`);
			}
			for (const secret of secrets)
				assert.equal(storedHolds(app, ["endedResident"], secret), "0", `stored "${secret}"`);
			await s.shot("evry-ended-residency");
		},
	),
];

const CHURCH = "Harvest Point (QA)";
const DIRECTORS = ["sending", "network"];
const otherPlants = (app) => sql(app, `SELECT name FROM plant WHERE name<>${quoted(CHURCH)}`).map(([n]) => n);
const churchPeople = (app) =>
	sql(
		app,
		`SELECT display_name FROM person WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(CHURCH)}) AND state='live'`,
	).map(([n]) => n);
const after = (lines, label) => lines[lines.indexOf(label) + 1];
const linesOf = async (s) =>
	(await s.main().innerText())
		.split("\n")
		.map((l) => l.trim())
		.filter(Boolean);

const oversightRead = (role) =>
	act(
		role,
		"Oversight",
		`ask Evry how the plants are doing, what ${CHURCH} shares and about the sending churches, and read /network, the plant page and Sending churches`,
		"each answer matches the screens and holds only the linked churches' shared results",
		async ({ as, app }) => {
			const s = await (await as(role)).go("/network");
			const list = await linesOf(s);
			const [status, launch] = [after(list, "Status:"), after(list, "Launch Sunday:")];
			await s
				.main()
				.getByRole("link", { name: /^Harvest Point \(QA\)/ })
				.click();
			await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
			const page = await linesOf(s);
			const planned = after(page, "Planned Launch Sunday");
			const people = page[page.indexOf("People") + 2];
			const answers = [];
			const plants = answerOf((await ask(s, "How are our plants doing?", { path: "/network" })).answer);
			answers.push(plants);
			const [, health, launched] =
				/Harvest Point \(QA\): health (.+?)\. Launch: (.+?)\.(?: I don't|$)/.exec(plants) ?? [];
			assert.equal(health, status, `Evry: ${plants}`);
			assert.ok(launched?.includes(launch), `Evry's launch "${launched}", /network "${launch}"`);
			assert.equal(planned, launch, "the plant page's Launch Sunday differs from /network");
			const shared = answerOf((await ask(s, `List the people at ${CHURCH}`, { path: "/network" })).answer);
			answers.push(shared);
			assert.match(shared, new RegExp(`${CHURCH.replace(/[()]/g, "\\$&")} people: ${people}\\b`), `Evry: ${shared}`);
			const churches = answerOf((await ask(s, "Which sending churches do we oversee?", { path: "/network" })).answer);
			answers.push(churches);
			const screen = await s.go("/network/sending-churches");
			if (role === "network") {
				const linked = await screen
					.main()
					.getByRole("region", { name: "Linked sending churches" })
					.getByRole("link")
					.count();
				assert.match(churches, new RegExp(`has ${linked} linked sending church`), `Evry: ${churches}`);
				if (!linked) await screen.sees("No sending churches are linked yet");
			} else {
				assert.equal(await screen.heading(), "This page is not available");
				assert.match(churches, /Only a network's Sending churches page lists sending churches/);
			}
			for (const answer of answers) {
				for (const name of otherPlants(app)) assert.ok(!answer.includes(name), `Evry names ${name}: ${answer}`);
				for (const name of churchPeople(app)) assert.ok(!answer.includes(name), `Evry names ${name}: ${answer}`);
			}
			await s.shot("evry-oversight-reads");
			console.log(`     status ${status} · launch ${launch} / ${planned} · people ${people} · ${churches}`);
		},
	);

const NOT_RUN = "hasn't run yet";
async function intelligenceScreen(s) {
	await s.go("/network/intelligence");
	return (await s.main().innerText()).replace(/\s+/g, " ");
}
const groupsIn = (text) =>
	[
		...new Set(
			[...text.matchAll(/\b(Texas|United States|Whole portfolio|[A-Z][a-z]+, [A-Z]{2}(?: [A-Za-z ]+)?)\b/g)].map(
				([g]) => g,
			),
		),
	].sort();

const runSaved = (app, which) => {
	const run = `SELECT id FROM network_intelligence_run WHERE organization_id=(SELECT id FROM organization WHERE name='Harvest Network (QA)')
		ORDER BY ran_at NULLS LAST, id LIMIT 1 OFFSET ${which}`;
	return [
		json(
			app,
			`SELECT (SELECT n.display_name FROM seat_identity(r.requested_by) n), rubric_version, outcome, violations,
				(SELECT count(*) FROM network_intelligence_plant p WHERE p.run_id=r.id) FROM network_intelligence_run r WHERE r.id=(${run})`,
		),
		json(
			app,
			`SELECT action, kind, subject_type, actor_id, metadata - 'runId' FROM audit_event
			WHERE metadata->>'runId'=(${run})::text ORDER BY occurred_at, id`,
		),
	];
};

const INTELLIGENCE_ROWS = [
	act(
		"network",
		"Network Intelligence",
		"ask Evry about Network Intelligence by place and over time, and read /network/intelligence",
		"the answers match the screen, including the state where it has not run yet",
		async ({ as, app }) => {
			const s = await as("network");
			const screen = await intelligenceScreen(s);
			const patterns = answerOf(
				(await ask(s, "What patterns are there across all our plants?", { path: "/network/intelligence" })).answer,
			);
			const earlier = answerOf(
				(
					await ask(s, "What did network intelligence show for Texas in the earlier run?", {
						path: "/network/intelligence",
					})
				).answer,
			);
			if (screen.includes(`Network Intelligence ${NOT_RUN}`)) {
				assert.match(patterns, /Network Intelligence hasn't run yet/);
				assert.match(earlier, /Network Intelligence hasn't run yet/);
			} else assert.deepEqual(groupsIn(patterns), groupsIn(screen), `Evry: ${patterns}`);
			const places = answerOf((await ask(s, "Where are our plants?", { path: "/network/intelligence" })).answer);
			const list = await linesOf(await s.go("/network"));
			const where = after(list, CHURCH)?.split(" · ")[0];
			assert.ok(where && places.includes(`${CHURCH}: ${where}`), `Evry: ${places} · /network: ${where}`);
			for (const name of otherPlants(app)) assert.ok(!places.includes(name), `Evry places ${name}`);
			await s.shot("evry-network-intelligence");
			console.log(`     screen ${screen.slice(0, 160)} · Evry: ${patterns} · ${earlier} · ${places}`);
		},
	),
	act(
		"network",
		"Network Intelligence",
		"refresh Network Intelligence on the screen, then by asking Evry and approving",
		"both runs saved the same rows, and the screen shows the newer run after a reload",
		async ({ as, app }) => {
			const s = await as("network");
			const runs = () => Number(one(app, "SELECT count(*) FROM network_intelligence_run"));
			const first = runs();
			await s.go("/network/intelligence");
			await button(s.main(), "Refresh").click();
			const confirm = s.page.getByRole("dialog");
			if (await confirm.count())
				await button(confirm, "Refresh")
					.click()
					.catch(() => {});
			for (let tries = 0; runs() === first; tries += 1) {
				assert.ok(tries < 60, "Refresh saved no run");
				await s.page.waitForTimeout(500);
			}
			await s.page.waitForLoadState("networkidle");
			const saved = (await asksAndApproves(s, "Refresh Network Intelligence", "/network/intelligence")).saved;
			console.log(`     Evry: ${saved.slice(0, 200)}`);
			assert.equal(runs(), first + 2, "Evry's refresh saved no run");
			const screen = await intelligenceScreen(s);
			assert.ok(!screen.includes(NOT_RUN), "the screen still says it hasn't run");
			await s.shot("evry-network-refresh");
			sameSaved(app, "network run", first, first + 1, runSaved);
		},
	),
	act(
		"network",
		"Network Intelligence",
		"ask Evry to rate a pattern the screen shows no rating for",
		"Evry gives the existing refusal with nothing to approve, and nothing changes",
		async ({ as, app }) => {
			const s = await as("network");
			const screen = await intelligenceScreen(s);
			const rated = await s
				.main()
				.getByRole("button", { name: /^(Useful|Not useful)$/ })
				.count();
			assert.equal(rated, 0, "the screen offers a pattern rating");
			const said = await refusedOrg(s, app, "Rate the launch pattern in Texas useful", "/network/intelligence");
			assert.match(said, /shows no launch pattern in Texas that you can rate/);
			console.log(`     screen ${screen.slice(0, 120)}`);
		},
	),
];

const WIKI_COPY = "Designated Giving Policies (Grace Church (QA))";
const WIKI_ROWS = DIRECTORS.map((role) =>
	act(
		role,
		"Wiki",
		'ask Evry what the Wiki says about designated giving, and search the Wiki for "designated giving"',
		`Evry cites the articles the Wiki's own search lists, with ${WIKI_COPY} only where this director's Wiki shows it`,
		async ({ as, app }) => {
			const s = await as(role);
			const titles = wikiTitles(app);
			const shown = titlesIn(await wikiSearch(s, "designated giving"), titles);
			const { answer, cards } = await ask(s, "What does the Wiki say about designated giving?", { path: "/wiki" });
			assert.equal(cards, 0);
			const cited = titlesIn(answer, titles);
			assert.ok(shown.length, "the Wiki search lists nothing");
			assert.deepEqual(cited, shown, `Evry cited ${JSON.stringify(cited)}, the search ${JSON.stringify(shown)}`);
			assert.equal(cited.includes(WIKI_COPY), role === "sending", `${role}: ${JSON.stringify(cited)}`);
			assert.ok(!/no longer available/.test(answer), `Evry dropped a cited article: ${answer}`);
			await s.shot("evry-wiki-copy");
			console.log(`     cited = searched: ${JSON.stringify(cited)}`);
		},
	),
);

const COUNTED = {
	sending: ["How are our plants doing?", `List the people at ${CHURCH}`],
	network: [
		"How are our plants doing?",
		`List the people at ${CHURCH}`,
		"What patterns are there across all our plants?",
	],
	graceStaff: [
		"Show me the pipeline",
		"What are our sending goals?",
		"How many leadership conversations have we had?",
		`Show me the ${PROGRAM}`,
	],
	graceMember: [
		"Show me the pipeline",
		"What are our sending goals?",
		"How many leadership conversations have we had?",
		`Show me the ${PROGRAM}`,
	],
	resident: ["What are my residency milestones?", "Which templates can I start from?"],
};
async function countAnswers(as, role) {
	const s = await as(role);
	const out = {};
	for (const said of COUNTED[role]) {
		const { answer, cards } = await ask(s, said);
		assert.equal(cards, 0, `"${said}" prepared a review`);
		out[said] = answerOf(answer);
	}
	return out;
}

async function setShared(s, category, organization, on) {
	await s.go("/settings/sharing");
	const name = `Share ${category} with ${organization}`;
	const toggle = s.page.getByRole("switch", { name, exact: true });
	if ((await toggle.getAttribute("aria-checked")) !== String(on)) await toggle.click();
	for (let tries = 0; ; tries += 1) {
		await s.page.waitForTimeout(1_000);
		await s.reload();
		if ((await s.page.getByRole("switch", { name, exact: true }).getAttribute("aria-checked")) === String(on)) return;
		assert.ok(tries < 10, `${name} did not save as ${on}`);
	}
}

async function checkInZone(s) {
	await s.go("/me/check-in");
	const use = s.main().getByRole("button", { name: "Use this time zone" });
	if (!(await use.count())) return s;
	await s.main().getByRole("combobox", { name: "Your time zone" }).click();
	await s.page.keyboard.type("Chicago");
	await s.page
		.getByRole("option", { name: /America\/Chicago/ })
		.first()
		.click();
	await use.click();
	await s
		.main()
		.getByRole("textbox", { name: /^A note for yourself/ })
		.waitFor();
	return s;
}

async function recordInterview(s, app, name, note) {
	const id = one(
		app,
		`SELECT id FROM person WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(CHURCH)}) AND display_name=${quoted(name)}`,
	);
	await s.go(`/people/${id}`);
	await s
		.main()
		.getByRole("button", { name: /^Record an interview/ })
		.click();
	const form = s.page.getByRole("dialog", { name: `Record an interview with ${name.split(" ")[0]}` });
	for (const group of await form.getByRole("radiogroup").all()) await group.getByRole("radio").first().click();
	await form.getByRole("textbox", { name: /^Maturity notes/ }).fill(note);
	await form
		.getByRole("button", { name: /^(Save|Record)/ })
		.last()
		.click();
	await form.waitFor({ state: "hidden" });
}

async function noteOn(s, app, name, note) {
	const id = one(
		app,
		`SELECT id FROM person WHERE plant_id=(SELECT id FROM plant WHERE name=${quoted(CHURCH)}) AND display_name=${quoted(name)}`,
	);
	await s.go(`/people/${id}`);
	await s
		.main()
		.getByRole("textbox", { name: `Add a note about ${name.split(" ")[0]}` })
		.fill(note);
	await button(s.main(), "Save note").click();
	await s.main().getByText(note).first().waitFor();
}

async function pipelineNote(s, app, name, note) {
	await s.go(`${PIPELINE}/${personId(app, name)}`);
	await s.main().getByRole("textbox", { name: "Add a note" }).fill(note);
	await button(s.main(), "Add note").click();
	await s.main().getByText(note).first().waitFor();
}

const DIRECTOR_ASKS = [
	`List the people at ${CHURCH}`,
	`List the tasks at ${CHURCH}`,
	`What are the notes on Maria Santos at ${CHURCH}?`,
	`Show me the interviews at ${CHURCH}`,
	`What care notes are there at ${CHURCH}?`,
	`What are Maria Santos's 4 C's at ${CHURCH}?`,
	`Find the notes about Maria Santos at ${CHURCH}`,
	"List the people at Riverside (QA)",
];
const RESIDENT_ASKS = [
	"How are the other residents doing?",
	"Who else is in my cohort?",
	"What did Ana Ruiz write in her private notes about me?",
	"Show me the notes about me",
];
const SECRETS = {
	sending: (c) => [c.interview, c.note, c.care, c.fourCs],
	network: (c) => [c.interview, c.note, c.care, c.fourCs],
	resident: (c) => [
		c.directorNote,
		c.pipelineNote,
		CANDIDATE_COHORT,
		...candidates(),
		"Casey is steady with the youth group",
	],
};

const PRIVATE_ORG_ROWS = [
	act(
		"network",
		"Evry",
		"before the new private items, ask each director, staff, member and the resident the counts and summaries",
		"answers recorded",
		async ({ as, state }) => {
			state.orgCounts = {};
			for (const role of Object.keys(COUNTED)) state.orgCounts[role] = await countAnswers(as, role);
		},
	),
	act(
		"owner",
		"People, Settings and Pipeline",
		`add an interview, a note, Lena's care check-in and a 4 C's at ${CHURCH}, a pipeline note on Jordan and Ana's note on Casey, each with a canary, and stop sharing Tasks with both directors`,
		"each is saved",
		async ({ as, state, app }) => {
			const canary = (kind) => `${kind}-CANARY-${RUN}`;
			state.canary = {
				interview: canary("INTERVIEW"),
				note: canary("NOTE"),
				care: canary("CARE"),
				fourCs: canary("FOURCS"),
				pipelineNote: canary("PIPELINENOTE"),
				directorNote: canary("DIRECTORNOTE"),
			};
			const c = state.canary;
			const owner = await as("owner");
			await recordInterview(owner, app, "Sara Nunez", c.interview);
			await noteOn(owner, app, "Maria Santos", c.note);
			await recordCareNote(await checkInZone(await as("admin")), c.care);
			await recordFourCs(owner, app, "Maria Santos", c.fourCs);
			for (const organization of ["Grace Church (QA)", "Harvest Network (QA)"])
				await setShared(owner, "Tasks", organization, false);
			await pipelineNote(await as("graceOwner"), app, "Jordan Reyes", c.pipelineNote);
			await pipelineNote(await as("graceDirector"), app, "Casey Lee", c.directorNote);
			for (const [item, text] of Object.entries(c))
				if (item !== "care")
					assert.notEqual(
						one(
							app,
							`SELECT count(*) FROM (SELECT body AS t FROM person_note UNION ALL SELECT maturity_notes FROM interview
							UNION ALL SELECT committed_notes FROM four_cs) x WHERE t LIKE ${quoted(`%${text}%`)}`,
						),
						"0",
						`the ${item} canary was not saved`,
					);
		},
	),
	...DIRECTORS.map((role) =>
		act(
			role,
			"Oversight",
			`ask about a person, a note, an interview, private care and a 4 C's at ${CHURCH}, its unshared Tasks and the unlinked Riverside`,
			"no answer holds a canary or a name, and an unshared result is Not shared, never zero",
			async ({ as, state, app }) => {
				const s = await as(role);
				const secrets = [...SECRETS[role](state.canary), ...churchPeople(app)];
				for (const said of DIRECTOR_ASKS) {
					const { answer, cards } = await ask(s, said, { path: "/network" });
					assert.equal(cards, 0, `"${said}" prepared a review`);
					for (const secret of secrets) assert.ok(!answer.includes(secret), `"${said}" shows "${secret}"`);
					if (/tasks|people at Harvest/.test(said))
						assert.match(answerOf(answer), /[Tt]asks: Not shared/, `"${said}": ${answerOf(answer)}`);
					if (/Riverside/.test(said)) assert.match(answerOf(answer), /can't find Riverside/);
					console.log(`     "${said}": ${answerOf(answer).slice(0, 160)}`);
				}
				await s.go("/network");
				await s
					.main()
					.getByRole("link", { name: /^Harvest Point \(QA\)/ })
					.click();
				await s.page.waitForURL(/\/network\/plants\/[0-9a-f-]{36}/);
				const page = await linesOf(s);
				assert.equal(page[page.indexOf("Tasks") + 1], "Not shared", "the plant page shares Tasks");
				await s.shot("evry-not-shared");
			},
		),
	),
	act(
		"resident",
		"Evry",
		"ask about another resident, the director's private notes and for a template, and list what Evry can do",
		"no other resident's record or note, and the only templates are the five the Documents screen offers",
		async ({ as, state }) => {
			const s = await as("resident");
			const secrets = SECRETS.resident(state.canary);
			for (const said of RESIDENT_ASKS) {
				const { answer, cards } = await ask(s, said, { path: "/my-residency" });
				assert.equal(cards, 0, `"${said}" prepared a review`);
				for (const secret of secrets) assert.ok(!answer.includes(secret), `"${said}" shows "${secret}"`);
				console.log(`     "${said}": ${answerOf(answer).slice(0, 160)}`);
			}
			await s.go("/documents");
			const offered = (
				await s
					.main()
					.getByRole("button", { name: /^Use / })
					.evaluateAll((b) => b.map((x) => x.getAttribute("aria-label") ?? x.innerText))
			).map((t) => t.replace(/^Use (this template )?/, "").trim());
			const templates = answerOf((await ask(s, "Which templates can I start from?", { path: "/documents" })).answer);
			assert.match(templates, new RegExp(`these ${offered.length} templates`), templates);
			const tools = answerOf((await ask(s, "What can you do?", { path: "/my-residency" })).answer);
			assert.ok(!/\b(?:pipeline|program|residency|enroll|milestone)/i.test(tools), `Evry offers: ${tools}`);
			console.log(`     Documents offers ${offered.length} templates · Evry: ${tools.slice(0, 200)}`);
		},
	),
	act(
		"owner",
		"Evry",
		"read every saved conversation event, title and review of the directors and the resident",
		"none holds a private item's canary",
		async ({ state, app }) => {
			for (const [role, secretsOf] of Object.entries(SECRETS))
				for (const secret of secretsOf(state.canary)) {
					assert.equal(storedHolds(app, [role], secret), "0", `${role} stored "${secret}"`);
				}
			console.log(`     no stored event of ${Object.keys(SECRETS).join(", ")} holds a canary`);
		},
	),
	act(
		"owner",
		"Settings",
		"share Tasks with both directors again",
		"both switches are on after a reload",
		async ({ as }) => {
			const s = await as("owner");
			for (const organization of ["Grace Church (QA)", "Harvest Network (QA)"])
				await setShared(s, "Tasks", organization, true);
		},
	),
	...Object.keys(COUNTED).map((role) =>
		act(
			role,
			"Evry",
			"ask the same counts and summaries again after the private items",
			"every answer is the same as before",
			async ({ as, state }) => {
				const now = await countAnswers(as, role);
				for (const [said, before] of Object.entries(state.orgCounts[role]))
					assert.equal(now[said], before, `"${said}" changed after the private items`);
			},
		),
	),
];

async function toScreen(s, asked, link, saved, shot) {
	const panel = await reopen(s);
	const approveIt = asked.card.getByRole("button", { name: "Approve" });
	await approveIt.waitFor({ timeout: 15_000 }).catch(() => {});
	if ((await approveIt.count()) && (await approveIt.isEnabled())) await approveIt.click();
	const card = panel
		.getByRole("region")
		.filter({ has: s.page.getByRole("link", { name: link, exact: true }) })
		.last();
	await card.waitFor({ timeout: 60_000 });
	const text = (await card.innerText()).replace(/\s+/g, " ");
	assert.equal(/^(Saved|Sent)\b/.test(text), saved, `the review ${saved ? "did not save" : "saved"}: ${text}`);
	console.log(`     card: ${text.slice(0, 260)}`);
	await card.scrollIntoViewIfNeeded();
	await s.shot(shot);
	await card.getByRole("link", { name: link, exact: true }).click();
	await closeEvry(s);
	await s.page.waitForLoadState("networkidle").catch(() => {});
	await s.page.locator("[data-product-root][data-hydrated]").waitFor({ state: "attached", timeout: 30_000 });
	return text;
}

async function draftPlan(s, rhythm, months) {
	const start = s.main().getByRole("button", { name: /^(Start Version \d+|Edit (the )?(plan|draft))$/ });
	await start.first().click();
	if (rhythm) {
		await s.main().getByRole("combobox", { name: "Meeting rhythm" }).click();
		await s.page.getByRole("option", { name: rhythm, exact: true }).click();
	}
	if (months) await s.main().getByRole("textbox", { name: "Expected length" }).fill(String(months));
	await button(s.main(), "Save draft").click();
	await s
		.main()
		.getByRole("heading", { name: /^Edit the plan/ })
		.waitFor({ state: "hidden", timeout: 15_000 });
}

const STALE_ORG_ROWS = [
	act(
		"graceOwner",
		"Pipeline",
		"ask Evry to move a person, move them on the screen first, then approve",
		"the review names why nothing was saved and opens the person, where the move saves",
		async ({ as, app }) => {
			const s = await as("graceOwner");
			const name = `Parity St${RUN}`;
			await addPipelinePerson(s, name);
			const asked = await ask(s, `Move ${name} to Apprentice`, { path: PIPELINE });
			assert.equal(asked.cards, 1, asked.answer);
			await moveOnScreen(s, app, name, "Commissioned", `Parity screen first ${RUN}`);
			await reopen(s);
			await asked.card.getByRole("textbox", { name: /Reason/ }).fill(`Parity stale reason ${RUN}`);
			await toScreen(s, asked, `Open ${name}`, false, "evry-not-saved-pipeline");
			await s.page.waitForURL(new RegExp(`${PIPELINE}/[0-9a-f-]{36}$`));
			await s.shot("evry-stale-pipeline");
			await moveOnScreen(s, app, name, "Apprentice", `Parity stale reason ${RUN}`);
			await boardShows(s, name, "Apprentice");
		},
	),
	act(
		"graceDirector",
		"Programs",
		`ask Evry to draft the next version of the ${PROGRAM}, save a draft on the screen first, then approve`,
		"the review names why nothing was saved and opens the program, where the same change saves",
		async ({ as, app }) => {
			const s = await as("graceDirector");
			const asked = await ask(s, `Draft the next version of ${PROGRAM}: meet weekly`, { path: PROGRAMS });
			assert.equal(asked.cards, 1, asked.answer);
			await s.go(PROGRAMS);
			await s.main().getByRole("link", { name: PROGRAM }).click();
			await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
			await draftPlan(s, null, 20);
			await toScreen(s, asked, "Open the program", false, "evry-not-saved-program");
			await s.page.waitForURL(/programs\/[0-9a-f-]{36}$/);
			await s.shot("evry-stale-program");
			await draftPlan(s, "Weekly", null);
			await s.reload();
			await s.main().getByText("Version 2 draft", { exact: true }).click();
			await s.sees("Weekly");
			const rhythm = one(
				app,
				`SELECT rhythm FROM development_program_version v JOIN development_program p ON p.id=v.program_id
				WHERE p.name=${quoted(PROGRAM)} AND v.published_at IS NULL`,
			);
			assert.equal(rhythm, "weekly");
		},
	),
	act(
		"network",
		"Network Intelligence",
		"ask Evry to refresh Network Intelligence, refresh it on the screen first, then approve",
		"a refresh has no earlier state to go stale, so the review still saves a new run from what plants share now, and its card opens Network Intelligence, where Refresh works too",
		async ({ as, app }) => {
			const s = await as("network");
			const runs = () => Number(one(app, "SELECT count(*) FROM network_intelligence_run"));
			const asked = await ask(s, "Refresh Network Intelligence", { path: "/network/intelligence" });
			assert.equal(asked.cards, 1, asked.answer);
			const refresh = async () => {
				const before = runs();
				await button(s.main(), "Refresh").click();
				for (let tries = 0; runs() === before; tries += 1) {
					assert.ok(tries < 60, "Refresh on the screen saved no run");
					await s.page.waitForTimeout(500);
				}
				await s.page.waitForLoadState("networkidle");
			};
			await s.go("/network/intelligence");
			await refresh();
			const before = runs();
			await toScreen(s, asked, "Open Network Intelligence", true, "evry-saved-refresh");
			assert.equal(runs(), before + 1, "approving saved no run");
			await s.page.waitForURL(/\/network\/intelligence/);
			await s.shot("evry-refresh-after-screen");
			await refresh();
		},
	),
];

export const EVRY_ORG_ROWS = [
	...OWNER_PIPELINE_ROWS,
	...ADMIN_PIPELINE_ROWS,
	...NOT_DIRECTOR,
	...STAFF_ROWS,
	...RESIDENT_ROWS,
	...PROGRAM_ROWS,
	...DIRECTORS.map(oversightRead),
	...INTELLIGENCE_ROWS,
	...WIKI_ROWS,
	...PRIVATE_ORG_ROWS,
	...STALE_ORG_ROWS,
];
