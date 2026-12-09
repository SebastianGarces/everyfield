import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";

import { fixture, type Actor, type Workspace } from "../../support/fixture.mts";
import { owner as ownerSchema } from "../../../packages/contracts/src/common/index.ts";
import { authorityOf } from "../people/people-support.mts";
import { type WriteTx } from "../../../packages/domain/src/access/session.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import {
	pipelineWriter,
	readPipelineBoard,
	readPipelineGoals,
	readPipelinePersonRecord,
} from "../../../packages/domain/src/organizations/pipeline.ts";
import { programWriter, readProgram } from "../../../packages/domain/src/organizations/programs.ts";
import { pipelineDataWriter, readPipelineExport } from "../../../packages/domain/src/organizations/data.ts";
import { peopleMerge } from "../../../packages/domain/src/people/merge/index.ts";
import { PeopleReadContext, withPeopleWrite } from "../../../packages/domain/src/people/core.ts";
import { peopleUnmerge } from "../../../packages/domain/src/people/unmerge/index.ts";
import { listOrganizationDuplicatePairs } from "../../../packages/domain/src/people/duplicates.ts";

const database = await fixture({ prefix: "pipelinedata", max: 6 });
const { admin } = database;
const db = database.pools.runtime;
after(() => database.close());

let grace: Workspace & { kind: "organization" };
let dana: Actor, ana: Actor, ben: Actor, caseyAccount: Actor, other: Actor;
let anaSeat: string;
let today: string;
let link: string;
let milestones: { id: string; title: string }[];

const casey = randomUUID(),
	jordan = randomUUID(),
	caseyL = randomUUID();
const residency = randomUUID(),
	apprenticeship = randomUUID();
const enrollments = { casey: randomUUID(), jordan: randomUUID(), jordanApprentice: randomUUID(), caseyL: randomUUID() };

const authority = (a: Actor) => authorityOf(db, a);
const ctx = (a: Actor, selected = grace) => ({ session: a.session, selected: ownerSchema.parse(selected) });
const ok = <T,>(r: { status: string; value?: T; refusal?: unknown; error?: unknown }): T => {
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.value as T;
};
const refusedWith = (r: { status: string; refusal?: { code: string }; error?: { code: string } }, code: string) => {
	assert.equal(r.status, "refused", JSON.stringify(r));
	assert.equal((r.refusal ?? r.error)?.code, code);
};
const rows = async (q: ReturnType<typeof sql>) => (await admin.execute(q)).rows as Record<string, unknown>[];
const exported = async (a: Actor = dana) => ok(await readPipelineExport(db, await authority(a)));
const record = async (personId: string) => ok(await readPipelinePersonRecord(db, await authority(dana), { personId }));
const tx = <T,>(body: (t: WriteTx) => Promise<T>) => gatedTransaction(db, body);
function table(text: string) {
	const lines = text.replace(/^﻿/, "").split("\r\n");
	const start = lines.findIndex((l) => l.startsWith("record,person_id,"));
	const header = lines[start]!.split(",");
	return lines
		.slice(start + 1)
		.filter(Boolean)
		.map((l) => Object.fromEntries(l.split(",").map((v, i) => [header[i], v])));
}

before(async () => {
	grace = await database.organization("sending_church", {
		name: "Grace Austin",
		timezone: "America/Chicago",
	});
	dana = await database.actor(grace, "owner", { user: { name: "Dana" } });
	ana = await database.actor(grace, "member", { user: { name: "Ana" } });
	ben = await database.actor(grace, "member", { user: { name: "Ben" } });
	caseyAccount = await database.actor(null, "owner", {
		email: "casey.own.account@example.test",
		user: { name: "Casey Own Account" },
	});
	other = await database.actor(null, "owner", { user: { name: "Someone Else" } });
	anaSeat = (
		await rows(sql`SELECT id FROM seat WHERE account_id=${ana.id}::uuid AND organization_id=${grace.id}::uuid`)
	)[0]!.id as string;

	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = (label: string) => board.stages.find((s) => s.label === label)!.id;
	for (const [personId, displayName, email, at] of [
		[casey, "Casey Lee", "casey@example.test", "Resident"],
		[jordan, "Jordan Reyes", "jordan@example.test", "Potential leader"],
		[caseyL, "Casey L.", "CASEY@example.test", "Potential leader"],
	] as const)
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email,
				responsibleSeatId: null,
				stageId: stage(at),
			}),
		);
	today = ok(await readPipelineGoals(db, await authority(dana))).asOf;
	const caseyRevision = (await record(casey)).revision;
	ok(
		await pipelineWriter.movePerson(db, await authority(dana), {
			personId: casey,
			expectedRevision: caseyRevision,
			stageId: stage("Apprentice"),
			reason: "REASON-SECRET ready for more",
		}),
	);
	ok(
		await pipelineWriter.addNote(db, await authority(dana), {
			personId: casey,
			noteId: randomUUID(),
			body: "NOTE-SECRET",
		}),
	);
	for (const personId of [jordan, caseyL])
		ok(
			await pipelineWriter.logConversation(db, await authority(dana), {
				conversationId: randomUUID(),
				personId,
				occurredOn: today,
				note: "CONVERSATION-SECRET",
			}),
		);

	const plan = (handsOn: boolean) => ({
		rhythm: "monthly",
		expectedMonths: 12,
		stages: [{ label: "Assimilating", minMonths: 1, maxMonths: 3 }],
		milestones: [
			{ lineage: randomUUID(), title: "Write a church planting prospectus", description: null, handsOn: false },
			...(handsOn
				? [{ lineage: randomUUID(), title: "Lead a small group", description: "Lead for a season", handsOn: true }]
				: []),
		],
		readings: [],
	});
	for (const [programId, kind, name] of [
		[residency, "residency", "Grace Residency"],
		[apprenticeship, "apprenticeship", "Grace Apprenticeship"],
	] as const) {
		ok(
			await programWriter.createProgram(db, await authority(dana), {
				programId,
				kind,
				name,
				directorSeatId: anaSeat,
				plan: plan(programId === residency),
			}),
		);
		const p = ok(await readProgram(db, await authority(dana), { programId }));
		ok(await programWriter.publishVersion(db, await authority(ana), { programId, expectedRevision: p.revision }));
	}
	const enroll = async (enrollmentId: string, programId: string, personId: string) => {
		const p = ok(await readProgram(db, await authority(dana), { programId }));
		ok(
			await programWriter.enroll(db, await authority(dana), {
				enrollmentId,
				programId,
				personId,
				cohort: "Fall 2026",
				startedOn: "2026-10-01",
				expectedEndOn: "2027-12-31",
				stageId: p.published!.stages[0]!.id,
				nextMeetingAt: null,
			}),
		);
		return p.published!.milestones;
	};
	milestones = await enroll(enrollments.casey, residency, casey);
	await enroll(enrollments.jordan, residency, jordan);
	await enroll(enrollments.jordanApprentice, apprenticeship, jordan);
	await enroll(enrollments.caseyL, apprenticeship, caseyL);
	for (const enrollmentId of [enrollments.casey, enrollments.jordan])
		ok(
			await programWriter.recordMilestone(db, await authority(ana), {
				enrollmentId,
				milestoneId: milestones[0]!.id,
				completedOn: today,
			}),
		);
	ok(
		await programWriter.addFeedback(db, await authority(ana), {
			feedbackId: randomUUID(),
			enrollmentId: enrollments.casey,
			milestoneId: milestones[1]!.id,
			body: "FEEDBACK-SECRET",
		}),
	);
	const affiliation = randomUUID(),
		invitation = randomUUID();
	link = randomUUID();
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
	 share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
	 VALUES(${affiliation},${caseyAccount.id},${grace.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,
	 accepted_account_id,resident_person_id) VALUES(${invitation},${grace.id},'residency_link','casey@example.test',
	 ${randomUUID()},'accepted',clock_timestamp(),${caseyAccount.id},${casey})`);
	await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
	 accepted_at,consent_revision,revision,share_foundations,share_milestones)
	 VALUES(${link},${grace.id},${casey},${caseyAccount.id},${affiliation},${invitation},clock_timestamp(),1,1,false,true)`);
	await admin.execute(sql`UPDATE person SET linked_account_id=${caseyAccount.id} WHERE id=${casey}`);
	await admin.execute(sql`INSERT INTO enrollment_milestone(id,organization_id,enrollment_id,version_id,milestone_id,source,
	 completed_on,recorder_id) SELECT ${randomUUID()},e.organization_id,e.id,e.version_id,${milestones[1]!.id},'resident',
	 ${today}::date,${caseyAccount.id} FROM development_enrollment e WHERE e.id=${enrollments.casey}`);
});

test("AC:ADR1-005 INV-privacy: the export holds contact, stage history, programs, enrollments and completions, and says what and when", async () => {
	const file = await exported();
	assert.equal(file.filename, `pipeline-${today}.csv`);
	assert.equal(file.people, 3);
	const lines = file.text.replace(/^﻿/, "").split("\r\n");
	assert.equal(lines[0], "Grace Austin pipeline export");
	assert.match(lines[1]!, new RegExp(`^Made,${today} \\d{2}:\\d{2} America/Chicago$`));
	assert.match(lines[2]!, /^Contains,"Each pipeline person's contact details, stage history, programs/);
	assert.match(lines[3]!, /^Leaves out,"Notes, stage move reasons, conversations, feedback/);
	const t = table(file.text);
	const of = (record: string, id?: string) => t.filter((r) => r.record === record && (!id || r.person_id === id));
	assert.deepEqual(
		of("person").map((r) => [r.name, r.email, r.stage, r.status]),
		[
			["Casey L.", "casey@example.test", "Potential leader", "live"],
			["Casey Lee", "casey@example.test", "Apprentice", "live"],
			["Jordan Reyes", "jordan@example.test", "Potential leader", "live"],
		],
	);
	assert.deepEqual(
		of("stage_move", casey).map((r) => [r.date, r.from_stage, r.to_stage]),
		[
			[today, "", "Resident"],
			[today, "Resident", "Apprentice"],
		],
	);
	assert.deepEqual(
		of("program").map((r) => [r.program, r.program_kind]),
		[
			["Grace Apprenticeship", "apprenticeship"],
			["Grace Residency", "residency"],
		],
	);
	assert.deepEqual(
		of("enrollment", jordan).map((r) => [r.program, r.status, r.cohort, r.started_on, r.program_stage]),
		[
			["Grace Apprenticeship", "Active", "Fall 2026", "2026-10-01", "Assimilating"],
			["Grace Residency", "Active", "Fall 2026", "2026-10-01", "Assimilating"],
		],
	);
	assert.deepEqual(
		of("milestone_completed").map((r) => [r.name, r.milestone, r.date]),
		[
			["Casey Lee", "Write a church planting prospectus", today],
			["Casey Lee", "Lead a small group", today],
			["Jordan Reyes", "Write a church planting prospectus", today],
		],
	);
	for (const secret of [
		"NOTE-SECRET",
		"REASON-SECRET",
		"CONVERSATION-SECRET",
		"FEEDBACK-SECRET",
		"Casey Own Account",
		caseyAccount.email,
	])
		assert.equal(file.text.includes(secret!), false, secret);
});

test("AC:ADR1-005 INV-privacy: after Casey stops sharing milestone progress the next export drops her marks and keeps the church's facts", async () => {
	const before = table((await exported()).text);
	await admin.execute(sql`UPDATE residency_link SET share_milestones=false,consent_revision=consent_revision+1,
	 revision=revision+1 WHERE id=${link}`);
	const now = table((await exported()).text);
	const marks = (t: typeof now) =>
		t.filter((r) => r.record === "milestone_completed").map((r) => `${r.name}: ${r.milestone}`);
	assert.deepEqual(
		[marks(before), marks(now)],
		[
			[
				"Casey Lee: Write a church planting prospectus",
				"Casey Lee: Lead a small group",
				"Jordan Reyes: Write a church planting prospectus",
			],
			["Casey Lee: Write a church planting prospectus", "Jordan Reyes: Write a church planting prospectus"],
		],
	);
	const caseyRows = (t: typeof now) => t.filter((r) => r.person_id === casey && r.record !== "milestone_completed");
	assert.deepEqual(caseyRows(now), caseyRows(before));
	await admin.execute(sql`UPDATE residency_link SET share_milestones=true,revision=revision+1 WHERE id=${link}`);
});

test("INV-tenancy: a Member with no duty and a program director are refused export, removal, merge and duplicate pairs", async () => {
	for (const who of [ben, ana]) {
		refusedWith(await readPipelineExport(db, await authority(who)), "unavailable");
		refusedWith(
			await pipelineDataWriter.removePerson(db, await authority(who), { personId: jordan, expectedRevision: "1" }),
			"unavailable",
		);
		assert.equal((await tx((t) => listOrganizationDuplicatePairs(t, ctx(who)))).status, "refused");
		assert.equal(
			(await tx((t) => peopleMerge.getMergeReview(t, ctx(who), { sourceId: caseyL, survivorId: casey }))).status,
			"refused",
		);
		const review = ok(
			await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), { sourceId: caseyL, survivorId: casey })),
		);
		assert.equal(
			(
				await tx((t) =>
					peopleMerge.mergePeople(t, ctx(who), {
						requestKey: randomUUID(),
						input: { sourceId: caseyL, survivorId: casey, reviewDigest: review.reviewDigest, fieldChoices: {} },
					}),
				)
			).status,
			"refused",
		);
	}
	assert.equal((await rows(sql`SELECT state FROM person WHERE id=${caseyL}`))[0]!.state, "live");
});

test("INV-tenancy: another organization's Owner exports, lists pairs and removes none of Grace Austin's people", async () => {
	const hope = await database.organization("sending_church", { name: "Hope Dallas", timezone: "America/Chicago" });
	const owner = await database.actor(hope, "owner", { user: { name: "Hope Owner" } });
	const text = ok(await readPipelineExport(db, await authority(owner))).text;
	for (const value of [casey, jordan, caseyL, "Casey", "Jordan", "Grace Austin"])
		assert.ok(!text.includes(value), value);
	const own = ctx(owner, hope);
	assert.deepEqual(ok(await tx((t) => listOrganizationDuplicatePairs(t, own))).items, []);
	assert.equal((await tx((t) => listOrganizationDuplicatePairs(t, ctx(owner)))).status, "refused");
	refusedWith(
		await pipelineDataWriter.removePerson(db, await authority(owner), { personId: jordan, expectedRevision: "1" }),
		"unavailable",
	);
	assert.equal((await rows(sql`SELECT state FROM person WHERE id=${jordan}`))[0]!.state, "live");
});

async function snapshot() {
	const pages = await Promise.all([casey, caseyL].map(record));
	const people = await rows(sql`SELECT id,display_name,email,state,merged_into_person_id,linked_account_id FROM person
	 WHERE id IN (${casey},${caseyL}) ORDER BY display_name`);
	const owners = await rows(sql`SELECT id,person_id FROM development_enrollment WHERE id IN (${enrollments.casey},
	 ${enrollments.caseyL}) ORDER BY id`);
	return {
		pages: pages.map((p) => ({
			name: p.name,
			email: p.email,
			stage: p.stage.label,
			history: p.history.filter((h) => h.kind !== "merged" && h.kind !== "unmerged"),
			conversations: p.conversations.map((c) => c.id),
			notes: p.notes.map((n) => n.id),
		})),
		people,
		owners,
	};
}

test("AC:ADR1-017 Casey Lee and Casey L. are suggested by email; collisions refuse; merge joins them and undo restores both", async () => {
	const pairs = ok(await tx((t) => listOrganizationDuplicatePairs(t, ctx(dana))));
	assert.deepEqual(
		pairs.items.map((p) => [[p.person.displayName, p.with.displayName].sort(), p.shared]),
		[[["Casey L.", "Casey Lee"], ["email"]]],
	);
	const original = await snapshot();
	const review = async () =>
		ok(await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), { sourceId: caseyL, survivorId: casey })));
	const merge = async (reviewDigest: string, fieldChoices = {}) =>
		tx((t) =>
			peopleMerge.mergePeople(t, ctx(dana), {
				requestKey: randomUUID(),
				input: { sourceId: caseyL, survivorId: casey, reviewDigest, fieldChoices },
			}),
		);

	await admin.execute(sql`UPDATE person SET linked_account_id=${other.id} WHERE id=${caseyL}`);
	let r = await review();
	assert.deepEqual(r.blockers.causes, ["linked_account_collision"]);
	refusedWith(await merge(r.reviewDigest), "merge_blocked");
	await admin.execute(sql`UPDATE person SET linked_account_id=NULL WHERE id=${caseyL}`);
	await admin.execute(sql`UPDATE development_enrollment SET program_id=${residency},version_id=(SELECT version_id FROM
	 development_enrollment WHERE id=${enrollments.casey}),current_stage_id=(SELECT current_stage_id FROM development_enrollment
	 WHERE id=${enrollments.casey}) WHERE id=${enrollments.caseyL}`);
	r = await review();
	assert.deepEqual(r.blockers.causes, ["enrollment_collision"]);
	refusedWith(await merge(r.reviewDigest), "merge_blocked");
	await admin.execute(sql`UPDATE development_enrollment SET program_id=${apprenticeship},version_id=(SELECT version_id FROM
	 development_enrollment WHERE id=${enrollments.jordanApprentice}),current_stage_id=(SELECT current_stage_id FROM
	 development_enrollment WHERE id=${enrollments.jordanApprentice}) WHERE id=${enrollments.caseyL}`);
	assert.deepEqual(await snapshot(), original);

	r = await review();
	assert.deepEqual(r.blockers.causes, []);
	assert.deepEqual(
		r.fields.map((f) => f.field),
		["displayName"],
	);
	const merged = ok(await merge(r.reviewDigest, { displayName: "survivor" }));
	const page = await record(casey);
	assert.deepEqual(
		page.conversations.map((c) => c.id),
		original.pages.find((p) => p.name === "Casey L.")!.conversations,
	);
	assert.equal(page.history.filter((h) => h.kind === "placed").length, 2);
	assert.deepEqual(
		(await rows(sql`SELECT person_id FROM development_enrollment WHERE id=${enrollments.caseyL}`))[0]!.person_id,
		casey,
	);
	assert.equal((await readPipelineBoard(db, await authority(dana), { q: "Casey L." })).status, "ok");
	assert.equal(
		ok(await readPipelineBoard(db, await authority(dana), { q: "Casey L." })).stages.flatMap((s) => s.people).length,
		0,
	);

	const preview = ok(await tx((t) => peopleUnmerge.previewUnmerge(t, ctx(dana), { mergeId: merged.mergeId })));
	ok(
		await tx((t) =>
			peopleUnmerge.unmergePeople(t, ctx(dana), {
				requestKey: randomUUID(),
				expectedRevision: preview.reviewRevision,
				input: { mergeId: merged.mergeId },
			}),
		),
	);
	assert.deepEqual(await snapshot(), original);
});

test("AC:ADR1-005 INV-privacy: removing Jordan on request keeps only what Grace Austin needs and takes him out of every read", async () => {
	const goals = ok(await readPipelineGoals(db, await authority(dana)));
	const kind = (g: typeof goals, k: string) => g.kinds.find((x) => x.kind === k)?.count ?? 0;
	const talks = (g: typeof goals) => g.conversations.months.reduce((n, m) => n + m.count, 0);
	await admin.execute(
		sql`UPDATE development_enrollment SET status='completed' WHERE id=${enrollments.jordanApprentice}`,
	);
	const revision = (await record(jordan)).revision;
	refusedWith(
		await pipelineDataWriter.removePerson(db, await authority(dana), { personId: jordan, expectedRevision: "99" }),
		"conflict",
	);
	assert.equal((await record(jordan)).name, "Jordan Reyes");

	const report = ok(
		await pipelineDataWriter.removePerson(db, await authority(dana), { personId: jordan, expectedRevision: revision }),
	);
	assert.deepEqual(report, {
		personId: jordan,
		removed: {
			stageMoves: 1,
			notes: 0,
			conversations: 1,
			enrollments: 1,
			withdrawnEnrollments: 0,
			milestoneMarks: 1,
			feedback: 0,
			residencyLinkEnded: false,
			invitationsRevoked: 0,
			mergedRecords: 0,
		},
		kept: [
			{ category: "program_completion_count", count: 1 },
			{ category: "activity_record", count: null },
			{ category: "removal_record", count: null },
		],
		attribution: "Former participant",
	});
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	assert.equal(
		board.stages.flatMap((s) => s.people).some((p) => p.personId === jordan),
		false,
	);
	assert.equal(
		ok(await readPipelineBoard(db, await authority(dana), { q: "jordan" })).stages.flatMap((s) => s.people).length,
		0,
	);
	refusedWith(await readPipelinePersonRecord(db, await authority(dana), { personId: jordan }), "unavailable");
	const program = ok(await readProgram(db, await authority(dana), { programId: residency }));
	assert.equal(
		program.people.some((p) => p.personId === jordan),
		false,
	);
	assert.equal(
		program.enrollments.some((e) => e.personId === jordan),
		false,
	);
	const after = ok(await readPipelineGoals(db, await authority(dana)));
	assert.deepEqual(
		[kind(after, "potential_leader"), talks(after)],
		[kind(goals, "potential_leader") - 1, talks(goals) - 1],
	);
	const file = await exported();
	assert.equal(file.text.includes("Jordan"), false);
	assert.equal(file.text.includes(jordan), false);
	assert.equal(file.people, 2);
	assert.deepEqual(await rows(sql`SELECT display_name,email,state,linked_account_id FROM person WHERE id=${jordan}`), [
		{ display_name: "Former participant", email: null, state: "retired", linked_account_id: null },
	]);
	assert.deepEqual(await rows(sql`SELECT status FROM development_enrollment WHERE person_id=${jordan}`), [
		{ status: "completed" },
	]);
	assert.deepEqual(
		await rows(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${jordan} AND action<>'people.removed'
		 AND (actor_id IS NOT NULL OR before_value IS NOT NULL OR after_value IS NOT NULL OR reason IS NOT NULL)`),
		[{ n: 0 }],
	);
	assert.deepEqual(
		await rows(sql`SELECT requested_by FROM organization_person_removal WHERE person_record_id=${jordan}`),
		[{ requested_by: dana.id }],
	);
	refusedWith(
		await pipelineDataWriter.removePerson(db, await authority(dana), { personId: jordan, expectedRevision: revision }),
		"unavailable",
	);
});

test("AC:ADR1-005 INV-privacy: removing linked Casey ends her link at once and leaves her own account untouched", async () => {
	const account = async () =>
		rows(sql`SELECT a.registration_state,u.name,u.email FROM account a JOIN auth_user u ON u.id=a.auth_user_id
		 WHERE a.id=${caseyAccount.id}`);
	const before = await account();
	const residency = () => rows(sql`SELECT id FROM residency_link WHERE account_id=${caseyAccount.id}`);
	assert.deepEqual(await residency(), [{ id: link }]);
	const report = ok(
		await pipelineDataWriter.removePerson(db, await authority(dana), {
			personId: casey,
			expectedRevision: (await record(casey)).revision,
		}),
	);
	assert.deepEqual([report.removed.residencyLinkEnded, report.removed.notes, report.removed.feedback], [true, 1, 1]);
	assert.deepEqual(await residency(), []);
	assert.deepEqual(
		await rows(
			sql`SELECT ended_at IS NOT NULL AS ended,share_foundations,share_milestones FROM residency_link WHERE id=${link}`,
		),
		[{ ended: true, share_foundations: false, share_milestones: false }],
	);
	assert.deepEqual(await account(), before);
	assert.equal(
		(await rows(sql`SELECT count(*)::int AS n FROM auth_session WHERE id=${caseyAccount.session}`))[0]!.n,
		1,
	);
	assert.deepEqual(await rows(sql`SELECT body FROM person_note WHERE person_id=${casey}`), []);
	assert.deepEqual(await rows(sql`SELECT body FROM assignment_feedback WHERE enrollment_id=${enrollments.casey}`), []);
});

test("AC:ADR1-005 AC:ADR1-017 INV-privacy: removing a person also removes the duplicate merged into them", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = board.stages.find((s) => s.label === "Potential leader")!.id;
	const riley = randomUUID(),
		rileyP = randomUUID();
	for (const [personId, displayName] of [
		[riley, "Riley Park"],
		[rileyP, "Riley P."],
	] as const)
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email: "riley@example.test",
				responsibleSeatId: null,
				stageId: stage,
			}),
		);
	ok(
		await pipelineWriter.logConversation(db, await authority(dana), {
			conversationId: randomUUID(),
			personId: rileyP,
			occurredOn: today,
			note: "MERGED-CONVERSATION-SECRET",
		}),
	);
	const review = ok(await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), { sourceId: rileyP, survivorId: riley })));
	ok(
		await tx((t) =>
			peopleMerge.mergePeople(t, ctx(dana), {
				requestKey: randomUUID(),
				input: {
					sourceId: rileyP,
					survivorId: riley,
					reviewDigest: review.reviewDigest,
					fieldChoices: { displayName: "survivor" },
				},
			}),
		),
	);
	assert.equal((await record(riley)).conversations.length, 1);
	const talks = async () =>
		ok(await readPipelineGoals(db, await authority(dana))).conversations.months.reduce((n, m) => n + m.count, 0);
	const talksBefore = await talks();

	const report = ok(
		await pipelineDataWriter.removePerson(db, await authority(dana), {
			personId: riley,
			expectedRevision: (await record(riley)).revision,
		}),
	);
	assert.deepEqual([report.removed.mergedRecords, report.removed.conversations, report.removed.stageMoves], [1, 1, 2]);
	assert.deepEqual(
		await rows(sql`SELECT display_name,email,state,merged_into_person_id FROM person WHERE id IN (${riley},${rileyP})`),
		[0, 1].map(() => ({
			display_name: "Former participant",
			email: null,
			state: "retired",
			merged_into_person_id: null,
		})),
	);
	assert.deepEqual(
		await rows(
			sql`SELECT count(*)::int AS n FROM organization_person_removal WHERE person_record_id IN (${riley},${rileyP})`,
		),
		[{ n: 2 }],
	);
	for (const q of [
		sql`SELECT count(*)::int AS n FROM pipeline_person WHERE person_id IN (${riley},${rileyP})`,
		sql`SELECT count(*)::int AS n FROM leadership_conversation WHERE note LIKE '%MERGED-CONVERSATION-SECRET%'`,
		sql`SELECT count(*)::int AS n FROM person_merge WHERE source_id IN (${riley},${rileyP}) OR survivor_id IN (${riley},${rileyP})`,
		sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id IN (${riley},${rileyP}) AND action<>'people.removed'
		 AND (actor_id IS NOT NULL OR before_value IS NOT NULL OR after_value IS NOT NULL OR reason IS NOT NULL)`,
	])
		assert.deepEqual(await rows(q), [{ n: 0 }]);
	assert.equal(await talks(), talksBefore - 1);
	assert.equal(
		ok(await readPipelineBoard(db, await authority(dana), { q: "riley" })).stages.flatMap((s) => s.people).length,
		0,
	);
	const pairs = ok(await tx((t) => listOrganizationDuplicatePairs(t, ctx(dana))));
	assert.equal(
		pairs.items.some((p) => [p.person.id, p.with.id].some((id) => id === riley || id === rileyP)),
		false,
	);
	assert.equal((await exported()).text.includes("Riley"), false);
});

test("INV-concurrency: undo merge sends the survivor revision from the merge result, a change in between refuses it, and a retry replays", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = board.stages.find((s) => s.label === "Potential leader")!.id;
	const add = async (displayName: string, email: string) => {
		const personId = randomUUID();
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email,
				responsibleSeatId: null,
				stageId: stage,
			}),
		);
		return personId;
	};
	const merge = async (sourceId: string, survivorId: string) => {
		const review = ok(await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), { sourceId, survivorId })));
		return ok(
			await tx((t) =>
				peopleMerge.mergePeople(t, ctx(dana), {
					requestKey: randomUUID(),
					input: { sourceId, survivorId, reviewDigest: review.reviewDigest, fieldChoices: { displayName: "survivor" } },
				}),
			),
		);
	};
	const undo = (request: unknown) => tx((t) => peopleUnmerge.unmergePeople(t, ctx(dana), request));
	const state = (ids: string[]) =>
		rows(sql`SELECT p.display_name AS name, p.merged_into_person_id AS into, m.unmerged_at IS NOT NULL AS unmerged
		 FROM person p LEFT JOIN person_merge m ON m.source_id=p.id WHERE p.id IN (${ids[0]},${ids[1]}) ORDER BY p.display_name`);

	const morgan = await add("Morgan Hale", "morgan@example.test");
	const morganH = await add("Morgan H.", "morgan@example.test");
	const changed = await merge(morganH, morgan);
	const survivor = await record(morgan);
	ok(
		await pipelineWriter.editPerson(db, await authority(dana), {
			personId: morgan,
			expectedRevision: survivor.revision,
			displayName: "Morgan Hale-Reyes",
			email: "morgan@example.test",
			responsibleSeatId: null,
		}),
	);
	const before = await state([morgan, morganH]);
	refusedWith(
		await undo({
			requestKey: randomUUID(),
			expectedRevision: changed.survivorRevision,
			input: { mergeId: changed.mergeId },
		}),
		"conflict",
	);
	assert.deepEqual(await state([morgan, morganH]), before);
	assert.deepEqual(before, [
		{ name: "Morgan H.", into: morgan, unmerged: false },
		{ name: "Morgan Hale-Reyes", into: null, unmerged: false },
	]);

	const quinn = await add("Quinn Ash", "quinn@example.test");
	const quinnA = await add("Quinn A.", "quinn@example.test");
	const merged = await merge(quinnA, quinn);
	const request = {
		requestKey: randomUUID(),
		expectedRevision: merged.survivorRevision,
		input: { mergeId: merged.mergeId },
	};
	const first = await undo(request);
	assert.equal(ok<{ outcome: string }>(first).outcome, "changed");
	const undone = await state([quinn, quinnA]);
	assert.deepEqual(undone, [
		{ name: "Quinn A.", into: null, unmerged: true },
		{ name: "Quinn Ash", into: null, unmerged: false },
	]);
	assert.deepEqual(await undo(request), first);
	assert.deepEqual(await state([quinn, quinnA]), undone);
});

test("INV-concurrency: a seat removed or lowered after its actor was read, or lowered before a re-read, removes, merges and undoes nothing, exports nothing and lists no pairs", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = board.stages.find((s) => s.label === "Potential leader")!.id;
	const add = async (displayName: string) => {
		const personId = randomUUID();
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email: "stale.seat@example.test",
				responsibleSeatId: null,
				stageId: stage,
			}),
		);
		return personId;
	};
	const [survivor, source, mergedInto, mergedSource] = [
		await add("Sam Cole"),
		await add("Sam C."),
		await add("Terry Dunn"),
		await add("Terry D."),
	];
	const pair = { sourceId: source, survivorId: survivor };
	const reviewOf = async (input: typeof pair) =>
		ok(await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), input))).reviewDigest;
	const merge = (input: typeof pair, reviewDigest: string) => ({
		requestKey: randomUUID(),
		input: { ...input, reviewDigest, fieldChoices: { displayName: "survivor" } },
	});
	const earlier = { sourceId: mergedSource, survivorId: mergedInto };
	const earlierMerge = merge(earlier, await reviewOf(earlier));
	const merged = ok(
		await withPeopleWrite(db, await authority(dana), (t, c) => peopleMerge.mergePeople(t, c, earlierMerge)),
	);
	const digest = await reviewOf(pair);
	const revision = (await record(survivor)).revision;
	const state = async () => ({
		people: await rows(sql`SELECT id,display_name,state,revision::text,merged_into_person_id FROM person
		 WHERE id IN (${survivor},${source},${mergedInto},${mergedSource}) ORDER BY id`),
		merges: await rows(sql`SELECT id,unmerged_at FROM person_merge WHERE tenant_id=${grace.id}::uuid ORDER BY id`),
		audits: await rows(sql`SELECT count(*)::int AS n FROM audit_event WHERE tenant_id=${grace.id}::uuid`),
	});
	const before = await state();

	const losses = {
		lowered: sql`UPDATE seat SET role='member',revision=revision+1`,
		removed: sql`UPDATE seat SET ended_at=clock_timestamp(),revision=revision+1`,
	};
	for (const [loss, change] of Object.entries(losses)) {
		const lost = await database.actor(grace, "admin", { user: { name: `Seat ${loss}` } });
		const stale = await authority(lost);
		await admin.execute(sql`${change} WHERE account_id=${lost.id}::uuid AND organization_id=${grace.id}::uuid`);

		for (const held of loss === "lowered" ? [stale, await authority(lost)] : [stale]) {
			refusedWith(
				await pipelineDataWriter.removePerson(db, held, { personId: survivor, expectedRevision: revision }),
				"unavailable",
			);
			refusedWith(
				await withPeopleWrite(db, held, (t, c) => peopleMerge.mergePeople(t, c, merge(pair, digest))),
				"unavailable",
			);
			refusedWith(
				await withPeopleWrite(db, held, (t, c) =>
					peopleUnmerge.unmergePeople(t, c, {
						requestKey: randomUUID(),
						expectedRevision: merged.survivorRevision,
						input: { mergeId: merged.mergeId },
					}),
				),
				"unavailable",
			);
			refusedWith(await readPipelineExport(db, held), "unavailable");
			refusedWith(await tx((t) => listOrganizationDuplicatePairs(t, new PeopleReadContext(held))), "unavailable");
		}
		assert.deepEqual(await state(), before, loss);
	}

	ok(await withPeopleWrite(db, await authority(dana), (t, c) => peopleMerge.mergePeople(t, c, merge(pair, digest))));
	ok(
		await withPeopleWrite(db, await authority(dana), (t, c) =>
			peopleUnmerge.unmergePeople(t, c, {
				requestKey: randomUUID(),
				expectedRevision: merged.survivorRevision,
				input: { mergeId: merged.mergeId },
			}),
		),
	);
});

test("AC:ADR1-005 the export names each enrollment's status plainly, and removal deletes a withdrawn enrollment, counts it as withdrawn and keeps a completed one", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const person = randomUUID();
	ok(
		await pipelineWriter.addPerson(db, await authority(dana), {
			personId: person,
			displayName: "Three Programs",
			email: null,
			responsibleSeatId: null,
			stageId: board.stages[0]!.id,
		}),
	);
	const enrolled: Record<string, string> = {};
	for (const [status, programId] of [
		["withdrawn", residency],
		["completed", residency],
		["active", residency],
	] as const) {
		const p = ok(await readProgram(db, await authority(dana), { programId }));
		const enrollmentId = randomUUID();
		enrolled[status] = enrollmentId;
		ok(
			await programWriter.enroll(db, await authority(dana), {
				enrollmentId,
				programId,
				personId: person,
				cohort: status,
				startedOn: "2026-10-01",
				expectedEndOn: "2027-12-31",
				stageId: p.published!.stages[0]!.id,
				nextMeetingAt: null,
			}),
		);
		const [first, second] = p.published!.milestones;
		ok(
			await programWriter.recordMilestone(db, await authority(ana), {
				enrollmentId,
				milestoneId: first!.id,
				completedOn: today,
			}),
		);
		ok(
			await programWriter.addFeedback(db, await authority(ana), {
				feedbackId: randomUUID(),
				enrollmentId,
				milestoneId: second!.id,
				body: `FEEDBACK ${status}`,
			}),
		);
		if (status !== "active")
			ok(
				await programWriter.endEnrollment(db, await authority(ana), {
					enrollmentId,
					expectedRevision: "1",
					outcome: status,
				}),
			);
	}
	const { text } = await exported();
	const exportedRows = text.split("\r\n").filter((l) => l.startsWith("enrollment,") && l.includes("Three Programs"));
	assert.deepEqual(
		exportedRows.map((l) => ["Active", "Completed", "Withdrawn"].find((s) => l.includes(`,${s},`))).sort(),
		["Active", "Completed", "Withdrawn"],
	);

	const report = ok(
		await pipelineDataWriter.removePerson(db, await authority(dana), {
			personId: person,
			expectedRevision: (await record(person)).revision,
		}),
	);
	assert.deepEqual(
		[
			report.removed.enrollments,
			report.removed.withdrawnEnrollments,
			report.removed.milestoneMarks,
			report.removed.feedback,
		],
		[1, 1, 3, 3],
	);
	assert.deepEqual(report.kept[0], { category: "program_completion_count", count: 1 });
	assert.deepEqual(await rows(sql`SELECT id,status FROM development_enrollment WHERE person_id=${person}`), [
		{ id: enrolled.completed, status: "completed" },
	]);
	for (const id of Object.values(enrolled))
		assert.deepEqual(
			await rows(sql`SELECT (SELECT count(*) FROM enrollment_milestone WHERE enrollment_id=${id})::int AS marks,
				(SELECT count(*) FROM assignment_feedback WHERE enrollment_id=${id})::int AS feedback`),
			[{ marks: 0, feedback: 0 }],
		);
});

test("AC:ADR1-017 each suggested pair carries both people's stage and responsible staff, so the merge review shows what differs", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = (label: string) => board.stages.find((s) => s.label === label)!.id;
	const add = async (displayName: string, at: string, responsibleSeatId: string | null) => {
		const personId = randomUUID();
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email: "sam.compare@example.test",
				responsibleSeatId,
				stageId: stage(at),
			}),
		);
		return personId;
	};
	const sam = await add("Sam Compare", "Apprentice", anaSeat);
	const samC = await add("Sam C.", "Potential leader", null);
	const pairs = ok(await tx((t) => listOrganizationDuplicatePairs(t, ctx(dana))));
	const pair = pairs.items.find((p) => p.person.id === sam || p.with.id === sam);
	assert.ok(pair);
	assert.deepEqual(
		[pair.person, pair.with].sort((a, b) => a.displayName.localeCompare(b.displayName)),
		[
			{ id: samC, displayName: "Sam C.", stage: "Potential leader", responsible: null },
			{ id: sam, displayName: "Sam Compare", stage: "Apprentice", responsible: "Ana" },
		],
	);
});

test("AC:ADR1-017 after leaving the merge screen, the kept record's history offers a reviewed Unmerge that restores both people, converges on a retry and refuses after an edit", async () => {
	const board = ok(await readPipelineBoard(db, await authority(dana), {}));
	const stage = (label: string) => board.stages.find((s) => s.label === label)!.id;
	const add = async (displayName: string, at: string, responsibleSeatId: string | null) => {
		const personId = randomUUID();
		ok(
			await pipelineWriter.addPerson(db, await authority(dana), {
				personId,
				displayName,
				email: "riley.unmerge@example.test",
				responsibleSeatId,
				stageId: stage(at),
			}),
		);
		return personId;
	};
	const riley = await add("Riley Stone", "Apprentice", anaSeat);
	const rileyS = await add("Riley S.", "Potential leader", null);
	const program = ok(await readProgram(db, await authority(dana), { programId: apprenticeship }));
	const enrollmentId = randomUUID();
	ok(
		await programWriter.enroll(db, await authority(dana), {
			enrollmentId,
			programId: apprenticeship,
			personId: rileyS,
			cohort: "Fall 2026",
			startedOn: "2026-10-01",
			expectedEndOn: "2027-12-31",
			stageId: program.published!.stages[0]!.id,
			nextMeetingAt: null,
		}),
	);
	const merge = async () => {
		const review = ok(
			await tx((t) => peopleMerge.getMergeReview(t, ctx(dana), { sourceId: rileyS, survivorId: riley })),
		);
		return ok(
			await tx((t) =>
				peopleMerge.mergePeople(t, ctx(dana), {
					requestKey: randomUUID(),
					input: {
						sourceId: rileyS,
						survivorId: riley,
						reviewDigest: review.reviewDigest,
						fieldChoices: { displayName: "survivor" },
					},
				}),
			),
		);
	};
	const preview = (mergeId: string, who = dana) => tx((t) => peopleUnmerge.previewUnmerge(t, ctx(who), { mergeId }));
	const unmerge = (request: { requestKey: string; expectedRevision: string; input: { mergeId: string } }) =>
		tx((t) => peopleUnmerge.unmergePeople(t, ctx(dana), request));
	const stored = async () => ({
		people: await rows(sql`SELECT id,display_name,state,merged_into_person_id FROM person
		 WHERE id IN (${riley},${rileyS}) ORDER BY display_name`),
		enrollment: await rows(sql`SELECT person_id FROM development_enrollment WHERE id=${enrollmentId}`),
		merges: await rows(sql`SELECT id,unmerged_at IS NOT NULL AS undone FROM person_merge WHERE survivor_id=${riley}
		 ORDER BY merged_at`),
	});
	const pages = async () =>
		(await Promise.all([riley, rileyS].map(record))).map((r) => ({
			name: r.name,
			stage: r.stage.label,
			responsible: r.responsible?.name ?? null,
			history: r.history.filter((h) => h.kind !== "merged" && h.kind !== "unmerged").map((h) => h.id),
			conversations: r.conversations.map((c) => c.id),
		}));
	const mergeEntries = async () =>
		(await record(riley)).history.filter((h) => h.kind === "merged" || h.kind === "unmerged");
	const apart = { rows: await stored(), pages: await pages() };

	const merged = await merge();
	assert.deepEqual(await mergeEntries(), [
		{
			id: (await mergeEntries())[0]!.id,
			kind: "merged",
			on: today,
			actor: "Dana",
			mergeId: merged.mergeId,
			merged: "Riley S.",
			undone: false,
		},
	]);
	assert.deepEqual(
		ok(await readPipelinePersonRecord(db, await authority(ana), { personId: riley })).audience,
		"responsible",
	);
	refusedWith(await preview(merged.mergeId, ana), "unavailable");
	refusedWith(await readPipelinePersonRecord(db, await authority(dana), { personId: rileyS }), "unavailable");
	assert.deepEqual(ok(await tx((t) => peopleMerge.mergedPersonDestination(t, ctx(dana), { personId: rileyS }))), {
		personId: rileyS,
		status: "merged",
		destinationId: riley,
		mergeId: merged.mergeId,
	});

	const review = ok(await preview(merged.mergeId));
	assert.deepEqual([review.state, review.sourceId, review.survivorId, review.conflicts], ["merged", rileyS, riley, []]);
	assert.deepEqual(
		review.restores.find((r) => r.kind === "development_enrollment"),
		{ kind: "development_enrollment", count: 1 },
	);
	const request = {
		requestKey: randomUUID(),
		expectedRevision: review.reviewRevision,
		input: { mergeId: merged.mergeId },
	};
	const first = await unmerge(request);
	assert.equal(ok<{ outcome: string }>(first).outcome, "changed");
	assert.deepEqual(
		{ rows: await stored(), pages: await pages() },
		{
			rows: { ...apart.rows, merges: [{ id: merged.mergeId, undone: true }] },
			pages: apart.pages,
		},
	);
	assert.deepEqual(await unmerge(request), first);
	const again = ok<{ outcome: string }>(
		await unmerge({ ...request, requestKey: randomUUID(), expectedRevision: (await record(riley)).revision }),
	);
	assert.equal(again.outcome, "noop");
	assert.deepEqual(
		(await mergeEntries()).map((h) => (h.kind === "merged" ? [h.kind, h.merged, h.undone] : [h.kind, h.merged])),
		[
			["unmerged", "Riley S."],
			["merged", "Riley S.", true],
		],
	);
	assert.equal(ok(await preview(merged.mergeId)).state, "unmerged");

	const second = await merge();
	const kept = await record(riley);
	ok(
		await pipelineWriter.editPerson(db, await authority(dana), {
			personId: riley,
			expectedRevision: kept.revision,
			displayName: "Riley Stone",
			email: "riley.stone@example.test",
			responsibleSeatId: anaSeat,
		}),
	);
	const edited = await stored();
	const blocked = ok(await preview(second.mergeId));
	assert.deepEqual([blocked.state, blocked.conflicts], ["merged", ["survivor_changed"]]);
	refusedWith(
		await unmerge({
			requestKey: randomUUID(),
			expectedRevision: blocked.reviewRevision,
			input: { mergeId: second.mergeId },
		}),
		"inverse_conflict",
	);
	assert.deepEqual(await stored(), edited);
	assert.deepEqual(edited.enrollment, [{ person_id: riley }]);
	assert.deepEqual(
		(await mergeEntries()).find((h) => h.kind === "merged" && h.mergeId === second.mergeId),
		{
			id: (await mergeEntries())[0]!.id,
			kind: "merged",
			on: today,
			actor: "Dana",
			mergeId: second.mergeId,
			merged: "Riley S.",
			undone: false,
		},
	);
});
