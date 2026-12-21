import "../../support/check-local.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import type { Database } from "../../../packages/db/src/client.ts";
import { landingFor } from "../../../packages/contracts/src/identity/navigation.ts";
import { createDiscoveryResult, resumeResult } from "../../../packages/contracts/src/onboarding/results.ts";
import { readViewer } from "../../../packages/domain/src/access/session.ts";
import { readPlantSetupComplete } from "../../../packages/domain/src/identity/index.ts";
import { readOnboardingEntry } from "../../../packages/domain/src/onboarding/index.ts";
import {
	approveProposal,
	createConversation,
	evryActor,
	executeProposal,
	readConversation,
	readReview,
	reviseProposal,
	runTurn,
	submitTurn,
	type EvryActor,
	type NativePorts,
	type Proposal,
} from "../../../packages/evry/src/index.ts";
import { scriptedQualifiedModel } from "../../../packages/evry-scripted/src/index.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { nativePorts } from "./settings-ports.mts";
import { evalDatabase, GRACE_AUSTIN, NETWORK, seedHope } from "./golden-church.mts";
import { seedFoundationReading, seedSetup, SETUP_SPECS, type SetupName } from "./setup-church.mts";
import { FOUNDATION_ARTICLES } from "../../../apps/web/src/features/onboarding/foundations.ts";

type Change = { field: string; before: unknown; after: unknown };
type Case = {
	id: string;
	criterion: number;
	actor: SetupName;
	zone?: null;
	ask: string;
	calls: string[];
	answer?: string[];
	never?: string[];
	proposal?: { operation: string; target: string; changes?: Change[]; notes?: string[]; refusal?: string | null };
	revise?: { input: unknown; changes: Change[] };
	approve?: true;
	retry?: true;
};
const { cases } = JSON.parse(
	readFileSync(new URL("./onboarding.cases.json", import.meta.url), "utf8")
		.replaceAll("{NETWORK}", NETWORK)
		.replaceAll("{GRACE_AUSTIN}", GRACE_AUSTIN),
) as { cases: Case[] };

let close: () => Promise<void>;
let db: Database;
const mail: { to: string; purpose: string }[] = [];
const native: NativePorts = nativePorts(mail);
const model = scriptedQualifiedModel();
const freshActor = async (session: string) => {
	const viewer = await readViewer(db, session as never);
	return viewer?.authority ? evryActor(viewer.authority, viewer.discovery) : null;
};
const BROWSER = "America/New_York";
const actorOf = async (who: SetupName, zone: string | null = BROWSER): Promise<EvryActor> => ({
	...(await freshActor(SETUP_SPECS[who].session))!,
	...(zone && { browserZone: zone }),
});
const noReminders = async () => {
	throw Error("unexpected task reminder replan");
};

before(async () => {
	const database = await evalDatabase({ prefix: "evryonb", max: 10 });
	close = database.close;
	db = database.pools.runtime;
	await seedHope(database.admin, { seatNames: true });
	await seedSetup(database.admin, db, native);
	await seedFoundationReading(database.admin, "sender", ["Understanding the 4 Pillars", "Setting Your Initial Goals"]);
	mail.length = 0;
});
after(() => close?.());

async function ask(actor: EvryActor, conversationId: string, text: string) {
	await submitTurn(db, actor, conversationId, { requestKey: randomUUID(), text, references: [] });
	const [claim] = await claimDue(db, ["assistant_turn"], 1, 240);
	assert.ok(claim, "the turn is queued");
	const outcome = await runTurn(
		{ db, model, freshActor, native },
		{ turnId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ claimStart: new Date(), claimEnd: new Date() },
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	assert.equal(outcome, "succeeded", text);
	const read = await readConversation(db, actor, conversationId);
	const start = read.events.findLastIndex((e) => e.kind === "user_message");
	const turn = read.events.slice(start + 1);
	const reads = turn.flatMap((e) =>
		e.kind === "tool_result" && typeof e.body.operation === "string" && e.body.operation !== "evry.prepareProposal"
			? [e.body.operation]
			: [],
	);
	const answer = turn
		.flatMap((e) => (e.kind === "assistant_text" && typeof e.body.text === "string" ? [e.body.text] : []))
		.join("");
	const ids = turn.flatMap((e) =>
		e.kind === "tool_result" && typeof (e.body.result as { proposalId?: unknown })?.proposalId === "string"
			? [(e.body.result as { proposalId: string }).proposalId]
			: [],
	);
	const proposals = ids.map((id) => read.reviews[id]).filter((p): p is Proposal => Boolean(p));
	return { reads, answer, proposals };
}

async function approveAndRun(actor: EvryActor, proposal: Proposal) {
	await approveProposal(db, actor, proposal.id, { revision: proposal.revision, digest: proposal.digest }, null);
	const [claim] = await claimDue(db, ["evry_effect"], 1, 60);
	assert.ok(claim, "the effect is queued");
	const outcome = await executeProposal(
		db,
		{ jobId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ reminders: noReminders, phaseNotices: async () => undefined },
		null,
		native,
	);
	await transaction(db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	return outcome;
}

async function onboardingScreen(who: SetupName) {
	const actor = await actorOf(who);
	const session = {
		status: "active",
		accountId: actor.accountId,
		sessionId: actor.session,
		expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
	};
	return readOnboardingEntry(db, native.onboarding, session as never, actor.authority, true);
}
async function resume(who: SetupName) {
	const screen = await onboardingScreen(who);
	assert.ok(screen.kind === "plant");
	const result = resumeResult.parse(screen.resume);
	assert.ok(result.status === "available");
	return result;
}
async function home(who: SetupName) {
	const actor = await actorOf(who);
	const plant =
		actor.owner.kind === "plant"
			? (await readPlantSetupComplete(db, actor.session as never, actor.owner as never))
				? "complete"
				: "incomplete"
			: "none";
	return landingFor({ status: "active", plant });
}
const rows = async (query: ReturnType<typeof sql>) => (await db.execute(query)).rows as Record<string, unknown>[];
const discoveryOf = (who: SetupName) =>
	rows(sql`SELECT (converted_at IS NOT NULL) AS closed FROM discovery WHERE account_id=${SETUP_SPECS[who].account}`);
const churchOf = (who: SetupName) =>
	rows(sql`SELECT p.name, p.phase, p.timezone, s.role, pe.display_name AS person FROM seat s JOIN plant p ON p.id=s.plant_id
		LEFT JOIN person pe ON pe.tenant_id=p.id AND pe.linked_account_id=s.account_id
		WHERE s.account_id=${SETUP_SPECS[who].account} AND s.ended_at IS NULL`);
const seatsOf = (who: SetupName) =>
	rows(
		sql`SELECT p.name, s.role FROM seat s JOIN plant p ON p.id=s.plant_id WHERE s.account_id=${SETUP_SPECS[who].account} AND s.ended_at IS NULL`,
	);

const SETTLED: Record<string, { before?: () => Promise<void>; after?: () => Promise<void> }> = {
	"ONB-01": {
		after: async () => {
			const r = await resume("setupOwner");
			assert.deepEqual(
				[r.journey, r.launch, r.lead, r.completion],
				[{ status: "pending" }, { status: "pending" }, { answer: "pending" }, { status: "unfinished" }],
			);
		},
	},
	"ONB-02": {
		before: async () => assert.deepEqual((await resume("setupOwner")).journey, { status: "pending" }),
		after: async () => {
			const r = await resume("setupOwner");
			assert.deepEqual(
				[
					r.journey.status === "saved" && r.journey.value,
					r.launch.status === "saved" && r.launch.value,
					r.currentPhase,
				],
				[{ answer: "discerning" }, { answer: "skip" }, 1],
			);
		},
	},
	"ONB-04": {
		after: async () => {
			const r = await resume("setupOwner");
			assert.deepEqual(
				[r.journey.status === "saved" && r.journey.value, r.currentPhase],
				[{ answer: "existing", phase: 2 }, 2],
			);
		},
	},
	"ONB-08": {
		before: async () => assert.deepEqual((await resume("setupOwner")).lead, { answer: "pending" }),
		after: async () => {
			assert.equal((await resume("setupOwner")).lead.answer, "skip");
			assert.deepEqual(
				await rows(
					sql`SELECT r.name FROM team_role r JOIN plant p ON p.id=r.plant_id WHERE p.name='Cedar Creek Church'`,
				),
				[],
			);
		},
	},
	"ONB-09": {
		after: async () => {
			const lead = (await resume("setupOwner")).lead;
			assert.ok(lead.answer === "yes");
			assert.deepEqual(
				await rows(sql`SELECT t.name AS team, r.name AS role, pe.display_name AS person FROM team_role r JOIN team t ON t.id=r.team_id
					JOIN person pe ON pe.id=${lead.assignment.personId} WHERE r.id=${lead.assignment.roleId}`),
				[{ team: "Leadership", role: "Lead pastor", person: "Casey Rivera" }],
			);
		},
	},
	"ONB-11": {
		before: async () => assert.equal(await home("setupOwner"), "/onboarding"),
		after: async () => {
			assert.notEqual(await home("setupOwner"), "/onboarding");
			assert.equal((await resume("setupOwner")).completion.status, "completed");
		},
	},
	"ONB-12": {
		after: async () =>
			assert.deepEqual(
				await rows(
					sql`SELECT count(*)::int AS n FROM audit_event a JOIN plant p ON p.id=a.tenant_id WHERE p.name='Cedar Creek Church' AND a.kind='complete'`,
				),
				[{ n: 1 }],
			),
	},
	"ONB-13": {
		before: async () => assert.deepEqual(await seatsOf("seatless"), []),
		after: async () => assert.deepEqual(await seatsOf("seatless"), [{ name: "Harvest Point", role: "owner" }]),
	},
	"ONB-15": {
		before: async () => assert.equal((await onboardingScreen("explorer")).kind, "start"),
		after: async () => {
			const screen = await onboardingScreen("explorer");
			assert.equal(screen.kind, "discovery");
			assert.deepEqual(mail.at(-1), { to: "explorer@example.test", purpose: "discovery_receipt" });
		},
	},
	"ONB-16": {
		after: async () => {
			const screen = await onboardingScreen("discovery");
			assert.ok(screen.kind === "discovery");
			assert.equal(createDiscoveryResult.shape.profile.parse(screen.profile).relationships.length, 1);
		},
	},
	"ONB-19": {
		before: async () => assert.deepEqual(await seatsOf("discovery"), []),
		after: async () => {
			assert.deepEqual(await seatsOf("discovery"), [{ name: "Harvest Point", role: "owner" }]);
			assert.equal((await churchOf("discovery"))[0]?.timezone, BROWSER);
			assert.deepEqual(
				await rows(sql`SELECT o.name FROM affiliation a JOIN organization o ON o.id=a.organization_id JOIN seat s ON s.plant_id=a.plant_id
					WHERE s.account_id=${SETUP_SPECS.discovery.account} AND a.ended_at IS NULL`),
				[{ name: "Hill Country Network" }],
			);
		},
	},
	"ONB-20": { after: async () => assert.equal((await seatsOf("discovery")).length, 1) },
	"ONB-21": { after: async () => assert.deepEqual(await seatsOf("starter"), []) },
	"ONB-22": {
		before: async () => assert.deepEqual(await seatsOf("starter"), []),
		after: async () => {
			assert.deepEqual(await churchOf("starter"), [
				{ name: "Riverside Church", phase: 1, timezone: BROWSER, role: "owner", person: "Riley Park" },
			]);
			assert.deepEqual(await rows(sql`SELECT count(*)::int AS n FROM plant WHERE name='Riverside Church'`), [{ n: 1 }]);
		},
	},
	"ONB-23": {
		after: async () =>
			assert.deepEqual(await rows(sql`SELECT count(*)::int AS n FROM plant WHERE name='Riverside Church'`), [{ n: 1 }]),
	},
	"ONB-24": {
		before: async () => {
			assert.notEqual((await onboardingScreen("former")).kind, "discovery");
			assert.deepEqual(await discoveryOf("former"), []);
		},
		after: async () => assert.equal((await onboardingScreen("former")).kind, "discovery"),
	},
	"ONB-27": {
		after: async () => {
			assert.deepEqual(await discoveryOf("sender"), [{ closed: false }]);
			assert.deepEqual(await seatsOf("sender"), []);
		},
	},
	"ONB-34": {
		after: async () => {
			const screen = await onboardingScreen("sender");
			assert.ok(screen.kind === "discovery");
			const read = new Set(
				(screen.profile as { reading: { articles: { articleId: string }[] } }).reading.articles.map((a) => a.articleId),
			);
			assert.deepEqual(
				FOUNDATION_ARTICLES.filter((a) => read.has(a.id)).map((a) => a.title),
				["Understanding the 4 Pillars", "Setting Your Initial Goals"],
				"the Discovery home marks the same two read",
			);
		},
	},
	"ONB-30": { after: async () => assert.equal((await resume("setupOwner")).lead.answer, "yes") },
	"ONB-31": { after: async () => assert.equal((await resume("setupOwner")).lead.answer, "yes") },
	"ONB-28": {
		before: async () => assert.deepEqual(await discoveryOf("sender"), [{ closed: false }]),
		after: async () => {
			assert.deepEqual(await churchOf("sender"), [
				{ name: "Grace Point", phase: 1, timezone: BROWSER, role: "owner", person: "Morgan Hale" },
			]);
			assert.deepEqual(
				await rows(sql`SELECT o.name, a.share_people AS people, a.share_meetings AS meetings FROM affiliation a
					JOIN organization o ON o.id=a.organization_id JOIN plant p ON p.id=a.plant_id
					WHERE p.name='Grace Point' AND a.ended_at IS NULL`),
				[{ name: "Grace Austin", people: false, meetings: false }],
			);
			assert.deepEqual(
				await rows(
					sql`SELECT count(*)::int AS n FROM affiliation WHERE account_id=${SETUP_SPECS.sender.account} AND ended_at IS NULL`,
				),
				[{ n: 0 }],
			);
			assert.deepEqual(await discoveryOf("sender"), [{ closed: true }]);
		},
	},
};

test("INV-evry-onboarding: every setup and Discovery case passes on the scripted model, and each approved change reads back on /onboarding", async () => {
	for (const c of cases) {
		const actor = await actorOf(c.actor, c.zone);
		const conversation = (await createConversation(db, actor, { requestKey: randomUUID() })).id;
		await SETTLED[c.id]?.before?.();
		const turn = await ask(actor, conversation, c.ask);
		assert.deepEqual(turn.reads, c.calls, `${c.id} reads`);
		for (const text of c.answer ?? [])
			assert.ok(turn.answer.includes(text), `${c.id} answer ${JSON.stringify(turn.answer)} has ${text}`);
		for (const text of c.never ?? [])
			assert.ok(!turn.answer.includes(text), `${c.id} answer ${JSON.stringify(turn.answer)} never says ${text}`);
		if (!c.proposal) {
			assert.equal(turn.proposals.length, 0, `${c.id} prepares no review`);
			await SETTLED[c.id]?.after?.();
			continue;
		}
		assert.equal(turn.proposals.length, 1, `${c.id} prepares one review: ${turn.answer}`);
		let [proposal] = turn.proposals as [Proposal];
		const expected = c.proposal;
		assert.equal(proposal.operation, expected.operation, c.id);
		assert.equal(proposal.status, "pending", `${c.id}: nothing runs before approval`);
		assert.equal(proposal.review.target?.label, expected.target, `${c.id} target`);
		if (expected.changes) assert.deepEqual(proposal.review.changes, expected.changes, `${c.id} changes`);
		for (const line of expected.notes ?? [])
			assert.ok(
				proposal.review.notes?.some((n) => n.includes(line)),
				`${c.id} notes ${JSON.stringify(proposal.review.notes)} have ${line}`,
			);
		if (expected.refusal !== undefined)
			assert.equal(proposal.review.refusal ?? null, expected.refusal, `${c.id} refusal`);
		if (expected.refusal) await assert.rejects(approveAndRun(actor, proposal), `${c.id} cannot be approved`);
		if (c.revise) {
			proposal = await reviseProposal(
				db,
				actor,
				proposal.id,
				{ operation: proposal.operation, revision: proposal.revision, input: c.revise.input },
				null,
				native,
			);
			assert.deepEqual(proposal.review.changes, c.revise.changes, `${c.id} revised changes`);
		}
		await SETTLED[c.id]?.before?.();
		if (!c.approve) continue;
		assert.equal(await approveAndRun(actor, proposal), "completed", `${c.id} runs once approved`);
		if (c.retry) {
			await approveProposal(
				db,
				actor,
				proposal.id,
				{ revision: proposal.revision, digest: proposal.digest },
				null,
			).catch(() => null);
			assert.deepEqual(await claimDue(db, ["evry_effect"], 1, 60), [], `${c.id} runs only once`);
		}
		assert.equal((await readReview(db, await actorOf(c.actor), proposal.id)).outcome, "completed", `${c.id} card`);
		await SETTLED[c.id]?.after?.();
	}
});
