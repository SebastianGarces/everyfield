import assert from "node:assert/strict";
import { button, RUN } from "./owner.mjs";
import { quoted, sql } from "./evry.mjs";
import { act } from "./rows.mjs";

const FIRST = "owner";
const SECOND = "admin";
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
const panelOf = (dialog) => dialog.locator("section[data-conflict]");
const ALERT = (what) => `Someone else saved ${what} while you were editing.`;

async function idOf(s, pattern) {
	await s.page.waitForURL(pattern, { timeout: 30_000 });
	return UUID.exec(s.path())[0];
}

export async function addPerson(s, app, name) {
	await s.go("/people");
	await button(s.main(), "Add person").click();
	const form = s.page.getByRole("dialog", { name: "Add a person" });
	await form.getByRole("textbox", { name: "Name" }).fill(name);
	await button(form, "Add person").click();
	await form.waitFor({ state: "hidden" });
	return sql(app, `SELECT id FROM person WHERE display_name=${quoted(name)}`)[0][0];
}

export async function newTeam(s, name) {
	await s.go("/ministries");
	await button(s.main(), "New ministry").click();
	const form = s.page.getByRole("dialog", { name: "New ministry" });
	await form.getByRole("textbox", { name: "Name" }).fill(name);
	await button(form, "Create ministry").click();
	return idOf(s, /\/ministries\/[0-9a-f-]{36}$/);
}

const KINDS = {
	person: {
		what: "this person",
		table: "person",
		fields: [
			{
				label: "Phone",
				column: "phone",
				value: (who, n) => `(512) 55${who === FIRST ? 1 : 2}-${String(n).padStart(4, "0")}`,
			},
			{ label: "City", column: "city" },
		],
		async create(s, name) {
			const id = await addPerson(s, s.app, name);
			return { id, path: `/people/${id}` };
		},
		async open(s) {
			await button(s.main(), "Edit profile").click();
			return s.page.getByRole("dialog", { name: "Edit profile" });
		},
		save: "Save changes",
	},
	meeting: {
		what: "this meeting",
		table: "meeting",
		fields: [
			{ label: "Title", column: "title" },
			{ label: "Notes", column: "notes" },
		],
		async create(s, name) {
			await s.go("/meetings");
			await button(s.main(), "Plan a meeting").click();
			const form = s.page.getByRole("dialog", { name: "Plan a meeting" });
			await form.getByRole("textbox", { name: "Title" }).fill(name);
			const day = new Date(Date.now() + 9 * 86_400_000).toISOString().slice(0, 10);
			await form.getByLabel("Date").fill(day);
			await form.getByLabel("Start time").fill("19:00");
			await button(form, "Plan meeting").click();
			const id = await idOf(s, /\/meetings\/[0-9a-f-]{36}$/);
			return { id, path: `/meetings/${id}` };
		},
		async open(s) {
			await button(s.main(), "Edit").click();
			return s.page.getByRole("dialog", { name: "Edit meeting" });
		},
		save: "Save changes",
	},
	task: {
		what: "this task",
		table: "task",
		fields: [
			{ label: "Title", column: "title" },
			{ label: "Description", column: "description" },
		],
		async create(s, name) {
			await s.go("/tasks");
			await button(s.main(), "New task").click();
			const form = s.page.getByRole("dialog", { name: "New task" });
			await form.getByRole("textbox", { name: "Title" }).fill(name);
			await button(form, "Add task").click();
			await form.waitFor({ state: "hidden" });
			let id;
			for (let tries = 0; !id && tries < 40; tries += 1) {
				id = sql(s.app, `SELECT id FROM task WHERE title=${quoted(name)}`)[0]?.[0];
				if (!id) await s.page.waitForTimeout(250);
			}
			assert.ok(id, `the task ${name} was not stored`);
			return {
				id,
				path: `/tasks?view=all&q=${encodeURIComponent(name)}`,
				shown: `/tasks?view=all&task=${id}`,
			};
		},
		async open(s, record) {
			const edit = s.page.getByRole("menuitem", { name: "Edit" });
			for (let tries = 0; tries < 5 && !(await edit.isVisible()); tries += 1) {
				await button(s.main(), `More for ${record.name}`).click();
				await edit.waitFor({ timeout: 2_000 }).catch(() => {});
			}
			await edit.click();
			return s.page.getByRole("dialog", { name: "Edit task" });
		},
		save: "Save changes",
	},
	team: {
		what: "this ministry",
		table: "team",
		fields: [
			{ label: "Name", column: "name" },
			{ label: "What this ministry does", column: "description" },
		],
		async create(s, name) {
			const id = await newTeam(s, name);
			return { id, path: `/ministries/${id}` };
		},
		async open(s) {
			await button(s.main(), "More actions").click();
			await s.page.getByRole("menuitem", { name: "Edit details" }).click();
			return s.page.getByRole("dialog", { name: "Edit details" });
		},
		save: "Save changes",
	},
};

const valueOf = (field, who, n) =>
	field.value?.(who, n) ?? `${who === FIRST ? "Owner" : "Admin"} ${field.label} ${RUN}-${n}`;

function stored(app, kind, id) {
	const k = KINDS[kind];
	const [row] = sql(
		app,
		`SELECT ${k.fields.map((f) => `coalesce(${f.column},'')`).join(",")} FROM ${k.table} WHERE id=${quoted(id)}`,
	);
	return Object.fromEntries(k.fields.map((f, at) => [f.label, row[at]]));
}

async function settled(app, kind, id, want, what) {
	for (let n = 0; n < 40 && JSON.stringify(stored(app, kind, id)) !== JSON.stringify(want); n += 1)
		await new Promise((done) => setTimeout(done, 250));
	assert.deepEqual(stored(app, kind, id), want, what);
}

const edits = (app, id) =>
	Number(sql(app, `SELECT count(*) FROM audit_event WHERE subject_id=${quoted(id)} AND kind='edit'`)[0][0]);

let made = 0;
async function prepare(as, app, kind) {
	const k = KINDS[kind];
	made += 1;
	const name = `Collide ${kind} ${RUN}-${made}`;
	const first = await as(FIRST);
	first.app = app;
	const record = { ...(await k.create(first, name)), name };
	const dialogs = {};
	for (const who of [FIRST, SECOND]) {
		const s = await as(who);
		s.app = app;
		await s.go(record.path);
		dialogs[who] = await k.open(s, record);
		await dialogs[who].waitFor();
	}
	const typed = { [FIRST]: {}, [SECOND]: {} };
	for (const who of [FIRST, SECOND])
		for (const field of k.fields) {
			typed[who][field.label] = valueOf(field, who, made);
			await dialogs[who].getByRole("textbox", { name: field.label }).fill(typed[who][field.label]);
		}
	return { k, record, dialogs, typed, base: edits(app, record.id) };
}

async function savedAndClosed(dialog, k) {
	await button(dialog, k.save).click();
	await dialog.waitFor({ state: "hidden", timeout: 30_000 });
}

async function conflictShown(dialog, k, typed, saved) {
	const panel = panelOf(dialog);
	await panel.waitFor({ timeout: 30_000 });
	const alert = (await panel.getByRole("alert").innerText()).replace(/\s+/g, " ");
	assert.ok(alert.includes(ALERT(k.what)), `the alert says "${alert}"`);
	for (const field of k.fields) {
		assert.ok(alert.toLowerCase().includes(field.label.toLowerCase()), `the alert does not name ${field.label}`);
		const choice = panel.getByRole("radiogroup", { name: `${field.label}: which version to keep` });
		const text = (await choice.innerText()).replace(/\s+/g, " ");
		assert.ok(
			text.includes(`Saved version ${saved[field.label]}`),
			`${field.label}: the saved value is not shown in "${text}"`,
		);
		assert.ok(
			text.includes(`Your version ${typed[field.label]}`),
			`${field.label}: your value is not shown in "${text}"`,
		);
		assert.equal(await dialog.getByRole("textbox", { name: field.label }).inputValue(), typed[field.label]);
	}
	return panel;
}

const view = (s, record) => s.go(record.shown ?? record.path);

const pageText = async (s) => (await s.page.locator("body").innerText()).replace(/\s+/g, " ");

async function reloadedShows(as, k, record, values) {
	for (const who of [FIRST, SECOND]) {
		const s = await view(await as(who), record);
		for (const value of values) {
			const deadline = Date.now() + 10_000;
			while (!(await pageText(s)).includes(value)) {
				assert.ok(Date.now() < deadline, `${who}'s reloaded page does not show "${value}"`);
				await s.page.waitForTimeout(250);
			}
		}
	}
}

function bothSaves(kind) {
	return act(
		SECOND,
		`${kind} edit`,
		`edit one ${kind} in two sessions; ${FIRST} saves first, ${SECOND} saves, picks per field and saves`,
		`${SECOND}'s dialog stays open with each changed field's saved and own value; after a reload both sessions and the stored ${kind} hold ${FIRST}'s save with only ${SECOND}'s picked field`,
		async ({ as, app, state }) => {
			const { k, record, dialogs, typed, base } = await prepare(as, app, kind);
			const [kept, taken] = k.fields;
			await savedAndClosed(dialogs[FIRST], k);
			await settled(app, kind, record.id, typed[FIRST], `the stored ${kind} is not ${FIRST}'s save`);
			await button(dialogs[SECOND], k.save).click();
			const panel = await conflictShown(dialogs[SECOND], k, typed[SECOND], typed[FIRST]);
			await (await as(SECOND)).shot(`conflict-${kind}`);
			await panel
				.getByRole("radiogroup", { name: `${kept.label}: which version to keep` })
				.getByRole("radio", { name: /Saved version/ })
				.check();
			await panel
				.getByRole("radiogroup", { name: `${taken.label}: which version to keep` })
				.getByRole("radio", { name: /Your version/ })
				.check();
			await savedAndClosed(dialogs[SECOND], k);
			const want = { [kept.label]: typed[FIRST][kept.label], [taken.label]: typed[SECOND][taken.label] };
			await settled(app, kind, record.id, want, `the stored ${kind} is not the merged save`);
			assert.equal(edits(app, record.id), base + 2, "the history does not hold both saves");
			await reloadedShows(as, k, record, Object.values(want));
			state.collided = { ...state.collided, [kind]: record };
		},
	);
}

function keepSaved(kind) {
	return act(
		SECOND,
		`${kind} edit`,
		`edit one ${kind} in two sessions; ${FIRST} saves first, ${SECOND} chooses "Keep the saved version"`,
		`the panel says nothing is saved until ${SECOND} saves again; the stored ${kind} is exactly ${FIRST}'s save and its history holds one change`,
		async ({ as, app }) => {
			const { k, record, dialogs, typed, base } = await prepare(as, app, kind);
			await savedAndClosed(dialogs[FIRST], k);
			await button(dialogs[SECOND], k.save).click();
			const panel = await conflictShown(dialogs[SECOND], k, typed[SECOND], typed[FIRST]);
			assert.match(await panel.getByRole("alert").innerText(), /nothing is saved until you save again/);
			await button(panel, "Keep the saved version").click();
			await dialogs[SECOND].waitFor({ state: "hidden" });
			const s = await view(await as(SECOND), record);
			await s.page.waitForTimeout(500);
			assert.deepEqual(stored(app, kind, record.id), typed[FIRST]);
			assert.equal(edits(app, record.id), base + 1, "the history holds more than the first save");
			for (const field of k.fields)
				assert.equal(
					(await pageText(s)).includes(typed[SECOND][field.label]),
					false,
					`${SECOND}'s ${field.label} shows`,
				);
		},
	);
}

function sameMoment(kind, runs) {
	return act(
		SECOND,
		`${kind} edit`,
		`${FIRST} and ${SECOND} press Save on one ${kind} at the same moment, ${runs} times`,
		"each time one save is stored and the other session shows the conflict panel; neither change disappears unseen",
		async ({ as, app, state }) => {
			const seen = [];
			for (let n = 0; n < runs; n += 1) {
				const { k, record, dialogs, typed, base } = await prepare(as, app, kind);
				const press = (who) => button(dialogs[who], k.save);
				await Promise.all([press(FIRST).hover(), press(SECOND).hover()]);
				await Promise.all([FIRST, SECOND].map((who) => press(who).click()));
				const outcome = {};
				for (const who of [FIRST, SECOND]) {
					const deadline = Date.now() + 30_000;
					while (!outcome[who]) {
						assert.ok(Date.now() < deadline, `${who}'s dialog neither closed nor showed the panel`);
						if (!(await dialogs[who].isVisible())) outcome[who] = "stored";
						else if (await panelOf(dialogs[who]).isVisible()) outcome[who] = "panel";
						else await dialogs[who].page().waitForTimeout(100);
					}
				}
				const winner = Object.keys(outcome).find((who) => outcome[who] === "stored");
				const loser = Object.keys(outcome).find((who) => outcome[who] === "panel");
				assert.ok(winner && loser, `run ${n + 1}: ${JSON.stringify(outcome)}`);
				assert.deepEqual(
					stored(app, kind, record.id),
					typed[winner],
					`run ${n + 1}: the stored ${kind} is not ${winner}'s save`,
				);
				assert.equal(edits(app, record.id), base + 1);
				await conflictShown(dialogs[loser], k, typed[loser], typed[winner]);
				await button(panelOf(dialogs[loser]), "Keep the saved version").click();
				await dialogs[loser].waitFor({ state: "hidden" });
				seen.push(`run ${n + 1}: ${winner} stored, ${loser} saw the panel`);
			}
			state.races = seen;
			console.log(`     ${seen.join("; ")}`);
		},
	);
}

function byKeyboard(kind) {
	return act(
		SECOND,
		`${kind} edit`,
		`resolve a ${kind} conflict by keyboard alone`,
		"focus moves to the panel, its alert names the record and the changed fields, each choice and Save are reached and chosen with keys",
		async ({ as, app }) => {
			const { k, record, dialogs, typed } = await prepare(as, app, kind);
			const s = await as(SECOND);
			const dialog = dialogs[SECOND];
			await savedAndClosed(dialogs[FIRST], k);
			await dialog.getByRole("textbox", { name: k.fields[0].label }).focus();
			await s.page.keyboard.press("Enter");
			const panel = await conflictShown(dialog, k, typed[SECOND], typed[FIRST]);
			const focused = (target) => target.evaluate((el) => el === document.activeElement);
			assert.equal(await focused(panel), true, "focus did not move to the panel");
			const alert = (await panel.getByRole("alert").innerText()).replace(/\s+/g, " ");
			console.log(`     announced: ${alert}`);
			const tab = s.page.context().browser().browserType().name() === "webkit" ? "Alt+Tab" : "Tab";
			const tabTo = async (target, what, limit = 60) => {
				for (let n = 0; n < limit; n += 1) {
					if (await focused(target)) return;
					await s.page.keyboard.press(tab);
				}
				assert.fail(`Tab never reached ${what}`);
			};
			const [kept, taken] = k.fields;
			const choice = (field, version) =>
				panel
					.getByRole("radiogroup", { name: `${field.label}: which version to keep` })
					.getByRole("radio", { name: new RegExp(`^${version}`) });
			await tabTo(button(panel, "Keep the saved version"), "Keep the saved version");
			await tabTo(choice(kept, "Saved version"), `${kept.label}: Saved version`, 2);
			await s.page.keyboard.press("Space");
			assert.equal(await choice(kept, "Saved version").isChecked(), true, `${kept.label}: Space did not choose`);
			await tabTo(choice(taken, "Saved version"), `${taken.label}: Saved version`, 2);
			await s.page.keyboard.press("ArrowDown");
			await choice(taken, "Your version").and(s.page.locator(":focus")).waitFor({ timeout: 5_000 });
			if (!(await choice(taken, "Your version").isChecked())) await s.page.keyboard.press("Space");
			assert.equal(await choice(taken, "Your version").isChecked(), true, `${taken.label}: the keys did not choose`);
			await tabTo(button(dialog, k.save), k.save);
			await s.shot(`conflict-${kind}-keyboard`);
			await s.page.keyboard.press("Enter");
			await dialog.waitFor({ state: "hidden", timeout: 30_000 });
			await settled(
				app,
				kind,
				record.id,
				{ [kept.label]: typed[FIRST][kept.label], [taken.label]: typed[SECOND][taken.label] },
				`the stored ${kind} is not the keyboard-picked save`,
			);
		},
	);
}

export const COLLISION_ROWS = [
	...Object.keys(KINDS).map(bothSaves),
	...Object.keys(KINDS).map(keepSaved),
	sameMoment("person", 5),
	byKeyboard("task"),
];
