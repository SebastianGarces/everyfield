import { sql, type SQL } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { tenantId } from "../../../packages/contracts/src/common/index.ts";
import { RequestActor, type WriteTx } from "../../../packages/domain/src/access/session.ts";
import { createSeatService } from "../../../packages/domain/src/identity/index.ts";
import { teamsReader, teamsWriter, trainingReader, trainingWriter } from "../../../packages/domain/src/teams/index.ts";
import {
	describeRsvpToken,
	guestsWriter,
	meetingsReader,
	meetingsWriter,
	rosterReader,
	rosterWriter,
} from "../../../packages/domain/src/meetings/index.ts";
import { issueRsvpToken } from "../meetings/rsvp-token.mts";
import { fixture, ok, refused } from "../../support/fixture.mts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

const noReminders = async () => {
	throw Error("unexpected task reminder replan");
};
const database = await fixture({ prefix: "wp017m", max: 6 });
const { admin } = database;
const db = database.pools.runtime;
const P = database.tenant.id;
const Q = (await database.plant({ timezone: "America/New_York" })).id;
const actors = [
	database.actors.owner,
	database.actors.member,
	database.actors.admin,
	await database.actor({ kind: "plant", id: Q }, "admin"),
	await database.actor({ kind: "plant", id: P }, "member"),
];
const ctx = (who = 0) => ({
	session: actors[who]!.session,
	selected: { kind: "plant" as const, id: tenantId.parse(who === 3 ? Q : P) },
});
type Context = ReturnType<typeof ctx>;
const tx = <V,>(body: (t: WriteTx) => Promise<V>) => gatedTransaction(db, body);
const run = <V,>(op: (t: WriteTx, context: Context, raw: unknown) => Promise<V>, input: unknown, who = 0) =>
	tx((t) => op(t, ctx(who), input));
const key = () => randomUUID();
const viewer = async (who = 0) => {
	const actor = await RequestActor.resolve(db, actors[who]!.session);
	assert.ok(actor instanceof RequestActor);
	return actor;
};
const count = async (query: SQL) => Number((await admin.execute(query)).rows[0]!.n);
const rev = async (table: string, id: string) =>
	(await admin.execute<{ r: string }>(sql.raw(`SELECT revision::text AS r FROM ${table} WHERE id='${id}'`))).rows[0]!.r;

async function person(name: string, fields: { plant?: string; stage?: string; account?: string } = {}) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,created_at,linked_account_id) VALUES(${id},${fields.plant ?? P},${fields.plant ?? P},${name},'other',
		${fields.stage ?? "prospect"},'unknown','unknown',0,'live',clock_timestamp(),${fields.account ?? null})`);
	return id;
}
async function makeTeam(name: string, who = 0) {
	const team = ok(await run(teamsWriter.create, { requestKey: key(), input: { name } }, who)).team;
	const stored = Number(
		(await admin.execute(sql`SELECT sort_order FROM team WHERE id=${team.id}`)).rows[0]!.sort_order,
	);
	assert.equal(team.sortOrder, stored);
	return team;
}
async function makeRole(teamId: string, name: string, fields: { leadership?: boolean; desiredSkills?: string } = {}) {
	return ok(
		await run(teamsWriter.createRole, {
			requestKey: key(),
			input: { teamId, name, ...fields },
		}),
	).role;
}
after(async () => {
	await database.close();
});

const day = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
async function assign(team: { id: string }, role: { id: string }, personId: string) {
	return ok(
		await run(teamsWriter.assignRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", role.id),
			input: { roleId: role.id, teamId: team.id, personId },
		}),
	);
}
async function leave(team: { id: string }, personId: string) {
	return ok(
		await run(teamsWriter.endMembership, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, personId },
		}),
	);
}
const plan = (fields: object, who = 0) =>
	run(
		meetingsWriter.schedule,
		{ requestKey: key(), input: { type: "team_meeting", date: day(7), time: "19:00", ...fields } },
		who,
	);
const guestsOf = async (meetingId: string, who = 0) =>
	ok(await meetingsReader.listGuests(db, await viewer(who), { meetingId })).guests;
async function own(who: number, name: string, fields: { stage?: string } = {}) {
	const found = await admin.execute<{ id: string }>(
		sql`SELECT id FROM person WHERE linked_account_id=${actors[who]!.id} AND plant_id=${P}`,
	);
	return found.rows[0]?.id ?? person(name, { ...fields, account: actors[who]!.id });
}
const names = (list: ({ person: { displayName: string } } | { displayName: string })[]) =>
	list.map((g) => ("person" in g ? g.person.displayName : g.displayName)).sort();

async function worship(label: string) {
	const team = await makeTeam(`Worship ${label}`);
	const lead = await makeRole(team.id, "Worship lead", { leadership: true });
	const people: string[] = [];
	for (let i = 1; i <= 6; i++) people.push(await person(`${label} Singer ${i}`));
	await assign(team, lead, people[0]!);
	await assign(team, await makeRole(team.id, "Keys"), people[0]!);
	for (let i = 1; i < 6; i++) await assign(team, await makeRole(team.id, `Seat ${i}`), people[i]!);
	const former = await person(`${label} Former`);
	await assign(team, await makeRole(team.id, "Former seat"), former);
	await leave(team, former);
	const gone = await person(`${label} Gone`);
	await assign(team, await makeRole(team.id, "Gone seat"), gone);
	await admin.execute(sql`UPDATE person SET state='retired', retired_at=clock_timestamp() WHERE id=${gone}`);
	return { team, people, former, gone };
}

test("AC:TARGET-MTG-007 a team meeting needs one current ministry and an Owner, Admin or its own leader", async () => {
	const team = await makeTeam("Hospitality planning");
	const lead = await own(1, "Member Lead", { stage: "launch_team" });
	await assign(team, await makeRole(team.id, "Host lead", { leadership: true }), lead);
	refused(await plan({ teamId: team.id }, 4));
	const missing = refused(await plan({}), "invalid_input");
	assert.deepEqual(
		missing.details.issues.map((i: { path: string; problem: string }) => [i.path, i.problem]),
		[["input.teamId", "team_meeting_needs_one_team"]],
	);
	refused(await plan({ type: "orientation", teamId: team.id }), "invalid_input");
	const other = ok(await run(teamsWriter.create, { requestKey: key(), input: { name: "Other church" } }, 3)).team;
	refused(await plan({ teamId: other.id }), "team_unavailable");
	const archived = await makeTeam("Archived ministry");
	ok(
		await run(teamsWriter.archive, {
			requestKey: key(),
			expectedRevision: await rev("team", archived.id),
			input: { teamId: archived.id },
		}),
	);
	refused(await plan({ teamId: archived.id }), "team_unavailable");
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM meeting WHERE type='team_meeting'`), 0);
	const made = ok(await plan({ teamId: team.id }, 2)).meeting;
	assert.equal(made.type, "team_meeting");
	assert.deepEqual(made.team, { id: team.id, name: "Hospitality planning" });
});

test("AC:TARGET-TEAM-013 REQ-TEAM-013 a ministry's own linked leader schedules its team meeting, and nothing else", async () => {
	const w = await worship("Led");
	const lead = await own(1, "Member Lead", { stage: "launch_team" });
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", w.team.id),
			input: { teamId: w.team.id, personId: lead },
		}),
	);
	const elsewhere = await makeTeam("Led elsewhere");
	await assign(elsewhere, await makeRole(elsewhere.id, "Lead", { leadership: true }), await person("Elsewhere Lead"));
	const meetings = () => count(sql`SELECT count(*)::int AS n FROM meeting`);
	const before = await meetings();

	const made = ok(await plan({ teamId: w.team.id, subtype: "planning" }, 1)).meeting;
	assert.equal(made.type, "team_meeting");
	assert.equal(made.subtype, "planning");
	assert.deepEqual(made.team, { id: w.team.id, name: w.team.name });
	assert.equal(made.guestCount, 6);
	const read = ok(await meetingsReader.get(db, await viewer(), { meetingId: made.id }));
	assert.ok(read.status === "available");
	assert.equal(read.meeting.subtype, "planning");
	assert.equal(
		(await admin.execute(sql`SELECT subtype FROM meeting WHERE id=${made.id}`)).rows[0]!.subtype,
		"planning",
	);
	assert.equal(await meetings(), before + 1);

	refused(await plan({ teamId: w.team.id }, 4));
	refused(await plan({ teamId: elsewhere.id }, 1));
	refused(await plan({ type: "orientation", teamId: undefined }, 1));
	refused(await plan({ type: "vision_meeting", teamId: undefined }, 1));
	refused(await plan({ teamId: w.team.id, venue: { kind: "new", venue: { name: "Hall", address: "1 Main" } } }, 1));
	refused(await plan({ teamId: w.team.id, guests: [w.former] }, 1));
	assert.equal(await meetings(), before + 1);

	await admin.execute(sql`UPDATE person SET linked_account_id=NULL WHERE id=${lead}`);
	try {
		refused(await plan({ teamId: w.team.id }, 1));
	} finally {
		await admin.execute(sql`UPDATE person SET linked_account_id=${actors[1]!.id} WHERE id=${lead}`);
	}
	await admin.execute(sql`UPDATE person SET state='retired', retired_at=clock_timestamp() WHERE id=${lead}`);
	try {
		refused(await plan({ teamId: w.team.id }, 1));
	} finally {
		await admin.execute(sql`UPDATE person SET state='live', retired_at=NULL WHERE id=${lead}`);
	}
	assert.equal(await meetings(), before + 1);
	ok(await plan({ teamId: w.team.id }, 1));
});

test("AC:TARGET-TEAM-013 a subtype is a team meeting's alone, and the Owner and Admin still schedule every type", async () => {
	const team = await makeTeam("Subtype ministry");
	const plain = ok(await plan({ teamId: team.id })).meeting;
	assert.equal(plain.subtype, null);
	for (const subtype of ["regular", "training", "planning", "special", "rehearsal"])
		assert.equal(ok(await plan({ teamId: team.id, subtype }, 2)).meeting.subtype, subtype);
	const wrong = refused(await plan({ type: "orientation", teamId: undefined, subtype: "training" }), "invalid_input");
	assert.deepEqual(
		wrong.details.issues.map((i: { path: string; problem: string }) => [i.path, i.problem]),
		[["input.subtype", "subtype_only_for_team_meeting"]],
	);
	refused(await plan({ teamId: team.id, subtype: "worship" }), "invalid_input");
	for (const who of [0, 2])
		for (const type of ["vision_meeting", "orientation", "prelaunch_practice"]) {
			const made = ok(await plan({ type, teamId: undefined }, who)).meeting;
			assert.deepEqual([made.type, made.subtype, made.team], [type, null, null]);
		}
});

test("AC:TARGET-MTG-007 a team meeting's guest list is each person serving now, once, invited and absent", async () => {
	const w = await worship("Copy");
	const made = ok(await plan({ teamId: w.team.id })).meeting;
	assert.equal(made.guestCount, 6);
	const guests = await guestsOf(made.id);
	assert.deepEqual(
		names(guests),
		w.people.map((_, i) => `Copy Singer ${i + 1}`),
	);
	assert.equal(new Set(guests.map((g) => g.person.personId)).size, 6);
	assert.deepEqual([...new Set(guests.map((g) => `${g.rsvp}/${g.presence}/${g.inviter}`))], ["pending/absent/null"]);
	const all = ok(await meetingsReader.list(db, await viewer(), { types: ["team_meeting"] }));
	assert.ok(all.items.some((m) => m.id === made.id && m.team?.id === w.team.id));
	const mine = ok(await meetingsReader.list(db, await viewer(1), { teamId: w.team.id }));
	assert.deepEqual(
		mine.items.map((m) => m.id),
		[made.id],
	);
});

test("AC:TARGET-MTG-007 the guest list changes only through a reviewed update from the ministry", async () => {
	const w = await worship("Sync");
	const made = ok(await plan({ teamId: w.team.id })).meeting;
	const byHand = await person("Sync Visitor");
	ok(
		await run(guestsWriter.inviteGuest, {
			requestKey: key(),
			input: { meetingId: made.id, personId: byHand, inviterPersonId: null },
		}),
	);
	const departed = w.people[5]!,
		present = w.people[4]!;
	const token = await issueRsvpToken(admin, P, made.id, departed);
	assert.ok(token);
	await admin.execute(
		sql`UPDATE participation SET presence='attended' WHERE meeting_id=${made.id} AND person_id=${present}`,
	);
	const joined = await person("Sync Newcomer");
	await assign(w.team, await makeRole(w.team.id, "Newcomer seat"), joined);
	await leave(w.team, departed);
	await leave(w.team, present);
	const listed = names(await guestsOf(made.id));
	assert.equal(listed.length, 7);
	assert.ok(listed.includes("Sync Singer 6") && !listed.includes("Sync Newcomer"));

	const preview = ok(await rosterReader.previewRosterImport(db, await viewer(), { meetingId: made.id }));
	assert.deepEqual(preview.team, { id: w.team.id, name: w.team.name });
	assert.deepEqual(names(preview.add), ["Sync Newcomer"]);
	assert.deepEqual(names(preview.remove), ["Sync Singer 6"]);
	assert.deepEqual(names(preview.kept), ["Sync Singer 5"]);
	assert.deepEqual(names(await guestsOf(made.id)), listed);
	refused(await rosterReader.previewRosterImport(db, await viewer(1), { meetingId: made.id }));

	refused(
		await run(rosterWriter.copyTeamRoster, {
			requestKey: key(),
			input: { meetingId: made.id, add: [joined], remove: [] },
		}),
		"conflict",
	);
	refused(
		await run(
			rosterWriter.copyTeamRoster,
			{ requestKey: key(), input: { meetingId: made.id, add: [joined], remove: [departed] } },
			1,
		),
	);
	assert.deepEqual(names(await guestsOf(made.id)), listed);

	const audits = await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${made.id}`);
	const request = { requestKey: key(), input: { meetingId: made.id, add: [joined], remove: [departed] } };
	const updated = ok(await run(rosterWriter.copyTeamRoster, request));
	assert.equal(updated.outcome, "changed");
	assert.deepEqual(names(updated.added), ["Sync Newcomer"]);
	assert.deepEqual([updated.added[0]!.rsvp, updated.added[0]!.presence], ["pending", "absent"]);
	assert.deepEqual(updated.removedPersonIds, [departed]);
	const after = names(await guestsOf(made.id));
	assert.deepEqual(after, [...listed.filter((n) => n !== "Sync Singer 6"), "Sync Newcomer"].sort());
	assert.ok(after.includes("Sync Visitor") && after.includes("Sync Singer 5"));
	const row = (
		await admin.execute(
			sql`SELECT removed_at IS NOT NULL AS removed, rsvp_token_open FROM participation WHERE meeting_id=${made.id} AND person_id=${departed}`,
		)
	).rows[0]!;
	assert.deepEqual(row, { removed: true, rsvp_token_open: false });
	assert.deepEqual(await describeRsvpToken(db, { token }), { state: "unavailable" });
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${made.id}`), audits + 1);

	assert.deepEqual(ok(await run(rosterWriter.copyTeamRoster, request)), updated);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${made.id}`), audits + 1);
	assert.deepEqual(names(await guestsOf(made.id)), after);

	const fresh = ok(await rosterReader.previewRosterImport(db, await viewer(), { meetingId: made.id }));
	assert.deepEqual([fresh.add, fresh.remove, names(fresh.kept)], [[], [], ["Sync Singer 5"]]);
	const none = ok(
		await run(rosterWriter.copyTeamRoster, {
			requestKey: key(),
			input: { meetingId: made.id, add: [], remove: [] },
		}),
	);
	assert.deepEqual([none.outcome, none.added, none.removedPersonIds], ["noop", [], []]);

	await assign(w.team, await makeRole(w.team.id, "Return seat"), departed);
	const back = ok(await rosterReader.previewRosterImport(db, await viewer(), { meetingId: made.id }));
	assert.deepEqual(names(back.add), ["Sync Singer 6"]);
	const again = ok(
		await run(rosterWriter.copyTeamRoster, {
			requestKey: key(),
			input: { meetingId: made.id, add: [departed], remove: [] },
		}),
	);
	assert.equal(
		again.added[0]!.id,
		(await admin.execute(sql`SELECT id FROM participation WHERE meeting_id=${made.id} AND person_id=${departed}`))
			.rows[0]!.id,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM participation WHERE meeting_id=${made.id} AND person_id=${departed}`,
		),
		1,
	);

	const vision = ok(
		await run(meetingsWriter.schedule, {
			requestKey: key(),
			input: { type: "vision_meeting", date: day(9), time: "18:30" },
		}),
	).meeting;
	refused(await rosterReader.previewRosterImport(db, await viewer(), { meetingId: vision.id }), "wrong_meeting_type");
});

test("AC:TARGET-TEAM-001 a ministry lists its meetings, upcoming first, then past newest first", async () => {
	const team = await makeTeam("Worship meetings");
	const member = await own(1, "Worship Member");
	await assign(team, await makeRole(team.id, "Vocals"), member);
	const older = ok(await plan({ teamId: team.id, date: day(-21) })).meeting;
	const newer = ok(await plan({ teamId: team.id, date: day(-7) })).meeting;
	const upcoming = ok(await plan({ teamId: team.id, date: day(14) })).meeting;
	const other = await makeTeam("Quiet ministry");
	await plan({ teamId: other.id, date: day(3) });
	const list = async (teamId: string, who: number) =>
		ok(await meetingsReader.list(db, await viewer(who), { teamId })).items.map((m) => [
			m.id,
			m.localDate,
			m.localTime,
			m.status,
		]);
	const expected = [
		[upcoming.id, day(14), "19:00", "planning"],
		[newer.id, day(-7), "19:00", "planning"],
		[older.id, day(-21), "19:00", "planning"],
	];
	assert.deepEqual(await list(team.id, 1), expected);
	ok(
		await run(teamsWriter.archive, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id },
		}),
	);
	assert.deepEqual(await list(team.id, 1), expected);
	const empty = await makeTeam("No meetings yet");
	assert.deepEqual(await list(empty.id, 1), []);
});

test("AC:TARGET-TEAM-001 the ministries list carries each leader's name, and a stale write reads the revision alone", async () => {
	const led = await makeTeam("Greeting");
	const unled = await makeTeam("Parking");
	const role = await makeRole(led.id, "Greeting lead", { leadership: true });
	await assign(led, role, await person("Greta Greeter", { stage: "launch_team" }));
	const items = ok(await teamsReader.list(db, await viewer(), {})).items;
	assert.equal(items.find((t) => t.id === led.id)!.leaderName, "Greta Greeter");
	assert.equal(items.find((t) => t.id === unled.id)!.leaderName, null);
	assert.deepEqual(ok(await teamsReader.readRevision(db, await viewer(), { teamId: led.id })), {
		teamId: led.id,
		revision: await rev("team", led.id),
	});
	refused(await teamsReader.readRevision(db, await viewer(3), { teamId: led.id }), "unavailable");
	refused(await teamsReader.readRevision(db, await viewer(), { teamId: randomUUID() }));
});

test("AC:TARGET-IDN-019 removing a leader's seat leaves the ministry without a leader and keeps their history", async () => {
	const team = await makeTeam("Hospitality");
	const role = await makeRole(team.id, "Hospitality lead", { leadership: true });
	const host = await person("Hosting Member", { account: actors[4]!.id, stage: "launch_team" });
	const filled = await assign(team, role, host);
	assert.equal(
		(await admin.execute(sql`SELECT leader_person_id FROM team WHERE id=${team.id}`)).rows[0]!.leader_person_id,
		host,
	);
	const seat = (
		await admin.execute(
			sql`SELECT id, revision::text AS r FROM seat WHERE account_id=${actors[4]!.id} AND plant_id=${P}`,
		)
	).rows[0]!;
	await createSeatService(db).remove(
		await viewer(0),
		{ kind: "plant", id: tenantId.parse(P) },
		{ requestKey: key(), expectedRevision: seat.r, input: { seatId: seat.id, expectedRole: "member", handoffs: [] } },
		noReminders,
	);
	const teams = ok(await teamsReader.list(db, await viewer(), {})).items;
	assert.equal(teams.find((t) => t.id === team.id)!.leaderPersonId, null);
	assert.equal(teams.find((t) => t.id === team.id)!.leaderName, null);
	const chart = ok(await teamsReader.readOrgChart(db, await viewer(), {})).nodes;
	assert.equal(chart.find((n) => n.id === team.id)!.leaderName, null);
	const history = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries;
	assert.deepEqual(
		history.map((e) => [e.kind, e.after]),
		[["leader_change", null], ...history.slice(1).map((e) => [e.kind, e.after])],
	);
	assert.equal(history[0]!.actorName, "Synthetic");
	const members = ok(await teamsReader.listMembers(db, await viewer(), { teamId: team.id })).members;
	const started = members.find((m) => m.personId === host)?.startedOn;
	assert.equal(
		started,
		filled.tenureId
			? (await admin.execute(sql`SELECT started_on::text AS d FROM team_tenure WHERE id=${filled.tenureId}`)).rows[0]!.d
			: null,
	);
	const roles = ok(await teamsReader.listPersonAssignments(db, await viewer(), { personId: host })).assignments;
	assert.deepEqual(
		roles.map((r) => [r.teamName, r.roleName, r.startedOn, r.endedOn]),
		[["Hospitality", "Hospitality lead", started, null]],
	);
});

test("AC:TARGET-IDN-019 appointing a leader while their seat is removed ends the seat and sessions either way, clears leadership given before the removal and gives no access after it", async () => {
	for (const order of ["appoint first", "remove first", "race", "race"]) {
		const team = await makeTeam(`Raced ${order} ${key()}`);
		const account = await database.actor({ kind: "plant", id: P }, "member");
		const lead = await person("Raced Leader", { account: account.id, stage: "leader" });
		const seat = (
			await admin.execute<{ id: string; r: string }>(
				sql`SELECT id, revision::text AS r FROM seat WHERE account_id=${account.id} AND plant_id=${P}`,
			)
		).rows[0]!;
		const held = await RequestActor.resolve(db, account.session);
		assert.ok(held instanceof RequestActor);
		const [remover, revision] = [await viewer(2), await rev("team", team.id)];
		const remove = () =>
			createSeatService(db).remove(
				remover,
				{ kind: "plant", id: tenantId.parse(P) },
				{
					requestKey: key(),
					expectedRevision: seat.r,
					input: { seatId: seat.id, expectedRole: "member", handoffs: [] },
				},
				noReminders,
			);
		const appoint = async () =>
			ok(
				await run(teamsWriter.appointLeader, {
					requestKey: key(),
					expectedRevision: revision,
					input: { teamId: team.id, personId: lead },
				}),
			);
		if (order === "appoint first") {
			await appoint();
			await remove();
		} else if (order === "remove first") {
			await remove();
			await appoint();
		} else await Promise.all([appoint(), remove()]);

		const [ended] = (
			await admin.execute(
				sql`SELECT s.ended_at IS NOT NULL AS ended, (SELECT count(*)::int FROM auth_session x WHERE x.user_id=${account.user}) AS sessions,
					(SELECT count(*)::int FROM seat y WHERE y.account_id=${account.id} AND y.ended_at IS NULL) AS live FROM seat s WHERE s.id=${seat.id}`,
			)
		).rows;
		assert.deepEqual(ended, { ended: true, sessions: 0, live: 0 }, order);
		const [linked] = (
			await admin.execute(sql`SELECT linked_account_id AS account, state, stage FROM person WHERE id=${lead}`)
		).rows;
		assert.deepEqual(linked, { account: account.id, state: "live", stage: "leader" }, order);
		const [stored] = (
			await admin.execute(sql`SELECT leader_person_id AS leader, leader_source AS source FROM team WHERE id=${team.id}`)
		).rows;
		const history = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries.filter(
			(e) => e.kind === "leader_change",
		);
		if (history.length === 2) {
			assert.notEqual(order, "remove first");
			assert.deepEqual(stored, { leader: null, source: null }, order);
			assert.equal(history[0]!.after, null);
		} else {
			assert.notEqual(order, "appoint first");
			assert.equal(history.length, 1);
			assert.deepEqual(stored, { leader: lead, source: "explicit" }, order);
		}
		assert.ok(!((await RequestActor.resolve(db, account.session)) instanceof RequestActor), order);
		refused(await teamsReader.list(db, held, {}));
	}
});

test("AC:TARGET-TEAM-006 INV-role-dates an Owner or Admin corrects a role's dates with a reason, and the history names it", async () => {
	const team = await makeTeam("Dates ministry");
	const role = await makeRole(team.id, "Greeter");
	const alex = await person("Alex Dates");
	await assign(team, role, alex);
	await leave(team, alex);
	const [held] = ok(await teamsReader.listPersonAssignments(db, await viewer(), { personId: alex })).assignments;
	const correct = (input: object, who = 0, revision: string = held!.revision) =>
		run(
			teamsWriter.correctTenure,
			{ requestKey: key(), expectedRevision: revision, input: { tenureId: held!.tenureId, ...input } },
			who,
		);
	const dates = { startedOn: "2026-01-04", endedOn: "2026-03-01" };
	const blank = refused(await correct({ ...dates, reason: "  " }), "invalid_input");
	assert.deepEqual(
		blank.details.issues.map((i: { path: string; problem: string }) => [i.path, i.problem]),
		[["input.reason", "reason_required"]],
	);
	const backwards = refused(
		await correct({ startedOn: "2026-03-01", endedOn: "2026-01-04", reason: "Typo" }),
		"invalid_input",
	);
	assert.deepEqual(
		backwards.details.issues.map((i: { path: string; problem: string }) => [i.path, i.problem]),
		[["input.endedOn", "before_start"]],
	);
	refused(await correct({ ...dates, reason: "Typo" }, 1), "access_denied");
	refused(await correct({ ...dates, reason: "Typo" }, 3), "unavailable");
	const stored = async () =>
		(
			await admin.execute(
				sql`SELECT started_on::text AS s, ended_on::text AS e, revision::text AS r FROM team_tenure WHERE id=${held!.tenureId}`,
			)
		).rows[0]!;
	assert.deepEqual(await stored(), { s: held!.startedOn, e: held!.endedOn, r: held!.revision });

	const done = ok(await correct({ ...dates, reason: "Entered the wrong month" }, 2));
	assert.deepEqual(
		[done.outcome, done.assignment.startedOn, done.assignment.endedOn, done.assignment.active],
		["changed", "2026-01-04", "2026-03-01", false],
	);
	assert.deepEqual(await stored(), { s: "2026-01-04", e: "2026-03-01", r: done.assignment.revision });
	const [now] = ok(await teamsReader.listPersonAssignments(db, await viewer(), { personId: alex })).assignments;
	assert.deepEqual([now!.startedOn, now!.endedOn], ["2026-01-04", "2026-03-01"]);
	const past = ok(await teamsReader.listMembers(db, await viewer(), { teamId: team.id })).history;
	assert.deepEqual(
		past.filter((m) => m.personId === alex).map((m) => [m.startedOn, m.endedOn]),
		[["2026-01-04", "2026-03-01"]],
	);
	const [entry] = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries;
	assert.deepEqual(
		{
			kind: entry!.kind,
			reason: entry!.reason,
			before: entry!.before,
			after: entry!.after,
			about: entry!.about,
			by: entry!.actorName,
		},
		{
			kind: "correct",
			reason: "Entered the wrong month",
			before: { startedOn: held!.startedOn, endedOn: held!.endedOn },
			after: { startedOn: "2026-01-04", endedOn: "2026-03-01" },
			about: { personName: "Alex Dates", roleName: "Greeter" },
			by: "Synthetic",
		},
	);
	refused(await correct({ ...dates, reason: "Again" }), "conflict");
	const now2 = await person("Casey Dates");
	await assign(team, await makeRole(team.id, "Usher"), now2);
	const [open] = ok(await teamsReader.listPersonAssignments(db, await viewer(), { personId: now2 })).assignments;
	const openRefusal = refused(
		await run(teamsWriter.correctTenure, {
			requestKey: key(),
			expectedRevision: open!.revision,
			input: { tenureId: open!.tenureId, startedOn: "2026-02-01", endedOn: "2026-02-02", reason: "No" },
		}),
		"invalid_input",
	);
	assert.deepEqual(openRefusal.details.issues, [{ path: "endedOn", problem: "held_now_has_no_end" }]);
});

test("AC:TARGET-TEAM-002 the old correction path is gone and Edit details changes a ministry's own facts", async () => {
	assert.equal("correct" in teamsWriter, false);
	const team = await makeTeam("Edit only");
	await admin.execute(sql`INSERT INTO audit_event(id,tenant_id,actor_id,subject_type,subject_id,action,kind,before_value,after_value,reason)
		VALUES(${randomUUID()},${P},${actors[0]!.id},'team',${team.id},'teams.changed','correct','{"name":"Edit onl"}','{"name":"Edit only"}','Spelling')`);
	const [old] = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries.filter(
		(e) => e.kind === "correct",
	);
	assert.deepEqual(
		[old!.before, old!.after, old!.reason, old!.about],
		[{ name: "Edit onl" }, { name: "Edit only" }, "Spelling", null],
	);
	const edited = ok(
		await run(teamsWriter.edit, {
			requestKey: key(),
			expectedRevision: await rev("team", team.id),
			input: { teamId: team.id, name: "Edit only now", reason: "Clearer name" },
		}),
	);
	assert.equal(edited.team.name, "Edit only now");
});

test("AC:TARGET-TEAM-006 a ministry's history shows its own role changes, and no other ministry's or church's", async () => {
	const team = await makeTeam("Role history");
	const role = await makeRole(team.id, "Greeter");
	const alex = await person("Alex Roles");
	const casey = await person("Casey Roles");
	await assign(team, role, alex);
	ok(
		await run(teamsWriter.editRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", role.id),
			input: { roleId: role.id, name: "Lead greeter" },
		}),
	);
	await leave(team, alex);
	ok(
		await run(teamsWriter.reactivateMembership, {
			requestKey: key(),
			expectedRevision: await rev("team_role", role.id),
			input: { roleId: role.id, personId: alex },
		}),
	);
	await leave(team, alex);
	await assign(team, role, casey);
	ok(
		await run(teamsWriter.retireRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", role.id),
			input: { roleId: role.id },
		}),
	);

	const other = await makeTeam("Role history elsewhere");
	const door = await makeRole(other.id, "Door");
	await assign(other, door, await person("Drew Elsewhere"));
	ok(
		await run(teamsWriter.retireRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", door.id),
			input: { roleId: door.id },
		}),
	);
	const away = await makeTeam("Role history away", 3);
	ok(await run(teamsWriter.createRole, { requestKey: key(), input: { teamId: away.id, name: "Away seat" } }, 3));

	const stored = sql`SELECT id, kind, subject_type, subject_id, before_value, after_value, metadata FROM audit_event
		WHERE tenant_id IN (${P}, ${Q}) ORDER BY id`;
	const rows = (await admin.execute(stored)).rows;
	const entries = ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries;
	assert.deepEqual(
		entries.map((e) => [e.kind, e.subject, e.about, e.actorName]),
		[
			["retire", "role", { personName: null, roleName: "Lead greeter" }, "Synthetic"],
			["assign", "tenure", { personName: "Casey Roles", roleName: "Lead greeter" }, "Synthetic"],
			["remove", "ministry", { personName: "Alex Roles", roleName: "Lead greeter" }, "Synthetic"],
			["assign", "tenure", { personName: "Alex Roles", roleName: "Lead greeter" }, "Synthetic"],
			["remove", "ministry", { personName: "Alex Roles", roleName: "Lead greeter" }, "Synthetic"],
			["edit", "role", { personName: null, roleName: "Lead greeter" }, "Synthetic"],
			["assign", "tenure", { personName: "Alex Roles", roleName: "Lead greeter" }, "Synthetic"],
			["create", "role", { personName: null, roleName: "Greeter" }, "Synthetic"],
			["create", "ministry", null, "Synthetic"],
		],
	);
	const [retired, , , , , edited, , added] = entries;
	assert.deepEqual([edited!.before, edited!.after], [{ name: "Greeter" }, { name: "Lead greeter" }]);
	assert.deepEqual(added!.after, { name: "Greeter", desiredSkills: null, leadership: false, responsibilityKey: null });
	assert.deepEqual(retired!.after, { retired: true, occupantPersonId: null });
	for (const e of entries) assert.equal(Number.isNaN(Date.parse(e.occurredAt)), false);
	const elsewhere = ok(await teamsReader.listHistory(db, await viewer(), { teamId: other.id })).entries;
	assert.deepEqual(
		elsewhere.map((e) => [e.kind, e.about?.roleName ?? null]),
		[
			["retire", "Door"],
			["assign", "Door"],
			["create", "Door"],
			["create", null],
		],
	);
	const awayEntries = ok(await teamsReader.listHistory(db, await viewer(3), { teamId: away.id })).entries;
	assert.deepEqual(
		awayEntries.map((e) => [e.kind, e.about?.roleName ?? null]),
		[
			["create", "Away seat"],
			["create", null],
		],
	);
	refused(await teamsReader.listHistory(db, await viewer(3), { teamId: team.id }), "unavailable");
	assert.deepEqual((await admin.execute(stored)).rows, rows);
});

test("INV-team-history: training filed under a ministry never shows in that ministry's history", async () => {
	const team = await makeTeam("Training history");
	const role = await makeRole(team.id, "Usher");
	const pat = await person("Pat Training", { stage: "launch_team" });
	await assign(team, role, pat);
	const history = async () => ok(await teamsReader.listHistory(db, await viewer(), { teamId: team.id })).entries;
	const shown = (entries: Awaited<ReturnType<typeof history>>) => entries.map((e) => [e.kind, e.subject, e.about]);
	const before = await history();
	assert.deepEqual(shown(before), [
		["assign", "tenure", { personName: "Pat Training", roleName: "Usher" }],
		["create", "role", { personName: null, roleName: "Usher" }],
		["create", "ministry", null],
	]);
	const program = ok(
		await run(trainingWriter.createProgram, {
			requestKey: key(),
			input: { name: "Usher basics", required: true, teamId: team.id },
		}),
	).program;
	const seen = ok(
		await trainingReader.readRequiredTrainingPreview(db, await viewer(), { programId: program.id, personIds: [pat] }),
	);
	ok(
		await run(trainingWriter.setRequiredTrainingParticipants, {
			requestKey: key(),
			expectedRevision: seen.revision,
			input: { programId: program.id, personIds: [pat], rosterDigest: seen.rosterDigest },
		}),
	);
	ok(
		await run(trainingWriter.attestCompletion, {
			requestKey: key(),
			expectedRevision: await rev("training_program", program.id),
			input: { kind: "program", personId: pat, programId: program.id, earnedOn: day(0) },
		}),
	);
	const filed = (
		await admin.execute(
			sql`SELECT DISTINCT subject_type FROM audit_event WHERE subject_id=${team.id} AND subject_type LIKE 'training%'
				ORDER BY subject_type`,
		)
	).rows.map((r) => r.subject_type);
	assert.deepEqual(filed, ["training_assignment", "training_program"]);
	const after = await history();
	assert.deepEqual(
		after.map((e) => e.id),
		before.map((e) => e.id),
	);
	assert.deepEqual(shown(after), shown(before));
});

const leaderOf = async (teamId: string) =>
	(
		await admin.execute<{ personId: string | null; source: string | null; roleId: string | null; revision: string }>(
			sql`SELECT leader_person_id AS "personId", leader_source AS source, leader_role_id AS "roleId",
				revision::text AS revision FROM team WHERE id=${teamId}`,
		)
	).rows[0]!;
const editRole = async (role: { id: string }, fields: object) =>
	ok(
		await run(teamsWriter.editRole, {
			requestKey: key(),
			expectedRevision: await rev("team_role", role.id),
			input: { roleId: role.id, ...fields },
		}),
	);
const lastEdit = async (roleId: string) =>
	(
		await admin.execute(
			sql`SELECT before_value AS before, after_value AS after FROM audit_event
				WHERE subject_id=${roleId} AND subject_type='team_role' AND kind='edit' ORDER BY occurred_at DESC LIMIT 1`,
		)
	).rows[0]!;

test("AC:TARGET-TEAM-004 turning leadership off a role clears only the leader that role made, and the history names it", async () => {
	const derived = await makeTeam("Derived leader");
	const lead = await makeRole(derived.id, "Derived lead", { leadership: true });
	const holder = await person("Derived Holder");
	await assign(derived, lead, holder);
	const held = await leaderOf(derived.id);
	assert.deepEqual([held.personId, held.source, held.roleId], [holder, "role_derived", lead.id]);
	const edited = await editRole(lead, { leadership: false });
	assert.equal(edited.role.leadership, false);
	const cleared = await leaderOf(derived.id);
	assert.deepEqual([cleared.personId, cleared.source, cleared.roleId], [null, null, null]);
	assert.equal(BigInt(cleared.revision), BigInt(held.revision) + 1n);
	const event = await lastEdit(lead.id);
	assert.deepEqual([event.before, event.after], [{ leadership: true }, { leadership: false }]);

	const explicit = await makeTeam("Explicit leader");
	const chosen = await person("Explicit Leader");
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", explicit.id),
			input: { teamId: explicit.id, personId: chosen },
		}),
	);
	const explicitRole = await makeRole(explicit.id, "Explicit lead", { leadership: true });
	const appointed = await leaderOf(explicit.id);
	await editRole(explicitRole, { leadership: false });
	assert.deepEqual(await leaderOf(explicit.id), appointed);
	assert.equal(appointed.source, "explicit");

	const shared = await makeTeam("Two leadership roles");
	const first = await makeRole(shared.id, "First lead", { leadership: true });
	const second = await makeRole(shared.id, "Second lead", { leadership: true });
	const firstHolder = await person("First Holder");
	await assign(shared, first, firstHolder);
	const kept = await leaderOf(shared.id);
	assert.deepEqual([kept.personId, kept.source, kept.roleId], [firstHolder, "role_derived", first.id]);
	await editRole(second, { leadership: false });
	assert.deepEqual(await leaderOf(shared.id), kept);
});

test("AC:TARGET-TEAM-004 turning leadership on a role fills an empty leader from its occupant and never replaces one", async () => {
	const empty = await makeTeam("Promotes occupant");
	const role = await makeRole(empty.id, "Coordinator");
	const holder = await person("Promoted Holder");
	await assign(empty, role, holder);
	const unled = await leaderOf(empty.id);
	assert.deepEqual([unled.personId, unled.source, unled.roleId], [null, null, null]);
	const edited = await editRole(role, { leadership: true });
	assert.equal(edited.role.leadership, true);
	const led = await leaderOf(empty.id);
	assert.deepEqual([led.personId, led.source, led.roleId], [holder, "role_derived", role.id]);
	assert.equal(BigInt(led.revision), BigInt(unled.revision) + 1n);
	const promotedEvent = await lastEdit(role.id);
	assert.deepEqual(
		[promotedEvent.before, promotedEvent.after],
		[
			{ leadership: false, leaderPersonId: null },
			{ leadership: true, leaderPersonId: holder },
		],
	);

	const explicit = await makeTeam("Explicit stays");
	const chosen = await person("Chosen Leader");
	ok(
		await run(teamsWriter.appointLeader, {
			requestKey: key(),
			expectedRevision: await rev("team", explicit.id),
			input: { teamId: explicit.id, personId: chosen },
		}),
	);
	const explicitRole = await makeRole(explicit.id, "Helper");
	await assign(explicit, explicitRole, await person("Explicit Helper"));
	const appointed = await leaderOf(explicit.id);
	assert.equal(appointed.source, "explicit");
	await editRole(explicitRole, { leadership: true });
	assert.deepEqual(await leaderOf(explicit.id), appointed);
	const keptEvent = await lastEdit(explicitRole.id);
	assert.deepEqual([keptEvent.before, keptEvent.after], [{ leadership: false }, { leadership: true }]);

	const shared = await makeTeam("Derived stays");
	const first = await makeRole(shared.id, "First lead", { leadership: true });
	const second = await makeRole(shared.id, "Second helper");
	const firstHolder = await person("First Lead Holder");
	await assign(shared, first, firstHolder);
	await assign(shared, second, await person("Second Helper Holder"));
	const derived = await leaderOf(shared.id);
	assert.deepEqual([derived.personId, derived.source, derived.roleId], [firstHolder, "role_derived", first.id]);
	await editRole(second, { leadership: true });
	assert.deepEqual(await leaderOf(shared.id), derived);

	const vacant = await makeTeam("Vacant role");
	const vacantRole = await makeRole(vacant.id, "Open seat");
	const vacantBefore = await leaderOf(vacant.id);
	await editRole(vacantRole, { leadership: true });
	assert.deepEqual(await leaderOf(vacant.id), vacantBefore);
	assert.equal(vacantBefore.personId, null);

	const renamed = await makeTeam("Rename only");
	const leadRole = await makeRole(renamed.id, "Old lead", { leadership: true });
	const occupant = await person("Rename Occupant");
	await assign(renamed, leadRole, occupant);
	await admin.execute(
		sql`UPDATE team SET leader_person_id=NULL, leader_source=NULL, leader_role_id=NULL WHERE id=${renamed.id}`,
	);
	const leaderless = await leaderOf(renamed.id);
	assert.equal(leaderless.personId, null);
	await editRole(leadRole, { name: "New lead" });
	assert.deepEqual(await leaderOf(renamed.id), leaderless);
	const renameEvent = await lastEdit(leadRole.id);
	assert.deepEqual([renameEvent.before, renameEvent.after], [{ name: "Old lead" }, { name: "New lead" }]);
	const again = await editRole(leadRole, { leadership: true });
	assert.equal(again.outcome, "noop");
	assert.deepEqual(await leaderOf(renamed.id), leaderless);
});

test("AC:REQ-IDN-005 an unknown or another church's team, role or tenure is unavailable to the teams writer", async () => {
	const foreignTeam = await makeTeam("Foreign ministry", 3);
	const foreignRole = ok(
		await run(
			teamsWriter.createRole,
			{ requestKey: key(), input: { teamId: foreignTeam.id, name: "Foreign role" } },
			3,
		),
	).role;
	const foreignHolder = await person("Foreign Holder", { plant: Q });
	const foreignTenure = ok(
		await run(
			teamsWriter.assignRole,
			{
				requestKey: key(),
				expectedRevision: foreignRole.revision,
				input: { roleId: foreignRole.id, teamId: foreignTeam.id, personId: foreignHolder },
			},
			3,
		),
	).tenureId;
	for (const [teamId, roleId, tenureId] of [
		[randomUUID(), randomUUID(), randomUUID()],
		[foreignTeam.id, foreignRole.id, foreignTenure],
	]) {
		refused(
			await run(teamsWriter.edit, {
				requestKey: key(),
				expectedRevision: foreignTeam.revision,
				input: { teamId, name: "Probe" },
			}),
		);
		refused(await run(teamsWriter.createRole, { requestKey: key(), input: { teamId, name: "Probe" } }));
		refused(
			await run(teamsWriter.editRole, {
				requestKey: key(),
				expectedRevision: foreignRole.revision,
				input: { roleId, name: "Probe" },
			}),
		);
		refused(
			await run(teamsWriter.correctTenure, {
				requestKey: key(),
				expectedRevision: "1",
				input: { tenureId, startedOn: "2026-01-04", endedOn: null, reason: "Probe" },
			}),
		);
	}
	assert.equal(
		(await admin.execute(sql`SELECT name FROM team WHERE id=${foreignTeam.id}`)).rows[0]!.name,
		"Foreign ministry",
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM team_role WHERE name='Probe'`), 0);
	refused(
		await run(
			teamsWriter.editRole,
			{ requestKey: key(), expectedRevision: "1", input: { roleId: randomUUID(), name: "Probe" } },
			1,
		),
		"access_denied",
	);
});
