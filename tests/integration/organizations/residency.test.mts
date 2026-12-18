import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { codeOf, fixture } from "../identity/invitations-support.mts";
import { seeds, waitingOnLock, type Actor as SeededActor, type Workspace } from "../../support/fixture.mts";
import { authorityOf } from "../people/people-support.mts";
import { liveAccess, readViewer, RequestActor } from "../../../packages/domain/src/access/session.ts";
import { accountId, instant, sessionId } from "../../../packages/contracts/src/common/index.ts";
import {
	createOrganizationAdapter,
	pipelineWriter,
	programWriter,
	readEnrollment,
	readMyResidency,
	readPipelineBoard,
	readPipelinePersonRecord,
	readProgram,
	readResidentReading,
	readVersionReview,
	readVersionReviews,
	residencyLinks,
	residentWriter,
	type Viewer,
} from "../../../packages/domain/src/organizations/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { createOnboardingProducer, readOnboardingEntry } from "../../../packages/domain/src/onboarding/index.ts";

const GLOBAL = "00000000-0000-0000-0000-000000000000";
let f: Awaited<ReturnType<typeof fixture>>;
type Actor = Pick<SeededActor, "id" | "session" | "email">;
let grace: Workspace & { kind: "organization" };
let dana: Actor, luis: Actor, ana: Actor, casey: Actor, rae: Actor;
const caseyPerson = randomUUID();
const jordanPerson = randomUUID();
const program = randomUUID();
const caseyEnrollment = randomUUID();
const jordanEnrollment = randomUUID();
const articles = { vision: randomUUID(), team: randomUUID(), other: randomUUID() };
let release = "";
const revisions = { vision: randomUUID(), teamGrace: randomUUID(), otherGrace: randomUUID() };

const authority = (a: Pick<Actor, "session">) => authorityOf(f.db, a);
const ok = <T,>(r: { status: string; value?: T; refusal?: unknown }): T => {
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.value as T;
};
const record = async (a: Actor, personId = caseyPerson) =>
	ok(await readPipelinePersonRecord(f.db, await authority(a), { personId }));
const enrollment = async (a: Actor, enrollmentId = caseyEnrollment) =>
	ok(await readEnrollment(f.db, await authority(a), { enrollmentId }));
async function sharingViewer(a: Actor, discovery = false): Promise<Viewer> {
	const who = await authority(a);
	const context = who.actor.context;
	const selected = context.owner;
	return {
		kind:
			selected.kind === "organization"
				? selected.organizationKind
				: selected.kind === "plant"
					? "plant"
					: discovery
						? "discovery"
						: "account",
		session: a.session,
		accountId: who.actor.accountId,
		selected,
		canManage: context.kind === "seat" ? context.role !== "member" : discovery,
		access: liveAccess(who),
	};
}
const navLink = async (a: Actor) => {
	const links = await residencyLinks(f.db, await sharingViewer(a, true));
	return links.find((l) => l.sharing.status === "active")?.organizationName ?? null;
};
const residentSharing = async (id: string) =>
	(await residencyLinks(f.db, await sharingViewer(casey, true), id))[0]?.sharing;
const onboarding = createOnboardingProducer({
	relationships: async () => {
		throw Error("no relationship notices here");
	},
	enqueue: async () => {
		throw Error("no onboarding mail here");
	},
});
const entryOf = async (a: Actor) =>
	(
		await readOnboardingEntry(
			f.db,
			onboarding,
			{
				status: "active",
				accountId: accountId.parse(a.id),
				sessionId: a.session,
				expiresAt: instant.parse(new Date(Date.now() + 3600000).toISOString()),
			},
			await authority(a),
			true,
		)
	).kind;
const discoveries = async (a: Actor) =>
	(
		await f.admin.execute(
			sql`SELECT revision::text AS revision,lead_answer,journey_answer,launch_answer,converted_at,converted_plant_id,
	 conversion_operation_id FROM discovery WHERE account_id=${a.id}::uuid`,
		)
	).rows;
const fresh = {
	revision: "1",
	lead_answer: null,
	journey_answer: null,
	launch_answer: null,
	converted_at: null,
	converted_plant_id: null,
	conversion_operation_id: null,
};
const mine = async () => ok(await readMyResidency(f.db, await authority(casey)));
const milestoneOf = <T extends { title: string }>(list: T[], title: string) => list.find((m) => m.title === title)!;

const adapter = createOrganizationAdapter(
	{
		invitation: async () => {
			throw Error("no relationship invitation here");
		},
		invalidate: (_tx, v) =>
			sql`UPDATE job SET state='superseded' WHERE subject_record_id=${sql.param(v.sourceId)} AND kind='digest' AND false`,
	},
	{ candidates: () => sql`SELECT NULL::uuid WHERE false` },
);
async function asResident(name: "residency.setSharing" | "residency.leave", input: unknown, actor = casey) {
	const owner = { kind: "account" as const, id: accountId.parse(actor.id) };
	return gatedTransaction(f.db, async (tx) => {
		if (!(await RequestActor.claimWrite(tx, actor.session, owner))) return null;
		return adapter[name](tx, actor.session, owner, input);
	});
}
async function linkRow() {
	return (
		await f.admin.execute(
			sql`SELECT id,revision::text AS revision,consent_revision::text AS consent,
			share_foundations AS "shareFoundations", share_milestones AS "shareMilestones"
			FROM residency_link WHERE account_id=${casey.id}::uuid AND ended_at IS NULL`,
		)
	).rows[0] as
		{ id: string; revision: string; consent: string; shareFoundations: boolean; shareMilestones: boolean } | undefined;
}
async function share(choices: { shareFoundations: boolean; shareMilestones: boolean }) {
	const l = (await linkRow())!;
	assert.deepEqual(
		await asResident("residency.setSharing", {
			requestKey: randomUUID(),
			expectedRevision: l.revision,
			input: { linkId: l.id, expectedConsentRevision: l.consent, choices },
		}),
		{ status: "committed" },
	);
}
async function accountState() {
	const [state] = (
		await f.admin.execute(sql`SELECT (SELECT count(*)::int FROM seat WHERE account_id=${casey.id}::uuid) AS seats,
	 (SELECT count(*)::int FROM affiliation WHERE account_id=${casey.id}::uuid) AS connections,
	 (SELECT count(*)::int FROM residency_link WHERE account_id=${casey.id}::uuid) AS links,
	 (SELECT registration_kind FROM account WHERE id=${casey.id}::uuid) AS kind,
	 (SELECT linked_account_id FROM person WHERE id=${caseyPerson}::uuid) AS linked`)
	).rows;
	assert.ok(state);
	return state;
}
async function invite() {
	const r = await record(luis);
	const sent = await f.invitations.inviteResident(await authority(luis), {
		requestKey: randomUUID(),
		expectedRevision: r.organizationRevision,
		input: { organization: grace, personId: caseyPerson, recipientEmail: casey.email },
	});
	return { invitationId: sent.invitation.invitationId as string, proof: await f.proof(sent.invitation.invitationId) };
}
const claim = (i: { invitationId: string; proof: string }, rest: object) => ({
	requestKey: randomUUID(),
	expectedRevision: "1",
	input: { invitationId: i.invitationId, proof: i.proof, ...rest },
});

async function revision(
	id: string,
	article: string,
	tenant: string,
	title: string,
	slug: string,
	release: string | null,
) {
	await f.admin
		.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,
	 body,content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id)
	 VALUES(${id},${article},${tenant},${release},1,${title},${slug},${title},${tenant === GLOBAL ? "Body" : "[]"},
	  ${tenant === GLOBAL ? "safe_mdx" : "safe_nodes"},1,1,${randomBytes(32).toString("hex")},clock_timestamp(),true,1,
	  (SELECT id FROM reference_item WHERE canonical_key='framework/start'))`);
}

before(async () => {
	f = await fixture();
	const seed = seeds(f.admin);
	grace = await seed.organization("sending_church", { name: "Grace Austin", timezone: "America/Chicago" });
	const staff = async (role: "owner" | "admin" | "member", name: string) => {
		const a = await seed.actor(grace, role, { user: { name } });
		return { id: a.id, session: a.session, email: a.email };
	};
	dana = await staff("owner", "Dana");
	luis = await staff("admin", "Luis");
	ana = await staff("member", "Ana");
	const discovery = async (email: string, name: string) => {
		const a = await seed.actor(null, "owner", { email, user: { name } });
		return { id: a.id, session: a.session, email };
	};
	casey = await discovery("casey@example.test", "Casey Lee");
	rae = await discovery("rae@example.test", "Rae");
	seats = await otherSeats();
	const anaSeat = (
		await f.admin.execute(
			sql`SELECT id FROM seat WHERE account_id=${ana.id}::uuid AND organization_id=${grace.id}::uuid`,
		)
	).rows[0]!.id as string;

	release = randomUUID();
	await f.admin.execute(
		sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${randomUUID()},'section','framework/start',${GLOBAL})`,
	);
	for (const [name, article] of Object.entries(articles))
		await f.admin.execute(
			sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${article},'article',${"residency/" + name},${GLOBAL})`,
		);
	await f.admin
		.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,complete_at,validated_at,
	 approval_locator,approval_hash,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
	 VALUES(${release},${"release-" + release},'memory://synthetic',${randomBytes(32).toString("hex")},'validated',clock_timestamp(),
	  clock_timestamp(),'memory://approval',${randomBytes(32).toString("hex")},'v','profile',1,${GLOBAL},0)`);
	await revision(revisions.vision, articles.vision, GLOBAL, "Casting vision", "framework/vision", release);
	await revision(revisions.teamGrace, articles.team, grace.id, "Building a launch team at Grace", "grace/team", null);
	await revision(revisions.otherGrace, articles.other, grace.id, "Grace staff handbook", "grace/handbook", null);
	for (const [article, rev] of [
		[articles.team, revisions.teamGrace],
		[articles.other, revisions.otherGrace],
	])
		await f.admin
			.execute(sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,current_revision_id,revision)
	 VALUES(${randomUUID()},${grace.id},${article},'published',${rev},1)`);
	await f.admin
		.execute(sql`INSERT INTO reference_activation(id,release_id,activation_number,activated_at,actor_tombstone,reason,expected_prior_number)
	 VALUES(${randomUUID()},${release},1,clock_timestamp(),'synthetic','test',0)`);

	const board = ok(await readPipelineBoard(f.db, await authority(dana), {}));
	const potential = board.stages.find((s) => s.label === "Potential leader")!.id;
	for (const [personId, displayName, email] of [
		[caseyPerson, "Casey Lee", "casey@example.test"],
		[jordanPerson, "Jordan Price", "jordan@example.test"],
	] as const)
		ok(
			await pipelineWriter.addPerson(f.db, await authority(dana), {
				personId,
				displayName,
				email,
				responsibleSeatId: null,
				stageId: potential,
			}),
		);

	ok(
		await programWriter.createProgram(f.db, await authority(dana), {
			programId: program,
			kind: "residency",
			name: "Grace Residency",
			directorSeatId: anaSeat,
			plan: {
				rhythm: "monthly",
				expectedMonths: 15,
				stages: [
					{ label: "Assimilating", minMonths: 2, maxMonths: 3 },
					{ label: "Training and planning", minMonths: 6, maxMonths: 9 },
				],
				milestones: [
					["Present your vision to the sending church leadership", null],
					["Write a church planting prospectus", null],
					["Preach on a Sunday", "Preach at a Sunday gathering and debrief with Ana."],
				].map(([title, description]) => ({ lineage: randomUUID(), title, description, handsOn: description !== null })),
				readings: [{ revisionId: revisions.vision }, { revisionId: revisions.teamGrace }],
			},
		}),
	);
	const draft = (
		await f.admin.execute(sql`SELECT revision::text AS r FROM development_program WHERE id=${program}::uuid`)
	).rows[0]!.r as string;
	ok(await programWriter.publishVersion(f.db, await authority(ana), { programId: program, expectedRevision: draft }));
	const stage = (
		await f.admin
			.execute(sql`SELECT s.id FROM development_stage s JOIN development_program p ON p.current_version_id=s.version_id
	 WHERE p.id=${program}::uuid AND s.label='Assimilating'`)
	).rows[0]!.id as string;
	for (const [enrollmentId, personId] of [
		[caseyEnrollment, caseyPerson],
		[jordanEnrollment, jordanPerson],
	])
		ok(
			await programWriter.enroll(f.db, await authority(dana), {
				enrollmentId,
				programId: program,
				personId,
				cohort: "2026",
				startedOn: "2026-10-01",
				expectedEndOn: "2027-12-31",
				stageId: stage,
				nextMeetingAt: "2026-10-20T19:00:00",
			}),
		);
	const preach = (
		await f.admin
			.execute(sql`SELECT m.id FROM development_milestone m JOIN development_program p ON p.current_version_id=m.version_id
	 WHERE p.id=${program}::uuid AND m.title='Preach on a Sunday'`)
	).rows[0]!.id as string;
	ok(
		await programWriter.recordMilestone(f.db, await authority(ana), {
			enrollmentId: caseyEnrollment,
			milestoneId: preach,
			completedOn: "2026-10-12",
		}),
	);
	const record0 = await record(dana);
	ok(
		await pipelineWriter.recordAssessment(f.db, await authority(dana), {
			personId: caseyPerson,
			expectedRevision: record0.revision,
			assessedOn: "2026-10-01",
			assessor: "Assessment Partners Ltd",
		}),
	);
	ok(
		await pipelineWriter.addNote(f.db, await authority(dana), {
			personId: caseyPerson,
			noteId: randomUUID(),
			body: "Private staff note on Casey",
		}),
	);
	const record1 = await record(dana);
	const resident = board.stages.find((s) => s.label === "Resident")!.id;
	ok(
		await pipelineWriter.movePerson(f.db, await authority(dana), {
			personId: caseyPerson,
			expectedRevision: record1.revision,
			stageId: resident,
			reason: "Secret stage move reason",
		}),
	);
});
after(() => f?.close());

test("AC:ADR1-004 an Admin invites Casey to link; the record shows it pending with its date; revoking kills the emailed link", async () => {
	assert.deepEqual((await record(luis)).residency, { status: "not_linked" });
	const sent = await invite();
	const pending = (await record(luis)).residency;
	assert.equal(pending.status, "pending");
	if (pending.status !== "pending") return;
	assert.equal(pending.invitationId, sent.invitationId);
	assert.equal(pending.recipientEmail, "casey@example.test");
	assert.match(pending.sentOn, /^\d{4}-\d{2}-\d{2}$/);
	assert.ok(
		f.effects.some((e) => e.to === "casey@example.test" && e.text.includes("link your account to Grace Austin")),
	);
	assert.equal((await f.invitations.describe({ proof: sent.proof })).status, "pending");

	await f.invitations.revoke(await authority(luis), {
		requestKey: randomUUID(),
		expectedRevision: pending.revision,
		input: { invitationId: sent.invitationId },
	});
	assert.deepEqual(await f.invitations.describe({ proof: sent.proof }), { status: "unavailable" });
	assert.deepEqual((await record(luis)).residency, { status: "not_linked" });
	await assert.rejects(f.invitations.respondResident(casey.session, claim(sent, { decision: "decline" })));
});

let seats: Awaited<ReturnType<typeof otherSeats>>;
async function otherSeats() {
	const seed = seeds(f.admin);
	const plant = await seed.plant();
	const lead = await seed.actor(plant, "member");
	const person = randomUUID();
	await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
 commitment_state,pipeline_position,state,created_at,linked_account_id) VALUES(${person},${plant.id},${plant.id},'Team leader',
 'other','leader','adult','unknown','2','live',clock_timestamp(),${lead.id})`);
	await f.admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${randomUUID()},${plant.id},'Worship','active',1,${person},'explicit')`);
	const triager = await seed.actor(null);
	await f.admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	return [
		["OW", "church plant Owner", await seed.actor(plant)],
		["AD", "church plant Admin", await seed.actor(plant, "admin")],
		["ML", "Member who leads a team", lead],
		["MB", "Member", await seed.actor(plant, "member")],
		["OM", "organization staff member", await seed.actor(grace, "member")],
		["RD", "residency director", ana],
		["DS", "Discovery planter", rae],
		["XT", "another plant's Owner", await seed.actor(await seed.plant())],
		["SO", "signed-out visitor", null],
		["TR", "feedback triager", triager],
	] as const;
}
const unavailable = (error: unknown) => codeOf(error) === "invitation_unavailable";

test("AC:ADR1-004 Casey's decline leaves her account as it was", async () => {
	const before = await accountState();
	const sent = await invite();
	const declined = await f.invitations.respondResident(casey.session, claim(sent, { decision: "decline" }));
	assert.equal(declined.status, "declined");
	assert.deepEqual(await accountState(), before);
	assert.deepEqual(await discoveries(casey), []);
	assert.deepEqual(ok(await readMyResidency(f.db, await authority(casey))), { status: "not_linked" });
});

test("AC:ADR1-004 AC:ADR1-013 organization director sends an invitation and only the invited resident accepts it", async (t) => {
	const sent = await invite();
	assert.equal(f.effects.at(-1)?.to, casey.email);
	const pending = (await record(luis)).residency;
	assert.equal(pending.status, "pending");
	assert.equal(pending.invitationId, sent.invitationId);
	assert.equal(pending.recipientEmail, casey.email);
	const offer = await f.invitations.describe({ proof: sent.proof });
	assert.equal(offer.status, "pending");
	assert.equal(offer.recipientEmail, casey.email);
	assert.equal(offer.invitationId, sent.invitationId);
	assert.deepEqual(offer.subject, { purpose: "residency_link", organization: grace, personId: caseyPerson });
	const accept = () => claim(sent, { decision: "accept", choices: { shareFoundations: false, shareMilestones: true } });
	for (const [id, name, viewer] of [...seats, ["OD", "organization director", luis] as const]) {
		await t.test(`INV-residency: RLNK.02.${id} ${name} cannot accept Casey's invitation`, async () => {
			await assert.rejects(f.invitations.respondResident(viewer?.session ?? randomUUID(), accept()), unavailable);
			assert.deepEqual((await record(luis)).residency, pending);
			assert.deepEqual((await f.admin.execute(sql`SELECT id FROM residency_link`)).rows, []);
		});
	}
	const accepted = await f.invitations.respondResident(casey.session, accept());
	assert.equal(accepted.status, "accepted");
	assert.equal(accepted.invitationId, sent.invitationId);
	assert.deepEqual(accepted.organization, grace);
	assert.deepEqual(
		(
			await f.admin.execute(sql`SELECT i.state,l.account_id,l.organization_id FROM invitation i
 JOIN residency_link l ON l.invitation_id=i.id WHERE i.id=${sent.invitationId} AND l.id=${accepted.linkId}`)
		).rows,
		[{ state: "accepted", account_id: casey.id, organization_id: grace.id }],
	);
	const state = await accountState();
	assert.equal(state.seats, 0);
	assert.equal(state.kind, "discovery");
	assert.equal(state.links, 1);
	assert.deepEqual(await discoveries(casey), [fresh]);
	assert.equal(await entryOf(casey), "discovery");
	assert.equal((await authority(casey)).actor.context.kind, "account");
	assert.deepEqual((await record(luis)).residency, { status: "linked" });
	assert.equal(await navLink(casey), "Grace Austin");
	assert.equal(await navLink(rae), null);
	assert.deepEqual((await enrollment(ana)).resident, {
		status: "linked",
		milestones: "shared",
		foundations: { status: "not_shared" },
	});
});

test("INV-residency: only an organization administrator can send a residency invitation", async (t) => {
	const target = await record(luis, jordanPerson);
	assert.equal(target.email, "jordan@example.test");
	assert.equal(target.residency.status, "not_linked");
	assert.equal(await navLink(casey), "Grace Austin");
	const counts = async () =>
		(
			await f.admin.execute(
				sql`SELECT (SELECT count(*) FROM invitation) AS invitations, (SELECT count(*) FROM job) AS jobs`,
			)
		).rows;
	const before = await counts();
	for (const [id, name, viewer] of [...seats, ["RS", "linked resident", casey] as const]) {
		await t.test(`INV-residency: RLNK.01.${id} ${name} cannot invite a resident or queue delivery`, async () => {
			const session = viewer?.session ?? sessionId.parse(randomUUID());
			if (viewer) {
				const view = await readPipelinePersonRecord(f.db, await authority(viewer), { personId: jordanPerson });
				if (view.status === "ok") assert.equal(view.value.audience, "responsible");
				else assert.equal(view.refusal.code, "unavailable");
			} else assert.ok(!(await readViewer(f.db, session)));
			await assert.rejects(
				f.actor(session).then((actor) =>
					f.invitations.inviteResident(actor, {
						requestKey: randomUUID(),
						expectedRevision: target.organizationRevision,
						input: { organization: grace, personId: jordanPerson, recipientEmail: target.email },
					}),
				),
				unavailable,
			);
			assert.deepEqual(await counts(), before);
		});
	}
});

test("INV-residency: only the linked resident controls sharing and departure", async (t) => {
	const visitor = await seeds(f.admin).actor(null);
	for (const [id, label, seat] of [...seats, ["OD", "organization director", luis] as const]) {
		const actor = seat ?? visitor;
		const viewer = await sharingViewer(actor, id === "DS");
		if (actor === visitor) {
			await f.admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
			assert.deepEqual(await RequestActor.resolve(f.db, visitor.session), { status: "unavailable" });
		}
		for (const [row, operation, action] of [
			["03", "residency.setSharing", "change sharing"],
			["04", "residency.leave", "leave the residency"],
		] as const) {
			await t.test(`INV-residency: RLNK.${row}.${id} ${label} cannot ${action}`, async () => {
				const link = await linkRow();
				assert.ok(link);
				assert.deepEqual(await residencyLinks(f.db, viewer), []);
				const choices = { shareFoundations: !link.shareFoundations, shareMilestones: !link.shareMilestones };
				const attempt = asResident(
					operation,
					{
						requestKey: randomUUID(),
						expectedRevision: link.revision,
						input: {
							linkId: link.id,
							expectedConsentRevision: link.consent,
							...(operation === "residency.setSharing" ? { choices } : {}),
						},
					},
					actor,
				);
				if (actor === visitor) assert.equal(await attempt, null);
				else await assert.rejects(attempt, { code: "unavailable" });
				assert.deepEqual(await linkRow(), link);
			});
		}
	}
});

test("AC:ADR1-013 My residency shows the program, program stage, next meeting in Casey's zone, milestones and reading, and no staff facts", async () => {
	const view = await mine();
	assert.equal(view.status, "linked");
	if (view.status !== "linked") return;
	assert.equal(view.organizationName, "Grace Austin");
	assert.deepEqual(view.sharing, { shareMilestones: true, shareFoundations: false });
	assert.equal(view.timezone, "America/Chicago");
	const [e] = view.enrollments;
	assert.equal(view.enrollments.length, 1);
	assert.deepEqual(e!.program, { name: "Grace Residency", kind: "residency", director: "Ana" });
	assert.equal(e!.stage, "Assimilating");
	assert.deepEqual(e!.nextMeeting, {
		at: "2026-10-20T19:00:00",
		churchAt: "2026-10-20T19:00:00",
		churchTimezone: "America/Chicago",
	});
	assert.deepEqual(
		e!.milestones.map((m) => [m.title, m.completion]),
		[
			["Present your vision to the sending church leadership", null],
			["Write a church planting prospectus", null],
			[
				"Preach on a Sunday",
				{ completedOn: "2026-10-12", confirmedOn: e!.milestones[2]!.completion?.confirmedOn, source: "program_leader" },
			],
		],
	);
	assert.deepEqual(
		e!.readings.map((r) => [r.title, r.source, r.available, r.slug]),
		[
			["Casting vision", "global", true, "framework/vision"],
			["Building a launch team at Grace", "organization", true, null],
		],
	);
	const text = JSON.stringify(view);
	for (const hidden of [
		"Resident",
		"Potential leader",
		"Secret stage move reason",
		"Private staff note",
		"Assessment Partners",
	])
		assert.ok(!text.includes(hidden), hidden);

	await f.admin.execute(sql`UPDATE account SET personal_timezone='America/Los_Angeles' WHERE id=${casey.id}::uuid`);
	const moved = await mine();
	assert.equal(moved.status === "linked" && moved.timezone, "America/Los_Angeles");
	assert.deepEqual(moved.status === "linked" && moved.enrollments[0]!.nextMeeting, {
		at: "2026-10-20T17:00:00",
		churchAt: "2026-10-20T19:00:00",
		churchTimezone: "America/Chicago",
	});
	await f.admin.execute(sql`UPDATE account SET personal_timezone=NULL WHERE id=${casey.id}::uuid`);
});

test("AC:ADR1-012 Casey marks a milestone done; it waits; Ana confirms it; Ana cannot record Casey's milestones in one step", async () => {
	const view = await mine();
	if (view.status !== "linked") throw Error("not linked");
	const vision = milestoneOf(view.enrollments[0]!.milestones, "Present your vision to the sending church leadership");
	const mark = { enrollmentId: caseyEnrollment, milestoneId: vision.id };
	assert.deepEqual(ok(await residentWriter.markMilestone(f.db, await authority(casey), mark)), { outcome: "changed" });
	assert.deepEqual(ok(await residentWriter.markMilestone(f.db, await authority(casey), mark)), { outcome: "noop" });
	const waiting = await mine();
	const today = waiting.status === "linked" ? waiting.today : "";
	const caseySees = () =>
		mine().then((v) =>
			v.status === "linked" ? milestoneOf(v.enrollments[0]!.milestones, vision.title).completion : "gone",
		);
	assert.deepEqual(await caseySees(), { completedOn: today, confirmedOn: null, source: "resident" });
	const anaSees = async () => milestoneOf((await enrollment(ana)).milestones, vision.title).completion;
	assert.deepEqual(await anaSees(), {
		completedOn: today,
		confirmedOn: null,
		recorder: "Casey Lee",
		confirmer: null,
		source: "resident",
	});
	assert.equal((await programWriter.confirmMilestone(f.db, await authority(dana), mark)).status, "refused");
	assert.deepEqual(ok(await programWriter.confirmMilestone(f.db, await authority(ana), mark)), { outcome: "changed" });
	assert.deepEqual(ok(await programWriter.confirmMilestone(f.db, await authority(ana), mark)), { outcome: "noop" });
	assert.deepEqual(await caseySees(), { completedOn: today, confirmedOn: today, source: "resident" });
	assert.equal((await anaSees())?.confirmer, "Ana");

	const prospectus = milestoneOf(view.enrollments[0]!.milestones, "Write a church planting prospectus");
	const one = await programWriter.recordMilestone(f.db, await authority(ana), {
		enrollmentId: caseyEnrollment,
		milestoneId: prospectus.id,
		completedOn: "2026-10-12",
	});
	assert.deepEqual(one, { status: "refused", refusal: { code: "linked_resident" } });
	assert.equal(
		(await residentWriter.markMilestone(f.db, await authority(casey), { ...mark, milestoneId: randomUUID() })).status,
		"refused",
	);
	assert.equal((await residentWriter.markMilestone(f.db, await authority(rae), mark)).status, "refused");
});

test("AC:ADR1-012 Casey sees Ana's feedback on her own assignment and none written for Jordan", async () => {
	const view = await mine();
	if (view.status !== "linked") throw Error("not linked");
	const preach = milestoneOf(view.enrollments[0]!.milestones, "Preach on a Sunday");
	for (const [enrollmentId, body] of [
		[caseyEnrollment, "Clear outline, Casey. Slow down in the second half."],
		[jordanEnrollment, "Jordan, tighten the opening story."],
	])
		ok(
			await programWriter.addFeedback(f.db, await authority(ana), {
				feedbackId: randomUUID(),
				enrollmentId,
				milestoneId: preach.id,
				body,
			}),
		);
	const after = await mine();
	if (after.status !== "linked") throw Error("not linked");
	const feedback = milestoneOf(after.enrollments[0]!.milestones, "Preach on a Sunday").feedback;
	assert.deepEqual(
		feedback.map((x) => [x.writer, x.body]),
		[["Ana", "Clear outline, Casey. Slow down in the second half."]],
	);
	assert.ok(!JSON.stringify(after).includes("Jordan"));
});

test("AC:ADR1-014 foundations: not shared, then a count of the six once Casey shares them, never her reading rows", async () => {
	const foundations = (await import("../../../docs/reference/discovery-foundations.json", { with: { type: "json" } }))
		.default.articles;
	for (const a of foundations.slice(0, 2)) {
		const rev = randomUUID();
		await f.admin.execute(
			sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${a.id},'article',${a.slug},${GLOBAL}) ON CONFLICT DO NOTHING`,
		);
		await revision(rev, a.id, GLOBAL, a.title, a.slug, release);
		await f.admin.execute(sql`INSERT INTO reading(account_id,article_id,last_revision_id,observed_fraction,completed_at,
		 completed_revision_id,completed_fraction,policy_version,last_read_meaningful_sequence,bookmarked)
		 VALUES(${casey.id},${a.id},${rev},1,clock_timestamp(),${rev},1,'v1',1,false)`);
	}
	const shown = await enrollment(ana);
	assert.deepEqual(shown.resident, { status: "linked", milestones: "shared", foundations: { status: "not_shared" } });
	await share({ shareFoundations: true, shareMilestones: true });
	const counted = await enrollment(ana);
	assert.deepEqual(counted.resident, {
		status: "linked",
		milestones: "shared",
		foundations: { status: "shared", completed: 2, total: 6 },
	});
	const text = JSON.stringify(counted);
	for (const a of foundations) assert.ok(!text.includes(a.title), a.title);
});

test("AC:ADR1-003 AC:ADR1-014 linked resident Casey sees her sharing change saved and only Ana's recorded milestone stays visible to staff", async () => {
	const before = await linkRow();
	assert.ok(before?.shareMilestones);
	const choices = { shareFoundations: true, shareMilestones: false };
	await share(choices);
	const shownSharing = await residentSharing(before.id);
	assert.ok(shownSharing);
	assert.equal(shownSharing.status, "active");
	assert.deepEqual(shownSharing.choices, choices);
	const saved = await linkRow();
	assert.ok(saved);
	assert.equal(saved.id, before.id);
	assert.equal(saved.shareFoundations, shownSharing.choices.shareFoundations);
	assert.equal(saved.shareMilestones, shownSharing.choices.shareMilestones);
	const shown = await enrollment(ana);
	assert.deepEqual(shown.resident, {
		status: "linked",
		milestones: "not_shared",
		foundations: { status: "shared", completed: 2, total: 6 },
	});
	assert.deepEqual(
		shown.milestones.map((m) => [m.title, m.completion?.source ?? null]),
		[
			["Present your vision to the sending church leadership", null],
			["Write a church planting prospectus", null],
			["Preach on a Sunday", "program_leader"],
		],
	);
	assert.equal(milestoneOf(shown.milestones, "Preach on a Sunday").completion?.completedOn, "2026-10-12");
	assert.equal(shown.status, "active");
	assert.equal(shown.stage.label, "Assimilating");
	const view = await mine();
	assert.equal(
		view.status === "linked" &&
			milestoneOf(view.enrollments[0]!.milestones, "Present your vision to the sending church leadership").completion
				?.source,
		"resident",
	);
	const prospectus =
		view.status === "linked"
			? milestoneOf(view.enrollments[0]!.milestones, "Write a church planting prospectus")
			: null;
	ok(
		await residentWriter.markMilestone(f.db, await authority(casey), {
			enrollmentId: caseyEnrollment,
			milestoneId: prospectus!.id,
		}),
	);
	assert.equal(
		(
			await programWriter.confirmMilestone(f.db, await authority(ana), {
				enrollmentId: caseyEnrollment,
				milestoneId: prospectus!.id,
			})
		).status,
		"refused",
	);
});

test("AC:WP007-API-MUL-003 withdrawing one of two shared choices hides only that one, moves the consent state once and shares no private document", async () => {
	await share({ shareFoundations: true, shareMilestones: true });
	const own = "Present your vision to the sending church leadership";
	const title = "Casey's private prospectus";
	const documentId = randomUUID();
	await f.admin.execute(sql`INSERT INTO document(id,tenant_id,kind,title)
		VALUES(${documentId},${casey.id}::uuid,'native',${title})`);
	const reviewed = (await linkRow())!;
	const shown = await enrollment(ana);
	assert.deepEqual(shown.resident, {
		status: "linked",
		milestones: "shared",
		foundations: { status: "shared", completed: 2, total: 6 },
	});
	const audits = async () =>
		(await f.admin.execute(sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${reviewed.id}::uuid`))
			.rows[0]!.n as number;
	const audited = await audits();
	const command = {
		requestKey: randomUUID(),
		expectedRevision: reviewed.revision,
		input: {
			linkId: reviewed.id,
			expectedConsentRevision: reviewed.consent,
			choices: { shareFoundations: false, shareMilestones: true },
		},
	};
	assert.deepEqual(await asResident("residency.setSharing", command), { status: "committed" });
	assert.deepEqual(await asResident("residency.setSharing", command), { status: "committed" });
	const saved = (await linkRow())!;
	assert.equal(saved.consent, String(Number(reviewed.consent) + 1));
	await assert.rejects(asResident("residency.setSharing", { ...command, requestKey: randomUUID() }), /stale_revision/);
	await assert.rejects(
		gatedTransaction(f.db, async (tx) => {
			const owner = { kind: "account" as const, id: accountId.parse(rae.id) };
			if (!(await RequestActor.claimWrite(tx, rae.session, owner))) throw Error("no_authority");
			return adapter["residency.setSharing"](tx, rae.session, owner, {
				...command,
				requestKey: randomUUID(),
				expectedRevision: saved.revision,
				input: { ...command.input, expectedConsentRevision: saved.consent },
			});
		}),
		/unavailable/,
	);
	assert.deepEqual(await linkRow(), saved);
	assert.equal(await audits(), audited + 1, "one change, however often it is sent or refused");
	for (const reader of [ana, dana, luis]) {
		const after = await enrollment(reader);
		assert.deepEqual(after.resident, {
			status: "linked",
			milestones: "shared",
			foundations: { status: "not_shared" },
		});
		assert.equal(milestoneOf(after.milestones, own).completion?.source, "resident");
		for (const read of [after, await record(dana)]) assert.equal(JSON.stringify(read).includes(title), false);
	}
	await share({ shareFoundations: true, shareMilestones: false });
});

test("a new version keeps Casey's own marks on carried milestones, and shows them to Ana only while she shares", async () => {
	const p = ok(await readProgram(f.db, await authority(ana), { programId: program }));
	const v = p.published!;
	const saved = ok(
		await programWriter.savePlan(f.db, await authority(ana), {
			programId: program,
			expectedRevision: p.revision,
			plan: {
				rhythm: v.rhythm,
				expectedMonths: v.expectedMonths,
				stages: v.stages.map((s) => ({ label: s.label, minMonths: s.minMonths, maxMonths: s.maxMonths })),
				milestones: v.milestones.map((m) => ({
					lineage: m.lineage,
					title: m.title,
					description: m.description,
					handsOn: m.handsOn,
				})),
				readings: v.readings.map((r) => ({ revisionId: r.revisionId })),
			},
		}),
	);
	ok(
		await programWriter.publishVersion(f.db, await authority(ana), {
			programId: program,
			expectedRevision: saved.revision,
		}),
	);
	const r = ok(await readVersionReview(f.db, await authority(ana), { enrollmentId: caseyEnrollment }));
	assert.deepEqual(r.carried, ["Preach on a Sunday"]);
	const both = ok(
		await readVersionReviews(f.db, await authority(ana), {
			programId: program,
			enrollmentIds: [caseyEnrollment, jordanEnrollment],
		}),
	);
	assert.deepEqual(
		both.map((b) => [b.name, b.carried]),
		[
			["Casey Lee", ["Preach on a Sunday"]],
			["Jordan Price", []],
		],
	);
	ok(
		await programWriter.applyVersion(f.db, await authority(ana), {
			enrollmentId: caseyEnrollment,
			versionId: r.versionId,
			stageId: r.stageId,
			basis: r.basis,
		}),
	);
	const view = await mine();
	if (view.status !== "linked") throw Error("not linked");
	const own = view.enrollments[0]!.milestones;
	const vision = milestoneOf(own, "Present your vision to the sending church leadership");
	const prospectus = milestoneOf(own, "Write a church planting prospectus");
	assert.equal(vision.completion?.source, "resident");
	assert.notEqual(vision.completion?.confirmedOn, null);
	assert.deepEqual([prospectus.completion?.source, prospectus.completion?.confirmedOn], ["resident", null]);
	assert.equal(milestoneOf(own, "Preach on a Sunday").completion?.source, "program_leader");
	const mark = { enrollmentId: caseyEnrollment, milestoneId: vision.id };
	assert.deepEqual(ok(await residentWriter.markMilestone(f.db, await authority(casey), mark)), { outcome: "noop" });
	await share({ shareFoundations: true, shareMilestones: true });
	const shown = await enrollment(ana);
	assert.equal(shown.versionNumber, 2);
	assert.deepEqual(
		shown.milestones.map((m) => [m.title, m.completion?.source ?? null, m.completion?.confirmedOn === null]),
		[
			["Present your vision to the sending church leadership", "resident", false],
			["Write a church planting prospectus", "resident", true],
			["Preach on a Sunday", "program_leader", false],
		],
	);
	const confirm = { enrollmentId: caseyEnrollment, milestoneId: prospectus.id };
	assert.deepEqual(ok(await programWriter.confirmMilestone(f.db, await authority(ana), confirm)), {
		outcome: "changed",
	});
	assert.deepEqual(ok(await programWriter.confirmMilestone(f.db, await authority(ana), confirm)), { outcome: "noop" });
});

test("AC:ADR1-014 church reading opens only from Casey's own list; another church article does not; unpublished reads unavailable", async () => {
	const view = await mine();
	if (view.status !== "linked") throw Error("not linked");
	const team = view.enrollments[0]!.readings.find((r) => r.source === "organization")!;
	const opened = ok(await readResidentReading(f.db, await authority(casey), { readingId: team.id }));
	assert.deepEqual(opened.status === "available" && [opened.title, opened.organizationName], [
		"Building a launch team at Grace",
		"Grace Austin",
	]);
	assert.deepEqual(ok(await readResidentReading(f.db, await authority(casey), { readingId: randomUUID() })), {
		status: "unavailable",
	});
	assert.deepEqual(ok(await readResidentReading(f.db, await authority(rae), { readingId: team.id })), {
		status: "unavailable",
	});
	await f.admin.execute(
		sql`UPDATE article_editor_state SET state='hide' WHERE organization_id=${grace.id}::uuid AND article_id=${articles.team}::uuid`,
	);
	const after = await mine();
	const item = after.status === "linked" ? after.enrollments[0]!.readings.find((r) => r.id === team.id) : null;
	assert.equal(item?.available, false);
	assert.deepEqual(ok(await readResidentReading(f.db, await authority(casey), { readingId: team.id })), {
		status: "unavailable",
	});
});

test("INV-lock-order: a resident's sharing change or leave from a stale revision, in a transaction whose gate is not bound yet, locks her account before the residency link", async (t) => {
	const owner = { kind: "account" as const, id: accountId.parse(casey.id) };
	const lock = (table: "account" | "residency_link", id: string, nowait = false) =>
		sql`SELECT 1 FROM ${sql.identifier(table)} WHERE id=${sql.param(id)} FOR NO KEY UPDATE${sql.raw(nowait ? " NOWAIT" : "")}`;
	const locked = async (table: "account" | "residency_link", id: string) => {
		try {
			await f.admin.execute(lock(table, id, true));
			return false;
		} catch (e) {
			if ((e as { cause?: { code?: string } }).cause?.code === "55P03") return true;
			throw e;
		}
	};
	for (const name of ["residency.setSharing", "residency.leave"] as const)
		await t.test(name, async () => {
			const l = (await linkRow())!;
			const input = {
				requestKey: randomUUID(),
				expectedRevision: String(BigInt(l.revision) + 1n),
				input: {
					linkId: l.id,
					expectedConsentRevision: l.consent,
					...(name === "residency.setSharing" ? { choices: { shareFoundations: true, shareMilestones: true } } : {}),
				},
			};
			const order = [
				{ table: "account" as const, id: casey.id },
				{ table: "residency_link" as const, id: l.id },
			];
			for (const [step, held] of order.entries()) {
				let write!: Promise<unknown>;
				await f.admin.transaction(async (hold) => {
					await hold.execute(lock(held.table, held.id));
					const holder = ((await hold.execute(sql`SELECT pg_backend_pid() AS pid`)).rows[0] as { pid: number }).pid;
					write = gatedTransaction(f.db, (tx) => adapter[name](tx, casey.session, owner, input)).catch(
						(reason: Error) => ({ refused: reason.message }),
					);
					await waitingOnLock(f.db, { blockedBy: holder });
					const other = order[1 - step]!;
					assert.equal(
						await locked(other.table, other.id),
						step === 1,
						`while it waits on the ${held.table}, the write holds the ${other.table} only if it comes earlier`,
					);
				});
				assert.deepEqual(await write, { refused: "stale_revision" });
			}
			assert.deepEqual(await linkRow(), l);
		});
});

test("AC:ADR1-013 My residency drops a program its director ended; other programs, the link and sharing stay, no notice is sent and the resident's mark is refused", async () => {
	const second = randomUUID();
	const p = ok(
		await programWriter.createProgram(f.db, await authority(dana), {
			programId: second,
			kind: "apprenticeship",
			name: "Grace Apprenticeship",
			directorSeatId: (
				await f.admin.execute(sql`SELECT director_seat_id AS id FROM development_program
				WHERE id=${program}`)
			).rows[0]!.id as string,
			plan: {
				rhythm: "weekly",
				expectedMonths: 6,
				stages: [{ label: "Starting", minMonths: 1, maxMonths: 2 }],
				milestones: [],
				readings: [],
			},
		}),
	);
	ok(
		await programWriter.publishVersion(f.db, await authority(ana), { programId: second, expectedRevision: p.revision }),
	);
	const published = ok(await readProgram(f.db, await authority(dana), { programId: second })).published!;
	const enrollInSecond = async (enrollmentId: string) =>
		ok(
			await programWriter.enroll(f.db, await authority(dana), {
				enrollmentId,
				programId: second,
				personId: caseyPerson,
				cohort: "Fall 2026",
				startedOn: "2026-10-01",
				expectedEndOn: "2027-12-31",
				stageId: published.stages[0]!.id,
				nextMeetingAt: "2026-12-01T19:00:00",
			}),
		);
	const ids = async () => {
		const view = await mine();
		assert.equal(view.status, "linked");
		return view.status === "linked" ? view.enrollments.map((e) => e.id) : [];
	};
	const facts = async () =>
		(
			await f.admin
				.execute(sql`SELECT (SELECT to_jsonb(l) FROM residency_link l WHERE l.account_id=${casey.id}) AS link,
				(SELECT count(*) FROM job)::int AS jobs`)
		).rows[0];
	const enrollmentId = randomUUID();
	await enrollInSecond(enrollmentId);
	assert.deepEqual((await ids()).sort(), [caseyEnrollment, enrollmentId].sort());
	const before = await facts();
	for (const [id, left] of [
		[enrollmentId, [caseyEnrollment]],
		[caseyEnrollment, []],
	] as const) {
		const e = await enrollment(ana, id);
		ok(
			await programWriter.endEnrollment(f.db, await authority(ana), {
				enrollmentId: id,
				expectedRevision: e.revision,
				outcome: id === enrollmentId ? "completed" : "withdrawn",
			}),
		);
		assert.deepEqual(await ids(), left);
	}
	assert.deepEqual(await facts(), before);
	const ended = await enrollment(ana);
	assert.equal(ended.resident.status, "linked");
	const open = ended.milestones.find((m) => !m.completion) ?? ended.milestones[0]!;
	const refused = await residentWriter.markMilestone(f.db, await authority(casey), {
		enrollmentId: caseyEnrollment,
		milestoneId: open.id,
	});
	assert.deepEqual(refused, { status: "refused", refusal: { code: "unavailable" } });
	await f.admin.execute(sql`UPDATE development_enrollment SET status='active' WHERE id=${caseyEnrollment}`);

	const raced = await enrollment(ana);
	let held!: () => void, release!: () => void;
	const locked = new Promise<void>((r) => (held = r));
	const released = new Promise<void>((r) => (release = r));
	const holder = f.admin.transaction(async (tx) => {
		await tx.execute(sql`UPDATE development_enrollment SET status='completed' WHERE id=${caseyEnrollment}`);
		held();
		await released;
	});
	await locked;
	const waiting = residentWriter.markMilestone(f.db, await authority(casey), {
		enrollmentId: caseyEnrollment,
		milestoneId: open.id,
	});
	await waitingOnLock(f.db, { count: 1 });
	release();
	await holder;
	assert.deepEqual(await waiting, { status: "refused", refusal: { code: "unavailable" } });
	assert.deepEqual((await enrollment(ana)).milestones, raced.milestones);
	await f.admin.execute(sql`UPDATE development_enrollment SET status='active' WHERE id=${caseyEnrollment}`);
});

test("AC:ADR1-003 AC:ADR1-013 linked resident Casey sees confirmation she left and Grace Austin keeps its own facts", async () => {
	const l = (await linkRow())!;
	assert.deepEqual(
		await asResident("residency.leave", {
			requestKey: randomUUID(),
			expectedRevision: l.revision,
			input: { linkId: l.id, expectedConsentRevision: l.consent },
		}),
		{ status: "committed" },
	);
	assert.deepEqual(await residentSharing(l.id), { status: "ended", linkId: l.id });
	assert.equal(await linkRow(), undefined);
	const ended = await mine();
	assert.equal(ended.status, "ended");
	assert.deepEqual("history" in ended ? ended.history.map((h) => h.kind) : [], ["left", "linked"]);
	assert.deepEqual(await discoveries(casey), [fresh]);
	assert.equal(await entryOf(casey), "discovery");
	assert.equal(await navLink(casey), null);
	assert.deepEqual((await record(luis)).residency, { status: "not_linked" });
	const shown = await enrollment(ana);
	assert.deepEqual(shown.resident, { status: "not_linked" });
	assert.equal(shown.status, "active");
	assert.equal((await accountState()).seats, 0);
	const vision = milestoneOf(shown.milestones, "Present your vision to the sending church leadership");
	assert.equal(vision.completion, null);
	const recordAs = (milestoneId: string) =>
		authority(ana).then((a) =>
			programWriter.recordMilestone(f.db, a, { enrollmentId: caseyEnrollment, milestoneId, completedOn: "2026-10-16" }),
		);
	assert.deepEqual(ok(await recordAs(vision.id)), { outcome: "changed" });
	assert.deepEqual(ok(await recordAs(vision.id)), { outcome: "noop" });
	const recorded = await enrollment(ana);
	assert.deepEqual(milestoneOf(recorded.milestones, vision.title).completion, {
		completedOn: "2026-10-16",
		confirmedOn: recorded.today,
		recorder: "Ana",
		confirmer: "Ana",
		source: "program_leader",
	});
	const preach = milestoneOf(recorded.milestones, "Preach on a Sunday");
	assert.deepEqual(ok(await recordAs(preach.id)), { outcome: "noop" });
	assert.equal(milestoneOf((await enrollment(ana)).milestones, preach.title).completion?.completedOn, "2026-10-12");
	const reading = (await f.admin.execute(sql`SELECT id FROM development_reading LIMIT 1`)).rows[0]!.id as string;
	assert.deepEqual(ok(await readResidentReading(f.db, await authority(casey), { readingId: reading })), {
		status: "unavailable",
	});
});

test("AC:ADR1-004 Rae already in Discovery accepts a link: her one Discovery space keeps its answers and revision", async () => {
	const raePerson = randomUUID();
	const board = ok(await readPipelineBoard(f.db, await authority(dana), {}));
	ok(
		await pipelineWriter.addPerson(f.db, await authority(dana), {
			personId: raePerson,
			displayName: "Rae",
			email: rae.email,
			responsibleSeatId: null,
			stageId: board.stages.find((s) => s.label === "Potential leader")!.id,
		}),
	);
	await f.admin.execute(sql`INSERT INTO discovery(id,account_id,revision,lead_answer,journey_answer,launch_answer)
	 VALUES(${randomUUID()},${rae.id}::uuid,3,'yes','discerning','no_date')`);
	const kept = [
		{ ...fresh, revision: "3", lead_answer: "yes", journey_answer: "discerning", launch_answer: "no_date" },
	];
	const sent = await f.invitations.inviteResident(await authority(luis), {
		requestKey: randomUUID(),
		expectedRevision: (await record(luis, raePerson)).organizationRevision,
		input: { organization: grace, personId: raePerson, recipientEmail: rae.email },
	});
	const invitation = {
		invitationId: sent.invitation.invitationId as string,
		proof: await f.proof(sent.invitation.invitationId),
	};
	const accepted = await f.invitations.respondResident(
		rae.session,
		claim(invitation, { decision: "accept", choices: { shareFoundations: false, shareMilestones: false } }),
	);
	assert.equal(accepted.status, "accepted");
	assert.deepEqual(await discoveries(rae), kept);
	assert.equal(await entryOf(rae), "discovery");
});

const churchDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());

test("a resident who also holds a church plant seat opens My residency from that seat, and the director's and resident's History name each link event with its church day", async () => {
	const seed = seeds(f.admin);
	const plant = await seed.plant({ name: "Harvest Point" });
	const seated = await seed.actor(plant, "member", { email: "mo@example.test", user: { name: "Mo Reyes" } });
	const mo = { id: seated.id, session: seated.session, email: "mo@example.test" };
	const moPerson = randomUUID();
	const board = ok(await readPipelineBoard(f.db, await authority(dana), {}));
	ok(
		await pipelineWriter.addPerson(f.db, await authority(dana), {
			personId: moPerson,
			displayName: "Mo Reyes",
			email: mo.email,
			responsibleSeatId: null,
			stageId: board.stages.find((s) => s.label === "Potential leader")!.id,
		}),
	);
	const send = async () => {
		const sent = await f.invitations.inviteResident(await authority(luis), {
			requestKey: randomUUID(),
			expectedRevision: (await record(luis, moPerson)).organizationRevision,
			input: { organization: grace, personId: moPerson, recipientEmail: mo.email },
		});
		return { invitationId: sent.invitation.invitationId as string, proof: await f.proof(sent.invitation.invitationId) };
	};
	const first = await send();
	const pending = (await record(luis, moPerson)).residency;
	assert.equal(pending.status, "pending");
	if (pending.status !== "pending") return;
	await f.invitations.revoke(await authority(luis), {
		requestKey: randomUUID(),
		expectedRevision: pending.revision,
		input: { invitationId: first.invitationId },
	});
	const second = await send();
	const accepted = await f.invitations.respondResident(
		mo.session,
		claim(second, { decision: "accept", choices: { shareFoundations: false, shareMilestones: true } }),
	);
	assert.equal(accepted.status, "accepted");

	const linked = ok(await readMyResidency(f.db, await authority(mo)));
	assert.equal(linked.status, "linked");
	const day = churchDay();
	const linkEvents = async () =>
		(await record(luis, moPerson)).history.filter((h) => h.kind !== "placed").map((h) => [h.kind, h.actor, h.on]);
	assert.deepEqual(await linkEvents(), [
		["residency_linked", "Mo Reyes", day],
		["residency_invited", "Luis", day],
		["residency_revoked", "Luis", day],
		["residency_invited", "Luis", day],
	]);
	if (linked.status !== "linked") return;
	assert.deepEqual(
		linked.history.map((h) => [h.kind, h.on, h.organizationName]),
		[["linked", day, "Grace Austin"]],
	);

	const self = { kind: "account" as const, id: accountId.parse(mo.id) };
	const link = (
		await f.admin.execute(
			sql`SELECT id,revision::text AS revision,consent_revision::text AS consent FROM residency_link WHERE account_id=${mo.id}::uuid`,
		)
	).rows[0] as { id: string; revision: string; consent: string };
	await gatedTransaction(f.db, async (tx) => {
		if (!(await RequestActor.claimWrite(tx, mo.session, self))) throw Error("unavailable");
		return adapter["residency.leave"](tx, mo.session, self, {
			requestKey: randomUUID(),
			expectedRevision: link.revision,
			input: { linkId: link.id, expectedConsentRevision: link.consent },
		});
	});
	assert.deepEqual((await linkEvents())[0], ["residency_left", "Mo Reyes", day]);
	const ended = ok(await readMyResidency(f.db, await authority(mo)));
	assert.equal(ended.status, "ended");
	if (ended.status !== "ended") return;
	assert.deepEqual(
		ended.history.map((h) => [h.kind, h.on, h.organizationName]),
		[
			["left", day, "Grace Austin"],
			["linked", day, "Grace Austin"],
		],
	);
});
