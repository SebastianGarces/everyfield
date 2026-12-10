import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { caseWorld, proposes, sql, type CaseWorld } from "../../runtime/case-world.mts";
import { nativePorts } from "../../evals/settings-ports.mts";

const EVERY = ["people", "meetings", "tasks", "ministry_teams", "wiki", "activity", "shared_findings"];

let w: CaseWorld;
before(async () => {
	w = await caseWorld("evryconvert", { native: nativePorts() });
});
after(() => w?.close());

async function organization(kind: "sending_church" | "sending_network", name: string) {
	const id = randomUUID();
	await w.admin.execute(
		sql`INSERT INTO organization(id,kind,name,timezone,material_revision) VALUES(${id},${kind},${name},'America/Chicago',1)`,
	);
	return id;
}

async function discoveryLink(account: string, organizationId: string) {
	const id = randomUUID();
	await w.admin
		.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,
		share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${id},${account},${organizationId},clock_timestamp()-interval '1 minute',false,false,false,false,false,false,false)`);
	return id;
}

async function codeUse(account: string, organizationId: string, affiliationId: string) {
	const code = randomUUID()
		.replace(/[^A-HJ-NP-Z2-9]/gi, "")
		.toUpperCase()
		.slice(0, 6)
		.padEnd(6, "K");
	const [made] = await w.rows<{
		id: string;
	}>(sql`INSERT INTO organization_code(organization_id,code,max_uses,created_by,expires_at)
		VALUES(${organizationId},${code},5,${account},clock_timestamp()+interval '30 days') RETURNING id`);
	await w.admin.execute(
		sql`INSERT INTO organization_code_use(code_id,account_id,affiliation_id) VALUES(${made!.id},${account},${affiliationId})`,
	);
}

test("Turning Discovery into a church through Evry keeps an organization-code connection with every category shared and an invited link with nothing shared", async () => {
	const A = await w.actor(null, "owner", { account: { registration_kind: "discovery" }, user: { name: "Cody Coded" } });
	await w.admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${A.id})`);
	const network = await organization("sending_network", "Harvest Network");
	const church = await organization("sending_church", "First Church");
	await codeUse(A.id, network, await discoveryLink(A.id, network));
	await discoveryLink(A.id, church);

	const turned = await w.ask(A, "Turn my Discovery space into a church", [
		proposes("discovery.convertToPlant", { name: "New Hope" }),
	]);
	assert.equal(turned.proposals.length, 1, JSON.stringify(turned.replies));
	const proposal = turned.proposals[0]!;
	assert.deepEqual(
		proposal.review.changes
			.filter((c) => c.field.startsWith("link:"))
			.map((c) => [c.field, c.after])
			.sort(),
		[
			[`link:${network}`, { carries: true, share: EVERY }],
			[`link:${church}`, { carries: true, share: [] }],
		].sort(),
	);
	assert.equal((await w.approve(A, proposal)).review.outcome, "completed");
	const kept = await w.rows<{
		organization_id: string;
		shared: string[];
	}>(sql`SELECT l.organization_id::text AS organization_id,
		array_remove(ARRAY[CASE WHEN l.share_people THEN 'people' END, CASE WHEN l.share_meetings THEN 'meetings' END,
			CASE WHEN l.share_tasks THEN 'tasks' END, CASE WHEN l.share_ministry_teams THEN 'ministry_teams' END,
			CASE WHEN l.share_wiki THEN 'wiki' END, CASE WHEN l.share_activity THEN 'activity' END,
			CASE WHEN l.shared_findings THEN 'shared_findings' END], NULL) AS shared
		FROM affiliation l JOIN discovery d ON d.converted_plant_id=l.plant_id
		WHERE d.account_id=${A.id} AND l.ended_at IS NULL ORDER BY l.organization_id`);
	assert.deepEqual(
		kept.map((k) => [k.organization_id, k.shared]).sort(),
		[
			[network, EVERY],
			[church, []],
		].sort(),
	);
});
