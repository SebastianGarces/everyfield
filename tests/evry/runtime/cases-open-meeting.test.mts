import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { scriptedModel } from "../../../packages/evry-scripted/src/index.ts";
import { pageReferences } from "../../../apps/web/src/features/evry/conversation/model.ts";
import { caseWorld, proposes, sql, type CaseWorld, type Church, type Turn } from "./case-world.mts";

let w: CaseWorld;
before(async () => {
	w = await caseWorld("openmeeting");
});
after(() => w?.close());

const ASK = "add a walk-in, Luis, no last name";
const OPEN_MEETING = /The meeting reference is the meeting the user has open\./;

const meetingIds = async (c: Church) =>
	(await w.rows<{ id: string }>(sql`SELECT id FROM meeting WHERE plant_id=${c.P.id}`)).map((m) => m.id);
async function scheduled(c: Church, input: object) {
	const had = new Set(await meetingIds(c));
	await w.apply(c.A, "meetings.schedule", input);
	return (await meetingIds(c)).find((id) => !had.has(id))!;
}
const system = (t: Turn) => {
	const told = t.prompts
		.map((p) => (JSON.parse(p) as { role: string; content: unknown }[]).find((m) => m.role === "system")?.content)
		.find((content) => typeof content === "string" && content.startsWith("You are Evry"));
	assert.ok(typeof told === "string", "the turn's model call has Evry's instructions");
	return told;
};
const field = (t: Turn, name: string) => t.proposals[0]!.review.changes.find((c) => c.field === name)?.after;
const people = (c: Church) => w.count(sql`SELECT count(*)::int AS n FROM person WHERE plant_id=${c.P.id}`);
const guests = (meeting: string) =>
	w.rows(sql`SELECT person_id,rsvp,presence FROM participation WHERE meeting_id=${meeting} ORDER BY person_id`);
const luis = (c: Church) =>
	w.rows<{ id: string; last_name: string | null; email: string | null; phone: string | null; stage: string }>(
		sql`SELECT id,last_name,email,phone,stage FROM person WHERE plant_id=${c.P.id} AND display_name='Luis'`,
	);

test("INV-evry-open-meeting: with an upcoming meeting open, Evry is told that meeting, and its review adds Luis to the guest list, unrecorded, only after Approve", async () => {
	const c = await w.church();
	const meeting = await scheduled(c, {
		type: "vision_meeting",
		title: "QA vision meeting",
		date: "2026-10-20",
		time: "19:00",
		guestIds: [c.casey],
	});
	const asked = await w.ask(
		c.A,
		ASK,
		[proposes("meetings.createGuestContact", { meetingId: meeting, displayName: "Luis" })],
		{
			references: pageReferences(`/meetings/${meeting}`, true),
		},
	);
	const told = system(asked);
	assert.ok(
		told.includes(
			JSON.stringify({
				kind: "meeting",
				id: meeting,
				label: "QA vision meeting, Tue, Oct 20, 2026, 7:00 PM CT",
				started: false,
			}),
		),
		told.slice(-1500),
	);
	assert.match(told, OPEN_MEETING);

	const [card] = asked.proposals;
	assert.ok(card, JSON.stringify(asked.replies));
	assert.equal(card.review.refusal ?? null, null);
	assert.deepEqual(card.review.target, {
		kind: "meeting",
		id: meeting,
		label: "QA vision meeting",
		when: "Tue, Oct 20, 2026, 7:00 PM CT",
	});
	assert.deepEqual(
		card.review.changes.map((x) => [x.field, x.after]),
		[
			["newPerson", "Luis"],
			["stage", "prospect"],
			["attendance", "not recorded"],
			["possibleDuplicates", "None found in People"],
		],
	);
	const [peopleBefore, guestsBefore] = [await people(c), await guests(meeting)];
	assert.deepEqual(await luis(c), [], "People has no Luis before Approve");

	const { outcome } = await w.approve(c.A, card);
	assert.equal(outcome, "completed");
	const [row, ...more] = await luis(c);
	assert.ok(row);
	assert.deepEqual(more, []);
	assert.deepEqual([row.last_name, row.email, row.phone, row.stage], [null, null, null, "prospect"]);
	assert.equal(await people(c), peopleBefore + 1, "only Luis is added to People");
	assert.deepEqual(
		await guests(meeting),
		[...guestsBefore, { person_id: row.id, rsvp: "pending", presence: "absent" }].sort((a, b) =>
			String(a.person_id).localeCompare(String(b.person_id)),
		),
		"Luis is on the guest list with no attendance recorded, and no other guest changed",
	);
});

test("INV-evry-open-meeting-walk-in: with a past meeting open, Evry is told it has started, and the walk-in review names Luis with his duplicate hint and records him attended after Approve", async () => {
	const c = await w.church();
	const earlier = await c.person("Luis", { stage: "attendee" });
	const meeting = await scheduled(c, {
		type: "vision_meeting",
		title: "Vision night",
		date: "2026-10-06",
		time: "19:00",
	});
	const asked = await w.ask(
		c.A,
		ASK,
		[proposes("meetings.createWalkInContact", { meetingId: meeting, displayName: "Luis" })],
		{
			references: pageReferences(`/meetings/${meeting}`, true),
		},
	);
	assert.ok(
		system(asked).includes(
			JSON.stringify({
				kind: "meeting",
				id: meeting,
				label: "Vision night, Tue, Oct 6, 2026, 7:00 PM CT",
				started: true,
			}),
		),
	);
	const [card] = asked.proposals;
	assert.ok(card, JSON.stringify(asked.replies));
	assert.deepEqual(
		[
			card.review.target?.when,
			field(asked, "newPerson"),
			field(asked, "attendance"),
			field(asked, "possibleDuplicates"),
		],
		["Tue, Oct 6, 2026, 7:00 PM CT", "Luis", "attended (walk-in)", ["Luis (same name)"]],
	);
	assert.deepEqual(await guests(meeting), [], "the meeting is unchanged before Approve");
	assert.equal((await w.approve(c.A, card)).outcome, "completed");
	const walkIn = (await luis(c)).find((p) => p.id !== earlier);
	assert.ok(walkIn);
	assert.deepEqual([walkIn.last_name, walkIn.email, walkIn.phone, walkIn.stage], [null, null, null, "prospect"]);
	assert.deepEqual(await guests(meeting), [{ person_id: walkIn.id, rsvp: "pending", presence: "attended" }]);
});

test("INV-evry-open-meeting: the QA Owner's walk-in request follows the selected meeting even with another upcoming", async () => {
	const plant = await w.plant({ timezone: "America/Chicago" });
	const owner = await w.seated(plant, "owner");
	const c = await w.church({}, { plant, admin: owner });
	const night = { type: "vision_meeting", time: "18:30" };
	const held = await scheduled(c, { ...night, title: "Vision night 2", date: "2026-10-06" });
	const next = await scheduled(c, { ...night, title: "QA vision meeting", date: "2026-10-20" });
	for (const [id, attendance] of [
		[held, "attended (walk-in)"],
		[next, "not recorded"],
	] as const) {
		const asked = await w.ask(owner, ASK, [], {
			model: scriptedModel(),
			references: pageReferences(`/meetings/${id}`, true),
		});
		assert.deepEqual(
			asked.proposals.map((p) => p.review.target?.id),
			[id],
			asked.text,
		);
		assert.equal(field(asked, "attendance"), attendance);
	}
});

test("INV-evry-open-meeting-none: with no meeting open, another page open, or another church's meeting, Evry gets no meeting and no open-meeting rule", async () => {
	const c = await w.church();
	const other = await w.church();
	const theirs = await scheduled(other, { type: "vision_meeting", date: "2026-10-20", time: "19:00" });
	for (const references of [[], pageReferences("/people", true), pageReferences(`/meetings/${theirs}`, true)]) {
		const asked = await w.ask(c.A, ASK, [() => "Which meeting should I add Luis to?"], { references });
		const told = system(asked);
		assert.doesNotMatch(told, OPEN_MEETING);
		assert.doesNotMatch(told, /"kind":"meeting"/);
		assert.equal(asked.text, "Which meeting should I add Luis to?");
	}
});
