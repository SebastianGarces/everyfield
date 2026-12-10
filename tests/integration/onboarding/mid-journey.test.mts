import "../platform/setup.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { accountId, sessionId } from "../../../packages/contracts/src/common/index.ts";
import type { OnboardingContext, OnboardingProducer } from "../../../packages/contracts/src/onboarding/server.ts";
import { readViewer } from "../../../packages/domain/src/access/index.ts";
import { dashboardReader } from "../../../packages/domain/src/dashboard/index.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import type { Tx } from "../../../packages/domain/src/onboarding/core.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { readCatalog } from "../../../packages/domain/src/phases/index.ts";
import { catchUpReader, createUpNextReader, sweepUpNext } from "../../../packages/domain/src/tasks/index.ts";
import { stepsOfPhase } from "../../../packages/domain/src/tasks/upnext.ts";
import { ok } from "../../support/fixture.mts";
import { testDatabase } from "../../support/test-database.mts";

const database = await testDatabase({ prefix: "midjourney", max: 6 });
const { admin } = database;
const db = database.pools.runtime;
type Api = OnboardingProducer<Tx>;
type Answer<K extends keyof Api> = Awaited<ReturnType<Api[K]>>;
type Calls = { [K in keyof Api]: (tx: Tx, context: OnboardingContext, raw: unknown) => Promise<Answer<K>> };
type Account = { id: ReturnType<typeof accountId.parse>; session: ReturnType<typeof sessionId.parse> };
type Plant = Extract<OnboardingContext["selected"], { kind: "plant" }>;
let api: Calls;
const upNext = createUpNextReader({ criteria: async () => ({}) });

const command = (input: object, expectedRevision = "1") => ({ requestKey: randomUUID(), expectedRevision, input });
const call = <K extends keyof Api>(name: K, a: Account, q: unknown, selected?: OnboardingContext["selected"]) =>
	gatedTransaction(db, (tx) =>
		api[name](tx, { session: a.session, selected: selected ?? { kind: "account", id: a.id } }, q),
	);

async function account(kind: "planter" | "discovery"): Promise<Account> {
	const a = { id: accountId.parse(randomUUID()), user: randomUUID(), session: sessionId.parse(randomUUID()) };
	await admin.execute(
		sql`INSERT INTO auth_user(id,name,email,email_verified) VALUES(${a.user},'Synthetic',${a.user + "@example.test"},true)`,
	);
	await admin.insert(t.account).values({
		id: a.id,
		auth_user_id: a.user,
		registration_kind: kind,
		registration_state: kind === "planter" ? "active" : "pending_domain",
	});
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${a.session},${a.user},${randomUUID()},clock_timestamp()+interval '1 day')`,
	);
	return a;
}

async function finishAt(a: Account, plant: Plant, revision: string, phase: number) {
	await sweepUpNext(db, 1000);
	const journey = ok(
		await call(
			"declareJourney",
			a,
			command({ journey: { answer: "existing", phase }, launch: { answer: "no_date" } }, revision),
			plant,
		),
	);
	assert.equal(journey.currentPhase, phase);
	ok(await call("complete", a, command({}, journey.revision), plant));
}

async function signedUpAt(phase: number) {
	const a = await account("planter");
	const made = ok(
		await call("createPlant", a, command({ name: "Cole Creek Church", timeZone: "America/Chicago", confirmed: true })),
	);
	await finishAt(a, made.plant, made.revision, phase);
	return a;
}

async function convertedAt(phase: number) {
	const a = await account("discovery");
	const started = ok(await call("createDiscovery", a, command({})));
	const profile = ok(await call("getDiscoveryProfile", a, {}));
	if (profile.status !== "active") assert.fail(JSON.stringify(profile));
	const converted = ok(
		await call(
			"convertDiscovery",
			a,
			command(
				{
					discoveryId: started.profile.discoveryId,
					name: "Rivera Commons",
					timeZone: "America/Chicago",
					confirmed: true,
					relationships: [],
					ended: [],
				},
				profile.profile.revision,
			),
		),
	);
	assert.equal(converted.currentPhase, 1);
	await finishAt(a, converted.plant, converted.revision, phase);
	return a;
}

async function overview(a: Account) {
	const viewer = await readViewer(db, a.session);
	const authority = viewer?.authority ?? assert.fail("no authority");
	assert.equal(await dashboardReader.resolveHome(db, authority), "complete");
	return {
		frame: ok(await dashboardReader.readAvailableActions(db, authority)),
		metrics: ok(await dashboardReader.readMetrics(db, authority)),
		activity: ok(await dashboardReader.readActivity(db, authority)),
		upNext: ok(await upNext.readUpNext(db, authority)),
		catchUp: ok(await catchUpReader.readCatchUp(db, authority)),
	};
}

before(() => {
	api = createOnboardingProducer({ relationships: async () => {}, enqueue: async () => {} }) as unknown as Calls;
});
after(() => database.close());

for (const [how, start, phase] of [
	["picked Phase 4 Pre-launch at setup", signedUpAt, 4],
	["converted from Discovery at Phase 2", convertedAt, 2],
] as const)
	test(`a church plant that ${how} loads every Overview read for its own phase`, async () => {
		const names = (await readCatalog()).phases;
		const read = await overview(await start(phase));
		assert.equal(read.frame.phase, phase);
		assert.deepEqual(
			read.activity.entries.filter((e) => e.change.kind === "phase_changed").map((e) => e.change),
			[{ kind: "phase_changed", phase }],
		);
		assert.deepEqual(read.upNext.phase, { phase, name: names[phase]!.name });
		const ownSteps = stepsOfPhase(phase).map((s) => s.key);
		assert.ok(read.upNext.steps.length > 0, "Up next lists steps right after setup");
		assert.deepEqual(
			read.upNext.steps.filter((s) => !ownSteps.includes(s.key)),
			[],
			"Up next lists only the started phase's steps",
		);
		assert.deepEqual(read.upNext.catchUp, { intro: true }, "the intro shows, and the card names read.upNext.phase");
		const earlier = read.catchUp.groups.map((g) => g.phase.phase);
		assert.ok(earlier.length > 0, "Catch up lists earlier phases");
		assert.deepEqual(
			earlier.filter((n) => n >= phase),
			[],
			"Catch up lists only phases before the start",
		);
	});
