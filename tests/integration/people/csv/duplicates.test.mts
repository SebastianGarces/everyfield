import { fixture, ok, refused } from "../../../support/fixture.mts";
import { sql, type SQL } from "../../../../packages/db/src/query.ts";
import {
	actionOf,
	authorityOf,
	church,
	isActivity,
	noReminders,
	reads,
	type Reply,
	type Row,
	withStatus,
} from "../people-support.mts";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import type { Context, WriteContext } from "../../../../packages/domain/src/people/core.ts";
import type { WriteTx } from "../../../../packages/domain/src/access/session.ts";
import { runDueImports } from "../../../../apps/web/src/features/people/import-export/run-imports.ts";
import { readPair } from "../../../../apps/web/src/features/people/corrections/server.ts";
import { readPeoplePage } from "../../../../apps/web/src/features/people/page-data.ts";
import { parseQuery } from "../../../../apps/web/src/features/people/model.ts";
import {
	dismissDuplicatePair,
	executeBulkImport,
	listDismissedDuplicatePairs,
	listDuplicatePairs,
	peopleCsv as csv,
	peopleMerge,
	peopleWriter as people,
	readPersonPage,
	restoreDuplicatePair,
	withPeopleWrite,
} from "../../../../packages/domain/src/people/index.ts";
import { gatedTransaction } from "../../../../packages/domain/src/operations/writes.ts";

const database = await fixture({ prefix: "t263" });
const { admin } = database;
const db = database.pools.runtime;
const plants = [database.tenant.id, (await database.plant()).id] as const;
const actors = [
	await database.actor({ kind: "plant", id: plants[0] }, "admin", { user: { name: "Ada Admin" } }),
	database.actors.member,
	await database.actor({ kind: "plant", id: plants[1] }, "admin"),
	database.actors.owner,
] as const;
type Who = 0 | 1 | 2 | 3;
const ctx = (who: Who = 0) => ({ session: actors[who].session, selected: church(plants[who === 2 ? 1 : 0]) });
const rows = async <T extends Row>(query: SQL) => (await admin.execute<T>(query)).rows;
const read = <T,>(who: Who, body: (t: WriteTx, c: Context) => Promise<T>) =>
	gatedTransaction(db, (t) => body(t, ctx(who)));
const actor = (who: Who = 0) => gatedTransaction(db, (t) => authorityOf(t, actors[who]));
const write = async <T,>(who: Who, body: (t: WriteTx, c: WriteContext) => Promise<Reply<T>>) =>
	withPeopleWrite(db, await actor(who), body);
type Pair = Record<"personId" | "withPersonId", Awaited<ReturnType<typeof person>>["id"]>;
const dismiss = (pair: { personId: string; withPersonId: string } | null, who: Who = 0) =>
	write(who, (t, c) => dismissDuplicatePair(t, c, pair));
const restore = (pair: Pair, who: Who = 0) => write(who, (t, c) => restoreDuplicatePair(t, c, pair));
const listed = async (who: Who = 0) => ok(await read(who, (t, c) => listDuplicatePairs(t, c))).items;
const dismissedList = async (who: Who = 0) => ok(await read(who, (t, c) => listDismissedDuplicatePairs(t, c))).items;
type Listed = { person: { id: string }; with: { id: string } };
const ids = (items: Listed[]) => items.map((x) => ({ personId: x.person.id, withPersonId: x.with.id }));
const bytes = (text: string) => new TextEncoder().encode(text);

async function person(name: string, input = {}) {
	return ok(
		await write(3, (t, c) =>
			people.createPerson(t, c, { requestKey: randomUUID(), input: { displayName: name, ...input } }),
		),
	).person;
}
async function flaggedPairs<const Names extends readonly string[]>(names: Names) {
	const tag = randomUUID().slice(0, 8);
	const existing: Awaited<ReturnType<typeof person>>[] = [];
	for (const n of names)
		existing.push(await person(`${n} Existing`, { email: `${n.toLowerCase()}-${tag}@example.test` }));
	const text =
		"first_name,last_name,email\r\n" +
		names.map((n) => `${n},Imported,${n.toLowerCase()}-${tag}@example.test\r\n`).join("");
	const preview = ok(await read(3, (t, c) => csv.previewImport(t, c, { file: bytes(text) })));
	const requestKey = randomUUID();
	ok(
		await executeBulkImport(db, await actor(3), {
			requestKey,
			file: bytes(text),
			fileDigest: preview.fileDigest,
			reviewDigest: preview.reviewDigest,
			choices: preview.rows.map((r) => ({ row: r.row, choice: "create_and_review" })),
		}),
	);
	await runDueImports(db, 10);
	const receipt = ok(await read(3, (t, c) => csv.getImportReceipt(t, c, { requestKey })));
	return names.map((_, i) => ({
		personId: withStatus(
			receipt.rows.find((r) => r.row === i + 1)!,
			"created",
		).personId,
		withPersonId: existing[i]!.id,
	})) as { [K in keyof Names]: Pair };
}
const mine = (pairs: Pair[]) => (items: Listed[]) =>
	ids(items).filter((x) => pairs.some((p) => p.personId === x.personId));
const audits = async (pair: Pair) =>
	rows(sql`SELECT tenant_id::text,actor_id::text,action,kind,subject_type,subject_id::text,metadata FROM audit_event
 WHERE subject_id=${sql.param(pair.personId)}::uuid AND action IN ('people.duplicate_dismissed','people.duplicate_restored')
 ORDER BY occurred_at,id`);
const dismissals = async (pair: Pair) =>
	(
		await rows(
			sql`SELECT count(*)::int n FROM person_duplicate_dismissal WHERE person_id=${sql.param(pair.personId)}::uuid`,
		)
	)[0]!.n;

after(async () => {
	await database.close();
});

test("AC:TARGET-PPL-016 a dismissed pair leaves the list for the Dismissed view, and Restore puts it back in its import order, each with its audit row", async () => {
	const [first, second] = await flaggedPairs(["Iris", "Jude"]);
	const ours = mine([first, second]);
	assert.deepEqual(ours(await listed()), [first, second]);
	assert.deepEqual(ours(await dismissedList()), []);

	assert.deepEqual(ok(await dismiss(first)), { outcome: "changed" });
	assert.deepEqual(ours(await listed()), [second]);
	const shown = (await dismissedList()).find((x) => x.person.id === first.personId);
	assert.ok(shown);
	assert.equal(shown.person.displayName, "Iris Imported");
	assert.equal(shown.with.displayName, "Iris Existing");
	assert.equal(shown.dismissedBy, "Ada Admin");
	const { at } = (
		await rows(
			sql`SELECT to_char(dismissed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at FROM person_duplicate_dismissal
 WHERE person_id=${sql.param(first.personId)}::uuid`,
		)
	)[0]!;
	assert.equal(shown.dismissedAt, at, "when it was dismissed");

	assert.deepEqual(ok(await restore(first)), { outcome: "changed" });
	assert.deepEqual(ours(await listed()), [first, second], "back in its import order");
	assert.deepEqual(ours(await dismissedList()), []);

	const audit = { tenant_id: plants[0], actor_id: actors[0].id, subject_type: "person", subject_id: first.personId };
	assert.deepEqual(await audits(first), [
		{ ...audit, action: "people.duplicate_dismissed", kind: "hide", metadata: { withPersonId: first.withPersonId } },
		{ ...audit, action: "people.duplicate_restored", kind: "restore", metadata: { withPersonId: first.withPersonId } },
	]);
});

const hints = async (id: string) =>
	ok(await read(0, (t, c) => readPersonPage(t, c, { personId: id }, 1, { duplicates: true }))).duplicates?.items.map(
		(h) => h.personId,
	);

test("AC:TARGET-PPL-016 Keep both dismisses a same-phone profile hint in either direction", async () => {
	const pending = await listed();
	const a = await person("Sol Hint", { phone: "312-555-0189" });
	const b = await person("Kai Hint", { phone: "3125550189" });
	assert.deepEqual(await hints(a.id), [b.id]);
	assert.deepEqual(await hints(b.id), [a.id]);
	const pair = await listedOn(a.id, b.id);
	assert.ok(pair);
	assert.deepEqual(await listedOn(b.id, a.id), pair);
	assert.deepEqual(await listed(), pending);
	assert.deepEqual(ok(await dismiss(pair)), { outcome: "changed" });
	assert.deepEqual(await hints(a.id), []);
	assert.deepEqual(await hints(b.id), []);
	assert.equal(await listedOn(b.id, a.id), null);
	assert.deepEqual(ok(await dismiss(pair, 3)), { outcome: "noop" });
	assert.deepEqual(await listed(), pending);
	ok(await restore({ personId: a.id, withPersonId: b.id }));
	assert.deepEqual(await listed(), pending);
	assert.deepEqual(await hints(a.id), [b.id]);
	assert.deepEqual(await hints(b.id), [a.id]);
});

test("AC:TARGET-PPL-016 a pair marked not a duplicate stops showing as a possible duplicate on both people until it is restored", async () => {
	const [pair] = await flaggedPairs(["Hollis"]);
	assert.deepEqual(await hints(pair.personId), [pair.withPersonId]);
	assert.deepEqual(await hints(pair.withPersonId), [pair.personId]);
	ok(await dismiss(pair));
	assert.deepEqual(await hints(pair.personId), []);
	assert.deepEqual(await hints(pair.withPersonId), []);
	assert.deepEqual(mine([pair])(await listed()), []);
	ok(await restore(pair));
	assert.deepEqual(await hints(pair.personId), [pair.withPersonId]);
	assert.deepEqual(await hints(pair.withPersonId), [pair.personId]);
});

test("AC:TARGET-PPL-016 a repeated dismiss or restore, or a double click, ends in the same state and writes once", async () => {
	const [pair] = await flaggedPairs(["Kai"]);
	assert.deepEqual(ok(await dismiss(pair)), { outcome: "changed" });
	assert.deepEqual(ok(await dismiss(pair)), { outcome: "noop" });
	assert.equal(await dismissals(pair), 1);
	assert.equal((await audits(pair)).length, 1);

	assert.deepEqual(ok(await restore(pair)), { outcome: "changed" });
	assert.deepEqual(ok(await restore(pair)), { outcome: "noop" });
	assert.equal(await dismissals(pair), 0);
	assert.deepEqual(
		(await audits(pair)).map((a) => a.action),
		["people.duplicate_dismissed", "people.duplicate_restored"],
	);

	const both = await Promise.all([dismiss(pair), dismiss(pair)]);
	assert.deepEqual(both.map((r) => ok(r).outcome).sort(), ["changed", "noop"]);
	assert.equal(await dismissals(pair), 1);
	assert.equal((await audits(pair)).length, 3);
});

test("AC:TARGET-PPL-016 a merged, retired or never-flagged pair is refused with nothing written, and the Dismissed view shows only live pairs", async () => {
	const [merged, retired, kept] = await flaggedPairs(["Lev", "Mae", "Ned"]);
	const before = async () => [
		(await rows(sql`SELECT count(*)::int n FROM person_duplicate_dismissal`))[0]!.n,
		(await rows(sql`SELECT count(*)::int n FROM audit_event WHERE action LIKE 'people.duplicate_%'`))[0]!.n,
	];

	const review = ok(
		await read(3, (t, c) =>
			peopleMerge.getMergeReview(t, c, { sourceId: merged.personId, survivorId: merged.withPersonId }),
		),
	);
	ok(
		await write(3, (t, c) =>
			peopleMerge.mergePeople(t, c, {
				requestKey: randomUUID(),
				input: {
					sourceId: merged.personId,
					survivorId: merged.withPersonId,
					reviewDigest: review.reviewDigest,
					fieldChoices: {},
				},
			}),
		),
	);
	const counts = await before();
	refused(await dismiss(merged), "pair_unavailable");
	refused(await restore(merged), "pair_unavailable");
	const a = await person("Ola Unpaired");
	const b = await person("Pim Unpaired");
	refused(await dismiss({ personId: a.id, withPersonId: b.id }), "pair_unavailable");
	refused(await dismiss({ personId: kept.personId, withPersonId: b.id }), "pair_unavailable");
	assert.deepEqual(await before(), counts, "a refused dismiss or restore writes nothing");

	ok(await dismiss(retired));
	ok(await dismiss(kept));
	const { revision } = (
		await rows(sql`SELECT revision::text FROM person WHERE id=${sql.param(retired.withPersonId)}`)
	)[0]!;
	const { reviewRevision } = ok(
		await read(3, (t, c) => reads.getStatusWarnings(t, c, { personId: retired.withPersonId })),
	);
	ok(
		await write(3, (t, c) =>
			people.retirePerson(
				t,
				c,
				{
					requestKey: randomUUID(),
					expectedRevision: revision,
					input: { personId: retired.withPersonId, reason: "Moved away", reviewRevision, handoffs: [] },
				},
				noReminders,
			),
		),
	);
	const ours = mine([merged, retired, kept]);
	assert.deepEqual(ours(await dismissedList()), [kept]);
	refused(await restore(retired), "pair_unavailable");
	assert.deepEqual(ours(await listed()), []);
});

test("AC:TARGET-PPL-016 INV-tenancy only the church's Owners and Admins dismiss, restore or see dismissed pairs", async () => {
	const [pair] = await flaggedPairs(["Quin"]);
	refused(await dismiss(pair, 1));
	refused(await read(1, (t, c) => listDismissedDuplicatePairs(t, c)));
	assert.equal(await dismissals(pair), 0);

	refused(await dismiss(pair, 2), "pair_unavailable");
	assert.equal(await dismissals(pair), 0);
	ok(await dismiss(pair, 3));
	assert.deepEqual(await dismissedList(2), []);
	refused(await restore(pair, 2), "pair_unavailable");
	refused(await restore(pair, 1));
	assert.equal(await dismissals(pair), 1);
	assert.deepEqual(mine([pair])(await dismissedList(0)), [pair]);
});

type PersonId = Pair["personId"];
const review = (person: PersonId, other: PersonId, keep: PersonId | null = null) =>
	read(0, (t, c) => readPair(t, c, { person, with: other, keep }));
const listedOn = async (person: PersonId, other: PersonId, keep: PersonId | null = null) => {
	const view = await review(person, other, keep);
	assert.ok(view.kind === "ready", view.kind);
	return view.listed;
};

test("AC:TARGET-PPL-016 the review of a listed pair names the imported person first in either order, and its dismiss writes what the list's does", async () => {
	const [pair] = await flaggedPairs(["Rae"]);
	const direction = { personId: pair.personId, withPersonId: pair.withPersonId };
	assert.deepEqual(await listedOn(pair.personId, pair.withPersonId), direction);
	assert.deepEqual(await listedOn(pair.withPersonId, pair.personId), direction, "the address names them reversed");
	assert.deepEqual(await listedOn(pair.withPersonId, pair.personId, pair.personId), direction);
	assert.deepEqual(await listedOn(pair.personId, pair.withPersonId, pair.withPersonId), direction);

	assert.deepEqual(ok(await dismiss(await listedOn(pair.withPersonId, pair.personId))), { outcome: "changed" });
	assert.equal(await dismissals(pair), 1);
	assert.deepEqual(await audits(pair), [
		{
			tenant_id: plants[0],
			actor_id: actors[0].id,
			action: "people.duplicate_dismissed",
			kind: "hide",
			subject_type: "person",
			subject_id: pair.personId,
			metadata: { withPersonId: pair.withPersonId },
		},
	]);
	assert.deepEqual(mine([pair])(await listed()), []);
	assert.equal(await listedOn(pair.personId, pair.withPersonId), null);
	assert.equal(await listedOn(pair.withPersonId, pair.personId), null);
	ok(await restore(pair));
	assert.deepEqual(await listedOn(pair.withPersonId, pair.personId), direction);
});

test("AC:TARGET-PPL-016 a dismiss after one side merged is refused with nothing written", async () => {
	const [pair] = await flaggedPairs(["Tam"]);
	const loaded = await listedOn(pair.withPersonId, pair.personId);
	const merge = ok(
		await read(3, (t, c) =>
			peopleMerge.getMergeReview(t, c, { sourceId: pair.personId, survivorId: pair.withPersonId }),
		),
	);
	ok(
		await write(3, (t, c) =>
			peopleMerge.mergePeople(t, c, {
				requestKey: randomUUID(),
				input: {
					sourceId: pair.personId,
					survivorId: pair.withPersonId,
					reviewDigest: merge.reviewDigest,
					fieldChoices: {},
				},
			}),
		),
	);
	refused(await dismiss(loaded), "pair_unavailable");
	assert.equal(await dismissals(pair), 0);
	assert.deepEqual(await audits(pair), []);
	assert.equal((await review(pair.withPersonId, pair.personId)).kind, "merged");
});

test("AC:TARGET-PPL-016 INV-tenancy the People page load counts the church's listed pairs for an Owner or Admin, one lower after a dismiss", async () => {
	const page = (who: Who, pairs = true) =>
		read(who, (t, c) => readPeoplePage(t, c, parseQuery(new URLSearchParams()), { pairs }));
	const [one, two] = await flaggedPairs(["Quin", "Wes"]);
	const n = (await listed()).length;
	assert.ok(n >= 2);
	const label = (k: number) => (k ? `${k} to review in Duplicates` : null);
	assert.equal((await page(0)).review, label(n), "the Admin's count is the list's");
	assert.equal((await page(3)).review, label(n), "the Owner's too");
	assert.equal((await page(2)).review, label((await listed(2)).length));
	assert.ok(!ids(await listed(2)).some((x) => x.personId === one.personId));
	for (const pairs of [false, true]) {
		const member = await page(1, pairs);
		assert.equal(member.data.kind, "list");
		assert.equal(member.review, null);
	}
	ok(await dismiss(one));
	assert.equal((await page(0)).review, label(n - 1));
	ok(await restore(one));
	ok(await dismiss(two));
	assert.equal((await page(0)).review, label(n - 1));
	ok(await restore(two));
});

const feed = async (personId: string, who: Who = 3) =>
	ok(await read(who, (t, c) => reads.getActivities(t, c, { personId, kinds: ["activity"], limit: 24 }))).items;
const reviews = (items: Awaited<ReturnType<typeof feed>>) =>
	items
		.filter(isActivity)
		.filter((i) => i.action === "duplicate_dismissed" || i.action === "duplicate_restored")
		.map((i) => ({ action: i.action, actor: i.actor, with: i.withPerson }));
const by = (who: Who) => ({ kind: "current_account", accountId: actors[who].id });
async function retire(personId: string) {
	const { revision } = (await rows(sql`SELECT revision::text FROM person WHERE id=${sql.param(personId)}`))[0]!;
	const { reviewRevision } = ok(await read(3, (t, c) => reads.getStatusWarnings(t, c, { personId })));
	ok(
		await write(3, (t, c) =>
			people.retirePerson(
				t,
				c,
				{
					requestKey: randomUUID(),
					expectedRevision: revision,
					input: { personId, reason: "Moved away", reviewRevision, handoffs: [] },
				},
				noReminders,
			),
		),
	);
}

test("AC:TARGET-PPL-008 a dismiss and its restore show in both people's Activity, newest first, naming the other person", async () => {
	const [pair] = await flaggedPairs(["Rue"]);
	ok(await dismiss(pair, 0));
	assert.deepEqual(ok(await dismiss(pair, 0)), { outcome: "noop" }, "a repeat writes nothing");
	ok(await restore(pair, 3));
	const imported = { id: pair.personId, displayName: "Rue Imported" };
	const existing = { id: pair.withPersonId, displayName: "Rue Existing" };
	assert.deepEqual(reviews(await feed(pair.personId)), [
		{ action: "duplicate_restored", actor: by(3), with: existing },
		{ action: "duplicate_dismissed", actor: by(0), with: existing },
	]);
	assert.deepEqual(reviews(await feed(pair.withPersonId)), [
		{ action: "duplicate_restored", actor: by(3), with: imported },
		{ action: "duplicate_dismissed", actor: by(0), with: imported },
	]);
	const items = await feed(pair.personId);
	assert.deepEqual(items.map(actionOf), ["duplicate_restored", "duplicate_dismissed", "created"]);
	const ordered = [...items].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || b.id.localeCompare(a.id));
	assert.deepEqual(items, ordered);
});

test("AC:TARGET-PPL-008 the entry names the other person as they are now: renamed, retired or merged away", async () => {
	const [renamed, merged] = await flaggedPairs(["Sol", "Tam"]);
	ok(await dismiss(renamed));
	ok(await dismiss(merged));
	const { revision } = (
		await rows(sql`SELECT revision::text FROM person WHERE id=${sql.param(renamed.withPersonId)}`)
	)[0]!;
	ok(
		await write(3, (t, c) =>
			people.updatePerson(t, c, {
				requestKey: randomUUID(),
				expectedRevision: revision,
				input: { personId: renamed.withPersonId, patch: { displayName: "Sol Renamed" } },
			}),
		),
	);
	const named = async () => reviews(await feed(renamed.personId)).map((r) => r.with);
	assert.deepEqual(await named(), [{ id: renamed.withPersonId, displayName: "Sol Renamed" }]);
	await retire(renamed.withPersonId);
	assert.deepEqual(
		await named(),
		[{ id: renamed.withPersonId, displayName: "Sol Renamed" }],
		"still named once retired",
	);

	ok(await restore(merged));
	const review = ok(
		await read(3, (t, c) =>
			peopleMerge.getMergeReview(t, c, { sourceId: merged.personId, survivorId: merged.withPersonId }),
		),
	);
	ok(
		await write(3, (t, c) =>
			peopleMerge.mergePeople(t, c, {
				requestKey: randomUUID(),
				input: {
					sourceId: merged.personId,
					survivorId: merged.withPersonId,
					reviewDigest: review.reviewDigest,
					fieldChoices: {},
				},
			}),
		),
	);
	const gone = { id: merged.personId, displayName: "Tam Imported" };
	assert.deepEqual(
		reviews(await feed(merged.withPersonId)).map((r) => [r.action, r.with]),
		[
			["duplicate_restored", gone],
			["duplicate_dismissed", gone],
		],
		"once each, though both sides of the pair are in the survivor's feed",
	);
});

test("AC:TARGET-PPL-008 INV-tenancy the feed never shows or names another church's duplicate review", async () => {
	const [pair] = await flaggedPairs(["Uma"]);
	ok(await dismiss(pair));
	const theirs = ok(
		await write(2, (t, c) =>
			people.createPerson(t, c, { requestKey: randomUUID(), input: { displayName: "Vic Other" } }),
		),
	).person;
	const mine = (
		await rows(sql`SELECT id FROM audit_event WHERE subject_id=${sql.param(pair.personId)}::uuid
 AND action='people.duplicate_dismissed'`)
	)[0]!;
	await admin.execute(sql`INSERT INTO audit_event (tenant_id,actor_id,actor_token,action,kind,subject_type,subject_id,metadata)
 SELECT ${sql.param(plants[1])}::uuid,${sql.param(actors[2].id)}::uuid,actor_token,action,kind,subject_type,${sql.param(theirs.id)}::uuid,
  jsonb_build_object('withPersonId',${sql.param(pair.withPersonId)}::text) FROM audit_event WHERE id=${sql.param(mine.id)}::uuid`);
	await admin.execute(sql`INSERT INTO audit_event (tenant_id,actor_id,actor_token,action,kind,subject_type,subject_id,metadata)
 SELECT tenant_id,actor_id,actor_token,action,kind,subject_type,subject_id,jsonb_build_object('withPersonId',${sql.param(theirs.id)}::text)
 FROM audit_event WHERE id=${sql.param(mine.id)}::uuid`);
	assert.deepEqual(
		reviews(await feed(pair.withPersonId)).map((r) => r.with),
		[{ id: pair.personId, displayName: "Uma Imported" }],
	);
	assert.deepEqual(
		reviews(await feed(pair.personId)).map((r) => r.with),
		[{ id: pair.withPersonId, displayName: "Uma Existing" }],
	);
	assert.deepEqual(reviews(await feed(theirs.id, 2)), []);
});
