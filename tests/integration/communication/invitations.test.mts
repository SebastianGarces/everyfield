import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "../../../packages/contracts/node_modules/zod/index.js";
import { sql, type SQL } from "../../../packages/db/src/query.ts";
import { notificationCategory, notificationChannels } from "../../../packages/contracts/src/settings/values.ts";
import { fixture } from "../identity/invitations-support.mts";
import { resendRecorder } from "./resend-recorder.mts";
import { unusedOutbox } from "../../support/unused-outbox.mts";
import { queuedMailTransport } from "../../../apps/web/src/server/mail/transport.ts";
import { createMailService, runDueMail } from "../../../packages/domain/src/jobs/mail.ts";
import { scheduledJobs } from "../../../apps/web/src/server/jobs/scheduled.ts";
import { INVITATION_MAIL } from "../../../apps/web/src/server/invitations/index.ts";
import { gatedTransaction } from "../../../packages/domain/src/operations/writes.ts";
import { firstRow, rowsFrom, type Fixture, type Row } from "./communication-support.mts";

let f: Fixture;
const rows = <R extends Row = Row>(query: SQL) => rowsFrom<R>(f, query);

before(async () => {
	f = await fixture();
});
after(() => f?.close());

async function updatesOff(accountId: string) {
	for (const category of notificationCategory.options.filter((name) => notificationChannels(name).includes("email")))
		await f.admin
			.execute(sql`INSERT INTO notification_preference (id, account_id, category, channel, enabled, unsubscribe_revision)
			VALUES (${randomUUID()}, ${accountId}, ${category}, 'email', false, 1)`);
}
const textMail = z.object({ to: z.string(), text: z.string() });
const sentTo = (address: string) => f.effects.filter((effect) => effect.to === address);

test("AC:CASE-NTF-013 the scheduled runner hands a seat and a residency invitation to the email service when the invitee turned off update emails", async () => {
	const resend = resendRecorder();
	f.setTransport(
		queuedMailTransport(
			{
				keys: {
					encryptionKey: Buffer.alloc(32, 7),
					addressKey: Buffer.alloc(32, 9),
					from: "church@resend.dev",
					origin: "https://app.example.test",
					optOutKeys: null,
				},
				apiKey: "re_test_key",
				outbox: unusedOutbox,
			},
			resend.fetch,
			{ VERCEL_ENV: "production" },
		),
	);
	const tick = scheduledJobs({
		db: f.db,
		storage: null,
		cleanup: null,
		effects: null,
		digests: null,
		mail: (limit, until) => runDueMail(f.db, f.mail, INVITATION_MAIL, limit, until),
	});
	try {
		for (const kind of ["plant", "sending_church"] as const) {
			const s = await f.setup(kind);
			await updatesOff(s.recipient.id);
			const resident = kind === "plant" ? undefined : await f.resident(s.w);
			const actor = await f.actor(s.sender.session);
			const command = {
				requestKey: randomUUID(),
				expectedRevision: "1",
				input: resident
					? { organization: s.w, personId: resident, recipientEmail: s.recipient.email }
					: { workspace: s.w, role: "member", recipientEmail: s.recipient.email },
			};
			const made = await (resident
				? f.invitations.inviteResident(actor, command)
				: f.invitations.invite(actor, command));
			resend.take();
			const response = await tick();
			assert.equal(response.status, 200);
			assert.equal((await response.json()).mailed, 1, `${kind}: the runner claimed one invitation`);
			const calls = resend.take();
			assert.equal(calls.length, 1, `${kind}: one call to the email service`);
			const call = firstRow(calls);
			assert.equal(call.method, "POST");
			assert.equal(call.path, "/emails");
			const body = textMail.parse(call.body);
			assert.equal(body.to, s.recipient.email);
			assert.match(body.text, kind === "plant" ? /^.+ invited you to .+\n/ : /invited you to link your account/);
			const mail = firstRow(
				await rows(sql`SELECT m.purpose, m.state, m.provider_message_id, r.provider_key FROM mail m
				JOIN mail_request_member mm ON mm.mail_id = m.id JOIN mail_request r ON r.id = mm.request_id
				WHERE m.logical_key = ${`invitation/${made.invitation.invitationId}/1`}`),
			);
			assert.equal(call.idempotencyKey, mail.provider_key);
			assert.deepEqual(
				{ purpose: mail.purpose, state: mail.state, id: mail.provider_message_id },
				{
					purpose: kind === "plant" ? "seat_invitation" : "relationship_invitation",
					state: "accepted",
					id: [...resend.emails.keys()].at(-1),
				},
			);
		}
		const s = await f.setup("plant");
		await f.admin.execute(
			sql`UPDATE job SET state = 'succeeded' WHERE kind = 'mail' AND state IN ('ready', 'retry_wait')`,
		);
		const organizationMail = createMailService({
			db: f.db,
			encryptionKey: randomBytes(32),
			addressKey: randomBytes(32),
			from: "connections@example.test",
			authorize: async (_tx, list) => new Set(list.map((m) => m.id)),
			transport: {
				send: async () => ({ kind: "refused", retryable: true }),
				lookup: async () => ({ kind: "unknown" }),
			},
		});
		const other = await gatedTransaction(f.db, (tx) =>
			organizationMail.enqueue(tx, {
				owner: { kind: "plant", id: s.w.id },
				purpose: "relationship_invitation",
				logicalKey: `relationship/${randomUUID()}/${randomUUID()}`,
				recipient: null,
				address: s.recipient.email,
				content: { subject: "Connect", text: "Connect" },
				operation: null,
				notice: null,
				eligibleAt: new Date().toISOString(),
			}),
		);
		const response = await tick();
		assert.equal((await response.json()).mailed, 0);
		assert.deepEqual(resend.take(), []);
		assert.deepEqual(await rows(sql`SELECT state FROM mail WHERE id = ${other}`), [{ state: "pending" }]);
	} finally {
		f.setTransport(null);
	}
});

test("AC:CASE-NTF-011 an invitation to an address blocked after a bounce is not sent, not queued and names the reason", async () => {
	for (const kind of ["plant", "sending_church"] as const) {
		const s = await f.setup(kind);
		const eventId = randomUUID();
		await f.admin
			.execute(sql`INSERT INTO provider_event(id,event_key,message_id,kind,occurred_at,received_at,payload_hash,safe_payload)
			VALUES(${eventId},${"seed-" + eventId},${"seed-" + eventId},'bounced',clock_timestamp(),clock_timestamp(),'x','{"hard_bounce":true}'::jsonb)`);
		await f.admin.execute(sql`INSERT INTO suppression(address_hash,reason,source_event_id,suppressed_at)
			VALUES(${f.addressHash(s.recipient.email)},'hard_bounce',${eventId},clock_timestamp())`);
		const resident = kind === "plant" ? undefined : await f.resident(s.w);
		const actor = await f.actor(s.sender.session);
		const command = {
			requestKey: randomUUID(),
			expectedRevision: "1",
			input: resident
				? { organization: s.w, personId: resident, recipientEmail: s.recipient.email }
				: { workspace: s.w, role: "member", recipientEmail: s.recipient.email },
		};
		await assert.rejects(
			resident ? f.invitations.inviteResident(actor, command) : f.invitations.invite(actor, command),
			(error) => {
				assert.ok(error instanceof Error && "code" in error);
				assert.equal(error.code, "address_blocked");
				return true;
			},
		);
		await f.dispatch();
		assert.deepEqual(sentTo(s.recipient.email), []);
		assert.deepEqual(
			await rows(sql`SELECT id FROM invitation WHERE tenant_id = ${s.w.id} AND recipient_email = ${s.recipient.email}`),
			[],
		);
		assert.deepEqual(
			await rows(
				sql`SELECT id FROM mail WHERE tenant_id = ${s.w.id} AND purpose IN ('seat_invitation', 'relationship_invitation')`,
			),
			[],
		);
		const pending = await f.invitations.list(actor, { workspace: s.w });
		assert.deepEqual(pending.items, []);
	}
});

function churchClockText(at: Date, zone: string, abbreviation: string) {
	const part = Object.fromEntries(
		new Intl.DateTimeFormat("en-US", {
			timeZone: zone,
			weekday: "short",
			month: "short",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit",
			hour12: true,
		})
			.formatToParts(at)
			.map((p) => [p.type, p.value]),
	);
	return `${part.weekday} ${part.month} ${part.day} · ${part.hour}:${part.minute} ${part.dayPeriod} ${abbreviation}`;
}

test("a seat invitation email shows its expiry in the church's own time and a Review invitation button", async () => {
	const cases = [
		{
			kind: "plant",
			zone: "America/Chicago",
			abbreviation: "CT",
			role: "member",
			name: "Synthetic plant",
			says: "a Member",
		},
		{
			kind: "plant",
			zone: "America/Chicago",
			abbreviation: "CT",
			role: "admin",
			name: "Synthetic plant",
			says: "an Admin",
		},
		{
			kind: "sending_church",
			zone: "America/Denver",
			abbreviation: "MT",
			role: "admin",
			name: "Synthetic organization",
			says: "an Admin",
		},
	] as const;
	for (const c of cases) {
		const w = await f.workspace(c.kind, { timezone: c.zone }),
			sender = await f.account(),
			recipient = await f.account("pending_domain");
		await f.seat(sender, w);
		const made = await f.invitations.invite(await f.actor(sender.session), {
			requestKey: randomUUID(),
			expectedRevision: "1",
			input: { workspace: w, role: c.role, recipientEmail: recipient.email },
		});
		await f.dispatch();
		const sent = sentTo(recipient.email);
		assert.equal(sent.length, 1, `${c.zone} ${c.role}: one email`);
		const { text, html } = firstRow(sent);
		const expires = churchClockText(new Date(made.invitation.expiresAt), c.zone, c.abbreviation);
		const title = `Synthetic person invited you to ${c.name}`;
		const does =
			c.role === "admin" ? "As an Admin, you help run the church" : "As a Member, you can see the launch plan";
		assert.ok(text.startsWith(`${title}\n\nEveryfield is where a church planting team`), text);
		assert.ok(new RegExp(`\n\n${does}[^\n]*\n\nAccept invitation: `).test(text), text);
		assert.ok(
			html.includes(`<title>${title}</title>`) && html.includes(`>${title}</h1>`),
			"the HTML names the inviter and church",
		);
		assert.equal(firstRow(sent).subject, title);
		assert.ok(text.includes(`This invitation expires ${expires}.`), `${expires} in ${text}`);
		const role = c.role === "admin" ? "Admin" : "Member";
		const emphasized = does.replace(role, `<strong>${role}</strong>`);
		assert.ok(html.includes(`>${emphasized}`), "the HTML emphasizes the role and says what it does");
		assert.ok(html.includes(`This invitation expires ${expires}.`), `${expires} in the HTML`);
		for (const part of [text, html]) assert.doesNotMatch(part, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
		const code = made.invitation.code!;
		assert.match(code, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
		const [, link] = text.match(/^Accept invitation: (http:\/\/invitation\.example\.test\/join\/[A-Z0-9]{6})$/m) ?? [];
		assert.equal(
			link,
			`http://invitation.example.test/join/${code}`,
			"the text part carries the full link on its own line",
		);
		assert.ok(text.includes(`Or enter this code when you sign up: ${code}`), "the text part carries the code");
		assert.ok(html.includes(`>${code}<`), "the HTML shows the code");
		const buttons = [...html.matchAll(/<a data-email-action href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
		assert.deepEqual(
			buttons.map(([, href, label]) => [href?.replaceAll("&amp;", "&"), label]),
			[[link, "Accept invitation"]],
		);
		assert.equal(html.replace(/href="[^"]*"/g, "").includes("/join/"), false, "no bare URL in the HTML");
		const described = await f.invitations.describe({ proof: code });
		assert.equal(described.status === "pending" && described.invitationId, made.invitation.invitationId);
	}
});
