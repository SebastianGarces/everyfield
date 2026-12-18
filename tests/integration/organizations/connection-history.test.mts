import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { sessionId } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import * as S from "./support.mts";
import * as Q from "../../../packages/contracts/src/organizations/index.ts";
import {
	OrganizationRefusal,
	residencyLinks,
	readSentInvitations,
	readWithdrawnInvitation,
	subjectFacts,
} from "../../../packages/domain/src/organizations/index.ts";
import { liveAccess, readViewer, RequestActor } from "../../../packages/domain/src/access/index.ts";

import { organizationViewer } from "../../../apps/web/src/features/organizations/viewer.ts";

after(S.teardown);
type Tenant = Awaited<ReturnType<typeof S.tenant>>;
type Identity = Awaited<ReturnType<typeof S.identity>>;

const as = async (who: { session: string }) => {
	const found = await RequestActor.resolve(S.runtime, who.session as never);
	assert.ok(found instanceof RequestActor);
	return found;
};
const pairOf = (subject: Tenant | Identity, o: Tenant) =>
	"account" in subject
		? { kind: "discovery" as const, accountId: subject.account, organization: o }
		: { kind: "plant" as const, subject, organization: o };
const invite = async (by: Identity, subject: Tenant | Identity, o: Tenant, email: string) =>
	Q.invitationResult.parse(
		await S.call("associations.invite", by, S.command({ pair: pairOf(subject, o), recipientEmail: email })),
	);
type Invitation = ReturnType<typeof Q.invitationResult.parse>;
const accept = async (i: Invitation, by: Identity) => {
	const r = Q.acceptedInvitationResult.parse(
		await S.call(
			"associations.acceptInvitation",
			by,
			S.command({ invitationId: i.invitationId, proof: S.proofs.get(i.invitationId), decision: "accept" as const }),
		),
	);
	if (r.status !== "accepted") throw Error(r.status);
	return r.relationship;
};
const withdraw = (i: Invitation, by: Identity) =>
	S.call("associations.revokeInvitation", by, S.command({ invitationId: i.invitationId }, i.revision));
async function withdrawn(who: Identity, kind: "plant" | "sending_church" | "sending_network", scope: object) {
	const authority = await as(who);
	const viewer = {
		kind,
		session: who.session,
		accountId: who.account,
		selected: who.selected,
		canManage: true,
		access: liveAccess(authority),
	};
	return (await readSentInvitations(S.runtime, authority, viewer, scope)).withdrawn;
}
async function history(by: Identity, scope: object) {
	const h = Q.relationshipHistoryResult.parse(await S.call("associations.getHistory", by, scope));
	if (h.status !== "available") throw Error(h.status);
	return h;
}
async function setting() {
	const plant = await S.tenant("plant", "Harvest");
	const church = await S.tenant("sending_church", "First Church");
	const network = await S.tenant("sending_network", "North Network");
	return {
		plant,
		church,
		network,
		planter: await S.identity(plant, "owner"),
		pastor: await S.identity(church, "owner"),
		director: await S.identity(network, "owner"),
	};
}

test("withdrawing a pending network invitation is recorded as that invitation withdrawn, never as an ended connection or under another organization", async () => {
	const s = await setting();
	await accept(await invite(s.planter, s.plant, s.church, s.pastor.email), s.pastor);
	const pending = await invite(s.planter, s.plant, s.network, s.director.email);
	await withdraw(pending, s.planter);

	const items = (await history(s.planter, { plant: s.plant })).items;
	assert.deepEqual(
		items.map((i) => [i.event, i.pair.organization.id]),
		[["approved", s.church.id]],
	);
	const mine = await withdrawn(s.planter, "plant", { plant: s.plant });
	assert.deepEqual(
		mine.map((w) => [w.invitationId, w.pair.organization.id, w.actor]),
		[[pending.invitationId, s.network.id, { kind: "account", accountId: s.planter.account }]],
	);
	const theirs = await withdrawn(s.director, "sending_network", { organization: s.network });
	assert.deepEqual(
		theirs.map((w) => w.invitationId),
		[pending.invitationId],
	);
	assert.deepEqual(await withdrawn(s.pastor, "sending_church", { organization: s.church }), []);
});

test("an ended connection's history says which side ended it, newest first", async () => {
	const s = await setting();
	const link = await accept(await invite(s.planter, s.plant, s.church, s.pastor.email), s.pastor);
	await S.call(
		"associations.end",
		{ session: s.pastor.session, selected: s.church },
		S.command({ relationshipId: link.id, pair: link.pair, confirmed: true, reason: null }, link.revision),
	);
	const items = (await history(s.planter, { plant: s.plant })).items;
	assert.deepEqual(
		items.map((i) => [i.event, i.by, i.actor]),
		[
			["ended", "organization", { kind: "account", accountId: s.pastor.account }],
			["approved", "organization", { kind: "account", accountId: s.pastor.account }],
		],
	);
});

test("a withdrawn invitation's emailed link says it was withdrawn to anyone holding it, and only that link", async () => {
	const s = await setting();
	const pending = await invite(s.planter, s.plant, s.network, s.director.email);
	const proof = S.proofs.get(pending.invitationId)!;
	assert.equal(await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof }), null);
	await withdraw(pending, s.planter);
	assert.deepEqual(await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof }), {
		inviterDescription: "Harvest",
	});
	assert.equal(
		await readWithdrawnInvitation(S.runtime, { invitationId: pending.invitationId, proof: proof + "x" }),
		null,
	);
});

test("a Discovery account's connection dates use its own time zone, then the device's, never UTC by default", async () => {
	const explorer = await S.identity();
	const authority = await as(explorer);
	const viewer = {
		kind: "discovery" as const,
		session: explorer.session,
		accountId: explorer.account,
		selected: explorer.selected,
		canManage: true,
		access: liveAccess(authority),
	};
	assert.equal((await subjectFacts(S.runtime, viewer, "America/New_York")).zone, "America/New_York");
	await S.db.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${explorer.account}::uuid`);
	assert.equal((await subjectFacts(S.runtime, viewer, "America/New_York")).zone, "America/Chicago");
});

async function connectionViewers(plant: Tenant, church: Tenant) {
	const ML = await S.identity(plant, "member");
	await S.db.execute(sql`WITH leader AS (
		INSERT INTO person(tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,created_at,linked_account_id)
		VALUES(${plant.id},${plant.id},'Casey','other','prospect','unknown','unknown',0,'live',now(),${ML.account}) RETURNING id)
		INSERT INTO team(plant_id,name,state,sort_order,leader_source,leader_person_id)
		SELECT ${plant.id},'Hospitality','active',1,'explicit',id FROM leader`);
	const RD = await S.identity(church, "member");
	const program = await S.db
		.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		SELECT ${randomUUID()},organization_id,'residency','Residency',id,1 FROM seat WHERE account_id=${RD.account} RETURNING id`);
	assert.equal(program.rows.length, 1);
	const TR = await S.identity();
	await S.db.execute(sql`UPDATE account SET registration_kind='planter' WHERE id=${TR.account}`);
	await S.db.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.account},'feedback_triage')`);
	const DS = await S.identity();
	const RS = await S.identity();
	await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${DS.account}),(${RS.account})`);
	const link = await S.affiliation(RS.selected, church);
	const person = randomUUID(),
		invitation = randomUUID();
	await S.db.execute(sql`INSERT INTO person(id,tenant_id,organization_id,display_name,source,state,linked_account_id,
		created_at,revision) VALUES(${person},${church.id},${church.id},'Resident','other','live',${RS.account},now(),1)`);
	await S.db.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,
		accepted_account_id,resident_person_id) VALUES(${invitation},${church.id},'residency_link',${RS.email},
		${randomUUID()},'accepted',now(),${RS.account},${person})`);
	await S.db
		.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
		accepted_at,consent_revision,revision,share_foundations,share_milestones) VALUES(${randomUUID()},
		${church.id},${person},${RS.account},${link},${invitation},now(),1,1,true,true)`);
	return {
		ML,
		MB: await S.identity(plant, "member"),
		OM: await S.identity(church, "member"),
		RD,
		DS,
		RS,
		XT: await S.identity(await S.tenant("plant", "Third plant")),
		SO: { session: sessionId.parse(randomUUID()), selected: plant },
		TR,
	};
}

test("INV-tenancy: connection management and history stay with authorized participants", async (t) => {
	const s = await setting();
	const link = await accept(await invite(s.planter, s.plant, s.church, s.pastor.email), s.pastor);
	const other = await S.tenant("plant", "East");
	const owner = await S.identity(other);
	await accept(await invite(owner, other, s.network, s.director.email), s.director);
	const actors = await connectionViewers(s.plant, s.church);
	const local = { plant: s.plant },
		foreign = { plant: other };
	const before = await history(s.planter, local);
	assert.deepEqual(
		before.activeRelationships.map((r) => r.id),
		[link.id],
	);
	const names = { [s.church.id]: "First Church", [s.network.id]: "North Network", [s.plant.id]: "Harvest" };
	const screens: Record<string, object> = {};
	const add = async (key: string, actor: { session: Identity["session"] }, history: unknown) => {
		const session = await readViewer(S.runtime, actor.session);
		const who = organizationViewer({
			status: session?.registration ?? "unauthenticated",
			authority: session?.authority ?? null,
			discovery: session?.discovery ?? false,
		});
		if (key === "SO") assert.equal(who.kind, "signed_out");
		else assert.equal(who.kind, "viewer", key);
		const viewer = who.kind === "viewer" ? who.viewer : null;
		const residencies = viewer ? await residencyLinks(S.runtime, viewer) : [];
		screens[key] = {
			who: { kind: who.kind, viewer: viewer && { kind: viewer.kind, canManage: viewer.canManage } },
			residencies,
			history,
			names,
		};
	};
	await add("owner", s.planter, before);
	await add("director", s.pastor, await history(s.pastor, { organization: s.church }));
	await add("east", owner, await history(owner, foreign));
	const roles = {
		ML: "Member team lead",
		MB: "Member",
		OM: "organization staff",
		RD: "residency director",
		DS: "Discovery planter",
		RS: "linked resident",
		XT: "another plant's Owner",
		SO: "signed-out visitor",
		TR: "feedback triager",
	};
	const cases = [];
	for (const role of Object.keys(roles) as (keyof typeof roles)[]) {
		const actor = actors[role];
		const staff = role === "OM" || role === "RD";
		const member = role === "ML" || role === "MB";
		const read = (scope: object) => S.call("associations.getHistory", actor, scope);
		const current = await read(staff ? { organization: s.church } : local);
		await add(role, actor, current);
		const denied = member ? await read(foreign) : current;
		if (member) screens[role + "history"] = { ...screens[role], history: denied };
		cases.push({ role, actor, staff, member, denied });
	}
	const rendered = execFileSync(
		process.execPath,
		["--import", "tsx/esm", "../../tests/integration/organizations/connection-screen.mts"],
		{
			cwd: new URL("../../../packages/domain/", import.meta.url),
			env: { ...process.env, NODE_OPTIONS: "", TSX_TSCONFIG_PATH: "../../tests/unit/render.tsconfig.json" },
			input: JSON.stringify(screens),
			encoding: "utf8",
		},
	);
	const text: Record<string, string> = JSON.parse(rendered);
	assert.match(text.owner!, /Connected with First Church/);
	assert.match(text.owner!, /\bLeave\b/);
	assert.match(text.director!, /End connection/);
	assert.match(text.east!, /Connected with North Network/);
	for (const { role, actor, staff, member, denied } of cases) {
		const entry = role === "SO" ? /Sign in to continue\./ : role === "TR" ? /This page is not available/ : null;
		await t.test(`INV-tenancy: CONN.03.${role} ${roles[role]} cannot end the active connection`, async () => {
			const view = text[role]!;
			if (member) assert.match(view, /Connected with First Church/);
			if (staff) assert.match(view, /Connected with Harvest/);
			assert.match(view, entry ?? /Connections/);
			assert.doesNotMatch(view, /\bLeave\b|End connection/);
			await assert.rejects(
				S.call(
					"associations.end",
					actor,
					S.command({ relationshipId: link.id, pair: link.pair, confirmed: true, reason: null }, link.revision),
				),
				(e) =>
					role === "SO"
						? e instanceof Error && e.message === "unavailable"
						: e instanceof OrganizationRefusal && e.code === "unavailable",
			);
			assert.deepEqual(await history(s.planter, local), before);
		});
		if (staff) continue;
		await t.test(`INV-tenancy: CONN.04.${role} ${roles[role]} cannot read another plant's history`, () => {
			assert.deepEqual(denied, { status: "unavailable" });
			const view = text[member ? role + "history" : role]!;
			assert.match(view, entry ?? /This is not available/);
			assert.doesNotMatch(view, /Connected with|Connection with|North Network|First Church|Harvest/);
		});
	}
});
