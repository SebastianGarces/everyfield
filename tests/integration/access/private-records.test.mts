import "../platform/setup.mts";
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
	return { OD, OM, RD, DS, RS, SO: null, TR };
}
const answers = { spiritual: "steady", family: "steady", financial: "steady", pace: "steady" };
const { CheckInPage } = await appModule<{ CheckInPage: () => Promise<unknown> }>("features/intelligence/routes.tsx");
const { run } = await appModule<typeof import("../../../apps/web/src/features/intelligence/server.ts")>(
	"features/intelligence/server.ts",
);

const { owner, admin: MB } = f.actors;
const ML = await f.actor(f.tenant, "admin");
const XT = await f.actor(await f.plant());
const actors = { ML, MB, ...(await roles()), XT };
const leader = await person(admin, f.tenant, ML.id);
await admin.execute(sql`INSERT INTO team(id,plant_id,name,state,sort_order,leader_person_id,leader_source)
 VALUES(${key()},${f.tenant.id},'Worship','active',1,${leader},'explicit')`);

async function read(author?: string) {
	const params = new URLSearchParams({ what: "history", in: JSON.stringify({ page: 1, author }) });
	const response = await history.GET(new Request(APP_ORIGIN + "?" + params));
	assert.equal(response.status, 200);
	return response.json();
}

// Prove each note was readable before the two Admins became Members.
for (const [name, actor] of Object.entries({ owner, ML, MB, XT })) {
	await admin.execute(sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id=${actor.id}`);
	await as(actor, async () => {
		const note = "Private week for " + name;
		ok(await care.saveCheckIn(key(), "0", answers, note));
		assert.ok(JSON.stringify(ok(await read())).includes(note));
	});
}
await admin.execute(sql`UPDATE seat SET role='member',revision=revision+1 WHERE account_id IN (${ML.id},${MB.id})`);

async function stored() {
	return (await admin.execute(sql`SELECT * FROM private_week ORDER BY id`)).rows;
}

async function screenFor(role: string) {
	if (role === "SO") {
		await assert.rejects(CheckInPage(), { digest: /^NEXT_REDIRECT;[^;]+;\/signin[?;]/ });
		return;
	}
	const screen = await flight(await CheckInPage());
	if (role === "XT") {
		// This page is always personal. The other plant's Owner can only open their own check-in.
		assert.match(screen, /Private week for XT/);
		assert.doesNotMatch(screen, /Private week for (owner|ML|MB)/);
		return;
	}
	assert.match(screen, /There is nothing to show for your seat/);
	assert.doesNotMatch(screen, /Private week for|Save check-in|Save changes|CheckInScreen/);
}

for (const [role, actor] of Object.entries(actors)) {
	const member = role === "ML" || role === "MB";
	for (const target of member ? ["own", "other"] : ["other"]) {
		const author = target === "own" ? undefined : owner.id;
		test(`INV-private: CHKN.01.${role} refuses ${target} save and leaves all weeks unchanged`, async () => {
			const before = await stored();
			await as(actor, async () => {
				await screenFor(role);
				// The web action has no author selector. Exercise the explicit target at the care boundary.
				if (role !== "XT" && (!member || !author)) {
					const saved = await care.saveCheckIn(key(), "0", answers, "New week");
					assert.equal(saved.status, "refused");
					assert.equal(saved.code, "access_denied");
				}
				if (!author) return;
				const result = await run((service, db, authority) =>
					service.save(db, authority, {
						requestKey: key(),
						expectedRevision: "0",
						input: { answers, note: "New week", author },
					}),
				);
				assert.equal(result.status, "refused");
				assert.equal(result.code, role === "XT" ? "invalid_input" : "access_denied");
			});
			assert.deepEqual(await stored(), before);
		});
		test(`INV-private: CHKN.02.${role} refuses ${target} history without private text`, async () => {
			await as(actor, async () => {
				await screenFor(role);
				if (!member && role !== "XT") {
					const own = await read();
					assert.equal(own.status, "refused");
					assert.equal(own.code, "access_denied");
					assert.doesNotMatch(JSON.stringify(own), /Private week for/);
				}
				const reply = await read(author);
				assert.equal(reply.status, "refused");
				assert.equal(reply.code, author ? "invalid_input" : "access_denied");
				assert.doesNotMatch(JSON.stringify(reply), /Private week for/);
			});
		});
	}
}
