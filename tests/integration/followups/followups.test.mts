import test, { after, before, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture } from "../identity/invitations-support.mts";
import { instant, localDate, owner, requestIdentity } from "../../../packages/contracts/src/common/index.ts";
import { followUpDueDate } from "../../../packages/contracts/src/tasks/index.ts";
import { within48Hours } from "../../../packages/contracts/src/followups/index.ts";
import {
	auditTransaction,
	finishAudit,
	prepareWrite,
	gatedTransaction,
} from "../../../packages/domain/src/operations/writes.ts";
import {
	authorizeTaskReminders,
	createTaskWriter,
	ensureMeetingObligations,
	taskReader,
	reminderRecipients,
	withTaskWrite,
	type TaskReminders,
} from "../../../packages/domain/src/tasks/index.ts";
import {
	createFollowUpWriter,
	followUpReader,
	withFollowUpWrite,
	type FollowUpWriter,
} from "../../../packages/domain/src/followups/index.ts";
import type { FollowUpReply } from "../../../packages/domain/src/followups/core.ts";
import type { TaskReply } from "../../../packages/domain/src/tasks/core.ts";
import { interviews, peopleReader, peopleWriter, withPeopleWrite } from "../../../packages/domain/src/people/index.ts";
import { activityRequest, listPeopleRequest } from "../../../packages/contracts/src/people/index.ts";
import { PeopleReadContext } from "../../../packages/domain/src/people/core.ts";
import { NOTHING, recorded, untouched } from "../../support/recorded.mts";
import { pinSchemaClock } from "../../support/test-database.mts";
import { readAs } from "../communication/communication-support.mts";
import { claimDue, finishClaim } from "../../../packages/domain/src/jobs/queue.ts";
import { transaction } from "../../../packages/domain/src/jobs/transaction.ts";
import {
	approveProposal,
	createConversation,
	evryActor,
	executeProposal,
	prepareProposal,
	readReview,
	submitTurn,
} from "../../../packages/evry/src/index.ts";
import { createFacts, createPrivateCare } from "../../../packages/domain/src/intelligence/index.ts";
import type { TeamsReply } from "../../../packages/contracts/src/teams/index.ts";
import { teamsWriter, withTeamsWrite } from "../../../packages/domain/src/teams/index.ts";
import {
	createAttendanceWriter,
	meetingsWriter,
	withMeetingsWrite,
} from "../../../packages/domain/src/meetings/index.ts";
import { ownerLabel } from "../../../apps/web/src/features/tasks/model.ts";
import { createMailService } from "../../../packages/domain/src/jobs/mail.ts";
import { createNotificationService } from "../../../packages/domain/src/jobs/notifications.ts";
import { taskReminders } from "../../../apps/web/src/features/tasks/reminders.ts";
import { ok, refused } from "../../support/fixture.mts";
import { caseOf } from "../target/sql/core/support.mts";
import type { SQL } from "../../../packages/db/src/query.ts";

const present = <T,>(value: T | null | undefined, what: string): T => {
	if (value === null || value === undefined) assert.fail("missing " + what);
	return value;
};
const entry = <V,>(map: Map<string, V>, k: string) => present(map.get(k), k);
type Answers<W> = { [K in keyof W]: W[K] extends (...args: never[]) => Promise<infer R> ? R : never };
type Values<W> = { [K in keyof W]: Extract<Answers<W>[K], { status: "ok" }> extends { value: infer V } ? V : never };
type Body = Parameters<typeof withFollowUpWrite>[2];
type Tx = Parameters<Body>[0];
type Ctx = Parameters<Body>[1];
type Actor = Parameters<typeof withFollowUpWrite>[1];
type FollowUpWrites = {
	[K in keyof FollowUpWriter]: (tx: Tx, ctx: Ctx, input: unknown) => Promise<FollowUpReply<Values<FollowUpWriter>[K]>>;
};
type TaskWriter = ReturnType<typeof createTaskWriter>;
type TaskWrites = {
	[K in keyof TaskWriter]: (tx: Tx, ctx: Ctx, input: unknown) => Promise<TaskReply<Values<TaskWriter>[K]>>;
};
type Reader = typeof followUpReader;
type Reads = { [K in keyof Reader]: (tx: Tx, actor: Actor, input: unknown) => Promise<Answers<Reader>[K]> };
type Seat = { id: string; actor: Actor };
type Church = Awaited<ReturnType<typeof church>>;

let f: Awaited<ReturnType<typeof fixture>>, followups: FollowUpWrites, tasks: TaskWrites, reminders: TaskReminders;
const reads: Reads = followUpReader;
const write = <K extends keyof FollowUpWrites>(who: Seat, op: K, input: unknown) =>
	withFollowUpWrite(f.db, who.actor, (tx, ctx) => followups[op](tx, ctx, input));
const taskWrite = <K extends keyof TaskWrites>(who: Seat, op: K, input: unknown) =>
	withTaskWrite(f.db, who.actor, (tx, ctx) => tasks[op](tx, ctx, input));
const read = <K extends keyof Reads>(who: Seat, op: K, input: unknown) =>
	gatedTransaction(f.db, (tx) => reads[op](tx, who.actor, input));
const rows = async (q: SQL) => (await f.admin.execute(q)).rows;
const one = async (q: SQL) => present((await rows(q))[0], "row");
const integerOf = (value: unknown) => {
	assert.ok(Number.isInteger(value), `expected an integer, got ${JSON.stringify(value)}`);
	return Number(value);
};
const accountOf = <A extends { kind: string }>(actor: A) => ("accountId" in actor ? actor.accountId : actor.kind);
const key = () => randomUUID();
const hours = (iso: string, h: number) => new Date(Date.parse(iso) + h * 3_600_000).toISOString();

async function church() {
	const w = await f.workspace();
	await f.admin.execute(sql`UPDATE plant SET timezone='America/Chicago' WHERE id=${w.id}`);
	const seated = async (role: "owner" | "admin" | "member") => {
		const a = await f.account();
		await f.admin.execute(sql`UPDATE auth_session SET expires_at='2099-01-01T00:00:00Z' WHERE id=${a.session}`);
		await f.seat(a, w, role);
		return { ...a, actor: await f.actor(a.session) };
	};
	return {
		w,
		selected: owner.parse(w),
		owner: await seated("owner"),
		admin: await seated("admin"),
		member: await seated("member"),
		seated,
	};
}
async function person(c: Church, name: string, fields: { stage?: string; linked?: string } = {}) {
	const ctx = { session: c.owner.actor.session, selected: c.selected };
	const r = await gatedTransaction(f.db, (tx) =>
		peopleWriter.createPerson(tx, ctx, { requestKey: key(), input: { displayName: name } }),
	);
	const id = ok(r).person.id;
	if (fields.stage) await f.admin.execute(sql`UPDATE person SET stage=${fields.stage} WHERE id=${id}`);
	if (fields.linked) await f.admin.execute(sql`UPDATE person SET linked_account_id=${fields.linked} WHERE id=${id}`);
	return id;
}
const committed = (c: Church, who: Seat, stage = "core_group") =>
	person(c, "Owner " + who.id.slice(0, 4), { stage, linked: who.id });
type MeetingInput = Parameters<typeof ensureMeetingObligations>[3]["meetings"][number];
type Origin = MeetingInput["origin"];
async function meeting(c: Church, title: string, origin: Origin) {
	const id = randomUUID();
	await f.admin.execute(
		sql`INSERT INTO meeting(id,plant_id,type,title,local_date,local_time,timezone,starts_at,resolver_version,status,attendance_revision) VALUES(${id},${c.w.id},'vision_meeting',${title},${origin.date},'18:00','America/Chicago',${origin.at},'1','completed',1)`,
	);
	return id;
}
const finalize = (c: Church, meetingId: string, origin: Origin, input: Omit<MeetingInput, "meetingId" | "origin">) =>
	auditTransaction(f.db, async (tx) => {
		if (!(await c.owner.actor.bind(tx, c.selected))) throw Error("unbound");
		const identity = requestIdentity.parse({
			owner: c.w,
			actorId: c.owner.id,
			operation: "meetings.finalizeAttendance",
			requestKey: key(),
			digest: "0".repeat(64),
		});
		const claim = await prepareWrite(tx, identity);
		if (claim.kind !== "new") throw Error("expected a new write, got " + claim.kind);
		const cmd = { ...claim, actor: { accountId: c.owner.id, plantId: c.w.id } };
		const r = await ensureMeetingObligations(tx, cmd, reminders, { meetings: [{ meetingId, origin, ...input }] });
		cmd.events.unshift({
			id: cmd.id,
			tenant_id: c.w.id,
			actor_id: c.owner.id,
			action: "meetings.finalized",
			kind: "finalize",
			subject_type: "meeting",
			subject_id: meetingId,
		});
		await finishAudit(tx, cmd, identity, r.value);
		await r.after();
		return r.value;
	});
type Generated = Awaited<ReturnType<typeof generated>>;
async function generated(c: Church, personId: string, title: string, origin: Origin) {
	const m = await meeting(c, title, origin);
	await finalize(c, m, origin, { followUps: [{ personId, assigneeIds: [] }], evaluation: null });
	const [o] = ok(await read(c.owner, "readObligations", { meetingId: m })).items;
	if (!o) throw Error("the meeting generated no obligation");
	return { meetingId: m, obligation: o };
}
const record = (who: Seat, target: unknown, outcome: string, extra: object = {}) =>
	write(who, "recordOutcome", {
		requestKey: key(),
		input: { target, outcome, completeTask: false, ...extra },
	});
const onTask = (task: { id: string; revision: string } | null) => ({
	kind: "task",
	taskId: present(task, "task").id,
	expectedRevision: present(task, "task").revision,
});

const only = (...audits: string[]) => ({ ...NOTHING, audits: audits.sort() });
const refusedUntouched = async (body: () => Promise<unknown>, code?: string) =>
	refused(await untouched(f.admin, body), code);
async function emailed(c: Church, personId: string, at: string) {
	const communication = randomUUID();
	await f.admin
		.execute(sql`INSERT INTO communication (id,plant_id,author_id,revision,state,subject,body_html,body_text,audience,created_at)
		VALUES(${communication},${c.w.id},${c.owner.id},1,'reviewed','Hello','<p>Hello</p>','Hello',
			'{"groups":[],"teamIds":[],"personIds":[]}',${at})`);
	await f.admin
		.execute(sql`INSERT INTO mail (id,tenant_id,recipient_person_id,purpose,communication_id,logical_key,payload_hash,
		audience_hash,state,created_at,accepted_at,sent_at,delivered_at,opened_at)
		VALUES(gen_random_uuid(),${c.w.id},${personId},'communication',${communication},${"communication/" + communication},
			'payload','audience','sent',${at},${at},${at},${at},${at})`);
}
const changeStage = async (c: Church, personId: string, stage: string, handoffs: object[] = []) => {
	const { r } = await one(sql`SELECT revision::text r FROM person WHERE id=${personId}`);
	return withPeopleWrite(f.db, c.owner.actor, (tx, ctx) =>
		peopleWriter.changeStatus(
			tx,
			ctx,
			{
				requestKey: key(),
				expectedRevision: r,
				input: { personId, stage, reason: "Stepped back", handoffs },
			},
			reminders,
		),
	);
};
const followUps = async (c: Church, personId: string) =>
	ok(
		await gatedTransaction(f.db, (tx) =>
			peopleReader.getActivities(
				tx,
				new PeopleReadContext(c.admin.actor),
				activityRequest.parse({ personId, kinds: ["follow_up"] }),
			),
		),
	).items;
const contactHistory = async (who: Seat, personId: string) => ok(await read(who, "listContactHistory", { personId }));
const liveNotices = async (taskId: string) =>
	integerOf(
		(await one(sql`SELECT count(*)::int n FROM notice WHERE source_record_id=${taskId} AND cancelled_at IS NULL`)).n,
	);
async function pinned(t: TestContext, dbNow: string, body: (c: Church, at: (iso: string) => void) => Promise<void>) {
	await pinSchemaClock(f.admin, f.schema, new Date(dbNow));
	t.mock.timers.enable({ apis: ["Date"], now: Date.parse(dbNow) });
	try {
		const c = await church();
		await body(c, (iso) => t.mock.timers.setTime(Date.parse(iso)));
	} finally {
		t.mock.timers.reset();
		for (const fn of ["clock_timestamp", "statement_timestamp", "transaction_timestamp", "now"])
			await f.admin.execute(sql.raw(`DROP FUNCTION "${f.schema}".${fn}()`));
	}
}

let statements = 0;
async function counted<T>(body: () => Promise<T>) {
	const start = statements;
	const value = await body();
	return { n: statements - start, value };
}

before(async () => {
	f = await fixture();
	f.db.$client.on("connect", (client) => {
		const query = client.query;
		client.query = function (this: unknown, ...args: unknown[]) {
			statements++;
			return Reflect.apply(query, this, args);
		};
	});
	const mail = createMailService({
		db: f.db,
		encryptionKey: randomBytes(32),
		addressKey: randomBytes(32),
		from: "tasks@example.test",
		authorize: authorizeTaskReminders,
		transport: {
			async send() {
				return { kind: "accepted", id: randomUUID() };
			},
			async lookup() {
				return { kind: "unknown" };
			},
		},
	});
	const notifications = createNotificationService({
		mail,
		async eligible(tx, inputs) {
			const found = await reminderRecipients(
				tx,
				inputs[0]?.owner.id ?? randomUUID(),
				inputs.map((i) => i.recipient),
			);
			return inputs.map((i) => {
				const address = found.get(i.recipient);
				return address === undefined ? null : { address };
			});
		},
	});
	reminders = taskReminders(notifications);
	followups = createFollowUpWriter({ reminders });
	tasks = createTaskWriter({ reminders });
});
after(() => f?.close());

test("AC:TARGET-MTG-021 AC:TARGET-TSK-011 AC:B03-004 AC:B03-005 INV-dates: due day is meeting day plus two; the 48-hour window is exact elapsed time across both clock changes", async () => {
	const due = caseOf("intelligence", "B03-004");
	const meetingDates = (due.action.arguments as { meeting_dates: string[] }).meeting_dates;
	assert.deepEqual(
		meetingDates.map((d) => followUpDueDate(localDate.parse(d))),
		due.expected.result.followup_due_dates,
	);
	const c = await church();
	const read48 = async (m: string) =>
		ok(await read(c.owner, "readObligations", { meetingId: m, asOf: "2026-11-10T00:00:00Z" })).items[0];
	const evening: Record<string, string> = {
		"2026-03-07": "2026-03-08T00:00:00Z",
		"2026-10-31": "2026-10-31T23:00:00Z",
		"2026-12-31": "2027-01-01T00:00:00Z",
	};
	const produced: [boolean, string][] = [];
	for (const date of meetingDates) {
		const origin = { at: present(evening[date], date), date, zone: "America/Chicago" };
		const { obligation } = await generated(c, await person(c, "Guest " + date), "Vision " + date, origin);
		const task = present(obligation.task, "task");
		const shown = ok(await gatedTransaction(f.db, (tx) => taskReader.get(tx, c.owner.actor, { taskId: task.id })));
		assert.ok(shown.status === "available");
		assert.deepEqual(shown.task.due, { kind: "local_date", date: obligation.dueDate });
		produced.push([origin.at.slice(0, 10) !== date, obligation.dueDate]);
	}
	assert.deepEqual({ followup_due_dates: produced.map(([, d]) => d) }, due.expected.result);
	assert.deepEqual(
		produced.map(([shifted]) => shifted),
		[true, false, true],
		"two of the meetings fall on the next UTC day",
	);
	const window = caseOf("intelligence", "B03-005");
	const exact = window.action.arguments as { origin: string; contact: string[] };
	const measured: { success: boolean | null | undefined; overdueAtContact: boolean | null; dueDate: string }[] = [];
	for (const [n, occurredAt] of exact.contact.entries()) {
		const origin = { at: exact.origin, date: "2026-03-07", zone: "America/Chicago" };
		const { meetingId, obligation } = await generated(c, await person(c, "Window " + n), "Window " + n, origin);
		const task = present(obligation.task, "task");
		const open = ok(
			await gatedTransaction(f.db, (tx) => taskReader.get(tx, c.owner.actor, { taskId: task.id, asOf: occurredAt })),
		);
		assert.ok(open.status === "available");
		ok(await record(c.owner, onTask(obligation.task), "contacted", { occurredAt, completeTask: true }));
		const o = present(await read48(meetingId), "obligation");
		measured.push({ success: o.measurement?.success, overdueAtContact: open.task.overdue, dueDate: o.dueDate });
	}
	assert.deepEqual(
		measured.map((x) => x.overdueAtContact),
		[false, false],
		"the due day is still open at both contacts",
	);
	assert.deepEqual(
		{ within_48h: measured.map((x) => x.success), due_date: [...new Set(measured.map((x) => x.dueDate))].join() },
		window.expected.result,
	);
	for (const { origin, dueDate, rows: expected } of [
		{
			origin: { at: "2026-03-07T15:00:00Z", date: "2026-03-07", zone: "America/Chicago" },
			dueDate: "2026-03-09",
			rows: [["2026-03-09T14:59:59.999Z", true]],
		},
		{
			origin: { at: "2026-10-31T23:00:00Z", date: "2026-10-31", zone: "America/Chicago" },
			dueDate: "2026-11-02",
			rows: [
				["2026-11-02T22:59:59.999Z", true],
				["2026-11-02T23:00:00.000Z", true],
				["2026-11-02T23:00:00.001Z", false],
			],
		},
	] as const)
		for (const [occurredAt, success] of expected) {
			assert.equal(within48Hours(instant.parse(origin.at), instant.parse(occurredAt)), success, occurredAt);
			const { meetingId, obligation } = await generated(c, await person(c, occurredAt), occurredAt, origin);
			ok(await record(c.owner, onTask(obligation.task), "contacted", { occurredAt, completeTask: true }));
			const o = await read48(meetingId);
			assert.deepEqual(
				[o?.dueDate, o?.origin.at, o?.completion?.occurredAt, o?.measurement],
				[dueDate, origin.at.replace("Z", ".000Z"), occurredAt, { eligible: true, success, reason: "measured" }],
				occurredAt,
			);
		}
	for (const [at, eligible] of [
		["2026-11-02T22:59:59.999Z", false],
		["2026-11-02T23:00:00.000Z", true],
	] as const) {
		const origin = { at: "2026-10-31T23:00:00Z", date: "2026-10-31", zone: "America/Chicago" };
		const { meetingId } = await generated(c, await person(c, at), at, origin);
		const [o] = ok(await read(c.owner, "readObligations", { meetingId, asOf: at })).items;
		assert.deepEqual(
			o?.measurement,
			eligible
				? { eligible: true, success: false, reason: "measured" }
				: { eligible: false, success: null, reason: "immature" },
			at,
		);
	}
});

test("AC:B03-006 completing, attempting or waiving a follow-up is never contact; only a contacted outcome sets the person's last contact", async () => {
	const k = caseOf("intelligence", "B03-006");
	const { outcomes, occurred_at } = k.action.arguments as { outcomes: string[]; occurred_at: string };
	const asOf = (k as typeof k & { clock: { now: string } }).clock.now;
	const c = await church();
	const origin = { at: "2026-10-11T23:00:00Z", date: "2026-10-11", zone: "America/Chicago" };
	const latest: (string | null)[] = [];
	const evidence: unknown[] = [];
	for (const outcome of outcomes) {
		const personId = await person(c, "Person " + outcome);
		const { meetingId, obligation } = await generated(c, personId, "Vision " + outcome, origin);
		const task = present(obligation.task, "task");
		if (outcome === "waived")
			ok(
				await taskWrite(c.owner, "waive", {
					requestKey: key(),
					expectedRevision: task.revision,
					input: { taskId: task.id },
				}),
			);
		else {
			const shipped: Record<string, string> = {
				administrative_complete: "administrative_completion",
				attempted: "attempted_no_contact",
				contacted: "contacted",
			};
			ok(
				await record(c.owner, onTask(task), present(shipped[outcome], outcome), {
					occurredAt: occurred_at,
					completeTask: outcome !== "attempted",
				}),
			);
		}
		const log = ok(await read(c.member, "listContactHistory", { personId }));
		const [o] = ok(await read(c.owner, "readObligations", { meetingId, asOf })).items;
		evidence.push([outcome, o?.state, o?.contacted, log.items.map((i) => [i.outcome, i.contact])]);
		latest.push(log.lastConfirmedContactAt && new Date(log.lastConfirmedContactAt).toISOString().replace(".000Z", "Z"));
	}
	assert.deepEqual({ latest_contact: latest }, k.expected.result);
	assert.deepEqual(evidence, [
		["administrative_complete", "complete", false, [["administrative_completion", false]]],
		["attempted", "open", false, [["attempted_no_contact", false]]],
		["contacted", "complete", true, [["contacted", true]]],
		["waived", "no_longer_needed", false, []],
	]);
});

test("AC:TARGET-MTG-021 AC:TARGET-TSK-011 AC:TARGET-TSK-017 AC:TARGET-MTG-020 AC:ROLE43-015 AC:TARGET-TSK-004 obligations measure 48 hours at a frozen asOf, separate from contact and waiver", async () => {
	const c = await church();
	const alex = await person(c, "Alex Rivera");
	const asOf = "2026-10-13T16:00:00Z";
	const at = (h: number) => ({ at: hours(asOf, h), date: hours(asOf, h).slice(0, 10), zone: "America/Chicago" });
	const same = at(-72);
	const [bea, cy, dee] = [await person(c, "Bea Lopez"), await person(c, "Cy Nakamura"), await person(c, "Dee Foster")];
	const [eli, fay, gil, hal] = [
		await person(c, "Eli Grant"),
		await person(c, "Fay Moore"),
		await person(c, "Gil Stone"),
		await person(c, "Hal Price"),
	];
	const m = {
		pending23: await generated(c, alex, "M1", at(-23)),
		pending24: await generated(c, gil, "M24", at(-24)),
		pendingAlmost: await generated(c, gil, "M47", {
			...at(-48),
			at: new Date(Date.parse(hours(asOf, -48)) + 1).toISOString(),
		}),
		pending48: await generated(c, alex, "M2", at(-48)),
		admin2h: await generated(c, alex, "M3", same),
		contact48: await generated(c, bea, "M4", same),
		contactLate: await generated(c, cy, "M5", same),
		waived: await generated(c, alex, "M6", same),
		future: await generated(c, alex, "M7", at(1)),
		preOrigin: await generated(c, alex, "M8", same),
		afterAsOf: await generated(c, dee, "M9", same),
		checkbox: await generated(c, alex, "M10", same),
		retired: await generated(c, eli, "M11", same),
		accepted: await generated(c, hal, "M12", same),
	};
	assert.equal(new Set(Object.values(m).map((x) => x.obligation.id)).size, 14);
	await emailed(c, hal, same.at);
	const complete = (x: Generated, outcome: string, occurredAt: string) =>
		record(c.owner, onTask(x.obligation.task), outcome, { occurredAt, completeTask: true });
	ok(await complete(m.admin2h, "administrative_completion", hours(same.at, 2)));
	ok(await complete(m.contact48, "contacted", hours(same.at, 48)));
	ok(await complete(m.contactLate, "contacted", new Date(Date.parse(hours(same.at, 48)) + 1).toISOString()));
	const recordedLate = ok(
		await complete(m.retired, "contacted", new Date(Date.parse(hours(same.at, 48)) - 1).toISOString()),
	).record;
	assert.equal(
		(await one(sql`SELECT recorded_at > ${asOf}::timestamptz AS late FROM contact_outcome WHERE id=${recordedLate.id}`))
			.late,
		true,
	);
	ok(
		await withMeetingsWrite(f.db, c.owner.actor, (tx, ctx) =>
			meetingsWriter.delete(tx, ctx, {
				requestKey: key(),
				expectedRevision: "1",
				input: { meetingId: m.retired.meetingId, reason: "Entered twice" },
			}),
		),
	);
	const manual = ok(await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: fay } })).task;
	ok(await record(c.owner, onTask(manual), "contacted", { occurredAt: hours(same.at, 3), completeTask: true }));
	ok(await complete(m.preOrigin, "administrative_completion", hours(same.at, -1)));
	ok(await complete(m.afterAsOf, "contacted", hours(asOf, 1)));
	ok(await record(c.owner, onTask(m.waived.obligation.task), "no_longer_needed"));
	ok(
		await taskWrite(c.owner, "complete", {
			requestKey: key(),
			expectedRevision: present(m.checkbox.obligation.task, "task").revision,
			input: { taskId: present(m.checkbox.obligation.task, "task").id },
		}),
	);
	const page = ok(await read(c.member, "readObligations", { asOf, limit: 100 }));
	assert.equal(page.total, 14, "a manual follow-up has no meeting origin");
	const byMeeting = new Map<string, (typeof page.items)[number]>(page.items.map((o) => [o.meeting.id, o]));
	const result = Object.fromEntries(
		Object.entries(m).map(([name, x]) => {
			const o = entry(byMeeting, x.meetingId);
			return [name, [o.state, o.measurement?.eligible, o.measurement?.success, o.measurement?.reason, o.contacted]];
		}),
	);
	assert.deepEqual(result, {
		pending23: ["open", false, null, "immature", false],
		pending24: ["open", false, null, "immature", false],
		pendingAlmost: ["open", false, null, "immature", false],
		pending48: ["open", true, false, "measured", false],
		admin2h: ["complete", true, true, "measured", false],
		contact48: ["complete", true, true, "measured", true],
		contactLate: ["complete", true, false, "measured", true],
		waived: ["no_longer_needed", false, null, "waived", false],
		future: ["open", false, null, "future_origin", false],
		preOrigin: ["complete", false, null, "invalid_completion", false],
		afterAsOf: ["complete", false, null, "invalid_completion", true],
		checkbox: ["complete", false, null, "missing_completion", false],
		retired: ["complete", true, true, "measured", true],
		accepted: ["open", true, false, "measured", false],
	});
	const measured = [m.pending23, m.pending48, m.admin2h, m.contact48, m.contactLate].map(
		(x) => entry(byMeeting, x.meetingId).measurement,
	);
	assert.deepEqual(
		[measured.map((x) => x?.eligible), measured.map((x) => x?.success === true)],
		[
			[false, true, true, true, true],
			[false, false, true, true, false],
		],
	);
	const late = entry(byMeeting, m.contactLate.meetingId);
	assert.deepEqual([late.dueDate, late.completion?.occurredAt], ["2026-10-12", "2026-10-12T16:00:00.001Z"]);
	const followUpFacts = async (of: Church) =>
		ok(await createFacts({ clock: { now: () => instant.parse(asOf) } }).readFacts(f.db, of.owner.actor)).followUps;
	const report = {
		status: "measured",
		onTime: 3,
		measured: 6,
		noLongerNeeded: 1,
		pending: 3,
		unmeasured: 4,
		contacted: 4,
		total: 14,
	};
	assert.deepEqual(await followUpFacts(c), report);
	const unmeasured = await church();
	const sunday = ok(
		await write(unmeasured.owner, "createFollowUp", {
			requestKey: key(),
			input: { personId: await person(unmeasured, "Sunday guest") },
		}),
	).task;
	ok(
		await record(unmeasured.owner, onTask(sunday), "contacted", { occurredAt: hours(same.at, 2), completeTask: true }),
	);
	assert.deepEqual(await followUpFacts(unmeasured), {
		status: "unknown",
		onTime: 0,
		measured: 0,
		noLongerNeeded: 0,
		pending: 0,
		unmeasured: 0,
		contacted: 0,
		total: 0,
	});
	assert.deepEqual(entry(byMeeting, m.admin2h.meetingId).dueDate, followUpDueDate(localDate.parse(same.date)));

	const w = entry(byMeeting, m.waived.meetingId);
	const wTask = present(w.task, "task");
	const edited = ok(
		await taskWrite(c.owner, "edit", {
			requestKey: key(),
			expectedRevision: wTask.revision,
			input: { taskId: wTask.id, patch: { title: "Renamed" } },
		}),
	).task;
	ok(
		await taskWrite(c.owner, "delete", {
			requestKey: key(),
			expectedRevision: edited.revision,
			input: { taskId: wTask.id },
		}),
	);
	await finalize(c, m.waived.meetingId, same, { followUps: [{ personId: alex, assigneeIds: [] }], evaluation: null });
	const [after] = ok(await read(c.owner, "readObligations", { meetingId: m.waived.meetingId, asOf })).items;
	assert.deepEqual(
		[after?.id, after?.state, after?.task?.deleted, after?.waiver !== null, after?.measurement?.reason],
		[w.id, "no_longer_needed", true, true, "waived"],
	);
	assert.deepEqual(await rows(sql`SELECT count(*)::int n FROM task WHERE obligation_id=${w.id}`), [{ n: 1 }]);
	assert.deepEqual(await followUpFacts(c), report);
	const other = present(entry(byMeeting, m.pending48.meetingId).task, "task");
	const waived = ok(
		await taskWrite(c.owner, "waive", {
			requestKey: key(),
			expectedRevision: other.revision,
			input: { taskId: other.id },
		}),
	).task;
	ok(
		await taskWrite(c.owner, "reopen", {
			requestKey: key(),
			expectedRevision: waived.revision,
			input: { taskId: other.id },
		}),
	);
	const [reopened] = ok(await read(c.owner, "readObligations", { meetingId: m.pending48.meetingId, asOf })).items;
	assert.deepEqual([reopened?.state, reopened?.waiver, reopened?.measurement?.reason], ["open", null, "measured"]);
	assert.deepEqual(
		await rows(
			sql`SELECT kind FROM audit_event WHERE subject_id=${other.id} AND after_value ? 'status' ORDER BY occurred_at,id`,
		),
		[{ kind: "create" }, { kind: "waive" }, { kind: "reopen" }],
	);

	const empty = await meeting(c, "Empty Vision", at(-30));
	for (let n = 0; n < 2; n++) await finalize(c, empty, at(-30), { followUps: [], evaluation: { assigneeIds: [] } });
	const evaluation = ok(await read(c.owner, "readObligations", { meetingId: empty, asOf })).items;
	assert.deepEqual(
		evaluation.map((o) => [o.kind, o.person, o.owners, o.state, o.measurement]),
		[["meeting_evaluation", null, [], "open", null]],
	);
});

test("AC:TARGET-COM-011 AC:TARGET-MTG-022 AC:ROLE43-008 contact log: only an effective contacted outcome is contact; corrections keep history", async () => {
	const c = await church();
	const alex = await person(c, "Alex Rivera");
	const standalone = { kind: "person", personId: alex };
	const contactAt = async () =>
		ok(await read(c.member, "listContactHistory", { personId: alex })).lastConfirmedContactAt;
	const material = async () =>
		integerOf((await one(sql`SELECT material_revision::int n FROM plant WHERE id=${c.w.id}`)).n);

	const first = ok(await record(c.owner, standalone, "contacted", { occurredAt: "2026-09-01T15:00:00Z" }));
	assert.equal(first.lastConfirmedContactAt, "2026-09-01T15:00:00.000Z");
	const attempt = ok(await record(c.owner, standalone, "attempted_no_contact", { occurredAt: "2026-10-10T15:00:00Z" }));
	const admin = ok(
		await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: alex, title: "Mail packet" } }),
	).task;
	const done = ok(
		await record(c.owner, onTask(admin), "administrative_completion", {
			occurredAt: "2026-10-11T15:00:00Z",
			completeTask: true,
		}),
	);
	assert.deepEqual([done.task?.status, done.record.contact, done.record.completedTask], ["complete", false, true]);
	const activity = ok(
		await gatedTransaction(f.db, (tx) =>
			peopleReader.getActivities(
				tx,
				new PeopleReadContext(c.owner.actor),
				activityRequest.parse({ personId: alex, kinds: ["follow_up"] }),
			),
		),
	);
	assert.deepEqual(
		activity.items.map((i) => (i.kind === "follow_up" ? [i.outcome, i.obligationId] : [i.kind])),
		[
			["administrative_completion", null],
			["attempted_no_contact", null],
			["contacted", null],
		],
	);
	const before = await material();
	const wrong = ok(await record(c.owner, standalone, "contacted", { occurredAt: "2026-10-12T15:00:00Z" }));
	assert.equal(await contactAt(), "2026-10-12T15:00:00.000Z");
	assert.equal(await material(), before + 1);
	const voided = ok(
		await write(c.owner, "correctOutcome", {
			requestKey: key(),
			expectedRevision: wrong.record.revision,
			input: { outcomeId: wrong.record.id, correction: { kind: "void" }, reason: "Entered on the wrong person" },
		}),
	);
	assert.deepEqual(
		[voided.record.state, voided.record.voided?.reason, voided.lastConfirmedContactAt],
		["voided", "Entered on the wrong person", "2026-09-01T15:00:00.000Z"],
	);
	assert.equal(await material(), before + 2);
	const log = ok(await read(c.member, "listContactHistory", { personId: alex }));
	assert.deepEqual(
		log.items.map((i) => [i.outcome, i.occurredAt, i.state, i.contact]),
		[
			["contacted", "2026-10-12T15:00:00.000Z", "voided", false],
			["administrative_completion", "2026-10-11T15:00:00.000Z", "effective", false],
			["attempted_no_contact", "2026-10-10T15:00:00.000Z", "effective", false],
			["contacted", "2026-09-01T15:00:00.000Z", "effective", true],
		],
	);
	assert.deepEqual([log.total, log.lastConfirmedContactAt], [4, "2026-09-01T15:00:00.000Z"]);
	assert.equal(accountOf(present(log.items[0], "log item").actor), c.owner.id);

	const corrected = ok(
		await write(c.admin, "correctOutcome", {
			requestKey: key(),
			expectedRevision: attempt.record.revision,
			input: {
				outcomeId: attempt.record.id,
				correction: { kind: "replace", outcome: "contacted", occurredAt: "2026-10-10T18:00:00Z" },
				reason: "Reached on the second call",
			},
		}),
	);
	assert.deepEqual(
		[
			corrected.record.corrects,
			corrected.previous?.state,
			corrected.previous?.voided && accountOf(corrected.previous.voided.actor),
			corrected.lastConfirmedContactAt,
		],
		[
			{ id: attempt.record.id, reason: "Reached on the second call" },
			"corrected",
			c.admin.id,
			"2026-10-10T18:00:00.000Z",
		],
	);
	assert.deepEqual(
		await rows(
			sql`SELECT before_value->>'outcome' AS old, after_value->>'outcome' AS new, reason, actor_id FROM audit_event WHERE subject_id=${corrected.record.id}`,
		),
		[{ old: "attempted_no_contact", new: "contacted", reason: "Reached on the second call", actor_id: c.admin.id }],
	);
	refused(
		await write(c.owner, "correctOutcome", {
			requestKey: key(),
			expectedRevision: attempt.record.revision,
			input: { outcomeId: attempt.record.id, correction: { kind: "void" }, reason: "Again" },
		}),
		"conflict",
	);
	refused(await record(c.owner, standalone, "contacted"), "invalid_input");
	refused(
		await record(c.owner, standalone, "contacted", { occurredAt: hours(new Date().toISOString(), 1) }),
		"future_occurrence",
	);
	const request = {
		requestKey: key(),
		input: { target: standalone, outcome: "attempted_no_contact", completeTask: false },
	};
	const once = ok(await write(c.owner, "recordOutcome", request));
	assert.deepEqual(ok(await write(c.owner, "recordOutcome", request)), once);
	assert.deepEqual(await rows(sql`SELECT count(*)::int n FROM contact_outcome WHERE person_id=${alex}`), [{ n: 6 }]);

	await committed(c, c.member);
	refused(await record(c.member, standalone, "attempted_no_contact"), "unavailable");
	const own = ok(
		await write(c.owner, "createFollowUp", {
			requestKey: key(),
			input: { personId: alex, assigneeIds: [c.member.id] },
		}),
	).task;
	refused(await record(c.member, onTask(admin), "attempted_no_contact"), "unavailable");
	const mine = ok(await record(c.member, onTask(own), "attempted_no_contact"));
	refused(
		await write(c.member, "correctOutcome", {
			requestKey: key(),
			expectedRevision: first.record.revision,
			input: { outcomeId: first.record.id, correction: { kind: "void" }, reason: "Not mine" },
		}),
		"unavailable",
	);
	ok(
		await write(c.member, "correctOutcome", {
			requestKey: key(),
			expectedRevision: mine.record.revision,
			input: {
				outcomeId: mine.record.id,
				correction: { kind: "replace", outcome: "contacted", occurredAt: "2026-10-13T15:00:00Z" },
				reason: "They called back",
			},
		}),
	);
	assert.equal(await contactAt(), "2026-10-13T15:00:00.000Z");
	const other = await church();
	refused(await read(other.owner, "listContactHistory", { personId: alex }), "unavailable");
});

test("AC:TARGET-MTG-022 a Just now within the 2-minute clock allowance is stored as the server's clock; later is future", async () => {
	const c = await church();
	const alex = await person(c, "Alex Rivera");
	const standalone = { kind: "person", personId: alex };
	const count = async () => (await one(sql`SELECT count(*)::int n FROM contact_outcome WHERE person_id=${alex}`)).n;
	const ahead = new Date(Date.now() + 90_000).toISOString();
	const saved = ok(await record(c.owner, standalone, "contacted", { occurredAt: ahead }));
	const stored = await one(
		sql`SELECT occurred_at <= recorded_at AS ok, occurred_at < ${ahead}::timestamptz AS before FROM contact_outcome WHERE id=${saved.record.id}`,
	);
	assert.deepEqual(stored, { ok: true, before: true });
	assert.ok(Date.parse(saved.record.occurredAt) <= Date.parse(saved.record.recordedAt));
	const before = await count();
	refused(
		await record(c.owner, standalone, "contacted", { occurredAt: new Date(Date.now() + 180_000).toISOString() }),
		"future_occurrence",
	);
	assert.equal(await count(), before);
});

test("AC:PERSONREF-TASK-PERSON-FOLLOW-UP-RETIRE AC:PERSONREF-MEETING-INVITATION-RSVP-ATTENDANCE-CARD-RETIRE a retired Person keeps follow-up history and gets no new follow-up work", async () => {
	const c = await church();
	const [p1, p2] = [await person(c, "Alex Rivera"), await person(c, "Alex Chen")];
	const origin = { at: "2026-10-01T23:00:00Z", date: "2026-10-01", zone: "America/Chicago" };
	const m = await meeting(c, "Vision", origin);
	await finalize(c, m, origin, {
		followUps: [p1, p2].map((personId) => ({ personId, assigneeIds: [] })),
		evaluation: null,
	});
	const [o2] = ok(await read(c.owner, "readObligations", { personId: p2 })).items;
	ok(
		await record(c.owner, onTask(present(o2, "obligation").task), "contacted", {
			occurredAt: "2026-10-02T15:00:00Z",
			completeTask: true,
		}),
	);
	await f.admin.execute(sql`UPDATE person SET state='retired', retired_at=now() WHERE id=${p2}`);
	await finalize(c, m, origin, {
		followUps: [p1].map((personId) => ({ personId, assigneeIds: [] })),
		evaluation: null,
	});
	const history = ok(await read(c.owner, "listContactHistory", { personId: p2 }));
	const [kept] = ok(await read(c.owner, "readObligations", { personId: p2 })).items;
	assert.deepEqual(
		[history.lastConfirmedContactAt, kept?.id, kept?.state, kept?.contacted],
		["2026-10-02T15:00:00.000Z", present(o2, "obligation").id, "complete", true],
	);
	assert.deepEqual(await rows(sql`SELECT count(*)::int n FROM obligation WHERE meeting_id=${m}`), [{ n: 2 }]);
	const coverage = ok(await read(c.owner, "followUpCoverage", {}));
	assert.deepEqual(coverage.items.map((i) => i.person.id).sort(), [p1]);
	refused(await record(c.owner, { kind: "person", personId: p2 }, "attempted_no_contact"), "invalid_subject");
	refused(await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: p2 } }), "invalid_subject");
	const other = await church();
	const foreign = await person(other, "Foreign canary");
	refused(await record(c.owner, { kind: "person", personId: foreign }, "attempted_no_contact"), "invalid_subject");
	assert.deepEqual(await rows(sql`SELECT count(*)::int n FROM contact_outcome WHERE person_id=${foreign}`), [{ n: 0 }]);
});

test("INV-followups: retiring a Person names their open follow-ups, which stay on every Follow-ups read marked retired and can still be reassigned and closed", async () => {
	const c = await church();
	const keeper = await c.seated("member");
	await committed(c, keeper);
	const dana = await person(c, "Dana Retired");
	const call = ok(
		await write(c.owner, "createFollowUp", {
			requestKey: key(),
			input: { personId: dana, title: "Call Dana", assigneeIds: [keeper.id] },
		}),
	).task;
	const ctx = { session: c.owner.actor.session, selected: c.selected };
	const review = ok(await gatedTransaction(f.db, (tx) => peopleReader.getStatusWarnings(tx, ctx, { personId: dana })));
	assert.deepEqual(
		review.openDuties.map((d) => [d.id, d.title, d.followUp]),
		[[call.id, "Call Dana", true]],
	);
	ok(
		await gatedTransaction(f.db, (tx) =>
			peopleWriter.retirePerson(
				tx,
				ctx,
				{
					requestKey: key(),
					expectedRevision: review.revision,
					input: {
						personId: dana,
						reason: "Moved away",
						reviewRevision: review.reviewRevision,
						handoffs: review.openDuties.map((d) => ({
							kind: "needs_owner",
							dutyId: d.id,
							expectedRevision: d.revision,
						})),
					},
				},
				reminders,
			),
		),
	);
	const shown = (d: { taskId: string; person: { id: string; retired: boolean }; owners: unknown[] }) => [
		d.taskId,
		d.person.id,
		d.person.retired,
		d.owners.length,
	];
	const onPage = ok(await read(c.owner, "followUpCoverage", { coverage: "needs_owner" })).items.find(
		(i) => i.person.id === dana,
	);
	assert.deepEqual(
		[present(onPage, "coverage row").person.retired, present(onPage, "coverage row").duties.map(shown)],
		[true, [[call.id, dana, true, 0]]],
	);
	const onPerson = ok(await read(c.owner, "listFollowUpOwners", { personId: dana })).items;
	assert.deepEqual(onPerson.map(shown), [[call.id, dana, true, 0]]);
	const held = present(onPerson[0], "duty");
	const given = ok(
		await write(c.owner, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: held.revision,
			input: { taskId: call.id, assigneeIds: [keeper.id] },
		}),
	).task;
	assert.deepEqual(ok(await read(keeper, "listFollowUpOwners", { owner: keeper.id })).items.map(shown), [
		[call.id, dana, true, 1],
	]);
	ok(
		await taskWrite(c.owner, "complete", {
			requestKey: key(),
			expectedRevision: given.revision,
			input: { taskId: call.id },
		}),
	);
	assert.deepEqual(ok(await read(c.owner, "listFollowUpOwners", { personId: dana })).items, []);
	assert.equal(
		ok(await read(c.owner, "followUpCoverage", {})).items.some((i) => i.person.id === dana),
		false,
	);
});

test("AC:TARGET-TSK-012 AC:TARGET-PPL-022 AC:GAP-PPL-022 only a currently eligible account owns a follow-up; uncovered contacts are not urgent work", async () => {
	const c = await church();
	const casey = await person(c, "Casey", { stage: "prospect" });
	const none = ok(await read(c.owner, "followUpCoverage", { personId: casey }));
	assert.deepEqual(
		[none.items.map((i) => [i.coverage, i.duties]), none.uncovered, none.needsOwner],
		[[["uncovered", []]], 1, 0],
	);
	assert.equal(ok(await read(c.owner, "listContactHistory", { personId: casey })).total, 0);
	const ctx = { session: c.owner.actor.session, selected: c.selected };
	const current = (await one(sql`SELECT revision::text r FROM person WHERE id=${casey}`)).r;
	ok(
		await gatedTransaction(f.db, (tx) =>
			peopleWriter.changeStatus(
				tx,
				ctx,
				{
					requestKey: key(),
					expectedRevision: current,
					input: { personId: casey, stage: "following_up", reason: "Met at coffee", handoffs: [] },
				},
				reminders,
			),
		),
	);
	assert.deepEqual(await rows(sql`SELECT count(*)::int n FROM task WHERE person_id=${casey}`), [{ n: 0 }]);

	const eligible = await c.seated("member");
	await committed(c, eligible, "leader");
	const unlinked = await c.seated("admin");
	const shared = await c.seated("member");
	const sharedPerson = await person(c, "Shared inbox", { stage: "core_group" });
	await f.admin.execute(sql`UPDATE person SET email=${shared.email} WHERE id=${sharedPerson}`);
	const departed = await c.seated("member");
	await committed(c, departed);
	await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${departed.id} AND plant_id=${c.w.id}`);
	const create = (who: Seat, input: object) =>
		write(who, "createFollowUp", { requestKey: key(), input: { personId: casey, ...input } });
	for (const who of [unlinked, shared, departed])
		refused(await create(c.owner, { assigneeIds: [who.id] }), "owner_ineligible");
	refused(await create(c.member, {}), "unavailable");
	const manual = ok(await create(c.admin, { assigneeIds: [eligible.id] })).task;
	assert.deepEqual(
		[manual.title, manual.due, manual.overdue, manual.managed, manual.assignees[0]?.accountId],
		["Follow up with Casey", { kind: "undated" }, null, null, eligible.id],
	);
	assert.deepEqual(ok(await read(c.owner, "readObligations", { personId: casey })).items, []);
	assert.equal(ok(await read(c.owner, "listContactHistory", { personId: casey })).total, 0);
	const dated = ok(
		await create(c.owner, {
			personId: await person(c, "Dana"),
			assigneeIds: [eligible.id],
			due: { kind: "local_date", date: "2099-01-15" },
		}),
	).task;
	assert.deepEqual(
		await rows(sql`SELECT count(*)::int n FROM notice WHERE source_record_id=${dated.id} AND cancelled_at IS NULL`),
		[{ n: 2 }],
	);

	const demoted = await c.seated("member");
	const demotedPerson = await committed(c, demoted);
	refused(
		await write(c.owner, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: manual.revision,
			input: { taskId: manual.id, assigneeIds: [unlinked.id] },
		}),
		"owner_ineligible",
	);
	const moved = ok(
		await write(c.owner, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: manual.revision,
			input: { taskId: manual.id, assigneeIds: [demoted.id] },
		}),
	).task;
	assert.equal(moved.assignees[0]?.accountId, demoted.id);
	await f.admin.execute(sql`UPDATE person SET stage='prospect' WHERE id=${demotedPerson}`);
	const owners = ok(await read(c.member, "listFollowUpOwners", { personId: casey }));
	assert.deepEqual(
		[
			owners.items.map((d) => [d.taskId, d.owners.map((o) => [o.accountId, o.eligible, o.reason]), d.due, d.overdue]),
			owners.unassigned,
			owners.matched,
		],
		[[[manual.id, [[demoted.id, false, "not_committed"]], { kind: "undated" }, null]], 1, 1],
	);
	assert.deepEqual(await rows(sql`SELECT account_id FROM task_assignee WHERE task_id=${manual.id}`), [
		{ account_id: demoted.id },
	]);
	const covered = ok(await read(c.owner, "followUpCoverage", { personId: casey }));
	assert.deepEqual([covered.items[0]?.coverage, covered.needsOwner, covered.uncovered], ["needs_owner", 1, 0]);
	refused(await read(c.member, "followUpCoverage", {}), "unavailable");
	const back = ok(
		await write(c.owner, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: moved.revision,
			input: { taskId: manual.id, assigneeIds: [eligible.id] },
		}),
	).task;
	const tally = ok(await read(c.owner, "listFollowUpOwners", { owner: eligible.id }));
	assert.deepEqual([tally.matched, tally.owners.map((o) => [o.accountId, o.open])], [2, [[eligible.id, 2]]]);
	assert.equal(back.assignees[0]?.accountId, eligible.id);
});

test("INV-paging a follow-up page past the end answers with the last page in the same read", async () => {
	const c = await church();
	for (const name of ["Ada", "Bea", "Cy"]) await person(c, name, { stage: "prospect" });
	const past = ok(await read(c.owner, "followUpCoverage", { page: 9, limit: 2 }));
	assert.deepEqual([past.page, past.items.length, past.total, past.next], [2, 1, 3, null]);
	const empty = ok(await read(c.owner, "listFollowUpOwners", { page: 4, limit: 2 }));
	assert.deepEqual([empty.page, empty.items, empty.matched, empty.next], [1, [], 0, null]);
});

test("AC:TARGET-TSK-013 INV-statements handoff moves reviewed open follow-ups or nothing; reads cost one statement", async () => {
	const c = await church();
	const alex = await person(c, "Alex");
	const leaving = await c.seated("member");
	const leavingPerson = await committed(c, leaving);
	const recipient = await c.seated("member");
	const recipientPerson = await committed(c, recipient);
	const bystander = await c.seated("member");
	const insert = (status: string, n: number) =>
		f.admin
			.execute(sql`WITH ins AS (INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,person_id,completed_at)
			SELECT gen_random_uuid(),${c.w.id},'Call Alex '||g,'follow_up','medium',${status},now(),'undated',${alex},
				CASE WHEN ${status}='complete' THEN now() END FROM generate_series(1,${n}) g RETURNING id)
			INSERT INTO task_assignee(plant_id,task_id,account_id) SELECT ${c.w.id},id,${leaving.id} FROM ins`);
	await insert("not_started", 101);
	await insert("complete", 1);
	await insert("no_longer_needed", 1);
	await f.admin.execute(sql`UPDATE person SET stage='prospect' WHERE id=${leavingPerson}`);
	const plan = ok(await read(c.admin, "planHandoff", { fromAccountId: leaving.id }));
	assert.deepEqual(
		[plan.from.eligible, plan.from.protectedOwner, plan.total, plan.duties.length],
		[false, false, 101, 101],
	);
	assert.deepEqual(
		plan.recipients.map((r) => r.accountId),
		[recipient.id],
	);
	assert.equal(ok(await read(c.admin, "planHandoff", { fromAccountId: c.owner.id })).from.protectedOwner, true);
	refused(await read(c.admin, "planHandoff", { fromAccountId: (await church()).owner.id }), "unavailable");
	refused(await read(c.member, "planHandoff", { fromAccountId: leaving.id }), "unavailable");

	const items = plan.duties.map((d) => ({ taskId: d.taskId, expectedRevision: d.revision }));
	const handoff = (
		to: string,
		chunk: readonly { taskId: string; expectedRevision: string }[],
		requestKey = key(),
		from = leaving.id,
	) => write(c.admin, "executeHandoff", { requestKey, input: { fromAccountId: from, toAccountId: to, items: chunk } });
	const held = async () =>
		(await one(sql`SELECT count(*)::int n FROM task_assignee WHERE account_id=${leaving.id} AND plant_id=${c.w.id}`)).n;
	refused(await handoff(recipient.id, items), "invalid_input");
	refused(await handoff(bystander.id, items.slice(0, 100)), "handoff_target_ineligible");
	refused(await handoff(recipient.id, items.slice(0, 1), key(), c.owner.id), "protected_owner");
	const stale = items.slice(0, 100).map((i, n) => (n === 99 ? { ...i, expectedRevision: "7" } : i));
	refused(await handoff(recipient.id, stale), "conflict");
	assert.equal(await held(), 103);

	const first = key();
	const moved = ok(await handoff(recipient.id, items.slice(0, 100), first));
	assert.deepEqual(
		[moved.moved.length, moved.remaining.sort(), moved.remainingTotal],
		[
			100,
			items
				.slice(100)
				.map((i) => i.taskId)
				.sort(),
			1,
		],
	);
	assert.deepEqual(ok(await untouched(f.admin, () => handoff(recipient.id, items.slice(0, 100), first))), moved);
	await f.admin.execute(sql`UPDATE person SET stage='prospect' WHERE id=${recipientPerson}`);
	refused(await handoff(recipient.id, items.slice(100)), "handoff_target_ineligible");
	await f.admin.execute(sql`UPDATE person SET stage='core_group' WHERE id=${recipientPerson}`);
	const rest = ok(await handoff(recipient.id, items.slice(100)));
	assert.deepEqual([rest.moved.length, rest.remaining, rest.remainingTotal], [1, [], 0]);
	assert.deepEqual(
		await rows(
			sql`SELECT t.status FROM task t JOIN task_assignee a ON a.task_id=t.id WHERE a.account_id=${leaving.id} AND t.plant_id=${c.w.id} ORDER BY t.status`,
		),
		[{ status: "complete" }, { status: "no_longer_needed" }],
	);

	const departed = await c.seated("member");
	await committed(c, departed);
	await f.admin
		.execute(sql`WITH ins AS (INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,person_id)
		SELECT gen_random_uuid(),${c.w.id},'Visit Alex '||g,'follow_up','medium','not_started',now(),'undated',${alex}
		FROM generate_series(1,2) g RETURNING id)
		INSERT INTO task_assignee(plant_id,task_id,account_id) SELECT ${c.w.id},id,${departed.id} FROM ins`);
	await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${departed.id} AND plant_id=${c.w.id}`);
	const coverage = ok(await read(c.admin, "followUpCoverage", { personId: alex }));
	assert.deepEqual(
		coverage.formerOwners.map((o) => [o.accountId, o.open]),
		[[departed.id, 2]],
	);
	const waiting = ok(await read(c.admin, "listFollowUpOwners", { owner: "needs_owner", personId: alex })).items;
	assert.deepEqual(
		waiting.flatMap((d) => d.owners.map((o) => [o.accountId, o.eligible, o.reason])),
		[
			[departed.id, false, "no_seat"],
			[departed.id, false, "no_seat"],
		],
	);
	const gone = ok(await read(c.admin, "planHandoff", { fromAccountId: departed.id }));
	assert.deepEqual([gone.from.eligible, gone.total], [false, 2]);
	const out = ok(
		await handoff(
			recipient.id,
			gone.duties.map((d) => ({ taskId: d.taskId, expectedRevision: d.revision })),
			key(),
			departed.id,
		),
	);
	assert.deepEqual([out.moved.length, out.remainingTotal], [2, 0]);
	assert.deepEqual(ok(await read(c.admin, "followUpCoverage", { personId: alex })).formerOwners, []);

	const reads = async () => [
		(await counted(() => read(c.owner, "listFollowUpOwners", { limit: 100 }))).n,
		(await counted(() => read(c.owner, "followUpCoverage", { limit: 100 }))).n,
		(await counted(() => read(c.owner, "planHandoff", { fromAccountId: recipient.id }))).n,
		(await counted(() => read(c.owner, "readObligations", { limit: 100 }))).n,
		(await counted(() => read(c.owner, "listContactHistory", { personId: alex }))).n,
	];
	assert.deepEqual(await reads(), Array(5).fill(3));
});

test("AC:TARGET-PPL-007 INV-inactivity: a card warns after the church's inactivity days without activity; new activity clears it", async () => {
	const c = await church();
	await f.admin.execute(sql`UPDATE plant SET warning_days=7, alert_days=14 WHERE id=${c.w.id}`);
	const added = async (name: string, daysAgo: number) => {
		const id = randomUUID();
		await f.admin
			.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,pipeline_position,state,created_at)
			VALUES(${id},${c.w.id},${c.w.id},${name},'other','prospect','unknown','unknown',0,'live',now()-make_interval(days=>${daysAgo}))`);
		return id;
	};
	const people = {
		recent: await added("Recent", 1),
		quiet: await added("Quiet", 10),
		silent: await added("Silent", 20),
	};
	const levels = async () => {
		const pipeline = ok(
			await gatedTransaction(f.db, (tx) =>
				peopleReader.getPipelineData(tx, new PeopleReadContext(c.member.actor), listPeopleRequest.parse({})),
			),
		);
		const cards = pipeline.groups.flatMap((g) => g.cards);
		return Object.fromEntries(
			Object.entries(people).map(([name, id]) => [name, cards.find((k) => k.person.id === id)?.inactivity.level]),
		);
	};
	assert.deepEqual(await levels(), { recent: "none", quiet: "warning", silent: "alert" });
	ok(
		await record(c.owner, { kind: "person", personId: people.silent }, "contacted", {
			occurredAt: hours(new Date().toISOString(), -48),
		}),
	);
	const wrong = ok(
		await record(c.owner, { kind: "person", personId: people.quiet }, "contacted", {
			occurredAt: hours(new Date().toISOString(), -1),
		}),
	);
	ok(
		await write(c.owner, "correctOutcome", {
			requestKey: key(),
			expectedRevision: wrong.record.revision,
			input: { outcomeId: wrong.record.id, correction: { kind: "void" }, reason: "Wrong person" },
		}),
	);
	assert.deepEqual(await levels(), { recent: "none", quiet: "warning", silent: "none" });
});

test("AC:TARGET-PPL-007 INV-inactivity: the pipeline's warning levels and shown days follow the church's saved inactivity days", async () => {
	const c = await church();
	const quiet = async (name: string, daysAgo: number) => {
		const id = randomUUID();
		await f.admin
			.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,pipeline_position,state,created_at)
			VALUES(${id},${c.w.id},${c.w.id},${name},'other','attendee','unknown','unknown',0,'live',now()-make_interval(days=>${daysAgo}))`);
		return id;
	};
	const people = { ten: await quiet("Ten days", 10), twenty: await quiet("Twenty days", 20) };
	const board = async (warningDays: number, alertDays: number) => {
		await f.admin.execute(
			sql`UPDATE plant SET warning_days=${warningDays}, alert_days=${alertDays} WHERE id=${c.w.id}`,
		);
		const pipeline = ok(
			await gatedTransaction(f.db, (tx) =>
				peopleReader.getPipelineData(tx, new PeopleReadContext(c.owner.actor), listPeopleRequest.parse({})),
			),
		);
		const cards = pipeline.groups.flatMap((g) => g.cards);
		return {
			shown: pipeline.inactivity,
			ten: cards.find((k) => k.person.id === people.ten)?.inactivity.level,
			twenty: cards.find((k) => k.person.id === people.twenty)?.inactivity.level,
		};
	};
	assert.deepEqual(await board(7, 14), { shown: { warningDays: 7, alertDays: 14 }, ten: "warning", twenty: "alert" });
	assert.deepEqual(await board(12, 30), { shown: { warningDays: 12, alertDays: 30 }, ten: "none", twenty: "warning" });
	assert.deepEqual(await board(3, 9), { shown: { warningDays: 3, alertDays: 9 }, ten: "alert", twenty: "alert" });
});

async function assigned(c: Church, personId: string, title: string, assigneeId: string | null) {
	const id = randomUUID();
	await f.admin
		.execute(sql`INSERT INTO task(id,plant_id,title,category,priority,status,created_at,due_kind,person_id,creator_id)
		VALUES(${id},${c.w.id},${title},'follow_up','medium','not_started',now(),'undated',${personId},${c.owner.id})`);
	if (assigneeId)
		await f.admin.execute(
			sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${c.w.id},${id},${assigneeId})`,
		);
	return id;
}

test("AC:TARGET-TSK-012 AC:TARGET-TSK-013 one owner view: every read names a follow-up's assignee and why they cannot own it the same way", async () => {
	const c = await church();
	const pia = await person(c, "Pia Dalton");
	const eligible = await c.seated("member");
	await committed(c, eligible);
	const unlinked = await c.seated("member");
	const prospect = await c.seated("member");
	await person(c, "Prospect owner", { stage: "prospect", linked: prospect.id });
	const departed = await c.seated("member");
	await committed(c, departed);
	await f.admin.execute(sql`UPDATE seat SET ended_at=now() WHERE account_id=${departed.id} AND plant_id=${c.w.id}`);
	const expected = {
		[eligible.id]: [true, null],
		[unlinked.id]: [false, "no_person"],
		[prospect.id]: [false, "not_committed"],
		[departed.id]: [false, "no_seat"],
	};
	const taskOf = new Map<string, string>();
	for (const a of [eligible, unlinked, prospect, departed])
		taskOf.set(a.id, await assigned(c, pia, "Visit " + a.id.slice(0, 4), a.id));
	const shape = (o: { accountId: string; eligible: boolean; reason: unknown } | undefined) =>
		o && [o.accountId, o.eligible, o.reason];
	const owners = ok(await read(c.member, "listFollowUpOwners", { personId: pia })).items;
	const coverage = present(ok(await read(c.admin, "followUpCoverage", { personId: pia })).items[0], "coverage").duties;
	const list = ok(await gatedTransaction(f.db, (tx) => taskReader.list(tx, c.admin.actor, {}))).items;
	for (const [account, [ok_, reason]] of Object.entries(expected)) {
		const id = entry(taskOf, account);
		const views = [
			owners.find((d) => d.taskId === id)?.owners[0],
			coverage.find((d) => d.taskId === id)?.owners[0],
			list.find((t) => t.id === id)?.followUpOwners[0],
		];
		assert.deepEqual(
			views.map(shape),
			views.map(() => [account, ok_, reason]),
		);
		assert.deepEqual(new Set(views.map((v) => v?.displayName)).size, 1);
	}
	assert.equal(ok(await read(c.member, "listFollowUpOwners", { personId: pia, owner: "needs_owner" })).matched, 3);
	assert.deepEqual(
		ok(await read(c.admin, "followUpCoverage", { personId: pia })).items.map((r) => [r.coverage]),
		[["needs_owner"]],
	);
	const plan = ok(await read(c.admin, "planHandoff", { fromAccountId: unlinked.id }));
	assert.deepEqual(
		plan.duties.map((d) => d.owners.map(shape)),
		[[[unlinked.id, false, "no_person"]]],
	);
	assert.equal(list.find((t) => t.id === entry(taskOf, eligible.id))?.followUpOwners[0]?.eligible, true);
});

test("AC:TARGET-TSK-012 task assignment, create and edit refuse a follow-up owner who cannot own one", async () => {
	const c = await church();
	const quinn = await person(c, "Quinn Reed");
	const unlinked = await c.seated("member");
	const ready = await c.seated("member");
	await committed(c, ready);
	const task = await assigned(c, quinn, "Visit Quinn", null);
	const row = await one(sql`SELECT revision::text AS r FROM task WHERE id=${task}`);
	refused(
		await taskWrite(c.owner, "edit", {
			requestKey: key(),
			expectedRevision: row.r,
			input: { taskId: task, patch: { assigneeIds: [unlinked.id] } },
		}),
		"owner_ineligible",
	);
	refused(
		await taskWrite(c.owner, "create", {
			requestKey: key(),
			input: {
				title: "Call Quinn",
				category: "follow_up",
				relation: { kind: "person", id: quinn },
				assigneeIds: [unlinked.id],
			},
		}),
		"owner_ineligible",
	);
	ok(
		await taskWrite(c.owner, "create", {
			requestKey: key(),
			input: { title: "Order chairs", category: "general", assigneeIds: [unlinked.id] },
		}),
	);
	const edited = ok(
		await taskWrite(c.owner, "edit", {
			requestKey: key(),
			expectedRevision: row.r,
			input: { taskId: task, patch: { assigneeIds: [ready.id] } },
		}),
	).task;
	assert.deepEqual([edited.assignees[0]?.accountId, edited.followUpOwners[0]?.eligible], [ready.id, true]);
	const names = (r: { status: "ok"; value: { items: { accountId: string }[] } } | { status: "refused" }) =>
		ok(r).items.map((i) => i.accountId);
	const all = names(await gatedTransaction(f.db, (tx) => taskReader.eligibleAssignees(tx, c.owner.actor, {})));
	const eligibleOnly = names(
		await gatedTransaction(f.db, (tx) =>
			taskReader.eligibleAssignees(tx, c.owner.actor, { purpose: "committed_follow_up" }),
		),
	);
	assert.ok(all.includes(unlinked.id) && all.includes(ready.id));
	assert.deepEqual(eligibleOnly, [ready.id]);
});

test("AC:TARGET-MTG-022 AC:TARGET-MTG-021 one follow-up state: a done follow-up takes no outcome; one contact finishes the Person's other follow-ups", async () => {
	const c = await church();
	const rae = await person(c, "Rae Kim");
	const origin = { at: "2026-09-10T15:00:00Z", date: "2026-09-10", zone: "America/Chicago" };
	const a = await generated(c, rae, "Vision A", origin);
	const first = ok(
		await record(c.owner, onTask(a.obligation.task), "attempted_no_contact", { occurredAt: "2026-09-10T16:00:00Z" }),
	);
	assert.equal(first.task?.status, "not_started");
	const aTask = present(a.obligation.task, "task");
	const open = await one(sql`SELECT status, revision::text AS r FROM task WHERE id=${aTask.id}`);
	assert.equal(open.status, "not_started");
	const done = ok(
		await taskWrite(c.owner, "complete", {
			requestKey: key(),
			expectedRevision: open.r,
			input: { taskId: aTask.id },
		}),
	).task;
	const before = (await one(sql`SELECT count(*)::int AS n FROM contact_outcome WHERE person_id=${rae}`)).n;
	refused(
		await record(c.owner, onTask(done), "contacted", { occurredAt: "2026-09-11T15:00:00Z", completeTask: true }),
		"conflict",
	);
	refused(await record(c.owner, onTask(done), "no_longer_needed"), "conflict");
	assert.equal((await one(sql`SELECT count(*)::int AS n FROM contact_outcome WHERE person_id=${rae}`)).n, before);
	ok(await record(c.owner, { kind: "person", personId: rae }, "contacted", { occurredAt: "2026-09-11T15:00:00Z" }));

	const sol = await person(c, "Sol Ortiz");
	const v1 = await generated(c, sol, "Vision B", {
		at: "2026-09-12T15:00:00Z",
		date: "2026-09-12",
		zone: "America/Chicago",
	});
	const manual = ok(
		await write(c.owner, "createFollowUp", {
			requestKey: key(),
			input: { personId: sol, title: "Send Sol the packet" },
		}),
	).task;
	const finished = ok(
		await record(c.owner, onTask(v1.obligation.task), "contacted", {
			occurredAt: "2026-09-12T20:00:00Z",
			channel: "phone",
			notes: "Left a voicemail and texted.",
			completeTask: true,
		}),
	);
	assert.equal(finished.task?.status, "complete");
	assert.deepEqual(
		finished.record.alsoFinished.map((x) => [x.taskId, x.origin.kind]),
		[[manual.id, "added"]],
	);
	const statuses = await rows(sql`SELECT status FROM task WHERE person_id=${sol}`);
	assert.deepEqual(
		statuses.map((x) => x.status),
		["complete", "complete"],
	);
	assert.equal((await one(sql`SELECT count(*)::int AS n FROM contact_outcome WHERE person_id=${sol}`)).n, 1);
	const log = ok(await read(c.owner, "listContactHistory", { personId: sol }));
	assert.deepEqual(
		log.items.map((i) => [i.channel, i.notes, i.alsoFinished.length]),
		[["phone", "Left a voicemail and texted.", 1]],
	);
	const onManual = ok(await read(c.owner, "listContactHistory", { personId: sol, taskId: manual.id }));
	assert.deepEqual(
		onManual.items.map((i) => i.id),
		[finished.record.id],
	);
	const duty = ok(await read(c.owner, "readObligations", { personId: sol, asOf: "2026-09-20T00:00:00Z" })).items[0];
	assert.deepEqual(
		[duty?.state, duty?.completion?.outcomeId === finished.record.id, duty?.contacted, duty?.measurement?.success],
		["complete", true, true, true],
	);
	assert.equal(ok(await read(c.owner, "listFollowUpOwners", { personId: sol })).items.length, 0);
	const activity = ok(
		await gatedTransaction(f.db, (tx) =>
			peopleReader.getActivities(
				tx,
				new PeopleReadContext(c.owner.actor),
				activityRequest.parse({ personId: sol, kinds: ["follow_up"] }),
			),
		),
	);
	assert.deepEqual(
		activity.items.map((i) => (i.kind === "follow_up" ? [i.outcome, i.channel, i.notes] : [i.kind])),
		[["contacted", "phone", "Left a voicemail and texted."]],
	);
});

test("AC:TARGET-MTG-022 an outcome from a follow-up page opened before another person saved is refused and records nothing", async () => {
	const c = await church();
	await committed(c, c.owner);
	const lee = await person(c, "Lee Park");
	const origin = { at: "2026-09-14T15:00:00Z", date: "2026-09-14", zone: "America/Chicago" };
	const opened = present((await generated(c, lee, "Vision Stale", origin)).obligation.task, "task");
	const outcomes = async () =>
		rows(sql`SELECT outcome, notes, contact_channel AS channel FROM contact_outcome WHERE person_id=${lee}
			ORDER BY recorded_at, id`);
	const adminCall = (task: { id: string; revision: string }) =>
		record(c.admin, onTask(task), "contacted", {
			occurredAt: "2026-09-14T17:00:00Z",
			channel: "phone",
			notes: "Admin phoned from a stale page.",
			completeTask: true,
		});

	const assigned = ok(
		await write(c.owner, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: opened.revision,
			input: { taskId: opened.id, assigneeIds: [c.owner.id] },
		}),
	).task;
	assert.notEqual(assigned.revision, opened.revision);
	await refusedUntouched(() => adminCall(opened), "conflict");
	assert.deepEqual(await outcomes(), []);
	const retried = ok(await adminCall(assigned));
	assert.equal(retried.task?.status, "complete");
	assert.deepEqual(await outcomes(), [
		{ outcome: "contacted", notes: "Admin phoned from a stale page.", channel: "phone" },
	]);

	const kim = await person(c, "Kim Ross");
	const other = present((await generated(c, kim, "Vision Closed", origin)).obligation.task, "task");
	ok(
		await record(c.owner, onTask(other), "contacted", {
			occurredAt: "2026-09-14T16:00:00Z",
			channel: "text",
			notes: "Owner texted.",
			completeTask: true,
		}),
	);
	await refusedUntouched(() => adminCall(other), "conflict");
	assert.deepEqual(await rows(sql`SELECT outcome, notes FROM contact_outcome WHERE person_id=${kim}`), [
		{ outcome: "contacted", notes: "Owner texted." },
	]);
});

test("INV-statements an outcome locks its task and reads its Person in one statement, whatever it finishes", async () => {
	const c = await church();
	const lee = await person(c, "Lee Park");
	const origin = { at: "2026-09-14T15:00:00Z", date: "2026-09-14", zone: "America/Chicago" };
	const vision = await generated(c, lee, "Vision C", origin);
	const generatedTask = vision.obligation.task;
	const followUp = async (input: object) =>
		ok(await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: lee, ...input } })).task;
	const save = async (target: unknown, outcome: string, extra: object = {}) => {
		const { n, value } = await counted(async () =>
			ok(await record(c.owner, target, outcome, { occurredAt: "2026-09-14T18:00:00Z", ...extra })),
		);
		return { n, saved: value };
	};

	const plain = await save(onTask(generatedTask), "attempted_no_contact");
	assert.deepEqual(
		[plain.n, plain.saved.task?.status, plain.saved.lastConfirmedContactAt, plain.saved.record.meetingId],
		[5, "not_started", null, vision.meetingId],
	);
	const byPerson = await save({ kind: "person", personId: lee }, "contacted");
	assert.deepEqual(
		[byPerson.n, byPerson.saved.task, byPerson.saved.lastConfirmedContactAt],
		[5, null, "2026-09-14T18:00:00.000Z"],
	);
	const dropped = await save(onTask(await followUp({})), "no_longer_needed");
	assert.deepEqual([dropped.n, dropped.saved.task?.status], [5, "no_longer_needed"]);
	const other = await followUp({ title: "Send Lee the packet" });
	const finished = await save(onTask(plain.saved.task), "contacted", { completeTask: true });
	assert.deepEqual(
		[finished.n, finished.saved.task?.status, finished.saved.record.alsoFinished.map((x) => [x.taskId, x.origin.kind])],
		[5, "complete", [[other.id, "added"]]],
	);

	const holder = await c.seated("member");
	await committed(c, holder, "leader");
	const dated = await followUp({ assigneeIds: [holder.id], due: { kind: "local_date", date: "2099-01-15" } });
	const due = sql`SELECT count(*)::int n FROM notice WHERE source_record_id=${dated.id} AND cancelled_at IS NULL`;
	assert.deepEqual(await rows(due), [{ n: 2 }]);
	const completed = await save(onTask(dated), "attempted_no_contact", { completeTask: true });
	assert.deepEqual([completed.n, completed.saved.task?.status], [6, "complete"]);
	assert.deepEqual(await rows(due), [{ n: 0 }]);
});

test("INV-statements an owner change locks its follow-ups and reads the new owner in one statement", async () => {
	const c = await church();
	const rae = await person(c, "Rae Moss");
	const holder = await c.seated("member");
	await committed(c, holder);
	const recipient = await c.seated("member");
	await committed(c, recipient);
	const task = ok(await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: rae } })).task;
	const assign = (revision: string) =>
		counted(async () =>
			ok(
				await write(c.owner, "assignFollowUp", {
					requestKey: key(),
					expectedRevision: revision,
					input: { taskId: task.id, assigneeIds: [holder.id] },
				}),
			),
		);
	const joined = await assign(task.revision);
	const same = await assign(joined.value.task.revision);
	const handed = await counted(async () =>
		ok(
			await write(c.owner, "executeHandoff", {
				requestKey: key(),
				input: {
					fromAccountId: holder.id,
					toAccountId: recipient.id,
					items: [{ taskId: task.id, expectedRevision: joined.value.task.revision }],
				},
			}),
		),
	);
	assert.deepEqual(
		[
			joined.value.task.assignees.map((a: { accountId: string }) => a.accountId),
			same.value.outcome,
			handed.value.moved.map((m: { taskId: string }) => m.taskId),
			await rows(sql`SELECT account_id FROM task_assignee WHERE task_id=${task.id}`),
		],
		[[holder.id], "noop", [task.id], [{ account_id: recipient.id }]],
	);
	assert.deepEqual([joined.n, same.n, handed.n], [5, 5, 5]);
});

test("AC:TARGET-MTG-022 a Member's contact finishes only the follow-ups they hold", async () => {
	const c = await church();
	const me = c.member;
	await committed(c, me);
	const other = await c.seated("member");
	await committed(c, other);
	const tia = await person(c, "Tia Marsh");
	const mine = await assigned(c, tia, "Call Tia", me.id);
	const mine2 = await assigned(c, tia, "Text Tia", me.id);
	const theirs = await assigned(c, tia, "Visit Tia", other.id);
	const r = await one(sql`SELECT revision::text AS r FROM task WHERE id=${mine}`);
	const saved = ok(
		await record(me, { kind: "task", taskId: mine, expectedRevision: r.r }, "contacted", {
			occurredAt: "2026-09-12T20:00:00Z",
			completeTask: true,
		}),
	);
	assert.deepEqual(
		saved.record.alsoFinished.map((x) => x.taskId),
		[mine2],
	);
	assert.deepEqual(
		(await rows(sql`SELECT id, status FROM task WHERE person_id=${tia}`))
			.map((t) => [t.id === theirs ? "theirs" : "mine", t.status])
			.sort(),
		[
			["mine", "complete"],
			["mine", "complete"],
			["theirs", "not_started"],
		],
	);
	const left = ok(await read(me, "listFollowUpOwners", { personId: tia })).items;
	const recorder = await one(sql`SELECT display_name FROM seat_identity(${me.id}::uuid)`);
	assert.deepEqual(
		left.map((d) => [d.taskId === theirs, d.contacted?.by ?? "none"]),
		[[true, recorder.display_name]],
	);
	const corrected = ok(
		await write(c.owner, "correctOutcome", {
			requestKey: key(),
			expectedRevision: saved.record.revision,
			input: {
				outcomeId: saved.record.id,
				correction: {
					kind: "replace",
					outcome: "contacted",
					occurredAt: "2026-09-12T20:05:00Z",
					notes: "Spoke briefly",
				},
				reason: "Wrong time",
			},
		}),
	);
	assert.deepEqual(
		corrected.record.alsoFinished.map((x) => x.taskId),
		[mine2],
	);
});

async function sharedBy(c: Church, personId: string, title: string, ids: readonly string[]) {
	const id = await assigned(c, personId, title, ids[0] ?? null);
	for (const account of ids.slice(1))
		await f.admin.execute(
			sql`INSERT INTO task_assignee(plant_id,task_id,account_id) VALUES(${c.w.id},${id},${account})`,
		);
	return id;
}

test("AC:TARGET-TSK-012 a follow-up is owned while one owner is eligible, and counts once under each", async () => {
	const c = await church();
	const pia = await person(c, "Pia Hart");
	const ready = await c.seated("member");
	await committed(c, ready);
	const second = await c.seated("member");
	await committed(c, second);
	const stuck = await c.seated("member");
	const pair = await sharedBy(c, pia, "Visit Pia", [ready.id, second.id]);
	const mixed = await sharedBy(c, pia, "Call Pia", [ready.id, stuck.id]);
	const only = await sharedBy(c, pia, "Text Pia", [stuck.id]);
	const owners = ok(await read(c.admin, "listFollowUpOwners", { personId: pia }));
	const byTask = (id: string) =>
		present(
			owners.items.find((d) => d.taskId === id),
			"duty " + id,
		);
	assert.deepEqual(
		byTask(pair).owners.map((o) => [o.eligible]),
		[[true], [true]],
	);
	assert.deepEqual(
		byTask(mixed)
			.owners.map((o) => o.eligible)
			.sort(),
		[false, true],
	);
	assert.deepEqual(
		owners.owners.map((o) => [o.accountId, o.open]).sort(),
		[
			[ready.id, 2],
			[second.id, 1],
		].sort(),
	);
	assert.equal(owners.unassigned, 1);
	assert.equal(owners.matched, 3, "matched counts each follow-up once");
	assert.deepEqual(
		ok(await read(c.admin, "listFollowUpOwners", { personId: pia, owner: ready.id }))
			.items.map((d) => d.taskId)
			.sort(),
		[pair, mixed].sort(),
	);
	const coverage = ok(await read(c.admin, "followUpCoverage", { personId: pia }));
	assert.equal(coverage.needsOwner, 1);
	assert.equal(coverage.items[0]?.coverage, "needs_owner");
	assert.deepEqual(
		coverage.formerOwners.map((o) => [o.accountId, o.open]),
		[[stuck.id, 2]],
	);
	assert.equal(ok(await read(c.admin, "planHandoff", { fromAccountId: stuck.id })).total, 2);
	assert.deepEqual(
		byTask(only).owners.map((o) => [o.accountId, o.eligible]),
		[[stuck.id, false]],
	);
});

test("AC:TARGET-TSK-012 assigning a list refuses the whole write when one account cannot own", async () => {
	const c = await church();
	const pia = await person(c, "Pia Hart");
	const ready = await c.seated("member");
	await committed(c, ready);
	const stuck = await c.seated("member");
	const id = await sharedBy(c, pia, "Visit Pia", []);
	const r = await one(sql`SELECT revision::text AS r FROM task WHERE id=${id}`);
	const held = () => rows(sql`SELECT account_id FROM task_assignee WHERE task_id=${id}`);
	const error = refused(
		await write(c.admin, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: r.r,
			input: { taskId: id, assigneeIds: [ready.id, stuck.id] },
		}),
		"owner_ineligible",
	);
	assert.equal(error.details.accountId, stuck.id);
	assert.deepEqual(await held(), []);
	const two = await c.seated("member");
	await committed(c, two);
	const done = ok(
		await write(c.admin, "assignFollowUp", {
			requestKey: key(),
			expectedRevision: r.r,
			input: { taskId: id, assigneeIds: [ready.id, two.id] },
		}),
	).task;
	assert.equal(done.assignees.length, 2);
	refused(
		await write(c.admin, "createFollowUp", {
			requestKey: key(),
			input: { personId: pia, assigneeIds: [ready.id, stuck.id] },
		}),
		"owner_ineligible",
	);
});

test("AC:TARGET-TSK-013 a handoff swaps only the leaving owner, and a contact finishes only the follow-ups the Member holds", async () => {
	const c = await church();
	const pia = await person(c, "Pia Hart");
	const leaving = await c.seated("member");
	const leavingPerson = await committed(c, leaving);
	const keeper = await c.seated("member");
	await committed(c, keeper);
	const recipient = await c.seated("member");
	await committed(c, recipient);
	const alone = await sharedBy(c, pia, "Visit Pia", [leaving.id]);
	const withKeeper = await sharedBy(c, pia, "Call Pia", [leaving.id, keeper.id]);
	const alreadyThere = await sharedBy(c, pia, "Text Pia", [leaving.id, recipient.id]);
	await f.admin.execute(sql`UPDATE person SET stage='prospect' WHERE id=${leavingPerson}`);
	const plan = ok(await read(c.admin, "planHandoff", { fromAccountId: leaving.id }));
	assert.equal(plan.total, 3);
	ok(
		await write(c.admin, "executeHandoff", {
			requestKey: key(),
			input: {
				fromAccountId: leaving.id,
				toAccountId: recipient.id,
				items: plan.duties.map((d) => ({ taskId: d.taskId, expectedRevision: d.revision })),
			},
		}),
	);
	const held = async (id: string) =>
		(await rows(sql`SELECT account_id FROM task_assignee WHERE task_id=${id}`)).map((r) => r.account_id).sort();
	assert.deepEqual(await held(alone), [recipient.id]);
	assert.deepEqual(await held(withKeeper), [keeper.id, recipient.id].sort());
	assert.deepEqual(await held(alreadyThere), [recipient.id]);
	const tia = await person(c, "Tia Marsh");
	const mine = await sharedBy(c, tia, "Call Tia", [recipient.id, keeper.id]);
	const theirs = await sharedBy(c, tia, "Visit Tia", [keeper.id]);
	const r = await one(sql`SELECT revision::text AS r FROM task WHERE id=${mine}`);
	ok(
		await record(
			{ ...recipient, actor: await f.actor(recipient.session) },
			{ kind: "task", taskId: mine, expectedRevision: r.r },
			"contacted",
			{ occurredAt: "2026-09-12T20:00:00Z", completeTask: true },
		),
	);
	assert.deepEqual(
		(await rows(sql`SELECT id, status FROM task WHERE id IN (${mine},${theirs}) ORDER BY title`)).map((t) => t.status),
		["complete", "not_started"],
	);
});

async function finalizeMeeting(who: Seat, meetingId: string, attendeeIds: string[], extra: object = {}) {
	await f.admin.execute(sql`UPDATE meeting SET status='in_progress' WHERE id=${meetingId}`);
	const request = { requestKey: key(), expectedRevision: "1", input: { meetingId, attendeeIds, ...extra } };
	const run = () =>
		withMeetingsWrite(f.db, who.actor, (tx, ctx) =>
			createAttendanceWriter({ reminders }).finalizeAttendance(tx, ctx, request),
		);
	const first = ok(await run());
	assert.deepEqual(ok(await run()).receiptId, first.receiptId, "the same intent again adds no work");
	return first;
}
test("AC:ROLE43-008 changing and removing a lead title leaves the seat, the login, the task and the private check-ins with their holder and stops no meeting work", async () => {
	const c = await church();
	const lead = c.admin;
	const alex = await committed(c, lead, "leader");
	const other = await committed(c, c.member, "leader");
	const guest = await person(c, "Grace Guest");
	const { team } = ok(
		await withTeamsWrite(f.db, c.owner.actor, (tx, ctx) =>
			teamsWriter.create(tx, ctx, { requestKey: key(), input: { name: "Plant leadership", description: null } }),
		),
	);
	const role = ok(
		await withTeamsWrite(f.db, c.owner.actor, (tx, ctx) =>
			teamsWriter.createRole(tx, ctx, {
				requestKey: key(),
				input: { teamId: team.id, name: "Lead planter", leadership: true },
			}),
		),
	).role;
	const titles = async () => [
		(await one(sql`SELECT leader_person_id AS id FROM team WHERE id=${team.id}`)).id,
		(await one(sql`SELECT name FROM team_role WHERE id=${role.id}`)).name,
	];
	const onTitle = async (operation: "assignRole" | "editRole" | "removeRole" | "appointLeader", input: object) => {
		const team_ = operation === "appointLeader" || operation === "assignRole";
		const { r } = await one(
			team_
				? sql`SELECT revision::text AS r FROM team WHERE id=${team.id}`
				: sql`SELECT revision::text AS r FROM team_role WHERE id=${role.id}`,
		);
		const { value, added } = await recorded(f.admin, () =>
			withTeamsWrite(
				f.db,
				c.owner.actor,
				(tx, ctx) =>
					teamsWriter[operation](tx, ctx, {
						requestKey: key(),
						expectedRevision: r,
						input: {
							...(operation === "appointLeader" ? { teamId: team.id } : { roleId: role.id }),
							...(operation === "assignRole" ? { teamId: team.id } : {}),
							...input,
						},
					}) as Promise<TeamsReply<unknown>>,
			),
		);
		ok(value);
		assert.deepEqual(added, { audits: ["teams.changed"], jobs: [], notices: 0, mail: 0 }, operation);
		return titles();
	};
	assert.deepEqual(await onTitle("assignRole", { personId: alex }), [alex, "Lead planter"]);
	await f.admin.execute(
		sql`UPDATE account SET personal_timezone='America/Chicago' WHERE id IN (${lead.id},${c.owner.id})`,
	);
	const care = createPrivateCare();
	const answers = { spiritual: "strained", family: "steady", financial: "steady", pace: "steady" };
	ok(
		await care.save(f.db, lead.actor, {
			requestKey: key(),
			expectedRevision: "0",
			input: { answers, note: "Mine." },
		}),
	);
	const origin = { at: "2026-10-01T23:00:00Z", date: "2026-10-01", zone: "America/Chicago" };
	const vision = await meeting(c, "Vision", origin);
	const obligations = {
		followUps: [{ personId: guest, assigneeIds: [lead.id] }],
		evaluation: { assigneeIds: [lead.id] },
	};
	await finalize(c, vision, origin, obligations);
	const held = async () => ({
		seat: await rows(
			sql`SELECT id,role,revision::text,ended_at FROM seat WHERE account_id=${lead.id} AND plant_id=${c.w.id}`,
		),
		login: await rows(sql`SELECT id FROM auth_session WHERE user_id=${lead.user}`),
		account: await rows(sql`SELECT registration_state,revision::text FROM account WHERE id=${lead.id}`),
		tasks: await rows(sql`SELECT t.id,t.title,t.status,t.revision::text,ta.account_id FROM task t
			JOIN task_assignee ta ON ta.task_id=t.id WHERE t.plant_id=${c.w.id} ORDER BY t.id,ta.account_id`),
		weeks: await rows(sql`SELECT to_jsonb(w) AS week,to_jsonb(r) AS revision FROM private_week w
			JOIN private_week_revision r ON r.week_id=w.id WHERE w.plant_id=${c.w.id}`),
		mine: ok(await care.readCurrent(f.db, (await f.actor(lead.session)) as never, {})).week,
	});
	const start = await held();
	assert.deepEqual(
		start.seat.map((x) => x.role),
		["admin"],
	);
	assert.deepEqual([start.tasks.length, start.weeks.length, start.mine.answer?.note], [2, 1, "Mine."]);

	assert.deepEqual(await onTitle("editRole", { name: "Site lead" }), [alex, "Site lead"]);
	assert.deepEqual(await held(), start, "another title");
	assert.deepEqual(await onTitle("removeRole", { personId: alex }), [null, "Site lead"]);
	assert.deepEqual(await held(), start, "no lead title");
	assert.deepEqual(await onTitle("appointLeader", { personId: other }), [other, "Site lead"]);
	assert.deepEqual(await held(), start, "another lead");
	const own = await f.actor(lead.session);
	assert.equal("kind" in own.actor.context && own.actor.context.kind === "seat" && own.actor.context.role, "admin");
	assert.equal(ok(await care.readCurrent(f.db, c.owner.actor, {})).week.answer, null);

	const [followUp] = ok(await read(c.owner, "readObligations", { meetingId: vision })).items.filter(
		(o) => o.person?.id === guest,
	);
	const contacted = ok(
		await record(lead, onTask(present(followUp, "follow-up").task), "contacted", {
			occurredAt: "2026-10-02T15:00:00Z",
		}),
	);
	const corrected = ok(
		await write(lead, "correctOutcome", {
			requestKey: key(),
			expectedRevision: contacted.record.revision,
			input: {
				outcomeId: contacted.record.id,
				correction: { kind: "replace", outcome: "attempted_no_contact", occurredAt: "2026-10-02T15:00:00Z" },
				reason: "No answer",
			},
		}),
	);
	assert.equal(accountOf(corrected.record.actor), lead.id);
	const next = await meeting(c, "Next Vision", origin);
	await finalizeMeeting(c.owner, next, [], { evaluationAssigneeIds: [lead.id] });
	assert.deepEqual(
		ok(await read(c.owner, "readObligations", { meetingId: next })).items.map((o) => [
			o.kind,
			o.state,
			o.owners.map((w) => w.accountId),
		]),
		[["meeting_evaluation", "open", [lead.id]]],
		"meeting work is still generated",
	);
	assert.deepEqual((await held()).weeks, start.weeks);
	assert.deepEqual((await held()).seat, start.seat);
});

test("AC:ROLE43-015 a finalized Vision Meeting with no lead title and nobody to own the work keeps its evaluation and follow-ups, shown as Needs owner", async () => {
	const c = await church();
	const guest = await person(c, "Grace Guest");
	assert.equal((await one(sql`SELECT count(*)::int n FROM team WHERE plant_id=${c.w.id}`)).n, 0);
	const origin = { at: "2026-10-01T23:00:00Z", date: "2026-10-01", zone: "America/Chicago" };
	const empty = await meeting(c, "Empty Vision", origin);
	const full = await meeting(c, "Full Vision", origin);
	for (const [id, attendees, kinds] of [
		[empty, [], ["meeting_evaluation"]],
		[full, [guest], ["first_vision_follow_up", "meeting_evaluation"]],
	] as const) {
		const { value: done, added } = await recorded(f.admin, () => finalizeMeeting(c.admin, id, [...attendees]));
		const work = attendees.length ? ["people.stage_changed", "tasks.changed", "tasks.changed"] : ["tasks.changed"];
		assert.deepEqual(added, { audits: ["meetings.finalized", ...work], jobs: [], notices: 0, mail: 0 });
		assert.deepEqual(
			done.work.map((x) => [x.kind, x.outcome, x.assigneeIds, x.needsOwner]).sort(),
			kinds.map((kind) => [kind, "created", [], true]),
		);
	}
	for (const [id, kinds] of [
		[empty, ["meeting_evaluation"]],
		[full, ["first_vision_follow_up", "meeting_evaluation"]],
	] as const) {
		const items = ok(await read(c.admin, "readObligations", { meetingId: id })).items;
		assert.deepEqual(items.map((o) => o.kind).sort(), [...kinds]);
		for (const o of items) {
			assert.deepEqual([o.owners, o.state, o.waiver], [[], "open", null]);
			const listed = ok(
				await gatedTransaction(f.db, (tx) => taskReader.get(tx, c.admin.actor, { taskId: present(o.task, "task").id })),
			);
			assert.ok(listed.status === "available");
			assert.deepEqual([listed.task.assignees, listed.task.status, listed.task.deleted], [[], "not_started", false]);
			assert.equal(ownerLabel(listed.task.assignees[0] ?? null), "Needs owner");
		}
	}
	const stored =
		await rows(sql`SELECT t.meeting_id,t.category,t.status,o.kind FROM task t JOIN obligation o ON o.id=t.obligation_id
		WHERE t.plant_id=${c.w.id} AND t.deleted_at IS NULL`);
	assert.equal(stored.length, 3, "one evaluation each and one follow-up, however often it is finalized");
	assert.equal((await one(sql`SELECT count(*)::int n FROM obligation WHERE plant_id=${c.w.id}`)).n, 3);
	const coverage = ok(await read(c.admin, "followUpCoverage", { personId: guest }));
	assert.equal(coverage.needsOwner, 1);
});

test("AC:TARGET-MTG-022 a late entry keeps its real date, an attempt, a task and an opened email are no contact, and a voided contact reveals the one before it", async (t) => {
	await pinned(t, "2026-10-13T16:00:00Z", async (c, clock) => {
		await f.admin.execute(sql`UPDATE plant SET warning_days=7, alert_days=14 WHERE id=${c.w.id}`);
		const quiet = async (name: string) => {
			const id = randomUUID();
			await f.admin
				.execute(sql`INSERT INTO person(id,tenant_id,plant_id,display_name,source,stage,adult_classification,commitment_state,pipeline_position,state,created_at)
				VALUES(${id},${c.w.id},${c.w.id},${name},'other','prospect','unknown','unknown',0,'live','2026-08-20T15:00:00Z')`);
			return id;
		};
		const [alex, late, recent, wrongly] = [
			await quiet("Alex"),
			await quiet("Late entry"),
			await quiet("Recent"),
			await quiet("Wrong person"),
		];
		const say = (personId: string, outcome: string, occurredAt: string) =>
			recorded(f.admin, () => record(c.owner, { kind: "person", personId }, outcome, { occurredAt }));
		const levels = async () => {
			const pipeline = ok(
				await gatedTransaction(f.db, (tx) =>
					peopleReader.getPipelineData(tx, new PeopleReadContext(c.member.actor), listPeopleRequest.parse({})),
				),
			);
			const cards = pipeline.groups.flatMap((g) => g.cards);
			return Object.fromEntries(
				Object.entries({ late, recent, wrongly }).map(([name, id]) => [
					name,
					cards.find((k) => k.person.id === id)?.inactivity.level,
				]),
			);
		};
		const last = async () => (await contactHistory(c.member, alex)).lastConfirmedContactAt;
		assert.equal(await last(), null);

		clock("2026-10-09T16:00:00Z");
		const first = await say(alex, "contacted", "2026-09-01T15:00:00Z");
		assert.deepEqual(first.added, only("followup.recorded"));
		const { record: entered } = ok(first.value);
		assert.deepEqual(
			[entered.occurredAt, entered.recordedAt, entered.contact],
			["2026-09-01T15:00:00.000Z", "2026-10-09T16:00:00.000Z", true],
		);
		ok((await say(late, "contacted", "2026-09-01T15:00:00Z")).value);
		ok((await say(recent, "contacted", "2026-10-08T15:00:00Z")).value);
		for (const occurredAt of ["2026-10-09T16:02:00.001Z", "2026-10-10T15:00:00Z"])
			await refusedUntouched(
				() => record(c.owner, { kind: "person", personId: alex }, "contacted", { occurredAt }),
				"future_occurrence",
			);

		clock("2026-10-10T16:00:00Z");
		assert.deepEqual(
			(await say(alex, "attempted_no_contact", "2026-10-10T15:00:00Z")).added,
			only("followup.recorded"),
		);
		assert.equal(await last(), "2026-09-01T15:00:00.000Z");
		clock("2026-10-11T16:00:00Z");
		const { task } = ok(
			await write(c.owner, "createFollowUp", { requestKey: key(), input: { personId: alex, title: "Mail packet" } }),
		);
		const administered = await recorded(f.admin, () =>
			record(c.owner, onTask(task), "administrative_completion", {
				occurredAt: "2026-10-11T15:00:00Z",
				completeTask: true,
			}),
		);
		assert.deepEqual(administered.added, only("followup.recorded", "tasks.completed"));
		assert.equal(ok(administered.value).task?.status, "complete");
		assert.equal(await last(), "2026-09-01T15:00:00.000Z");

		clock("2026-10-12T16:00:00Z");
		const wrong = ok((await say(alex, "contacted", "2026-10-12T15:00:00Z")).value).record;
		const other = ok((await say(wrongly, "contacted", "2026-10-12T15:00:00Z")).value).record;
		assert.equal(await last(), "2026-10-12T15:00:00.000Z");
		assert.deepEqual(await levels(), { late: "alert", recent: "none", wrongly: "none" });
		clock("2026-10-13T15:00:00Z");
		const voiding = (outcome: typeof wrong) => ({
			requestKey: key(),
			expectedRevision: outcome.revision,
			input: { outcomeId: outcome.id, correction: { kind: "void" }, reason: "Entered on the wrong person" },
		});
		const request = voiding(wrong);
		const material = async () => (await one(sql`SELECT material_revision::int n FROM plant WHERE id=${c.w.id}`)).n;
		const stale = integerOf(await material());
		const voided = await recorded(f.admin, () => write(c.owner, "correctOutcome", request));
		assert.deepEqual(voided.added, only("followup.corrected"));
		assert.equal(await material(), stale + 1);
		assert.deepEqual(await untouched(f.admin, () => write(c.owner, "correctOutcome", request)), voided.value);
		ok(await write(c.owner, "correctOutcome", voiding(other)));
		assert.deepEqual(await levels(), { late: "alert", recent: "none", wrongly: "alert" });

		for (const id of [alex, late, wrongly]) await emailed(c, id, "2026-10-13T15:30:00Z");
		clock("2026-10-13T16:00:00Z");
		assert.deepEqual(
			await levels(),
			{ late: "alert", recent: "none", wrongly: "alert" },
			"with only Alex's September 1 contact and an opened email, Late entry is not fresh within 14 days",
		);
		const history = await contactHistory(c.member, alex);
		assert.equal(history.lastConfirmedContactAt, "2026-09-01T15:00:00.000Z");
		assert.deepEqual(
			history.items.map((i) => [i.outcome, i.occurredAt, i.state, i.contact, i.recordedAt, i.voided?.reason ?? null]),
			[
				[
					"contacted",
					"2026-10-12T15:00:00.000Z",
					"voided",
					false,
					"2026-10-12T16:00:00.000Z",
					"Entered on the wrong person",
				],
				["administrative_completion", "2026-10-11T15:00:00.000Z", "effective", false, "2026-10-11T16:00:00.000Z", null],
				["attempted_no_contact", "2026-10-10T15:00:00.000Z", "effective", false, "2026-10-10T16:00:00.000Z", null],
				["contacted", "2026-09-01T15:00:00.000Z", "effective", true, "2026-10-09T16:00:00.000Z", null],
			],
		);
		assert.equal(
			ok(await readAs(f.db, c.admin.actor, "listForPerson", { personId: alex })).lastConfirmedContactAt,
			"2026-09-01T15:00:00.000Z",
		);
		for (const from of [wrongly]) assert.equal((await contactHistory(c.member, from)).lastConfirmedContactAt, null);
	});
});

test("AC:TARGET-COM-011 each typed outcome keeps its own label and only a contacted one, as last corrected, dates the contact log", async (t) => {
	await pinned(t, "2026-10-13T16:00:00Z", async (c) => {
		const occurredAt = "2026-10-12T16:00:00Z";
		const outcomes = ["administrative_completion", "attempted_no_contact", "contacted", "no_longer_needed"] as const;
		const people: string[] = [];
		const saved: { task: { id: string } | null; record: { id: string; revision: string; taskId: string | null } }[] =
			[];
		for (const outcome of outcomes) {
			const id = await person(c, outcome);
			const { task } = ok(await write(c.admin, "createFollowUp", { requestKey: key(), input: { personId: id } }));
			const { value, added } = await recorded(f.admin, () =>
				record(c.admin, onTask(task), outcome, { occurredAt, completeTask: outcome !== "no_longer_needed" }),
			);
			assert.deepEqual(
				added,
				only("followup.recorded", outcome === "no_longer_needed" ? "tasks.waived" : "tasks.completed"),
				outcome,
			);
			people.push(id);
			saved.push(ok(value));
			await emailed(c, id, "2026-10-13T15:00:00Z");
		}
		const times = async () =>
			Promise.all(people.map(async (id) => (await contactHistory(c.member, id)).lastConfirmedContactAt));
		const mailed = async () =>
			Promise.all(
				people.map(
					async (id) => ok(await readAs(f.db, c.admin.actor, "listForPerson", { personId: id })).lastConfirmedContactAt,
				),
			);
		const contact = "2026-10-12T16:00:00.000Z";
		assert.deepEqual(await times(), [null, null, contact, null]);
		assert.deepEqual(await mailed(), [null, null, contact, null]);
		assert.deepEqual(
			(await Promise.all(people.map((id) => contactHistory(c.member, id)))).map(({ items }) =>
				items.map((i) => [i.outcome, i.contact, i.occurredAt, i.taskId]),
			),
			outcomes.map((outcome, n) => [[outcome, outcome === "contacted", contact, present(saved[n]?.task, "task").id]]),
		);
		assert.deepEqual(
			(await Promise.all(people.map((id) => followUps(c, id)))).map((items) =>
				items.map((i) => (i.kind === "follow_up" ? i.outcome : i.kind)),
			),
			outcomes.map((o) => [o]),
		);
		const correct = (outcome: { id: string; revision: string }, correction: object) =>
			recorded(f.admin, () =>
				write(c.admin, "correctOutcome", {
					requestKey: key(),
					expectedRevision: outcome.revision,
					input: { outcomeId: outcome.id, correction, reason: "Checked the calendar" },
				}),
			);
		const contacted = present(saved[2], "contacted").record;
		const moved = await correct(contacted, {
			kind: "replace",
			outcome: "contacted",
			occurredAt: "2026-10-05T16:00:00Z",
		});
		assert.deepEqual(moved.added, only("followup.corrected", "followup.corrected"));
		assert.deepEqual(await times(), [null, null, "2026-10-05T16:00:00.000Z", null]);
		const upgraded = await correct(present(saved[1], "attempt").record, {
			kind: "replace",
			outcome: "contacted",
			occurredAt: "2026-10-12T17:00:00Z",
		});
		ok(upgraded.value);
		assert.deepEqual(await times(), [null, "2026-10-12T17:00:00.000Z", "2026-10-05T16:00:00.000Z", null]);
		const removed = await correct(ok(moved.value).record, { kind: "void" });
		assert.deepEqual(removed.added, only("followup.corrected"));
		const expected = [null, "2026-10-12T17:00:00.000Z", null, null];
		assert.deepEqual([await times(), await mailed()], [expected, expected]);
		assert.deepEqual(
			(await contactHistory(c.member, present(people[2], "person"))).items.map((i) => [
				i.outcome,
				i.occurredAt,
				i.state,
				i.taskId,
			]),
			[
				["contacted", contact, "corrected", contacted.taskId],
				["contacted", "2026-10-05T16:00:00.000Z", "voided", contacted.taskId],
			],
		);
		assert.deepEqual(await rows(sql`SELECT status FROM task WHERE id=${contacted.taskId}`), [{ status: "complete" }]);
	});
});

test("AC:TARGET-TSK-004 AC:TARGET-TSK-011 a waived follow-up earns no credit and no reminder and never returns through an edit, a deletion, a reconcile or a bulk completion; only an explicit reopen opens it", async () => {
	const c = await church();
	const holder = await c.seated("member");
	await committed(c, holder, "leader");
	const [alex, bea, cy, dee] = [
		await person(c, "Alex"),
		await person(c, "Bea"),
		await person(c, "Cy"),
		await person(c, "Dee"),
	];
	const origin = { at: "2099-01-10T23:00:00Z", date: "2099-01-10", zone: "America/Chicago" };
	const v = await meeting(c, "Vision", origin);
	await finalizeMeeting(c.admin, v, [alex, bea, cy], { followUpAssigneeIds: [holder.id] });
	const asOf = "2099-02-01T00:00:00Z";
	const duties = async () => {
		const items = ok(await read(c.admin, "readObligations", { meetingId: v, asOf })).items;
		return new Map(items.map((o) => [o.person?.id ?? "evaluation", o]));
	};
	const duty = async (personId: string) => entry(await duties(), personId);
	const taskOf = async (personId: string) => present((await duty(personId)).task, "task");
	const open = async () => ok(await read(c.admin, "listFollowUpOwners", { owner: holder.id })).matched;
	const bell = async (personId: string) => liveNotices((await taskOf(personId)).id);
	const on = async (op: "waive" | "edit" | "delete" | "reopen" | "complete", personId: string, input: object = {}) => {
		const task = await taskOf(personId);
		const { value, added } = await recorded(f.admin, () =>
			taskWrite(c.admin, op, {
				requestKey: key(),
				expectedRevision: task.revision,
				input: { taskId: task.id, ...input },
			}),
		);
		ok(value);
		return added;
	};
	assert.deepEqual([await open(), await bell(alex), await bell(bea), await bell(cy)], [3, 2, 2, 2]);
	const task = await taskOf(alex);
	const request = { requestKey: key(), expectedRevision: task.revision, input: { taskId: task.id, reason: "Moved" } };
	const stored = await taskOf(alex);
	const refusedRequest = { ...request, requestKey: key() };
	for (const who of [c.member, (await church()).owner])
		await refusedUntouched(() => taskWrite(who, "waive", refusedRequest));
	const waived = await recorded(f.admin, () => taskWrite(c.admin, "waive", request));
	ok(waived.value);
	assert.deepEqual(waived.added, { ...only("tasks.waived"), jobs: ["mail cancelled", "mail cancelled"] });
	await untouched(f.admin, () => taskWrite(c.admin, "waive", request));
	const closed = async () => {
		const o = await duty(alex);
		assert.deepEqual(
			[o.state, o.waiver?.reason, o.completion, o.contacted, o.measurement],
			["no_longer_needed", "Moved", null, false, { eligible: false, success: null, reason: "waived" }],
		);
		assert.equal(await bell(alex), 0);
		assert.deepEqual(
			await rows(sql`SELECT (SELECT count(*)::int FROM task k WHERE k.obligation_id=o.id) AS tasks,
				(SELECT bool_and(k.completed_at IS NULL) FROM task k WHERE k.obligation_id=o.id) AS uncredited,
				(SELECT count(*)::int FROM contact_outcome x WHERE x.person_id=o.person_id) AS contacts
				FROM obligation o WHERE o.id=${o.id}`),
			[{ tasks: 1, uncredited: true, contacts: 0 }],
		);
		assert.equal((await taskOf(alex)).id, stored.id);
	};
	await closed();
	assert.equal(await open(), 2);
	assert.deepEqual(
		await on("edit", alex, { patch: { title: "Renamed", due: { kind: "local_date", date: "2099-03-01" } } }),
		only("tasks.changed"),
	);
	await closed();
	assert.deepEqual(await on("delete", alex), only("tasks.changed"));
	await closed();
	await finalize(c, v, origin, {
		followUps: [alex, bea, cy].map((personId) => ({ personId, assigneeIds: [] })),
		evaluation: { assigneeIds: [] },
	});
	await closed();
	const attendanceRevision = (await one(sql`SELECT attendance_revision::text r FROM meeting WHERE id=${v}`)).r;
	const reconciled = await recorded(f.admin, () =>
		withMeetingsWrite(f.db, c.admin.actor, (tx, ctx) =>
			createAttendanceWriter({ reminders }).reconcileAttendance(tx, ctx, {
				requestKey: key(),
				expectedRevision: attendanceRevision,
				input: { meetingId: v, attendeeIds: [alex, bea, cy, dee], reason: "Sign-in sheet checked" },
			}),
		),
	);
	assert.deepEqual(
		ok(reconciled.value)
			.work.filter((x) => x.outcome === "created")
			.map((x) => x.personId),
		[dee],
	);
	await closed();

	await on("waive", bea);
	await on("complete", cy);
	const items = await Promise.all(
		[bea, cy, dee].map(async (id) => {
			const k = await taskOf(id);
			return { taskId: k.id, expectedRevision: k.revision };
		}),
	);
	const bulk = ok(await taskWrite(c.admin, "bulkComplete", { requestKey: key(), items }));
	assert.deepEqual(
		bulk.items.map((r) => r.outcome),
		["closed", "noop", "changed"],
	);
	assert.deepEqual(await Promise.all([bea, cy, dee].map(async (id) => (await duty(id)).state)), [
		"no_longer_needed",
		"complete",
		"complete",
	]);
	assert.deepEqual((await duty(bea)).measurement, { eligible: false, success: null, reason: "waived" });
	assert.equal(await bell(bea), 0);

	await on("reopen", bea);
	const reopened = await duty(bea);
	assert.deepEqual([reopened.state, reopened.waiver, await bell(bea)], ["open", null, 2]);
	assert.deepEqual(reopened.measurement, { eligible: true, success: false, reason: "measured" });
	assert.deepEqual(
		await rows(
			sql`SELECT kind FROM audit_event WHERE subject_id=${present(reopened.task, "task").id} ORDER BY occurred_at,id`,
		),
		[{ kind: "create" }, { kind: "waive" }, { kind: "reopen" }],
	);
	assert.deepEqual(
		await rows(sql`SELECT count(*)::int n FROM task WHERE obligation_id=${reopened.id} AND deleted_at IS NULL`),
		[{ n: 1 }],
	);
	await closed();
});

test("AC:TARGET-TSK-011 earlier team attendance still owes the first Vision follow-up, once for each origin, unowned and uncontacted until someone takes it", async () => {
	const c = await church();
	const alex = await person(c, "Alex");
	const origin = { at: "2026-10-13T15:00:00Z", date: "2026-10-13", zone: "America/Chicago" };
	const team = await meeting(c, "Hosts", { ...origin, at: "2026-10-01T15:00:00Z", date: "2026-10-01" });
	const teamId = randomUUID();
	await f.admin.execute(
		sql`INSERT INTO team(id,plant_id,name,state,sort_order) VALUES(${teamId},${c.w.id},'Hosts','active',1)`,
	);
	await f.admin.execute(sql`UPDATE meeting SET type='team_meeting', team_id=${teamId} WHERE id=${team}`);
	assert.deepEqual((await finalizeMeeting(c.admin, team, [alex])).work, []);
	const [first, second] = [await meeting(c, "Vision A", origin), await meeting(c, "Vision B", origin)];
	for (const id of [first, second]) {
		const { value, added } = await recorded(f.admin, () => finalizeMeeting(c.admin, id, [alex]));
		assert.deepEqual(
			value.classifications.map((x) => [x.classification, x.priorVisionId]),
			[[id === first ? "first_time" : "first_time", null]],
		);
		const stage = id === first ? ["people.stage_changed"] : [];
		assert.deepEqual(added, only("meetings.finalized", ...stage, "tasks.changed", "tasks.changed"));
	}
	const items = ok(await read(c.admin, "readObligations", { personId: alex, asOf: "2026-10-13T16:00:00Z" })).items;
	assert.deepEqual(
		items.map((o) => [o.meeting.id, o.kind, o.dueDate, o.origin, o.owners, o.state, o.contacted, o.measurement]).sort(),
		[first, second]
			.map((id) => [
				id,
				"first_vision_follow_up",
				"2026-10-15",
				{ at: "2026-10-13T15:00:00.000Z", date: "2026-10-13", zone: "America/Chicago" },
				[],
				"open",
				false,
				{ eligible: false, success: null, reason: "immature" },
			])
			.sort(),
	);
	assert.equal(new Set(items.map((o) => o.id)).size, 2);
	const waiting = ok(await read(c.admin, "listFollowUpOwners", { owner: "needs_owner", personId: alex }));
	assert.deepEqual(
		waiting.items.map((d) => [d.owners, ownerLabel(null)]),
		[
			[[], "Needs owner"],
			[[], "Needs owner"],
		],
	);
	assert.equal((await contactHistory(c.admin, alex)).total, 0);
	const zero = await meeting(c, "Empty Vision", { ...origin, at: "2026-10-12T15:00:00Z", date: "2026-10-12" });
	assert.deepEqual(
		(await finalizeMeeting(c.admin, zero, [])).work.map((x) => [x.kind, x.personId, x.needsOwner]),
		[["meeting_evaluation", null, true]],
	);
});

test("AC:TARGET-TSK-012 a follow-up whose owner is demoted or loses the seat shows Needs owner with no invented date, urgency or contact", async () => {
	const c = await church();
	const alex = await person(c, "Alex");
	for (const loss of ["demotion", "seat"] as const) {
		const b = await c.seated("member");
		const linked = await committed(c, b, "leader");
		const { task } = ok(
			await write(c.admin, "createFollowUp", {
				requestKey: key(),
				input: { personId: alex, title: loss, assigneeIds: [b.id] },
			}),
		);
		const shown = async () => {
			const r = ok(await read(c.admin, "followUpCoverage", { personId: alex }));
			const d = present(
				r.items[0]?.duties.find((x) => x.taskId === task.id),
				"duty",
			);
			return [r.items[0]?.coverage, r.needsOwner, d.owners.map((o) => [o.accountId, o.eligible]), d.due, d.overdue];
		};
		const undated = { kind: "undated" };
		assert.deepEqual(await shown(), ["owned", 0, [[b.id, true]], undated, null]);
		const assigned = ok(await read(c.admin, "planHandoff", { fromAccountId: b.id })).duties.map((d) => ({
			kind: "needs_owner",
			dutyId: d.taskId,
			expectedRevision: d.revision,
		}));
		if (loss === "demotion") ok(await changeStage(c, linked, "attendee", assigned));
		else {
			const seat = (await one(sql`SELECT id FROM seat WHERE account_id=${b.id}`)).id;
			const review = await f.seats.readRemoval(c.owner.session, c.selected, { seatId: seat });
			const removed = await f.seats.remove(
				c.owner.actor,
				c.selected,
				{
					requestKey: key(),
					expectedRevision: review.expectedRevision,
					input: {
						seatId: review.seatId,
						expectedRole: review.expectedRole,
						handoffs: review.duties.map((d) => ({
							kind: "needs_owner",
							dutyId: d.dutyId,
							expectedRevision: d.expectedRevision,
						})),
					},
				},
				reminders,
			);
			assert.equal(removed.outcome, "changed");
		}
		assert.deepEqual(await shown(), ["needs_owner", 1, [], undated, null]);
		const owners = ok(await read(c.member, "listFollowUpOwners", { owner: "needs_owner", personId: alex }));
		assert.deepEqual(
			[owners.items.map((d) => [d.taskId, d.owners.map((o) => o.accountId)]), owners.unassigned],
			[[[task.id, []]], 1],
		);
		const current = present(owners.items[0], "duty");
		await refusedUntouched(
			() =>
				write(c.admin, "assignFollowUp", {
					requestKey: key(),
					expectedRevision: current.revision,
					input: { taskId: task.id, assigneeIds: [b.id] },
				}),
			"owner_ineligible",
		);
		const history = await contactHistory(c.admin, alex);
		assert.deepEqual([history.total, history.lastConfirmedContactAt], [0, null]);
		const list = ok(await gatedTransaction(f.db, (tx) => taskReader.list(tx, c.admin.actor, {}))).items;
		const row = present(
			list.find((x) => x.id === task.id),
			"task",
		);
		assert.deepEqual(
			[row.due, row.overdue, row.managed, ownerLabel(row.assignees[0] ?? null)],
			[undated, null, null, "Needs owner"],
		);
		ok(
			await taskWrite(c.admin, "complete", {
				requestKey: key(),
				expectedRevision: current.revision,
				input: { taskId: task.id },
			}),
		);
		assert.equal((await contactHistory(c.admin, alex)).lastConfirmedContactAt, null);
	}
	assert.deepEqual(ok(await read(c.admin, "readObligations", { personId: alex })).items, []);
});

test("AC:TARGET-TSK-013 an ineligible or foreign recipient, a lost recipient and a closed task move nothing and reopen nothing; declining changes nothing", async () => {
	const c = await church();
	const alex = await person(c, "Alex");
	const leaving = await c.seated("member");
	const leavingPerson = await committed(c, leaving);
	const recipient = await c.seated("member");
	const recipientPerson = await committed(c, recipient);
	const target = await c.seated("member");
	const follow = async (title: string) =>
		ok(
			await write(c.admin, "createFollowUp", {
				requestKey: key(),
				input: { personId: alex, title, assigneeIds: [leaving.id] },
			}),
		).task;
	const [t1, t2, t3, t4] = [await follow("T1"), await follow("T2"), await follow("T3"), await follow("T4")];
	const settle = async (op: "complete" | "waive" | "delete", task: { id: string; revision: string }) =>
		ok(
			await taskWrite(c.admin, op, {
				requestKey: key(),
				expectedRevision: task.revision,
				input: { taskId: task.id },
			}),
		).task;
	const settled = [await settle("complete", t2), await settle("waive", t3), await settle("delete", t4)];
	await f.admin.execute(sql`UPDATE person SET stage='attendee' WHERE id=${leavingPerson}`);
	const plan = await untouched(f.admin, () => read(c.admin, "planHandoff", { fromAccountId: leaving.id }));
	const preview = ok(plan);
	assert.deepEqual(
		[preview.duties.map((d) => d.taskId), preview.total, preview.recipients.map((r) => r.accountId)],
		[[t1.id], 1, [recipient.id]],
	);
	const items = preview.duties.map((d) => ({ taskId: d.taskId, expectedRevision: d.revision }));
	const request = (to: string, moved = items, requestKey: string = key()) => ({
		requestKey,
		input: { fromAccountId: leaving.id, toAccountId: to, items: moved },
	});
	const states = () =>
		rows(sql`SELECT t.title, t.status, t.deleted_at IS NOT NULL AS deleted, t.completed_at IS NOT NULL AS done, a.account_id
			FROM task t LEFT JOIN task_assignee a ON a.task_id=t.id WHERE t.plant_id=${c.w.id} ORDER BY t.title`);
	const start = await states();
	assert.deepEqual(
		start.map((x) => [x.title, x.status, x.deleted, x.done, x.account_id === leaving.id]),
		[
			["T1", "not_started", false, false, true],
			["T2", "complete", false, true, true],
			["T3", "no_longer_needed", false, false, true],
			["T4", "not_started", true, false, true],
		],
	);
	const repeated = request(target.id);
	const foreign = await church();
	const foreignOwner = await foreign.seated("member");
	await committed(foreign, foreignOwner);
	for (const body of [repeated, repeated, request(foreignOwner.id), request(randomUUID())])
		await refusedUntouched(() => write(c.admin, "executeHandoff", body), "handoff_target_ineligible");
	await refusedUntouched(() => write(c.member, "executeHandoff", request(recipient.id)));
	await refusedUntouched(() => write(foreign.owner, "executeHandoff", request(foreignOwner.id)));
	refused(await read(foreign.owner, "planHandoff", { fromAccountId: leaving.id }), "unavailable");
	for (const closed of settled)
		await refusedUntouched(
			() =>
				write(
					c.admin,
					"executeHandoff",
					request(recipient.id, [...items, { taskId: closed.id as never, expectedRevision: closed.revision }]),
				),
			closed.id === t4.id ? "unavailable" : "conflict",
		);
	ok(await changeStage(c, recipientPerson, "attendee"));
	await refusedUntouched(() => write(c.admin, "executeHandoff", request(recipient.id)), "handoff_target_ineligible");
	assert.deepEqual(await states(), start);
	const waiting = ok(await read(c.admin, "listFollowUpOwners", { owner: "needs_owner" }));
	assert.deepEqual(
		waiting.items.map((d) => [d.taskId, d.owners.map((o) => [o.accountId, o.reason])]),
		[[t1.id, [[leaving.id, "not_committed"]]]],
	);
	ok(await changeStage(c, recipientPerson, "leader"));
	const accepted = request(recipient.id);
	const moved = await recorded(f.admin, () => write(c.admin, "executeHandoff", accepted));
	assert.deepEqual(
		[ok(moved.value).moved.map((x) => x.taskId), ok(moved.value).remaining, moved.added],
		[[t1.id], [], only("tasks.changed")],
	);
	assert.deepEqual(await untouched(f.admin, () => write(c.admin, "executeHandoff", accepted)), moved.value);
	assert.deepEqual(
		await states(),
		start.map((x) => (x.title === "T1" ? { ...x, account_id: recipient.id } : x)),
	);

	const takerPerson = await committed(c, target, "leader");
	const t5 = ok(
		await write(c.admin, "createFollowUp", {
			requestKey: key(),
			input: { personId: alex, title: "T5", assigneeIds: [recipient.id] },
		}),
	).task;
	const held = new Map(
		ok(await read(c.admin, "planHandoff", { fromAccountId: recipient.id })).duties.map((d) => [d.title, d]),
	);
	const choice = (title: string, kind: object) => ({
		dutyId: entry(held, title).taskId,
		expectedRevision: entry(held, title).revision,
		...kind,
	});
	const left = choice("T1", { kind: "needs_owner" });
	for (const partial of [[], [left]])
		await refusedUntouched(() => changeStage(c, recipientPerson, "attendee", partial), "conflict");
	ok(
		await changeStage(c, recipientPerson, "attendee", [
			left,
			choice("T5", { kind: "assign", toPersonId: takerPerson }),
		]),
	);
	assert.deepEqual(await states(), [
		...start.map((x) => (x.title === "T1" ? { ...x, account_id: null } : x)),
		{ title: "T5", status: "not_started", deleted: false, done: false, account_id: target.id },
	]);
	const after = ok(await read(c.admin, "listFollowUpOwners", { personId: alex }));
	assert.deepEqual(
		after.items.map((d) => [d.taskId, d.owners.map((o) => o.accountId)]).sort(),
		[
			[t1.id, []],
			[t5.id, [target.id]],
		].sort(),
	);
	assert.equal(after.unassigned, 1);
});

test("AC:GAP-PPL-022 a Person with no follow-up shows none, stays uncovered and gets one only when someone creates it", async () => {
	const c = await church();
	const foreign = await church();
	const stranger = await foreign.seated("member");
	await committed(c, c.admin, "leader");
	const alex = await person(c, "Alex");
	const activity = (who: Seat, personId: string = alex) =>
		gatedTransaction(f.db, (tx) =>
			peopleReader.getActivities(
				tx,
				new PeopleReadContext(who.actor),
				activityRequest.parse({ personId, kinds: ["follow_up"] }),
			),
		);
	const shown = async () => {
		const coverage = ok(await read(c.admin, "followUpCoverage", { personId: alex }));
		return {
			activity: ok(await activity(c.admin)).items.map((i) => (i.kind === "follow_up" ? i.outcome : i.kind)),
			coverage: coverage.items[0]?.coverage,
			duties: coverage.items[0]?.duties.map((d) => d.title),
			contacts: (await contactHistory(c.admin, alex)).total,
			tasks: await rows(sql`SELECT title, status FROM task WHERE person_id=${alex}`),
		};
	};
	const none = { activity: [], coverage: "uncovered", duties: [], contacts: 0, tasks: [] };
	assert.deepEqual(await untouched(f.admin, shown), none);
	ok(await changeStage(c, alex, "following_up"));
	assert.deepEqual(await shown(), none);

	const request = {
		requestKey: key(),
		input: {
			title: "Follow up with Alex",
			category: "follow_up",
			relation: { kind: "person", id: alex },
			assigneeIds: [c.admin.id],
		},
	};
	for (const who of [stranger, foreign.admin]) {
		const code = who === stranger ? "unavailable" : "invalid_subject";
		const answers = async (personId: string) => {
			const bare = async (body: () => Promise<unknown>, expected: string) => {
				const { correlationId: _, ...error } = refused(await untouched(f.admin, body), expected);
				return error;
			};
			const relation = { kind: "person", id: personId };
			return [
				await bare(() => activity(who, personId), "unavailable"),
				await bare(
					() => taskWrite(who, "create", { requestKey: key(), input: { ...request.input, relation, assigneeIds: [] } }),
					code,
				),
				await bare(() => write(who, "createFollowUp", { requestKey: key(), input: { personId } }), code),
			];
		};
		assert.deepEqual(await answers(alex), await answers(randomUUID()), "the same as for an unknown person");
	}
	const { value, added } = await recorded(f.admin, () => taskWrite(c.admin, "create", request));
	const { task } = ok(value);
	assert.deepEqual(added, only("tasks.changed"));
	assert.deepEqual(await untouched(f.admin, () => taskWrite(c.admin, "create", request)), value);
	assert.deepEqual(
		task.assignees.map((a) => a.accountId),
		[c.admin.id],
	);
	const created = {
		activity: [],
		coverage: "owned",
		duties: ["Follow up with Alex"],
		contacts: 0,
		tasks: [{ title: "Follow up with Alex", status: "not_started" }],
	};
	assert.deepEqual(await shown(), created);
	ok(await record(c.admin, onTask(task), "attempted_no_contact", { occurredAt: "2026-10-12T15:00:00Z" }));
	const tried = { ...created, activity: ["attempted_no_contact"], contacts: 1 };
	assert.deepEqual(await shown(), tried);
	await f.admin.execute(sql.raw("ALTER TABLE contact_outcome RENAME TO contact_outcome_away"));
	try {
		await untouched(f.admin, () => assert.rejects(activity(c.admin)));
	} finally {
		await f.admin.execute(sql.raw("ALTER TABLE contact_outcome_away RENAME TO contact_outcome"));
	}
	assert.deepEqual(await shown(), tried);
});

test("AC:TARGET-PPL-022 saved next steps and an unapproved Evry follow-up create no task; only the reviewed draft does, once", async () => {
	const c = await church();
	const alex = await person(c, "Alex");
	const criterion = { rating: "pass", notes: null };
	const interview = await recorded(f.admin, () =>
		withPeopleWrite(f.db, c.admin.actor, (tx, ctx) =>
			interviews.createInterview(tx, ctx, {
				requestKey: key(),
				input: {
					personId: alex,
					occurredOn: "2026-10-01",
					maturity: criterion,
					gifted: criterion,
					chemistry: criterion,
					rightReasons: criterion,
					season: criterion,
					result: "follow_up",
					nextSteps: "Follow up with Alex about small groups",
				},
			}),
		),
	);
	assert.deepEqual(interview.added, only("people.recorded"));
	const state = async () => ({
		tasks: await rows(sql`SELECT title, status FROM task WHERE person_id=${alex}`),
		contactedAt: (await contactHistory(c.admin, alex)).lastConfirmedContactAt,
	});
	const none = { tasks: [], contactedAt: null };
	assert.deepEqual(await state(), none);
	const shownSteps = ok(
		await gatedTransaction(f.db, (tx) =>
			interviews.getInterviews(tx, new PeopleReadContext(c.admin.actor), { personId: alex }),
		),
	);
	assert.deepEqual(
		shownSteps.items.map((i) => i.nextSteps),
		["Follow up with Alex about small groups"],
	);

	const who = evryActor(c.admin.actor);
	const conversation = await createConversation(f.db, who, { requestKey: key() });
	await submitTurn(f.db, who, conversation.id, { requestKey: key(), text: "Follow up with Alex" });
	const [turn] = await claimDue(f.db, ["assistant_turn"], 1, 240);
	const lease = present(turn, "turn");
	const prepared = await prepareProposal(
		f.db,
		who,
		{
			turnId: lease.id,
			tenantId: lease.tenant_id,
			leaseOwner: lease.lease_owner,
			generation: lease.claim_generation,
		},
		conversation.id,
		{ operation: "tasks.createFollowUp", input: { personId: alex, title: "Call Alex about small groups" } },
	);
	const proposal = present(prepared, "proposal");
	const review = async () => (await readReview(f.db, who, proposal.id)).status;
	assert.deepEqual([await review(), proposal.approvedAt], ["pending", null]);
	assert.deepEqual(await state(), none);
	assert.deepEqual(await claimDue(f.db, ["evry_effect"], 1, 60), []);
	await approveProposal(f.db, who, proposal.id, { revision: proposal.revision, digest: proposal.digest }, null);
	assert.deepEqual(await state(), none);
	const [effect] = await claimDue(f.db, ["evry_effect"], 1, 60);
	const claim = present(effect, "effect");
	const outcome = await executeProposal(
		f.db,
		{ jobId: claim.id, tenantId: claim.tenant_id, leaseOwner: claim.lease_owner, generation: claim.claim_generation },
		{ reminders, phaseNotices: async () => undefined },
	);
	await transaction(f.db, (tx) => finishClaim(tx, claim, { state: outcome === "failed" ? "failed" : "succeeded" }));
	assert.equal(outcome, "completed");
	const created = { tasks: [{ title: "Call Alex about small groups", status: "not_started" }], contactedAt: null };
	assert.deepEqual(await state(), created);
	assert.deepEqual(await claimDue(f.db, ["evry_effect"], 1, 60), []);

	const native = { requestKey: key(), input: { personId: alex, title: "Visit Alex" } };
	for (const actor of [c.member, (await church()).admin])
		await refusedUntouched(
			() => write(actor, "createFollowUp", native),
			actor === c.member ? "unavailable" : "invalid_subject",
		);
	const made = await recorded(f.admin, () => write(c.admin, "createFollowUp", native));
	ok(made.value);
	assert.deepEqual(made.added, only("tasks.changed"));
	assert.deepEqual(await untouched(f.admin, () => write(c.admin, "createFollowUp", native)), made.value);
	assert.equal((await state()).tasks.length, 2);
	assert.equal((await state()).contactedAt, null);
});
