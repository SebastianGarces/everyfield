import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { sql } from "../../../packages/db/src/query.ts";
import { listPeopleRequest } from "../../../packages/contracts/src/people/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { PeopleReadContext } from "../../../packages/domain/src/people/core.ts";
import { peopleReader } from "../../../packages/domain/src/people/index.ts";
import { seeds, ok, type Actor } from "../../support/fixture.mts";
import { person } from "../access/support.mts";
import { key, rolesWorld, type RolesWorld } from "../target/wp-056/roles-world.mts";
import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const members = { ML: "team-lead Member", MB: "Member" };
const outsiders = {
	OD: "organization director",
	OM: "organization staff member",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
type Role = keyof typeof members | keyof typeof outsiders | "XT" | "Owner" | "Admin";
type Page = (props: object) => Promise<Parameters<typeof html>[0]>;
let w: RolesWorld;
let actors: Record<Role, Actor | null>;
let pages: { PeoplePage: Page; PersonPage: Page; PersonNotFound: () => unknown };
let actions: typeof import("../../../apps/web/src/features/people/actions.ts");

before(async () => {
	w = await rolesWorld("people_access");
	useApp(w.logins.runtime.url.href);
	pages = await appModule<typeof pages>("features/people/routes.tsx");
	actions = await appModule<typeof actions>("features/people/actions.ts");
	const { admin, grace, people } = w;
	const seed = seeds(admin);
	const RD = await seed.actor(grace, "member");
	const DS = await seed.actor(),
		RS = await seed.actor(),
		TR = await seed.actor();
	await admin.execute(sql`INSERT INTO development_program(id,organization_id,kind,name,director_seat_id,revision)
		SELECT ${key()},organization_id,'residency','Residency',id,1 FROM seat WHERE account_id=${RD.id}`);
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${DS.id}),(${RS.id})`);
	await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES(${TR.id},'feedback_triage')`);
	const resident = await person(admin, grace, RS.id);
	const affiliation = key(),
		invitation = key();
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${affiliation},${RS.id},${grace.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	await admin.execute(sql`INSERT INTO invitation(id,tenant_id,purpose,recipient_email,token_hash,state,created_at,
		accepted_account_id,resident_person_id) VALUES(${invitation},${grace.id},'residency_link',${RS.email},
		${key()},'accepted',clock_timestamp(),${RS.id},${resident})`);
	await admin.execute(sql`INSERT INTO residency_link(id,organization_id,person_id,account_id,affiliation_id,invitation_id,
		accepted_at,consent_revision,revision,share_foundations,share_milestones) VALUES(${key()},${grace.id},${resident},
		${RS.id},${affiliation},${invitation},clock_timestamp(),1,1,true,false)`);
	actors = {
		Owner: people.owner,
		Admin: people.admin,
		ML: people.lead,
		MB: people.member,
		OD: people.director,
		OM: await seed.actor(grace, "member"),
		RD,
		DS,
		RS,
		TR,
		SO: null,
		XT: w.hiddenOwner,
	};
});
after(async () => {
	await closeAppPools();
	await w?.close();
});

async function request<T>(role: Role, run: () => Promise<T>) {
	const actor = actors[role];
	return inRequest(actor ? { cookie: await appCookie(w.admin, actor.session) } : {}, run);
}
async function targetList() {
	const ctx = new PeopleReadContext(await w.actor("owner"));
	const list = ok(
		await gatedTransaction(w.db, (tx) => peopleReader.listPeople(tx, ctx, listPeopleRequest.parse({ limit: 100 }))),
	);
	assert.ok(list.items.some((p) => p.id === w.ids.alma));
	assert.equal(list.total, list.items.length);
	return { total: list.total, ids: list.items.map((p) => p.id).sort() };
}
const add = (role: Role, displayName: string) =>
	request(role, () => actions.createPerson(key(), { displayName, adultClassification: "adult" }));
const profilePage = () =>
	pages.PersonPage({ params: Promise.resolve({ personId: w.ids.alma }), searchParams: Promise.resolve({}) });
const listPage = () => pages.PeoplePage({ searchParams: Promise.resolve({}) });
const visibleList = (role: Role) => request(role, async () => html(await listPage(), "/people"));
const targetDetails = /Alma|Reyes|Ben Cole|Lena Lead|Max Member|(?:ben|lead|member)@example\.test|555\D*0101/i;

async function blocked(role: keyof typeof outsiders, profile: boolean) {
	return request(role, async () => {
		const path = profile ? `/people/${w.ids.alma}` : "/people";
		const open = profile ? profilePage : listPage;
		if (role === "SO") {
			await assert.rejects(open, { digest: `NEXT_REDIRECT;replace;/signin?returnTo=${encodeURIComponent(path)};307;` });
			const { SignInPage } = await appModule<{ SignInPage: Page }>("features/identity/routes.tsx");
			const screen = await html(await SignInPage({ searchParams: Promise.resolve({ returnTo: path }) }), "/signin");
			assert.match(screen, /Sign in to continue/);
			return screen;
		}
		const screen = await flight(await open());
		assert.match(screen, /People is not part of your seat/);
		return screen;
	});
}

for (const code of Object.keys(members) as (keyof typeof members)[]) {
	test(`INV-tenancy: ${members[code]} sees only their plant's people`, async () => {
		const screen = await visibleList(code);
		for (const name of ["Alma Reyes", "Ben Cole", "Lena Lead", "Max Member"]) assert.ok(screen.includes(name), name);
		assert.doesNotMatch(screen, /Quinn/i);
	});
}
for (const code of Object.keys(outsiders) as (keyof typeof outsiders)[]) {
	for (const surface of ["list", "profile"]) {
		test(`INV-privacy: PERS.02.${code} ${outsiders[code]} sees ${surface} refusal without personal details`, async () => {
			assert.doesNotMatch(await blocked(code, surface === "profile"), targetDetails);
		});
	}
}
const denied = { ...members, ...outsiders };
for (const code of Object.keys(denied) as (keyof typeof denied)[]) {
	test(`INV-tenancy: PERS.01.${code} ${denied[code]} has no Add person and cannot change target list`, async () => {
		const before = await targetList();
		const member = code === "ML" || code === "MB";
		const screen = member ? await visibleList(code) : await blocked(code, false);
		assert.doesNotMatch(screen, /Add person/i);
		assert.deepEqual(await add(code, `Taylor ${code}`), {
			status: "refused",
			code: member ? "unavailable" : "access_denied",
		});
		assert.deepEqual(await targetList(), before);
	});
}

test("INV-tenancy: PERS.02.XT other Owner sees only their own plant's list", async () => {
	const screen = await visibleList("XT");
	assert.match(screen, /Quinn Hidden/);
	assert.doesNotMatch(screen, targetDetails);
});
test("INV-privacy: PERS.02.XT other Owner sees profile not found without personal details", async () => {
	await request("XT", async () => {
		await assert.rejects(profilePage, { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		const screen = await flight(pages.PersonNotFound());
		assert.match(screen, /This person is not here/);
		assert.doesNotMatch(screen, targetDetails);
	});
});
for (const role of ["XT", "Owner", "Admin"] as const) {
	const title =
		role === "XT"
			? "PERS.01.XT other Owner adds only in their own plant and leaves target unchanged"
			: `${role} adds a person and sees them in People`;
	test(`INV-tenancy: ${title}`, async () => {
		const before = await targetList();
		const name = `Morgan ${role}`;
		const list = await visibleList(role);
		assert.match(list, /Add person/);
		assert.ok(!list.includes(name));
		const { personId } = ok(await add(role, name));
		assert.ok((await visibleList(role)).includes(name));
		const after = await targetList();
		if (role === "XT") assert.deepEqual(after, before);
		else assert.deepEqual(after, { total: before.total + 1, ids: [...before.ids, personId].sort() });
	});
}
