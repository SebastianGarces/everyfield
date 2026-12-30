import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import * as S from "../organizations/support.mts";
import { RequestActor } from "../../../packages/domain/src/access/index.ts";
import {
	getPlant,
	sharedSections,
	getSendingChurch,
	listPlants,
	listSendingChurches,
} from "../../../packages/domain/src/oversight/index.ts";

const ALL = ["people", "meetings", "tasks", "ministry_teams", "wiki", "activity", "findings"] as const;
type Category = (typeof ALL)[number];
const COLUMN: Record<Category, string> = {
	people: "share_people",
	meetings: "share_meetings",
	tasks: "share_tasks",
	ministry_teams: "share_ministry_teams",
	wiki: "share_wiki",
	activity: "share_activity",
	findings: "shared_findings",
};
type Owner = Awaited<ReturnType<typeof S.tenant>>;

async function link(subject: Owner, org: Owner, shared: readonly Category[] = []) {
	const column = subject.kind === "plant" ? "plant_id" : "sending_church_id";
	const r = await S.db.execute(
		sql`INSERT INTO affiliation(${sql.raw(column)},organization_id,accepted_at,${sql.raw(
			ALL.map((c) => COLUMN[c]).join(","),
		)}) VALUES(${subject.id},${org.id},clock_timestamp(),${sql.join(
			ALL.map((c) => sql`${shared.includes(c)}`),
			sql`,`,
		)}) RETURNING id`,
	);
	return r.rows[0]!.id as string;
}
async function plant(name: string, city: string, state = "TX") {
	const p = await S.tenant("plant", name);
	await S.db.execute(sql`UPDATE plant SET city=${city}, state_province=${state}, country='US' WHERE id=${p.id}`);
	return p;
}
async function person(p: Owner, name: string, stage = "core_group") {
	const id = randomUUID();
	await S.db.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,email,phone,street,source,stage,
		adult_classification,commitment_state,pipeline_position,state,created_at)
		VALUES(${id},${p.id},${p.id},${name},${name.replace(/\W/g, "").toLowerCase() + "@example.test"},'555-0100',
		'12 Private Lane','other',${stage},'unknown','unknown','1','live',clock_timestamp())`);
	return id;
}
async function team(p: Owner, name: string) {
	const r = await S.db.execute(
		sql`INSERT INTO team(plant_id,name,state,sort_order) VALUES(${p.id},${name},'active',0) RETURNING id`,
	);
	return r.rows[0]!.id as string;
}
async function role(p: Owner, teamId: string, name: string, holders: string[] = []) {
	const r = await S.db.execute(sql`INSERT INTO team_role(plant_id,team_id,name,leadership,sort_order)
		VALUES(${p.id},${teamId},${name},true,0) RETURNING id`);
	const id = r.rows[0]!.id as string;
	for (const h of holders)
		await S.db.execute(sql`INSERT INTO team_tenure(plant_id,role_id,person_id,started_on)
			VALUES(${p.id},${id},${h},'2026-01-01')`);
	return id;
}
async function leadRole(p: Owner, ownerAccount: string, roleId: string, teamId: string, personId: string) {
	const op = await S.db.execute(sql`INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_id)
		VALUES(${p.id},${ownerAccount},'identity.domain_accepted','create',${p.id}) RETURNING id`);
	const lead = { answer: "yes", assignment: { teamId, roleId, personId }, savedAt: "2026-01-01T00:00:00.000Z" };
	await S.db
		.execute(sql`INSERT INTO onboarding_setup(plant_id,account_id,creation_operation_id,lead,journey,launch,people_step)
		VALUES(${p.id},${ownerAccount},${op.rows[0]!.id},${JSON.stringify(lead)}::jsonb,'{"status":"pending"}'::jsonb,
		'{"status":"pending"}'::jsonb,'pending')`);
}
async function task(p: Owner, fields: { status?: string; parent?: string; due?: string; deleted?: boolean } = {}) {
	const id = randomUUID();
	await S.db
		.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date,parent_id,deleted_at,completed_at)
		VALUES(${id},${p.id},'Task','general','medium',${fields.status ?? "not_started"},clock_timestamp(),
		${fields.due ? "date_only" : "undated"},${fields.due ?? null},${fields.parent ?? null},
		${fields.deleted ? sql`clock_timestamp()` : null},${fields.status === "complete" ? sql`clock_timestamp()` : null})`);
	return id;
}
async function meeting(p: Owner, date: string, attended: string[], finalized = true) {
	const id = randomUUID();
	await S.db
		.execute(sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,
		status,attendance_revision,finalized_at) VALUES(${id},${p.id},'vision_meeting','Vision night',${date},'18:00',
		'America/Chicago',${date + "T23:00:00Z"},'1','completed',1,${finalized ? sql`clock_timestamp()` : null})`);
	for (const who of attended)
		await S.db.execute(sql`INSERT INTO participation(plant_id,meeting_id,person_id,roster_member,presence)
			VALUES(${p.id},${id},${who},true,'attended')`);
}
const as = async (actor: { session: string }) => RequestActor.resolve(S.runtime, actor.session as never) as never;

let N: Owner, N2: Owner, GA: Owner, S2: Owner, HP: Owner, EC: Owner, MF: Owner, OC: Owner, Q2: Owner, R: Owner;
type Identity = Awaited<ReturnType<typeof S.identity>>;
let networkOwner: Identity,
	networkAdmin: Identity,
	networkMember: Identity,
	graceOwner: Identity,
	emptyChurchOwner: Identity,
	hpOwner: Identity;
let hpToN: string, hpToGA: string;
let dana: string, marcus: string, two: string;

before(async () => {
	N = await S.tenant("sending_network", "Hill Country Network");
	N2 = await S.tenant("sending_network", "Gulf Coast Network");
	GA = await S.tenant("sending_church", "Grace Austin");
	S2 = await S.tenant("sending_church", "Cedar Park Church");
	HP = await plant("Harvest Point", "Round Rock");
	EC = await plant("Eastside Commons", "Austin");
	MF = await plant("Mueller Fellowship", "Austin");
	OC = await plant("Oak Cliff Church", "Dallas");
	Q2 = await plant("Bayou Church", "Houston");
	R = await plant("Westlake Church", "Austin");
	networkOwner = await S.identity(N, "owner");
	networkAdmin = await S.identity(N, "admin");
	networkMember = await S.identity(N, "member");
	graceOwner = await S.identity(GA, "owner");
	emptyChurchOwner = await S.identity(S2, "owner");
	hpOwner = await S.identity(HP, "owner");

	hpToN = await link(HP, N, ["people", "tasks", "meetings"]);
	hpToGA = await link(HP, GA, ALL);
	await link(EC, N);
	await link(EC, GA);
	await link(MF, N);
	await link(OC, N);
	await link(GA, N);
	await link(Q2, N2, ALL);
	await link(R, GA);
	await link(R, N2);

	dana = await person(HP, "Dana Ortiz", "leader");
	marcus = await person(HP, "Marcus Hill", "leader");
	const leadership = await team(HP, "Leadership");
	const lead = await role(HP, leadership, "Lead planter", [marcus]);
	await leadRole(HP, hpOwner.account, lead, leadership, dana);
	two = await person(HP, "Two Teams", "core_group");
	await role(HP, await team(HP, "Kids"), "Kids helper", [two]);
	await role(HP, await team(HP, "Worship"), "Vocals", [two]);
	await person(HP, "Prospect One", "prospect");
	await person(HP, "Launch Two", "launch_team");

	for (let i = 0; i < 10; i++) await task(HP);
	const parent = await task(HP, { due: "2026-01-02" });
	await task(HP, { due: "2026-01-03", status: "blocked" });
	for (let i = 0; i < 3; i++) await task(HP, { parent });
	for (let i = 0; i < 2; i++) await task(HP, { status: "no_longer_needed" });
	await task(HP, { deleted: true });
	await task(HP, { status: "complete" });

	const ecOwner = await S.identity(EC, "owner");
	const priya = await person(EC, "Priya Shah");
	const ecTeam = await team(EC, "Leadership");
	await leadRole(EC, ecOwner.account, await role(EC, ecTeam, "Lead planter"), ecTeam, priya);
});
after(async () => {
	await S.teardown();
});

test("AC:TARGET-IDN-023 AC:ORG55-004 AC:ORG55-005 AC:AF-039 the directory lists only own linked plants, once, with the lead and no contacts", async () => {
	const directory = await listPlants(S.runtime, await as(networkAdmin));
	assert.equal(directory!.organizationName, "Hill Country Network");
	const rows = directory!.plants;
	assert.deepEqual(rows, [
		{
			people: { status: "withheld" },
			assessment: { status: "withheld" },
			plantId: EC.id,
			name: "Eastside Commons",
			city: "Austin",
			stateProvince: "TX",
			country: "US",
			phase: 1,
			path: { kind: "launch_sunday", date: null },
			provenance: { kind: "through", sendingChurches: ["Grace Austin"] },
			leadPlanter: null,
			region: null,
			health: "limited_visibility",
		},
		{
			people: { status: "shared", counts: { core_group: 1 } },
			assessment: { status: "withheld" },
			plantId: HP.id,
			name: "Harvest Point",
			city: "Round Rock",
			stateProvince: "TX",
			country: "US",
			phase: 1,
			path: { kind: "launch_sunday", date: null },
			provenance: { kind: "through", sendingChurches: ["Grace Austin"] },
			leadPlanter: "Marcus Hill",
			region: null,
			health: "limited_visibility",
		},
		{
			people: { status: "withheld" },
			assessment: { status: "withheld" },
			plantId: MF.id,
			name: "Mueller Fellowship",
			city: "Austin",
			stateProvince: "TX",
			country: "US",
			phase: 1,
			path: { kind: "launch_sunday", date: null },
			provenance: { kind: "direct" },
			leadPlanter: null,
			region: null,
			health: "limited_visibility",
		},
		{
			people: { status: "withheld" },
			assessment: { status: "withheld" },
			plantId: OC.id,
			name: "Oak Cliff Church",
			city: "Dallas",
			stateProvince: "TX",
			country: "US",
			phase: 1,
			path: { kind: "launch_sunday", date: null },
			provenance: { kind: "direct" },
			leadPlanter: null,
			region: null,
			health: "limited_visibility",
		},
	]);
	const text = JSON.stringify(rows);
	for (const secret of ["private street", "12 Private Lane", "@example.test", "555-0100", "Dana"])
		assert.equal(text.includes(secret), false, secret);
	assert.deepEqual(await listPlants(S.runtime, await as(networkMember)), directory);
	assert.equal(await listPlants(S.runtime, await as(hpOwner)), null);
	assert.deepEqual(
		(await listPlants(S.runtime, await as(graceOwner)))!.plants.map((r) => [r.name, r.provenance.kind]),
		[
			["Eastside Commons", "direct"],
			["Harvest Point", "direct"],
			["Westlake Church", "direct"],
		],
	);
	await S.db.execute(sql`INSERT INTO launch(plant_id,target_date,status) VALUES(${OC.id},'2027-03-14','scheduled')`);
	const oc = (await listPlants(S.runtime, await as(networkOwner)))!.plants.find((r) => r.plantId === OC.id);
	assert.deepEqual(oc!.path, { kind: "launch_sunday", date: "2027-03-14" });
});

test("AC:TARGET-IDN-023 AC:AF-028 AC:AF-035 Harvest Point's sections: shared counts, shared but empty and not shared", async () => {
	const view = await getPlant(S.runtime, await as(networkAdmin), HP.id);
	const coverage = await sharedSections(S.runtime, await as(networkAdmin));
	assert.deepEqual(
		coverage.get(HP.id)?.sort(),
		Object.entries(view!.sections)
			.filter(([, s]) => s.status === "shared" || s.status === "empty")
			.map(([k]) => k)
			.sort(),
	);
	assert.equal((await sharedSections(S.runtime, await as(hpOwner))).size, 0);
	assert.deepEqual(view!.sections, {
		people: {
			status: "shared",
			counts: {
				total: 5,
				byStage: {
					prospect: 1,
					attendee: 0,
					following_up: 0,
					interviewed: 0,
					core_group: 1,
					launch_team: 1,
					leader: 2,
				},
			},
		},
		tasks: { status: "shared", counts: { open: 12, overdue: 2 } },
		meetings: { status: "empty" },
		ministryTeams: { status: "withheld" },
		wiki: { status: "withheld" },
	});
	assert.equal(view!.plant.leadPlanter, "Marcus Hill");
	const text = JSON.stringify(view);
	for (const secret of ["private street", "12 Private Lane", "@example.test", "555-0100", "Dana", "Two Teams"])
		assert.equal(text.includes(secret), false, secret);
});

test("AC:TARGET-IDN-023 Grace Austin reads every section: meetings, teams, training and Wiki reading counts", async () => {
	await meeting(HP, "2026-09-01", [dana, marcus, two]);
	await meeting(HP, "2026-09-15", [marcus, two]);
	await meeting(HP, "2026-09-29", [marcus], false);
	const program = await S.db.execute(
		sql`INSERT INTO training_program(plant_id,name,required) VALUES(${HP.id},'Safe kids',true) RETURNING id, version`,
	);
	const { id: programId, version } = program.rows[0] as { id: string; version: number };
	for (const who of [marcus, two])
		await S.db.execute(sql`INSERT INTO training_assignment(plant_id,program_id,person_id,version,state,effective_on)
			VALUES(${HP.id},${programId},${who},${version},'active','2026-01-01')`);
	await S.db.execute(sql`INSERT INTO training_credit(plant_id,person_id,program_id,kind,version,earned_on)
		VALUES(${HP.id},${marcus},${programId},'earned',${version},'2026-02-01')`);
	const GLOBAL = "00000000-0000-0000-0000-000000000000";
	const [section, release, article, revision] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
	const hash = () => randomUUID().replaceAll("-", "").repeat(2);
	await S.db.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES
		(${section},'section','framework/oversight',${GLOBAL}),(${article},'article','oversight-read',${GLOBAL})`);
	await S.db
		.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,complete_at,validated_at,
		approval_locator,approval_hash,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
		VALUES(${release},${"release-" + release},'memory://oversight',${hash()},'validated',clock_timestamp(),clock_timestamp(),
		'memory://approval',${hash()},'v','profile',1,${GLOBAL},0)`);
	await S.db
		.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,
		content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,related_slugs)
		VALUES(${revision},${article},${GLOBAL},${release},1,'Oversight read','oversight-read','About it','Opening line.',
		'safe_mdx',1,1,${hash()},clock_timestamp(),true,1,${section},ARRAY[]::text[])`);
	for (const [account, done] of [
		[hpOwner.account, true],
		[graceOwner.account, false],
	] as const)
		await S.db.execute(sql`INSERT INTO reading(account_id,article_id,plant_context_id,observed_fraction,completed_at,
			completed_revision_id,policy_version,last_read_meaningful_sequence,bookmarked)
			VALUES(${account},${article},${HP.id},0.5,${done ? sql`clock_timestamp()` : null},${done ? revision : null},'v1',0,false)`);

	const view = await getPlant(S.runtime, await as(graceOwner), HP.id);
	assert.deepEqual(view!.sections.meetings, {
		status: "shared",
		counts: {
			meetings: [
				{ date: "2026-09-01", attended: 3 },
				{ date: "2026-09-15", attended: 2 },
				{ date: "2026-09-29", attended: null },
			],
			averageDaysBetween: 14,
			attendedTotal: 5,
		},
	});
	assert.deepEqual(view!.sections.ministryTeams, {
		status: "shared",
		counts: { teams: 3, roles: 3, rolesFilled: 3, trainingAssigned: 2, trainingComplete: 1 },
	});
	assert.deepEqual(view!.sections.wiki, { status: "shared", counts: { finished: 1, inProgress: 1 } });
	const network = await getPlant(S.runtime, await as(networkAdmin), HP.id);
	assert.equal(network!.sections.ministryTeams.status, "withheld");
	assert.equal(network!.sections.meetings.status, "shared");
});

test("the attended total covers only finalized meetings and is null when none is", async () => {
	const viewer = await S.identity(N2, "member");
	const read = async () => {
		const section = (await getPlant(S.runtime, await as(viewer), Q2.id))!.sections.meetings;
		assert.equal(section.status, "shared");
		const counts = section.status === "shared" ? section.counts : null;
		return [counts!.attendedTotal, counts!.meetings.map((m) => m.attended)];
	};
	const finalize = (date: string) =>
		S.db.execute(sql`UPDATE meeting SET finalized_at=clock_timestamp() WHERE plant_id=${Q2.id} AND local_date=${date}`);
	const people = [];
	for (const name of ["Bayou One", "Bayou Two", "Bayou Three"]) people.push(await person(Q2, name));
	await meeting(Q2, "2026-08-04", people, false);
	await meeting(Q2, "2026-08-11", people.slice(0, 2), false);
	await meeting(Q2, "2026-08-18", [], false);
	assert.deepEqual(await read(), [null, [null, null, null]]);
	await finalize("2026-08-18");
	assert.deepEqual(await read(), [0, [null, null, 0]], "a finalized meeting where nobody came is a real 0");
	await finalize("2026-08-11");
	assert.deepEqual(await read(), [2, [null, 2, 0]]);
	await finalize("2026-08-04");
	assert.deepEqual(await read(), [5, [3, 2, 0]]);
});

test("AC:TARGET-IDN-023 a section whose read fails says unavailable while the others load", async () => {
	await S.db.execute(sql.raw(`ALTER TABLE ${S.schema}.reading RENAME TO reading_moved`));
	try {
		const failed: string[] = [];
		const view = await getPlant(S.runtime, await as(graceOwner), HP.id, (section) => failed.push(section));
		assert.deepEqual(view!.sections.wiki, { status: "unavailable" });
		assert.deepEqual(failed, ["wiki"]);
		assert.equal(view!.sections.people.status, "shared");
		assert.equal(view!.sections.tasks.status, "shared");
	} finally {
		await S.db.execute(sql.raw(`ALTER TABLE ${S.schema}.reading_moved RENAME TO reading`));
	}
});

test("one and several direct plants take the same statements and distinguish empty from a live zero", async (t) => {
	const net = await S.tenant("sending_network", "Direct");
	const viewer = await as(await S.identity(net, "owner"));
	const read = async () => {
		const execute = t.mock.method(S.runtime, "execute");
		const result = await listPlants(S.runtime, viewer);
		const statements = execute.mock.callCount();
		execute.mock.restore();
		assert.ok(result);
		return { statements, plants: result.plants };
	};
	await link(MF, net, ["people"]);
	const one = await read();
	assert.equal(one.plants.length, 1);
	assert.equal(one.statements, 2);
	assert.deepEqual(one.plants[0]!.people, { status: "empty" });
	const other = await plant("Other", "Austin");
	await person(other, "Live", "leader");
	const retired = await person(other, "Former");
	await S.db.execute(sql`UPDATE person SET state='retired' WHERE id=${retired}`);
	await link(other, net, ["people", "findings"]);
	await link(HP, net, ["findings"]);
	const many = await read();
	assert.equal(many.statements, one.statements);
	assert.deepEqual(
		many.plants.map((p) => [p.name, p.people, p.assessment]),
		[
			["Harvest Point", { status: "withheld" }, { status: "not_assessed" }],
			["Mueller Fellowship", { status: "empty" }, { status: "withheld" }],
			["Other", { status: "shared", counts: { core_group: 0 } }, { status: "not_assessed" }],
		],
	);
	for (const p of many.plants) {
		const view = (await getPlant(S.runtime, viewer, p.plantId))!;
		assert.deepEqual(p.assessment, view.assessment);
		const people = view.sections.people;
		assert.deepEqual(
			p.people,
			people.status === "shared"
				? { status: "shared", counts: { core_group: people.counts.byStage.core_group } }
				: people,
		);
	}
});

test("People failure keeps findings and withheld rows available", async () => {
	await S.db.execute(sql.raw(`ALTER TABLE ${S.schema}.person RENAME COLUMN stage TO moved_stage`));
	try {
		const actor = await as(graceOwner);
		const directory = await listPlants(S.runtime, actor);
		assert.deepEqual(directory!.plants.find((p) => p.plantId === EC.id)!.people, { status: "withheld" });
		const row = directory!.plants.find((p) => p.plantId === HP.id)!;
		assert.deepEqual(row.people, { status: "unavailable" });
		assert.deepEqual(row.assessment, { status: "not_assessed" });
		assert.deepEqual((await getPlant(S.runtime, actor, HP.id))!.sections.people, row.people);
	} finally {
		await S.db.execute(sql.raw(`ALTER TABLE ${S.schema}.person RENAME COLUMN moved_stage TO stage`));
	}
});

test("AC:AF-029 AC:AF-030 AC:AF-031 AC:AF-040 AC:ORG55-003 turning People off or ending a link changes only that organization's view", async () => {
	const indirect = async () =>
		(await getSendingChurch(S.runtime, await as(networkAdmin), GA.id))!.plants.find((p) => p.plantId === HP.id)!;
	assert.deepEqual((await indirect()).people, { status: "shared", counts: { core_group: 1 } });
	await S.db.execute(sql`INSERT INTO launch(plant_id,target_date,status) VALUES(${HP.id},'2027-04-11','scheduled')`);
	const before = await getPlant(S.runtime, await as(networkAdmin), HP.id);
	const other = await getPlant(S.runtime, await as(graceOwner), HP.id);
	assert.ok(before && other);
	assert.equal(before.sections.people.status, "shared");
	assert.equal(before.sections.tasks.status, "shared");
	assert.deepEqual(before.plant.path, { kind: "launch_sunday", date: "2027-04-11" });
	const turnOff = S.command({
		plant: HP,
		organization: N,
		relationshipId: hpToN,
		category: "people",
		enabled: false,
		expectedConsentRevision: "1",
	});
	await S.call("privacy.setSharing", hpOwner, turnOff);
	const network = await getPlant(S.runtime, await as(networkAdmin), HP.id);
	assert.deepEqual(network!.sections.people, { status: "withheld" });
	assert.equal(JSON.stringify(network!.sections).includes('"total"'), false);
	const grace = await getPlant(S.runtime, await as(graceOwner), HP.id);
	assert.deepEqual(grace, other);
	assert.ok(network);
	assert.deepEqual(network.plant, before.plant);
	assert.deepEqual(network.launch, before.launch);
	assert.deepEqual(network.sections, { ...before.sections, people: { status: "withheld" } });
	const restricted = await indirect();
	assert.deepEqual(restricted.people, network!.sections.people);
	assert.deepEqual(restricted.assessment, { status: "withheld" });
	const sender = (await listPlants(S.runtime, await as(graceOwner)))!.plants.find((p) => p.plantId === HP.id)!;
	assert.deepEqual(sender.people, { status: "shared", counts: { core_group: 1 } });
	assert.deepEqual(sender.assessment, { status: "not_assessed" });
	assert.equal(grace!.sections.people.status, "shared");

	await S.call(
		"associations.end",
		hpOwner,
		S.command({
			relationshipId: hpToGA,
			pair: { kind: "plant", subject: HP, organization: GA },
			confirmed: true,
			reason: null,
		}),
	);
	assert.equal(await getPlant(S.runtime, await as(graceOwner), HP.id), null);
	assert.deepEqual(
		(await listPlants(S.runtime, await as(graceOwner)))!.plants.map((r) => r.name),
		["Eastside Commons", "Westlake Church"],
	);
	const still = (await listPlants(S.runtime, await as(networkAdmin)))!.plants.find((r) => r.plantId === HP.id);
	assert.deepEqual(still!.provenance, { kind: "direct" });
	assert.notEqual(await getPlant(S.runtime, await as(networkAdmin), HP.id), null);
});

test("AC:AF-035 AC:AF-041 AC:SEC-04 an unlinked plant reads exactly like one that does not exist", async () => {
	const admin = await as(networkAdmin);
	for (const id of [Q2.id, R.id, randomUUID(), "not-an-id"]) assert.equal(await getPlant(S.runtime, admin, id), null);
	assert.equal(await getPlant(S.runtime, await as(hpOwner), HP.id), null);
});

test("AC:TARGET-IDN-024 the network's roster: linked sending churches, unexpired pending requests and shared plants", async () => {
	for (const [age, email] of [
		["1 day", "network@example.test"],
		["31 days", "old-network@example.test"],
	]) {
		const invitation = randomUUID();
		await S.db
			.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,revision)
			VALUES(${invitation},${S2.id},'church_network',${email},${randomUUID()},'pending',
			clock_timestamp() - ${age}::interval,1)`);
		await S.db
			.execute(sql`INSERT INTO relationship_invitation(invitation_id,sending_church_id,organization_id,inviter_description,subject_revision)
			VALUES(${invitation},${S2.id},${N.id},'Cedar Park Church',1)`);
	}
	const roster = await listSendingChurches(S.runtime, await as(networkMember));
	assert.deepEqual(roster, {
		churches: [{ organizationId: GA.id, name: "Grace Austin", plants: 1 }],
		pendingInvitations: 1,
	});
	const grace = await getSendingChurch(S.runtime, await as(networkAdmin), GA.id);
	assert.deepEqual(
		grace!.plants.map((p) => p.name),
		["Eastside Commons"],
	);
	assert.equal(grace!.name, "Grace Austin");
	assert.equal(await getSendingChurch(S.runtime, await as(networkAdmin), S2.id), null);
	assert.equal(await getSendingChurch(S.runtime, await as(networkAdmin), HP.id), null);
	assert.equal(await listSendingChurches(S.runtime, await as(graceOwner)), null);
	assert.equal(await getSendingChurch(S.runtime, await as(graceOwner), GA.id), null);
	assert.deepEqual(await listPlants(S.runtime, await as(emptyChurchOwner)), {
		organizationName: "Cedar Park Church",
		plants: [],
	});
});
