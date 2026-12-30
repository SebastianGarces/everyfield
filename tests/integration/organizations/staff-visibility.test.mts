import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { type TestContext } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import {
	pipelineDataWriter,
	pipelineWriter,
	programWriter,
	readVersionReview,
	residentWriter,
} from "../../../packages/domain/src/organizations/index.ts";
import {
	getPlant,
	listPlants,
	readIntelligence,
	requestIntelligenceRefresh,
} from "../../../packages/domain/src/oversight/index.ts";
import { CATALOG } from "../../../packages/domain/src/tasks/catalog.ts";
import { appModule, html } from "../target/wp-056/security-web.mts";
import { ok, type Actor } from "../../support/fixture.mts";
import { refusedWith, sendingWorld, type Organization } from "./sending-world.mts";

type World = Awaited<ReturnType<typeof sendingWorld>>;

async function share(w: World, plant: string, org: Organization, people: boolean, findings: boolean) {
	await w.admin.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${plant},${org.id},clock_timestamp(),${people},true,true,false,false,false,${findings})`);
}

async function followUp(w: World, plant: string) {
	const person = randomUUID();
	await w.admin
		.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,notes,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at) VALUES(${person},${plant},${plant},'Private Visitor','Private note',
		'other','core_group','adult','unknown',1,'live',clock_timestamp())`);
	await w.admin
		.execute(sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,due_date,person_id)
		VALUES(${plant},'Private call','follow_up','medium','not_started',clock_timestamp(),'date_only','2026-10-10',${person})`);
	return person;
}

async function oversight(t: TestContext, w: World) {
	const { tenant, admin, db } = w;
	const person = await followUp(w, tenant.id);
	const meeting = randomUUID();
	await admin.execute(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,
		status,attendance_revision,finalized_at) VALUES(${meeting},${tenant.id},'vision_meeting','Vision night','2026-10-10','18:00',
		'America/Chicago','2026-10-10T23:00:00Z','1','completed',1,clock_timestamp())`);
	await admin.execute(sql`INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,presence)
		VALUES(${tenant.id},${meeting},${person},true,'attended')`);
	await admin.execute(sql`INSERT INTO interview(plant_id,person_id,interviewed_on,recorded_at,maturity,gifted,chemistry,
		right_reasons,season,maturity_notes,result) VALUES(${tenant.id},${person},'2026-10-10',clock_timestamp(),'concern',
		'pass','pass','pass','fail','Private interview','not_qualified')`);
	const step = CATALOG.checklists.find((c) => c.phase === 1)!.items[0]!.key;
	await admin.execute(sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,step_key)
		VALUES(${tenant.id},'Private step','general','medium','not_started',clock_timestamp(),'undated',${step})`);
	const church = await w.organization();
	const network = await w.organization("sending_network");
	const indirect = await w.organization("sending_network");
	await admin.execute(sql`INSERT INTO affiliation(sending_church_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${church.id},${indirect.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	for (const org of [church, network]) {
		const people = org === network;
		await share(w, tenant.id, org, people, true);
		const owner = await w.actor(org),
			manager = await w.actor(org, "admin"),
			member = await w.actor(org, "member"),
			director = await w.actor(org, "member");
		await w.residency(owner, await w.seatOf(director, org), director);
		for (const [role, staff] of [
			["Owner", owner],
			["Admin", manager],
			["Member", member],
			["OVSG.02.RD", director],
		] as const) {
			await t.test(`${role} at ${org.organizationKind} sees recipient-specific summaries`, async () => {
				const viewer = await w.authority(staff);
				const list = await listPlants(db, viewer);
				const page = await getPlant(db, viewer, tenant.id);
				assert.ok(list && page);
				assert.deepEqual(
					list.plants.map((p) => [p.plantId, p.name]),
					[[tenant.id, "Synthetic"]],
				);
				assert.deepEqual(
					list.plants[0]!.people,
					people ? { status: "shared", counts: { core_group: 1 } } : { status: "withheld" },
				);
				assert.equal(page.sections.people.status, people ? "shared" : "withheld");
				assert.equal(page.sections.meetings.status, "shared");
				assert.deepEqual(page.sections.tasks, { status: "shared", counts: { open: 2, overdue: 1 } });
				assert.deepEqual(page.sections.wiki, { status: "withheld" });
				if (staff === owner || staff === manager) {
					assert.ok(page.guidedSteps?.status === "shared");
					assert.deepEqual(page.guidedSteps.counts.phases, [
						{ phase: 1, name: "Core Group Development", done: 0, open: 1 },
					]);
				} else assert.equal(page.guidedSteps, null);
				const payload = JSON.stringify([list, page]);
				assert.doesNotMatch(payload, /Private|attendees|maturity_notes/);
				assert.equal(payload.includes(person), false);
			});
		}
		if (org === network) {
			for (const name of ["Cedar", "Withheld"]) {
				const plant = await w.plant({ name });
				await followUp(w, plant.id);
				await share(w, plant.id, org, true, name === "Cedar");
			}
			ok(await requestIntelligenceRefresh(db, await w.authority(owner), { runId: randomUUID() }));
			for (const [role, staff] of [
				["OM", member],
				["RD", director],
			] as const) {
				await t.test(`NINT.01.${role} only two shared follow-ups contribute`, async () => {
					const view = await readIntelligence(db, await w.authority(staff), { level: "portfolio", runId: null });
					const withheld = view?.groups.flatMap((g) => g.rows).find((row) => row.name === "Withheld");
					assert.equal(withheld?.status, "not_shared");
					const pattern = view?.groups.flatMap((g) => g.patterns).find((p) => p.rule === "NIR-04");
					assert.ok(pattern && pattern.rule === "NIR-04");
					assert.deepEqual([pattern.support, pattern.observed, pattern.overdue], [2, 2, 2]);
					assert.deepEqual(pattern.plants.map((p) => p.name).sort(), ["Cedar", "Synthetic"]);
					assert.doesNotMatch(JSON.stringify(view), /Private/);
				});
			}
		}
		for (const staff of [director, member]) {
			const viewer = await w.authority(staff);
			await admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${staff.id}`);
			assert.equal(await listPlants(db, viewer), null);
			assert.equal(await getPlant(db, viewer, tenant.id), null);
		}
	}
	const seatless = await w.authority(await w.actor(null));
	assert.equal(await listPlants(db, seatless), null);
	assert.equal(await getPlant(db, seatless, tenant.id), null);
	const outsider = await w.authority(await w.actor(indirect));
	assert.equal((await listPlants(db, outsider))!.plants.length, 0);
	assert.equal(await getPlant(db, outsider, tenant.id), null);
}

test("INV-access: RT-G22 staff visibility and write limits", async (t) => {
	t.diagnostic("PROG.E-X outside alpha");
	const w = await sendingWorld("staffvisibility");
	t.after(() => w.close());
	await t.test("Organization seats and direct connections", (t) => oversight(t, w));
	await t.test("Pipeline person and notes", (t) => pipeline(t, w));
	await t.test("Residency program and enrollment", (t) => programs(t, w));
});

async function pipeline(t: TestContext, w: World) {
	const { PersonRecord } = await appModule<{ PersonRecord: Parameters<typeof html>[0]["type"] }>(
		"features/organizations/board/PersonRecord.tsx",
	);
	const { A, D, lead, seats } = await w.scene("member");
	const program = await w.residency(lead, seats.D, D);
	const destination = (await w.board(lead)).stages.find((s) => s.kind === "resident")!;
	for (const [role, staff, responsible] of [
		["OM", A, seats.A],
		["RD", D, seats.D],
	] as const) {
		const personId = await w.place(lead, "Jordan Lee", { responsible });
		if (staff === D) await w.enroll(lead, program, personId);
		const viewer = await w.authority(staff);
		const read = async () => ok(await w.record(staff, personId));
		const before = await read();
		assert.equal(before.audience, "responsible");
		const page = await html(
			{ type: PersonRecord, props: { initial: before, stages: [], staff: [], organization: "Grace Austin" } },
			`/organization/pipeline/${personId}`,
		);
		assert.match(page, /Jordan Lee/);
		assert.match(page, /Add note/);
		const input = { personId, expectedRevision: before.revision };
		await t.test(`PIPE.03.${role} cannot edit or move the person`, async () => {
			assert.doesNotMatch(page, />Edit<|Move stage/);
			refusedWith(
				await pipelineWriter.editPerson(w.db, viewer, {
					...input,
					displayName: "Changed",
					email: null,
					responsibleSeatId: null,
				}),
			);
			refusedWith(
				await pipelineWriter.movePerson(w.db, viewer, { ...input, stageId: destination.id, reason: "Ready" }),
			);
			assert.deepEqual(await read(), before);
		});
		await t.test(`PIPE.05.${role} cannot retire or remove the person`, async () => {
			assert.doesNotMatch(page, /Retire|Remove on request/);
			refusedWith(await pipelineWriter.retirePerson(w.db, viewer, input));
			refusedWith(await pipelineDataWriter.removePerson(w.db, viewer, input));
			assert.deepEqual(await read(), before);
		});
		await t.test(`${role} edits and removes their own note without changing the person`, async () => {
			const noteId = randomUUID();
			ok(await pipelineWriter.addNote(w.db, viewer, { personId, noteId, body: "Arrange a call" }));
			const edit = ok(
				await pipelineWriter.editNote(w.db, viewer, { noteId, expectedRevision: "1", body: "Call on Friday" }),
			);
			const note = (await read()).notes.find((n) => n.id === noteId);
			assert.ok(note?.state === "current" && note.mine);
			assert.equal(note.body, "Call on Friday");
			ok(await pipelineWriter.removeNote(w.db, viewer, { noteId, expectedRevision: edit.revision }));
			const after = await read();
			assert.equal(after.notes.find((n) => n.id === noteId)?.state, "removed");
			assert.deepEqual([after.name, after.stage, after.retired], [before.name, before.stage, false]);
		});
	}
}

async function programs(t: TestContext, w: World) {
	const { O, A: manager, D, R, seats } = await w.scene();
	const owner = await w.actor(O);
	const programId = await w.residency(owner, seats.D, D);
	const director = await w.authority(D);
	const plan = () => w.program(D, programId);
	const initial = await plan();
	const personId = await w.place(owner, "Casey Lee");
	await w.link(O, personId, R);
	const enrollmentId = randomUUID();
	const enrollment = () => w.enrollment(D, enrollmentId);
	const input = {
		enrollmentId,
		programId,
		personId,
		cohort: "2026",
		startedOn: "2026-10-01",
		expectedEndOn: "2028-01-01",
		stageId: initial.published!.stages[0]!.id,
		nextMeetingAt: null,
	};
	await t.test("PROG.03.RD director cannot enroll, Owner and Admin can", async () => {
		refusedWith(await programWriter.enroll(w.db, director, input));
		assert.deepEqual((await plan()).enrollments, []);
		ok(await programWriter.enroll(w.db, await w.authority(owner), input));
		assert.equal((await enrollment()).person.personId, personId);
		const other = await w.place(manager, "Taylor Lane");
		const id = await w.enroll(manager, programId, other);
		assert.equal((await w.enrollment(D, id)).person.personId, other);
	});
	const unassigned = async (action: (actor: Actor) => Promise<{ status: string }>) => {
		for (const staff of [owner, manager]) refusedWith(await w.untouched(() => action(staff)));
	};
	await t.test("PROG.02.OD only the assigned director edits and publishes", async () => {
		const save = async (a: Actor) =>
			programWriter.savePlan(w.db, await w.authority(a), {
				programId,
				expectedRevision: initial.revision,
				plan: {
					rhythm: "monthly",
					expectedMonths: 15,
					stages: [{ label: "Gathering", minMonths: 2, maxMonths: 3 }],
					milestones: [{ lineage: randomUUID(), title: "Lead a prayer walk", description: null, handsOn: false }],
					readings: [],
				},
			});
		await unassigned(save);
		const draft = ok(await save(D));
		assert.equal((await plan()).draft?.stages[0]?.label, "Gathering");
		const publish = async (a: Actor) =>
			programWriter.publishVersion(w.db, await w.authority(a), { programId, expectedRevision: draft.revision });
		await unassigned(publish);
		ok(await publish(D));
		assert.equal((await plan()).published?.stages[0]?.label, "Gathering");
		assert.equal((await enrollment()).versionNumber, 1);
	});
	await t.test("C-ORG-MUL-011 director applies the new plan to the Owner's enrollment and sees version 2", async () => {
		const review = ok(await readVersionReview(w.db, director, { enrollmentId }));
		ok(
			await programWriter.applyVersion(w.db, director, {
				enrollmentId,
				versionId: review.versionId,
				stageId: review.stages[0]!.id,
				basis: review.basis,
			}),
		);
		const current = await enrollment();
		assert.deepEqual([current.person.personId, current.versionNumber, current.stage.label], [personId, 2, "Gathering"]);
		assert.deepEqual(
			await w.rows(
				sql`SELECT actor_id,metadata FROM audit_event WHERE action='development.version_applied' AND subject_id=${enrollmentId}`,
			),
			[{ actor_id: D.id, metadata: { fromVersion: 1, toVersion: 2 } }],
		);
	});
	await t.test("PROG.05.OD only the assigned director confirms and ends", async () => {
		const milestoneId = (await enrollment()).milestones[0]!.id;
		ok(await residentWriter.markMilestone(w.db, await w.authority(R), { enrollmentId, milestoneId }));
		const confirm = async (a: Actor) =>
			programWriter.confirmMilestone(w.db, await w.authority(a), { enrollmentId, milestoneId });
		await unassigned(confirm);
		ok(await confirm(D));
		const confirmed = await enrollment();
		assert.equal(confirmed.milestones[0]?.completion?.confirmer, "Dee");
		const end = async (a: Actor) =>
			programWriter.endEnrollment(w.db, await w.authority(a), {
				enrollmentId,
				expectedRevision: confirmed.revision,
				outcome: "completed",
			});
		await unassigned(end);
		ok(await end(D));
		assert.equal((await enrollment()).status, "completed");
	});
}
