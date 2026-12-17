import "../../../packages/domain/node_modules/tsx/dist/esm/index.mjs";
import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { activitiesResult } from "../../../packages/contracts/src/people/index.ts";
import { person } from "./support.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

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
type Handler = { GET: (request: Request) => Promise<Response> };
const timeline = await appModule<Handler>("features/people/read.ts");
type Reply = { status: "ok"; value: unknown } | { status: "refused"; code: string } | { status: "lost" };
async function read(personId: string): Promise<Reply> {
	const params = new URLSearchParams({ what: "activities", in: JSON.stringify({ personId, page: 1 }) });
	const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}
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
	return { OD, OM, RD, DS, RS, SO: null, TR };
}
async function seed(plant: typeof f.tenant, owner: Actor, MB: Actor, tag: string) {
	const ML = await f.actor(plant, "member");
	const leader = await person(admin, plant, ML.id);
	await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${plant.id},'Worship','active',1,${leader},'explicit')`);
	return as(owner, async () => {
		const { personId } = ok(
			await people.createPerson(key(), {
				displayName: tag + " Person",
				stage: "prospect",
				adultClassification: "adult",
			}),
		);
		const body = tag + " existing note";
		const { personRevision } = ok(await people.addNote(key(), "1", { personId, body }));
		return { owner, ML, MB, personId, body, personRevision };
	});
}

type Screen = Parameters<typeof html>[0];
const { PersonPage, PersonNotFound } = await appModule<{
	PersonPage: (props: object) => Promise<Screen>;
	PersonNotFound: () => unknown;
}>("features/people/routes.tsx");
const { SignInPage } = await appModule<{ SignInPage: (props: object) => Promise<Screen> }>(
	"features/identity/routes.tsx",
);
const others = await roles();
const second = await f.plant({ name: "River" });
const a = await seed(f.tenant, f.actors.owner, f.actors.member, "Harvest");
const b = await seed(second, await f.actor(second), await f.actor(second, "member"), "River");
type Plant = typeof a;

async function open(p: Plant) {
	return PersonPage({ params: Promise.resolve({ personId: p.personId }), searchParams: Promise.resolve({}) });
}
async function visible(p: Plant) {
	const page = await html(await open(p), "/people/" + p.personId);
	assert.ok(page.includes(p.body), "missing saved note");
	return page;
}
async function blocked(p: Plant, role: string) {
	let page: string;
	if (role === "SO") {
		await assert.rejects(open(p), {
			digest: new RegExp(
				"^NEXT_REDIRECT;[^;]+;/signin\\?returnTo=" + encodeURIComponent("/people/" + p.personId) + ";",
			),
		});
		page = await html(
			await SignInPage({ searchParams: Promise.resolve({ returnTo: "/people/" + p.personId }) }),
			"/signin",
		);
		assert.match(page, /Sign in to continue/);
	} else if (["ML", "MB", "XT"].includes(role)) {
		await assert.rejects(open(p), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		page = await flight(PersonNotFound());
		assert.match(page, /This person is not here/);
	} else {
		page = await flight(await open(p));
		assert.match(page, /People is not part of your seat/);
	}
	assert.ok(!page.includes(p.body));
	assert.doesNotMatch(page, /Add a note about|Save note/);
}
const actors = (p: Plant, other: Plant) => ({ ML: p.ML, MB: p.MB, ...others, XT: other.owner });
for (const role of Object.keys(actors(a, b)) as (keyof ReturnType<typeof actors>)[]) {
	const member = role === "ML" || role === "MB";
	const code = member || role === "XT" ? "unavailable" : "access_denied";
	test(`INV-tenancy: NOTE.02.${role} ${member ? "reads own notes and is refused another plant’s notes" : "sees refusal and no note text"}`, async () => {
		for (const [p, other] of [
			[a, b],
			[b, a],
		] as const) {
			await as(actors(p, other)[role], async () => {
				if (member) {
					const page = await visible(p);
					assert.ok(!page.includes(other.body));
					const feed = JSON.stringify(ok(await read(p.personId)));
					assert.ok(feed.includes(p.body) && !feed.includes(other.body));
				}
				const target = member ? other : p;
				assert.deepEqual(
					await read(target.personId),
					code === "access_denied" ? { status: "refused", code, route: true } : { status: "refused", code },
				);
				await blocked(target, role);
			});
		}
	});
	test(`INV-tenancy: NOTE.01.${role} has no add control and leaves saved notes unchanged`, async () => {
		const before = ok(await as(a.owner, () => read(a.personId)));
		assert.ok(JSON.stringify(before).includes(a.body));
		await as(actors(a, b)[role], async () => {
			if (member) assert.doesNotMatch(await visible(a), /Add a note about|Save note/);
			else await blocked(a, role);
			assert.deepEqual(await people.addNote(key(), a.personRevision, { personId: a.personId, body: "Another note" }), {
				status: "refused",
				code,
			});
		});
		assert.deepEqual(ok(await as(a.owner, () => read(a.personId))), before);
	});
}
for (const [role, actor, p] of [
	["Owner", a.owner, a],
	["Admin", await f.actor(second, "admin"), b],
] as const) {
	test(`INV-tenancy: ${role} adds a note and sees it on reopening the same person`, async () => {
		const body = role + " saved follow-up";
		await as(actor, async () => {
			assert.match(await visible(p), /Save note/);
			ok(await people.addNote(key(), p.personRevision, { personId: p.personId, body }));
		});
		assert.ok((await as(actor, () => visible(p))).includes(body));
	});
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
	const readNote = async () => {
		const feed = ok(await as(author, () => read(personId)));
		return activitiesResult.parse(feed).items.find((item) => item.id === note.id);
	};
	const original = await readNote();
	assert.ok(original?.kind === "note");
	assert.equal(original.body, "Original note");
	return {
		original,
		read: readNote,
		edit: () => people.editNote(key(), note.revision, { ...input, body: "Updated note" }),
		delete: () => people.deleteNote(key(), note.revision, input),
	};
}

const target = await writeNote(f.actors.owner);
for (const [role, actor] of Object.entries(actors(a, b))) {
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
