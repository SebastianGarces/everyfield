import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { fixture, key, type Fixture } from "./invitations-support.mts";
import { and, eq, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { createEarlyAccess, type Staff } from "../../../packages/domain/src/identity/early-access.ts";
import { INVITATION_CODE_MISSES } from "../../../packages/domain/src/identity/budget.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const PASSWORD = "Synthetic-code-password-1";
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
let ips = 0;
const nextIp = () => `127.0.40.${++ips}`;

async function staffMade(maxUses = 1, days = 30) {
	const staff = { accountId: (await f.account()).id } as unknown as Staff;
	const early = createEarlyAccess(f.db);
	const made = await early.create(staff, { maxUses, days });
	return { staff, early, made };
}

async function register(native: ReturnType<Fixture["native"]>, ip: string, body: Record<string, unknown>) {
	const email = key() + "@example.test";
	const response = await native(
		"register",
		{ kind: "discovery", name: "Coded person", email, password: PASSWORD, requestKey: key(), ...body },
		undefined,
		{ "x-test-ip": ip },
	);
	const { correlationId: _, ...answer } = (await response.json()) as Record<string, unknown>;
	return {
		email,
		status: response.status,
		answer,
		accounts: await f.admin.$count(t.auth_user, eq(t.auth_user.email, email)),
	};
}

test("an early-access code admits sign-up up to its use limit, each new account still confirms its email, and staff see who used it", async () => {
	const native = f.native("invite_only");
	const { staff, early, made } = await staffMade(2);
	assert.match(made.code, CODE);
	assert.deepEqual([made.maxUses, made.uses, made.state], [2, [], "open"]);
	assert.equal(new Date(made.expiresAt).getTime() - new Date(made.createdAt).getTime(), 30 * 86_400_000);
	assert.deepEqual(await native.resolveCode(made.code.toLowerCase().replace(/(...)/, "$1 "), nextIp()), {
		status: "early_access",
		code: made.code,
	});

	const used: string[] = [];
	for (let n = 0; n < 2; n++) {
		const r = await register(native, nextIp(), { code: made.code });
		assert.deepEqual([r.status, r.answer, r.accounts], [200, { status: "signed_in", next: "/onboarding" }, 1]);
		const [account] = await f.admin
			.select()
			.from(t.account)
			.innerJoin(t.auth_user, eq(t.auth_user.id, t.account.auth_user_id))
			.where(eq(t.auth_user.email, r.email));
		assert.deepEqual(
			[account!.account.registration_state, account!.auth_user.email_verified],
			["pending_domain", false],
		);
		used.push(r.email);
	}
	await native.deliver();
	for (const email of used)
		assert.equal(
			native.identityMail.filter((m) => m.address === email && m.purpose === "email_verification").length,
			1,
		);

	const third = await register(native, nextIp(), { code: made.code });
	assert.deepEqual([third.status, third.answer.code, third.accounts], [400, "invalid_code", 0]);
	const listed = (await early.list(staff)).items.find((i) => i.invitationId === made.invitationId)!;
	assert.equal(listed.state, "used");
	assert.deepEqual(listed.uses.map((u) => u.email).sort(), [...used].sort());
	assert.ok(listed.uses.every((u) => u.displayName === "Coded person"));
});

test("a sign-up to an address that already has an account spends no use of the code", async () => {
	const native = f.native("invite_only");
	const { staff, early, made } = await staffMade(1);
	const existing = await f.account();
	const r = await native(
		"register",
		{ kind: "discovery", name: "Again", email: existing.email, password: PASSWORD, requestKey: key(), code: made.code },
		undefined,
		{ "x-test-ip": nextIp() },
	);
	assert.deepEqual(await r.json(), { status: "sign_in_required", refusal: null });
	const listed = (await early.list(staff)).items.find((i) => i.invitationId === made.invitationId)!;
	assert.deepEqual([listed.state, listed.uses], ["open", []]);
});

test("a wrong, used-up, revoked or expired code gets the same answer, for early-access and team codes alike", async () => {
	const native = f.native("invite_only");
	const usedUp = await staffMade(1);
	assert.equal((await register(native, nextIp(), { code: usedUp.made.code })).status, 200);
	const revoked = await staffMade(1);
	assert.equal(
		(await revoked.early.revoke(revoked.staff, { invitationId: revoked.made.invitationId }))?.state,
		"revoked",
	);
	const expired = await staffMade(1);
	await f.admin
		.update(t.early_access_invitation)
		.set({ created_at: sql`clock_timestamp()-interval '31 days'`, expires_at: sql`clock_timestamp()-interval '1 day'` })
		.where(eq(t.early_access_invitation.id, expired.made.invitationId));
	assert.equal(
		(await expired.early.list(expired.staff)).items.find((i) => i.invitationId === expired.made.invitationId)?.state,
		"expired",
	);

	const s = await f.setup();
	const accepted = await f.invitation(s);
	await f.invitations.accept(s.recipient.session, accepted.claim);
	const s2 = await f.setup();
	const teamRevoked = await f.invitation(s2);
	await f.invitations.revoke(await f.actor(s2.sender.session), {
		requestKey: key(),
		expectedRevision: "1",
		input: { invitationId: teamRevoked.result.invitation.invitationId },
	});
	const s3 = await f.setup();
	const teamExpired = await f.invitation(s3);
	await f.admin
		.update(t.invitation)
		.set({ created_at: sql`clock_timestamp()-interval '720 hours'-interval '1 second'` })
		.where(eq(t.invitation.id, teamExpired.result.invitation.invitationId));

	let wrong = "K7M2QX";
	while ((await native.resolveCode(wrong, nextIp())).status !== "invalid") wrong = wrong.slice(1) + wrong[0];
	const codes = {
		wrong,
		usedUp: usedUp.made.code,
		revoked: revoked.made.code,
		expired: expired.made.code,
		teamUsed: accepted.proof,
		teamRevoked: teamRevoked.proof,
		teamExpired: teamExpired.proof,
	};
	const answers = new Set<string>();
	for (const [name, code] of Object.entries(codes)) {
		assert.deepEqual(await native.resolveCode(code, nextIp()), { status: "invalid" }, name);
		const early = await register(native, nextIp(), { code });
		answers.add(JSON.stringify([early.status, early.answer, early.accounts]));
		const team = await register(native, nextIp(), { kind: "invitation", invitationProof: code });
		answers.add(JSON.stringify([team.status, team.answer, team.accounts]));
	}
	assert.deepEqual([...answers], [JSON.stringify([400, { code: "invalid_code", details: {}, retry: "never" }, 0])]);
});

test("repeated wrong codes from one network are refused, even a valid one, until the hour passes, and another network is unaffected", async () => {
	const native = f.native("invite_only");
	const { made } = await staffMade(5);
	const ip = nextIp();
	for (let n = 0; n < INVITATION_CODE_MISSES; n++)
		assert.deepEqual(await native.resolveCode(`ZZZZZ${"23456789ABCDEFGH"[n]}`, ip), { status: "invalid" });
	const refused = await native.resolveCode(made.code, ip);
	assert.equal(refused.status, "rate_limited");
	const blocked = await register(native, ip, { code: made.code });
	assert.deepEqual([blocked.status, blocked.answer.code, blocked.accounts], [429, "rate_limited", 0]);
	assert.deepEqual(await native.resolveCode(made.code, nextIp()), { status: "early_access", code: made.code });
	await f.admin
		.update(t.admission_attempt)
		.set({ reserved_at: sql`reserved_at-interval '61 minutes'` })
		.where(and(eq(t.admission_attempt.kind, "invitation_code")));
	assert.deepEqual(await native.resolveCode(made.code, ip), { status: "early_access", code: made.code });
});

test("a team code admits a new account with any address, and re-inviting the address or revoking stops the old code at once", async () => {
	const native = f.native("invite_only");
	const s = await f.setup();
	const first = await f.invitation(s);
	assert.match(first.proof, CODE);
	const shown = await native.resolveCode(first.proof.toLowerCase(), nextIp());
	assert.equal(shown.status, "seat");
	assert.ok(shown.status === "seat" && shown.description.subject.purpose === "seat");

	const sender = await f.actor(s.sender.session);
	const second = await f.invitations.invite(sender, { ...first.command, requestKey: key() });
	assert.notEqual(second.invitation.code, first.proof);
	assert.deepEqual(await native.resolveCode(first.proof, nextIp()), { status: "invalid" });
	assert.equal((await native.resolveCode(second.invitation.code!, nextIp())).status, "seat");

	const other = await register(native, nextIp(), { kind: "invitation", invitationProof: second.invitation.code });
	assert.deepEqual(
		[other.status, other.answer, other.accounts],
		[200, { status: "signed_in", next: "/onboarding" }, 1],
	);

	await f.invitations.revoke(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: second.invitation.revision,
		input: { invitationId: second.invitation.invitationId },
	});
	assert.deepEqual(await native.resolveCode(second.invitation.code!, nextIp()), { status: "invalid" });
});

test("the team invitation list shows who joined with a code and when", async () => {
	const s = await f.setup();
	const i = await f.invitation(s);
	await f.invitations.accept(s.recipient.session, i.claim);
	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	const used = listed.used.find((u) => u.invitationId === i.result.invitation.invitationId)!;
	assert.equal(used.role, "member");
	assert.equal(used.joined.email, s.recipient.email);
	assert.equal(used.joined.displayName, "Synthetic person");
	const [row] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, i.result.invitation.invitationId));
	assert.equal(Date.parse(used.joined.at), row!.acted_at!.getTime());
	assert.equal(
		listed.items.some((x) => x.invitationId === i.result.invitation.invitationId),
		false,
	);
});

test("a replayed team invite shows its live code without keeping it in the audit log, and none once revoked", async () => {
	const s = await f.setup();
	const i = await f.invitation(s);
	assert.equal(i.result.invitation.code, i.proof);
	const replayed = await f.invitations.invite(await f.actor(s.sender.session), i.command);
	assert.equal(replayed.invitation.invitationId, i.result.invitation.invitationId);
	assert.equal(replayed.invitation.code, i.proof);
	const { rows } = await f.admin.execute(
		sql`SELECT count(*)::int AS n FROM audit_event WHERE strpos(audit_event::text, ${i.proof}) > 0`,
	);
	assert.equal((rows[0] as { n: number }).n, 0, "the code is in no audit row");
	await f.invitations.revoke(await f.actor(s.sender.session), {
		requestKey: key(),
		expectedRevision: i.result.invitation.revision,
		input: { invitationId: i.result.invitation.invitationId },
	});
	const after = await f.invitations.invite(await f.actor(s.sender.session), i.command);
	assert.equal(after.invitation.code, null);
});

test("Wrong address frees the unconfirmed account's early-access use and hands back the code, and a confirmed account keeps its use", async () => {
	const native = f.native("invite_only");
	const { staff, early, made } = await staffMade(1);
	const signIn = async (email: string) =>
		(await native("sign-in/email", { email, password: PASSWORD })).headers
			.getSetCookie()
			.map((v) => v.split(";")[0])
			.join("; ");
	const uses = async () =>
		(await early.list(staff)).items.find((i) => i.invitationId === made.invitationId)!.uses.map((u) => u.email);

	const typo = await register(native, nextIp(), { code: made.code });
	assert.equal(typo.status, 200);
	assert.deepEqual(await uses(), [typo.email]);
	const left = await native("start-over", {}, await signIn(typo.email));
	assert.deepEqual([left.status, await left.json()], [200, { status: "signed_out", code: made.code }]);
	assert.ok(left.headers.getSetCookie().some((c) => c.includes("Max-Age=0")));
	assert.deepEqual(await uses(), []);
	assert.equal(await f.admin.$count(t.auth_user, eq(t.auth_user.email, typo.email)), 1);

	const fixed = await register(native, nextIp(), { code: made.code });
	assert.deepEqual(
		[fixed.status, fixed.answer, fixed.accounts],
		[200, { status: "signed_in", next: "/onboarding" }, 1],
	);
	await f.admin.update(t.auth_user).set({ email_verified: true }).where(eq(t.auth_user.email, fixed.email));
	const confirmed = await native("start-over", {}, await signIn(fixed.email));
	assert.deepEqual(await confirmed.json(), { status: "signed_out", code: null });
	assert.deepEqual(await uses(), [fixed.email]);
	assert.equal((await native("start-over", {})).status, 401);
});
