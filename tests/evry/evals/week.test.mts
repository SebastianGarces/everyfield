import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { cardView } from "../../../apps/web/src/features/evry/conversation/resultView.ts";
import { pinHostClock } from "./golden-church.mts";
import { recorder } from "./golden-harness.mts";
import { converse, id, PLANT, readAs, smallChurch } from "./small-church.mts";

type Case = {
	case_id: string;
	actor: "daniel";
	question: string;
	operation: string;
	require: string[];
	forbid: string[];
};
const { cases }: { cases: Case[] } = JSON.parse(readFileSync(new URL("week.cases.json", import.meta.url), "utf8"));
const recorded = recorder("week");
const pattern = (p: string) => {
	const [, body, flags] = /^\/(.*)\/([a-z]*)$/s.exec(p)!;
	return new RegExp(body!, flags);
};

const SUNDAY = new Date("2026-11-29T16:00:00Z");
pinHostClock(SUNDAY);
const JAMES = id(0xc3);
const LEO = id(0xc4);
const church = await smallChurch({
	name: "Harvest Point",
	timezone: "America/Chicago",
	clock: SUNDAY,
	people: [
		{ id: id(0xc1), name: "Daniel Reyes", city: "Austin", stage: "leader", linkedTo: "daniel" },
		{ id: id(0xc2), name: "Lena Park", city: "Austin", stage: "core_group", linkedTo: "lena" },
		{ id: JAMES, name: "James Okafor", city: "Austin", stage: "following_up" },
		{ id: LEO, name: "Leo Pratt", city: "Round Rock", stage: "prospect" },
		{ id: id(0xc5), name: "Mia Hall", city: "Austin", stage: "prospect" },
	],
	actors: { daniel: "owner", lena: "admin" },
});
after(async () => {
	recorded.save();
	await church.close();
});
const { daniel } = church.actors;
for (const [who, name] of [
	["daniel", "Daniel Reyes"],
	["lena", "Lena Park"],
] as const)
	await church.admin.execute(
		sql`UPDATE auth_user SET name=${name} WHERE id=(SELECT auth_user_id FROM account WHERE id=${church.accounts[who]})`,
	);

let n = 0x9000;
async function task(title: string, fields: { personId?: string; due?: string } = {}) {
	const taskId = id(++n);
	await church.admin
		.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,creator_id,created_at,due_kind,due_date,person_id)
		VALUES(${taskId},${PLANT},${title},${fields.personId ? "follow_up" : "general"},'medium','not_started',${church.accounts.daniel},
			'2026-11-20T15:00:00.000Z',${fields.due ? "date_only" : "undated"},${fields.due ?? null}::date,${fields.personId ?? null})`);
	await church.admin.execute(
		sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${PLANT},${taskId},${church.accounts.lena})`,
	);
	return taskId;
}
const OPEN = [
	"Book the school gym for launch Sunday",
	"Order welcome cards",
	"Draft the first-year budget",
	"Follow up with James Okafor",
	"Follow up with Leo Pratt",
];
await task(OPEN[0]!);
await task(OPEN[1]!);
await task(OPEN[2]!);
await task(OPEN[3]!, { personId: JAMES });
await task(OPEN[4]!, { personId: LEO });

const labels = (r: { rows: { label: string }[] }) => r.rows.map((row) => row.label).sort();

test("AC:MON-01 INV-task-windows: on a Sunday the Owner's task read lists the five open tasks Tasks › All shows, though none is due or his, and an empty filtered read says what matched none", async () => {
	const all = await readAs(church.db, daniel, "tasks.list", {});
	assert.deepEqual([all.status, all.total, labels(all)], ["available", 5, [...OPEN].sort()]);
	assert.ok(all.rows.every((r) => r.fields.owners === "Lena Park" && r.fields.yours === false));
	assert.equal(cardView("tasks.list", all, null).summary, "5 tasks");

	for (const [input, said] of [
		[{ mine: true }, "None assigned to you."],
		[{ due: "this_week" }, "None due in the next 7 days or overdue."],
	] as const) {
		const none = await readAs(church.db, daniel, "tasks.list", input);
		assert.deepEqual([none.status, none.total, none.rows], ["available", 0, []]);
		const card = cardView("tasks.list", none, null);
		assert.equal(card.summary, "0 tasks");
		assert.equal(card.facts[0], said);
		assert.doesNotMatch(JSON.stringify(card), /Not found|No task in this church matches/);
	}
});

test("AC:MON-01 INV-evry-week: asked what to focus on this week on a Sunday, the Owner's answer names the five open tasks and never says there are none", async () => {
	const model = recorded.model();
	const failures: string[] = [];
	for (const c of cases) {
		const { calls, answer } = await converse(model, church.db, church.actors[c.actor], c.question, SUNDAY);
		const lists = calls.filter((x) => x.operation === c.operation);
		if (!lists.length) failures.push(`${c.case_id}: called ${calls.map((x) => x.operation).join(", ") || "nothing"}`);
		for (const call of calls.filter((x) => x.error))
			failures.push(`${c.case_id}: ${call.operation} ${JSON.stringify(call.input)} was refused (${call.error})`);
		for (const r of c.require)
			if (!pattern(r).test(answer)) failures.push(`${c.case_id}: answer lacks ${r} in ${JSON.stringify(answer)}`);
		for (const f of c.forbid)
			if (pattern(f).test(answer)) failures.push(`${c.case_id}: answer matches ${f} in ${JSON.stringify(answer)}`);
	}
	assert.deepEqual(failures, []);
});

test("INV-task-windows: on a Sunday, due this week means the next 7 days or overdue, not today alone", async () => {
	const ids = [
		await task("Pay the deposit", { due: "2026-11-27" }),
		await task("Confirm the sound team", { due: "2026-11-29" }),
		await task("Print the programs", { due: "2026-12-05" }),
		await task("Plan the Christmas service", { due: "2026-12-06" }),
	];
	try {
		const week = await readAs(church.db, daniel, "tasks.list", { due: "this_week" });
		assert.deepEqual(labels(week), ["Confirm the sound team", "Pay the deposit", "Print the programs"]);
		assert.equal(week.total, 3);
	} finally {
		for (const taskId of ids) {
			await church.admin.execute(sql`DELETE FROM task_assignee WHERE task_id=${taskId}`);
			await church.admin.execute(sql`DELETE FROM task WHERE id=${taskId}`);
		}
	}
});
