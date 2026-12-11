import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
	approveProposal,
	createConversation,
	evryActor,
	executeProposal,
	readConversation,
	readReview,
	submitTurn,
	type EvryActor,
	type NativePorts,
	type Proposal,
} from "../../../packages/evry/src/index.ts";
import { conversationState, readReviews } from "../../../packages/evry/src/conversations/store.ts";
import { outcomeOf } from "../../../packages/evry/src/context/compile.ts";
import { reviewsRead } from "../../../packages/evry/src/runtime/tools.ts";
import { readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import type { SourceResult } from "../../../packages/evry/src/catalog/types.ts";
import { readViewer } from "../../../packages/domain/src/access/session.ts";
import { describeOrganizationCode } from "../../../packages/domain/src/organizations/codes.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { nativePorts } from "../../evry/evals/settings-ports.mts";
import {
	accounts,
	actor,
	admin,
	db,
	organization,
	plant,
	scripted,
	setup,
	sql,
	teardown,
	work,
} from "../../evry/runtime/support.mts";
import type { LanguageModelV4 } from "../../../packages/evry/node_modules/@ai-sdk/provider/dist/index.js";
import { setServerEnv } from "../../support/server-env.mts";

setServerEnv();
const network = randomUUID();
const CREATE = "Create a sign-up code";
const LIST = "Show our sign-up codes";
const sentToModel: string[] = [];
let native: NativePorts;
let owner: EvryActor;
let orgAdmin: EvryActor;
let orgMember: EvryActor;
let networkOwner: EvryActor;
let discovery: EvryActor;

const recorded = () => {
	const qualified = scripted();
	if (qualified.status !== "qualified") throw Error("the scripted model is always qualified");
	const { model } = qualified;
	const recording: LanguageModelV4 = {
		...model,
		doGenerate: (options) => {
			sentToModel.push(JSON.stringify(options));
			return model.doGenerate(options);
		},
		doStream: (options) => {
			sentToModel.push(JSON.stringify(options));
			return model.doStream(options);
		},
	};
	return { ...qualified, model: recording };
};

async function account(name: string) {
	const a = { id: randomUUID(), user: randomUUID(), session: randomUUID() };
	await admin.execute(
		sql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${a.user},${`${a.id}@example.test`},true,${name})`,
	);
	await admin.execute(
		sql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${a.id},${a.user},'active','planter')`,
	);
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${a.session},${a.user},${randomUUID()},clock_timestamp()+interval '1 day')`,
	);
	return a;
}
async function actorOf(session: string) {
	const viewer = await readViewer(db, session as never);
	assert.ok(viewer?.authority);
	return evryActor(viewer.authority, viewer.discovery);
}
async function seated(name: string, org: string, role: string) {
	const a = await account(name);
	await admin.execute(
		sql`INSERT INTO seat(account_id,organization_id,role,accepted_at) VALUES(${a.id},${org},${role},clock_timestamp())`,
	);
	return actorOf(a.session);
}

before(async () => {
	await setup();
	native = nativePorts();
	await admin.execute(
		sql`INSERT INTO organization(id,kind,name,timezone,material_revision) VALUES(${network},'sending_network','Harvest Network','America/Denver',1)`,
	);
	owner = await actor("orgOwner");
	orgAdmin = await seated("Ada Admin", organization, "admin");
	orgMember = await seated("Mel Member", organization, "member");
	networkOwner = await seated("Nia Network", network, "owner");
	const explorer = await account("Dee Discovery");
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${explorer.id})`);
	discovery = await actorOf(explorer.session);
});
after(teardown);

async function turn(who: EvryActor, text: string, conversation?: string) {
	const id = conversation ?? (await createConversation(db, who, { requestKey: randomUUID() })).id;
	await submitTurn(db, who, id, { requestKey: randomUUID(), text });
	assert.equal(await work(recorded(), { native }), "succeeded");
	const page = await readConversation(db, who, id);
	const asked = page.events.findLast((e) => e.kind === "user_message")!.sequence;
	const events = page.events.filter((e) => e.sequence > asked);
	const answer = events
		.flatMap((e) => (e.kind === "assistant_text" ? [(e.body as { text: string }).text] : []))
		.join("");
	const list = events.findLast(
		(e) => e.kind === "tool_result" && (e.body as { operation?: string }).operation === "associations.listCodes",
	);
	const proposals = Object.values(page.reviews).filter((p): p is Proposal => p?.status === "pending");
	return { id, page, answer, proposals, list: (list?.body as { result: SourceResult } | undefined)?.result };
}
async function prepared(who: EvryActor, text: string, conversation?: string) {
	const { proposals, answer } = await turn(who, text, conversation);
	assert.equal(proposals.length, 1, answer);
	return proposals[0]!;
}
const approve = (who: EvryActor, p: Proposal) =>
	approveProposal(db, who, p.id, { revision: p.revision, digest: p.digest }, null);
async function execute(times = 1) {
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim, "the effect is queued");
	const outcomes = [];
	for (let n = 0; n < times; n++)
		outcomes.push(
			await executeProposal(
				db,
				{
					jobId: claim.id,
					tenantId: claim.tenant_id,
					leaseOwner: claim.lease_owner,
					generation: claim.claim_generation,
				},
				{
					reminders: async () => undefined,
					phaseNotices: async () => {
						throw Error("unexpected phase notice");
					},
				},
				null,
				native,
			),
		);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: "succeeded" }));
	return outcomes;
}
async function run(who: EvryActor, text: string, conversation?: string) {
	const p = await prepared(who, text, conversation);
	await approve(who, p);
	assert.deepEqual(await execute(), ["completed"]);
	return readReview(db, who, p.id);
}
const codes = async (org: string) =>
	(
		await admin.execute(
			sql`SELECT id,code,max_uses,revoked_at FROM organization_code WHERE organization_id=${org} ORDER BY created_at DESC`,
		)
	).rows as { id: string; code: string; max_uses: number; revoked_at: string | null }[];
async function fresh(
	org: string,
	{ code, uses = 25, age = "1 hour", lasts = "30 days" }: { code: string; uses?: number; age?: string; lasts?: string },
) {
	const id = randomUUID();
	await admin.execute(sql`INSERT INTO organization_code(id,organization_id,code,max_uses,created_at,expires_at)
		VALUES(${id},${org},${code},${uses},clock_timestamp()-${age}::interval,clock_timestamp()-${age}::interval+${lasts}::interval)`);
	return id;
}
const join = (code: string, who: string | null, ago = "1 minute") =>
	admin.execute(
		sql`INSERT INTO organization_code_use(code_id,account_id,used_at) VALUES(${code},${who},clock_timestamp()-${ago}::interval)`,
	);
const clear = (org: string) => admin.execute(sql`DELETE FROM organization_code WHERE organization_id=${org}`);
const demoted = async (who: EvryActor, change: ReturnType<typeof sql>, check: () => Promise<void>) => {
	const { rows } = await admin.execute(
		sql`SELECT role FROM seat WHERE account_id=${who.accountId} AND ended_at IS NULL`,
	);
	await admin.execute(sql`UPDATE seat SET ${change} WHERE account_id=${who.accountId}`);
	try {
		await check();
	} finally {
		await admin.execute(sql`UPDATE seat SET role=${rows[0]!.role},ended_at=NULL WHERE account_id=${who.accountId}`);
	}
};

test("an Owner's create makes no code before approval, and approving twice and running twice makes one code the card shows", async () => {
	await clear(network);
	const p = await prepared(networkOwner, CREATE);
	assert.equal(p.review.target?.label, "Harvest Network");
	assert.deepEqual(
		p.review.changes.map((c) => [c.field, c.after]),
		[
			["codeUses", 25],
			["codeDays", 30],
		],
	);
	assert.match(p.review.notes!.join(" "), /church plant or a Discovery account\. There is no approval step\./);
	assert.deepEqual(await codes(network), []);
	assert.equal(p.signupCode, undefined);

	await approve(networkOwner, p);
	await approve(networkOwner, p);
	assert.deepEqual(await execute(2), ["completed", "closed"]);
	await approve(networkOwner, p);
	assert.deepEqual(await claimDue(db, ["evry_effect"], 1, 60), []);
	const [made, ...more] = await codes(network);
	assert.deepEqual(more, []);
	for (const card of [
		await readReview(db, networkOwner, p.id),
		(await readConversation(db, networkOwner, p.conversationId)).reviews[p.id]!,
	]) {
		assert.equal(card.outcome, "completed");
		assert.deepEqual(
			[card.signupCode?.codeId, card.signupCode?.code, card.signupCode?.maxUses, card.signupCode?.state],
			[made!.id, made!.code, 25, "open"],
		);
		assert.equal(card.signupCode?.zone, "America/Denver");
	}
});

test("the same conversation can create a second code with the same values", async () => {
	await clear(organization);
	const first = await run(orgAdmin, "Make a sign-up code with 5 uses for 7 days");
	const second = await run(orgAdmin, "Make a sign-up code with 5 uses for 7 days", first.conversationId);
	assert.notEqual(first.signupCode?.code, second.signupCode?.code);
	assert.deepEqual(
		(await codes(organization)).map((c) => c.max_uses),
		[5, 5],
	);
});

for (const [ask, range] of [
	["Make a sign-up code with 1 uses", "2 to 500 uses"],
	["Make a sign-up code with 501 uses", "2 to 500 uses"],
	["Make a sign-up code for 0 days", "1 to 365 days"],
	["Make a sign-up code for 366 days", "1 to 365 days"],
] as const)
	test(`"${ask}" creates nothing and Evry says the code allows ${range}`, async () => {
		await clear(organization);
		const { answer, proposals } = await turn(owner, ask);
		assert.ok(answer.includes(range), answer);
		assert.match(answer, /Nothing was created\./);
		assert.deepEqual(proposals, []);
		assert.deepEqual(await codes(organization), []);
	});

test("the list is newest first with state, uses, zone and joiners, and names a removed account as removed", async () => {
	await clear(network);
	const used = await fresh(network, { code: "AAAAA2", uses: 2, age: "4 days" });
	const expired = await fresh(network, { code: "AAAAA3", age: "40 days" });
	const open = await fresh(network, { code: "AAAAA4", age: "1 day" });
	const revoked = await fresh(network, { code: "AAAAA5", age: "2 days" });
	await admin.execute(sql`UPDATE organization_code SET revoked_at=clock_timestamp() WHERE id=${revoked}`);
	const joiner = await account("Jo Joiner");
	await join(used, joiner.id, "2 hours");
	await join(used, null);

	const { page, list, answer } = await turn(networkOwner, "Who joined with our code?");
	assert.deepEqual(
		list!.rows.map((r) => [r.id, r.fields.state, r.fields.uses]),
		[
			[open, "Open", "Used 0 of 25"],
			[revoked, "Revoked", "Used 0 of 25"],
			[used, "Used up", "Used 2 of 2"],
			[expired, "Expired", "Used 0 of 25"],
		],
	);
	assert.deepEqual(
		list!.rows.map((r) => String(r.fields.ends).split(" ")[0]),
		["expires", "revoked", "expires", "expired"],
	);
	for (const r of list!.rows) assert.match(`${r.label} ${r.fields.ends}`, /Made .* MT .* MT$/);
	const people = String(list!.rows[2]!.fields.joined).split("\n");
	assert.match(people[0]!, new RegExp(`^Jo Joiner · ${joiner.id}@example\\.test · joined .* MT$`));
	assert.match(people[1]!, /^Removed account · joined .* MT$/);
	assert.equal(list!.completeness, "complete");
	assert.ok(answer.includes("2 people joined") && answer.includes("Jo Joiner") && answer.includes("Removed account"));
	assert.deepEqual(Object.fromEntries(Object.entries(page.signupCodes).map(([id, c]) => [id, c.code])), {
		[used]: "AAAAA2",
		[expired]: "AAAAA3",
		[open]: "AAAAA4",
		[revoked]: "AAAAA5",
	});
});

test("a list too long to show is partial and gives the true totals", async () => {
	await clear(network);
	for (let n = 0; n < 11; n++)
		await fresh(network, { code: `BBBBB${"23456789ABC"[n]}`, uses: 40, age: `${n + 1} hours` });
	const [newest] = await codes(network);
	for (let n = 0; n < 25; n++) await join(newest!.id, null, `${n + 1} minutes`);
	const { page, list } = await turn(networkOwner, LIST);
	assert.deepEqual(
		[list!.rows.length, list!.total, list!.next, list!.completeness, list!.facts?.joinedInAll],
		[10, 11, 2, "partial", 25],
	);
	assert.equal(String(list!.rows[0]!.fields.joined).split("\n").length, 20);
	assert.equal(list!.rows[0]!.fields.joinedShown, "Latest 20 of 25 people");
	assert.deepEqual([page.signupCodes[newest!.id]?.used, page.signupCodes[newest!.id]?.uses.length], [25, 20]);
});

test("a revoke names the code on its card, stops it at once and keeps the connection made with it", async () => {
	await clear(organization);
	const id = await fresh(organization, { code: "CCCCC2" });
	await fresh(organization, { code: "CCCCC3" });
	const connection = randomUUID();
	await admin.execute(
		sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
			VALUES(${connection},${plant},${organization},clock_timestamp(),false,false,false,false,false,false,false)`,
	);
	await admin.execute(
		sql`INSERT INTO organization_code_use(code_id,account_id,affiliation_id) VALUES(${id},${accounts.owner.id},${connection})`,
	);
	assert.match((await turn(owner, "Revoke our sign-up code")).answer, /^Which one should I revoke\?/);

	const p = await prepared(owner, "Revoke the sign-up code CCC CC2");
	assert.equal(p.operation, "associations.revokeCode");
	assert.equal(p.review.target?.id, id);
	assert.deepEqual([p.signupCode?.code, p.signupCode?.used, p.signupCode?.maxUses], ["CCCCC2", 1, 25]);
	assert.deepEqual(p.review.notes, [
		"The code and its link stop working at once. Connections already made with it stay.",
	]);
	assert.equal(await describeOrganizationCode(db, "CCCCC2" as never), "Synthetic");
	await approve(owner, p);
	assert.deepEqual(await execute(), ["completed"]);
	assert.equal(await describeOrganizationCode(db, "CCCCC2" as never), null);
	assert.equal((await readReview(db, owner, p.id)).signupCode?.state, "revoked");
	const { rows } = await admin.execute(sql`SELECT ended_at FROM affiliation WHERE id=${connection}`);
	assert.equal(rows[0]!.ended_at, null);
	await admin.execute(sql`DELETE FROM organization_code_use WHERE account_id=${accounts.owner.id}`);
	await admin.execute(sql`DELETE FROM affiliation WHERE id=${connection}`);
});

test("a closed code, another organization's code and a code that does not exist are not offered, with one same answer", async () => {
	await clear(organization);
	await clear(network);
	await fresh(network, { code: "DDDDD2" });
	const closed = await fresh(organization, { code: "DDDDD3" });
	await admin.execute(sql`UPDATE organization_code SET revoked_at=clock_timestamp() WHERE id=${closed}`);
	const answers = [];
	for (const code of ["DDDDD2", "DDDDD3", "DDDDD4"]) {
		const { answer, proposals } = await turn(owner, `Revoke the code ${code}`);
		assert.deepEqual(proposals, []);
		answers.push(answer);
	}
	assert.match(answers[0]!, /^None of your open sign-up codes matches that\./);
	assert.deepEqual(new Set(answers).size, 1);
	assert.equal((await codes(network))[0]!.revoked_at, null);
});

test("after a code closes, the created card shows no code and the list card shows its current state", async () => {
	await clear(organization);
	const card = await run(owner, CREATE);
	const listed = await turn(owner, LIST);
	const id = card.signupCode!.codeId;
	assert.equal(listed.page.signupCodes[id]?.state, "open");
	await run(owner, `Revoke the code ${card.signupCode!.code}`);
	assert.equal((await readReview(db, owner, card.id)).signupCode, undefined);
	assert.equal((await readConversation(db, owner, listed.id)).signupCodes[id]?.state, "revoked");
});

test("a Member, a church plant seat and a Discovery account cannot list, create or revoke, and Evry says who can", async () => {
	await clear(organization);
	await fresh(organization, { code: "EEEEE2" });
	const seats = [orgMember, await actor("owner"), await actor("member"), discovery];
	for (const who of seats) {
		const writes = readCatalog(who).reviewedWrites.map((w) => w.operation as string);
		assert.ok(!writes.includes("associations.createCode") && !writes.includes("associations.revokeCode"));
		for (const ask of [CREATE, LIST, "Revoke the code EEEEE2"]) {
			const { answer, proposals, list, page } = await turn(who, ask);
			assert.match(answer, /Only an Owner or Admin/, ask);
			assert.deepEqual(proposals, []);
			assert.deepEqual(list?.rows ?? [], []);
			assert.deepEqual(page.signupCodes, {});
		}
	}
	assert.equal((await codes(organization)).length, 1);
	assert.equal((await codes(organization))[0]!.revoked_at, null);
});

for (const [what, change] of [
	["demoted", sql`role='member'`],
	["removed", sql`ended_at=clock_timestamp()`],
] as const)
	test(`an Admin ${what} after a review was prepared cannot approve it and gets no code from an older conversation`, async () => {
		await clear(organization);
		const made = await run(orgAdmin, CREATE);
		const listed = await turn(orgAdmin, LIST);
		assert.ok(made.signupCode && Object.keys(listed.page.signupCodes).length);
		const pending = await prepared(orgAdmin, CREATE);
		const { code } = made.signupCode;
		const before = (await codes(organization)).length;
		await demoted(orgAdmin, change, async () => {
			await assert.rejects(approve(orgAdmin, pending));
			assert.deepEqual(await claimDue(db, ["evry_effect"], 1, 60), []);
			for (const reopen of [orgAdmin, await actorOf(orgAdmin.session).catch(() => orgAdmin)]) {
				for (const read of [
					() => readReview(db, reopen, made.id),
					() => readConversation(db, reopen, made.conversationId),
					() => readConversation(db, reopen, listed.id),
				])
					assert.ok(!JSON.stringify(await read().catch(() => null)).includes(code));
			}
		});
		assert.equal((await codes(organization)).length, before);
	});

test("another organization's Owner reads nothing of a conversation that holds codes", async () => {
	const { id } = await turn(owner, LIST);
	await assert.rejects(readConversation(db, networkOwner, id));
});

test("no code or link is in the stored events, stored reviews, model context or tool descriptions", async () => {
	await clear(organization);
	sentToModel.length = 0;
	const made = await run(owner, CREATE);
	const listed = await turn(owner, LIST, made.conversationId);
	const { code, codeId } = made.signupCode!;
	const day = String(listed.list!.rows[0]!.label).replace(/^Made (\w+ \d+).*/, "$1");
	const revoked = await run(owner, `Revoke the sign-up code from ${day}`, made.conversationId);
	assert.equal(revoked.review.target?.id, codeId);
	assert.equal(revoked.signupCode?.code, code);
	await turn(owner, "What happened with the changes you proposed?", made.conversationId);

	const state = await conversationState(db, owner, made.conversationId);
	const read = await readReviews(db, owner, made.conversationId, made.id);
	assert.ok(state && read);
	const { rows: events } = await admin.execute(
		sql`SELECT body FROM conversation_event WHERE conversation_id=${made.conversationId}`,
	);
	const { rows: reviews } = await admin.execute(
		sql`SELECT to_jsonb(p) AS stored FROM proposal p WHERE conversation_id=${made.conversationId}`,
	);
	assert.equal(reviews.length, 2);
	assert.ok(sentToModel.length > 0);
	for (const held of [
		JSON.stringify(events),
		JSON.stringify(reviews),
		JSON.stringify(state),
		state.reviews.map((r) => outcomeOf(r, "America/Chicago")).join("\n"),
		JSON.stringify(reviewsRead(read.total, read.reviews, "America/Chicago")),
		...sentToModel,
	]) {
		assert.ok(!held.includes(code));
		assert.doesNotMatch(held, /\/join\//);
	}
	assert.match(sentToModel.join("\n"), /you never see them/);
});
