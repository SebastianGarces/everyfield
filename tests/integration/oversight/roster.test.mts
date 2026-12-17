import { pinSchemaClock } from "../../support/test-database.mts";
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { sql } from "../../../packages/db/src/query.ts";
import { sendingWorld } from "../organizations/sending-world.mts";
import {
	appCookie,
	appModule,
	closeAppPools,
	flight,
	html,
	inRequest,
	useApp,
} from "../target/wp-056/security-web.mts";

const world = await sendingWorld("roster");
after(async () => {
	await closeAppPools();
	await world.close();
});
useApp(world.logins.runtime.url.href);
type Client = Parameters<typeof html>[0];
const { RosterPage } = await appModule<{ RosterPage: () => Promise<{ props: { children: Client } }> }>(
	"features/oversight/routes.tsx",
);
const path = "/network/sending-churches";
const { admin, actors, tenant } = world;
const {
	O: grace,
	B: hope,
	A: staff,
	D: residencyDirector,
	R: resident,
	lead: manager,
	seats,
} = await world.scene("member");
await world.residency(manager, seats.D, residencyDirector);
await world.link(grace, await world.place(manager, "Casey Lee"), resident);

await pinSchemaClock(admin, world.schema, "database");
const network = await world.organization("sending_network");
const other = await world.organization("sending_network");
const cedar = await world.organization("sending_church", { name: "Cedar Park" });
const director = await world.actor(network, "admin");
await admin.execute(sql`INSERT INTO affiliation(sending_church_id,organization_id,accepted_at,share_people,share_meetings,
	share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
	SELECT church,network,clock_timestamp(),false,false,false,false,false,false,false FROM (VALUES
	(${grace.id}::uuid,${network.id}::uuid),(${cedar.id}::uuid,${network.id}::uuid),(${hope.id}::uuid,${other.id}::uuid)) AS links(church,network)`);

const lead = await world.actor(tenant, "member");
await admin.execute(sql`WITH leader AS (
	INSERT INTO person(tenant_id,plant_id,linked_account_id,display_name,source,stage,adult_classification,commitment_state,
		pipeline_position,state,created_at)
	VALUES(${tenant.id},${tenant.id},${lead.id},'Lee','other','leader','unknown','unknown',0,'live',now()) RETURNING id)
	INSERT INTO team(plant_id,name,state,sort_order,leader_source,leader_person_id)
	SELECT ${tenant.id},'Welcome','active',1,'explicit',id FROM leader`);
const triager = await world.actor();
await admin.execute(sql`INSERT INTO platform_grant(account_id,capability) VALUES (${triager.id},'feedback_triage')`);

const rosterContent = /Linked sending churches|Grace Austin|Cedar Park|Hope Dallas/;
for (const [id, role, actor] of [
	["OW", "Owner", actors.owner],
	["AD", "Admin", actors.admin],
	["ML", "Member leading a team", lead],
	["MB", "Member", actors.member],
	["OM", "organization staff Member", staff],
	["RD", "residency director", residencyDirector],
	["DS", "Discovery planter", await world.actor()],
	["RS", "linked resident", resident],
	["XT", "another plant's Owner", await world.actor(await world.plant())],
	["TR", "feedback triager", triager],
] as const) {
	test(`INV-oversight: OVSG.03.${id} ${role} sees the unavailable message and no roster`, async () => {
		const cookie = await appCookie(admin, actor.session);
		const page = await inRequest({ cookie }, RosterPage);
		assert.doesNotMatch(await flight(page), rosterContent);
		assert.match(await html(page.props.children, path), /This page is not available/);
	});
}

test("INV-oversight: OVSG.03.SO signed-out visitor sees the unavailable message and no roster", async () => {
	await assert.rejects(inRequest({}, RosterPage), {
		digest: "NEXT_REDIRECT;replace;/signin?returnTo=%2Fnetwork%2Fsending-churches;307;",
	});
	const { SignInPage } = await appModule<{ SignInPage: (args: object) => Promise<Client> }>(
		"features/identity/routes.tsx",
	);
	const page = await inRequest({}, () => SignInPage({ searchParams: Promise.resolve({ returnTo: path }) }));
	const output = await html(page, "/signin");
	assert.doesNotMatch(output, rosterContent);
	assert.match(output, /This page is not available to you while you’re signed out/);
});

test("INV-oversight: network director sees both linked sending churches and none from another network", async () => {
	const cookie = await appCookie(admin, director.session);
	const output = await inRequest({ cookie }, async () => flight(await RosterPage()));
	assert.match(output, /Linked sending churches/);
	assert.match(output, /Grace Austin/);
	assert.match(output, /Cedar Park/);
	assert.doesNotMatch(output, /Hope Dallas/);
});
