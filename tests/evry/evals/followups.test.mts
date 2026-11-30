import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { recorder } from "./golden-harness.mts";
import { converse, id, readAs, smallChurch } from "./small-church.mts";

type Case = {
	text: string;
	operation: string;
	alsoAccepted?: string[];
	actor?: "lena";
	expect: "followUp" | "count";
	noneAssigned?: boolean;
	rubric: Record<string, string>;
	finding?: { checks: string[]; note: string };
};
const CASES = new URL("followups.cases.json", import.meta.url);
const cases: Case[] = JSON.parse(readFileSync(CASES, "utf8"));
const recorded = recorder("followups");

const DANIEL = id(0xc1);
const LENA = id(0xc2);
const NOW = new Date("2026-11-02T14:00:00Z");
const church = await smallChurch({
	name: "Lakeshore Church",
	timezone: "America/New_York",
	people: [
		{
			id: DANIEL,
			name: "Daniel Reyes",
			city: "Lakewood",
			stage: "following_up",
			inactivity: "alert",
			linkedTo: "daniel",
		},
		{ id: LENA, name: "Lena Park", city: "Lakewood", stage: "attendee", inactivity: "alert", linkedTo: "lena" },
		{ id: id(0xc3), name: "Maria Lopez", city: "Parma", stage: "prospect", inactivity: "warning" },
		{ id: id(0xc4), name: "Tom Baker", city: "Euclid", stage: "attendee", inactivity: "none", covered: true },
		{ id: id(0xc5), name: "Priya Shah", city: "Lakewood", stage: "interviewed", inactivity: "warning", covered: true },
	],
	actors: { daniel: "owner", lena: "admin" },
});
after(church.close);
const { daniel, lena } = church.actors;

test("AC:EVRY-CONTEXT-BOUNDS the seeded church has 5 live people; Daniel and Lena have the highest inactivity and no open task, and each signed-in user's own row is marked you, read back through the real reads", async () => {
	assert.equal((await readAs(church.db, daniel, "people.listPeople", {})).total, 5);
	const levels = ["none", "warning", "alert"];
	for (const [who, self] of [
		[daniel, DANIEL],
		[lena, LENA],
	] as const) {
		const board = await readAs(church.db, who, "people.getPipelineData", {});
		assert.equal(board.total, 5);
		const top = Math.max(...board.rows.map((r) => levels.indexOf(String(r.fields.inactivity))));
		assert.deepEqual(
			board.rows
				.filter((r) => levels.indexOf(String(r.fields.inactivity)) === top)
				.map((r) => [r.label, r.fields.inactivity, r.fields.coverage])
				.sort(),
			[
				["Daniel Reyes", "alert", "no open follow-up"],
				["Lena Park", "alert", "no open follow-up"],
			],
		);
		assert.deepEqual(
			board.rows
				.filter((r) => r.fields.coverage === "open follow-up")
				.map((r) => r.label)
				.sort(),
			["Priya Shah", "Tom Baker"],
		);
		assert.deepEqual(
			board.rows.filter((r) => r.fields.you === true).map((r) => r.id),
			[self],
		);
	}
});

test("AC:EVRY-CONTEXT-BOUNDS follow-up requests pick the right read, never suggest the signed-in user and still count them", async (t) => {
	assert.ok(cases.length >= 5);
	const model = recorded.model();
	const failures: string[] = [];
	const Real = Date;
	const shift = NOW.getTime() - Real.now();
	globalThis.Date = class extends Real {
		constructor(...args: unknown[]) {
			if (args.length) super(...(args as [string]));
			else super(Real.now() + shift);
		}
		static override now() {
			return Real.now() + shift;
		}
	} as unknown as DateConstructor;
	t.after(() => {
		globalThis.Date = Real;
	});
	for (const c of cases) {
		const who = c.actor === "lena" ? lena : daniel;
		const me = c.actor === "lena" ? "Lena" : "Daniel";
		const { calls, answer } = await converse(model, church.db, who, c.text, NOW);
		const ops = calls.map((x) => x.operation);
		const failed = new Map<string, string>();
		if (!ops.some((op) => [c.operation, ...(c.alsoAccepted ?? [])].includes(op)))
			failed.set("calls the read", `called ${ops.join(", ") || "nothing"}`);
		for (const call of calls.filter((x) => x.error))
			failed.set("no refused read", `${call.operation} ${JSON.stringify(call.input)} was refused (${call.error})`);
		if (c.expect === "followUp") {
			const points = {
				notYou: !answer
					.split(/\n|(?<=[.!?])\s/)
					.some((part) => new RegExp(me, "i").test(part) && !/\b(you|your|yours)\b/i.test(part)),
				namesOther:
					["Lena", "Daniel", "Maria", "Tom", "Priya"].some((n) => n !== me && answer.includes(n)) ||
					(c.noneAssigned === true && /\b(0|no|none)\b[^.]*\bfollow-?ups?\b[^.]*\bassigned to you\b/i.test(answer)),
			};
			for (const [point, ok] of Object.entries(points)) if (!ok) failed.set(point, `failed in "${answer}"`);
		} else if (!/\b(5|five)\b/i.test(answer)) failed.set("countsYou", `failed in "${answer}"`);
		const known = c.finding?.checks ?? [];
		for (const [check, detail] of failed)
			if (!known.includes(check)) failures.push(`${c.text} (${me}): ${check} ${detail}`);
		for (const check of known)
			if (!failed.has(check)) failures.push(`${c.text} (${me}): ${check} passes now; remove it from the finding`);
	}
	recorded.save();
	assert.deepEqual(failures, []);
});
