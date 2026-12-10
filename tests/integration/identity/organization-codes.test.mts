import "../platform/setup.mts";
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { fixture, key, type Fixture } from "./invitations-support.mts";
import { and, eq, isNull, sql } from "../../../packages/db/src/query.ts";
import * as t from "../../../packages/db/src/schema/tables.ts";
import { accountId, sessionId, type Owner } from "../../../packages/contracts/src/common/index.ts";
import type { OrganizationCode } from "../../../packages/contracts/src/identity/index.ts";
import {
	createOrganizationCode,
	readOrganizationCodes,
	revokeOrganizationCode,
} from "../../../packages/domain/src/organizations/codes.ts";
import { OrganizationRefusal } from "../../../packages/domain/src/organizations/core.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { carriedChoices } from "../../../packages/contracts/src/onboarding/index.ts";
import type { OnboardingContext } from "../../../packages/contracts/src/onboarding/server.ts";
import type { WriteTx } from "../../../packages/domain/src/access/session.ts";
import { auditTransaction, gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";

let f: Fixture;
before(async () => {
	f = await fixture();
});
after(async () => {
	await f?.close();
});

const PASSWORD = "Synthetic-code-password-2";
const CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
let ips = 0;
const nextIp = () => `127.0.41.${++ips}`;
const onboarding = createOnboardingProducer({ relationships: async () => {}, enqueue: async () => {} });

type Session = string;
async function asOrganization<T>(
	session: Session,
	selected: Owner,
	body: (tx: WriteTx, session: never, selected: Owner) => Promise<T>,
) {
	const authority = await f.actor(session);
	return auditTransaction(f.db, async (tx) => {
		if (!(await authority.bind(tx, selected))) throw new OrganizationRefusal("unavailable");
		return body(tx, authority.session as never, selected);
	});
}

async function organization(kind: "sending_church" | "sending_network" = "sending_network") {
	const w = await f.workspace(kind, { name: kind === "sending_network" ? "Harvest Network" : "First Church" });
	const owner = await f.account();
	await f.seat(owner, w, "owner");
	const selected = { kind: "organization", id: w.id, organizationKind: kind } as Owner;
	const create = (maxUses = 25, days = 30, session = owner.session) =>
		asOrganization(session, selected, (tx, s, o) =>
			createOrganizationCode(tx, s, o, { requestKey: key(), expectedRevision: "1", input: { maxUses, days } }),
		);
	const revoke = (made: OrganizationCode, session = owner.session) =>
		asOrganization(session, selected, (tx, s, o) =>
			revokeOrganizationCode(tx, s, o, {
				requestKey: key(),
				expectedRevision: "1",
				input: { codeId: made.codeId },
			}),
		);
	const list = async (session = owner.session) => {
		const authority = await f.actor(session);
		return gatedTransaction(f.db, (tx) => {
			authority.observe(tx);
			return readOrganizationCodes(tx, authority.session, selected);
		});
	};
	return { w, owner, selected, create, revoke, list };
}

async function register(native: ReturnType<Fixture["native"]>, body: Record<string, unknown>, ip = nextIp()) {
	const email = key() + "@example.test";
	const response = await native(
		"register",
		{ kind: "plant_precreation", name: "Coded planter", email, password: PASSWORD, requestKey: key(), ...body },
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

async function setUp(native: ReturnType<Fixture["native"]>, email: string, kind: "plant" | "discovery") {
	const [row] = await f.admin
		.select({ user: t.auth_user.id, id: t.account.id, state: t.account.registration_state })
		.from(t.auth_user)
		.innerJoin(t.account, eq(t.account.auth_user_id, t.auth_user.id))
		.where(eq(t.auth_user.email, email));
	assert.equal(row!.state, "pending_domain");
	await f.admin.update(t.auth_user).set({ email_verified: true }).where(eq(t.auth_user.id, row!.user));
	const signedIn = await native("sign-in/email", { email, password: PASSWORD });
	assert.equal(signedIn.status, 200);
	const cookie = signedIn.headers
		.getSetCookie()
		.map((v) => v.split(";")[0])
		.join("; ");
	const { sessionId: session } = (await (await native("get-session", undefined, cookie)).json()) as {
		sessionId: string;
	};
	const context = {
		session: sessionId.parse(session),
		selected: { kind: "account" as const, id: accountId.parse(row!.id) },
	};
	const command = {
		requestKey: key(),
		expectedRevision: "1",
		input: kind === "discovery" ? {} : { name: "Cedar Hill Church", timeZone: "America/Chicago", confirmed: true },
	};
	const made = await gatedTransaction(f.db, async (tx) =>
		kind === "discovery"
			? onboarding.createDiscovery(tx, context, command)
			: onboarding.createPlant(tx, context, command),
	);
	assert.equal(made.status, "ok", JSON.stringify(made));
	return { accountId: row!.id, made, context };
}

const links = (organizationId: string) =>
	f.admin
		.select()
		.from(t.affiliation)
		.where(and(eq(t.affiliation.organization_id, organizationId), isNull(t.affiliation.ended_at)));

test("an organization Owner or Admin creates a code with many uses; a Member and a church plant Owner cannot", async () => {
	const o = await organization("sending_church");
	const made = await o.create();
	assert.match(made.code, CODE);
	assert.deepEqual([made.maxUses, made.uses, made.state, made.revokedAt], [25, [], "open", null]);
	assert.equal(new Date(made.expiresAt).getTime() - new Date(made.createdAt).getTime(), 30 * 86_400_000);

	const admin = await f.account();
	await f.seat(admin, o.w, "admin");
	const byAdmin = await o.create(500, 365, admin.session);
	assert.deepEqual([byAdmin.maxUses, byAdmin.state], [500, "open"]);
	assert.deepEqual(
		(await o.list(admin.session))?.items.map((i) => i.codeId),
		[byAdmin.codeId, made.codeId],
	);

	await assert.rejects(o.create(1, 30), (e) => e instanceof Error && e.name === "ZodError");
	await assert.rejects(o.create(501, 30), (e) => e instanceof Error && e.name === "ZodError");
	await assert.rejects(o.create(25, 366), (e) => e instanceof Error && e.name === "ZodError");

	const member = await f.account();
	await f.seat(member, o.w, "member");
	await assert.rejects(o.create(25, 30, member.session), OrganizationRefusal);
	await assert.rejects(o.revoke(made, member.session), OrganizationRefusal);
	assert.equal(await o.list(member.session), null);

	const plant = await f.setup("plant");
	const plantOwner = await f.actor(plant.sender.session);
	await assert.rejects(
		auditTransaction(f.db, async (tx) => {
			if (!(await plantOwner.bind(tx, plant.w))) throw new OrganizationRefusal("unavailable");
			return createOrganizationCode(tx, plantOwner.session, plant.w, {
				requestKey: key(),
				expectedRevision: "1",
				input: { maxUses: 25, days: 30 },
			});
		}),
		OrganizationRefusal,
	);
	assert.equal((await o.list())?.items.length, 2);
	const { rows } = await f.admin.execute(
		sql`SELECT count(*)::int AS n FROM audit_event WHERE strpos(audit_event::text, ${made.code}) > 0`,
	);
	assert.equal((rows[0] as { n: number }).n, 0, "the code is in no audit row");
});

test("a new account made with an organization code confirms its email, sets up a church plant and is connected at once, sharing every category", async () => {
	const native = f.native("invite_only");
	const o = await organization("sending_network");
	const made = await o.create(25, 30);
	assert.deepEqual(await native.resolveCode(` ${made.code.toLowerCase().replace(/(...)/, "$1 ")}`, nextIp()), {
		status: "organization",
		code: made.code,
		organizationName: "Harvest Network",
	});

	const r = await register(native, { code: made.code.toLowerCase() });
	assert.deepEqual([r.status, r.answer, r.accounts], [200, { status: "signed_in", next: "/onboarding" }, 1]);
	await native.deliver();
	assert.equal(
		native.identityMail.filter((m) => m.address === r.email && m.purpose === "email_verification").length,
		1,
	);
	assert.equal((await links(o.w.id)).length, 0, "no connection before setup");

	const { accountId: id, made: plant } = await setUp(native, r.email, "plant");
	assert.ok(plant.status === "ok" && plant.value.status === "created");
	const [link] = await links(o.w.id);
	assert.ok(link);
	assert.equal(link.plant_id, plant.value.plant.id);
	assert.deepEqual(
		[
			link.share_people,
			link.share_meetings,
			link.share_tasks,
			link.share_ministry_teams,
			link.share_wiki,
			link.share_activity,
			link.shared_findings,
			link.share_foundations,
		],
		[true, true, true, true, true, true, true, false],
	);

	const history = await f.admin
		.select()
		.from(t.audit_event)
		.where(and(eq(t.audit_event.subject_id, link.id), eq(t.audit_event.action, "affiliation.approved")));
	assert.equal(history.length, 1);
	assert.deepEqual(
		[history[0]!.kind, (history[0]!.metadata as { pair: { kind: string } }).pair.kind],
		["accept", "plant"],
	);
	const notices = await f.admin
		.select()
		.from(t.notice)
		.where(and(eq(t.notice.tenant_id, o.w.id), eq(t.notice.source_record_id, link.id)));
	assert.deepEqual(
		notices.map((n) => [n.recipient_id, n.title]),
		[[o.owner.id, "Connected: Cedar Hill Church"]],
	);

	const listed = (await o.list())!.items.find((i) => i.codeId === made.codeId)!;
	assert.deepEqual(
		listed.uses.map((u) => [u.displayName, u.email]),
		[["Coded planter", r.email]],
	);
	const [use] = await f.admin.select().from(t.organization_code_use).where(eq(t.organization_code_use.account_id, id));
	assert.equal(use!.affiliation_id, link.id);
});

test("a new account made with an organization code that picks Discovery is connected when Discovery starts, with foundations sharing off", async () => {
	const native = f.native("invite_only");
	const o = await organization("sending_church");
	const made = await o.create(2, 30);
	const r = await register(native, { kind: "discovery", code: made.code });
	assert.deepEqual([r.status, r.answer], [200, { status: "signed_in", next: "/onboarding" }]);
	const { accountId: id, made: discovery } = await setUp(native, r.email, "discovery");
	const [link] = await links(o.w.id);
	assert.deepEqual([link?.account_id, link?.plant_id, link?.share_foundations], [id, null, false]);
	assert.ok(discovery.status === "ok" && discovery.value.status === "active");
	assert.deepEqual(
		discovery.value.profile.relationships.map((r) => r.relationshipId),
		[link!.id],
	);
	const notices = await f.admin
		.select()
		.from(t.notice)
		.where(and(eq(t.notice.tenant_id, o.w.id), eq(t.notice.source_record_id, link!.id)));
	assert.deepEqual(
		notices.map((n) => n.title),
		["Connected: Coded planter"],
	);
});

test("a used-up, expired, revoked or wrong organization code gets the same answer as a wrong code, and revoking keeps earlier connections", async () => {
	const native = f.native("invite_only");
	const o = await organization();
	const usedUp = await o.create(2, 30);
	for (let n = 0; n < 2; n++) assert.equal((await register(native, { code: usedUp.code })).status, 200);
	assert.equal((await o.list())!.items.find((i) => i.codeId === usedUp.codeId)?.state, "used");

	const revoked = await o.create(5, 30);
	const before = await register(native, { code: revoked.code });
	assert.equal(before.status, 200);
	await setUp(native, before.email, "plant");
	assert.equal((await o.revoke(revoked)).state, "revoked");
	const kept = await links(o.w.id);
	assert.equal(kept.length, 1, "the connection made before the revoke stays active");

	const expired = await o.create(5, 1);
	await f.admin
		.update(t.organization_code)
		.set({ created_at: sql`clock_timestamp()-interval '2 days'`, expires_at: sql`clock_timestamp()-interval '1 day'` })
		.where(eq(t.organization_code.id, expired.codeId));
	assert.equal((await o.list())!.items.find((i) => i.codeId === expired.codeId)?.state, "expired");

	let wrong = "K7M2QX";
	while ((await native.resolveCode(wrong, nextIp())).status !== "invalid") wrong = wrong.slice(1) + wrong[0];
	const guesses = async () =>
		new Map(
			(
				await f.admin
					.select({ state: t.admission_attempt.state, n: sql<number>`count(*)::int` })
					.from(t.admission_attempt)
					.where(eq(t.admission_attempt.kind, "invitation_code"))
					.groupBy(t.admission_attempt.state)
			).map((row) => [row.state, row.n]),
		);
	const answers = new Set<string>();
	for (const [name, code] of Object.entries({
		wrong,
		usedUp: usedUp.code,
		revoked: revoked.code,
		expired: expired.code,
	})) {
		const ip = nextIp();
		const earlier = await guesses();
		assert.deepEqual(await native.resolveCode(code, ip), { status: "invalid" }, name);
		const r = await register(native, { code }, ip);
		const later = await guesses();
		const spent = [...later].map(([state, n]) => [state, n - (earlier.get(state) ?? 0)]).filter(([, n]) => n);
		answers.add(JSON.stringify([r.status, r.answer, r.accounts, spent.sort()]));
	}
	assert.equal(answers.size, 1, "each miss answers the same and spends the guess budget the same way");
	const [status, answer, accounts, spent] = JSON.parse([...answers][0]!);
	assert.deepEqual([status, answer, accounts], [400, { code: "invalid_code", details: {}, retry: "never" }, 0]);
	assert.ok(spent.length > 0, "a miss is written to the guess budget");
	assert.equal((await links(o.w.id)).length, 1);
});

test("two sign-ups racing for the last use of an organization code make exactly one account", async () => {
	const native = f.native("invite_only");
	const o = await organization();
	const made = await o.create(2, 30);
	assert.equal((await register(native, { code: made.code })).status, 200);
	const raced = await Promise.all([register(native, { code: made.code }), register(native, { code: made.code })]);
	assert.deepEqual(raced.map((r) => [r.status, r.accounts]).sort(), [
		[200, 1],
		[400, 0],
	]);
	assert.equal(raced.find((r) => r.status === 400)!.answer.code, "invalid_code");
	const listed = (await o.list())!.items.find((i) => i.codeId === made.codeId)!;
	assert.deepEqual([listed.state, listed.uses.length], ["used", 2]);
	assert.equal(
		await f.admin.$count(
			t.organization_code_use,
			and(eq(t.organization_code_use.code_id, made.codeId), isNull(t.organization_code_use.account_id)),
		),
		0,
		"no half-made use is left",
	);
});

test("an organization code makes only a church plant or Discovery account, and a refused kind spends no use", async () => {
	const native = f.native("invite_only");
	const o = await organization();
	const made = await o.create(2, 30);
	const r = await register(native, { kind: "sending_church", organizationName: "Other Church", code: made.code });
	assert.deepEqual([r.status, r.answer.code, r.accounts], [422, "invalid_input", 0]);
	assert.equal((await o.list())!.items.find((i) => i.codeId === made.codeId)?.uses.length, 0);
});

test("starting over from an unconfirmed account frees its organization code use, and a confirmed account keeps it", async () => {
	const native = f.native("invite_only");
	const o = await organization();
	const made = await o.create(2, 30);
	const used = async () => (await o.list())!.items.find((i) => i.codeId === made.codeId)!.uses.length;
	const signIn = async (email: string) =>
		(await native("sign-in/email", { email, password: PASSWORD })).headers
			.getSetCookie()
			.map((v) => v.split(";")[0])
			.join("; ");
	const typo = await register(native, { code: made.code });
	assert.equal(typo.status, 200);
	assert.equal(await used(), 1);
	const left = await native("start-over", {}, await signIn(typo.email));
	assert.deepEqual([left.status, await left.json()], [200, { status: "signed_out", code: made.code }]);
	assert.equal(await used(), 0);

	const fixed = await register(native, { code: made.code });
	assert.equal(fixed.status, 200);
	await setUp(native, fixed.email, "plant");
	const confirmed = await native("start-over", {}, await signIn(fixed.email));
	assert.deepEqual(await confirmed.json(), { status: "signed_out", code: null });
	assert.equal(await used(), 1);
	assert.equal((await links(o.w.id)).length, 1);
});

const EVERY = {
	people: true,
	meetings: true,
	tasks: true,
	ministry_teams: true,
	wiki: true,
	activity: true,
	shared_findings: true,
};
const NONE = Object.fromEntries(Object.keys(EVERY).map((k) => [k, false]));
const sharingOf = (l: typeof t.affiliation.$inferSelect) => ({
	people: l.share_people,
	meetings: l.share_meetings,
	tasks: l.share_tasks,
	ministry_teams: l.share_ministry_teams,
	wiki: l.share_wiki,
	activity: l.share_activity,
	shared_findings: l.shared_findings,
});

async function codedDiscovery(native: ReturnType<Fixture["native"]>, o: Awaited<ReturnType<typeof organization>>) {
	const made = await o.create(2, 30);
	const r = await register(native, { kind: "discovery", code: made.code });
	return { ...(await setUp(native, r.email, "discovery")), email: r.email, codeId: made.codeId };
}

async function invitedDiscoveryLink(account: string, organizationId: string) {
	const [link] = await f.admin
		.insert(t.affiliation)
		.values({
			account_id: account,
			organization_id: organizationId,
			accepted_at: sql`clock_timestamp()-interval '1 minute'`,
			share_people: false,
			share_meetings: false,
			share_tasks: false,
			share_ministry_teams: false,
			share_wiki: false,
			share_activity: false,
			shared_findings: false,
		})
		.returning();
	return link!;
}

async function profileOf(context: OnboardingContext) {
	const read = await gatedTransaction(f.db, (tx) => onboarding.getDiscoveryProfile(tx, context, {}));
	assert.ok(read.status === "ok" && read.value.status === "active", JSON.stringify(read));
	return read.value.profile;
}

type Profile = Awaited<ReturnType<typeof profileOf>>;
function conversion(
	profile: Profile,
	ending: string[] = [],
	choicesOf: (r: Profile["relationships"][number]) => Record<string, boolean> = carriedChoices,
) {
	return {
		requestKey: key(),
		expectedRevision: profile.revision,
		input: {
			discoveryId: profile.discoveryId,
			name: "Cedar Hill Church",
			timeZone: "America/Chicago",
			confirmed: true,
			relationships: profile.relationships
				.filter((r) => !ending.includes(r.organization.id))
				.map((r) => ({
					relationshipId: r.relationshipId,
					organization: r.organization,
					expectedRelationshipRevision: r.revision,
					expectedConsentRevision: r.consentRevision,
					choices: choicesOf(r),
				})),
			ended: profile.relationships
				.filter((r) => ending.includes(r.organization.id))
				.map((r) => ({
					relationshipId: r.relationshipId,
					organization: r.organization,
					expectedRelationshipRevision: r.revision,
				})),
		},
	};
}
const convert = (context: OnboardingContext, command: unknown) =>
	gatedTransaction(f.db, (tx) => onboarding.convertDiscovery(tx, context, command));
const plantLinks = (plantId: string) => f.admin.select().from(t.affiliation).where(eq(t.affiliation.plant_id, plantId));

test("a Discovery account made with an organization code becomes a church plant connected to that organization with every category shared; an invited Discovery link carries over with nothing shared", async () => {
	const native = f.native("invite_only");
	const o = await organization("sending_network");
	const invitedBy = await organization("sending_church");
	const d = await codedDiscovery(native, o);
	const invited = await invitedDiscoveryLink(d.accountId, invitedBy.w.id);
	const [coded] = await links(o.w.id);

	const profile = await profileOf(d.context);
	assert.deepEqual(
		profile.relationships.map((r) => [r.organization.id, r.fromCode, r.choices]).sort(),
		[
			[o.w.id, true, NONE],
			[invitedBy.w.id, false, NONE],
		].sort(),
	);

	const before = await f.admin.$count(t.plant);
	const sharingInvited = conversion(profile, [], (r) =>
		r.organization.id === invitedBy.w.id ? EVERY : carriedChoices(r),
	);
	const refused = await convert(d.context, sharingInvited);
	assert.deepEqual([refused.status, refused.status === "refused" && refused.error.code], ["refused", "unavailable"]);
	assert.equal(await f.admin.$count(t.plant), before, "a refused conversion makes no church");

	const converted = await convert(d.context, conversion(profile));
	assert.ok(converted.status === "ok" && converted.value.status === "converted", JSON.stringify(converted));
	const plant = converted.value.plant.id;
	assert.deepEqual(
		converted.value.relationships.map((r) => [r.organization.id, r.choices]).sort(),
		[
			[o.w.id, EVERY],
			[invitedBy.w.id, NONE],
		].sort(),
	);
	const stored = await plantLinks(plant);
	assert.deepEqual(
		stored.map((l) => [l.organization_id, l.ended_at, sharingOf(l), l.share_foundations]).sort(),
		[
			[o.w.id, null, EVERY, false],
			[invitedBy.w.id, null, NONE, false],
		].sort(),
	);
	const discoveryLinks = await f.admin
		.select({ id: t.affiliation.id, ended: t.affiliation.ended_at })
		.from(t.affiliation)
		.where(eq(t.affiliation.account_id, d.accountId));
	assert.deepEqual(
		discoveryLinks.map((l) => [l.id, l.ended !== null]).sort(),
		[
			[coded!.id, true],
			[invited.id, true],
		].sort(),
	);

	const kept = stored.find((l) => l.organization_id === o.w.id)!;
	const history = await f.admin
		.select()
		.from(t.audit_event)
		.where(and(eq(t.audit_event.subject_id, kept.id), eq(t.audit_event.action, "affiliation.approved")));
	assert.deepEqual(
		history.map((h) => [h.kind, (h.metadata as { pair: { kind: string } }).pair.kind]),
		[["accept", "plant"]],
	);
	const listed = (await o.list())!.items.find((i) => i.codeId === d.codeId)!;
	assert.deepEqual(
		listed.uses.map((u) => [u.displayName, u.email]),
		[["Coded planter", d.email]],
	);
});

test("a Discovery planter who ends the organization-code connection at conversion gets a church with no connection to that organization", async () => {
	const native = f.native("invite_only");
	const o = await organization("sending_church");
	const d = await codedDiscovery(native, o);
	const profile = await profileOf(d.context);
	const converted = await convert(d.context, conversion(profile, [o.w.id]));
	assert.ok(converted.status === "ok" && converted.value.status === "converted", JSON.stringify(converted));
	assert.deepEqual(converted.value.relationships, []);
	assert.deepEqual(await plantLinks(converted.value.plant.id), []);
	assert.deepEqual(await links(o.w.id), []);
});

test("a conversion that keeps an organization-code connection the organization ended after the profile read is refused as stale and makes no church; converting again keeps nothing", async () => {
	const native = f.native("invite_only");
	const o = await organization("sending_network");
	const d = await codedDiscovery(native, o);
	const profile = await profileOf(d.context);
	const [coded] = await links(o.w.id);
	await f.admin
		.update(t.affiliation)
		.set({ ended_at: sql`clock_timestamp()`, revision: sql`${t.affiliation.revision}+1` })
		.where(eq(t.affiliation.id, coded!.id));

	const plants = await f.admin.$count(t.plant);
	const stale = await convert(d.context, conversion(profile));
	assert.deepEqual([stale.status, stale.status === "refused" && stale.error.code], ["refused", "unavailable"]);
	assert.equal(await f.admin.$count(t.plant), plants);
	assert.equal(await f.admin.$count(t.affiliation, eq(t.affiliation.organization_id, o.w.id)), 1);

	const fresh = await profileOf(d.context);
	assert.deepEqual(fresh.relationships, []);
	const converted = await convert(d.context, conversion(fresh));
	assert.ok(converted.status === "ok" && converted.value.status === "converted", JSON.stringify(converted));
	assert.deepEqual(await plantLinks(converted.value.plant.id), []);
});
