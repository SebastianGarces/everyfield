import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import {
	approveProposal,
	cancelProposal,
	readReview,
	reviseProposal,
	type EvryActor,
	type Proposal,
} from "../../../packages/evry/src/index.ts";
import { fixture } from "../../support/fixture.mts";
import { reviews } from "../adapters/review-support.mts";
import { ACTOR_SPECS, byName, PLANT, SEATS, seedHope } from "../evals/golden-church.mts";
import { linkResident, PEOPLE, seedPipeline, sessionOf } from "../evals/pipeline-church.mts";

const f = await fixture({ prefix: "evryreview" });
after(() => f.close());
const { admin } = f;
const db = f.pools.runtime;
const personId = byName("Maria Santos").id;
const { actorOf, prepare, approve } = reviews(db);

async function extraSession(account: string) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO auth_session(id,user_id,token,expires_at)
		SELECT ${id},auth_user_id,${randomUUID()},clock_timestamp()+interval '1 hour' FROM account WHERE id=${account}`);
	return actorOf(id);
}

async function reviewers() {
	await seedHope(admin);
	await seedPipeline(admin, db);
	await admin
		.execute(
			sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
		SELECT ${randomUUID()},${PLANT},'Welcome','active',100,id,'explicit' FROM person
		WHERE linked_account_id=${ACTOR_SPECS.member.account} AND plant_id=${PLANT} RETURNING id`,
		)
		.then((result) => assert.equal(result.rows.length, 1));
	const discovery = await f.actor(null);
	const resident = await linkResident(admin, PEOPLE.casey, "Casey Lee");
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id}),(${resident})`);
	const triager = await f.actor(null);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triager.id},'feedback_triage')`);
	// Retain an in-flight viewer from the proposal author's own session across sign-out.
	const visitor = await extraSession(ACTOR_SPECS.owner.account);
	await admin.execute(sql`DELETE FROM auth_session WHERE id=${visitor.session}`);
	return {
		ML: await actorOf(ACTOR_SPECS.member.session),
		MB: await actorOf(SEATS.ana.session),
		OD: await actorOf(ACTOR_SPECS.network.session),
		OM: await actorOf(sessionOf("ben")),
		RD: await actorOf(sessionOf("ana")),
		DS: await actorOf(discovery.session),
		RS: await extraSession(resident),
		XT: await actorOf(ACTOR_SPECS.other.session),
		SO: visitor,
		TR: await actorOf(triager.session),
		Owner: await actorOf(ACTOR_SPECS.owner.session),
		Admin: await actorOf(ACTOR_SPECS.admin.session),
	};
}
let seats: Awaited<ReturnType<typeof reviewers>>;
before(async () => {
	seats = await reviewers();
});
const city = async () =>
	(await admin.execute<{ city: string }>(sql`SELECT city FROM person WHERE id=${personId}`)).rows[0]!.city;
const operation = "people.updatePerson";
const actions = ["approve", "revise", "cancel"] as const;
function review(action: (typeof actions)[number], actor: EvryActor, p: Proposal) {
	switch (action) {
		case "approve":
			return approveProposal(db, actor, p.id, { revision: p.revision, digest: p.digest }, null);
		case "revise":
			return reviseProposal(db, actor, p.id, {
				operation,
				revision: p.revision,
				input: { personId, patch: { city: "Dallas" } },
			});
		case "cancel":
			return cancelProposal(db, actor, p.id);
	}
}
const excluded = {
	ML: "team-leading Member",
	MB: "Member",
	OD: "organization director",
	OM: "organization staff",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
for (const seat of Object.keys(excluded) as (keyof typeof excluded)[]) {
	for (const action of actions) {
		const row = action === "approve" ? "04" : "05";
		test(`INV-evry: EVRY.${row}.${seat} ${excluded[seat]} cannot ${action} — review unavailable, pending and unchanged`, async () => {
			const actor = seats[seat];
			const p = await prepare(seats.Owner, operation, { personId, patch: { city: "Waco" } });
			assert.equal(await city(), "Round Rock");
			await assert.rejects(readReview(db, actor, p.id), { code: "not_found" });
			await assert.rejects(review(action, actor, p), {
				code: action === "revise" && seat !== "XT" && seat !== "SO" ? "access_denied" : "not_found",
			});
			const saved = await readReview(db, seats.Owner, p.id);
			assert.deepEqual(
				[saved.status, saved.revision, saved.digest, saved.review, await city()],
				["pending", 1, p.digest, p.review, "Round Rock"],
			);
		});
	}
}
for (const role of ["Owner", "Admin"] as const) {
	for (const action of actions) {
		test(`INV-evry: ${role} can ${action} a pending city change`, async () => {
			const actor = seats[role];
			const initial = await city();
			const proposed = initial === "Round Rock" ? "Waco" : "Round Rock";
			const p = await prepare(actor, operation, { personId, patch: { city: proposed } });
			if (action === "approve") await approve(actor, p);
			else await review(action, actor, p);
			const saved = await readReview(db, actor, p.id);
			assert.deepEqual(
				[saved.status, saved.outcome, saved.revision],
				action === "approve"
					? ["approved", "completed", 1]
					: action === "revise"
						? ["pending", null, 2]
						: ["cancelled", null, 1],
			);
			assert.deepEqual(saved.review.changes, [
				{ field: "city", before: initial, after: action === "revise" ? "Dallas" : proposed },
			]);
			assert.equal(await city(), action === "approve" ? proposed : initial);
		});
	}
}
