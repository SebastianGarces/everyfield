import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { sql } from "../../../packages/db/src/query.ts";
import { testDatabase } from "../../support/test-database.mts";
import { setServerEnv } from "../../support/server-env.mts";

const database = await testDatabase({ prefix: "t847" });
after(() => database.close());
setServerEnv({ IDENTITY_DATABASE_URL: database.logins.runtime.url.href });

const { NextRequest } = createRequire(new URL("../../../apps/web/package.json", import.meta.url))("next/server");
const { proxy } = await import("../../../apps/web/src/proxy.ts");
const { readWritesStopped, refusedWhileStopped, stopRoute } = await import("../../../apps/web/src/server/qa-stop.ts");
const { QA_STOP_MESSAGE } = await import("../../../apps/web/src/components/qa-stop.ts");

const SECRET = "c".repeat(64);
const QA = { VERCEL_ENV: "preview", QA_PREVIEW_ID: "qa-main-e444", CRON_SECRET: SECRET };
const ORIGIN = "https://everyfield-qa-main-e444.vercel.app";
Object.assign(process.env, QA);

const pushed = database.pools.runtime;
const otherInstance = database.connect("runtime");

const push = (body: unknown, env: Record<string, string> = QA, authorization = `Bearer ${SECRET}`) =>
	stopRoute(
		env,
		() => pushed,
	)(
		new Request(`${ORIGIN}/api/qa/stop`, {
			method: "POST",
			headers: { authorization, "content-type": "application/json" },
			body: JSON.stringify(body),
		}),
	);

const session = "__Secure-better-auth.session_token=seat.cookie";
const requests = {
	uiSubmit: () =>
		new NextRequest(`${ORIGIN}/people`, {
			method: "POST",
			headers: { cookie: session, "next-action": "7f3a", "content-type": "text/plain;charset=UTF-8" },
			body: '[{"name":"Stop Test"}]',
		}),
	formPost: () =>
		new NextRequest(`${ORIGIN}/follow-ups/new`, {
			method: "POST",
			headers: { cookie: session, "content-type": "multipart/form-data; boundary=x" },
			body: '--x\r\nContent-Disposition: form-data; name="$ACTION_ID_7f3a"\r\n\r\n\r\n--x--',
		}),
	replay: () =>
		new NextRequest(`${ORIGIN}/api/evry/proposals/0b9f/approve`, {
			method: "POST",
			headers: { cookie: session },
		}),
	signUp: () =>
		new NextRequest(`${ORIGIN}/api/auth/register`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "{}",
		}),
	inviteAccept: () =>
		new NextRequest(`${ORIGIN}/api/invitation`, {
			method: "POST",
			headers: { cookie: session, "content-type": "application/json" },
			body: "{}",
		}),
	pageLoad: () => new NextRequest(`${ORIGIN}/people`, { headers: { cookie: session } }),
	apiGet: () => new NextRequest(`${ORIGIN}/api/people/export`, { headers: { cookie: session } }),
	signIn: () =>
		new NextRequest(`${ORIGIN}/api/auth/sign-in/email`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "{}",
		}),
	signOut: () => new NextRequest(`${ORIGIN}/api/auth/sign-out`, { method: "POST", headers: { cookie: session } }),
	evryQuestion: () =>
		new NextRequest(`${ORIGIN}/api/evry/conversations/0b9f/turns`, {
			method: "POST",
			headers: { cookie: session, "content-type": "application/json" },
			body: "{}",
		}),
	evryNewChat: () =>
		new NextRequest(`${ORIGIN}/api/evry/conversations`, {
			method: "POST",
			headers: { cookie: session, "content-type": "application/json" },
			body: "{}",
		}),
};
const WRITES = ["uiSubmit", "formPost", "replay", "signUp", "inviteAccept"] as const;
const READS = ["pageLoad", "apiGet", "signIn", "signOut", "evryQuestion", "evryNewChat"] as const;

const refusedText = async (response: Response) => ({
	status: response.status,
	type: response.headers.get("content-type"),
	body: await response.text(),
});
const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

const records = async () =>
	(
		await database.admin.execute(sql`SELECT
 (SELECT coalesce(json_agg(json_build_object('name',f.name,'tenant',f.tenant_id,'value',f.value) ORDER BY f.name),'[]'::json) FROM feature_flag f) AS flags,
 (SELECT count(*)::int FROM audit_event) AS audits`)
	).rows[0];

const ran: string[] = [];
const upload = refusedWhileStopped(async (request: Request) => {
	ran.push(new URL(request.url).pathname);
	return new Response(null, { status: 204 });
});

test("a stop pushed to one server instance refuses UI submits, replays, sign-ups and invite acceptances on every instance, with the STOP message", async () => {
	for (const name of WRITES) assert.ok(passes(await proxy(requests[name]())), `${name} was refused before any stop`);

	const stopped = await push({ stopped: true });
	assert.deepEqual([stopped.status, await stopped.json()], [200, { status: "ok", stopped: true }]);

	assert.equal(await readWritesStopped(otherInstance), true, "another instance's own pool does not read the stop");
	const cold = database.connect("runtime", { max: 1 });
	assert.equal(await readWritesStopped(cold), true, "a fresh instance does not read the stop");
	for (const name of WRITES)
		assert.deepEqual(
			await refusedText(await proxy(requests[name]())),
			{ status: 503, type: "text/plain", body: QA_STOP_MESSAGE },
			name,
		);
	for (const name of READS) assert.ok(passes(await proxy(requests[name]())), `${name} was refused while stopped`);
	for (const path of ["/documents/written/import", "/api/people/import/upload"])
		assert.deepEqual(
			await refusedText(
				await upload(new Request(`${ORIGIN}${path}`, { method: "POST", headers: { cookie: session }, body: "x" })),
			),
			{ status: 503, type: "text/plain", body: QA_STOP_MESSAGE },
			`${path}, which the proxy skips so Next never cuts its body at 10 MB`,
		);
	assert.deepEqual(ran, [], "an upload handler ran while writes were stopped");
});

test("lifting the stop opens writes again on every instance, and each push is one audited flag change by qa-drive", async () => {
	await push({ stopped: true });
	const lifted = await push({ stopped: false });
	assert.deepEqual([lifted.status, await lifted.json()], [200, { status: "ok", stopped: false }]);
	assert.equal(await readWritesStopped(otherInstance), false);
	for (const name of WRITES)
		assert.ok(passes(await proxy(requests[name]())), `${name} is still refused after the lift`);
	assert.equal(
		(await upload(new Request(`${ORIGIN}/api/people/import/upload`, { method: "POST", body: "x" }))).status,
		204,
	);
	assert.deepEqual(ran, ["/api/people/import/upload"], "an upload handler did not run after the lift");

	const changes = (
		await database.admin.execute(sql`SELECT a.system_cause AS cause, a.after_value->>'value' AS value
 FROM audit_event a WHERE a.action='flags.changed' AND a.metadata->>'flag'='qa-writes' ORDER BY a.occurred_at, a.id`)
	).rows;
	assert.deepEqual(changes, [
		{ cause: "qa-drive", value: "false" },
		{ cause: "qa-drive", value: null },
	]);
});

test("the stop route refuses a call without this preview's cron secret, off QA previews and in production, and changes no data", async () => {
	const before = await records();
	const answers = [
		await push({ stopped: true }, QA, ""),
		await push({ stopped: true }, QA, `Bearer ${"d".repeat(64)}`),
		await push({ stopped: true }, { ...QA, VERCEL_ENV: "production" }),
		await push({ stopped: true }, { VERCEL_ENV: "preview", CRON_SECRET: SECRET }),
		await push({ stopped: true }, { VERCEL_ENV: "preview", QA_PREVIEW_ID: "qa-main-e444" }),
		await push({ stopped: "yes" }),
		await push({ stopped: true, flag: "outbound-mail" }),
	];
	assert.deepEqual(
		answers.map((a) => a.status),
		[401, 401, 404, 404, 503, 400, 400],
	);
	assert.deepEqual(await records(), before);
});

test("in production and on a non-QA preview the proxy never reads the stop and refuses no write", async () => {
	await push({ stopped: true });
	try {
		for (const env of [
			{ VERCEL_ENV: "production", QA_PREVIEW_ID: "qa-main-e444" },
			{ VERCEL_ENV: "preview", QA_PREVIEW_ID: "" },
		]) {
			Object.assign(process.env, env);
			for (const name of WRITES)
				assert.ok(passes(await proxy(requests[name]())), `${name} refused on ${env.VERCEL_ENV}`);
		}
	} finally {
		Object.assign(process.env, QA);
		await push({ stopped: false });
	}
});
