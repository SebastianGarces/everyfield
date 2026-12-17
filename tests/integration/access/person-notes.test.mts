import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { activitiesResult } from "../../../packages/contracts/src/people/index.ts";
import { person } from "./support.mts";
import { APP_ORIGIN, appCookie, appModule, closeAppPools, inRequest, useApp } from "../target/wp-056/security-web.mts";

const f = await fixture({ prefix: "person_notes", plant: { name: "Harvest Point" } });
const { admin } = f;
useApp(f.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await f.close();
});
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");
const people =
	await appModule<typeof import("../../../apps/web/src/features/people/actions.ts")>("features/people/actions.ts");

const timeline =
	await appModule<typeof import("../../../apps/web/src/features/people/read.ts")>("features/people/read.ts");

async function as<T>(actor: Actor | null, run: () => Promise<T>) {
	return inRequest(actor ? { cookie: await appCookie(admin, actor.session) } : {}, async () => {
		const viewer = await getViewer();
		if (actor) {
			assert.ok(viewer.authority?.actor.accountId === actor.id, "wrong active actor");
			assert.equal(viewer.authority.actor.context.owner.id, actor.selected.id, "wrong workspace");
		} else assert.equal(viewer.status, "unauthenticated");
		return run();
	});
}

async function roles() {
	const org = await f.organization();
	const OD = await f.actor(org),
		OM = await f.actor(org, "member"),
		RD = await f.actor(org, "member"),
		DS = await f.actor(),
		RS = await f.actor(),
		TR = await f.actor();
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${DS.id}),(${RS.id})`);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.id},'feedback_triage')`);
	await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
 SELECT ${key()},${org.id},'residency','Residency',id,1 FROM seat WHERE account_id=${RD.id}`);
	const p = await person(admin, org, RS.id),
		inv = key(),
		aff = key();
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,accepted_account_id,resident_person_id)
 VALUES(${inv},${org.id},'residency_link',${RS.email},${key()},'accepted',clock_timestamp(),${RS.id},${p})`);
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
 VALUES(${aff},${RS.id},${org.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,accepted_at,consent_revision,share_foundations,share_milestones,revision)
 VALUES(${key()},${org.id},${p},${RS.id},${aff},${inv},clock_timestamp(),1,true,false,1)`);
	const ML = await f.actor(f.tenant, "member");
	const leader = await person(admin, f.tenant, ML.id);
	await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${f.tenant.id},'Worship','active',1,${leader},'explicit')`);

	return { ML, MB: f.actors.member, OD, OM, RD, DS, RS, XT: await f.actor(await f.plant()), SO: null, TR };
}

async function writeNote(author: Actor) {
	const { personId } = ok(
		await as(author, () =>
			people.createPerson(key(), {
				displayName: "Alma Reyes",
				stage: "prospect",
				adultClassification: "adult",
			}),
		),
	);
	const { note } = ok(await as(author, () => people.addNote(key(), "1", { personId, body: "Original note" })));
	const input = { personId, noteId: note.id, reason: "Corrected entry" };
	const read = () =>
		as(author, async () => {
			const params = new URLSearchParams({ what: "activities", in: JSON.stringify({ personId, page: 1 }) });
			const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
			assert.equal(response.status, 200);
			const { items } = activitiesResult.parse(ok(await response.json()));
			return items.find((item) => item.id === note.id);
		});
	const original = await read();
	assert.ok(original?.kind === "note");
	assert.equal(original.body, "Original note");
	return {
		original,
		read,
		edit: () => people.editNote(key(), note.revision, { ...input, body: "Updated note" }),
		delete: () => people.deleteNote(key(), note.revision, input),
	};
}

const target = await writeNote(f.actors.owner);
for (const [role, actor] of Object.entries(await roles())) {
	const code = ["ML", "MB", "XT"].includes(role) ? "unavailable" : "access_denied";
	for (const [row, action] of [
		["NOTE.03", "edit"],
		["NOTE.04", "delete"],
	] as const) {
		test(`INV-person-notes: ${row}.${role} cannot ${action} the note (${code}) and it remains unchanged`, async () => {
			assert.deepEqual(await as(actor, target[action]), { status: "refused", code });
			assert.deepEqual(await target.read(), target.original);
		});
	}
}

for (const [role, author] of [
	["Owner", f.actors.owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-person-notes: ${role} edits their own note and sees the saved text`, async () => {
		const note = await writeNote(author);
		ok(await as(author, note.edit));
		const saved = await note.read();
		assert.ok(saved?.kind === "note");
		assert.equal(saved.body, "Updated note");
	});

	test(`INV-person-notes: ${role} deletes their own note and sees it removed`, async () => {
		const note = await writeNote(author);
		ok(await as(author, note.delete));
		assert.equal((await note.read())?.kind, "note_removed");
	});
}
