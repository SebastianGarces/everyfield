import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { before, after } from "node:test";
import {
	cancelTurn,
	listConversations,
	projectError,
	readConversation,
	retryTurn,
	submitTurn,
} from "../../../packages/evry/src/index.ts";
import { seeds } from "../../support/fixture.mts";
import { ACTOR_SPECS, PLANT, seedGolden } from "../evals/golden-church.mts";
import { linkResident, PEOPLE, seedPipeline, sessionOf } from "../evals/pipeline-church.mts";
import { admin, db, freshActor, png, sql, teardown } from "./support.mts";
import { attach, conversation } from "./attached.mts";
import { signedOut, panelSettings } from "./signed-out.mts";

async function viewer(session: string) {
	const who = await freshActor(session);
	assert.ok(who);
	return who;
}

async function participants() {
	await seedGolden(admin);
	await seedPipeline(admin, db);
	const leaders =
		await admin.execute(sql`SELECT p.linked_account_id FROM team t JOIN person p ON p.id=t.leader_person_id
 WHERE t.plant_id=${PLANT} AND t.archived_at IS NULL AND p.linked_account_id=${ACTOR_SPECS.member.account}`);
	assert.ok(leaders.rows.length, "The golden church Member must lead a team");
	const seed = seeds(admin);
	const member = await seed.actor({ kind: "plant", id: PLANT }, "member");
	const discovery = await seed.actor();
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${discovery.id})`);
	const triage = await seed.actor(null, "member", { account: { registration_kind: "planter" } });
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${triage.id},'feedback_triage')`);
	const resident = await linkResident(admin, PEOPLE.casey, "Casey");
	const session = randomUUID();
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) SELECT ${session},auth_user_id,${randomUUID()},now()+interval '1 day' FROM account WHERE id=${resident}`,
	);
	return {
		Owner: await viewer(ACTOR_SPECS.owner.session),
		Admin: await viewer(ACTOR_SPECS.admin.session),
		ML: await viewer(ACTOR_SPECS.member.session),
		MB: await viewer(member.session),
		OD: await viewer(sessionOf("dana")),
		OM: await viewer(sessionOf("ben")),
		RD: await viewer(sessionOf("ana")),
		DS: await viewer(discovery.session),
		RS: await viewer(session),
		TR: await viewer(triage.session),
		XT: await viewer(ACTOR_SPECS.other.session),
		SO: null,
	};
}
let people: Awaited<ReturnType<typeof participants>>;
before(async () => {
	people = await participants();
});
after(teardown);

const key = () => ({ requestKey: randomUUID() });
const text = "Hope Fellowship private planning";
const question = () => ({ ...key(), text });
const samples = [
	["photo", "plan.png", png],
	["file", "plan.csv", "name\nCasey"],
] as const;

function plain(error: ReturnType<typeof projectError>, code: string) {
	const { correlationId, ...shown } = error;
	assert.match(correlationId, /^[a-f0-9-]{36}$/);
	assert.deepEqual(shown, { code, retry: "never", outcome: "refused" });
}
async function denied(action: Promise<unknown>, code: string) {
	await assert.rejects(action, (e) => {
		plain(projectError(e), code);
		return true;
	});
}
async function unavailable(...args: Parameters<typeof signedOut>) {
	const response = await signedOut(...args);
	assert.equal(response.status, 403);
	const body = await response.json();
	assert.deepEqual(Object.keys(body), ["error"]);
	plain(body.error, "access_denied");
}

for (const [role, label] of [
	["ML", "team-leading Member"],
	["MB", "Member"],
	["OD", "organization director"],
	["OM", "organization staff"],
	["RD", "residency director"],
	["DS", "Discovery planter"],
	["RS", "linked resident"],
	["XT", "other Owner"],
	["SO", "signed-out visitor"],
	["TR", "feedback triager"],
] as const) {
	test(`INV-tenancy: EVRY.06.${role} ${label} cannot attach a church photo or file`, async () => {
		const who = people[role];
		const member = role === "ML" || role === "MB";
		const author = member ? people[role] : people.Owner;
		const id = await conversation(author);
		const settings = await panelSettings(who);
		if (member)
			assert.deepEqual(settings, {
				context: "plant",
				accountId: author.accountId,
				role: "member",
				plant: people.Owner.owner,
			});
		else if (!who) assert.equal(settings, null);
		else if (role === "XT") {
			assert.equal(settings?.context === "plant" && settings.role, "owner");
			assert.equal(settings?.context === "plant" && settings.plant.id, ACTOR_SPECS.other.plant);
		} else if (role === "OD" || role === "OM" || role === "RD") {
			assert.equal(settings?.context === "organization" && settings.role, role === "OD" ? "owner" : "member");
		} else assert.equal(settings?.context, "account");
		for (const [, name, data] of samples) {
			if (who) await denied(attach(who, id, name, data), role === "XT" ? "not_found" : "access_denied");
			else await unavailable("attach", id, { name, byteLength: data.length });
		}
		const staged = await admin.execute(
			sql`SELECT id FROM file_object WHERE upload_key LIKE ${"evry-attachment/" + id + "/%"}`,
		);
		assert.deepEqual(staged.rows, []);
		await submitTurn(db, author, id, question());
		const page = await readConversation(db, author, id);
		assert.deepEqual(
			page.events.map((e) => e.body),
			[{ text, references: [] }],
		);
		await cancelTurn(db, author, id);
	});
}
for (const role of ["XT", "SO"] as const) {
	for (const [row, action] of [
		["01", "ask"],
		["02", "history"],
		["03", "retry"],
	] as const) {
		test(`INV-tenancy: EVRY.${row}.${role} ${action} unavailable without plant details`, async () => {
			const { Owner } = people;
			const who = people[role];
			const settings = await panelSettings(who);
			assert.notEqual(settings?.context === "plant" ? settings.plant.id : null, PLANT);
			const id = await conversation(Owner);
			await submitTurn(db, Owner, id, question());
			await cancelTurn(db, Owner, id);
			const before = await readConversation(db, Owner, id);
			assert.equal(before.events[0]?.body.text, text);
			if (!who) {
				if (action === "history") {
					await unavailable("history", id);
					await unavailable("list", id);
				} else await unavailable(action, id, action === "ask" ? question() : key());
			} else if (action === "ask") await denied(submitTurn(db, who, id, question()), "not_found");
			else if (action === "history") {
				await denied(readConversation(db, who, id), "not_found");
				assert.deepEqual((await listConversations(db, who, { search: "Hope Fellowship" })).items, []);
			} else await denied(retryTurn(db, who, id, key()), "not_found");
			assert.deepEqual(await readConversation(db, Owner, id), before);
			if (action === "retry") {
				assert.equal((await retryTurn(db, Owner, id, key())).replayed, false);
				await cancelTurn(db, Owner, id);
			}
		});
	}
}
for (const role of ["Owner", "Admin"] as const) {
	for (const [kind, name, data] of samples) {
		test(`INV-tenancy: ${role} sees the ${kind} ${name} on the saved message`, async () => {
			const who = people[role];
			assert.deepEqual(await panelSettings(who), {
				context: "plant",
				accountId: who.accountId,
				role: role.toLowerCase(),
				plant: people.Owner.owner,
			});
			const id = await conversation(who);
			const item = await attach(who, id, name, data);
			await submitTurn(db, who, id, { ...question(), attachments: [item] });
			const page = await readConversation(db, who, id);
			assert.deepEqual(
				page.events.map((e) => [e.kind, e.body.attachments]),
				[["user_message", [{ id: item.id, name }]]],
			);
			await cancelTurn(db, who, id);
		});
	}
}
