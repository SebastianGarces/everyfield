import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";
import { eq, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const denied = (promise: Promise<unknown>) =>
	assert.rejects(promise, (e) => {
		assert.equal(codeOf(e), "invitation_unavailable");
		return true;
	});
const claim = (invitationId: string) => ({ requestKey: key(), expectedRevision: "1", input: { invitationId } });
const verified = (user: unknown, value: boolean) =>
	f.admin.execute(sql`UPDATE auth_user SET email_verified=${value} WHERE id=${user}`);

test("INV-invitations: a signed-in account is offered only the pending seat invitation sent to its own verified email, never its proof", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	const offer = (await f.invitations.offered(s.recipient.session))?.offer;
	assert.equal(offer?.status, "pending");
	assert.ok(offer?.status === "pending" && offer.subject.purpose === "seat");
	assert.equal(offer.invitationId, id);
	assert.equal(offer.subject.role, "member");
	assert.equal(offer.workspaceName, "Synthetic plant");
	assert.equal(JSON.stringify(offer).includes(i.proof), false);

	const stranger = await f.account("pending_domain");
	assert.equal(await f.invitations.offered(stranger.session), null);
	assert.equal(await f.invitations.offered(s.sender.session), null);

	await verified(s.recipient.user, false);
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
	await verified(s.recipient.user, true);
});

test("INV-acceptance: the offered seat invitation is accepted by its addressee without the proof, and by no one else", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	const stranger = await f.account("pending_domain");
	await denied(f.invitations.acceptOffered(stranger.session, claim(id)));
	await assert.rejects(
		f.invitations.acceptOffered(s.recipient.session, { ...claim(id), input: { invitationId: id, proof: i.proof } }),
	);

	const accepted = await f.invitations.acceptOffered(s.recipient.session, claim(id));
	assert.equal(accepted.status, "accepted");
	assert.equal(accepted.seat.role, "member");
	const seats = await f.admin.select().from(t.seat).where(eq(t.seat.account_id, s.recipient.id));
	assert.deepEqual(
		seats.map((r) => ({ plant: r.plant_id, role: r.role, invitation: r.invitation_id, ended: r.ended_at })),
		[{ plant: s.w.id, role: "member", invitation: id, ended: null }],
	);
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
});

test("INV-invitations: a revoked seat invitation is no longer offered", async () => {
	const s = await f.setup(),
		i = await f.invitation(s),
		id = i.result.invitation.invitationId;
	await f.invitations.revoke(await f.actor(s.sender.session), claim(id));
	assert.equal(await f.invitations.offered(s.recipient.session), null);
	await denied(f.invitations.acceptOffered(s.recipient.session, claim(id)));
});

test("INV-invitations: only the invitee sees the addressed offer and leaving it unanswered preserves it", async (suite) => {
	const s = await f.setup();
	const org = await f.workspace("sending_church");
	async function seated(workspace: typeof s.w, role: "owner" | "admin" | "member") {
		const account = await f.account();
		return { session: account.session, id: account.id, seat: await f.seat(account, workspace, role) };
	}
	const lead = await seated(s.w, "member");
	const person = key();
	await f.admin.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,
		commitment_state,pipeline_position,state,created_at,linked_account_id)
		VALUES(${person},${s.w.id},${s.w.id},'Team lead','other','leader','adult','unknown',1,'live',now(),${lead.id})`);
	await f.admin.execute(sql`INSERT INTO team(plant_id,name,state,sort_order,leader_person_id,leader_source)
		VALUES(${s.w.id},'Welcome','active',1,${person},'explicit')`);
	const director = await seated(org, "member");
	await f.admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		VALUES(${key()},${org.id},'residency','Residency',${director.seat},1)`);
	const planter = await f.account(),
		resident = await f.account(),
		triager = await f.account();
	await f.admin.insert(t.discovery).values({ id: key(), account_id: planter.id, revision: "1" });
	await f.admin.insert(t.affiliation).values({
		account_id: resident.id,
		organization_id: org.id,
		accepted_at: sql`now()`,
		share_people: false,
		share_meetings: false,
		share_tasks: false,
		share_ministry_teams: false,
		share_wiki: false,
		share_activity: false,
		shared_findings: false,
	});
	await f.admin.insert(t.platform_grant).values({ account_id: triager.id, capability: "feedback_triage" });
	const viewers = [
		["OW Owner", s.sender, "seated"],
		["AD Admin", await seated(s.w, "admin"), "seated"],
		["ML Member who leads a team", lead, "seated"],
		["MB Member", await seated(s.w, "member"), "seated"],
		["OD organization director", await seated(org, "owner"), "seated"],
		["OM organization staff member", await seated(org, "member"), "seated"],
		["RD residency director", director, "seated"],
		["DS Discovery planter", planter, "recipient"],
		["RS linked resident", resident, "linked"],
		["XT another church plant's Owner", await seated(await f.workspace(), "owner"), "seated"],
		["SO signed-out visitor", null, "signed_out"],
		["TR feedback triager", triager, "recipient"],
	] as const;

	const {
		proof,
		result: { invitation },
	} = await f.invitation(s);
	const target = eq(t.invitation.id, invitation.invitationId);
	const saved = async () => (await f.admin.select().from(t.invitation).where(target))[0];
	const original = await saved();
	assert.equal(original?.state, "pending");
	assert.equal(Date.parse(invitation.expiresAt) - original.created_at.getTime(), 30 * 86400000);
	const ownOffer = async () => (await f.invitations.offered(s.recipient.session))?.offer;
	const pending = await ownOffer();
	assert.ok(pending?.status === "pending" && pending.subject.purpose === "seat");
	assert.equal(pending.invitationId, invitation.invitationId);
	assert.equal(pending.expiresAt, invitation.expiresAt);
	assert.deepEqual(await saved(), original);

	for (const [role, viewer, fit] of viewers) {
		await suite.test(`SINV.06.${role} cannot decline or ignore another person's seat invitation (${fit})`, async () => {
			assert.deepEqual(await saved(), original);
			assert.deepEqual(await f.invitations.describe({ proof }), pending);
			if (viewer) {
				assert.equal(await f.invitations.offered(viewer.session), null);
				assert.deepEqual(await f.invitations.fit(viewer.session, { proof }), { fit });
			}
			assert.deepEqual(await saved(), original);
		});
	}

	await suite.test(
		"invitee leaves the seat invitation unanswered and it stays pending until the original 30-day expiry",
		async () => {
			assert.deepEqual(await ownOffer(), pending);
			assert.deepEqual(await saved(), original);
			for (const [age, status] of [
				[719, "pending"],
				[721, "expired"],
			] as const) {
				await f.admin
					.update(t.invitation)
					.set({ created_at: sql`now() - ${age} * interval '1 hour'` })
					.where(target);
				assert.equal((await f.invitations.describe({ proof })).status, status);
				assert.equal((await ownOffer())?.status, status === "pending" ? "pending" : undefined);
			}
		},
	);
});
