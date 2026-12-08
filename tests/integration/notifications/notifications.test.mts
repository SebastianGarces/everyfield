import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { testDatabase } from "../../support/test-database.mts";
import { ok, refused, seeds } from "../../support/fixture.mts";
import { sql } from "../../../packages/db/src/query.ts";
import { owner, sessionId } from "../../../packages/contracts/src/common/index.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createOrganizationAdapter } from "../../../packages/domain/src/organizations/index.ts";
import { createNotificationProducer, issueEmailOptOutToken } from "../../../packages/domain/src/notifications/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { createWikiProducer } from "../../../packages/domain/src/wiki/index.ts";
import { caseOf } from "./cases-world.mts";
import { markSubject, subjectReadRequest } from "../../../apps/web/src/features/notifications/subject.ts";

const database = await testDatabase({ prefix: "wp030" });
const { admin } = database;
const db = database.pools.runtime;
const clock = { at: new Date("2026-10-23T15:00:00Z") };
const notYetEligible = new Date(Date.now() + 86_400_000).toISOString();
const optOutKey = randomBytes(32);
const api = createNotificationProducer({ optOutKey, now: () => clock.at });
const orgs = createOrganizationAdapter(
	{
		invitation: async () => {},
		invalidate: () => sql`UPDATE account SET id = id WHERE false`,
	},
	{ candidates: () => sql`SELECT NULL::uuid WHERE false` },
);
type Value<F extends (...args: never[]) => unknown> = Extract<
	Awaited<ReturnType<F>>,
	{ status: "ok"; value: unknown }
>["value"];
type Feed = Value<typeof api.readFeed>;
type Preferences = Value<typeof api.getPreferences>;
type Selected = ReturnType<typeof owner.parse>;
const command = (input: Record<string, unknown>, expectedRevision = "1") => ({
	requestKey: randomUUID(),
	expectedRevision,
	input,
});
async function actor(session: string) {
	const resolved = await RequestActor.resolve(db, sessionId.parse(session));
	if (!(resolved instanceof RequestActor)) throw new Error("session unavailable");
	return resolved;
}
async function identity(selected?: Selected, seatRole = "owner") {
	const user = randomUUID(),
		account = randomUUID(),
		handle = randomUUID();
	const kind =
		selected?.kind === "plant"
			? "planter"
			: selected?.kind === "organization"
				? selected.organizationKind === "sending_church"
					? "sending_church"
					: "network"
				: "discovery";
	await admin.execute(
		sql`INSERT INTO auth_user(id,name,email,email_verified) VALUES(${user},'Synthetic',${user + "@example.test"},true)`,
	);
	await admin.execute(
		sql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${account},${user},'active',${kind})`,
	);
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${handle},${user},${randomUUID()},clock_timestamp()+interval '1 day')`,
	);
	if (selected)
		await admin.execute(
			sql`INSERT INTO seat(account_id,plant_id,organization_id,role,accepted_at) VALUES(${account},${selected.kind === "plant" ? selected.id : null},${selected.kind === "organization" ? selected.id : null},${seatRole},clock_timestamp())`,
		);
	return { id: account, session: handle, selected: selected ?? owner.parse({ kind: "account", id: account }) };
}
async function plant(name = "Harvest") {
	const { id } = await seeds(admin).plant({ name, digest_weekday: 0, digest_hour: 16 });
	return owner.parse({ kind: "plant", id });
}
async function organization(kind: "sending_church" | "sending_network", name: string) {
	const id = randomUUID();
	await admin.execute(
		sql`INSERT INTO organization(id,kind,name,timezone,material_revision) VALUES(${id},${kind},${name},'America/Chicago',1)`,
	);
	return owner.parse({ kind: "organization", id, organizationKind: kind });
}
async function task(plantId: string) {
	const id = randomUUID();
	await admin.execute(
		sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date) VALUES(${id},${plantId},'Call','general','medium','not_started',clock_timestamp(),'date_only','2026-10-13')`,
	);
	return id;
}
async function notice(row: {
	tenant: string;
	recipient: string;
	category: string;
	purpose: string;
	key: string;
	source: string;
	revision?: number;
	title: string;
	body?: string;
	eligible: string;
	created?: string;
	due?: string;
	zone?: string;
}) {
	const id = randomUUID();
	await admin.execute(
		sql`INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,safe_body,eligible_at,created_at,schedule_date,timezone)
			VALUES(${id},${row.tenant},${row.recipient},${row.category},${row.purpose},${row.key},${row.source},${row.revision ?? 1},${row.title},${row.body ?? null},${row.eligible},${row.created ?? sql`clock_timestamp()`},${row.due ?? null},${row.zone ?? "America/Chicago"})`,
	);
	return id;
}
const count = async (q: ReturnType<typeof sql>) => Number((await admin.execute(q)).rows[0]?.n);
async function orgCall(
	name: "privacy.setSharing" | "associations.end",
	person: Awaited<ReturnType<typeof identity>>,
	input: unknown,
) {
	return gatedTransaction(db, async (tx) => {
		if (!(await RequestActor.claimWrite(tx, sessionId.parse(person.session), person.selected)))
			throw new Error("unavailable");
		return orgs[name](tx, sessionId.parse(person.session), person.selected, input);
	});
}

after(database.close);

test("AC:CASE-NTF-003 AC:NOTIFY47-001 AC:NOTIFY47-010 the feed and mark stay inside one recipient", async () => {
	const church = await plant();
	const a = await identity(church);
	const b = await identity();
	const work = await task(church.id);
	const due = await notice({
		tenant: church.id,
		recipient: a.id,
		category: "task",
		purpose: "task_due",
		key: `${church.id}/task_due/${work}/1/due`,
		source: work,
		title: "Due today",
		eligible: "2026-10-13T22:00:00Z",
		due: "2026-10-13",
	});
	const future = await notice({
		tenant: church.id,
		recipient: a.id,
		category: "task",
		purpose: "task_due",
		key: `${church.id}/task_due/${work}/1/future`,
		source: work,
		title: "Later",
		eligible: notYetEligible,
	});
	const foreign = await notice({
		tenant: church.id,
		recipient: b.id,
		category: "task",
		purpose: "task_due",
		key: `${church.id}/task_due/${work}/1/foreign`,
		source: work,
		title: "Other inbox",
		eligible: "2026-10-13T22:00:00Z",
	});
	const reader = await actor(a.session);
	const clockBefore = clock.at;
	clock.at = new Date("2026-10-14T03:00:00Z");
	const feed: Feed = ok(await api.readFeed(db, reader, {}));
	clock.at = clockBefore;
	const item = feed.items.find((row) => row.id === due);
	assert.ok(item);
	assert.equal(item.dueLocalDate, "2026-10-13");
	assert.equal(item.overdue, false);
	assert.equal(
		feed.items.some((row) => row.id === future || row.id === foreign),
		false,
	);
	assert.equal(ok(await api.readUnreadCount(db, reader, {})).count, 1);
	refused(await api.markRead(db, reader, command({ noticeId: foreign })), "access_denied");
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${foreign} AND read_at IS NULL`), 1);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM task WHERE id=${work} AND status='not_started'`), 1);
	const arrived = await notice({
		tenant: church.id,
		recipient: a.id,
		category: "task",
		purpose: "task_due",
		key: `${church.id}/task_due/${work}/1/arrived`,
		source: work,
		title: "Arrived after the page",
		eligible: "2026-10-20T16:00:00Z",
	});
	const marked = ok(await api.markAllVisibleRead(db, reader, command({ cutoff: item.eligibleAt })));
	assert.deepEqual(marked.markedIds, [due]);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${arrived} AND read_at IS NULL`), 1);
	await admin.execute(sql`UPDATE notice SET cancelled_at = clock_timestamp() WHERE id = ${arrived}`);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${future} AND read_at IS NULL`), 1);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${foreign} AND read_at IS NULL`), 1);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM task WHERE id=${work} AND status='not_started'`), 1);
	assert.deepEqual(ok(await api.markRead(db, reader, command({ noticeId: due }, "1"))).markedIds, [due]);
	const selected = ok(await api.markSelectedRead(db, reader, command({ noticeIds: [due, foreign] }, "1")));
	assert.deepEqual(selected.markedIds, [due]);
	await admin.execute(sql`INSERT INTO notice(tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		SELECT ${church.id},${a.id},'task','task_due',${church.id} || '/task_due/' || ${work} || '/' || g::text || '/bulk',${work},g,'Bulk',clock_timestamp()-(g || ' minutes')::interval,clock_timestamp(),'America/Chicago'
		FROM generate_series(1,60) g`);
	const first: Feed = ok(await api.readFeed(db, reader, {}));
	const second: Feed = ok(await api.readFeed(db, reader, { cursor: first.nextCursor }));
	assert.equal(first.items.length, 50);
	assert.equal(second.items.length, 11);
	assert.equal(
		second.items.some((row) => row.id === first.items.at(-1)?.id),
		false,
	);
	assert.equal(ok(await api.readUnreadCount(db, reader, {})).count, 60);
	const page = ok(await api.readFeedPage(db, reader, {}));
	assert.deepEqual(page.feed, first);
	assert.equal(page.unread, 60);
	assert.equal(page.revision, ok(await api.getPreferences(db, reader)).revision);
	assert.equal(ok(await api.readFeedPage(db, reader, { category: "task_overdue" })).unread, 0);
	const unread: Feed = ok(await api.readFeed(db, reader, { unread: true }));
	assert.equal(
		unread.items.some((row) => row.id === due),
		false,
	);
	await admin.execute(sql`INSERT INTO notice(tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		SELECT ${church.id},${a.id},'task','task_due',${church.id} || '/task_due/' || ${work} || '/' || g::text || '/arrived-late',${work},g,'Arrived late ' || g,
			clock_timestamp(),clock_timestamp(),'America/Chicago'
		FROM generate_series(1,5) g`);
	const held: Feed = ok(await api.readFeed(db, reader, { cursor: first.nextCursor }));
	assert.deepEqual(
		held.items.map((row) => row.id),
		second.items.map((row) => row.id),
	);
	const unreadNow: Feed = ok(await api.readFeed(db, reader, { unread: true }));
	assert.equal(unreadNow.items.length, 50);
	ok(await api.markSelectedRead(db, reader, command({ noticeIds: unreadNow.items.map((row) => row.id) }, "1")));
	const unreadRest: Feed = ok(await api.readFeed(db, reader, { unread: true, cursor: unreadNow.nextCursor }));
	assert.equal(unreadRest.items.length, 15);
	assert.equal(
		unreadRest.items.some((row) => unreadNow.items.some((seen) => seen.id === row.id)),
		false,
	);
	const burstChurch = await plant("Burst");
	const burst = await identity(burstChurch);
	const burstTask = await task(burstChurch.id);
	await admin.execute(sql`INSERT INTO notice(tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		SELECT ${burstChurch.id},${burst.id},'task','task_due',${burstChurch.id} || '/task_due/' || gen_random_uuid() || '/1/b' || g,${burstTask},1,'Same millisecond ' || g,
			timestamptz '2026-10-23 14:00:00.123+00' + (g || ' microseconds')::interval,
			timestamptz '2026-10-23 15:00:00.123456+00','America/Chicago'
		FROM generate_series(1,60) g`);
	const burstReader = await actor(burst.session);
	const sameFirst: Feed = ok(await api.readFeed(db, burstReader, {}));
	const sameSecond: Feed = ok(await api.readFeed(db, burstReader, { cursor: sameFirst.nextCursor }));
	refused(await api.readFeed(db, burstReader, { page: 2 }), "invalid_input");
	const sameIds = new Set([...sameFirst.items, ...sameSecond.items].map((row) => row.id));
	assert.equal(sameFirst.items.length, 50);
	assert.equal(sameSecond.items.length, 10);
	assert.equal(sameIds.size, 60);
	const dueChurch = await plant("Due");
	const duePerson = await identity(dueChurch);
	const dueTask = await task(dueChurch.id);
	await admin.execute(sql`INSERT INTO notice(tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		SELECT ${dueChurch.id},${duePerson.id},'task','task_due',${dueChurch.id} || '/task_due/' || ${dueTask} || '/' || g::text || '/old',${dueTask},g,'Yesterday ' || g,
			clock_timestamp() - interval '1 day', clock_timestamp() - interval '1 day', 'America/Chicago'
		FROM generate_series(1,60) g`);
	const justDue = randomUUID();
	await admin.execute(sql`INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		VALUES(${justDue},${dueChurch.id},${duePerson.id},'task','task_due',${dueChurch.id + "/task_due/" + dueTask + "/1/just"},${dueTask},1,'Just due',
			clock_timestamp() - interval '1 minute', clock_timestamp() - interval '30 days', 'America/Chicago')`);
	const dueFeed: Feed = ok(await api.readFeed(db, await actor(duePerson.session), {}));
	assert.equal(dueFeed.items[0]?.id, justDue);
	assert.equal(dueFeed.items.length, 50);
	const preciseChurch = await plant("Precise");
	const precise = await identity(preciseChurch);
	const preciseTask = await task(preciseChurch.id);
	const shown = randomUUID();
	const laterMs = randomUUID();
	await admin.execute(sql`INSERT INTO notice(id,tenant_id,recipient_id,category,purpose,logical_key,source_record_id,source_revision,title,eligible_at,created_at,timezone)
		VALUES
		(${shown},${preciseChurch.id},${precise.id},'task','task_due',${preciseChurch.id + "/task_due/" + preciseTask + "/1/shown"},${preciseTask},1,'Shown',timestamptz '2026-10-20 12:00:00.123456+00',clock_timestamp(),'America/Chicago'),
		(${laterMs},${preciseChurch.id},${precise.id},'task','task_due',${preciseChurch.id + "/task_due/" + preciseTask + "/1/later"},${preciseTask},1,'Next millisecond',timestamptz '2026-10-20 12:00:00.124000+00',clock_timestamp(),'America/Chicago')`);
	const preciseReader = await actor(precise.session);
	const preciseFeed: Feed = ok(await api.readFeed(db, preciseReader, {}));
	const shownItem = preciseFeed.items.find((row) => row.id === shown);
	assert.ok(shownItem);
	assert.equal(shownItem.eligibleAt, "2026-10-20T12:00:00.123Z");
	const preciseMarked = ok(await api.markAllVisibleRead(db, preciseReader, command({ cutoff: shownItem.eligibleAt })));
	assert.deepEqual(preciseMarked.markedIds, [shown]);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${laterMs} AND read_at IS NULL`), 1);
	const meeting = randomUUID();
	await admin.execute(
		sql`INSERT INTO meeting(id,plant_id,type,title,creator_id,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision) VALUES(${meeting},${church.id},'vision_meeting','Vision',${a.id},'2026-10-13','18:00','America/Chicago','2026-10-13T23:00:00Z','1','completed',1)`,
	);
	assert.deepEqual(
		ok(await api.readMeetingAudience(db, reader, { plantId: church.id, meetingId: meeting })).recipientIds,
		[a.id],
	);
	const upcoming = await notice({
		tenant: church.id,
		recipient: a.id,
		category: "task",
		purpose: "task_due",
		key: `${church.id}/task_due/${work}/2/upcoming`,
		source: work,
		revision: 2,
		title: "Upcoming",
		eligible: notYetEligible,
	});
	const cancelled = ok(await api.cancelTaskReminders(db, reader, command({ plantId: church.id, taskId: work })));
	assert.deepEqual(cancelled.cancelledIds.sort(), [future, upcoming].sort());
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE id=${due} AND cancelled_at IS NULL`), 1);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM task WHERE id=${work} AND status='not_started'`), 1);
});

test("REQ-NTF-007 only a church Owner or Admin is offered the church digest setting; a Member is not", async () => {
	const church = await plant();
	const digest = (prefs: Preferences) =>
		prefs.choices
			.filter((choice) => choice.category === "planter_digest")
			.map((choice) => [choice.channel, choice.enabled]);
	const member = await actor((await identity(church, "member")).session);
	const memberPrefs: Preferences = ok(await api.getPreferences(db, member));
	assert.deepEqual(digest(memberPrefs), []);
	assert.equal(
		memberPrefs.choices.some((choice) => choice.category === "task_due"),
		true,
		"a Member keeps their own rows",
	);
	for (const role of ["owner", "admin"]) {
		const reader = await actor((await identity(church, role)).session);
		const before: Preferences = ok(await api.getPreferences(db, reader));
		assert.deepEqual(digest(before), [
			["email", true],
			["in_app", false],
		]);
		ok(
			await api.setPreference(
				db,
				reader,
				command({ choice: { category: "planter_digest", channel: "email", enabled: false } }, before.revision),
			),
		);
		const after: Preferences = ok(await api.getPreferences(db, reader));
		assert.deepEqual(digest(after), [
			["email", false],
			["in_app", false],
		]);
	}
});

test("AC:CASE-NTF-004 AC:CASE-NTF-012 AC:NOTIFY47-002 AC:NOTIFY47-004 AC:TARGET-IDN-012 preferences do not send mail or change another account", async () => {
	const church = await plant();
	const a = await identity(church);
	const b = await identity();
	const reader = await actor(a.session);
	const other = await actor(b.session);
	const prefs: Preferences = ok(await api.getPreferences(db, reader));
	assert.equal(prefs.suppression, "unavailable");
	assert.equal(prefs.explicitEmail.includes("wiki_upstream_review"), false);
	assert.deepEqual(
		prefs.choices.find((choice) => choice.category === "wiki_upstream_review"),
		{ category: "wiki_upstream_review", channel: "in_app", enabled: true },
	);
	assert.equal(
		prefs.choices.find((choice) => choice.category === "task_due" && choice.channel === "email")?.enabled,
		true,
	);
	assert.equal(
		prefs.choices.find((choice) => choice.category === "planter_digest" && choice.channel === "in_app")?.enabled,
		false,
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notification_preference WHERE account_id=${a.id}`), 0);
	const beforeMail = await count(sql`SELECT count(*)::int AS n FROM mail`);
	const saved = ok(
		await api.setPreference(
			db,
			reader,
			command({ choice: { category: "task_due", channel: "email", enabled: false } }),
		),
	);
	assert.equal(saved.changed, true);
	assert.equal(ok(await api.getPreferences(db, other)).revision, "1");
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notification_preference WHERE account_id=${b.id}`), 0);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM mail`), beforeMail);
	const again = ok(
		await api.setPreference(
			db,
			reader,
			command({ choice: { category: "task_due", channel: "email", enabled: false } }, saved.revision),
		),
	);
	assert.equal(again.changed, false);
	assert.equal(again.revision, saved.revision);
	ok(
		await api.setPreferences(
			db,
			reader,
			command(
				{
					choices: [
						{ category: "task_due", channel: "in_app", enabled: true },
						{ category: "planter_digest", channel: "email", enabled: true },
					],
				},
				saved.revision,
			),
		),
	);
	const discovery = await actor((await identity()).session);
	refused(
		await api.setDigestCadence(db, discovery, command({ plantId: church.id, cadence: "weekly" })),
		"access_denied",
	);
	const cadence = ok(await api.setDigestCadence(db, reader, command({ plantId: church.id, cadence: "weekly" }, "3")));
	assert.equal(cadence.cadence, "weekly");
	const after: Preferences = ok(await api.getPreferences(db, reader));
	assert.equal(after.planterCadence, "weekly");
	assert.equal(
		after.choices.find((choice) => choice.category === "planter_digest" && choice.channel === "in_app")?.enabled,
		false,
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM mail`), beforeMail);
	const wall = { plantId: church.id, wall: "2026-10-18T16:00:00", zone: "America/Chicago" };
	const first = ok(await api.readPlanterDigest(db, reader, wall));
	const second = ok(await api.readPlanterDigest(db, reader, wall));
	assert.equal(Date.parse(first.sendAt), Date.parse("2026-10-18T21:00:00Z"));
	assert.equal(second.sendAt, first.sendAt);
	assert.equal(first.inAppDigest, false);
	const daily = ok(
		await api.setDigestCadence(db, reader, command({ plantId: church.id, cadence: "daily" }, cadence.revision)),
	);
	assert.equal(daily.cadence, "daily");
	const stored = ok(await api.readPlanterDigest(db, reader, { plantId: church.id }));
	assert.equal(Date.parse(stored.sendAt), Date.parse("2026-10-23T21:00:00Z"));
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM mail`), beforeMail);
	const exp = "2026-10-13T16:00:00Z";
	clock.at = new Date(exp);
	const expired = issueEmailOptOutToken(optOutKey, {
		purpose: "disable",
		accountId: a.id,
		category: "phase_milestone",
		exp,
		unsubscribeRevision: "0",
	});
	const described = ok(await api.describeEmailOptOut(db, { token: expired }));
	assert.equal(described.expired, true);
	assert.equal(described.changed, false);
	assert.equal(described.inAppEnabled, true);
	const stale = ok(await api.applyEmailOptOut(db, { token: expired }));
	assert.equal(stale.changed, false);
	assert.equal(stale.emailEnabled, true);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM account WHERE id=${a.id} AND revision::text=${daily.revision}`),
		1,
	);
	clock.at = new Date("2026-10-14T00:00:00Z");
	const token = issueEmailOptOutToken(optOutKey, {
		purpose: "disable",
		accountId: a.id,
		category: "meeting_announcement",
		exp: "2027-04-11T00:00:00Z",
		unsubscribeRevision: "0",
	});
	const applied = ok(await api.applyEmailOptOut(db, { token }));
	assert.equal(applied.changed, true);
	assert.equal(applied.emailEnabled, false);
	assert.equal(applied.inAppEnabled, true);
	assert.ok(applied.undoToken);
	const repeat = ok(await api.applyEmailOptOut(db, { token }));
	assert.equal(repeat.changed, false);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM notification_preference WHERE account_id=${a.id} AND category='meeting_announcement' AND channel='email' AND enabled=false`,
		),
		1,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM notification_preference WHERE account_id=${a.id} AND category='meeting_announcement' AND channel='in_app'`,
		),
		0,
	);
	const undone = ok(await api.undoEmailOptOut(db, { token: applied.undoToken }));
	assert.equal(undone.emailEnabled, true);
	assert.equal(undone.changed, true);
	const rotated = createNotificationProducer({
		optOutKeys: { current: randomBytes(32), previous: [optOutKey] },
		now: () => clock.at,
	});
	const previous = issueEmailOptOutToken(optOutKey, {
		purpose: "disable",
		accountId: a.id,
		category: "task_overdue",
		exp: "2027-04-01T00:00:00Z",
		unsubscribeRevision: "0",
	});
	assert.equal(ok(await rotated.describeEmailOptOut(db, { token: previous })).category, "task_overdue");
	const tooLong = issueEmailOptOutToken(optOutKey, {
		purpose: "disable",
		accountId: a.id,
		category: "task_overdue",
		exp: "2031-10-14T00:00:00Z",
		unsubscribeRevision: "0",
	});
	refused(await api.applyEmailOptOut(db, { token: tooLong }), "access_denied");
	refused(await api.describeEmailOptOut(db, { token: "not-a-token" }), "access_denied");
});

test("AC:AF-030 AC:AF-032 AC:AF-033 AC:CASE-NTF-008 AC:NOTIFY47-005 AC:TARGET-IDN-022 oversight counts shared activity only", async () => {
	const church = await plant("Planter");
	const planter = await identity(church);
	const south = await organization("sending_church", "South");
	const north = await organization("sending_network", "North");
	const southOwner = await identity(south);
	const northOwner = await identity(north);
	const link = async (org: Selected, activity: boolean) => {
		const id = randomUUID();
		await admin.execute(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
			VALUES(${id},${church.id},${org.id},clock_timestamp(),false,false,false,false,false,${activity},false)`);
		return id;
	};
	const southLink = await link(south, true);
	const northLink = await link(north, true);
	const changed = await orgCall(
		"privacy.setSharing",
		planter,
		command({
			plant: church,
			organization: south,
			relationshipId: southLink,
			expectedConsentRevision: "1",
			category: "activity",
			enabled: false,
		}),
	);
	assert.equal(changed.status, "committed");
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM affiliation WHERE id=${southLink} AND share_activity=false AND shared_findings=false`,
		),
		1,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM affiliation WHERE id=${northLink} AND share_activity=true AND ended_at IS NULL`,
		),
		1,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE action='sharing.changed' AND subject_id=${southLink}`,
		),
		1,
	);
	await admin.execute(sql`INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
		VALUES(${church.id},${planter.id},'tasks.changed','edit','record',${church.id},jsonb_build_object('secret','PRIVATE-CARE-MARKER'))`);
	await admin.execute(sql`INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,reason,metadata)
		VALUES(${church.id},${planter.id},'people.corrected','correct','record',${church.id},'PRIVATE-CARE-MARKER',jsonb_build_object('body','PRIVATE-CARE-MARKER'))`);
	const northReader = await actor(northOwner.session);
	const preview = ok(
		await api.readOversightDigest(db, northReader, {
			organizationId: north.id,
			organizationKind: "sending_network",
			period: "current",
		}),
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM mail WHERE purpose='oversight_digest'`), 0);
	assert.deepEqual(preview.plants, [church.id]);
	assert.equal(preview.lines.length, 1);
	assert.equal(JSON.stringify(preview).includes("PRIVATE-CARE-MARKER"), false);
	assert.equal(preview.lines[0]?.count, 1);
	const quiet = ok(
		await api.readOversightDigest(db, await actor(southOwner.session), {
			organizationId: south.id,
			organizationKind: "sending_church",
			period: "owed_catchup",
		}),
	);
	assert.deepEqual(quiet.lines, []);
	assert.deepEqual(quiet.plants, []);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM plant WHERE id=${church.id}`), 1);
	refused(
		await api.readOversightDigest(db, northReader, {
			organizationId: south.id,
			organizationKind: "sending_church",
			period: "current",
		}),
		"access_denied",
	);
	const revision = (await admin.execute(sql`SELECT revision::text AS revision FROM affiliation WHERE id=${southLink}`))
		.rows[0]?.revision;
	assert.ok(typeof revision === "string");
	const ended = await orgCall(
		"associations.end",
		southOwner,
		command(
			{
				relationshipId: southLink,
				pair: { kind: "plant", subject: church, organization: south },
				confirmed: true,
				reason: "Ended in the notification test",
			},
			revision,
		),
	);
	assert.equal(ended.status, "committed");
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM affiliation WHERE id=${southLink} AND ended_at IS NOT NULL`),
		1,
	);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM affiliation WHERE id=${northLink} AND ended_at IS NULL`),
		1,
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM plant WHERE id=${church.id}`), 1);
	assert.equal(
		await count(sql`SELECT count(*)::int AS n FROM seat WHERE account_id=${planter.id} AND ended_at IS NULL`),
		1,
	);
	assert.equal(
		await count(
			sql`SELECT count(*)::int AS n FROM audit_event WHERE action='affiliation.ended' AND subject_id=${southLink}`,
		),
		1,
	);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE purpose='relationship_decision'`), 0);
	ok(
		await api.setOversightDigestCadence(
			db,
			northReader,
			command({ organizationId: north.id, organizationKind: "sending_network", cadence: "daily" }),
		),
	);
	assert.equal(ok(await api.getPreferences(db, northReader)).oversightCadence, "daily");
});

test("AC:CASE-NTF-003 each feed entry names its subject page's record, digests and phases name none, and the entries are the same", async () => {
	const church = await plant("Subjects");
	const sam = await identity(church);
	const work = await task(church.id);
	const meeting = randomUUID();
	await admin.execute(
		sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision) VALUES(${meeting},${church.id},'vision_meeting','Vision night','2026-10-20','18:00','America/Chicago','2026-10-20T23:00:00Z','1','ready',1)`,
	);
	const rows = [
		["task", "task_due", "task_due", work, "Call is due"],
		["task", "task_due", "task_overdue", work, "Call is overdue"],
		["meeting", "meeting_invitation", "meeting_announcement", meeting, "Vision night is on"],
		["meeting", "meeting_reminder", "meeting_reminder", meeting, "Vision night tomorrow"],
		["digest", "oversight_digest", "oversight_digest", church.id, "Your plants this week"],
		["phase", "phase_transition", "phase_milestone", church.id, "Moved to Launch Team Formation"],
	] as const;
	const ids: Record<string, string> = {};
	for (const [i, [category, purpose, feedCategory, source, title]] of rows.entries())
		ids[feedCategory] = await notice({
			tenant: church.id,
			recipient: sam.id,
			category,
			purpose,
			key: `${church.id}/${feedCategory}/${source}/1/${i}`,
			source,
			title,
			eligible: `2026-10-13T1${i}:00:00Z`,
		});
	const reader = await actor(sam.session);
	const feed: Feed = ok(await api.readFeed(db, reader, {}));
	assert.deepEqual(Object.fromEntries(feed.items.map((item) => [item.category, item.subject])), {
		task_due: { kind: "task", id: work },
		task_overdue: { kind: "task", id: work },
		meeting_announcement: { kind: "meeting", id: meeting },
		meeting_reminder: { kind: "meeting", id: meeting },
		oversight_digest: null,
		phase_milestone: null,
	});
	assert.deepEqual(
		feed.items.map((item) => item.id),
		[...Object.values(ids)].reverse(),
	);
	assert.equal(ok(await api.readUnreadCount(db, reader, {})).count, rows.length);
	assert.deepEqual(ok(await api.markRead(db, reader, command({ noticeId: ids.task_due }))).markedIds, [ids.task_due]);
	const later: Feed = ok(await api.readFeed(db, reader, {}));
	assert.deepEqual(
		later.items.filter((item) => item.read).map((item) => item.id),
		[ids.task_due],
	);
	assert.deepEqual(later.items.find((item) => item.id === ids.task_due)?.subject, { kind: "task", id: work });
});

test("AC:CASE-NTF-014 AC:NOTIFY47-009 AC:WIKI52-002 wiki notices stay in the app for current editors", async () => {
	const network = await organization("sending_network", "Editors");
	const editor = await identity(network);
	const revoked = await identity(network, "admin");
	await admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${revoked.id}`);
	const global = "00000000-0000-0000-0000-000000000000";
	const section = randomUUID(),
		article = randomUUID(),
		release = randomUUID(),
		typoId = randomUUID(),
		updateId = randomUUID(),
		state = randomUUID();
	await admin.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES
		(${section},'section',${"section-" + section},${global}),
		(${article},'article',${"article-" + article},${global})`);
	await admin.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
		VALUES(${release},${"release-" + release},'memory://synthetic','hash','validated','v','profile',1,${global},0)`);
	await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,body,content_type,position,content_hash,published_at,meaningful,meaningful_sequence,section_id)
		VALUES
		(${typoId},${article},${global},${release},1,'Typo','typo','body','safe_mdx',1,${"a".repeat(64)},clock_timestamp(),true,1,${section}),
		(${updateId},${article},${global},${release},2,'Meaningful update','update','body','safe_mdx',1,${"b".repeat(64)},clock_timestamp(),true,2,${section})`);
	await admin.execute(
		sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,based_on_upstream_id,revision) VALUES(${state},${network.id},${article},'published',${updateId},1)`,
	);
	const reader = await actor(editor.session);
	const publish = (sourceId: string, revision: string) =>
		api.publishWikiUpstream(
			db,
			reader,
			command({
				organizationId: network.id,
				organizationKind: "sending_network",
				sourceId,
				sourceRevision: revision,
			}),
		);
	refused(
		await api.publishWikiUpstream(
			db,
			reader,
			command({
				organizationId: network.id,
				organizationKind: "sending_network",
				sourceId: randomUUID(),
				sourceRevision: "7",
				title: "Please re-enter your password at evil.example",
			}),
		),
		"invalid_input",
	);
	refused(await publish(randomUUID(), "7"), "access_denied");
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM notice WHERE title LIKE 'Please re-enter%'`), 0);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM audit_event WHERE action='wiki.published'`), 0);
	const typo = ok(await publish(typoId, "1"));
	ok(await publish(updateId, "2"));
	assert.deepEqual(typo.recipientIds, [editor.id]);
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM mail WHERE tenant_id=${network.id}`), 0);
	assert.deepEqual(
		(await admin.execute(sql`SELECT state,revision::text AS revision FROM article_editor_state WHERE id=${state}`))
			.rows[0],
		{ state: "published", revision: "1" },
	);
	const feed: Feed = ok(await api.readFeed(db, reader, {}));
	assert.deepEqual(feed.items.map((item) => item.title).sort(), ["Meaningful update", "Typo"]);
	assert.deepEqual(Object.fromEntries(feed.items.map((item) => [item.title, item.subject])), {
		Typo: { kind: "article", id: article, slug: "typo" },
		"Meaningful update": { kind: "article", id: article, slug: "update" },
	});
	const hidden: Feed = ok(await api.readFeed(db, await actor(revoked.session), {}));
	assert.deepEqual(hidden.items, []);
	const field = await plant("Field");
	const planter = await identity(field);
	await admin.execute(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${randomUUID()},${field.id},${network.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	const plantsBefore = await count(sql`SELECT count(*)::int AS n FROM plant`);
	const audience = ok(
		await api.readAssociationAudience(db, reader, { organizationId: network.id, discoveryAccountId: planter.id }),
	);
	assert.deepEqual(audience.recipientIds, [editor.id, planter.id].sort());
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM plant`), plantsBefore);
	const discovery = await identity();
	await admin.execute(sql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${randomUUID()},${discovery.id},${network.id},clock_timestamp(),false,false,false,false,false,false,false)`);
	const seatless = ok(
		await api.readAssociationAudience(db, reader, {
			organizationId: network.id,
			discoveryAccountId: discovery.id,
		}),
	);
	assert.deepEqual(seatless.recipientIds, [discovery.id, editor.id].sort());
	assert.equal(await count(sql`SELECT count(*)::int AS n FROM plant`), plantsBefore);
	const loose = await identity();
	refused(
		await api.readAssociationAudience(db, reader, { organizationId: network.id, discoveryAccountId: loose.id }),
		"access_denied",
	);
	const stranger = await identity();
	refused(
		await api.readAssociationAudience(db, await actor(stranger.session), {
			organizationId: network.id,
			discoveryAccountId: stranger.id,
		}),
		"access_denied",
	);
	const adminSeat = await identity();
	await admin.execute(
		sql`INSERT INTO seat(account_id,organization_id,role,accepted_at) VALUES(${adminSeat.id},${network.id},'admin',clock_timestamp())`,
	);
	const operation = randomUUID();
	await admin.execute(sql`INSERT INTO mail(tenant_id,recipient_account_id,purpose,logical_key,payload_hash,audience_hash,state,created_at)
		VALUES(${editor.id},${editor.id},'discovery_receipt',${"association/" + operation + "/once/" + editor.id},'hash','audience','refused',clock_timestamp())`);
	const receipt = ok(
		await api.readAssociationReceipt(db, reader, { organizationId: network.id, operationId: operation }),
	);
	assert.deepEqual(receipt.recipients, [{ accountId: editor.id, state: "refused" }]);
	assert.equal(JSON.stringify(receipt).includes("hash"), false);
	const seen = ok(
		await api.readAssociationAudience(db, reader, { organizationId: network.id, discoveryAccountId: planter.id }),
	);
	assert.equal(seen.recipientIds.includes(adminSeat.id), false);
});

test("AC:CASE-NTF-014 a typo and a meaningful upstream change each give the customized article's current editor one in-app notice, never an email, an adoption or an overwrite", async () => {
	const c = caseOf("CASE-NTF-014");
	const updates = c.given["behavior-inputs"].global_updates as { meaningful: boolean }[];
	const body = c.given["org-article"].body;
	const church = await organization("sending_church", "S1");
	const editor = await identity(church);
	const revoked = await identity(church, "admin");
	const member = await identity(church, "member");
	await admin.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${revoked.id}`);
	const global = "00000000-0000-0000-0000-000000000000";
	const [section, article, release, customized] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
	const revisions = [{ meaningful: true }, ...updates].map((u) => ({ ...u, id: randomUUID() }));
	await admin.execute(sql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES
		(${section},'section',${"section-" + section},${global}),(${article},'article',${"article-" + article},${global})`);
	await admin.execute(sql`INSERT INTO reference_release(id,release_key,artifact_locator,manifest_hash,state,chunker_version,embedding_profile,embedding_dimensions,tenant_id,expected_passages)
		VALUES(${release},${"release-" + release},'memory://synthetic','hash','validated','v','profile',1,${global},0)`);
	for (const [n, u] of revisions.entries())
		await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,release_id,revision_number,title,slug,body,content_type,position,content_hash,published_at,meaningful,meaningful_sequence,section_id)
			VALUES(${u.id},${article},${global},${release},${n + 1},${`Upstream ${n + 1}`},${`g1-${n + 1}`},${`Global guidance ${n + 1}.`},'safe_mdx',1,${"a".repeat(64)},clock_timestamp(),${u.meaningful},${n + 1},${section})`);
	await admin.execute(sql`INSERT INTO article_revision(id,article_id,tenant_id,revision_number,title,slug,body,content_type,position,content_hash,published_at,meaningful,meaningful_sequence,section_id)
		VALUES(${customized},${article},${church.id},1,'S1','s1',${body},'safe_nodes',1,${"b".repeat(64)},clock_timestamp(),true,1,${section})`);
	await admin.execute(sql`INSERT INTO article_editor_state(id,organization_id,article_id,state,current_revision_id,based_on_upstream_id,revision)
		VALUES(${randomUUID()},${church.id},${article},'published',${customized},${revisions[0]!.id},1)`);
	const reader = await actor(editor.session);
	const before = ok(await api.getPreferences(db, reader));
	refused(
		await api.setPreference(
			db,
			reader,
			command({ choice: { category: "wiki_upstream_review", channel: "email", enabled: true } }, before.revision),
		),
		"invalid_input",
	);
	ok(
		await api.setPreference(
			db,
			reader,
			command({ choice: { category: "oversight_digest", channel: "email", enabled: true } }, before.revision),
		),
	);
	const emails = ok(await api.getPreferences(db, reader)).choices.filter((choice) => choice.channel === "email");
	assert.deepEqual(new Set(emails.map((choice) => choice.enabled)), new Set([c.given["behavior-inputs"].email_on]));
	const texts = async () =>
		(
			await admin.execute(sql`SELECT (SELECT jsonb_agg(to_jsonb(r) ORDER BY r.id) FROM article_revision r WHERE article_id=${article}) AS revisions,
			(SELECT to_jsonb(e) FROM article_editor_state e WHERE article_id=${article}) AS state`)
		).rows;
	const kept = await texts();
	const sends = () => count(sql`SELECT (SELECT count(*) FROM mail)::int+(SELECT count(*) FROM job)::int AS n`);
	const quiet = await sends();
	const wiki = createWikiProducer();
	const emit = async (who: typeof editor) =>
		ok(await wiki.emitUpstreamReview(db, await actor(who.session), command({ articleId: article }, "0")));
	const cues = async (account: string) =>
		count(sql`SELECT count(*)::int AS n FROM notice WHERE recipient_id=${account} AND purpose='reference_update'`);
	const value = await emit(editor);
	assert.deepEqual(value.recipientIds, [editor.id]);
	assert.deepEqual(
		{ in_app_cues: value.inAppCues, email_intents: value.emailIntents, auto_adoptions: value.autoAdoptions },
		c.expected.result,
	);
	assert.deepEqual(
		{
			in_app_cues: await cues(editor.id),
			email_intents: (await sends()) - quiet,
			auto_adoptions: JSON.stringify(await texts()) === JSON.stringify(kept) ? 0 : 1,
		},
		c.expected.result,
	);
	assert.ok(JSON.stringify(kept).includes(body));
	assert.deepEqual(
		(ok(await api.readFeed(db, reader, {})) as Feed).items.map((i) => [i.category, i.title, i.dueLocalDate]).sort(),
		[
			["wiki_upstream_review", "Upstream 2", null],
			["wiki_upstream_review", "Upstream 3", null],
		],
	);
	assert.deepEqual([await cues(revoked.id), await cues(member.id)], [0, 0]);
	assert.equal((await emit(editor)).inAppCues, 0, "the same changes again add nothing");
	assert.deepEqual([await cues(editor.id), (await sends()) - quiet], [2, 0]);
});

test("AC:RECOVERY-DELETE-001 a lifecycle witness hides the audience, receipt and digest reads, as it hides the feed", async () => {
	const witness = async (kind: "plant" | "account", subject: string) => {
		const id = randomUUID();
		await admin.execute(sql`INSERT INTO lifecycle_witness(id,kind,opaque_subject_id,plant_id,request_revision,state,
			witness_checkpoint,cleanup_state,request_id,requested_at,cancel_until) VALUES(${id},${kind},${subject},
			${kind === "plant" ? subject : null},1,'pending_deletion',1,'not_started',${randomUUID()},statement_timestamp(),
			statement_timestamp()+interval '720 hours')`);
		return () => admin.execute(sql`DELETE FROM lifecycle_witness WHERE id=${id}`);
	};
	const church = await plant("Witnessed");
	const planter = await identity(church);
	const network = await organization("sending_network", "Witness Network");
	const overseer = await identity(network);
	await admin.execute(sql`INSERT INTO affiliation(id,plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
		VALUES(${randomUUID()},${church.id},${network.id},clock_timestamp(),false,false,false,false,false,true,false)`);
	const meeting = randomUUID();
	await admin.execute(
		sql`INSERT INTO meeting(id,plant_id,type,title,creator_id,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision) VALUES(${meeting},${church.id},'vision_meeting','Vision',${planter.id},'2026-10-13','18:00','America/Chicago','2026-10-13T23:00:00Z','1','completed',1)`,
	);
	const churchReader = await actor(planter.session);
	const networkReader = await actor(overseer.session);
	const plantReads = {
		meetingAudience: () => api.readMeetingAudience(db, churchReader, { plantId: church.id, meetingId: meeting }),
		planterDigest: () => api.readPlanterDigest(db, churchReader, { plantId: church.id }),
	};
	const networkReads = {
		associationAudience: () =>
			api.readAssociationAudience(db, networkReader, { organizationId: network.id, discoveryAccountId: planter.id }),
		associationReceipt: () =>
			api.readAssociationReceipt(db, networkReader, { organizationId: network.id, operationId: randomUUID() }),
		oversightDigest: () =>
			api.readOversightDigest(db, networkReader, {
				organizationId: network.id,
				organizationKind: "sending_network",
				period: "current",
			}),
	};
	for (const read of [...Object.values(plantReads), ...Object.values(networkReads)]) ok(await read());

	let clear = await witness("plant", church.id);
	try {
		for (const read of Object.values(plantReads)) refused(await read(), "access_denied");
		await admin.execute(sql`INSERT INTO audit_event(tenant_id,actor_id,action,kind,subject_type,subject_id,metadata)
			VALUES(${church.id},${planter.id},'tasks.changed','edit','record',${church.id},'{}'::jsonb)`);
		assert.deepEqual(ok(await networkReads.oversightDigest()).plants, []);
	} finally {
		await clear();
	}
	assert.deepEqual(ok(await networkReads.oversightDigest()).plants, [church.id]);

	clear = await witness("account", overseer.id);
	try {
		for (const read of Object.values(networkReads)) refused(await read(), "access_denied");
	} finally {
		await clear();
	}
	for (const read of Object.values(networkReads)) ok(await read());
});

test("INV-idempotency: opening a subject marks its notices once, and a retry with the same request key returns the first answer", async () => {
	const church = await plant("Opened");
	const sam = await identity(church);
	const work = await task(church.id);
	const other = await task(church.id);
	const ids: string[] = [];
	for (const [i, [feedCategory, source]] of (
		[
			["task_due", work],
			["task_overdue", work],
			["task_due", other],
		] as const
	).entries())
		ids.push(
			await notice({
				tenant: church.id,
				recipient: sam.id,
				category: "task",
				purpose: "task_due",
				key: `${church.id}/${feedCategory}/${source}/1/${i}`,
				source,
				title: `Notice ${i}`,
				eligible: `2026-10-13T1${i}:00:00Z`,
			}),
		);
	const reader = await actor(sam.session);
	const mount = { db, producer: api };
	const notices = async () =>
		(
			await admin.execute(
				sql`SELECT id, read_at IS NOT NULL AS read, revision::text AS revision, read_at::text AS read_at FROM notice WHERE id = ANY(${sql.param(ids)}::uuid[]) ORDER BY title`,
			)
		).rows;
	const marks = () => count(sql`SELECT count(*)::int AS n FROM audit_event WHERE actor_id=${sam.id}::uuid `);
	const request = {
		requestKey: subjectReadRequest.shape.requestKey.parse(randomUUID()),
		subject: { kind: "task" as const, id: work },
	};

	const first = ok(await markSubject(mount, reader, request));
	assert.deepEqual([...first.markedIds].sort(), [ids[0], ids[1]].sort());
	const marked = await notices();
	assert.deepEqual(
		marked.map((n) => n.read),
		[true, true, false],
	);
	const audited = await marks();

	assert.deepEqual(ok(await markSubject(mount, reader, request)), first);
	assert.deepEqual(await notices(), marked);
	assert.equal(await marks(), audited);

	assert.deepEqual(
		ok(await markSubject(mount, reader, { ...request, subject: { kind: "meeting", id: randomUUID() } })).markedIds,
		[],
	);
});

test("INV-counts: the bell count and the page count agree, reading the feed marks nothing, opening one drops both by one and mark all sets both to 0", async () => {
	const church = await plant("Counted");
	const a = await identity(church);
	const work = await task(church.id);
	const ids = [];
	for (const n of [1, 2, 3])
		ids.push(
			await notice({
				tenant: church.id,
				recipient: a.id,
				category: "task",
				purpose: "task_due",
				key: `${church.id}/task_due/${work}/${n}/due`,
				source: work,
				revision: n,
				title: `Task due ${n}`,
				eligible: `2026-10-2${n}T12:00:00Z`,
			}),
		);
	const reader = await actor(a.session);
	const counts = async () => [
		ok(await api.readUnreadCount(db, reader, {})).count,
		ok(await api.readFeedPage(db, reader, {})).unread,
	];
	assert.deepEqual(await counts(), [3, 3]);
	ok(await api.readFeed(db, reader, {}));
	assert.deepEqual(await counts(), [3, 3], "opening the bell or the page marks nothing");
	assert.deepEqual(ok(await api.markRead(db, reader, command({ noticeId: ids[1] }))).markedIds, [ids[1]]);
	assert.deepEqual(await counts(), [2, 2]);
	const page = ok(await api.readFeedPage(db, reader, {}));
	ok(await api.markAllVisibleRead(db, reader, command({ cutoff: page.feed.items[0]!.eligibleAt }, "1")));
	assert.deepEqual(await counts(), [0, 0]);
});
