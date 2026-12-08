import { sql as querySql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import { createMailService, type AuthorizeMail } from "../../../packages/domain/src/jobs/mail.ts";
import {
	createNotificationService,
	type NoticeInput,
	sendDiscoveryAssociationReceipt,
} from "../../../packages/domain/src/jobs/notifications.ts";
import { claimDue } from "../../../packages/domain/src/jobs/queue.ts";
import { taskReminders } from "../../../apps/web/src/features/tasks/reminders.ts";
import { db, runtime, tenant, setup, teardown } from "./support.mts";

const { cases } = JSON.parse(
	readFileSync(new URL("../../../docs/acceptance/communications-notifications.json", import.meta.url), "utf8"),
) as {
	cases: {
		id: string;
		given: { "behavior-inputs": { receipt_repeat: number } };
		clock: { now: string };
		expected: { result: object };
	}[];
};
const account = randomUUID(),
	org = randomUUID(),
	org2 = randomUUID();
let sent = 0;
const authorizer: AuthorizeMail = async (tx, mail) => {
	const input = mail.map((m) => ({ id: m.id, recipient: m.recipient, notice: m.notice }));
	const r = await tx.execute<{
		id: string;
	}>(querySql`WITH input AS (SELECT * FROM jsonb_to_recordset(${JSON.stringify(input)}::jsonb) i(id uuid,recipient uuid,notice uuid)),
 accounts AS MATERIALIZED (SELECT a.id FROM account a WHERE a.id IN (SELECT recipient FROM input) AND registration_state='active' FOR SHARE),
 notices AS MATERIALIZED (SELECT n.id,n.source_revision::text AS source_revision,t.revision::text AS current_revision,t.id AS task_id,t.status,t.deleted_at FROM notice n JOIN task t ON t.id=n.source_record_id WHERE n.id IN (SELECT notice FROM input) FOR SHARE OF n,t)
 SELECT i.id FROM input i LEFT JOIN notices n ON n.id=i.notice WHERE CASE WHEN n.id IS NOT NULL THEN n.current_revision=n.source_revision AND EXISTS(SELECT FROM task_assignee a WHERE a.task_id=n.task_id AND a.account_id=i.recipient) AND n.deleted_at IS NULL AND n.status NOT IN ('complete','no_longer_needed') ELSE i.recipient IN (SELECT id FROM accounts) END`);
	return new Set(r.rows.map((r) => r.id));
};
const mail = createMailService({
	db: runtime,
	encryptionKey: randomBytes(32),
	addressKey: randomBytes(32),
	from: "no-reply@example.test",
	authorize: authorizer,
	transport: {
		send: async () => {
			sent++;
			return { kind: "accepted", id: randomUUID() };
		},
		lookup: async () => ({ kind: "unknown" }),
	},
});
const notifications = createNotificationService({
	mail,
	eligible: async (tx, values) => {
		const input = values.map((v, n) => ({ n, recipient: v.recipient, owner: v.owner.id }));
		const r = await tx.execute(
			querySql`SELECT i.n FROM jsonb_to_recordset(${JSON.stringify(input)}::jsonb) i(n int,recipient uuid,owner uuid) JOIN seat s ON s.account_id=i.recipient AND i.owner IN(s.plant_id,s.organization_id) AND s.ended_at IS NULL FOR SHARE OF s`,
		);
		return values.map((v, n) => (r.rows.some((r) => r.n === n) ? { address: "synthetic@example.test" } : null));
	},
});
const plantOwner = { kind: "plant" as const, id: tenant };
const task = randomUUID();
function base(revision = "1") {
	return {
		owner: plantOwner,
		source: { kind: "task" as const, id: task, revision },
		operation: null,
	};
}
const titles = { due: "Task due", overdue: "Task overdue" };
const texts = { due: "An open task is due.", overdue: "An open task is due." };
before(async () => {
	await setup();
	const user = randomUUID();
	await db.execute(
		querySql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${querySql.param(user)},${querySql.param(user + "@example.test")},true,'Synthetic')`,
	);
	await db.execute(
		querySql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${querySql.param(account)},${querySql.param(user)},'active','discovery')`,
	);
	await db.execute(
		querySql`INSERT INTO seat(account_id,plant_id,role,accepted_at) VALUES(${querySql.param(account)},${querySql.param(tenant)},'owner',now())`,
	);
	await db.execute(
		querySql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date) VALUES(${querySql.param(task)},${querySql.param(tenant)},'Current task','general','medium','not_started',now(),'date_only','2026-10-19')`,
	);
	await db.execute(
		querySql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${querySql.param(tenant)},${querySql.param(task)},${querySql.param(account)})`,
	);
	for (const id of [org, org2])
		await db.execute(
			querySql`INSERT INTO organization(id,kind,name,timezone,material_revision) VALUES(${querySql.param(id)},'sending_network','Synthetic Org','UTC',1)`,
		);
});
after(teardown);
test("INV-notification: resync replay retains due intents and changed source cancels already-claimed obsolete mail", async () => {
	const sync = () =>
		transaction(runtime, (tx) =>
			notifications.syncTaskReminders(tx, [
				{
					base: base(),
					titles,
					texts,
					recipients: [account],
					due: { kind: "date_only", date: "2026-10-19", zone: "America/Chicago" },
					open: true,
					asOf: "2026-10-18T12:00:00Z",
				},
			]),
		);
	const first = await sync();
	assert.equal(first.length, 2);
	assert.deepEqual(await sync(), first);
	assert.deepEqual(
		await transaction(runtime, (tx) =>
			notifications.syncTaskReminders(tx, [
				{
					base: base(),
					titles,
					texts,
					recipients: [account],
					due: { kind: "date_only", date: "2026-10-19", zone: "America/Chicago" },
					open: true,
					asOf: "2026-10-19T14:00:00Z",
				},
			]),
		),
		first,
	);
	await db.execute(querySql`UPDATE job SET eligible_at='2026-01-01'`);
	const claim = (await claimDue(runtime, ["mail"]))[0]!;
	assert.equal(claim.kind, "mail");
	await transaction(runtime, async (tx) => {
		await tx.execute(
			querySql`UPDATE task SET status='complete',completed_at=now(),revision=2 WHERE id=${querySql.param(task)}`,
		);
		assert.deepEqual(
			await notifications.syncTaskReminders(tx, [
				{
					base: base("2"),
					titles,
					texts,
					recipients: [account],
					due: { kind: "undated" },
					open: false,
					asOf: "2026-10-18T12:00:00Z",
				},
			]),
			[],
		);
	});
	const count = sent;
	assert.deepEqual(await mail.dispatch(claim), { kind: "not_dispatched" });
	assert.equal(sent, count);
	assert.deepEqual(
		(
			await db.execute(
				querySql`SELECT state FROM mail WHERE notice_id=ANY(${querySql.param(first.map((x) => x.notice))}::uuid[]) ORDER BY id`,
			)
		).rows,
		[{ state: "cancelled" }, { state: "cancelled" }],
	);
	await assert.rejects(
		transaction(runtime, (tx) =>
			notifications.enqueue(tx, {
				...base(),
				title: "Task due",
				text: "An open task is due.",
				recipient: account,
				category: "task_due",
				occurrence: "due",
				eligibleAt: "2026-10-19T14:00:00Z",
			}),
		),
		/notification_source_stale/,
	);
});
test("AC:NTF-005 a task's due reminder reads 'Task due: …' and its overdue reminder 'Task overdue: …'", async () => {
	const id = randomUUID();
	const due = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
	await db.execute(
		querySql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,due_date) VALUES(${querySql.param(id)},${querySql.param(tenant)},'Book the venue','general','medium','not_started',now(),'date_only',${querySql.param(due)})`,
	);
	await db.execute(
		querySql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${querySql.param(tenant)},${querySql.param(id)},${querySql.param(account)})`,
	);
	await transaction(runtime, (tx) =>
		taskReminders(notifications)(tx, [
			{
				plantId: tenant,
				taskId: id,
				revision: "1",
				title: "Book the venue",
				assigneeIds: [account],
				due: { kind: "date_only", date: due, zone: "America/Chicago" },
				open: true,
				created: true,
			},
		]),
	);
	assert.deepEqual(
		(
			await db.execute(
				querySql`SELECT split_part(logical_key,'/',2) AS category,title FROM notice WHERE source_record_id=${querySql.param(id)} ORDER BY 1`,
			)
		).rows,
		[
			{ category: "task_due", title: "Task due: Book the venue" },
			{ category: "task_overdue", title: "Task overdue: Book the venue" },
		],
	);
});
test("INV-wiki: each published upstream change yields only an in-app notice, no mail or content change", async () => {
	await db.execute(querySql`UPDATE seat SET ended_at=now() WHERE account_id=${querySql.param(account)}`);
	await db.execute(
		querySql`INSERT INTO seat(account_id,organization_id,role,accepted_at) VALUES(${querySql.param(account)},${querySql.param(org)},'owner',now())`,
	);
	const article = randomUUID(),
		state = randomUUID();
	await db.execute(
		querySql`INSERT INTO reference_item(id,kind,canonical_key,tenant_id) VALUES(${querySql.param(article)},'article',${querySql.param("synthetic-" + article)},'00000000-0000-0000-0000-000000000000')`,
	);
	await db.execute(
		querySql`INSERT INTO article_editor_state(id,organization_id,article_id,state,revision) VALUES(${querySql.param(state)},${querySql.param(org)},${querySql.param(article)},'published',1)`,
	);
	const owner = { kind: "organization" as const, id: org, organizationKind: "sending_network" as const };
	const input: Omit<NoticeInput, "occurrence"> = {
		owner,
		recipient: account,
		source: { kind: "article_editor_state", id: state, revision: "1" },
		category: "wiki_upstream_review",
		title: "Review the upstream article",
		text: "An upstream update is available.",
		operation: null,
		eligibleAt: "2026-01-01T00:00:00Z",
	};
	const a = await transaction(runtime, (tx) => notifications.enqueue(tx, { ...input, occurrence: "published-typo" }));
	const b = await transaction(runtime, (tx) =>
		notifications.enqueue(tx, { ...input, occurrence: "published-content" }),
	);
	assert.notEqual(a.notice, b.notice);
	assert.equal(a.mail, null);
	assert.equal(b.mail, null);
	assert.equal(
		(await db.execute(querySql`SELECT count(*)::int n FROM mail WHERE tenant_id=${querySql.param(org)}`)).rows[0]!.n,
		0,
	);
	assert.deepEqual(
		(
			await db.execute(
				querySql`SELECT state,current_revision_id,revision::text FROM article_editor_state WHERE id=${querySql.param(state)}`,
			)
		).rows[0],
		{ state: "published", current_revision_id: null, revision: "1" },
	);
	await assert.rejects(
		transaction(runtime, (tx) =>
			notifications.enqueue(tx, {
				...input,
				owner: { ...owner, organizationKind: "sending_church" },
				occurrence: "forged",
			}),
		),
		/notification_owner_mismatch/,
	);
});
test("AC:CASE-NTF-015 INV-discovery: an account who owns the exact organization receives one receipt without a phantom plant", async () => {
	const receiptCase = cases.find((c) => c.id === "CASE-NTF-015")!;
	const seated = async (organization: string, role: string, ended = false) => {
		const [id, user] = [randomUUID(), randomUUID()];
		await db.execute(
			querySql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${user},${user + "@example.test"},true,'Synthetic')`,
		);
		await db.execute(
			querySql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${id},${user},'active','network')`,
		);
		await db.execute(
			querySql`INSERT INTO seat(account_id,organization_id,role,accepted_at,ended_at) VALUES(${id},${organization},${role},now(),${ended ? querySql`now()` : null})`,
		);
		return id;
	};
	const uninvited = [
		await seated(org, "owner", true),
		await seated(org, "admin"),
		await seated(org, "member"),
		await seated(org2, "owner"),
	];
	await db.execute(querySql`INSERT INTO discovery(account_id) VALUES(${querySql.param(account)})`);
	const association = randomUUID(),
		operation = randomUUID();
	await db.execute(querySql`INSERT INTO affiliation(id,account_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
  VALUES(${querySql.param(association)},${querySql.param(account)},${querySql.param(org)},now(),false,false,false,false,false,false,false)`);
	await db.execute(
		querySql`INSERT INTO audit_event(id,tenant_id,actor_id,action,kind,subject_type,subject_id,occurred_at,recorded_at,request_key,metadata) VALUES(${querySql.param(operation)},${querySql.param(org)},${querySql.param(account)},'affiliation.approved','edit','command',${querySql.param(org)},now(),now(),${querySql.param(operation)},jsonb_build_object('outcome',NULL))`,
	);
	const input: Parameters<typeof sendDiscoveryAssociationReceipt>[2] = {
		organization: org,
		account,
		operation,
		occurrence: association + "/1/accepted",
		content: { subject: "Association accepted", text: "Your association was accepted." },
		address: async (_tx, accounts) => new Map(accounts.map((id) => [id, "synthetic@example.test"])),
		now: receiptCase.clock.now,
		verifyOccurrence: async (tx) => {
			const r = await tx.execute(
				querySql`SELECT a.id FROM affiliation a JOIN audit_event o ON o.id=${querySql.param(operation)} AND o.tenant_id=a.organization_id WHERE a.id=${querySql.param(association)} AND a.account_id=${querySql.param(account)} AND a.organization_id=${querySql.param(org)} AND a.revision=1 AND a.ended_at IS NULL FOR SHARE OF a`,
			);
			return r.rowCount === 1;
		},
	};
	const before = (await db.execute(querySql`SELECT count(*)::int n FROM plant`)).rows[0]!.n;
	const first = await transaction(runtime, (tx) => sendDiscoveryAssociationReceipt(tx, mail, input));
	assert.equal(first.length, 1);
	assert.deepEqual(await transaction(runtime, (tx) => sendDiscoveryAssociationReceipt(tx, mail, input)), first);
	assert.equal(
		(await db.execute(querySql`SELECT count(*)::int n FROM mail WHERE id=ANY(${querySql.param(first)}::uuid[])`))
			.rows[0]!.n,
		1,
	);
	assert.equal(
		(await db.execute(querySql`SELECT tenant_id FROM mail WHERE id=${querySql.param(first[0])}`)).rows[0]!.tenant_id,
		account,
	);
	assert.equal((await db.execute(querySql`SELECT count(*)::int n FROM plant`)).rows[0]!.n, before);
	const receipts = async (accounts: readonly string[]) =>
		(
			await db.execute(
				querySql`SELECT recipient_account_id AS id,purpose,notice_id FROM mail WHERE purpose='discovery_receipt' AND recipient_account_id=ANY(${querySql.param(accounts)}::uuid[])`,
			)
		).rows;
	for (let n = 1; n < receiptCase.given["behavior-inputs"].receipt_repeat; n++)
		assert.deepEqual(await transaction(runtime, (tx) => sendDiscoveryAssociationReceipt(tx, mail, input)), first);
	assert.deepEqual(await receipts([account, ...uninvited]), [
		{ id: account, purpose: "discovery_receipt", notice_id: null },
	]);
	const [phantom] = (
		await db.execute<{ plants: number; converted: number; seats: number }>(
			querySql`SELECT (SELECT count(*)::int FROM plant)-${before}::int AS plants,
				(SELECT count(*)::int FROM discovery WHERE account_id=${account} AND converted_plant_id IS NOT NULL) AS converted,
				(SELECT count(*)::int FROM seat WHERE account_id=${account} AND plant_id IS NOT NULL AND ended_at IS NULL) AS seats`,
		)
	).rows;
	assert.deepEqual(
		{
			distinct_recipients: new Set((await receipts([account, ...uninvited])).map((r) => r.id)).size,
			phantom_plant_created: Object.values(phantom!).some((n) => n !== 0),
		},
		receiptCase.expected.result,
	);
	const seatless = randomUUID(),
		seatlessUser = randomUUID();
	await db.execute(
		querySql`INSERT INTO auth_user(id,email,email_verified,name) VALUES(${seatlessUser},${seatlessUser + "@example.test"},true,'Synthetic')`,
	);
	await db.execute(
		querySql`INSERT INTO account(id,auth_user_id,registration_state,registration_kind) VALUES(${seatless},${seatlessUser},'active','discovery')`,
	);
	const pair = await transaction(runtime, (tx) =>
		sendDiscoveryAssociationReceipt(tx, mail, {
			...input,
			account: seatless,
			occurrence: randomUUID() + "/1/accepted",
			verifyOccurrence: async () => true,
		}),
	);
	assert.equal(pair.length, 2, "a seatless Discovery account and the organization's Owner each get one");
	assert.deepEqual(
		(await receipts([seatless, ...uninvited])).map((r) => r.id),
		[seatless],
	);
	const linkage = async (organization: string) =>
		transaction(runtime, (tx) =>
			sendDiscoveryAssociationReceipt(tx, mail, {
				...input,
				organization,
				occurrence: association + "/1/forged",
				verifyOccurrence: async (check) =>
					(
						await check.execute(
							querySql`SELECT id FROM affiliation WHERE id=${association} AND account_id=${account} AND organization_id=${organization} AND ended_at IS NULL FOR SHARE`,
						)
					).rowCount === 1,
			}),
		);
	await assert.rejects(linkage(org2), /association_occurrence_unavailable/);
	assert.equal((await receipts(uninvited)).length, 0);
	await assert.rejects(
		transaction(runtime, (tx) =>
			sendDiscoveryAssociationReceipt(tx, mail, { ...input, verifyOccurrence: async () => false }),
		),
		/association_occurrence_unavailable/,
	);
});
