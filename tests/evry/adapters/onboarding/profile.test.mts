import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import type { Database } from "../../../../packages/db/src/client.ts";
import { readViewer } from "../../../../packages/domain/src/access/session.ts";
import { readOnboardingEntry } from "../../../../packages/domain/src/onboarding/index.ts";
import { evryActor } from "../../../../packages/evry/src/context/actor.ts";
import { invokeRead } from "../../../../packages/evry/src/catalog/invoke.ts";
import { READ_DOMAINS } from "../../../../packages/evry/src/catalog/catalog.ts";
import type { ReadAdapter } from "../../../../packages/evry/src/catalog/types.ts";
import { FOUNDATION_ARTICLES } from "../../../../apps/web/src/features/onboarding/foundations.ts";
import { nativePorts } from "../../evals/settings-ports.mts";
import { evalDatabase, seedHope } from "../../evals/golden-church.mts";
import { seedFoundationReading, seedSetup, SETUP_SPECS, type SetupName } from "../../evals/setup-church.mts";

let close: () => Promise<void>;
let db: Database;
const native = nativePorts();
const READ = ["Understanding the 4 Pillars", "Setting Your Initial Goals"];

before(async () => {
	const database = await evalDatabase({ prefix: "evryprofile", max: 4 });
	close = database.close;
	db = database.pools.runtime;
	await seedHope(database.admin, { seatNames: true });
	await seedSetup(database.admin, db, native);
	await seedFoundationReading(database.admin, "sender", READ);
});
after(() => close?.());

const actorOf = async (who: SetupName) =>
	readViewer(db, SETUP_SPECS[who].session as never).then((v) => evryActor(v!.authority!, v!.discovery));
const adapter = Object.values(READ_DOMAINS)
	.flat()
	.find((a) => a.operation === "discovery.getProfile") as unknown as ReadAdapter<unknown>;

async function homeFoundations(who: SetupName) {
	const actor = await actorOf(who);
	const session = {
		status: "active",
		accountId: actor.accountId,
		sessionId: actor.session,
		expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
	};
	const entry = await readOnboardingEntry(db, native.onboarding, session as never, actor.authority, true);
	assert.ok(entry.kind === "discovery");
	const profile = entry.profile as { reading: { articles: { articleId: string }[] } };
	const read = new Set(profile.reading.articles.map((a) => a.articleId));
	return FOUNDATION_ARTICLES.map((a) => ({ title: a.title, read: read.has(a.id) }));
}

test("discovery.getProfile names each foundation article read or not read yet in the Discovery home's order, and its count matches the home's though a non-foundation article was also read", async () => {
	const result = await invokeRead(db, await actorOf("sender"), adapter, {}, native);
	const home = await homeFoundations("sender");
	assert.deepEqual(
		home.filter((a) => a.read).map((a) => a.title),
		READ,
	);
	assert.deepEqual(
		{
			foundations: result.facts?.foundations,
			foundationsRead: result.facts?.foundationsRead,
			foundationsTotal: result.facts?.foundationsTotal,
		},
		{
			foundations: home.map((a) => `${a.title} (${a.read ? "read" : "not read yet"})`).join("; "),
			foundationsRead: home.filter((a) => a.read).length,
			foundationsTotal: home.length,
		},
	);
	assert.equal(
		result.facts?.foundations,
		"Is Church Planting Your Calling? (not read yet); Understanding the 4 Pillars (read); Defining Your Church Values (not read yet); The Worship/Walk/Work/Witness Model (not read yet); Setting Your Initial Goals (read); Finding a Coach/Mentor (not read yet)",
	);
	assert.equal(result.facts?.foundationsRead, 2);
});

test("discovery.getProfile marks every foundation not read yet for a Discovery account with no reading", async () => {
	const result = await invokeRead(db, await actorOf("discovery"), adapter, {}, native);
	assert.equal(result.facts?.foundationsRead, 0);
	assert.equal(result.facts?.foundations, FOUNDATION_ARTICLES.map((a) => `${a.title} (not read yet)`).join("; "));
});
