import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { codeOf, fixture, key, type Fixture } from "./invitations-support.mts";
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
	assert.deepEqual(await response.json(), { status: "signed_in", next: "/onboarding" });
}
async function signIn(native: Native, email: string) {
	const response = await native("sign-in/email", { email, password: PASSWORD }, undefined, { "x-test-ip": nextIp() });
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

async function seesMemberSeat(session: string, plant: string) {
	const { context } = (await f.actor(session)).actor;
	assert.ok(context.kind === "seat");
	assert.deepEqual(context.owner, { kind: "plant", id: plant });
	assert.equal(context.role, "member");
}

test("INV-invitations: a new invitee confirms a different email, accepts the code and sees their Member seat in the inviting plant", async () => {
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

	const { sessionId } = await (await native("get-session", undefined, cookie)).json();
	await seesMemberSeat(sessionId, s.w.id);

	const listed = await f.invitations.list(await f.actor(s.sender.session), { workspace: s.w });
	const used = listed.used.find((u) => u.invitationId === invitationId);
	assert.ok(used, "the sender's list shows the invitation as used");
	assert.deepEqual([used.joined.displayName, used.joined.email], ["Different joiner", joiner]);
	const [claimed] = await f.admin.select().from(t.invitation).where(eq(t.invitation.id, invitationId));
	assert.equal(Date.parse(used.joined.at), claimed!.acted_at!.getTime());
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
			input: kind === "discovery" ? {} : { name: "Harvest Point", timeZone: "America/Chicago", confirmed: true },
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

		await confirm(a.user);
		assert.equal((await start()).status, "ok", kind);
		assert.deepEqual(
			await setUp(),
			kind === "discovery" ? { discoveries: 1, seats: 0 } : { discoveries: 0, seats: 1 },
			kind,
		);
	}
});

async function confirmedAccount(native: Native) {
	const email = address();
	await register(native, { kind: "discovery", name: "Casey", email });
	const { user, account } = await identityOf(email);
	await confirm(user);
	return { email, id: account.id };
}

test("INV-invitations: a confirmed seatless account signs in, accepts its matching offer without a code and sees its Member seat in the inviting plant", async () => {
	const native = f.native();
	const recipient = await confirmedAccount(native);
	const s = await f.setup();
	s.recipient.email = recipient.email;
	const invitation = await f.invitation(s);
	assert.equal(await liveSeats(eq(t.seat.account_id, recipient.id)), 0);
	const cookie = await signIn(native, recipient.email);
	const { sessionId } = await (await native("get-session", undefined, cookie)).json();
	const offer = (await f.invitations.offered(sessionId))?.offer;
	assert.ok(offer?.status === "pending" && offer.subject.purpose === "seat");
	assert.equal(offer.invitationId, invitation.result.invitation.invitationId);
	const result = await f.invitations.acceptOffered(sessionId, {
		requestKey: key(),
		expectedRevision: offer.revision,
		input: { invitationId: offer.invitationId },
	});
	assert.equal(result.accountId, recipient.id);
	await seesMemberSeat(sessionId, s.w.id);
});

const roles = {
	OW: "Owner",
	AD: "Admin",
	ML: "Member who leads a team",
	MB: "Member",
	OD: "organization director",
	OM: "organization staff member",
	RD: "residency director",
	DS: "Discovery planter",
	RS: "linked resident",
	XT: "another plant's Owner",
	SO: "signed-out visitor",
	TR: "feedback triager",
};
type Role = keyof typeof roles;
type Setup = Awaited<ReturnType<Fixture["setup"]>>;

async function placeActor(role: Role, actor: Awaited<ReturnType<typeof confirmedAccount>>, s: Setup, session: string) {
	await f.admin.update(t.account).set({ registration_state: "active" }).where(eq(t.account.id, actor.id));
	switch (role) {
		case "OW":
			await f.admin.update(t.seat).set({ role: "admin" }).where(eq(t.seat.account_id, s.sender.id));
			return f.seat(actor, s.w, "owner");
		case "AD":
			return f.seat(actor, s.w, "admin");
		case "MB":
			return f.seat(actor, s.w, "member");
		case "ML": {
			await f.seat(actor, s.w, "member");
			const person = key();
			await f.admin.insert(t.person).values({
				id: person,
				tenant_id: s.w.id,
				plant_id: s.w.id,
				linked_account_id: actor.id,
				stage: "leader",
				commitment_state: "unknown",
				adult_classification: "adult",
				pipeline_position: "1",
				display_name: "Casey",
				source: "other",
				created_at: new Date(),
				state: "live",
			});
			await f.admin.insert(t.team).values({
				plant_id: s.w.id,
				name: "Welcome",
				state: "active",
				sort_order: 1,
				leader_person_id: person,
				leader_source: "explicit",
			});
			return;
		}
		case "OD":
		case "OM":
		case "RD": {
			const org = await f.workspace("sending_church");
			const seat = await f.seat(actor, org, role === "OD" ? "owner" : "member");
			if (role === "RD")
				await f.admin.insert(t.development_program).values({
					id: key(),
					organization_id: org.id,
					kind: "residency",
					name: "Residency",
					director_seat_id: seat,
					revision: "1",
				});
			return;
		}
		case "DS":
			return f.admin.insert(t.discovery).values({ id: key(), account_id: actor.id, revision: "1" });
		case "RS": {
			const org = await f.setup("sending_church");
			org.recipient.email = actor.email;
			const { claim } = await f.invitation(org, await f.resident(org.w));
			const link = await f.invitations.respondResident(session, {
				...claim,
				input: { ...claim.input, decision: "accept", choices: { shareFoundations: false, shareMilestones: true } },
			});
			assert.equal(link.status, "accepted");
			return;
		}
		case "XT":
			return f.seat(actor, await f.workspace());
		case "TR":
			return f.admin.insert(t.platform_grant).values({ account_id: actor.id, capability: "feedback_triage" });
		case "SO":
			return;
	}
}

const seatRecords = () => f.admin.select().from(t.seat).orderBy(t.seat.id);
const unavailable = (attempt: Promise<unknown>) =>
	assert.rejects(attempt, (error) => codeOf(error) === "invitation_unavailable");

for (const role of Object.keys(roles) as Role[]) {
	test(`INV-invitations: ${roles[role]} cannot take another person's invitation`, async (ctx) => {
		const native = f.native();
		const s = await f.setup();
		const actor = await confirmedAccount(native);
		const cookie = await signIn(native, actor.email);
		const { sessionId } = await (await native("get-session", undefined, cookie)).json();
		await placeActor(role, actor, s, sessionId);
		if (role === "SO") assert.deepEqual(await (await native("sign-out", {}, cookie)).json(), { status: "signed_out" });
		const jar = role === "SO" ? undefined : cookie;
		const target = await f.invitation(s);
		const invitationId = target.result.invitation.invitationId;

		await ctx.test(
			`INV-invitations: SINV.04.${role} ${roles[role]} cannot join as a new account without the invitation's proof`,
			async () => {
				const other = await f.invitation(await f.setup());
				const before = await seatRecords();
				// Knowing the invitation ID alone does not provide its proof.
				const invalid = invitationId;
				const options = await native("registration-options?invitationProof=" + invalid, undefined, jar);
				assert.deepEqual((await options.json()).invitation, { status: "unavailable" });
				const registration = await native(
					"register",
					{
						kind: "invitation",
						name: "New person",
						email: address(),
						password: PASSWORD,
						invitationProof: invalid,
						requestKey: key(),
					},
					jar,
					{ "x-test-ip": nextIp() },
				);
				assert.deepEqual(await registration.json(), { status: "sign_in_required", refusal: null });
				const resumed = await native("resume-registration", { requestKey: key(), invitationProof: invalid }, jar);
				assert.equal((await resumed.json()).code, role === "SO" ? "unauthenticated" : "invitation_unavailable");
				const scoped = await f.invitations.describe({ proof: other.proof });
				assert.ok(scoped.status === "pending");
				assert.equal(scoped.invitationId, other.result.invitation.invitationId);
				await unavailable(
					f.invitations.accept(sessionId, { ...target.claim, input: { invitationId, proof: other.proof } }),
				);
				assert.deepEqual(await seatRecords(), before);
				assert.equal((await f.invitations.describe({ proof: target.proof })).status, "pending");
			},
		);

		if (role === "DS" || role === "RS") return;
		await ctx.test(
			`INV-invitations: SINV.05.${role} ${roles[role]} cannot see or accept the seatless invitee's sign-in offer`,
			async () => {
				const before = await seatRecords();
				const offer = (await f.invitations.offered(s.recipient.session))?.offer;
				assert.ok(offer?.status === "pending");
				assert.equal(offer.invitationId, invitationId);
				assert.equal(await f.invitations.offered(sessionId), null);
				await unavailable(
					f.invitations.acceptOffered(sessionId, {
						requestKey: key(),
						expectedRevision: offer.revision,
						input: { invitationId },
					}),
				);
				assert.deepEqual(await seatRecords(), before);
				assert.deepEqual((await f.invitations.offered(s.recipient.session))?.offer, offer);
			},
		);
	});
}
