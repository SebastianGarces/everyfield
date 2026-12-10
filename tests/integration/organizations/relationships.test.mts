import { sql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as S from "./support.mts";
import * as Q from "../../../packages/contracts/src/organizations/index.ts";
import { pendingFor, readAnswerableInvitation } from "../../../packages/domain/src/organizations/index.ts";
import { RequestActor } from "../../../packages/domain/src/access/index.ts";
import { accountId } from "../../../packages/contracts/src/common/index.ts";
import { liveAccess } from "../../../packages/domain/src/access/session.ts";
import { createOnboardingProducer } from "../../../packages/domain/src/onboarding/index.ts";
import { sendOnboardingRelationships } from "../../../packages/domain/src/jobs/notifications.ts";
after(S.teardown);
const accepted = (v: unknown) => {
	const r = Q.acceptedInvitationResult.parse(v);
	assert.equal(r.status, "accepted");
	if (r.status !== "accepted") throw Error();
	return r;
};
const pending = (v: unknown) => Q.invitationResult.parse(v);
async function invite(
	a: Awaited<ReturnType<typeof S.identity>>,
	o: Awaited<ReturnType<typeof S.tenant>>,
	recipient: string,
) {
	return pending(
		await S.call(
			"associations.invite",
			a,
			S.command({
				pair: {
					kind: a.selected.kind === "plant" ? "plant" : a.selected.kind === "account" ? "discovery" : "sending_church",
					...(a.selected.kind === "account" ? { accountId: a.account } : { subject: a.selected }),
					organization: o,
				},
				recipientEmail: recipient,
			}),
		),
	);
}
async function approve(i: ReturnType<typeof pending>, a: Awaited<ReturnType<typeof S.identity>>, key = randomUUID()) {
	return accepted(
		await S.call(
			"associations.acceptInvitation",
			a,
			S.command({ invitationId: i.invitationId, proof: S.proofs.get(i.invitationId), decision: "accept" }, "1", key),
		),
	);
}
test("AC:AF-027 approval is exact-addressed, concurrent and replay-safe across all five subject types", async () => {
	const p = await S.tenant("plant"),
		pa = await S.identity(p, "admin"),
		church = await S.tenant("sending_church"),
		network = await S.tenant("sending_network"),
		ca = await S.identity(church, "admin"),
		na = await S.identity(network, "admin");
	const c = await invite(pa, church, ca.email),
		n = await invite(pa, network, na.email),
		key = randomUUID();
	const result = await Promise.all([approve(c, ca, key), approve(c, ca, key), approve(n, na)]);

	assert.equal(
		(
			await S.db.execute(
				sql`SELECT count(*)::int AS n FROM audit_event WHERE subject_id=${sql.param(result[0].relationship.id)}`,
			)
		).rows[0]!.n,
		1,
	);
	assert.equal(
		(
			await S.db.execute(
				sql`SELECT count(*)::int AS n FROM affiliation WHERE plant_id=${sql.param(p.id)} AND ended_at IS NULL`,
			)
		).rows[0]!.n,
		2,
	);
	const cn = await invite(ca, network, na.email);
	assert.equal((await approve(cn, na)).relationship.pair.kind, "sending_church");
	for (const o of [church, network]) {
		const d = await S.identity();
		await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${sql.param(d.account)})`);
		const i = await invite(d, o, o.id === church.id ? ca.email : na.email);
		assert.equal((await approve(i, o.id === church.id ? ca : na)).relationship.pair.kind, "discovery");
		assert.equal(
			(await S.db.execute(sql`SELECT count(*)::int AS n FROM seat WHERE account_id=${sql.param(d.account)}`)).rows[0]!
				.n,
			0,
		);
	}
	const view = Q.sharingResult.parse(await S.call("privacy.getSharing", pa, { plant: p, organization: church }));
	assert.ok("view" in view);
	assert.equal(view.view, "plant_administration");
	if (view.view === "plant_administration")
		assert.deepEqual(view.choices, {
			people: true,
			meetings: true,
			tasks: true,
			ministry_teams: true,
			wiki: true,
			activity: true,
			shared_findings: true,
		});
});
test("AC:ROLE43-016 wrong side, Member, proof, expiry and revoked initiator cannot approve", async () => {
	const p = await S.tenant("plant"),
		pa = await S.identity(p),
		o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		member = await S.identity(o, "member"),
		foreign = await S.identity(await S.tenant("sending_church"));
	const i = await invite(pa, o, oa.email),
		q = S.command({ invitationId: i.invitationId, proof: S.proofs.get(i.invitationId), decision: "accept" });
	for (const a of [pa, member, foreign])
		await assert.rejects(S.call("associations.acceptInvitation", a, q), /unavailable/);
	await assert.rejects(
		S.call("associations.acceptInvitation", oa, S.command({ ...q.input, proof: "wrong" })),
		/unavailable/,
	);
	await S.db.execute(sql`UPDATE seat SET ended_at=clock_timestamp() WHERE account_id=${sql.param(pa.account)}`);
	await assert.rejects(S.call("associations.acceptInvitation", oa, q), /unavailable/);
	await S.db.execute(sql`UPDATE seat SET ended_at=NULL WHERE account_id=${sql.param(pa.account)}`);
	await S.db.execute(
		sql`UPDATE invitation SET created_at=clock_timestamp()-interval '30 days' WHERE id=${sql.param(i.invitationId)}`,
	);
	await assert.rejects(S.call("associations.acceptInvitation", oa, q), /unavailable/);
	assert.equal(
		(await S.db.execute(sql`SELECT count(*)::int AS n FROM affiliation WHERE plant_id=${sql.param(p.id)}`)).rows[0]!.n,
		0,
	);
});
test("AC:AF-022 AC:AF-023 AC:AF-024 AC:AF-025 AC:AF-026 AC:AF-031 AC:AF-034 AC:AF-040 AC:AF-041 ending one pair keeps other links, content and minimal history", async () => {
	const p = await S.tenant("plant"),
		pa = await S.identity(p),
		o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		n = await S.tenant("sending_network");
	const other = await S.affiliation(p, n, true),
		i = await invite(pa, o, oa.email),
		approvalKey = randomUUID(),
		a = await approve(i, oa, approvalKey);
	assert.deepEqual(await approve(i, oa, approvalKey), a);
	const member = await S.identity(p, "member"),
		foreign = await S.identity(await S.tenant("sending_network"));
	const q = S.command({
		relationshipId: a.relationship.id,
		pair: a.relationship.pair,
		confirmed: true,
		reason: "Retained domain reason",
	});
	for (const actor of [member, foreign]) await assert.rejects(S.call("associations.end", actor, q), /unavailable/);
	const r = Q.mutationResult.parse(await S.call("associations.end", oa, q));
	assert.equal(r.status, "committed");
	assert.deepEqual(await S.call("associations.end", oa, q), r);
	await S.call("associations.end", oa, S.command(q.input, "0"));
	const h = Q.relationshipHistoryResult.parse(await S.call("associations.getHistory", pa, { plant: p }));
	assert.equal(h.status, "available");
	if (h.status !== "available") throw Error();
	assert.deepEqual(
		h.activeRelationships.map((r) => r.id),
		[other],
	);
	assert.equal(h.items.length, 2);
	assert.deepEqual(h.items.find((r) => r.event === "ended")?.reason, {
		status: "available",
		value: "Retained domain reason",
	});
	for (const actor of [oa, foreign])
		assert.deepEqual(await S.call("associations.getHistory", actor, { plant: p }), { status: "unavailable" });
	const m = Q.relationshipHistoryResult.parse(await S.call("associations.getHistory", member, { plant: p }));
	if (m.status !== "available") throw Error();
	assert.deepEqual(
		m.items.map((r) => r.reason),
		[{ status: "withheld" }, { status: "withheld" }],
	);
	assert.equal(
		(
			await S.db.execute(
				sql`SELECT count(*)::int AS n FROM seat WHERE account_id=${sql.param(pa.account)} AND ended_at IS NULL`,
			)
		).rows[0]!.n,
		1,
	);
	const audit = await S.db.execute(
		sql`SELECT count(*)::int AS n,bool_and(e.tenant_id IN (coalesce(a.plant_id,a.account_id,a.sending_church_id),a.organization_id)) AS owned,bool_and(NOT(e.metadata ?| ARRAY['body','email','notes'])) AS safe FROM audit_event h JOIN audit_event e ON e.id=h.id JOIN affiliation a ON a.id=e.subject_id WHERE h.subject_id=${sql.param(a.relationship.id)}`,
	);
	assert.deepEqual(audit.rows, [{ n: 2, owned: true, safe: true }]);
	const jobs = async () =>
		(
			await S.db.execute(
				sql`SELECT tenant_id,kind,producer_key,source_revision::text AS revision,state FROM job WHERE subject_record_id=${sql.param(a.relationship.id)} ORDER BY source_revision`,
			)
		).rows;
	const job = (key: string, revision: string) => ({
		tenant_id: p.id,
		kind: "notification",
		producer_key: key,
		revision,
		state: "ready",
	});
	assert.deepEqual(await jobs(), [job("affiliation/approved/1", "1"), job("affiliation/ended/2", "2")]);
	await assert.rejects(approve(i, oa, approvalKey), /unavailable/);
	await assert.rejects(approve(i, oa), /stale_revision|unavailable/);
	const j = await invite(pa, o, oa.email),
		rejoined = await approve(j, oa);
	assert.equal(rejoined.relationship.id, a.relationship.id);
	assert.equal(rejoined.relationship.revision, "3");
	assert.deepEqual(await jobs(), [
		job("affiliation/approved/1", "1"),
		job("affiliation/ended/2", "2"),
		job("affiliation/approved/3", "3"),
	]);
});
test("INV-relationships: invitation rotation, duplicate intents, decline, revoke and rolling limit preserve token boundaries", async () => {
	const p = await S.tenant("plant"),
		pa = await S.identity(p),
		o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		i = await invite(pa, o, oa.email),
		old = S.proofs.get(i.invitationId);
	await assert.rejects(invite(pa, o, oa.email), /pending_invitation/);
	await assert.rejects(invite(pa, await S.tenant("sending_network"), oa.email), /address_pending/);
	await assert.rejects(
		S.call("associations.resendInvitation", pa, S.command({ invitationId: i.invitationId })),
		/resend_cooldown/,
	);
	await S.db.execute(
		sql`UPDATE invitation SET created_at=clock_timestamp()-interval '2 minutes' WHERE id=${sql.param(i.invitationId)}`,
	);
	const r = pending(await S.call("associations.resendInvitation", pa, S.command({ invitationId: i.invitationId })));
	assert.equal(r.revision, "2");
	assert.notEqual(S.proofs.get(i.invitationId), old);
	await assert.rejects(
		S.call(
			"associations.acceptInvitation",
			oa,
			S.command({ invitationId: i.invitationId, proof: old, decision: "accept" }, "2"),
		),
		/unavailable/,
	);
	const d = Q.declinedInvitationResult.parse(
		await S.call(
			"associations.declineInvitation",
			oa,
			S.command({ invitationId: i.invitationId, decision: "decline" }, "2"),
		),
	);
	assert.equal(d.status, "declined");
	const j = await invite(pa, o, oa.email);
	await S.call("associations.revokeInvitation", pa, S.command({ invitationId: j.invitationId }));
	await assert.rejects(approve(j, oa), /stale_revision|unavailable/);
	const k = await invite(pa, o, oa.email);
	await S.call("associations.revokeInvitation", pa, S.command({ invitationId: k.invitationId }));
	await assert.rejects(invite(pa, o, oa.email), /invitation_limit/);
	const saved = await S.db.execute(
		sql`SELECT result->'receipt' AS receipt,result FROM audit_event WHERE result IS NOT NULL`,
	);
	const proof = S.proofs.get(k.invitationId);
	assert.ok(proof);
	assert.equal(JSON.stringify(saved.rows).includes(proof), false);
});

test("INV-invitation-detail: only the addressed receiving Owner or Admin can read a request's details, even with the proof", async () => {
	const p = await S.tenant("plant", "Harvest Point"),
		pa = await S.identity(p),
		o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		member = await S.identity(o, "member"),
		otherAddress = await S.identity(o, "admin"),
		wrongOrg = await S.identity(await S.tenant("sending_church")),
		seatless = await S.identity();
	const i = await invite(pa, o, oa.email),
		proof = S.proofs.get(i.invitationId)!;
	const read = (a: Awaited<ReturnType<typeof S.identity>>, input: unknown = { invitationId: i.invitationId, proof }) =>
		S.tx((c) => readAnswerableInvitation(c, a.session, a.selected, input));
	for (const holder of [wrongOrg, seatless, pa, member, otherAddress])
		assert.deepEqual(await read(holder), { status: "unavailable" });
	assert.deepEqual(await read(oa, { invitationId: i.invitationId, proof: "wrong" }), { status: "unavailable" });
	const shown = await read(oa);
	assert.equal(shown.status, "pending");
	if (shown.status !== "pending") throw Error();
	assert.equal(shown.invitationId, i.invitationId);
	const statements: string[] = [];
	let recording = false;
	const instrumented = new WeakSet<object>();
	S.runtime.$client.on("acquire", (client) => {
		if (instrumented.has(client)) return;
		instrumented.add(client);
		const query = client.query;
		client.query = function (this: typeof client, ...args: unknown[]) {
			if (recording) statements.push(typeof args[0] === "string" ? args[0] : (args[0] as { text: string }).text);
			return Reflect.apply(query, this, args);
		} as typeof client.query;
	});
	const authority = await S.tx((c) => RequestActor.resolve(c, oa.session));
	if (!(authority instanceof RequestActor)) throw Error();
	recording = true;
	const observed = await S.tx((c) => {
		authority.observe(c);
		return readAnswerableInvitation(c, oa.session, oa.selected, { invitationId: i.invitationId, proof });
	});
	recording = false;
	assert.deepEqual(observed, shown);
	assert.equal(statements.length, 4, `respond read: ${statements.length} statements`);
	assert.equal(
		statements.some((q) => /for\s+(update|share)|access_session|invitation_identity/i.test(q)),
		false,
		"the respond read must not lock or resolve the actor again",
	);
	assert.deepEqual(
		statements.filter((q) => /\b(insert|update|delete|merge)\b/i.test(q)),
		[],
		"opening the request with its proof writes nothing",
	);
	assert.equal(shown.inviterDescription, "Harvest Point");
	assert.deepEqual(shown.pair, i.pair);
	const answered = await S.call(
		"associations.respondInvitation",
		oa,
		S.command({ invitationId: i.invitationId, proof, decision: "accept" }),
	);
	assert.equal((answered as { status: string }).status, "accepted");
	assert.deepEqual(await read(oa), { status: "unavailable" });
});

test("discovery invitations expire after 30 days: the receiver sees who to ask, a new request goes through, and a resend restarts the 30 days", async () => {
	const o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		d = await S.identity();
	await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${sql.param(d.account)})`);
	const DAY = 86_400_000,
		clock = async () =>
			new Date(String((await S.db.execute(sql`SELECT clock_timestamp()::text AS now`)).rows[0]!.now)).getTime(),
		near = (iso: string, at: number) =>
			assert.ok(Math.abs(new Date(iso).getTime() - at) < 60_000, `${iso} is near ${new Date(at).toISOString()}`),
		set = (id: string, created: string, resent: string | null) =>
			S.db.execute(
				sql`UPDATE invitation SET created_at=clock_timestamp()-${created}::interval, resent_at=${resent === null ? null : sql`clock_timestamp()-${resent}::interval`} WHERE id=${sql.param(id)}`,
			),
		state = async (id: string) =>
			(await S.db.execute(sql`SELECT state FROM invitation WHERE id=${sql.param(id)}`)).rows[0]!.state,
		read = (invitationId: string) =>
			S.tx((c) =>
				readAnswerableInvitation(c, oa.session, oa.selected, { invitationId, proof: S.proofs.get(invitationId) }),
			),
		sender = async () => {
			const authority = await S.tx((c) => RequestActor.resolve(c, d.session));
			if (!(authority instanceof RequestActor)) throw Error();
			const viewer = {
				kind: "discovery" as const,
				session: authority.session,
				accountId: d.account,
				selected: d.selected,
				canManage: true,
				access: liveAccess(authority),
			};
			return pendingFor(S.runtime, viewer);
		};

	const first = await invite(d, o, oa.email);
	await set(first.invitationId, "29 days", null);
	const resent = pending(
		await S.call("associations.resendInvitation", d, S.command({ invitationId: first.invitationId })),
	);
	near(resent.expiresAt, (await clock()) + 30 * DAY);
	const [listed] = await sender();
	assert.equal(listed?.invitationId, first.invitationId);
	assert.equal(listed?.expiresAt.slice(0, 16), resent.expiresAt.slice(0, 16));
	await set(first.invitationId, "31 days", "1 day");
	const shown = await read(first.invitationId);
	assert.equal(shown.status, "pending");
	if (shown.status === "pending") near(shown.expiresAt, (await clock()) + 29 * DAY);

	await set(first.invitationId, "62 days", "31 days");
	assert.deepEqual(await sender(), []);
	const expired = await read(first.invitationId);
	assert.equal(expired.status, "expired");
	if (expired.status !== "expired") throw Error();
	assert.deepEqual(expired.pair, first.pair);
	assert.equal(expired.inviterDescription, first.inviterDescription);
	near(expired.expiredAt, (await clock()) - DAY);
	const old = S.command(
		{ invitationId: first.invitationId, proof: S.proofs.get(first.invitationId), decision: "accept" },
		"2",
	);
	await assert.rejects(S.call("associations.acceptInvitation", oa, old), /unavailable/);
	assert.equal(await state(first.invitationId), "pending");

	const second = await invite(d, o, oa.email);
	assert.equal(await state(first.invitationId), "expired");
	assert.equal((await read(first.invitationId)).status, "expired");
	await assert.rejects(S.call("associations.acceptInvitation", oa, { ...old, expectedRevision: "3" }), /unavailable/);
	assert.equal((await approve(second, oa)).relationship.pair.kind, "discovery");
});

test("AC:TARGET-IDN-021 a Discovery conversion and an organization ending that link at the same time both finish", async () => {
	const onboarding = createOnboardingProducer({
		relationships: (c, inputs) => sendOnboardingRelationships(c, inputs, S.mail),
		async enqueue() {},
	});
	const o = await S.tenant("sending_church"),
		oa = await S.identity(o),
		d = await S.identity();
	const [discovery] = (
		await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${sql.param(d.account)}) RETURNING id`)
	).rows as { id: string }[];
	const link = await S.affiliation(d.selected, o);
	const pair = { kind: "discovery", accountId: d.account, organization: o };
	const [ended, converted] = await S.race(
		oa,
		(c) =>
			S.api["associations.end"](
				c,
				oa.session,
				oa.selected,
				S.command({ relationshipId: link, pair, confirmed: true, reason: null }),
			),
		() =>
			S.tx((c) =>
				onboarding.convertDiscovery(
					c,
					{ session: d.session, selected: { kind: "account", id: accountId.parse(d.account) } },
					S.command({
						discoveryId: discovery!.id,
						name: "New plant",
						timeZone: "America/Chicago",
						confirmed: true,
						relationships: [],
						ended: [],
					}),
				),
			),
	);
	assert.deepEqual(ended, { status: "committed" });
	assert.equal((converted as { value?: { status?: string } }).value?.status, "converted", JSON.stringify(converted));
	const rows = await S.db.execute(
		sql`SELECT (SELECT ended_at IS NOT NULL FROM affiliation WHERE id=${sql.param(link)}) AS ended,
		(SELECT count(*)::int FROM audit_event WHERE subject_id=${sql.param(link)} AND action='affiliation.ended') AS end_events,
		(SELECT converted_at IS NOT NULL FROM discovery WHERE id=${sql.param(discovery!.id)}) AS converted`,
	);
	assert.deepEqual(rows.rows[0], { ended: true, end_events: 1, converted: true });
});

test("INV-lock-order: a subject-side write and the organization ending that link at the same time both finish", async (t) => {
	const rows = [
		{
			name: "the plant ends the link too",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: (a: S.Actor, link: string, pair: unknown) =>
				S.call("associations.end", a, S.command({ relationshipId: link, pair, confirmed: true, reason: null })),
			outcome: { status: "committed" },
		},
		{
			name: "the sending church changes pipeline consent",
			subject: "sending_church" as const,
			organization: "sending_network" as const,
			share: false,
			run: (a: S.Actor, link: string) =>
				S.call("pipelineSharing.setConsent", a, S.command({ relationshipId: link, sharePipelineTotals: true })),
			outcome: { refused: "unavailable" },
		},
		{
			name: "the plant changes a sharing choice",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: (a: S.Actor, link: string, _pair: unknown, subject: S.Actor["selected"], organization: unknown) =>
				S.call(
					"privacy.setSharing",
					a,
					S.command({
						plant: subject,
						organization,
						relationshipId: link,
						expectedConsentRevision: "1",
						category: "people",
						enabled: false,
					}),
				),
			outcome: { refused: "unavailable" },
		},
	];
	for (const row of rows)
		await t.test(row.name, async () => {
			const subject = await S.tenant(row.subject),
				sa = await S.identity(subject),
				o = await S.tenant(row.organization),
				oa = await S.identity(o),
				link = await S.affiliation(subject, o, row.share ?? true),
				pair = { kind: row.subject, subject, organization: o };
			const [ended, rival] = await S.race(
				oa,
				(c) =>
					S.api["associations.end"](
						c,
						oa.session,
						oa.selected,
						S.command({ relationshipId: link, pair, confirmed: true, reason: null }),
					),
				() => row.run(sa, link, pair, subject, o),
			);
			assert.deepEqual({ ended, rival }, { ended: { status: "committed" }, rival: row.outcome });
			const facts = await S.db.execute(
				sql`SELECT (SELECT ended_at IS NOT NULL FROM affiliation WHERE id=${sql.param(link)}) AS ended,
			(SELECT count(*)::int FROM audit_event WHERE subject_id=${sql.param(link)} AND action='affiliation.ended') AS end_events`,
			);
			assert.deepEqual(facts.rows[0], { ended: true, end_events: 1 });
		});
});

test("INV-lock-order: a link write locks its gate's account, seat and root, then the organization, then the link, and never locks the subject side for the organization", async (t) => {
	type Tenant = Awaited<ReturnType<typeof S.tenant>>;
	type Identity = Awaited<ReturnType<typeof S.identity>>;
	type Setup = { subject: S.Actor["selected"]; sa: Identity; o: Tenant; oa: Identity; link: string; pair: unknown };
	type Locked = { table: "account" | "seat" | "plant" | "organization" | "affiliation"; id: string };
	const end = (actor: (s: Setup) => S.Actor) => (s: Setup) =>
		S.call(
			"associations.end",
			actor(s),
			S.command({ relationshipId: s.link, pair: s.pair, confirmed: true, reason: null }),
		);
	const gate = async (a: Identity): Promise<Locked[]> => {
		if (a.selected.kind === "account") return [{ table: "account", id: a.account }];
		const seat = await S.db.execute(
			sql`SELECT id FROM seat WHERE account_id=${sql.param(a.account)} AND ended_at IS NULL`,
		);
		const [only] = seat.rows as { id: string }[];
		if (!only || seat.rows.length !== 1) throw Error("The actor has no single live seat");
		return [
			{ table: "account", id: a.account },
			{ table: "seat", id: only.id },
			{ table: a.selected.kind === "plant" ? "plant" : "organization", id: a.selected.id },
		];
	};
	const organizationSide = async (s: Setup): Promise<Locked[]> => [
		...(await gate(s.oa)),
		{ table: "affiliation", id: s.link },
	];
	const subjectSide = async (s: Setup): Promise<Locked[]> => [
		...(await gate(s.sa)),
		{ table: "organization", id: s.o.id },
		{ table: "affiliation", id: s.link },
	];
	const sharing = (s: Setup, expectedRevision?: string) =>
		S.command<unknown>(
			{
				plant: s.subject,
				organization: s.o,
				relationshipId: s.link,
				expectedConsentRevision: "1",
				category: "people",
				enabled: false,
			},
			expectedRevision,
		);
	const consent = (s: Setup, expectedRevision?: string) =>
		S.command<unknown>({ relationshipId: s.link, sharePipelineTotals: true }, expectedRevision);
	const staleUnbound =
		(name: "privacy.setSharing" | "pipelineSharing.setConsent", input: typeof sharing) => (s: Setup) =>
			S.tx((c) => S.api[name](c, s.sa.session, s.sa.selected, input(s, "2")));
	const rows = [
		{
			name: "the organization ends a Discovery link",
			subject: "discovery" as const,
			organization: "sending_church" as const,
			share: false,
			run: end((s) => s.oa),
			order: organizationSide,
			untouched: (s: Setup) => s.subject.id,
		},
		{
			name: "the organization ends a plant link",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: end((s) => s.oa),
			order: organizationSide,
			untouched: (s: Setup) => s.subject.id,
		},
		{
			name: "the Discovery account ends its link",
			subject: "discovery" as const,
			organization: "sending_church" as const,
			share: false,
			run: end((s) => s.sa),
			order: subjectSide,
		},
		{
			name: "the plant ends its link",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: end((s) => s.sa),
			order: subjectSide,
		},
		{
			name: "the plant changes a sharing choice",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: (s: Setup) => S.call("privacy.setSharing", s.sa, sharing(s)),
			order: subjectSide,
		},
		{
			name: "the plant changes a sharing choice from a stale revision in a transaction whose gate is not bound yet",
			subject: "plant" as const,
			organization: "sending_church" as const,
			run: staleUnbound("privacy.setSharing", sharing),
			order: subjectSide,
			outcome: { refused: "stale_revision" },
		},
		{
			name: "the sending church changes pipeline consent",
			subject: "sending_church" as const,
			organization: "sending_network" as const,
			share: false,
			run: (s: Setup) => S.call("pipelineSharing.setConsent", s.sa, consent(s)),
			order: subjectSide,
		},
		{
			name: "the sending church changes pipeline consent from a stale revision in a transaction whose gate is not bound yet",
			subject: "sending_church" as const,
			organization: "sending_network" as const,
			share: false,
			run: staleUnbound("pipelineSharing.setConsent", consent),
			order: subjectSide,
			outcome: { refused: "stale_revision" },
		},
	];
	const pid = async (c: { execute: typeof S.db.execute }) =>
		((await c.execute(sql`SELECT pg_backend_pid() AS pid`)).rows[0] as { pid: number }).pid;
	const lock = (row: Locked, nowait = false) =>
		sql`SELECT 1 FROM ${sql.identifier(row.table)} WHERE id=${sql.param(row.id)} FOR NO KEY UPDATE${sql.raw(nowait ? " NOWAIT" : "")}`;
	const locked = async (row: Locked) => {
		try {
			await S.db.execute(lock(row, true));
			return false;
		} catch (e) {
			if ((e as { cause?: { code?: string } }).cause?.code === "55P03") return true;
			throw e;
		}
	};
	const setup = async (row: (typeof rows)[number]): Promise<Setup> => {
		const subject = row.subject === "discovery" ? undefined : await S.tenant(row.subject),
			sa = await S.identity(subject),
			o = await S.tenant(row.organization),
			oa = await S.identity(o);
		if (row.subject === "discovery")
			await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${sql.param(sa.account)})`);
		const link = await S.affiliation(sa.selected, o, row.share ?? true),
			pair =
				row.subject === "discovery"
					? { kind: "discovery", accountId: sa.account, organization: o }
					: { kind: row.subject, subject: sa.selected, organization: o };
		return { subject: sa.selected, sa, o, oa, link, pair };
	};
	for (const row of rows)
		await t.test(row.name, async () => {
			const steps = (await row.order(await setup(row))).length;
			for (let step = 0; step < steps; step++) {
				const s = await setup(row),
					order = await row.order(s),
					held = order[step];
				if (!held) throw Error("The lock order has no step " + step);
				const untouched = row.untouched?.(s);
				let write!: Promise<unknown>;
				await S.db.transaction(async (side) => {
					if (untouched)
						await side.execute(
							sql`SELECT (SELECT 1 FROM account WHERE id=${sql.param(untouched)} FOR UPDATE),(SELECT 1 FROM plant WHERE id=${sql.param(untouched)} FOR UPDATE)`,
						);
					await S.db.transaction(async (hold) => {
						await hold.execute(lock(held));
						const holder = await pid(hold);
						write = row.run(s).catch((reason: Error) => ({ refused: reason.message }));
						await S.waitingOnLock();
						const waits = await S.runtime.execute(
							sql`SELECT pg_blocking_pids(a.pid) AS by FROM pg_stat_activity a WHERE a.usename=current_user AND a.wait_event_type='Lock' AND a.pid<>pg_backend_pid()`,
						);
						assert.deepEqual(
							waits.rows.map((r) => (r as { by: number[] }).by),
							[[holder]],
							`the write waits on the ${held.table} alone`,
						);
						const others = order.filter((_, i) => i !== step);
						assert.deepEqual(
							await Promise.all(others.map(async (r) => [r.table, await locked(r)])),
							others.map((r, i) => [r.table, i < step]),
							`while it waits on the ${held.table}, the write holds every earlier lock and no later one`,
						);
					});
					assert.deepEqual(await write, row.outcome ?? { status: "committed" });
				});
			}
		});
});
test("a church plant converted from Discovery shows each kept connection's approval in its own and the organization's history", async () => {
	const onboarding = createOnboardingProducer({
		relationships: (c, inputs) => sendOnboardingRelationships(c, inputs, S.mail),
		async enqueue() {},
	});
	const d = await S.identity();
	const [discovery] = (
		await S.db.execute(sql`INSERT INTO discovery(account_id) VALUES(${sql.param(d.account)}) RETURNING id`)
	).rows as { id: string }[];
	const church = await S.tenant("sending_church"),
		network = await S.tenant("sending_network"),
		dropped = await S.tenant("sending_church"),
		churchAdmin = await S.identity(church, "admin");
	const links = new Map<string, string>();
	for (const o of [church, network, dropped]) links.set(o.id, await S.affiliation(d.selected, o));
	const revisions = async (id: string) =>
		(
			await S.db.execute(
				sql`SELECT revision::text AS revision, consent_revision::text AS consent FROM affiliation WHERE id=${sql.param(id)}`,
			)
		).rows[0] as { revision: string; consent: string };
	const kept = async (o: typeof church) => {
		const id = links.get(o.id)!,
			r = await revisions(id);
		return {
			relationshipId: id,
			organization: o,
			expectedRelationshipRevision: r.revision,
			expectedConsentRevision: r.consent,
			choices: {
				people: false,
				meetings: false,
				tasks: false,
				ministry_teams: false,
				wiki: false,
				activity: false,
				shared_findings: false,
			},
		};
	};
	const q = S.command({
		discoveryId: discovery!.id,
		name: "Rivera Commons",
		timeZone: "America/Chicago",
		confirmed: true,
		relationships: [await kept(church), await kept(network)],
		ended: [
			{
				relationshipId: links.get(dropped.id)!,
				organization: dropped,
				expectedRelationshipRevision: (await revisions(links.get(dropped.id)!)).revision,
			},
		],
	});
	const converted = (await S.tx((c) =>
		onboarding.convertDiscovery(
			c,
			{ session: d.session, selected: { kind: "account", id: accountId.parse(d.account) } },
			q,
		),
	)) as { value: { status: "converted"; plant: typeof church } };
	assert.equal(converted.value.status, "converted", JSON.stringify(converted));
	const plant = converted.value.plant;
	const approvals = async (actor: Awaited<ReturnType<typeof S.identity>>, scope: object) => {
		const h = Q.relationshipHistoryResult.parse(await S.call("associations.getHistory", actor, scope));
		if (h.status !== "available") return assert.fail(JSON.stringify(h));
		return h.items.map((i) => ({
			event: i.event,
			organization: i.pair.organization.id,
			subject: "subject" in i.pair ? i.pair.subject.id : null,
			actor: i.actor,
		}));
	};
	const approved = (organization: string) => ({
		event: "approved",
		organization,
		subject: plant.id,
		actor: { kind: "account", accountId: d.account },
	});
	assert.deepEqual(
		(await approvals({ ...d, selected: plant }, { plant })).sort((a, b) =>
			a.organization.localeCompare(b.organization),
		),
		[church.id, network.id].sort().map(approved),
	);
	assert.deepEqual(
		(await approvals(churchAdmin, { organization: church })).filter((i) => i.subject === plant.id),
		[approved(church.id)],
	);
});
