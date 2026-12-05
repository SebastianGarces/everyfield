import "../platform/setup.mts";
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type { ProviderKey } from "../../../packages/contracts/src/common/index.ts";
import { sql } from "../../../packages/db/src/query.ts";
import { closeDatabase } from "../../../packages/db/src/client.ts";
import { testDatabase } from "../../support/test-database.mts";
import { setServerEnv } from "../../support/server-env.mts";
import { GET as outboxRoute } from "../../../apps/web/src/app/api/dev/outbox/route.ts";
import { deliveryTransport, queuedMailTransport } from "../../../apps/web/src/server/mail/transport.ts";
import { emailsIn, resendRecorder } from "./resend-recorder.mts";

const database = await testDatabase({ prefix: "devoutbox" });
const runtimeUrl = database.logins.runtime.url.href;
setServerEnv({ IDENTITY_DATABASE_URL: runtimeUrl, IDENTITY_AUTH_DATABASE_URL: runtimeUrl });
const writer = database.connect("runtime");
after(async () => {
	const pools: unknown = Reflect.get(globalThis, Symbol.for("everyfield.web.pools"));
	const pool = pools instanceof Map ? pools.get(runtimeUrl) : undefined;
	if (pools instanceof Map && pool) {
		await closeDatabase(pool);
		pools.delete(runtimeUrl);
	}
	await database.close();
});
beforeEach(async () => {
	await database.admin.execute(sql`DELETE FROM dev_outbox`);
});

const PREVIEW = { VERCEL_ENV: "preview" };
const PRODUCTION = { VERCEL_ENV: "production" };
const DELIVERED = "delivered+qa-signup@resend.dev";
const TYPED = "real.signup@example.com";
const keys = {
	encryptionKey: randomBytes(32),
	addressKey: randomBytes(32),
	from: "church@resend.dev",
	origin: "https://app.example.test",
	optOutKeys: null,
};
const ready = { keys, apiKey: "re_test_key", outbox: writer };
const signal = () => AbortSignal.timeout(5_000);
const providerKey = () => randomUUID() as string as ProviderKey;
const verify = (to: string) => ({
	from: keys.from,
	to,
	subject: `Verify ${to}`,
	html: `<p><a href="https://app.example.test/verify?token=${to}">Verify your email</a></p>`,
	text: `Verify at https://app.example.test/verify?token=${to}`,
});
const message = (to: string) => ({
	to,
	subject: `Message for ${to}`,
	html: verify(to).html,
	text: verify(to).text,
});

async function served(env: Record<string, string>, query = "") {
	const saved = process.env.VERCEL_ENV;
	Object.assign(process.env, env);
	try {
		return await outboxRoute(new Request(`https://preview.test/api/dev/outbox${query}`));
	} finally {
		if (saved === undefined) delete process.env.VERCEL_ENV;
		else process.env.VERCEL_ENV = saved;
	}
}
const rowCount = async () =>
	Number((await database.admin.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM dev_outbox`)).rows[0]!.n);

test("INV-communication-outbox: on a preview, delivered+ and captured mail from both transports reach the outbox route with their HTML", async () => {
	const resend = resendRecorder(PREVIEW, { settle: async () => {} }, writer);
	const queued = queuedMailTransport(ready, resend.fetch, PREVIEW);
	const sentQueued = await queued.send(verify(DELIVERED), providerKey(), signal());
	const capturedQueued = await queued.send(verify(TYPED), providerKey(), signal());
	assert.ok(sentQueued.kind === "accepted" && capturedQueued.kind === "accepted");
	assert.match(sentQueued.id, /^re-/);
	assert.match(capturedQueued.id, /^capture-/);

	const delivery = deliveryTransport(ready, resend.fetch, { settle: async () => {} }, PREVIEW);
	const batch = await delivery.send(
		{
			key: providerKey(),
			messages: [message("delivered+qa-member@resend.dev"), message("real.member@example.com")],
			scheduledAt: null,
		},
		signal(),
	);
	assert.ok(batch.outcome === "ids");
	const [sentBatch, capturedBatch] = batch.ids;
	assert.match(sentBatch!, /^re-/);
	assert.match(capturedBatch!, /^capture-/);

	const calls = resend.take();
	assert.deepEqual(
		calls.map((call) =>
			call.path === "/emails" ? [(call.body as { to: string }).to] : emailsIn(call).map((e) => e.to[0]),
		),
		[[DELIVERED], ["delivered+qa-member@resend.dev"]],
		"only delivered+ addresses reach Resend",
	);

	const list = await served(PREVIEW);
	assert.equal(list.status, 200);
	const page = await list.text();
	assert.match(page, /4 recorded/);
	for (const to of [DELIVERED, TYPED, "delivered+qa-member@resend.dev", "real.member@example.com"])
		assert.ok(page.includes(to), `${to} is listed`);
	for (const [id, to] of [
		[sentQueued.id, DELIVERED],
		[capturedQueued.id, TYPED],
		[sentBatch!, "delivered+qa-member@resend.dev"],
		[capturedBatch!, "real.member@example.com"],
	] as const) {
		assert.ok(page.includes(`?id=${id}`), `${to} links to its message`);
		const view = await served(PREVIEW, `?id=${encodeURIComponent(id)}`);
		assert.equal(view.status, 200, to);
		assert.equal(
			await view.text(),
			`<p><a href="https://app.example.test/verify?token=${to}">Verify your email</a></p>`,
			to,
		);
	}
	assert.equal((await served(PREVIEW, "?id=re-missing")).status, 404);
});

test("INV-communication-outbox: production records nothing from either transport and serves no outbox", async () => {
	const resend = resendRecorder(PRODUCTION, undefined, writer);
	const queued = await queuedMailTransport(ready, resend.fetch, PRODUCTION).send(
		verify(TYPED),
		providerKey(),
		signal(),
	);
	assert.equal(queued.kind, "accepted");
	const batch = await resend.transport.send(
		{ key: providerKey(), messages: [message(DELIVERED), message("real.member@example.com")], scheduledAt: null },
		signal(),
	);
	assert.equal(batch.outcome, "ids");
	assert.equal(resend.take().length, 2, "production sends every address to Resend");
	assert.equal(await rowCount(), 0);
	assert.equal((await served(PRODUCTION)).status, 404);
	assert.equal((await served(PRODUCTION, "?id=re-1")).status, 404);
});

test("AC:CASE-COM-003 a development server records each send and calls no provider", async () => {
	const settled: string[] = [];
	const refuseFetch: typeof fetch = () => Promise.reject(new Error("provider called"));
	const result = await deliveryTransport(
		{ ...ready, apiKey: null },
		refuseFetch,
		{ settle: async (_db, ids) => void settled.push(...ids) },
		{},
	).send(
		{
			key: providerKey(),
			messages: [{ to: "maria@example.test", subject: "Hello", html: "<p>Hi Maria</p>", text: "Hi Maria" }],
			scheduledAt: null,
		},
		signal(),
	);
	assert.ok(result.outcome === "ids");
	assert.deepEqual(settled, []);
	await result.afterRecord?.(writer);
	assert.deepEqual(settled, result.ids);
	assert.equal(settled.length, 1);
	const view = await served({}, `?id=${settled[0]}`);
	assert.equal(await view.text(), "<p>Hi Maria</p>");
	assert.match(await (await served({})).text(), /maria@example\.test/);
});

test("INV-idempotency: one capture key names one outbox row: a repeat is not fresh and leaves the first row unchanged", async () => {
	const capture = deliveryTransport({ ...ready, apiKey: null }, resend().fetch, { settle: async () => {} }, PREVIEW);
	const key = providerKey();
	const first = await capture.send({ key, messages: [message(TYPED)], scheduledAt: null }, signal());
	const again = await capture.send(
		{ key, messages: [{ ...message(TYPED), subject: "Changed" }], scheduledAt: null },
		signal(),
	);
	assert.ok(first.outcome === "ids" && again.outcome === "ids");
	assert.ok(first.afterRecord, "a fresh capture settles");
	assert.notDeepEqual(first.ids, again.ids, "another message body is another capture");
	const repeat = await capture.send({ key, messages: [message(TYPED)], scheduledAt: null }, signal());
	assert.ok(repeat.outcome === "ids");
	assert.deepEqual(repeat.ids, first.ids);
	assert.equal(repeat.afterRecord, undefined, "a repeated capture is not fresh, so nothing settles twice");
	assert.equal(await rowCount(), 2);
	const page = await (await served(PREVIEW)).text();
	assert.equal(page.match(/Message for real\.signup@example\.com/g)?.length, 1);
});

function resend() {
	return resendRecorder(PREVIEW, { settle: async () => {} }, writer);
}

test("AC:CASE-COM-012 a scheduled capture waits in the outbox, and cancel and time change act on its row", async () => {
	const capture = deliveryTransport({ ...ready, apiKey: null }, resend().fetch, { settle: async () => {} }, PREVIEW);
	const silent = deliveryTransport({ ...ready, apiKey: null }, resend().fetch, { silent: true }, PREVIEW);
	const friday = new Date(Date.now() + 3 * 86_400_000).toISOString();
	const saturday = new Date(Date.now() + 4 * 86_400_000).toISOString();
	const held = await capture.send(
		{ key: providerKey(), messages: [message("ana@example.test"), message("ben@example.test")], scheduledAt: friday },
		signal(),
	);
	assert.ok(held.outcome === "ids");
	assert.equal(held.afterRecord, undefined, "a held capture settles nothing yet");
	const [first, second] = held.ids as string[];
	const row = async (id: string) =>
		(
			await database.admin.execute<{ at: string | null; cancelled: boolean }>(
				sql`SELECT to_char(scheduled_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS at, cancelled FROM dev_outbox WHERE message_id = ${id}`,
			)
		).rows[0]!;
	assert.equal((await row(first!)).at, friday);

	assert.deepEqual(await silent.reschedule([first!], saturday, signal()), [{ outcome: "unknown" }]);
	assert.deepEqual(await capture.reschedule([first!], saturday, signal()), [{ outcome: "done" }]);
	assert.equal((await row(first!)).at, saturday);
	assert.deepEqual(await capture.reschedule([first!], saturday, signal()), [{ outcome: "done" }]);
	assert.deepEqual(await silent.cancel([second!], signal()), [{ outcome: "unknown" }]);
	assert.deepEqual(await capture.cancel([second!], signal()), [{ outcome: "done" }]);
	assert.equal((await row(second!)).cancelled, true);
	assert.deepEqual(await capture.cancel([second!], signal()), [{ outcome: "done" }]);
	assert.deepEqual(await capture.reschedule([second!], saturday, signal()), [{ outcome: "unknown" }]);
	assert.deepEqual(await capture.cancel(["capture-00000000-0000-0000-0000-000000000000"], signal()), [
		{ outcome: "unknown" },
	]);
	assert.deepEqual(await capture.cancel(["capture-../escape"], signal()), [{ outcome: "unknown" }]);

	const now = await capture.send(
		{ key: providerKey(), messages: [message("cy@example.test")], scheduledAt: null },
		signal(),
	);
	const sentId = now.outcome === "ids" ? now.ids[0]! : "";
	assert.deepEqual(await capture.cancel([sentId], signal()), [{ outcome: "sent" }]);
	assert.deepEqual(await capture.reschedule([sentId], saturday, signal()), [{ outcome: "sent" }]);
	assert.deepEqual(
		await queuedMailTransport({ ...ready, apiKey: null }).lookup(sentId, signal()),
		{ kind: "accepted", id: sentId },
		"a capture lookup answers from the row",
	);
});
