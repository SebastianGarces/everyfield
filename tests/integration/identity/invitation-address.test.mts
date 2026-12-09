import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { fixture, key, type Fixture } from "./invitations-support.mts";
import { and, eq, isNull } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { accountId } from "../../../packages/contracts/src/common/index.ts";
import { createEarlyAccess, type Staff } from "../../../packages/domain/src/identity/early-access.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const PASSWORD = "Synthetic-address-password-1";
let ips = 0;
const nextIp = () => `127.0.41.${++ips}`;
const address = () => key() + "@example.test";
type Native = ReturnType<Fixture["native"]>;

async function register(native: Native, body: Record<string, unknown>) {
	const response = await native("register", { password: PASSWORD, requestKey: key(), ...body }, undefined, {
		"x-test-ip": nextIp(),
	});
	assert.deepEqual(await response.json(), { status: "continue_identity_proof" });
}
async function signIn(native: Native, email: string) {
	const response = await native("sign-in/email", { email, password: PASSWORD });
	assert.equal(response.status, 200);
	return response.headers
		.getSetCookie()
		.map((v) => v.split(";")[0])
		.join("; ");
}
async function identityOf(email: string) {
	const [row] = await f.admin
		.select({ user: t.auth_user.id, verified: t.auth_user.email_verified, account: t.account })
		.from(t.auth_user)
		.innerJoin(t.account, eq(t.account.auth_user_id, t.auth_user.id))
		.where(eq(t.auth_user.email, email));
	assert.ok(row, email + " has an account");
	return row;
}
const confirm = (user: string) =>
	f.admin.update(t.auth_user).set({ email_verified: true }).where(eq(t.auth_user.id, user));
const confirmationsTo = async (native: Native, email: string) => {
	await native.deliver();
	return native.identityMail.filter((m) => m.address === email && m.purpose === "email_verification").length;
};
const liveSeats = (where: Parameters<typeof and>[0]) => f.admin.$count(t.seat, and(where, isNull(t.seat.ended_at)));

test("a new account made from a team code with a different email joins only after it confirms its email, and the sender sees who joined", async () => {
	const native = f.native("invite_only");
	const s = await f.setup();
	const invited = address();
	s.recipient.email = invited;
	const i = await f.invitation(s);
	const invitationId = i.result.invitation.invitationId;
	const joiner = address();
	assert.notEqual(joiner, invited);

	await register(native, { kind: "invitation", name: "Different joiner", email: joiner, invitationProof: i.proof });
	assert.equal(await confirmationsTo(native, joiner), 1, "the new account is sent its own confirmation");
	const before = await identityOf(joiner);
	assert.deepEqual([before.verified, before.account.registration_state], [false, "pending_domain"]);
	const [pending] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, invitationId));
	const plantSeats = await liveSeats(eq(t.seat.plant_id, s.w.id));

	const cookie = await signIn(native, joiner);
	const intent = { requestKey: key(), invitationProof: i.proof };
	const refused = await native("resume-registration", intent, cookie);
	assert.equal(refused.status, 400);
	assert.equal((await refused.json()).code, "invitation_unavailable");
	const [untouched] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, invitationId));
	assert.deepEqual(
		[untouched!.state, untouched!.revision, untouched!.accepted_account_id, untouched!.acted_at],
		[pending!.state, pending!.revision, null, null],
	);
	assert.equal(untouched!.state, "pending");
	assert.equal(await liveSeats(eq(t.seat.plant_id, s.w.id)), plantSeats);
	assert.equal(await liveSeats(eq(t.seat.account_id, before.account.id)), 0);
	assert.equal((await native.resolveCode(i.proof, nextIp())).status, "seat", "the code still works");

	await confirm(before.user);
	const accepted = await (await native("resume-registration", intent, cookie)).json();
	assert.deepEqual(accepted, { status: "active", accountId: before.account.id });
	const seats = await f.admin
		.select({ plant: t.seat.plant_id, role: t.seat.role })
		.from(t.seat)
		.where(and(eq(t.seat.account_id, before.account.id), isNull(t.seat.ended_at)));
	assert.deepEqual(seats, [{ plant: s.w.id, role: "member" }]);

	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	const used = listed.used.find((u) => u.invitationId === invitationId);
	assert.ok(used, "the sender's list shows the invitation as used");
	assert.deepEqual([used.joined.displayName, used.joined.email], ["Different joiner", joiner]);
	const [claimed] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, invitationId));
	assert.equal(Date.parse(used.joined.at), claimed!.acted_at!.getTime());
	assert.equal(
		listed.items.some((x) => x.invitationId === invitationId),
		false,
	);
});

test("a signed-in account whose email is already confirmed accepts a team code sent to another address with no new confirmation", async () => {
	const s = await f.setup();
	s.recipient.email = address();
	const i = await f.invitation(s);
	const existing = await f.account();
	assert.notEqual(existing.email, s.recipient.email);
	const [user] = await f.admin.select().from(t.auth_user).where(eq(t.auth_user.id, existing.user));
	assert.equal(user!.email_verified, true);
	const confirmations = () => f.admin.$count(t.mail, eq(t.mail.purpose, "email_verification"));
	const queued = await confirmations();

	const result = await f.invitations.accept(existing.session, i.claim);
	assert.equal(result.accountId, existing.id);
	const seats = await f.admin
		.select({ plant: t.seat.plant_id, role: t.seat.role })
		.from(t.seat)
		.where(and(eq(t.seat.account_id, existing.id), isNull(t.seat.ended_at)));
	assert.deepEqual(seats, [{ plant: s.w.id, role: "member" }]);
	assert.equal(await confirmations(), queued, "no confirmation email is queued");
	const [after] = await f.admin.select().from(t.auth_user).where(eq(t.auth_user.id, existing.user));
	assert.equal(after!.email_verified, true);
});

test("a new account made from an early-access code stays unconfirmed and cannot start a church plant or Discovery until it confirms", async () => {
	const native = f.native("invite_only");
	const staff = { accountId: (await f.account()).id } as unknown as Staff;
	const { code } = await createEarlyAccess(f.db).create(staff, { maxUses: 2, days: 30 });
	const onboarding = createOnboardingProducer({ relationships: async () => {}, enqueue: async () => {} });
	for (const kind of ["plant_precreation", "discovery"] as const) {
		const email = address();
		await register(native, { kind, name: "Early person", email, code });
		const a = await identityOf(email);
		assert.deepEqual([a.verified, a.account.registration_state], [false, "pending_domain"], kind);
		const cookie = await signIn(native, email);
		const { sessionId } = await (await native("get-session", undefined, cookie)).json();
		const context = { session: sessionId, selected: { kind: "account" as const, id: accountId.parse(a.account.id) } };
		const command = {
			requestKey: key(),
			expectedRevision: "1",
			input: kind === "discovery" ? {} : { name: "Harvest Point", confirmed: true },
		};
		const start = () =>
			gatedTransaction(f.db, async (tx) =>
				kind === "discovery"
					? await onboarding.createDiscovery(tx, context, command)
					: await onboarding.createPlant(tx, context, command),
			);
		const setUp = async () => ({
			discoveries: await f.admin.$count(t.discovery, eq(t.discovery.account_id, a.account.id)),
			seats: await liveSeats(eq(t.seat.account_id, a.account.id)),
		});

		const refused = await start();
		assert.equal(refused.status, "refused", kind);
		assert.deepEqual(await setUp(), { discoveries: 0, seats: 0 }, kind);
		assert.equal((await identityOf(email)).account.registration_state, "pending_domain");

		await confirm(a.user);
		assert.equal((await start()).status, "ok", kind);
		assert.deepEqual(
			await setUp(),
			kind === "discovery" ? { discoveries: 1, seats: 0 } : { discoveries: 0, seats: 1 },
			kind,
		);
	}
});
