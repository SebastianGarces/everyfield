import { sql as querySql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { randomUUID } from "node:crypto";
import { RequestActor } from "../../../packages/domain/src/access/index.ts";
import { nameOrganization } from "../../../packages/domain/src/identity/index.ts";
import { createOnboardingProducer, readOnboardingEntry } from "../../../packages/domain/src/onboarding/index.ts";
import { sessionResult } from "../../../packages/contracts/src/identity/index.ts";
import { fixture, signIn, cookie, password } from "./support.mts";
let f: Awaited<ReturnType<typeof fixture>>;
before(async () => {
	f = await fixture();
});
after(async () => {
	if (f) await f.close();
});

async function rows(email: string) {
	const found = await f.db.execute(querySql`SELECT a.registration_state AS state,a.registration_kind AS kind,
 (SELECT count(*)::int FROM seat s WHERE s.account_id=a.id) AS seats,
 (SELECT count(*)::int FROM plant) AS plants,
 (SELECT count(*)::int FROM discovery d WHERE d.account_id=a.id) AS discoveries,
 (SELECT coalesce(json_agg(json_build_object('kind',o.kind,'name',o.name,'role',s.role,'live',s.ended_at IS NULL)),'[]')
  FROM seat s JOIN organization o ON o.id=s.organization_id WHERE s.account_id=a.id) AS organizations,
 (SELECT coalesce(json_agg(e.action ORDER BY e.action),'[]') FROM audit_event e WHERE e.actor_id=a.id
  AND e.tenant_id IN (SELECT organization_id FROM seat WHERE account_id=a.id)) AS events
 FROM account a JOIN auth_user u ON u.id=a.auth_user_id WHERE u.email=${email}`);
	return found.rows;
}

async function verify(email: string) {
	await f.dispatch();
	const link = f.effects.find((v) => v.to === email && v.text.startsWith("Verify your email"));
	assert.ok(link);
	const proof = new URL(link.text.match(/https?:\/\/\S+/)![0]).searchParams.get("token");
	assert.ok(proof);
	assert.deepEqual(await (await f.req("verify-email", { proof })).json(), { status: "email_verified" });
}

async function session() {
	const login = await signIn(f, email);
	assert.equal(login.status, 200);
	const c = cookie(login);
	assert.ok(c);
	return c;
}
let email = "";

for (const [n, kind, accountKind, organizationName] of [
	[1, "sending_church", "sending_church", "Grace Sending Church"],
	[2, "sending_network", "network", "Harbor Church Network"],
] as const)
	test(`INV-identity ONB-3${n + 1}: ${kind} sign-up provisions its organization and Owner seat once, after the email is confirmed`, async () => {
		f.setIp(`127.0.0.7${n}`);
		email = `${kind}@example.test`;
		const registered = await f.req("register", {
			kind,
			name: "Synthetic Director",
			organizationName: `  ${organizationName} `,
			email,
			password,
			requestKey: randomUUID(),
		});
		assert.deepEqual(await registered.json(), { status: "signed_in", next: "/onboarding" });
		const pending = [
			{
				state: "pending_domain",
				kind: accountKind,
				seats: 0,
				plants: 0,
				discoveries: 0,
				organizations: [],
				events: [],
			},
		];
		assert.deepEqual(await rows(email), pending);

		const early = await session();
		const status = await (await f.req("registration-status", undefined, early)).json();
		assert.equal(status.status, "pending_domain");
		assert.deepEqual(await (await f.req("resume-registration", { requestKey: randomUUID() }, early)).json(), status);
		assert.deepEqual(await rows(email), pending);

		await verify(email);
		const later = await session();
		const resume = { requestKey: randomUUID() };
		const resumed = await Promise.all(
			[later, early, later, early].map((c, i) =>
				f.req("resume-registration", i ? { requestKey: randomUUID() } : resume, c).then((r) => r.json()),
			),
		);
		assert.deepEqual(resumed, Array(4).fill({ status: "active", accountId: status.accountId }));
		const provisioned = [
			{
				state: "active",
				kind: accountKind,
				seats: 1,
				plants: 0,
				discoveries: 0,
				organizations: [{ kind, name: organizationName, role: "owner", live: true }],
				events: ["identity.domain_accepted", "membership.created"],
			},
		];
		assert.deepEqual(await rows(email), provisioned);

		assert.deepEqual(await (await f.req("resume-registration", resume, later)).json(), resumed[0]);
		const again = await session();
		assert.deepEqual(
			await (await f.req("resume-registration", { requestKey: randomUUID() }, again)).json(),
			resumed[0],
		);
		assert.deepEqual(await rows(email), provisioned);

		const current = await (await f.req("get-session", undefined, again)).json();
		const actor = await RequestActor.resolve(f.runtime, current.sessionId);
		const context = actor instanceof RequestActor ? actor.actor.context : null;
		assert.deepEqual(context?.kind === "seat" ? { kind: context.owner.kind, role: context.role } : null, {
			kind: "organization",
			role: "owner",
		});
	});

const onboarding = createOnboardingProducer({ relationships: async () => {}, enqueue: async () => {} });
async function entryFor(c: string, verified: boolean) {
	const s = sessionResult.parse(await (await f.req("get-session", undefined, c)).json());
	assert.notEqual(s.status, "unauthenticated");
	const actor = s.status === "unauthenticated" ? null : await RequestActor.resolve(f.runtime, s.sessionId);
	const authority = actor instanceof RequestActor ? actor : null;
	return {
		sessionId: s.status === "unauthenticated" ? "" : s.sessionId,
		entry: await readOnboardingEntry(f.runtime, onboarding, s, authority, verified),
	};
}
async function storedName(address: string) {
	const found = await f.db.execute(querySql`SELECT a.registration_organization_name AS name
 FROM account a JOIN auth_user u ON u.id=a.auth_user_id WHERE u.email=${address}`);
	return found.rows[0]?.name;
}

for (const [n, kind, accountKind, organizationName] of [
	[1, "sending_church", "sending_church", "Cedar Sending Church"],
	[2, "sending_network", "network", "Lakes Church Network"],
] as const)
	test(`INV-identity ONB-68: a ${kind} account that signed up with no stored name confirms its email, names its organization once on onboarding and is provisioned once`, async () => {
		f.setIp(`127.0.0.8${n}`);
		email = `legacy-${kind}@example.test`;
		const registered = await f.req("register", {
			kind,
			name: "Synthetic Director",
			organizationName: "Discarded Name",
			email,
			password,
			requestKey: randomUUID(),
		});
		assert.deepEqual(await registered.json(), { status: "signed_in", next: "/onboarding" });
		await f.db.execute(querySql`UPDATE account a SET registration_organization_name=NULL FROM auth_user u
 WHERE u.id=a.auth_user_id AND u.email=${email}`);
		const pending = [
			{
				state: "pending_domain",
				kind: accountKind,
				seats: 0,
				plants: 0,
				discoveries: 0,
				organizations: [],
				events: [],
			},
		];

		const early = await session();
		const unconfirmed = await entryFor(early, false);
		assert.deepEqual(unconfirmed.entry, { kind: "confirm_email" });
		assert.equal(await nameOrganization(f.runtime, unconfirmed.sessionId, { organizationName }), "pending_domain");
		assert.deepEqual(await rows(email), pending);

		await verify(email);
		const later = await session();
		const status = await (await f.req("resume-registration", { requestKey: randomUUID() }, later)).json();
		assert.equal(status.status, "pending_domain");
		const confirmed = await entryFor(later, true);
		assert.deepEqual(confirmed.entry, { kind: "organization_name", organization: accountKind });
		assert.deepEqual(await rows(email), pending);

		for (const organizationName of ["", "   ", "x".repeat(201)])
			assert.equal(await nameOrganization(f.runtime, confirmed.sessionId, { organizationName }), "invalid");
		assert.equal(await nameOrganization(f.runtime, confirmed.sessionId, {}), "invalid");
		assert.deepEqual(await rows(email), pending);
		assert.deepEqual((await entryFor(later, true)).entry, confirmed.entry);

		const typed = { organizationName: `  ${organizationName} ` };
		const sessions = [confirmed.sessionId, (await entryFor(early, true)).sessionId];
		const named = await Promise.all(
			[0, 1, 0, 1].map((i) => nameOrganization(f.runtime, sessions[i]!, i ? { ...typed } : typed)),
		);
		assert.deepEqual(named, Array(4).fill("active"));
		const provisioned = [
			{
				state: "active",
				kind: accountKind,
				seats: 1,
				plants: 0,
				discoveries: 0,
				organizations: [{ kind, name: organizationName, role: "owner", live: true }],
				events: ["identity.domain_accepted", "membership.created"],
			},
		];
		assert.deepEqual(await rows(email), provisioned);
		assert.equal(await storedName(email), null);

		assert.equal(await nameOrganization(f.runtime, confirmed.sessionId, { organizationName: "Second Name" }), "active");
		const again = await session();
		const reopened = await entryFor(again, true);
		assert.deepEqual(reopened.entry, { kind: "elsewhere", reason: "organization" });
		assert.equal(await nameOrganization(f.runtime, reopened.sessionId, typed), "active");
		assert.deepEqual(await rows(email), provisioned);
		assert.deepEqual(await (await f.req("resume-registration", { requestKey: randomUUID() }, again)).json(), {
			status: "active",
			accountId: status.accountId,
		});
	});
