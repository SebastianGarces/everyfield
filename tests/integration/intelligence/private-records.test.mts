import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { carePage } from "../../../packages/contracts/src/intelligence/index.ts";
import { person } from "../access/support.mts";
import {
	APP_ORIGIN,
	appCookie,
	appModule,
	closeAppPools,
	flight,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const f = await fixture({ prefix: "private_records", plant: { name: "Harvest Point" } });
const { admin } = f;
useApp(f.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await f.close();
});
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");
const care = await appModule<typeof import("../../../apps/web/src/features/intelligence/actions.ts")>(
	"features/intelligence/actions.ts",
);
type Handler = { GET: (request: Request) => Promise<Response> };
const history = await appModule<Handler>("features/intelligence/read.ts");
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
	return { OD, OM, RD, DS, RS, SO: null, TR, XT: await f.actor(await f.plant()) };
}
const answers = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
const { CheckInPage } = await appModule<{ CheckInPage: () => Promise<unknown> }>("features/intelligence/routes.tsx");

async function save(author: Actor) {
	await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${author.id}`);
	return ok(await as(author, () => care.saveCheckIn(key(), "0", answers, "Original week")));
}

function readHistory(author: Actor) {
	return as(author, async () => {
		const params = new URLSearchParams({ what: "history", in: JSON.stringify({ page: 1 }) });
		const response = await history.GET(new Request(APP_ORIGIN + "?" + params));
		assert.equal(response.status, 200);
		return carePage.parse(ok(await response.json()));
	});
}

type Check = Awaited<ReturnType<typeof save>>;
const corrected = { ...answers, pace: "strained" };
function correct(actor: Actor | null, check: Check) {
	return as(actor, () => care.correctCheckIn(key(), check.revision, check.week.id, corrected, "Updated week"));
}

for (const [role, author] of [
	["Owner", f.actors.owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-privacy: ${role} corrects their own weekly check-in and sees the saved correction`, async () => {
		const check = await save(author);
		const fixed = ok(await correct(author, check));
		assert.equal(fixed.outcome, "saved");
		const week = (await readHistory(author)).weeks.find((w) => w.id === check.week.id);
		assert.deepEqual(week?.answer?.answers, corrected);
		assert.equal(week?.answer?.note, "Updated week");
	});
}

const otherAuthor = await f.actor(f.tenant, "admin");
const target = await save(otherAuthor);
async function denied(actor: Actor | null, check: Check, code = "access_denied") {
	const reply = await correct(actor, check);
	assert.equal(reply.status, "refused");
	assert.equal(reply.code, code);
}

async function protectOtherAuthor(actor: Actor | null, code?: string) {
	const before = await readHistory(otherAuthor);
	assert.ok(before.weeks.some((w) => w.id === target.week.id && w.answer?.note === "Original week"));
	await denied(actor, target, code);
	assert.deepEqual(await readHistory(otherAuthor), before);
}

for (const role of ["ML", "MB"]) {
	test(`INV-privacy: CHKN.03.${role} ${role === "ML" ? "team-leading Member" : "Member"} cannot correct a previously authored week or another author's week`, async () => {
		const member = await f.actor(f.tenant, "admin");
		const own = await save(member);
		const before = await readHistory(member);
		assert.ok(before.weeks.some((w) => w.id === own.week.id && w.answer?.note === "Original week"));
		if (role === "ML") {
			const leader = await person(admin, f.tenant, member.id);
			await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${f.tenant.id},'Worship','active',1,${leader},'explicit')`);
		}
		await admin.execute(sql`UPDATE seat SET role='member' WHERE account_id=${member.id}`);
		await as(member, async () => {
			assert.match(await flight(await CheckInPage()), /The weekly check-in is for Owners and Admins/);
		});
		await denied(member, own);
		await protectOtherAuthor(member);
		await admin.execute(sql`UPDATE seat SET role='admin' WHERE account_id=${member.id}`);
		assert.deepEqual(await readHistory(member), before);
	});
}

const labels = {
	OD: "organization director",
	OM: "organization staff",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
const seats = await roles();
for (const role of Object.keys(seats) as (keyof typeof seats)[]) {
	test(`INV-privacy: CHKN.03.${role} ${labels[role]} cannot correct the author's weekly check-in`, async () => {
		const actor = seats[role];
		if (role === "XT") {
			const own = await save(seats.XT);
			const screen = await as(actor, async () => flight(await CheckInPage()));
			assert.ok(screen.includes(own.week.id!));
			assert.ok(!screen.includes(target.week.id!));
		} else if (role === "SO") {
			await assert.rejects(as(actor, CheckInPage), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
		} else {
			const screen = await as(actor, async () => flight(await CheckInPage()));
			assert.match(screen, /The weekly check-in belongs to a church plant/);
		}
		await protectOtherAuthor(actor, role === "XT" ? "not_found" : "access_denied");
	});
}
