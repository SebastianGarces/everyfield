import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { closeDatabase } from "../../../packages/db/src/client.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { churchDay, dateText, owner, sessionId, zoneAbbr } from "../../../packages/contracts/src/common/index.ts";
import { RequestActor, type WriteTx } from "../../../packages/domain/src/access/index.ts";
import { executeWrites, gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { testDatabase } from "../../support/test-database.mts";
import { seeds } from "../../support/fixture.mts";
import { resendRecorder } from "../communication/resend-recorder.mts";
import { unusedOutbox } from "../../support/unused-outbox.mts";
import { queuedMailTransport } from "../../../apps/web/src/server/mail/transport.ts";
import { settingsMail, settingsMailPass } from "../../../apps/web/src/features/settings/mail.ts";
import { identityMailEnqueue, identityMailPass } from "../../../apps/web/src/server/identity/index.ts";
import { createMailService } from "../../../packages/domain/src/jobs/mail.ts";
import { scheduledJobs } from "../../../apps/web/src/server/jobs/scheduled.ts";
import { onboardingMailPass, onboardingMount } from "../../../apps/web/src/features/onboarding/mount.ts";
import {
	current as organizationMount,
	organizationMailPass,
} from "../../../apps/web/src/features/organizations/mount.ts";

const database = await testDatabase({ prefix: "t127", roles: { runtime: ["runtime"], auth: ["auth"] }, max: 6 });
const { admin } = database;
const db = database.pools.runtime;
const seed = seeds(admin);
const hex = () => randomBytes(32).toString("hex");
Object.assign(process.env, {
	IDENTITY_DATABASE_URL: database.logins.runtime.url.href,
	IDENTITY_AUTH_DATABASE_URL: database.logins.auth.url.href,
	IDENTITY_ORIGIN: "https://app.example.test",
	IDENTITY_SECRET: hex(),
	IDENTITY_MAIL_KEY: hex(),
	IDENTITY_ADDRESS_KEY: hex(),
	IDENTITY_MAIL_FROM: "everyfield@example.test",
});
const resend = resendRecorder();
const ready = {
	keys: {
		encryptionKey: Buffer.from(process.env.IDENTITY_MAIL_KEY!, "hex"),
		addressKey: Buffer.from(process.env.IDENTITY_ADDRESS_KEY!, "hex"),
		from: process.env.IDENTITY_MAIL_FROM!,
		origin: process.env.IDENTITY_ORIGIN!,
		optOutKeys: null,
	},
	apiKey: "re_test_key",
	outbox: unusedOutbox,
};
const transport = () => queuedMailTransport(ready, resend.fetch, { VERCEL_ENV: "production" });

type Body = { status: string; mailed: number; steps: Record<string, { status: string; count?: unknown }> };
async function tick(mountMail: Parameters<typeof scheduledJobs>[0]["mountMail"]) {
	const response = await scheduledJobs({
		db,
		storage: null,
		cleanup: null,
		effects: null,
		digests: null,
		mail: null,
		mountMail,
	})();
	return { status: response.status, body: (await response.json()) as Body };
}
const allPasses = () => ({
	identity: identityMailPass(transport()),
	organization: organizationMailPass(transport()),
	settings: settingsMailPass(transport()),
	onboarding: onboardingMailPass(transport()),
});
const mailState = async (key: string) =>
	(await admin.execute(sql`SELECT state FROM mail WHERE logical_key = ${key}`)).rows.map((r) => r.state);

async function planter() {
	const a = { id: randomUUID(), user: randomUUID(), session: randomUUID(), email: `${randomUUID()}@example.test` };
	await admin.execute(
		sql`INSERT INTO auth_user(id,name,email,email_verified) VALUES(${a.user},'Synthetic',${a.email},true)`,
	);
	await admin.execute(
		sql`INSERT INTO account(id,auth_user_id,registration_kind,registration_state) VALUES(${a.id},${a.user},'planter','active')`,
	);
	await admin.execute(
		sql`INSERT INTO auth_session(id,user_id,token,expires_at) VALUES(${a.session},${a.user},${hex()},clock_timestamp()+interval '1 day')`,
	);
	return a;
}

async function connection() {
	const plant = owner.parse(await seed.plant({ name: "Harvest Point" }));
	const actor = await seed.actor(plant as never, "owner");
	const church = owner.parse(await seed.organization("sending_church", { name: "First Church" }));
	const m = organizationMount()!;
	const session = sessionId.parse(actor.session);
	const run = <T,>(body: (tx: WriteTx) => Promise<T>) =>
		gatedTransaction(m.db, async (tx) => {
			if (!(await RequestActor.claimWrite(tx, session, plant))) throw Error("unavailable");
			return body(tx);
		});
	const invite = (recipientEmail: string) =>
		run((tx) =>
			m.adapter["associations.invite"](tx, session, plant, {
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { pair: { kind: "plant", subject: plant, organization: church }, recipientEmail },
			}),
		);
	const resendInvitation = (invitationId: string, expectedRevision: string) =>
		run((tx) =>
			m.adapter["associations.resendInvitation"](tx, session, plant, {
				requestKey: randomUUID(),
				expectedRevision,
				input: { invitationId },
			}),
		);
	return { invite, resendInvitation };
}

const BRANDED = '<table role="presentation"><tr><td>Everyfield</td></tr></table>';
const expiryLine = async (invitationId: string, at: Date) => {
	const [{ zone }] = (
		await admin.execute(
			sql`SELECT p.timezone AS zone FROM relationship_invitation r JOIN plant p ON p.id=r.plant_id WHERE r.invitation_id=${invitationId}`,
		)
	).rows as [{ zone: string }];
	return `This request works until ${dateText(churchDay(at, zone))} (${zoneAbbr(zone, at)}).`;
};

before(() => resend.take());
after(async () => {
	const pools = (globalThis as Record<symbol, Map<string, Parameters<typeof closeDatabase>[0]>>)[
		Symbol.for("everyfield.web.pools")
	];
	await Promise.all([...(pools?.values() ?? [])].map((pool) => closeDatabase(pool)));
	await database.close();
});

test("INV-mount-mail: one tick sends the identity, relationship, settings and onboarding mail each mount queued, through that mount's own rule", async () => {
	const reader = await seed.actor(null);
	const enqueueIdentity = identityMailEnqueue();
	const identity = (purpose: "password_reset" | "email_verification", account = reader) => {
		const logicalKey = `${purpose}/${createHash("sha256").update(randomUUID()).digest("hex")}`;
		return db
			.transaction((tx) =>
				enqueueIdentity(tx, {
					accountId: account.id,
					address: account.email,
					purpose,
					logicalKey,
					subject: purpose === "password_reset" ? "Reset your password" : "Verify your email",
					text: `${purpose} link https://app.example.test/${purpose}?token=x`,
					...(purpose === "email_verification" ? { html: BRANDED } : {}),
				}),
			)
			.then(() => logicalKey);
	};
	const reset = await identity("password_reset");
	const verification = await identity("email_verification");
	const moved = await seed.actor(null);
	const stale = await identity("password_reset", moved);
	await admin.execute(sql`UPDATE auth_user SET email = ${"moved-" + moved.email} WHERE id = ${moved.user}`);

	const invitee = `${randomUUID()}@example.test`;
	const invitation = await (await connection()).invite(invitee);
	assert.equal(invitation.status, "pending");

	const changer = await seed.actor(null);
	const newAddress = `${randomUUID()}@example.test`;
	await admin.execute(sql`INSERT INTO identity_proof(account_id,purpose,token_hash,proposed_email,expires_at)
		VALUES(${changer.id},'email_change',${hex()},${newAddress},clock_timestamp()+interval '1 hour')`);
	const settings = settingsMail()!;
	const correlationId = randomUUID();
	await gatedTransaction(db, async (tx) => {
		const writes: Parameters<typeof executeWrites>[1][number][] = [];
		await settings.deliverVerification(tx, { accountId: changer.id, address: newAddress, token: "t-" + hex() }, writes);
		await settings.securityNotice(
			tx,
			{ accountId: changer.id, address: changer.email, action: "password_changed", correlationId },
			writes,
		);
		await executeWrites(tx, writes);
	});

	const founder = await planter();
	const onboarding = onboardingMount()!;
	await gatedTransaction(onboarding.db, (tx) =>
		onboarding.producer.createPlant(
			tx,
			{ session: founder.session, selected: { kind: "account", id: founder.id } } as never,
			{
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: { name: "Harvest Point", locality: { city: "Boston" }, timeZone: "America/Chicago", confirmed: true },
			} as never,
		),
	);

	const permissive = createMailService({
		db,
		encryptionKey: Buffer.from(process.env.IDENTITY_MAIL_KEY!, "hex"),
		addressKey: Buffer.from(process.env.IDENTITY_ADDRESS_KEY!, "hex"),
		from: "other@example.test",
		authorize: async (_tx, list) => new Set(list.map((m) => m.id)),
	});
	const foreign = [`invitation/${randomUUID()}/1`];
	const association = `association/${randomUUID()}/1/${reader.id}`;
	for (const logicalKey of [...foreign, association])
		await gatedTransaction(db, (tx) =>
			permissive.enqueue(tx, {
				owner: { kind: "account", id: reader.id },
				purpose: "discovery_receipt",
				logicalKey,
				recipient: reader.id,
				address: reader.email,
				content: { subject: "Other", text: "Other" },
				operation: null,
				notice: null,
				eligibleAt: new Date().toISOString(),
			}),
		);

	resend.take();
	const { status, body } = await tick(allPasses());
	assert.equal(status, 200);
	assert.equal(body.status, "ok");
	assert.equal(body.mailed, 0, "the invitation step's count is unchanged and its pass is not configured here");
	assert.deepEqual(body.steps.mail, { status: "skipped" });
	assert.deepEqual(body.steps.messages, { status: "skipped" });
	assert.deepEqual(body.steps["identity-mail"], { status: "ok", count: 3 });
	assert.deepEqual(body.steps["organization-mail"], { status: "ok", count: 1 });
	assert.deepEqual(body.steps["settings-mail"], { status: "ok", count: 2 });
	assert.deepEqual(body.steps["onboarding-mail"], { status: "ok", count: 2 });

	const calls = resend.take();
	const sent = (to: string, subject: string | RegExp) =>
		calls.filter((c) => {
			const b = c.body as { to: string; subject: string };
			return b.to === to && (typeof subject === "string" ? b.subject === subject : subject.test(b.subject));
		});
	assert.equal(calls.length, 7, "seven mails reached the email service");
	assert.equal(sent(reader.email, "Reset your password").length, 1, "password_reset/");
	assert.deepEqual(
		sent(reader.email, "Verify your email").map((c) => (c.body as { html: string }).html),
		[BRANDED],
		"email_verification/ goes out with its own HTML part",
	);
	assert.equal(sent(invitee, /asks to connect Harvest Point with First Church$/).length, 1, "relationship/");
	assert.equal(sent(newAddress, /./).length, 1, "email-change/");
	assert.equal(sent(changer.email, "Your Everyfield password changed").length, 1, "security/");
	assert.equal(sent(founder.email, "Your church is set up").length, 1, "onboarding/");
	assert.equal(sent(reader.email, "Other").length, 1, "association/");
	assert.deepEqual(sent(moved.email, /./), [], "a rejected identity mail is not handed to the email service");

	for (const key of [reset, verification]) assert.deepEqual(await mailState(key), ["accepted"]);
	assert.deepEqual(await mailState(stale), ["cancelled"]);
	for (const key of foreign) assert.deepEqual(await mailState(key), ["pending"], `${key} is claimed by no new pass`);
	assert.deepEqual(await mailState(association), ["accepted"]);

	const [request] = sent(invitee, /./);
	const requestText = (request!.body as { text: string }).text;
	assert.ok(
		requestText.includes(await expiryLine(invitation.invitationId, new Date(invitation.expiresAt))),
		requestText,
	);
	assert.ok(!requestText.includes("(UTC)"), requestText);

	const quiet = await tick(undefined);
	for (const name of ["identity-mail", "organization-mail", "settings-mail", "onboarding-mail"])
		assert.deepEqual(quiet.body.steps[name], { status: "skipped" });
	assert.equal(quiet.status, 200);
});

test("INV-mount-mail: the relationship mount sends only relationship invitations to a typed address, nothing else under its keys", async () => {
	const reader = await seed.actor(null);
	const permissive = createMailService({
		db,
		encryptionKey: Buffer.from(process.env.IDENTITY_MAIL_KEY!, "hex"),
		addressKey: Buffer.from(process.env.IDENTITY_ADDRESS_KEY!, "hex"),
		from: "other@example.test",
		authorize: async (_tx, list) => new Set(list.map((m) => m.id)),
	});
	const queued = [
		{ purpose: "relationship_invitation", recipient: reader.id },
		{ purpose: "discovery_receipt", recipient: null },
	] as const;
	const keys: string[] = [];
	for (const mail of queued) {
		const logicalKey = `relationship/${randomUUID()}/1`;
		keys.push(logicalKey);
		await db.transaction((tx) =>
			permissive.enqueue(tx, {
				owner: { kind: "account", id: reader.id },
				purpose: mail.purpose,
				logicalKey,
				recipient: mail.recipient,
				address: reader.email,
				content: { subject: "Other", text: "Other" },
				operation: null,
				notice: null,
				eligibleAt: new Date().toISOString(),
			}),
		);
	}
	resend.take();
	const { body } = await tick({ organization: organizationMailPass(transport()) });
	assert.equal(body.steps["organization-mail"]?.status, "ok");
	assert.deepEqual(
		resend.take().filter((c) => (c.body as { to: string }).to === reader.email),
		[],
	);
	for (const key of keys) assert.notDeepEqual(await mailState(key), ["accepted"], key);
});

test("INV-mount-mail: a relationship invitation resent on day 29 restarts its 30 days in the result and the mail", async () => {
	const invitee = `${randomUUID()}@example.test`;
	const c = await connection();
	const made = await c.invite(invitee);
	await tick({ organization: organizationMailPass(transport()) });
	resend.take();
	await admin.execute(
		sql`UPDATE invitation SET created_at = clock_timestamp() - interval '29 days' WHERE id = ${made.invitationId}`,
	);
	const [{ created_at }] = (await admin.execute(sql`SELECT created_at FROM invitation WHERE id = ${made.invitationId}`))
		.rows as [{ created_at: Date | string }];
	const resent = await c.resendInvitation(made.invitationId, made.revision);
	assert.equal(resent.status, "pending");
	const [{ resent_at }] = (await admin.execute(sql`SELECT resent_at FROM invitation WHERE id = ${made.invitationId}`))
		.rows as [{ resent_at: Date | string }];
	const restarted = new Date(new Date(resent_at).getTime() + 30 * 86_400_000);
	assert.equal(resent.expiresAt, restarted.toISOString());

	const { body } = await tick({ organization: organizationMailPass(transport()) });
	assert.deepEqual(body.steps["organization-mail"], { status: "ok", count: 1 });
	const calls = resend.take();
	assert.equal(calls.length, 1);
	const mail = calls[0]!.body as { to: string; text: string };
	assert.equal(mail.to, invitee);
	assert.ok(mail.text.includes(await expiryLine(made.invitationId, restarted)), mail.text);
	const original = new Date(new Date(created_at).getTime() + 30 * 86_400_000);
	assert.ok(!mail.text.includes(await expiryLine(made.invitationId, original)), mail.text);
});

test("BUG-20e713099: a Discovery connection accepted, declined or ended emails the Discovery account and the organization's Owners and puts it in the bell of its Owners and Admins", async () => {
	const org = owner.parse(await seed.organization("sending_church", { name: "First Church" }));
	const [director, staff, member] = await Promise.all([
		seed.actor(org as never, "owner"),
		seed.actor(org as never, "admin"),
		seed.actor(org as never, "member"),
	]);
	const jo = await seed.actor(null, "owner", { user: { name: "Jo Planter" } });
	await admin.execute(sql`INSERT INTO discovery(account_id) VALUES(${jo.id})`);
	const m = organizationMount()!;
	const as = <T,>(
		who: { id: string; session: string },
		selected: unknown,
		body: (tx: WriteTx, s: never) => Promise<T>,
	) =>
		gatedTransaction(m.db, async (tx) => {
			const session = sessionId.parse(who.session);
			if (!(await RequestActor.claimWrite(tx, session, selected as never))) throw Error("unavailable");
			return body(tx, session as never);
		});
	const joOwns = { kind: "account", id: jo.id };
	const pair = { kind: "discovery", accountId: jo.id, organization: org };
	const command = (input: unknown, expectedRevision = "1") => ({ requestKey: randomUUID(), expectedRevision, input });
	const request = async () => {
		resend.take();
		const made = (await as(jo, joOwns, (tx, s) =>
			m.adapter["associations.invite"](tx, s, joOwns as never, command({ pair, recipientEmail: director.email })),
		)) as { invitationId: string };
		await tick({ organization: organizationMailPass(transport()) });
		const [mail] = resend.take().filter((c) => (c.body as { to: string }).to === director.email);
		const url = (mail!.body as { text: string }).text.match(/Review request: (\S+)/)![1]!;
		return { invitationId: made.invitationId, proof: url.split("#")[1]! };
	};
	const receipts = async () => {
		await tick({ onboarding: onboardingMailPass(transport()) });
		return resend
			.take()
			.map((c) => c.body as { to: string; subject: string; from: string })
			.map((b) => [b.to, b.subject, b.from])
			.sort();
	};
	const bell = async (title: string) =>
		(
			await admin.execute(
				sql`SELECT recipient_id FROM notice WHERE tenant_id=${org.id} AND title=${title} ORDER BY recipient_id`,
			)
		).rows.map((r) => r.recipient_id);
	const owners = [director.id, staff.id].sort();
	const mailed = (subject: string) =>
		[jo.email, director.email].map((to) => [to, subject, "Everyfield <everyfield@example.test>"]).sort();

	const first = await request();
	await as(director, org, (tx, s) =>
		m.adapter["associations.acceptInvitation"](tx, s, org as never, command({ ...first, decision: "accept" })),
	);
	assert.deepEqual(await receipts(), mailed("Jo Planter and First Church are now connected on Everyfield"));
	assert.deepEqual(await bell("Connected: Jo Planter"), owners);

	const [link] = (await admin.execute(sql`SELECT id FROM affiliation WHERE account_id=${jo.id} AND ended_at IS NULL`))
		.rows as [{ id: string }];
	await as(director, org, (tx, s) =>
		m.adapter["associations.end"](
			tx,
			s,
			org as never,
			command({ relationshipId: link.id, pair, confirmed: true, reason: null }),
		),
	);
	assert.deepEqual(await receipts(), mailed("Jo Planter and First Church are no longer connected"));
	assert.deepEqual(await bell("Connection ended: Jo Planter"), owners);

	const second = await request();
	await as(director, org, (tx, s) =>
		m.adapter["associations.declineInvitation"](
			tx,
			s,
			org as never,
			command({ invitationId: second.invitationId, decision: "decline" }),
		),
	);
	assert.deepEqual(await receipts(), mailed("First Church declined Jo Planter's connection request"));
	assert.deepEqual(await bell("Connection request declined: Jo Planter"), owners);
	assert.ok(!owners.includes(member.id));
});
