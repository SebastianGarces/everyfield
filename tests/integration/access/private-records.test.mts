import "../platform/setup.mts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
import { interviewsResult } from "../../../packages/contracts/src/people/index.ts";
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
const corrections = await appModule<typeof import("../../../apps/web/src/features/people/corrections/actions.ts")>(
	"features/people/corrections/actions.ts",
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
	const plant = f.tenant;
	const ML = await f.actor(plant, "member");
	const leader = await person(admin, plant, ML.id);
	await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${plant.id},'Worship','active',1,${leader},'explicit')`);
	return [
		["ML", "team-lead Member", ML],
		["MB", "Member", f.actors.member],
		["OD", "organization director", OD],
		["OM", "organization staff member", OM],
		["RD", "residency director", RD],
		["DS", "Discovery planter", DS],
		["RS", "linked resident", RS],
		["XT", "another plant's Owner", await f.actor(await f.plant())],
		["SO", "signed-out visitor", null],
		["TR", "feedback triager", TR],
	] as const;
}

const { owner } = f.actors;
type PersonPage = (props: {
	params: Promise<{ personId: string }>;
	searchParams: Promise<object>;
}) => Promise<Parameters<typeof html>[0]>;
const { PersonPage } = await appModule<{ PersonPage: PersonPage }>("features/people/routes.tsx");

async function recordedInterview() {
	const personId = await person(admin, f.tenant);
	const pass = { rating: "pass" };
	const { interview } = ok(
		await as(owner, () =>
			records.recordInterview(key(), {
				personId,
				occurredOn: "2026-01-12",
				maturity: pass,
				gifted: pass,
				chemistry: pass,
				rightReasons: pass,
				season: pass,
				result: "qualified",
				nextSteps: "Visit next week",
			}),
		),
	);
	const page = () => PersonPage({ params: Promise.resolve({ personId }), searchParams: Promise.resolve({}) });
	const read = (actor: Actor) =>
		as(actor, async () => {
			const params = new URLSearchParams({ what: "interviews", in: JSON.stringify({ personId, page: 1 }) });
			const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
			assert.equal(response.status, 200);
			return interviewsResult.parse(ok(await response.json()));
		});
	const correct = (actor: Actor | null) =>
		as(actor, () =>
			corrections.correctRecord(key(), interview.revision, {
				personId,
				recordType: "interview",
				recordId: interview.id,
				reason: "Corrected entry",
				changes: { nextSteps: "Call tomorrow" },
			}),
		);
	const render = (actor: Actor) => as(actor, async () => html(await page(), `/people/${personId}`));
	return { interview, page, read, correct, render };
}

for (const [role, label, actor] of await roles()) {
	test(`INV-interview: INTV.03.${role} ${label} cannot correct the interview and it stays unchanged`, async () => {
		const { interview, page, read, correct, render } = await recordedInterview();
		const before = await read(owner);
		assert.equal(before.latest?.id, interview.id);
		if (!actor) {
			await assert.rejects(as(actor, page), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
		} else if (role === "XT") {
			await assert.rejects(as(actor, page), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
		} else if (role === "ML" || role === "MB") {
			const screen = await render(actor);
			assert.match(screen, /Synthetic/);
			assert.doesNotMatch(screen, /More actions|Edit a record/);
		} else {
			const screen = await as(actor, async () => flight(await page()));
			assert.match(screen, /People is not part of your seat/);
		}
		assert.deepEqual(await correct(actor), {
			status: "refused",
			code: ["ML", "MB", "XT"].includes(role) ? "unavailable" : "access_denied",
		});
		assert.deepEqual(await read(owner), before);
	});
}

for (const [label, actor] of [
	["Owner", owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-interview: ${label} sees the saved correction on the recorded interview`, async () => {
		const { interview, read, correct, render } = await recordedInterview();
		assert.equal(interview.nextSteps, "Visit next week");
		ok(await correct(actor));
		const saved = await read(actor);
		assert.equal(saved.latest?.id, interview.id);
		assert.equal(saved.latest.nextSteps, "Call tomorrow");
		const screen = await render(actor);
		assert.match(screen, /More actions/);
		assert.ok(screen.includes("Call tomorrow"));
	});
}
