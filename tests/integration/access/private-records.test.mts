import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import { createRequire } from "node:module";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { person } from "./support.mts";

const domain = createRequire(new URL("../../../packages/domain/package.json", import.meta.url));
await import(domain.resolve("tsx/esm"));
const { APP_ORIGIN, appCookie, appModule, closeAppPools, flight, inRequest, useApp } =
	await import("../target/wp-056/security-web.mts");

const f = await fixture({ prefix: "private_records", plant: { name: "Harvest Point" } });
const { admin } = f;
useApp(f.logins.runtime.url.href);
after(async () => {
	await closeAppPools();
	await f.close();
});
const { getViewer } =
	await appModule<typeof import("../../../apps/web/src/server/request-context.ts")>("server/request-context.ts");
const records = await appModule<typeof import("../../../apps/web/src/features/people/assessments/actions.ts")>(
	"features/people/assessments/actions.ts",
);
type Handler = { GET: (request: Request) => Promise<Response> };
const timeline = await appModule<Handler>("features/people/read.ts");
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
const { PersonPage } = await appModule<{ PersonPage: (props: object) => Promise<unknown> }>(
	"features/people/routes.tsx",
);
const personPage = (personId: string) =>
	PersonPage({ params: Promise.resolve({ personId }), searchParams: Promise.resolve({}) });

const ML = await f.actor(f.tenant, "member");
const leader = await person(admin, f.tenant, ML.id);
await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${f.tenant.id},'Worship','active',1,${leader},'explicit')`);
const seats = { ML, MB: f.actors.member, ...(await roles()), XT: await f.actor(await f.plant()) };
const labels = {
	ML: "Member who leads a team",
	MB: "Member",
	OD: "Organization director",
	OM: "Organization staff member",
	RD: "Residency director",
	DS: "Discovery planter",
	RS: "Linked resident",
	XT: "Another plant's Owner",
	SO: "Signed-out visitor",
	TR: "Feedback triager",
};

function input(personId: string, nextSteps: string) {
	const pass = { rating: "pass" };
	return {
		personId,
		occurredOn: "2026-01-12",
		maturity: pass,
		gifted: pass,
		chemistry: pass,
		rightReasons: pass,
		season: pass,
		result: "qualified",
		nextSteps,
	};
}

async function read(personId: string, what = "interviews") {
	const params = new URLSearchParams({ what, in: JSON.stringify({ personId, page: 1 }) });
	const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}

const owner = f.actors.owner;
const target = await person(admin, f.tenant);
const original = input(target, "Arrange a private follow-up");
const { interview } = ok(await as(owner, () => records.recordInterview(key(), original)));
const history = () => as(owner, () => read(target));
const before = await history();
assert.deepEqual(before.value.items, [interview]);
const activity = /interview_recorded|Interview recorded/i;
assert.match(JSON.stringify(await as(owner, () => read(target, "activities"))), activity);

function assertPrivate(text: string) {
	assert.ok(!text.includes(interview.id) && !text.includes(original.nextSteps));
	assert.doesNotMatch(text, activity);
}

for (const suffix of Object.keys(seats) as (keyof typeof seats)[]) {
	const actor = seats[suffix];
	const code = ["ML", "MB", "XT"].includes(suffix) ? "unavailable" : "access_denied";
	const denial = { status: "refused", code };
	test(`INV-private: INTV.01.${suffix} ${labels[suffix]} cannot record an interview or change saved interviews`, async () => {
		const result = await as(actor, () => records.recordInterview(key(), input(target, "Call tomorrow")));
		assert.deepEqual(result, denial);
		assert.deepEqual(await history(), before);
	});
	test(`INV-private: INTV.02.${suffix} ${labels[suffix]} cannot see interview details or the Interview recorded event`, async () => {
		assert.deepEqual(await history(), before);
		await as(actor, async () => {
			const reply = await read(target);
			assert.deepEqual(reply, code === "access_denied" ? { ...denial, route: true } : denial);
			const feed = await read(target, "activities");
			if (suffix === "ML" || suffix === "MB") {
				assert.equal(feed.status, "ok");
				assert.equal(feed.value.personId, target);
				assertPrivate(JSON.stringify(feed));
			} else assert.deepEqual(feed, reply);
			const page = () => personPage(target);
			if (suffix === "SO") {
				await assert.rejects(page(), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
				return;
			}
			if (suffix === "XT") {
				await assert.rejects(page(), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
				const { FrameNotFound } = await appModule<{ FrameNotFound: () => unknown }>("features/boundaries/NotFound.tsx");
				assert.match(await flight(FrameNotFound()), /Page not found/);
				return;
			}
			const screen = await flight(await page());
			if (suffix === "ML" || suffix === "MB") assert.ok(screen.includes(target));
			else assert.match(screen, /People is not part of your seat/);
			assertPrivate(screen);
		});
	});
}

for (const [label, actor] of [
	["Owner", owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-private: ${label} records and reopens a person's interview`, async () => {
		const id = await person(admin, f.tenant);
		const data = input(id, label + " follow-up");
		const saved = ok(await as(actor, () => records.recordInterview(key(), data)));
		const result = await as(actor, () => read(id));
		assert.equal(result.status, "ok");
		assert.deepEqual(result.value.items, [saved.interview]);
		assert.equal(saved.interview.nextSteps, data.nextSteps);
		const screen = await as(actor, async () => flight(await personPage(id)));
		assert.ok(screen.includes(saved.interview.id) && screen.includes(data.nextSteps));
	});
}
