import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createTaskWriter, taskReader, withTaskWrite } from "../../../packages/domain/src/tasks/index.ts";
import { dashboardReader } from "../../../packages/domain/src/dashboard/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { eq, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { fixture, key, type Fixture } from "./invitations-support.mts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

type Church = Awaited<ReturnType<Fixture["setup"]>>;
type Sent = Awaited<ReturnType<Fixture["invitation"]>>;
const writer = createTaskWriter({ reminders: async () => {} });

async function name(account: { user: string }, display: string) {
	await f.admin.update(t.auth_user).set({ name: display }).where(eq(t.auth_user.id, account.user));
}
async function firstTask(session: string, invitationId: string, extra: Record<string, unknown> = {}) {
	return withTaskWrite(f.db, await f.actor(session), (tx, ctx) =>
		writer.create(tx, ctx, {
			requestKey: key(),
			input: { title: "Read the welcome guide", invitationId, ...extra },
		}),
	);
}
async function created(session: string, invitationId: string) {
	const r = await firstTask(session, invitationId);
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.status === "ok" ? r.value.task : assert.fail();
}
async function read(session: string, taskId: string) {
	const r = await gatedTransaction(f.db, async (tx) => taskReader.get(tx, await f.actor(session), { taskId }));
	assert.equal(r.status, "ok", JSON.stringify(r));
	return r.status === "ok" && r.value.status === "available" ? r.value.task : assert.fail("task unavailable");
}
const holders = async (taskId: string) =>
	(await f.admin.select().from(t.task_assignee).where(eq(t.task_assignee.task_id, taskId))).map((a) => a.account_id);
const accept = (s: Church, i: Sent, expectedRevision = "1") =>
	f.invitations.accept(s.recipient.session, { ...i.claim, requestKey: key(), expectedRevision });
const invitationId = (i: Sent) => i.result.invitation.invitationId;

test("an Owner's first task waits for the invitee by email, assigned to no one, and accepting the invitation assigns it in the same accept", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const task = await created(s.sender.session, invitationId(i));
	assert.deepEqual(task.assignees, []);
	assert.deepEqual(task.invitee, { email: s.recipient.email });
	const shown = await read(s.sender.session, task.id);
	assert.deepEqual([shown.assignees, shown.invitee], [[], { email: s.recipient.email }]);
	assert.deepEqual(await holders(task.id), []);

	f.setMailFault(true);
	await assert.rejects(accept(s, i));
	f.setMailFault(false);
	assert.deepEqual(await holders(task.id), [], "a failed accept assigns nothing");

	const accepted = await accept(s, i);
	assert.deepEqual(await holders(task.id), [accepted.accountId]);
	const mine = await read(s.recipient.session, task.id);
	assert.deepEqual(
		mine.assignees.map((a) => a.accountId),
		[s.recipient.id],
	);
	assert.equal(mine.invitee, undefined);
	const listed = await gatedTransaction(f.db, async (tx) =>
		taskReader.list(tx, await f.actor(s.recipient.session), { view: "my" }),
	);
	assert.equal(listed.status, "ok", JSON.stringify(listed));
	assert.deepEqual(
		listed.status === "ok" ? listed.value.items.map((x) => x.id) : [],
		[task.id],
		"the Member sees it in their own tasks",
	);
});

test("an Admin can give a Member invitee a first task too", async () => {
	const s = await f.setup(),
		admin = await f.account();
	await f.seat(admin, s.w, "admin");
	const i = await f.invitation(s);
	const task = await created(admin.session, invitationId(i));
	assert.deepEqual(task.invitee, { email: s.recipient.email });
	const accepted = await accept(s, i);
	assert.deepEqual(await holders(task.id), [accepted.accountId]);
});

test("a revoked invitation leaves its first task in the church unassigned, and the invitee can no longer get it", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const task = await created(s.sender.session, invitationId(i));
	await f.invitations.revoke(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { invitationId: invitationId(i) },
	});
	const shown = await read(s.sender.session, task.id);
	assert.deepEqual([shown.assignees, shown.invitee, shown.deleted], [[], undefined, false]);
	await assert.rejects(accept(s, i, "2"));
	assert.deepEqual(await holders(task.id), []);
});

test("an invitation replaced by a new one (seat invitations have no decline) assigns its first task to no one, even when the new one is accepted", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const task = await created(s.sender.session, invitationId(i));
	const again = await f.invitations.invite(await f.actor(s.sender.session), { ...i.command, requestKey: key() });
	assert.equal((await read(s.sender.session, task.id)).invitee, undefined);
	const proof = await f.proof(again.invitation.invitationId);
	await f.invitations.accept(s.recipient.session, {
		requestKey: key(),
		expectedRevision: "1",
		input: { invitationId: again.invitation.invitationId, proof },
	});
	assert.deepEqual(await holders(task.id), []);
	assert.equal((await read(s.sender.session, task.id)).deleted, false);
});

test("an expired invitation stops showing its invitee on the first task, and no later accept assigns it", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const task = await created(s.sender.session, invitationId(i));
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '720 hours'-interval '1 second'` })
		.where(eq(t.invitation.id, invitationId(i)));
	const shown = await read(s.sender.session, task.id);
	assert.deepEqual([shown.assignees, shown.invitee], [[], undefined]);
	await assert.rejects(accept(s, i));
	assert.deepEqual(await holders(task.id), []);
	assert.equal((await firstTask(s.sender.session, invitationId(i))).status, "refused");
});

test("a resent invitation keeps its first task, which is assigned when the resent invitation is accepted", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const task = await created(s.sender.session, invitationId(i));
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '120 seconds'` })
		.where(eq(t.invitation.id, invitationId(i)));
	const resent = await f.invitations.resend(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { invitationId: invitationId(i) },
	});
	assert.ok("invitation" in resent);
	assert.equal(resent.invitation.revision, "2");
	assert.deepEqual((await read(s.sender.session, task.id)).invitee, { email: s.recipient.email });
	const accepted = await accept(s, i, "2");
	assert.deepEqual(await holders(task.id), [accepted.accountId]);
});

test("a Member cannot give an invitee a task or see its address, and nobody can wait a task on another church's or an Admin invitation", async () => {
	const s = await f.setup(),
		i = await f.invitation(s);
	const member = await f.account();
	await f.seat(member, s.w, "member");
	const refusal = (r: Awaited<ReturnType<typeof firstTask>>) => (r.status === "refused" ? r.error.code : r.status);
	assert.equal(refusal(await firstTask(member.session, invitationId(i))), "unavailable");

	const other = await f.setup(),
		foreign = await f.invitation(other);
	assert.equal(refusal(await firstTask(s.sender.session, invitationId(foreign))), "invalid_subject");

	const adminInvite = await f.invitations.invite(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s.w, role: "admin", recipientEmail: key() + "@example.test" },
	});
	assert.equal(refusal(await firstTask(s.sender.session, adminInvite.invitation.invitationId)), "invalid_subject");
	assert.equal(
		refusal(await firstTask(s.sender.session, invitationId(i), { assigneeIds: [s.sender.id] })),
		"invalid_input",
	);
	const waiting = await f.admin.$count(t.task_invitee, eq(t.task_invitee.plant_id, s.w.id));
	assert.equal(waiting, 0);

	const task = await created(s.sender.session, invitationId(i));
	assert.equal((await read(member.session, task.id)).invitee, undefined, "a Member never sees a pending address");
});

test("a new Member's Overview names who invited them and the church; without an accepted Member invitation it names no one", async () => {
	const s = await f.setup();
	await name(s.sender, "Maria Lopez");
	await f.admin.update(t.plant).set({ name: "Grace Church Austin" }).where(eq(t.plant.id, s.w.id));
	const i = await f.invitation(s);
	await accept(s, i);
	const frame = async (session: string) => {
		const r = await dashboardReader.readAvailableActions(f.db, await f.actor(session));
		return r.status === "ok" ? r.value : assert.fail(JSON.stringify(r));
	};
	const member = await frame(s.recipient.session);
	assert.deepEqual([member.role, member.plantName, member.invitedBy], ["member", "Grace Church Austin", "Maria Lopez"]);
	assert.equal((await frame(s.sender.session)).invitedBy, null);

	await f.admin
		.update(t.invitation)
		.set({ inviter_id: null })
		.where(eq(t.invitation.id, invitationId(i)));
	assert.equal((await frame(s.recipient.session)).invitedBy, null, "an inviter whose account is gone");

	const s2 = await f.setup();
	await name(s2.sender, "Maria Lopez");
	const asAdmin = await f.invitations.invite(await f.actor(s2.sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { workspace: s2.w, role: "admin", recipientEmail: s2.recipient.email },
	});
	const proof = await f.proof(asAdmin.invitation.invitationId);
	await f.invitations.accept(s2.recipient.session, {
		requestKey: key(),
		expectedRevision: "1",
		input: { invitationId: asAdmin.invitation.invitationId, proof },
	});
	await f.admin.update(t.seat).set({ role: "member" }).where(eq(t.seat.account_id, s2.recipient.id));
	const demoted = await frame(s2.recipient.session);
	assert.deepEqual([demoted.role, demoted.invitedBy], ["member", null], "an Admin changed to Member");
});
