import "../platform/setup.mts";
import { assessmentsResult } from "../../../packages/contracts/src/people/index.ts";
import assert from "node:assert/strict";
import { randomUUID as key } from "node:crypto";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, ok, type Actor } from "../../support/fixture.mts";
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

const f = await fixture({ prefix: "four_corrections", plant: { name: "Harvest Point" } });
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
const records = await appModule<typeof import("../../../apps/web/src/features/people/assessments/actions.ts")>(
	"features/people/assessments/actions.ts",
);
const corrections = await appModule<typeof import("../../../apps/web/src/features/people/corrections/actions.ts")>(
	"features/people/corrections/actions.ts",
);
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
	const XT = await f.actor(await f.plant());
	return { ML, MB: f.actors.member, OD, OM, RD, DS, RS, XT, SO: null, TR };
}

const { PersonPage } = await appModule<{ PersonPage: (props: object) => Promise<Parameters<typeof html>[0]> }>(
	"features/people/routes.tsx",
);
const timeline = await appModule<{ GET: (request: Request) => Promise<Response> }>("features/people/read.ts");
const { owner } = f.actors;
const actors = await roles();
const page = (personId: string) =>
	PersonPage({ params: Promise.resolve({ personId }), searchParams: Promise.resolve({}) });

async function seed() {
	return as(owner, async () => {
		const { personId } = ok(
			await people.createPerson(key(), {
				displayName: "Taylor Green",
				stage: "prospect",
				adultClassification: "adult",
			}),
		);
		const score = { score: 3 };
		const { assessment } = ok(
			await records.recordAssessment(key(), {
				personId,
				occurredOn: "2026-01-12",
				committed: score,
				compelled: score,
				contagious: score,
				courageous: score,
			}),
		);
		return { personId, assessment };
	});
}

async function read(actor: Actor, personId: string) {
	return as(actor, async () => {
		const params = new URLSearchParams({ what: "assessments", in: JSON.stringify({ personId, page: 1 }) });
		const response = await timeline.GET(new Request(APP_ORIGIN + "?" + params));
		assert.equal(response.status, 200);
		const reply = await response.json();
		assert.equal(reply.status, "ok");
		return assessmentsResult.parse(reply.value);
	});
}

const compelled = { score: 4, notes: "Confirmed at follow-up" };
function correct(actor: Actor | null, { personId, assessment }: Awaited<ReturnType<typeof seed>>) {
	return as(actor, () =>
		corrections.correctRecord(key(), assessment.revision, {
			personId,
			recordType: "assessment",
			recordId: assessment.id,
			reason: "Corrected interview notes",
			changes: { compelled },
		}),
	);
}

const denied = {
	ML: "Member who leads a team",
	MB: "Member",
	OD: "organization director",
	OM: "organization staff member",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another church plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
for (const role of Object.keys(denied) as (keyof typeof actors)[]) {
	const name = denied[role];
	test(`INV-access: FOUR.03.${role} ${name} cannot correct the recorded 4 C's`, async () => {
		const actor = actors[role];
		const target = await seed();
		const { personId, assessment } = target;
		const before = await read(owner, personId);
		assert.deepEqual(before.latest, assessment);
		const member = role === "ML" || role === "MB";
		await as(actor, async () => {
			if (role === "SO") return assert.rejects(page(personId), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
			if (role === "XT") return assert.rejects(page(personId), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
			const screen = await page(personId);
			if (member) {
				const rendered = await html(screen, "/people/" + personId);
				assert.match(rendered, /Taylor Green/);
				assert.doesNotMatch(rendered, /More actions|Edit a record/);
			} else assert.match(await flight(screen), /People is not part of your seat/);
		});
		const reply = await correct(actor, target);
		assert.deepEqual(await read(owner, personId), before);
		assert.equal(reply.status, "refused");
		assert.equal(reply.code, member || role === "XT" ? "unavailable" : "access_denied");
	});
}

for (const [name, actor] of [
	["Owner", owner],
	["Admin", f.actors.admin],
] as const) {
	test(`INV-access: ${name} sees the corrected 4 C's saved`, async () => {
		const target = await seed();
		const { personId, assessment } = target;
		const { result } = ok(await correct(actor, target));
		assert.equal(result.outcome, "changed");
		assert.equal(result.recordId, assessment.id);
		const saved = await read(actor, personId);
		assert.deepEqual(saved.latest, { ...assessment, revision: result.revision, compelled, total: 13 });
		const rendered = await as(actor, async () => html(await page(personId), "/people/" + personId));
		assert.match(rendered, /More actions/);
		assert.match(rendered, /Confirmed at follow-up/);
	});
}
