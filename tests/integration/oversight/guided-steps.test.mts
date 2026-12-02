import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import * as S from "../organizations/support.mts";
import { RequestActor } from "../../../packages/domain/src/access/index.ts";
import { getPlant } from "../../../packages/domain/src/oversight/index.ts";
import { CATALOG } from "../../../packages/domain/src/tasks/catalog.ts";
import { STEPS } from "../../../packages/domain/src/tasks/steps.ts";
import { readOverseenPlant } from "../../../packages/evry/src/adapters/oversight/reads/index.ts";

const GLOBAL = "00000000-0000-0000-0000-000000000000";
const SHARES = ["share_people", "share_meetings", "share_tasks", "share_ministry_teams", "share_wiki"] as const;
type Owner = Awaited<ReturnType<typeof S.tenant>>;
type Identity = Awaited<ReturnType<typeof S.identity>>;

const keysOf = (phase: number) =>
	CATALOG.checklists.filter((k) => k.phase === phase).flatMap((k) => k.items.map((i) => i.key));
const [d0, o0, nln0, del0, caught0, declined0] = keysOf(0);
const [declined2] = keysOf(2);
const [d1, o1, reworded1] = keysOf(1);
const ORG_KEY = `org-${randomUUID()}`;
const ORG_ARTICLE = STEPS.byKey.get(reworded1!)!.articleId;
const NAMED = "Pray with the Hendersons about the gym lease";
const NOTE = "Call Pastor Ruiz before the elders meet";

async function link(plant: Owner, org: Owner, tasks: boolean, findings = false) {
	const r = await S.db
		.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,${sql.raw(SHARES.join(","))},
		share_activity,shared_findings) VALUES(${plant.id},${org.id},clock_timestamp(),false,false,${tasks},false,false,false,${findings})
		RETURNING id`);
	return r.rows[0]!.id as string;
}
async function step(
	plant: Owner,
	key: string,
	fields: { status?: string; deleted?: boolean; org?: Owner; title?: string; assignee?: string } = {},
) {
	const id = randomUUID();
	const status = fields.status ?? "not_started";
	await S.db
		.execute(sql`INSERT INTO task(id,plant_id,title,description,category,priority,status,created_at,due_kind,deleted_at,
		completed_at,step_key,step_organization_id) VALUES(${id},${plant.id},${fields.title ?? NAMED},${NOTE},'general','medium',
		${status},clock_timestamp(),'undated',${fields.deleted ? sql`clock_timestamp()` : null},
		${status === "complete" ? sql`clock_timestamp()` : null},${key},${fields.org?.id ?? null})`);
	await S.db.execute(sql`INSERT INTO task(plant_id,title,category,priority,status,created_at,due_kind,parent_id)
		VALUES(${plant.id},'Subtask','general','medium','not_started',clock_timestamp(),'undated',${id})`);
	if (fields.assignee)
		await S.db.execute(
			sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${plant.id},${id},${fields.assignee})`,
		);
	return id;
}
async function publishOwnList(org: Owner) {
	const section = randomUUID(),
		revision = randomUUID();
	const hash = () => randomUUID().replaceAll("-", "").repeat(2);
	await S.db.execute(
		sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${section},'section',${section},${GLOBAL})`,
	);
	await S.db.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id)
		VALUES(${ORG_ARTICLE},'article',${STEPS.byKey.get(reworded1!)!.slug},${GLOBAL}) ON CONFLICT DO NOTHING`);
	await S.db
		.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,excerpt,body,
		content_type,phase,position,content_hash,published_at,meaningful,meaningful_sequence,section_id,related_slugs,steps)
		VALUES(${revision},${ORG_ARTICLE},${org.id},NULL,1,'Our copy','our-copy','Our copy','Our copy','safe_nodes',4,1,${hash()},
		clock_timestamp(),true,1,${section},ARRAY[]::text[],
		${JSON.stringify([{ key: reworded1 }, { key: ORG_KEY }])}::jsonb)`);
	await S.db
		.execute(sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,current_revision_id,draft_revision_id,
		based_on_upstream_id,revision) VALUES(gen_random_uuid(),${org.id},${ORG_ARTICLE},'published',${revision},NULL,NULL,1)`);
}
async function milestone(
	plant: Owner,
	key: string,
	fields: { done?: boolean; openTask?: boolean; removed?: boolean } = {},
) {
	const task = randomUUID();
	if (fields.openTask)
		await S.db.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind)
			VALUES(${task},${plant.id},'Launch task','launch_prep','medium','not_started',clock_timestamp(),'undated')`);
	const tasks = fields.openTask ? [task] : [];
	await S.db
		.execute(sql`INSERT INTO launch_milestone(plant_id,template_key,title,description,area,position,completed_at,
		completed_task_ids,removed_at) VALUES(${plant.id},${key},'Milestone','About it','operations',1,
		${fields.done ? sql`clock_timestamp()` : null},${sql.param(tasks)}::uuid[],${fields.removed ? sql`clock_timestamp()` : null})`);
}
const as = async (actor: { session: string }) => RequestActor.resolve(S.runtime, actor.session as never) as never;
const guided = async (who: Identity, plant: Owner) => (await getPlant(S.runtime, await as(who), plant.id))?.guidedSteps;

let N: Owner, GA: Owner, HP: Owner, EMPTY: Owner, R: Owner;
let nAdmin: Identity, nOwner: Identity, nMember: Identity, gaOwner: Identity, hpOwner: Identity, emptyOwner: Identity;
let hpToN: string, hpToGA: string;

before(async () => {
	N = await S.tenant("sending_network", "Hill Country Network");
	GA = await S.tenant("sending_church", "Grace Austin");
	HP = await S.tenant("plant", "Harvest Point");
	EMPTY = await S.tenant("plant", "Quiet Creek");
	R = await S.tenant("plant", "Westlake Church");
	nAdmin = await S.identity(N, "admin");
	nOwner = await S.identity(N, "owner");
	nMember = await S.identity(N, "member");
	gaOwner = await S.identity(GA, "owner");
	hpOwner = await S.identity(HP, "owner");
	emptyOwner = await S.identity(EMPTY, "owner");
	hpToN = await link(HP, N, true, true);
	hpToGA = await link(HP, GA, true);
	await link(EMPTY, N, true);
	await link(R, GA, true);
	await publishOwnList(N);

	await step(HP, d0!, { status: "complete", assignee: hpOwner.account });
	await step(HP, o0!, { status: "in_progress", assignee: hpOwner.account });
	await step(HP, nln0!, { status: "no_longer_needed" });
	await step(HP, del0!, { deleted: true });
	await S.db.execute(sql`INSERT INTO catch_up_step(plant_id,step_key,answer,answered_at) VALUES
		(${HP.id},${caught0},'done',clock_timestamp()),(${HP.id},${declined0},'declined',clock_timestamp())`);
	await S.db
		.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at,answer,
		answered_at,answered_phase) VALUES(${HP.id},${declined2},2,'phase',1,false,clock_timestamp(),'declined',
		clock_timestamp(),2),(${HP.id},${d1},1,'phase',1,false,clock_timestamp(),NULL,NULL,NULL)`);
	await step(HP, o1!, { status: "blocked" });
	await step(HP, reworded1!, { status: "complete", org: N });
	await step(HP, ORG_KEY, { status: "not_started", org: N });
	await S.db.execute(sql`INSERT INTO launch(plant_id,target_date,status) VALUES(${HP.id},'2027-03-14','scheduled')`);
	await milestone(HP, "a", { done: true });
	await milestone(HP, "b", { done: true, openTask: true });
	await milestone(HP, "c");
	await milestone(HP, "d", { done: true, removed: true });
});
after(async () => {
	await S.teardown();
});

const PHASE_0 = { phase: 0, name: "Discovery", done: 2, open: 1 };
const PHASE_1 = { phase: 1, name: "Core Group Development", done: 1, open: 2 };

test("AC:TARGET-IDN-023 a network Admin sees per-phase counts, launch milestones like the launch read, and its own steps", async () => {
	const view = (await getPlant(S.runtime, await as(nAdmin), HP.id))!;
	assert.equal(view.organizationName, "Hill Country Network");
	assert.deepEqual(view.guidedSteps, {
		status: "shared",
		counts: {
			phases: [PHASE_0, PHASE_1],
			launchMilestones: { completed: 1, total: 3 },
			organization: { added: 2, finished: 1 },
		},
	});
	assert.equal(view.launch.status, "shared");
	assert.deepEqual(view.launch.status === "shared" && view.launch.milestones, { completed: 1, total: 3 });
	assert.deepEqual(await guided(nOwner, HP), view.guidedSteps);
});

test("AC:TARGET-IDN-023 an organization without its own list or articles gets no organization row, and never another's", async () => {
	assert.deepEqual(await guided(gaOwner, HP), {
		status: "shared",
		counts: { phases: [PHASE_0, PHASE_1], launchMilestones: { completed: 1, total: 3 }, organization: null },
	});
});

test("AC:TARGET-IDN-023 the launch milestones row exists only while a Launch Sunday date is set", async () => {
	await S.db.execute(sql`UPDATE launch SET target_date=NULL, status='planning' WHERE plant_id=${HP.id}`);
	try {
		const g = await guided(nAdmin, HP);
		assert.equal(g?.status === "shared" && g.counts.launchMilestones, null);
	} finally {
		await S.db.execute(sql`UPDATE launch SET target_date='2027-03-14', status='scheduled' WHERE plant_id=${HP.id}`);
	}
});

test("AC:TARGET-IDN-023 a plant with Tasks shared and no counted steps reads empty, or only its milestones", async () => {
	await S.db.execute(sql`INSERT INTO up_next_step(plant_id,step_key,phase,cause,release_number,after_move,released_at)
		VALUES(${EMPTY.id},${d0},0,'phase',1,false,clock_timestamp())`);
	await step(EMPTY, o0!, { status: "no_longer_needed" });
	assert.deepEqual(await guided(nAdmin, EMPTY), { status: "empty" });
	await S.db.execute(sql`INSERT INTO launch(plant_id,target_date,status) VALUES(${EMPTY.id},'2027-05-02','scheduled')`);
	await milestone(EMPTY, "a");
	assert.deepEqual(await guided(nAdmin, EMPTY), {
		status: "shared",
		counts: { phases: [], launchMilestones: { completed: 0, total: 1 }, organization: { added: 0, finished: 0 } },
	});
});

test("AC:TARGET-IDN-023 the counts never carry step names, task wording, notes or who did what, on the page read or in Evry", async () => {
	const view = await getPlant(S.runtime, await as(nAdmin), HP.id);
	const actor = (await as(nAdmin)) as RequestActor;
	const evry = await readOverseenPlant.invoke(
		S.runtime as never,
		{ authority: actor } as never,
		{ plantId: HP.id },
		null,
	);
	assert.equal(
		evry.rows[0]!.fields.guidedSteps,
		"Discovery · 2 done · 1 open; Core Group Development · 1 done · 2 open; Launch milestones · 1 of 3 completed; Suggested by Hill Country Network · 2 added · 1 finished",
	);
	const secrets = [
		NAMED,
		NOTE,
		"Subtask",
		"Launch task",
		ORG_KEY,
		hpOwner.account,
		...[d0, o0, declined0, declined2, d1, o1],
	];
	for (const key of [d0, o0, declined0, declined2, d1, o1]) secrets.push(STEPS.byKey.get(key!)!.title);
	for (const text of [JSON.stringify(view!.guidedSteps), JSON.stringify(evry)])
		for (const secret of secrets) assert.equal(text.includes(secret!), false, secret);
});

test("AC:TARGET-IDN-023 Owners and Admins only: a Member, the planter and an unlinked plant get nothing new", async () => {
	const member = await getPlant(S.runtime, await as(nMember), HP.id);
	assert.equal(member!.guidedSteps, null);
	assert.equal(member!.sections.tasks.status, "shared");
	assert.equal(await getPlant(S.runtime, await as(hpOwner), HP.id), null);
	assert.equal(await getPlant(S.runtime, await as(emptyOwner), EMPTY.id), null);
	for (const id of [R.id, randomUUID()]) assert.equal(await getPlant(S.runtime, await as(nAdmin), id), null);
});

test("AC:AF-029 AC:AF-030 Tasks sharing off for one organization withholds the section there only", async () => {
	await S.call(
		"privacy.setSharing",
		hpOwner,
		S.command({
			plant: HP,
			organization: GA,
			relationshipId: hpToGA,
			category: "tasks",
			enabled: false,
			expectedConsentRevision: "1",
		}),
	);
	assert.deepEqual(await guided(gaOwner, HP), { status: "withheld" });
	assert.equal((await guided(nAdmin, HP))?.status, "shared");
	const evry = await readOverseenPlant.invoke(
		S.runtime as never,
		{ authority: await as(gaOwner) } as never,
		{
			plantId: HP.id,
		},
		null,
	);
	assert.equal("guidedSteps" in evry.rows[0]!.fields, false);
	assert.equal(evry.rows[0]!.fields.tasks, "Not shared");
});

test("AC:AF-031 AC:AF-040 a plant that leaves the organization takes every count with it", async () => {
	await S.call(
		"associations.end",
		hpOwner,
		S.command({
			relationshipId: hpToN,
			pair: { kind: "plant", subject: HP, organization: N },
			confirmed: true,
			reason: null,
		}),
	);
	assert.equal(await getPlant(S.runtime, await as(nAdmin), HP.id), null);
	const evry = await readOverseenPlant.invoke(
		S.runtime as never,
		{ authority: await as(nAdmin) } as never,
		{
			plantId: HP.id,
		},
		null,
	);
	assert.equal(evry.status, "not_found");
	assert.deepEqual(evry.rows, []);
});
