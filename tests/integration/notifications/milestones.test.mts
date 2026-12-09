import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import * as S from "../organizations/support.mts";
import * as Q from "../../../packages/contracts/src/organizations/index.ts";
import { RequestActor } from "../../../packages/domain/src/access/session.ts";
import { createNotificationProducer } from "../../../packages/domain/src/notifications/index.ts";
import { createMailService } from "../../../packages/domain/src/jobs/mail.ts";
import { authorizeNoticeMail, authorizeNotificationMail } from "../../../packages/domain/src/jobs/notice-mail.ts";
import {
	MAIL_PASSES,
	runDueMail,
	type AuthorizeMail,
	type MailTransport,
} from "../../../packages/domain/src/jobs/mail.ts";
import { createLaunchWriter } from "../../../packages/domain/src/launch/index.ts";
import { createNotificationWorker } from "../../../apps/web/src/features/notifications/worker.ts";
import { scheduledJobs } from "../../../apps/web/src/server/jobs/scheduled.ts";

after(S.teardown);
const db = S.runtime;
type Identity = Awaited<ReturnType<typeof S.identity>>;

const keys = { encryptionKey: randomBytes(32), addressKey: randomBytes(32) };
const refused: MailTransport = {
	async send() {
		return { kind: "refused", retryable: true };
	},
	async lookup() {
		return { kind: "unknown" };
	},
};
function service(authorize: AuthorizeMail = authorizeNotificationMail, transport = refused) {
	return createMailService({
		db,
		...keys,
		from: "milestones@example.test",
		origin: "https://everyfield.test",
		authorize,
		transport,
	});
}
const tick = scheduledJobs({
	db,
	storage: null,
	cleanup: null,
	effects: null,
	digests: null,
	mail: null,
	notifications: createNotificationWorker({ mail: service() }),
	now: () => new Date(),
});
async function runTick() {
	const response = await tick();
	const body = await response.json();
	assert.equal(response.status, 200, JSON.stringify(body));
	return body;
}

async function church() {
	const p = await S.tenant("plant", "Harvest");
	const [owner, adminSeat, member, quiet] = [
		await S.identity(p),
		await S.identity(p, "admin"),
		await S.identity(p, "member"),
		await S.identity(p, "admin"),
	];
	await S.db.execute(sql`INSERT INTO notification_preference(account_id,category,channel,enabled,unsubscribe_revision)
		VALUES(${sql.param(quiet.account)},'relationship_milestone','in_app',false,0),
			(${sql.param(quiet.account)},'sharing_milestone','email',false,0)`);
	return { p, owner, admin: adminSeat, member, quiet };
}
async function connect(
	c: Awaited<ReturnType<typeof church>>,
	name: string,
	kind: "sending_network" | "sending_church" = "sending_network",
) {
	const o = await S.tenant(kind, name),
		oa = await S.identity(o);
	const pair = { kind: "plant", subject: c.p, organization: o };
	const i = Q.invitationResult.parse(
		await S.call("associations.invite", c.owner, S.command({ pair, recipientEmail: oa.email })),
	);
	const accepted = Q.acceptedInvitationResult.parse(
		await S.call(
			"associations.acceptInvitation",
			oa,
			S.command({ invitationId: i.invitationId, proof: S.proofs.get(i.invitationId), decision: "accept" }),
		),
	);
	if (accepted.status !== "accepted") throw Error("not accepted");
	return { o, oa, pair, id: accepted.relationship.id };
}
const share = (c: Awaited<ReturnType<typeof church>>, link: Awaited<ReturnType<typeof connect>>) =>
	S.call(
		"privacy.setSharing",
		c.owner,
		S.command({
			plant: c.p,
			organization: link.o,
			relationshipId: link.id,
			category: "wiki",
			enabled: false,
			expectedConsentRevision: "1",
		}),
	);
const end = (c: Awaited<ReturnType<typeof church>>, link: Awaited<ReturnType<typeof connect>>, revision: string) =>
	S.call(
		"associations.end",
		c.owner,
		S.command({ relationshipId: link.id, pair: link.pair, confirmed: true, reason: null }, revision),
	);

const notices = async (source: string, owner: string) =>
	(
		await S.db.execute(sql`SELECT n.recipient_id AS recipient, split_part(n.logical_key,'/',2) AS category,
			split_part(n.logical_key,'/',5) AS occurrence, n.title, n.safe_body AS body, n.tenant_id AS owner,
			n.archived_at IS NULL AS bell, m.state AS mail
			FROM notice n LEFT JOIN mail m ON m.notice_id=n.id
			WHERE n.source_record_id=${sql.param(source)} AND n.tenant_id=${sql.param(owner)}
			ORDER BY n.source_revision, n.recipient_id`)
	).rows;
const jobs = async (affiliation: string) =>
	(
		await S.db.execute(sql`SELECT producer_key, state, error_code FROM job
			WHERE kind='notification' AND subject_record_id=${sql.param(affiliation)} ORDER BY source_revision`)
	).rows.map((r) => [r.producer_key, r.state, r.error_code]);
const feed = createNotificationProducer({ optOutKey: randomBytes(32), now: () => new Date() });
async function bell(who: Identity) {
	const reader = await RequestActor.resolve(db, who.session);
	assert.ok(reader instanceof RequestActor, JSON.stringify(reader));
	const result = await feed.readFeed(db, reader, {});
	assert.equal(result.status, "ok", JSON.stringify(result));
	return result.value.items
		.filter((i) => i.category === "relationship_milestone" || i.category === "sharing_milestone")
		.map((i) => [i.category, i.title])
		.reverse();
}

test("AC:CASE-NTF-009 AC:NOTIFY47-005 the scheduled tick tells the plant's Owners and Admins of an approval, a sharing change and an end, in the bell and by email", async () => {
	const c = await church();
	const link = await connect(c, "North Network");
	const told = [c.owner, c.admin, c.quiet].map((a) => a.account).sort();

	assert.equal((await runTick()).steps.notification.status, "ok");
	const approved = {
		category: "relationship_milestone",
		occurrence: "approved",
		title: "Connection approved: North Network",
		body: "North Network is now connected with your church.",
		owner: c.p.id,
		mail: "pending",
	};
	assert.deepEqual(
		await notices(link.id, c.p.id),
		told.map((recipient) => ({ ...approved, recipient, bell: recipient !== c.quiet.account })),
	);

	assert.equal(Q.mutationResult.parse(await share(c, link)).status, "committed");
	await runTick();
	const sharing = {
		category: "sharing_milestone",
		occurrence: "sharing",
		title: "Sharing changed: North Network",
		body: "What your church shares with North Network changed.",
		owner: c.p.id,
		bell: true,
	};
	assert.deepEqual(
		(await notices(link.id, c.p.id)).slice(3),
		told.map((recipient) => ({ ...sharing, recipient, mail: recipient === c.quiet.account ? null : "pending" })),
	);

	await end(c, link, "2");
	await runTick();
	const ended = {
		category: "relationship_milestone",
		occurrence: "ended",
		title: "Connection ended: North Network",
		body: "Your church's connection with North Network has ended.",
		owner: c.p.id,
		mail: "pending",
	};
	assert.deepEqual(
		(await notices(link.id, c.p.id)).slice(6),
		told.map((recipient) => ({ ...ended, recipient, bell: recipient !== c.quiet.account })),
	);
	assert.deepEqual(await jobs(link.id), [
		["affiliation/approved/1", "succeeded", null],
		["affiliation/sharing/2", "succeeded", null],
		["affiliation/ended/3", "succeeded", null],
	]);

	const all = [
		["relationship_milestone", "Connection approved: North Network"],
		["sharing_milestone", "Sharing changed: North Network"],
		["relationship_milestone", "Connection ended: North Network"],
	];
	assert.deepEqual(await bell(c.owner), all);
	assert.deepEqual(await bell(c.admin), all);
	assert.deepEqual(await bell(c.quiet), [all[1]]);
	assert.deepEqual(await bell(c.member), []);
	assert.deepEqual(await bell(link.oa), [["sharing_milestone", "Sharing changed: Harvest"]]);
	const outside = await S.db.execute(sql`SELECT count(*)::int AS n FROM notice n
		WHERE n.source_record_id=${sql.param(link.id)} AND n.recipient_id=${sql.param(c.member.account)}`);
	assert.equal(outside.rows[0]?.n, 0);
	const mailed = await S.db.execute(sql`SELECT count(*)::int AS n FROM mail
		WHERE recipient_account_id=${sql.param(c.member.account)} AND purpose='notification'`);
	assert.equal(mailed.rows[0]?.n, 0);
});

test("AC:CASE-NTF-009 an occurrence is sent while its fact holds: a sharing change keeps an earlier approval, an end stops it", async () => {
	const c = await church();
	const told = [c.owner, c.admin, c.quiet].map((a) => a.account).sort();
	const kept = await connect(c, "Kept Network");
	await share(c, kept);
	await runTick();
	assert.deepEqual(
		(await notices(kept.id, c.p.id)).map((n) => [n.recipient, n.occurrence]),
		[...told.map((r) => [r, "approved"]), ...told.map((r) => [r, "sharing"])],
	);
	const gone = await connect(c, "Gone Network");
	await end(c, gone, "1");
	await runTick();
	assert.deepEqual(
		(await notices(gone.id, c.p.id)).map((n) => [n.recipient, n.occurrence]),
		told.map((r) => [r, "ended"]),
	);
	assert.deepEqual(await jobs(gone.id), [
		["affiliation/approved/1", "cancelled", "suppressed"],
		["affiliation/ended/2", "succeeded", null],
	]);
});

test("INV-notification-worker: a milestone is sent once when its job fails and retries, or two runs race for it", async () => {
	const c = await church();
	const failing = createNotificationWorker({
		mail: service(async () => {
			throw Error("synthetic mail outage");
		}),
	});
	const link = await connect(c, "Retry Network");
	const error = console.error;
	console.error = () => {};
	try {
		assert.equal(await failing.run(db, new Date().toISOString()), 0);
	} finally {
		console.error = error;
	}
	assert.deepEqual(await jobs(link.id), [["affiliation/approved/1", "retry_wait", "notification_failed"]]);
	assert.deepEqual(await notices(link.id, c.p.id), []);

	await S.db
		.execute(sql`UPDATE job SET next_attempt_at=clock_timestamp()-interval '1 second', eligible_at=clock_timestamp()-interval '1 second'
		WHERE kind='notification' AND subject_record_id=${sql.param(link.id)}`);
	const [a, b] = [createNotificationWorker({ mail: service() }), createNotificationWorker({ mail: service() })];
	const sent = await Promise.all([a.run(db, new Date().toISOString()), b.run(db, new Date().toISOString())]);
	assert.equal(
		sent.reduce((x, y) => x + y, 0),
		1,
	);
	assert.deepEqual(await jobs(link.id), [["affiliation/approved/1", "succeeded", null]]);
	assert.equal((await notices(link.id, c.p.id)).length, 3);
	await runTick();
	assert.equal((await notices(link.id, c.p.id)).length, 3);
});

test("INV-notification-mail: milestone mail goes out only while the recipient holds an Owner or Admin seat and the occurrence holds", async () => {
	const c = await church();
	const link = await connect(c, "Mail Network");
	await runTick();
	const rows = async () =>
		(
			await S.db.execute(sql`SELECT m.id, m.recipient_account_id AS recipient, m.notice_id AS notice FROM mail m
				JOIN notice n ON n.id=m.notice_id WHERE n.source_record_id=${sql.param(link.id)} ORDER BY n.source_revision, m.recipient_account_id`)
		).rows as { id: string; recipient: string; notice: string }[];
	const allowed = async () => {
		const mail = await rows();
		const granted = await S.tx((t) => authorizeNotificationMail(t, mail));
		return mail.filter((m) => granted.has(m.id)).map((m) => m.recipient);
	};
	const approvedMail = [c.owner, c.admin, c.quiet].map((a) => a.account).sort();
	assert.deepEqual(await allowed(), approvedMail);

	await S.db.execute(
		sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${sql.param(c.admin.account)} AND plant_id=${sql.param(c.p.id)}`,
	);
	assert.deepEqual(
		await allowed(),
		approvedMail.filter((r) => r !== c.admin.account),
	);
	await S.db.execute(
		sql`UPDATE seat SET role='member' WHERE account_id=${sql.param(c.quiet.account)} AND plant_id=${sql.param(c.p.id)}`,
	);
	assert.deepEqual(await allowed(), [c.owner.account]);

	await end(c, link, "1");
	await runTick();
	const mail = await rows();
	const granted = await S.tx((t) => authorizeNotificationMail(t, mail));
	const notice = await S.db.execute(
		sql`SELECT id, split_part(logical_key,'/',5) AS occurrence FROM notice WHERE source_record_id=${sql.param(link.id)}`,
	);
	const occurrence = new Map(notice.rows.map((n) => [n.id, n.occurrence]));
	assert.deepEqual(
		mail.filter((m) => granted.has(m.id)).map((m) => [m.recipient, occurrence.get(m.notice)]),
		[[c.owner.account, "ended"]],
	);
});

type Church = Awaited<ReturnType<typeof church>>;
async function overseers(c: Church, name: string, kind: "sending_network" | "sending_church" = "sending_network") {
	const link = await connect(c, name, kind);
	const [admin, member, quiet, ended] = [
		await S.identity(link.o, "admin"),
		await S.identity(link.o, "member"),
		await S.identity(link.o, "admin"),
		await S.identity(link.o, "admin"),
	];
	await S.db.execute(sql`INSERT INTO notification_preference(account_id,category,channel,enabled,unsubscribe_revision)
		VALUES(${sql.param(quiet.account)},'sharing_milestone','email',false,0),
			(${sql.param(quiet.account)},'launch_milestone','email',false,0)`);
	await S.db.execute(
		sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${sql.param(ended.account)} AND organization_id=${sql.param(link.o.id)}`,
	);
	const told = [link.oa, admin, quiet].map((a) => a.account).sort();
	return { ...link, admin, member, quiet, ended, told };
}
const toggle = (
	c: Church,
	link: Awaited<ReturnType<typeof connect>>,
	enabled: boolean,
	revision: string,
	key: ReturnType<typeof randomUUID> = randomUUID(),
) =>
	S.call(
		"privacy.setSharing",
		c.owner,
		S.command(
			{
				plant: c.p,
				organization: link.o,
				relationshipId: link.id,
				category: "wiki",
				enabled,
				expectedConsentRevision: revision,
			},
			revision,
			key,
		),
	);
const told = async (org: string, category: string) =>
	(
		await S.db.execute(sql`SELECT n.recipient_id AS recipient, split_part(n.logical_key,'/',5) AS occurrence, n.title,
			n.safe_body AS body, n.archived_at IS NULL AS bell, (SELECT count(*)::int FROM mail m WHERE m.notice_id=n.id) AS mail
			FROM notice n
			WHERE n.tenant_id=${sql.param(org)} AND split_part(n.logical_key,'/',2)=${category}
			ORDER BY n.source_revision, n.recipient_id`)
	).rows;
const expect = (
	o: Awaited<ReturnType<typeof overseers>>,
	notice: { occurrence: string; title: string; body: string },
) =>
	o.told.map((recipient) => ({
		recipient,
		...notice,
		bell: true,
		mail: recipient === o.quiet.account ? 0 : 1,
	}));
async function overseerBell(who: Identity, category: string) {
	const reader = await RequestActor.resolve(db, who.session);
	assert.ok(reader instanceof RequestActor, JSON.stringify(reader));
	const result = await feed.readFeed(db, reader, { category });
	assert.equal(result.status, "ok", JSON.stringify(result));
	return result.value.items.map((i) => ({ title: i.title, body: i.body, subject: i.subject })).reverse();
}
async function delivered(recipients: readonly Identity[]) {
	const sent: { to: string; subject: string; text: string }[] = [];
	const capture = service(authorizeNoticeMail, {
		async send(payload) {
			sent.push({ to: payload.to, subject: payload.subject, text: payload.text });
			return { kind: "accepted", id: randomUUID() };
		},
		async lookup() {
			return { kind: "unknown" };
		},
	});
	await runDueMail(db, capture, MAIL_PASSES.notice, 500, Date.now() + 60_000);
	return recipients.map((r) => sent.filter((m) => m.to === r.email).map(({ subject, text }) => ({ subject, text })));
}

test("AC:CASE-NTF-009 a sharing change tells each current Owner and Admin of the network and the sending church once, as the church plant's change", async () => {
	const c = await church();
	const net = await overseers(c, "North Network");
	const grace = await overseers(c, "Grace Church", "sending_church");
	await runTick();
	const plant = { kind: "church_plant", id: c.p.id };
	const changed = (org: string) => ({
		occurrence: "sharing",
		title: "Sharing changed: Harvest",
		body: `The church plant Harvest changed what it shares with ${org}.`,
	});

	const off = randomUUID();
	assert.equal(Q.mutationResult.parse(await toggle(c, net, false, "1", off)).status, "committed");
	await runTick();
	assert.deepEqual(await told(net.o.id, "sharing_milestone"), expect(net, changed("North Network")));
	assert.deepEqual(await overseerBell(net.admin, "sharing_milestone"), [
		{
			title: "Sharing changed: Harvest",
			body: "The church plant Harvest changed what it shares with North Network.",
			subject: plant,
		},
	]);
	const link = `https://everyfield.test/network/plants/${c.p.id}`;
	const [ownerMail, adminMail, quietMail] = await delivered([net.oa, net.admin, net.quiet]);
	for (const mail of [ownerMail, adminMail]) {
		assert.equal(mail?.length, 1, JSON.stringify(mail));
		assert.equal(mail[0]?.subject, "Sharing changed: Harvest");
		assert.ok(mail[0]?.text.includes(changed("North Network").body), mail[0]?.text);
		assert.ok(mail[0]?.text.includes(link), mail[0]?.text);
	}
	assert.deepEqual(quietMail, []);

	await toggle(c, net, false, "1", off);
	await runTick();
	assert.equal((await told(net.o.id, "sharing_milestone")).length, 3);

	assert.equal(Q.mutationResult.parse(await toggle(c, net, true, "2")).status, "committed");
	await runTick();
	assert.deepEqual(await told(net.o.id, "sharing_milestone"), [
		...expect(net, changed("North Network")),
		...expect(net, changed("North Network")),
	]);
	assert.equal((await overseerBell(net.oa, "sharing_milestone")).length, 2);

	await toggle(c, net, true, "3");
	await runTick();
	assert.equal((await told(net.o.id, "sharing_milestone")).length, 6);
	assert.deepEqual(await told(grace.o.id, "sharing_milestone"), []);

	assert.equal(Q.mutationResult.parse(await toggle(c, grace, false, "1")).status, "committed");
	await runTick();
	assert.deepEqual(await told(grace.o.id, "sharing_milestone"), expect(grace, changed("Grace Church")));
	assert.deepEqual(await overseerBell(grace.oa, "sharing_milestone"), [
		{
			title: "Sharing changed: Harvest",
			body: "The church plant Harvest changed what it shares with Grace Church.",
			subject: plant,
		},
	]);
	for (const who of [net.member, net.ended, grace.member, grace.ended])
		assert.deepEqual(await overseerBell(who, "sharing_milestone"), []);
	const outside = await S.db.execute(sql`SELECT count(*)::int AS n FROM notice
		WHERE recipient_id = ANY(${sql.param([net.member, net.ended, grace.member, grace.ended].map((a) => a.account))}::uuid[])`);
	assert.equal(outside.rows[0]?.n, 0);

	const gone = await overseers(c, "Gone Network");
	await runTick();
	await toggle(c, gone, false, "1");
	await end(c, gone, "2");
	await runTick();
	assert.deepEqual(await told(gone.o.id, "sharing_milestone"), []);
});

const launches = createLaunchWriter({ notices: async () => undefined });
async function launch(c: Church, change: { date?: string; reason?: string }, expectedRevision: string, key?: string) {
	const actor = await RequestActor.resolve(db, c.owner.session);
	assert.ok(actor instanceof RequestActor, JSON.stringify(actor));
	const request = { requestKey: key ?? randomUUID(), expectedRevision };
	const result = change.date
		? await launches.schedule(db, actor, { ...request, input: { date: change.date, reason: change.reason ?? null } })
		: await launches.postpone(db, actor, { ...request, input: { reason: change.reason ?? null } });
	assert.equal(result.status, "ok", JSON.stringify(result));
	return result.status === "ok" ? result.value.outcome : null;
}

test("AC:CASE-NTF-009 setting, moving and postponing Launch Sunday tells each connected organization's current Owners and Admins once, with the new day", async () => {
	const c = await church();
	const net = await overseers(c, "North Network");
	const grace = await overseers(c, "Grace Church", "sending_church");
	const gone = await overseers(c, "Gone Network");
	await end(c, gone, "1");
	const pending = await S.tenant("sending_network", "Pending Network");
	await S.call(
		"associations.invite",
		c.owner,
		S.command({
			pair: { kind: "plant", subject: c.p, organization: pending },
			recipientEmail: (await S.identity(pending)).email,
		}),
	);
	await runTick();
	const set = {
		occurrence: "set",
		title: "Launch Sunday set: Harvest",
		body: "The church plant Harvest set Launch Sunday for Sunday, March 7, 2027.",
	};
	const moved = {
		occurrence: "moved",
		title: "Launch Sunday moved: Harvest",
		body: "The church plant Harvest moved Launch Sunday to Sunday, March 14, 2027.",
	};
	const postponed = {
		occurrence: "postponed",
		title: "Launch Sunday postponed: Harvest",
		body: "The church plant Harvest postponed Launch Sunday. No new day is set yet.",
	};

	const first = randomUUID();
	assert.equal(await launch(c, { date: "2027-03-07" }, "1", first), "changed");
	await runTick();
	assert.deepEqual(await told(net.o.id, "launch_milestone"), expect(net, set));
	assert.deepEqual(await told(grace.o.id, "launch_milestone"), expect(grace, set));
	const [ownerMail, quietMail] = await delivered([net.oa, net.quiet]);
	assert.equal(ownerMail?.length, 1, JSON.stringify(ownerMail));
	assert.equal(ownerMail[0]?.subject, set.title);
	assert.ok(ownerMail[0]?.text.includes(set.body), ownerMail[0]?.text);
	assert.ok(ownerMail[0]?.text.includes(`https://everyfield.test/network/plants/${c.p.id}`), ownerMail[0]?.text);
	assert.deepEqual(quietMail, []);

	assert.equal(await launch(c, { date: "2027-03-07" }, "1", first), "changed");
	assert.equal(await launch(c, { date: "2027-03-07" }, "2"), "noop");
	await runTick();
	assert.deepEqual(await told(net.o.id, "launch_milestone"), expect(net, set));

	assert.equal(await launch(c, { date: "2027-03-14", reason: "The school gym is booked" }, "2"), "changed");
	await runTick();
	assert.equal(await launch(c, { reason: "Pastor ill" }, "3"), "changed");
	await runTick();
	assert.equal(await launch(c, { reason: "Pastor ill" }, "4"), "noop");
	await runTick();

	for (const o of [net, grace])
		assert.deepEqual(await told(o.o.id, "launch_milestone"), [
			...expect(o, set),
			...expect(o, moved),
			...expect(o, postponed),
		]);
	const plant = { kind: "church_plant", id: c.p.id };
	assert.deepEqual(
		await overseerBell(net.admin, "launch_milestone"),
		[set, moved, postponed].map(({ title, body }) => ({ title, body, subject: plant })),
	);
	for (const who of [net.member, net.ended, grace.member, grace.ended, gone.oa, gone.admin])
		assert.deepEqual(await overseerBell(who, "launch_milestone"), []);
	const elsewhere = await S.db.execute(sql`SELECT count(*)::int AS n FROM notice
		WHERE split_part(logical_key,'/',2)='launch_milestone' AND source_record_id=${sql.param(c.p.id)}
			AND tenant_id NOT IN (${sql.param(net.o.id)},${sql.param(grace.o.id)})`);
	assert.equal(elsewhere.rows[0]?.n, 0);
	assert.deepEqual(
		(
			await S.db.execute(sql`SELECT producer_key, state FROM job WHERE kind='notification'
				AND subject_record_id=${sql.param(c.p.id)} ORDER BY source_revision`)
		).rows.map((r) => [r.producer_key, r.state]),
		[
			["launch/set/2/2027-03-07", "succeeded"],
			["launch/moved/3/2027-03-14", "succeeded"],
			["launch/postponed/4", "succeeded"],
		],
	);
});
