import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
	createConversation,
	invokeRead,
	prepareProposal,
	READ_DOMAINS,
	submitTurn,
	type EvryActor,
} from "../../../../packages/evry/src/index.ts";
import type { ReadAdapter } from "../../../../packages/evry/src/catalog/types.ts";
import { claimDue } from "../../../../packages/domain/src/jobs/queue.ts";
import { sql } from "../../../../packages/db/node_modules/drizzle-orm/index.js";
import { nativePorts } from "../../evals/settings-ports.mts";
import { byName, goldenChurch, GRACE_AUSTIN, NETWORK, PLANT, teamId } from "../../evals/golden-church.mts";

const church = await goldenChurch();
after(church.close);
const { admin, db, actors } = church;
const CHICAGO = "America/Chicago";
const NEW_YORK = "America/New_York";
const PHOENIX = "America/Phoenix";
const WINTER = "2026-11-06T18:05:00.000Z";
const SUMMER = "2026-07-06T18:05:00.000Z";

const native = nativePorts();
const adapters = new Map<string, ReadAdapter<unknown>>(
	Object.values(READ_DOMAINS)
		.flat()
		.map((a) => [a.operation, a as ReadAdapter<unknown>]),
);
const read = (operation: string, input: unknown, who: EvryActor = actors.owner) =>
	invokeRead(db, who, adapters.get(operation)!, input, native);
const shown = async (operation: string, input: unknown, field: string, who?: EvryActor) =>
	(await read(operation, input, who)).rows.map((r) => r.fields[field]);
const row = async (operation: string, input: unknown, id: string) => {
	const found = (await read(operation, input)).rows.find((r) => r.id === id);
	assert.ok(found, `${operation} names ${id}`);
	return found.fields;
};
const zoned = async (zone: string, run: () => Promise<void>) => {
	await admin.execute(sql`UPDATE plant SET timezone=${zone} WHERE id=${PLANT}`);
	try {
		await run();
	} finally {
		await admin.execute(sql`UPDATE plant SET timezone=${CHICAGO} WHERE id=${PLANT}`);
	}
};
async function timedTask(title: string, date: string, time: string, zone = CHICAGO) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date,due_time,timezone,due_at,resolver_version)
		VALUES(${id},${PLANT},${title},'general','medium','not_started',${SUMMER},'timed',${date}::date,${time}::time,${zone},
			(${`${date}T${time}`}::timestamp AT TIME ZONE ${zone}),1)`);
	return id;
}
async function prepared(operation: string, input: unknown) {
	const who = actors.owner;
	const c = await createConversation(db, who, { requestKey: randomUUID() });
	await submitTurn(db, who, c.id, { requestKey: randomUUID(), text: "hold this turn" });
	const [claim] = await claimDue(db, ["assistant_turn"], 1, 240);
	assert.ok(claim);
	const lease = {
		turnId: claim.id,
		tenantId: claim.tenant_id,
		leaseOwner: claim.lease_owner,
		generation: claim.claim_generation,
	};
	const proposal = await prepareProposal(db, who, lease, c.id, { operation, input }, undefined, native);
	assert.ok(proposal, `${operation} is prepared`);
	return proposal;
}
async function review(operation: string, input: unknown) {
	const proposal = await prepared(operation, input);
	const saved = await admin.execute(sql`SELECT input FROM proposal WHERE id=${proposal.id}`);
	const changes = Object.fromEntries(proposal.review.changes.map((r) => [r.field, [r.before, r.after]]));
	return { changes, args: JSON.stringify(saved.rows[0]!.input) };
}

test("INV-evry-clock-text: a past event reads on the church plant's own date and clock, in winter and summer, in Central, Eastern and Arizona time", async () => {
	const alex = byName("Alex Rivera").id;
	const notes = { [WINTER]: randomUUID(), [SUMMER]: randomUUID() };
	for (const [at, id] of Object.entries(notes))
		await admin.execute(sql`INSERT INTO person_note(id,tenant_id,plant_id,person_id,author_id,body,occurred_at,recorded_at)
			VALUES(${id},${PLANT},${PLANT},${alex},${actors.owner.accountId},'Talked',${at},${at})`);
	const late = randomUUID();
	await admin.execute(sql`INSERT INTO person_note(id,tenant_id,plant_id,person_id,author_id,body,occurred_at,recorded_at)
		VALUES(${late},${PLANT},${PLANT},${alex},${actors.owner.accountId},'Late',${"2026-07-07T04:30:00.000Z"},${"2026-07-07T04:30:00.000Z"})`);
	for (const [zone, winter, summer, night, linked, venue] of [
		[CHICAGO, "2026-11-06 12:05 PM CT", "2026-07-06 1:05 PM CT", "2026-07-06 11:30 PM CT", "2026-09-01 10:00 AM CT"],
		[NEW_YORK, "2026-11-06 1:05 PM ET", "2026-07-06 2:05 PM ET", "2026-07-07 12:30 AM ET", "2026-09-01 11:00 AM ET"],
		[PHOENIX, "2026-11-06 11:05 AM MST", "2026-07-06 11:05 AM MST", "2026-07-06 9:30 PM MST", "2026-09-01 8:00 AM MST"],
	].map((c) => [...c, c[4]!]))
		await zoned(zone!, async () => {
			const history = await read("people.getActivities", { personId: alex, limit: 50 });
			const at = (id: string) => history.rows.find((r) => r.id === id)?.fields.occurredAt;
			assert.deepEqual([at(notes[WINTER]!), at(notes[SUMMER]!), at(late)], [winter, summer, night]);
			assert.ok((await shown("associations.getHistory", {}, "on")).includes(linked!));
			const venues = await read("venues.list", {});
			const places = await Promise.all(venues.rows.map((v) => shown("venues.history", { venueId: v.id }, "at")));
			assert.ok(places.flat().includes(venue!), JSON.stringify(places));
		});
});

test("INV-evry-clock-text: a ministry's history and past meetings, a contact and a scheduled email name the church plant's zone", async () => {
	await zoned(CHICAGO, async () => {
		for (const at of await shown("teams.history", { teamId: teamId("Hospitality") }, "at"))
			assert.match(String(at), /^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2} [AP]M CT$/);
		assert.ok((await shown("teams.listMeetings", { teamId: teamId("Core team") }, "time")).includes("7:00 PM CT"));
		assert.ok(
			(await shown("followups.listContactHistory", { personId: byName("Beth Johnson").id }, "occurredAt")).includes(
				"2026-11-05 3:30 PM CT",
			),
		);
		assert.ok(
			(await shown("communication.list", { state: "scheduled" }, "sendsAt")).includes("Fri, Nov 13, 2026, 9:00 AM CT"),
		);
	});
});

test("INV-evry-clock-text: a timed due date reads with the zone and a day-only due date stays a day", async () => {
	const timed = await timedTask("Meet the school principal", "2026-12-09", "15:00");
	const summer = await timedTask("Walk the field", "2026-07-09", "00:05", PHOENIX);
	const day = randomUUID();
	await admin.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date)
		VALUES(${day},${PLANT},'Buy chalk','general','medium','not_started',${SUMMER},'date_only','2026-12-09')`);
	const due = async (id: string) => (await row("tasks.get", { taskId: id }, id)).due;
	assert.deepEqual(
		[await due(timed), await due(summer), await due(day)],
		["2026-12-09 3:00 PM CT", "2026-07-09 12:05 AM MST", "2026-12-09"],
	);
});

test("INV-evry-clock-text: an organization's link invitation expires on that organization's clock, the church plant's on its own", async () => {
	await admin.execute(sql`UPDATE organization SET timezone=${NEW_YORK} WHERE id IN (${NETWORK},${GRACE_AUSTIN})`);
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,inviter_id,token_hash,state,created_at,revision)
		VALUES(${id},${PLANT},'plant_network','zones@example.test',${actors.owner.accountId},${id},'pending',${"2026-11-07T15:00:00.000Z"},1)`);
	await admin.execute(sql`INSERT INTO relationship_invitation(invitation_id,plant_id,organization_id,inviter_description,subject_revision)
		VALUES(${id},${PLANT},${NETWORK},'Hope Fellowship',1)`);
	const expiry = async (who: EvryActor) =>
		(await read("associations.listInvitations", {}, who)).rows.find((r) => r.id === id)?.fields.expiresAt;
	assert.equal(await expiry(actors.owner), "2026-12-07 9:00 AM CT");
	assert.equal(await expiry(actors.network), "2026-12-07 10:00 AM ET");
});

test("INV-evry-clock-text: a task review shows due times before and after with the zone and saves the same local due", async () => {
	const id = await timedTask("Call the landlord", "2026-12-09", "15:00");
	const other = await timedTask("Order signs", "2026-12-10", "09:30");
	const edit = await review("tasks.edit", { taskId: id, patch: { due: "2026-12-11T16:45" } });
	assert.deepEqual(edit.changes.due, ["2026-12-09 3:00 PM CT", "2026-12-11 4:45 PM CT"]);
	assert.match(edit.args, /"local":"2026-12-11T16:45:00"/);
	const day = await review("tasks.edit", { taskId: id, patch: { due: "2026-12-12" } });
	assert.deepEqual(day.changes.due, ["2026-12-09 3:00 PM CT", "2026-12-12"]);
	const all = await review("tasks.bulkReschedule", { taskIds: [id, other], due: "2026-12-14T08:00" });
	assert.deepEqual(all.changes["Call the landlord"], ["2026-12-09 3:00 PM CT", "2026-12-14 8:00 AM CT"]);
	assert.deepEqual(all.changes["Order signs"], ["2026-12-10 9:30 AM CT", "2026-12-14 8:00 AM CT"]);
});

test("INV-evry-clock-text: a contact review shows the time with the zone and saves that instant", async () => {
	const beth = byName("Beth Johnson").id;
	await zoned(NEW_YORK, async () => {
		const logged = await review("followups.recordOutcome", {
			personId: beth,
			outcome: "contacted",
			channel: "phone",
			occurred: "2026-11-06T14:30",
			completeTask: false,
		});
		assert.deepEqual(logged.changes.occurredAt, [null, "2026-11-06 2:30 PM ET"]);
		assert.match(logged.args, /2026-11-06T19:30:00\.000Z/);
	});
	const [entry] = (await read("followups.listContactHistory", { personId: beth })).rows;
	const corrected = await review("communication.correctContactLog", {
		outcomeId: entry!.id,
		outcome: "contacted",
		occurredAt: "2026-11-05T17:15",
		reason: "It was later that day",
	});
	assert.deepEqual(corrected.changes.occurredAt, ["2026-11-05 3:30 PM CT", "2026-11-05 5:15 PM CT"]);
	assert.match(corrected.args, /2026-11-05T(?:23:15:00|17:15)/);
});

test("INV-evry-clock-text: a team meeting review shows its time with the zone and saves the local time asked for", async () => {
	const made = await review("teams.scheduleMeeting", {
		teamId: teamId("Core team"),
		date: "2026-11-17",
		time: "19:00",
	});
	assert.deepEqual(made.changes.time, [null, "7:00 PM CT"]);
	assert.match(made.args, /"time":\s*"19:00"/);
});

test("INV-evry-clock-text: a time zone review shows every moved time on the new zone's clock and says so", async () => {
	const proposal = await prepared("plant.setTimezone", { timeZone: NEW_YORK });
	const [intro, ...lines] = proposal.review.notes ?? [];
	assert.equal(intro, "These upcoming times move, shown in the new time zone, Eastern time:");
	const moved = lines.filter((line) => line.includes("→"));
	assert.ok(moved.length > 0, JSON.stringify(proposal.review.notes));
	for (const line of moved) assert.match(line, /: \d{1,2}:\d{2} [AP]M ET → \d{1,2}:\d{2} [AP]M ET$/);
});
