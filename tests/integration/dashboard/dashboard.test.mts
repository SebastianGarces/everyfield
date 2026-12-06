import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, refused, type Actor } from "../../support/fixture.mts";
import { NOTHING, recorded, untouched } from "../../support/recorded.mts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { afterSignIn, landingFor } from "../../../packages/contracts/src/identity/navigation.ts";
import { dashboardReader, dashboardWriter } from "../../../packages/domain/src/dashboard/index.ts";
import { meetingsReader } from "../../../packages/domain/src/meetings/index.ts";
import { listRequest, parseQuery } from "../../../apps/web/src/features/meetings/model.ts";
import { METRICS } from "../../../apps/web/src/features/overview/model.ts";

type Case = {
	id: string;
	given: Record<string, Record<string, unknown>>;
	clock: { now: string };
	expected: { result: Record<string, unknown>; event: null };
};
const { cases } = JSON.parse(
	readFileSync(new URL("../../../docs/acceptance/operations.json", import.meta.url), "utf8"),
) as { cases: Case[] };
const caseOf = (id: string) => cases.find((c) => c.id === id) ?? assert.fail(`no case ${id}`);
const ADM_004 = caseOf("CASE-ADM-004");
const ADM_005 = caseOf("CASE-ADM-005");
assert.equal(ADM_004.clock.now, ADM_005.clock.now);

const database = await fixture({
	prefix: "dashboard",
	max: 6,
	clock: new Date(ADM_005.clock.now),
	plant: {
		name: "Harvest Point",
		timezone: "America/Chicago",
		onboarding_completed_at: sql`clock_timestamp()`,
	},
});
const { admin, tenant, actors } = database;
const db = database.pools.runtime;
after(() => database.close());

type Activity = Extract<Awaited<ReturnType<typeof dashboardReader.readActivity>>, { status: "ok" }>["value"];
const authority = async (a: Actor) => {
	const r = await RequestActor.resolve(db, a.session as never);
	assert.ok(r instanceof RequestActor, JSON.stringify(r));
	return r;
};
const run = (q: ReturnType<typeof sql>) => admin.execute(q);
const one = async (q: ReturnType<typeof sql>) => (await run(q)).rows[0] as Record<string, unknown>;
const P = tenant.id;

async function person(
	plant: string,
	columns: {
		stage?: string;
		state?: string;
		linked?: string | null;
		name?: string;
		created?: ReturnType<typeof sql>;
	} = {},
) {
	const id = randomUUID();
	await run(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,linked_account_id,created_at,revision)
		VALUES(${id},${plant},${plant},${columns.name ?? "Someone"},'other',${columns.stage ?? "prospect"},'unknown','unknown',
		random()*1000,${columns.state ?? "live"},${columns.linked ?? null},${columns.created ?? sql`clock_timestamp()`},1)`);
	return id;
}
async function task(plant: string, assignee: string | null, days: number, status = "not_started", title = "A task") {
	const id = randomUUID();
	await run(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,completed_at,due_kind,due_date)
		VALUES(${id},${plant},${title},'general','medium',${status},clock_timestamp(),
		${status === "complete" ? sql`clock_timestamp()` : null},'date_only',
		(clock_timestamp() AT TIME ZONE 'America/Chicago')::date + ${days}::int)`);
	if (assignee)
		await run(sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${plant},${id},${assignee})`);
	return id;
}
async function meeting(plant: string, status: string, extra: { voided?: boolean; type?: string; title?: string } = {}) {
	const id = randomUUID();
	await run(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,status,
		attendance_revision,actual_occurrence_at,occurrence_voided_at)
		VALUES(${id},${plant},${extra.type ?? "vision_meeting"},${extra.title ?? "Vision night"},'2026-10-01','18:00',
		'America/Chicago','2026-10-01T23:00:00Z','1',${status},1,
		${status === "completed" ? sql`clock_timestamp()-interval '1 day'` : null},
		${extra.voided ? sql`clock_timestamp()` : null})`);
	return id;
}
async function audit(row: {
	actor: string | null;
	action: string;
	kind: string;
	subjectType: string;
	subject: string;
	ago: number;
	after?: object;
	metadata?: object;
}) {
	const saved =
		await one(sql`INSERT INTO audit_event(tenant_id,actor_id,system_cause,action,kind,subject_type,subject_id,after_value,
		occurred_at,metadata) VALUES(${P},${row.actor},${row.actor ? null : "test"},${row.action},${row.kind},
		${row.subjectType},${row.subject},${row.after ? JSON.stringify(row.after) : null}::jsonb,
		clock_timestamp()-make_interval(mins=>${row.ago}),${JSON.stringify(row.metadata ?? {})}::jsonb) RETURNING id`);
	return String(saved.id);
}

test("INV-landing: a seatless feedback triager lands on triage, and a triager with a church seat keeps that home", async () => {
	const grant = (a: Actor, revoked = false) =>
		run(sql`INSERT INTO platform_grant(account_id,capability,revoked_at)
			VALUES(${a.id}::uuid,'feedback_triage',${revoked ? sql`clock_timestamp()` : sql`NULL`})`);
	const triager = await database.actor(null);
	await grant(triager);
	const triage = await dashboardReader.resolveHome(db, await authority(triager));
	assert.equal(triage, "triage");
	assert.equal(landingFor({ status: "active", plant: triage }), "/feedback/triage");
	assert.equal(landingFor({ status: "active", plant: triage, returnTo: "/wiki" }), "/wiki");

	const lapsed = await database.actor(null);
	await grant(lapsed, true);
	assert.equal(await dashboardReader.resolveHome(db, await authority(lapsed)), "none");

	const seated = await database.actor(tenant, "admin");
	await grant(seated);
	const home = await dashboardReader.resolveHome(db, await authority(seated));
	assert.equal(home, "complete");
	assert.equal(landingFor({ status: "active", plant: home }), "/overview");
});

test("AC:CASE-ADM-004 home comes from the seat and the saved setup, never from the address", async () => {
	const { result, event } = ADM_004.expected;
	const input = ADM_004.given["case-input"]!;
	assert.deepEqual(
		[input.active_seat, input.discovery, input.client_onboarding_complete, input.server_onboarding_complete],
		[null, true, true, false],
	);
	const discovery = await database.actor(null);
	const tenants = () =>
		one(sql`SELECT (SELECT count(*) FROM plant)::int AS plants,(SELECT count(*) FROM organization)::int AS organizations,
			(SELECT count(*) FROM seat)::int AS seats`);
	const before = await tenants();
	const { value: home, added } = await recorded(admin, () =>
		untouched(admin, async () => {
			const signedIn = await authority(discovery);
			const plant = await dashboardReader.resolveHome(db, signedIn);
			assert.deepEqual([plant], ["none"]);
			assert.equal(landingFor({ status: "active", plant }), "/onboarding");
			for (const returnTo of ["/home?onboarding=complete", "/home?returnTo=%2Foverview%3Fsetup%3Ddone"])
				assert.equal(landingFor({ status: "active", plant, returnTo }), "/onboarding");
			refused(await dashboardReader.readMetrics(db, signedIn), "access_denied");
			refused(await dashboardReader.readSetupGaps(db, signedIn), "access_denied");
			return {
				effective_onboarding_complete: plant === "complete",
				context: signedIn.actor.context.kind,
			};
		}),
	);
	assert.deepEqual(
		{ ...home, phantom_tenant_created: JSON.stringify(await tenants()) !== JSON.stringify(before) },
		{
			effective_onboarding_complete: result.effective_onboarding_complete,
			context: result.context,
			phantom_tenant_created: result.phantom_tenant_created,
		},
	);
	assert.deepEqual(added, NOTHING);
	assert.equal(event, null);

	const done = await dashboardReader.resolveHome(db, await authority(actors.owner));
	assert.equal(done, "complete");
	assert.equal(landingFor({ status: "active", plant: done }), "/overview");

	const unfinished = await database.plant({ name: "Eastside", onboarding_completed_at: null });
	const planter = await database.actor(unfinished, "owner");
	const unfinishedHome = await dashboardReader.resolveHome(db, await authority(planter));
	assert.equal(unfinishedHome, "incomplete");
	assert.equal(ok(await dashboardReader.readSetupGaps(db, await authority(planter))).setupComplete, false);
	for (const returnTo of ["/overview", "/overview?setup=done", "/people", "/home?returnTo=%2Fpeople"])
		assert.equal(landingFor({ status: "active", plant: unfinishedHome, returnTo }), "/onboarding");
	assert.equal(landingFor({ status: "active", plant: unfinishedHome, returnTo: "/invitation" }), "/invitation");
	assert.equal(landingFor({ status: "active", plant: done, returnTo: "/people" }), "/people");
	assert.equal(landingFor({ status: "active", plant: done, returnTo: "/home" }), "/overview");
	assert.equal(afterSignIn("/people?x=1"), "/home?returnTo=%2Fpeople%3Fx%3D1");
	assert.equal(afterSignIn("https://evil.example"), "/home");

	const created = await database.plant({
		name: "Phase one",
		phase: 1,
		onboarding_completed_at: sql`clock_timestamp()`,
	});
	const starter = await database.actor(created, "owner");
	assert.equal(await dashboardReader.resolveHome(db, await authority(starter)), "complete");
	assert.deepEqual(await one(sql`SELECT count(*)::int AS met FROM attestation WHERE plant_id=${created.id}`), {
		met: 0,
	});
	assert.equal(ok(await dashboardReader.readSetupGaps(db, await authority(starter))).setupComplete, true);

	const church = await database.organization("sending_church");
	const reader = await database.actor(church, "owner");
	assert.equal(await dashboardReader.resolveHome(db, await authority(reader)), "organization");
	assert.equal(landingFor({ status: "active", plant: "organization" }), "/network");
	refused(await dashboardReader.readMetrics(db, await authority(reader)), "access_denied");
	refused(await dashboardReader.readAvailableActions(db, await authority(reader)), "access_denied");
});

test("AC:CASE-ADM-005 four counts: recruited without the church's own logins, live People, my overdue, held Vision Meetings", async () => {
	const { result, event } = ADM_005.expected;
	const inputs = ADM_005.given["behavior-inputs"]!;
	assert.deepEqual([inputs.seat_people, inputs.recruited_people, inputs.A_tasks, inputs.B_tasks], [2, 30, 3, 5]);
	const w = await database.plant({ name: "Harvest Point", timezone: "America/Chicago" });
	const owner = await database.actor(w, "owner");
	const other = await database.actor(w, "admin");
	const member = await database.actor(w, "member");
	await person(w.id, { stage: "core_group", linked: owner.id });
	await person(w.id, { stage: "leader", linked: other.id });
	const former = await database.actor(w, "member");
	await run(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${former.id}`);
	await person(w.id, { stage: "core_group", linked: former.id });
	for (let i = 0; i < 29; i++) await person(w.id, { stage: ["core_group", "launch_team", "leader"][i % 3] });
	for (let i = 0; i < 110; i++) await person(w.id, { stage: i % 2 ? "prospect" : "attendee" });
	await person(w.id, { stage: "core_group", state: "retired" });
	await person(w.id, { stage: "leader", state: "merged" });
	for (let i = 0; i < 3; i++) await task(w.id, owner.id, -2 - i);
	for (let i = 0; i < 5; i++) await task(w.id, other.id, -3);
	await task(w.id, owner.id, 0);
	await task(w.id, owner.id, 4);
	await task(w.id, owner.id, -5, "complete");
	await task(w.id, owner.id, -5, "no_longer_needed");
	const deleted = await task(w.id, owner.id, -5);
	await run(sql`UPDATE task SET deleted_at=clock_timestamp() WHERE id=${deleted}`);
	await task(w.id, member.id, -1);
	for (let i = 0; i < 4; i++) await meeting(w.id, "completed");
	await meeting(w.id, "planning");
	await meeting(w.id, "completed", { voided: true });
	const gone = await meeting(w.id, "completed");
	await run(sql`UPDATE meeting SET retired_at=clock_timestamp() WHERE id=${gone}`);
	await meeting(w.id, "completed", { type: "orientation" });

	assert.deepEqual(ok(await dashboardReader.readMetrics(db, await authority(owner))), {
		recruited: 30,
		people: 142,
		myOverdueTasks: 3,
		visionMeetings: 4,
	});
	const card = METRICS.find((m) => m.key === "visionMeetings") ?? assert.fail("no Vision Meetings card");
	const linked = listRequest(parseQuery(new URL(card.href, "https://everyfield.test").searchParams));
	const listed = ok(await meetingsReader.list(db, await authority(owner), linked));
	assert.equal(listed.total, 4);
	assert.equal(listed.items.length, 4);
	const everyCompleted = ok(
		await meetingsReader.list(db, await authority(owner), { ...linked, statuses: ["completed"], heldOnly: false }),
	);
	assert.equal(everyCompleted.total, 5);
	const mine = ok(await dashboardReader.readMetrics(db, await authority(owner)));
	const theirs = ok(await dashboardReader.readMetrics(db, await authority(other)));
	assert.equal(mine.recruited, result.recruited_count);
	assert.equal(mine.myOverdueTasks, result.A_task_count);
	assert.equal(theirs.myOverdueTasks, 5);
	assert.equal(mine.myOverdueTasks > 3, result.other_assignee_in_A_count);
	assert.equal(event, null);
	const seen = ok(await dashboardReader.readMetrics(db, await authority(member)));
	assert.equal(seen.myOverdueTasks, 1);
	assert.equal(seen.recruited, 30);

	const owners = ok(await dashboardReader.readAvailableActions(db, await authority(owner)));
	assert.deepEqual(owners.actions, ["add_person", "import_people", "plan_meeting"]);
	assert.equal(owners.role, "owner");
	const members = ok(await dashboardReader.readAvailableActions(db, await authority(member)));
	assert.deepEqual(members.actions, []);
	assert.deepEqual(members.prompts, []);
	assert.equal(members.role, "member");

	await run(
		sql`UPDATE person SET linked_account_id=NULL WHERE plant_id=${w.id} AND linked_account_id IN (${owner.id},${other.id})`,
	);
	const unlinked = ok(await dashboardReader.readMetrics(db, await authority(owner)));
	assert.equal(
		unlinked.recruited - mine.recruited,
		result.seat_count,
		"the seat people left out of the recruited count",
	);
	assert.equal(unlinked.people, 142);

	const ended = await authority(member);
	await run(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${member.id}`);
	refused(await dashboardReader.readMetrics(db, ended), "access_denied");
	refused(await dashboardReader.readActivity(db, ended), "access_denied");
	refused(await dashboardReader.readAvailableActions(db, ended), "access_denied");
});

test("AC:CASE-ADM-005 the activity feed: 20 newest, who and when, corrections as corrections, only what the viewer can open", async () => {
	const owner = actors.owner.id;
	const maria = await person(P, { name: "Maria Santos" });
	const vision = await meeting(P, "completed", { title: "Vision night #12" });
	const done = await task(P, owner, -1, "complete", "Call James");
	const removed = await task(P, owner, -1, "complete", "Deleted task");
	await run(sql`UPDATE task SET deleted_at=clock_timestamp() WHERE id=${removed}`);
	for (let i = 0; i < 25; i++)
		await audit({
			actor: owner,
			action: "people.created",
			kind: "create",
			subjectType: "person",
			subject: await person(P, { name: `Old ${i}` }),
			ago: 600 + i,
		});
	await audit({
		actor: owner,
		action: "people.created",
		kind: "create",
		subjectType: "person",
		subject: maria,
		ago: 9,
	});
	await audit({
		actor: owner,
		action: "meetings.finalized",
		kind: "finalize",
		subjectType: "meeting",
		subject: vision,
		ago: 8,
		metadata: { event: "attendance_finalized" },
	});
	await audit({
		actor: owner,
		action: "tasks.completed",
		kind: "complete",
		subjectType: "task",
		subject: done,
		ago: 7,
	});
	await audit({
		actor: owner,
		action: "tasks.completed",
		kind: "complete",
		subjectType: "task",
		subject: removed,
		ago: 6,
	});
	await audit({
		actor: owner,
		action: "launch.changed",
		kind: "edit",
		subjectType: "launch",
		subject: P,
		ago: 5,
		after: { status: "scheduled", targetDate: "2026-11-10" },
		metadata: { event: "moved" },
	});
	const moved = await audit({
		actor: owner,
		action: "phase.transitioned",
		kind: "edit",
		subjectType: "plant",
		subject: P,
		ago: 4,
		after: { phase: 2 },
	});
	await run(sql`INSERT INTO phase_transition(plant_id,kind,from_phase,to_phase,reason,occurred_at,recorded_at,operation_id)
		VALUES(${P},'movement',1,2,'Ready for the next phase.',clock_timestamp(),clock_timestamp(),${moved})`);
	await audit({
		actor: actors.admin.id,
		action: "meetings.finalized",
		kind: "reconcile",
		subjectType: "meeting",
		subject: vision,
		ago: 3,
		metadata: { event: "attendance_reconciled" },
	});
	await audit({ actor: owner, action: "people.created", kind: "noop", subjectType: "person", subject: maria, ago: 2 });
	await audit({ actor: owner, action: "settings.changed", kind: "edit", subjectType: "plant", subject: P, ago: 1 });

	const feed: Activity = ok(await dashboardReader.readActivity(db, await authority(actors.owner)));
	assert.equal(feed.timeZone, "America/Chicago");
	assert.equal(feed.entries.length, 20);
	assert.equal(feed.more, true);
	assert.deepEqual(
		feed.entries.slice(0, 6).map((e) => e.change),
		[
			{ kind: "attendance_corrected", meetingId: vision, title: "Vision night #12", meetingType: "vision_meeting" },
			{ kind: "phase_changed", phase: 2 },
			{ kind: "launch_date", event: "moved", date: "2026-11-10" },
			{ kind: "task_completed", taskId: done, title: "Call James" },
			{ kind: "meeting_held", meetingId: vision, title: "Vision night #12", meetingType: "vision_meeting" },
			{ kind: "person_added", personId: maria, name: "Maria Santos" },
		],
	);
	assert.deepEqual(feed.entries[0]?.actor, { accountId: actors.admin.id, displayName: "Synthetic" });
	const times = feed.entries.map((e) => Date.parse(e.at));
	assert.deepEqual(
		times,
		[...times].sort((a, b) => b - a),
	);

	const members: Activity = ok(await dashboardReader.readActivity(db, await authority(actors.member)));
	assert.deepEqual(
		members.entries.slice(0, 5).map((e) => e.change.kind),
		["attendance_corrected", "launch_date", "task_completed", "meeting_held", "person_added"],
	);
	assert.ok(!members.entries.some((e) => e.change.kind === "phase_changed"));
});

test("AC:CASE-ADM-005 a dismissed prompt stays dismissed for that person and changes no number or setup step", async () => {
	const w = await database.plant({ name: "Fresh", timezone: "America/Chicago" });
	const owner = await database.actor(w, "owner");
	const other = await database.actor(w, "admin");
	const member = await database.actor(w, "member");
	await person(w.id, { stage: "core_group", linked: owner.id });
	const op = randomUUID();
	await run(sql`INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id)
		VALUES(${op},${w.id},${owner.id},'phase.created','create','plant',${w.id})`);
	await run(sql`INSERT INTO phase_transition(plant_id,kind,to_phase,reason,occurred_at,recorded_at,operation_id)
		VALUES(${w.id},'creation',1,'Created',clock_timestamp(),clock_timestamp(),${op})`);
	const before = ok(await dashboardReader.readAvailableActions(db, await authority(owner)));
	assert.equal(before.firstWeek, true);
	assert.deepEqual(before.setup, {
		setupComplete: false,
		gaps: ["add_people", "plan_vision_meeting", "set_launch_date"],
	});
	assert.deepEqual(before.prompts, ["import_people"]);
	const metrics = ok(await dashboardReader.readMetrics(db, await authority(owner)));
	assert.deepEqual(metrics, { recruited: 0, people: 1, myOverdueTasks: 0, visionMeetings: 0 });

	const dismissed = ok(await dashboardWriter.dismissPrompt(db, await authority(owner), { prompt: "import_people" }));
	assert.deepEqual(dismissed, { outcome: "changed", prompt: "import_people" });
	assert.deepEqual(ok(await dashboardWriter.dismissPrompt(db, await authority(owner), { prompt: "import_people" })), {
		outcome: "noop",
		prompt: "import_people",
	});
	const after = ok(await dashboardReader.readAvailableActions(db, await authority(owner)));
	assert.deepEqual(after.prompts, []);
	assert.deepEqual(after.setup, before.setup);
	assert.deepEqual(ok(await dashboardReader.readMetrics(db, await authority(owner))), metrics);
	assert.deepEqual(ok(await dashboardReader.readPromptState(db, await authority(owner))), {
		dismissed: ["import_people"],
	});
	assert.deepEqual(ok(await dashboardReader.readSetupGaps(db, await authority(owner))), before.setup);
	assert.deepEqual(ok(await dashboardReader.readAvailableActions(db, await authority(other))).prompts, [
		"import_people",
	]);
	assert.deepEqual(ok(await dashboardReader.readPromptState(db, await authority(member))), { dismissed: [] });
	refused(await dashboardWriter.dismissPrompt(db, await authority(owner), { prompt: "anything" }), "invalid_input");
	const row = await one(sql`SELECT action,kind,subject_type,before_value,after_value,metadata FROM audit_event
		WHERE tenant_id=${w.id} AND action='settings.changed'`);
	assert.deepEqual(row, {
		action: "settings.changed",
		kind: "edit",
		subject_type: "seat",
		before_value: null,
		after_value: null,
		metadata: { section: "overview_prompts", fields: ["dismissedPrompts"], prompt: "import_people" },
	});
});
