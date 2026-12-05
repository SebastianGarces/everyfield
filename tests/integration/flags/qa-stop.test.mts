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
const { heartbeatRoute, readWriteRefusal, refusedWhileStopped, stopRoute } =
	await import("../../../apps/web/src/server/qa-stop.ts");
const { driveSilentMessage, QA_STOP_MESSAGE } = await import("../../../apps/web/src/components/qa-stop.ts");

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

const beat = (env: Record<string, string> = QA, authorization = `Bearer ${SECRET}`) =>
	heartbeatRoute(
		env,
		() => pushed,
	)(new Request(`${ORIGIN}/api/qa/heartbeat`, { method: "POST", headers: { authorization } }));
const asDate = (value: unknown) => new Date(value as Date | string);
const heardAt = async () =>
	(await database.admin.execute(sql`SELECT heard_at FROM qa_drive_heartbeat`)).rows.map((r) => asDate(r.heard_at))[0];
const silentFor = (seconds: number) =>
	database.admin.execute(sql`UPDATE qa_drive_heartbeat SET heard_at=now()-make_interval(secs=>${seconds})`);
const STOP = { kind: "STOP-P0", message: QA_STOP_MESSAGE };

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
	header: response.headers.get("x-qa-stop"),
	body: await response.text(),
});
const stopRefusal = { status: 503, type: "text/plain", header: "STOP-P0", body: QA_STOP_MESSAGE };
const silentRefusal = (at: Date | null) => ({
	status: 503,
	type: "text/plain",
	header: "drive-silent",
	body: driveSilentMessage(at),
});
const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

const records = async () =>
	(
		await database.admin.execute(sql`SELECT
 (SELECT coalesce(json_agg(json_build_object('name',f.name,'tenant',f.tenant_id,'value',f.value) ORDER BY f.name),'[]'::json) FROM feature_flag f) AS flags,
 (SELECT count(*)::int FROM audit_event) AS audits,
 (SELECT coalesce(json_agg(heard_at),'[]'::json) FROM qa_drive_heartbeat) AS heard`)
	).rows[0];

const ran: string[] = [];
const upload = refusedWhileStopped(async (request: Request) => {
	ran.push(new URL(request.url).pathname);
	return new Response(null, { status: 204 });
});

const uploads = ["/documents/written/import", "/api/people/import/upload"];
const uploadPost = (path: string) =>
	upload(new Request(`${ORIGIN}${path}`, { method: "POST", headers: { cookie: session }, body: "x" }));

test("a QA preview that has never heard from bin/qa drive refuses every write with the never-heard message, keeps reads open and changes no record", async () => {
	const before = await records();
	assert.deepEqual(await readWriteRefusal(otherInstance), { kind: "drive-silent", message: driveSilentMessage(null) });
	assert.match(driveSilentMessage(null), /never heard from bin\/qa drive\. Writes resume once drive runs again/);
	for (const name of WRITES)
		assert.deepEqual(await refusedText(await proxy(requests[name]())), silentRefusal(null), name);
	for (const name of READS)
		assert.ok(passes(await proxy(requests[name]())), `${name} was refused while drive was silent`);
	for (const path of uploads) assert.deepEqual(await refusedText(await uploadPost(path)), silentRefusal(null), path);
	assert.deepEqual(ran, [], "an upload handler ran while drive was silent");
	assert.deepEqual(await records(), before);
});

test("a heartbeat stamped by the database clock on one instance opens writes on every instance, and adds no audit or flag row", async () => {
	const before = await records();
	const [dbBefore] = (await database.admin.execute(sql`SELECT now() AS at`)).rows;
	const answer = await beat();
	const [dbAfter] = (await database.admin.execute(sql`SELECT clock_timestamp() AS at`)).rows;
	const body = (await answer.json()) as { status: string; heard_at: string };
	assert.equal(answer.status, 200);
	const stamped = (await heardAt())!;
	assert.deepEqual(body, { status: "ok", heard_at: stamped.toISOString() });
	assert.ok(
		stamped >= asDate(dbBefore!.at) && stamped <= asDate(dbAfter!.at),
		"the heard-at time is not the database's time of the heartbeat",
	);
	await beat();
	await beat();
	const after = await records();
	assert.deepEqual({ ...after, heard: [] }, { ...before, heard: [] }, "a heartbeat wrote an audit or flag row");
	assert.equal((await database.admin.execute(sql`SELECT count(*)::int AS n FROM qa_drive_heartbeat`)).rows[0]!.n, 1);

	const cold = database.connect("runtime", { max: 1 });
	for (const instance of [otherInstance, cold]) assert.equal(await readWriteRefusal(instance), null);
	for (const name of WRITES) assert.ok(passes(await proxy(requests[name]())), `${name} was refused after a heartbeat`);
});

test("drive silent for just over 2 minutes refuses UI submits, replays and uploads with the time it was last heard in ET; just under 2 minutes, or one late beat, writes go through; a new heartbeat reopens them", async () => {
	await beat();
	await silentFor(119);
	for (const name of WRITES) assert.ok(passes(await proxy(requests[name]())), `${name} was refused at 1:59 of silence`);

	await silentFor(121);
	const last = (await heardAt())!;
	const before = await records();
	assert.match(
		driveSilentMessage(last),
		/^Writes are refused on this QA preview: it has not heard from bin\/qa drive since [A-Z][a-z]{2} \d{1,2}, \d{1,2}:\d{2}:\d{2} [AP]M ET\. Writes resume once drive runs again \(for example bin\/qa drive --run <run folder>\)\.$/,
	);
	assert.notEqual(driveSilentMessage(last), QA_STOP_MESSAGE);
	for (const name of WRITES)
		assert.deepEqual(await refusedText(await proxy(requests[name]())), silentRefusal(last), name);
	for (const name of READS)
		assert.ok(passes(await proxy(requests[name]())), `${name} was refused while drive was silent`);
	for (const path of uploads) assert.deepEqual(await refusedText(await uploadPost(path)), silentRefusal(last), path);
	assert.deepEqual(ran, []);
	assert.deepEqual(await records(), before);

	const restarted = await beat();
	assert.equal(restarted.status, 200);
	for (const name of WRITES)
		assert.ok(passes(await proxy(requests[name]())), `${name} stayed refused after drive came back`);
});

test("a heartbeat never changes the stop state: a stopped preview stays stopped under a plain drive, and STOP-P0 wins when drive is also silent", async () => {
	await beat();
	await push({ stopped: true });
	const stopped = await records();
	for (let i = 0; i < 3; i++) assert.equal((await beat()).status, 200);
	assert.deepEqual({ ...(await records()), heard: [] }, { ...stopped, heard: [] });
	assert.deepEqual(await readWriteRefusal(otherInstance), STOP);
	for (const name of WRITES) assert.deepEqual(await refusedText(await proxy(requests[name]())), stopRefusal, name);

	await silentFor(600);
	assert.deepEqual(await readWriteRefusal(otherInstance), STOP, "the silent-drive refusal hid STOP-P0");
	for (const name of WRITES) assert.deepEqual(await refusedText(await proxy(requests[name]())), stopRefusal, name);

	await push({ stopped: false });
	const last = (await heardAt())!;
	for (const name of WRITES)
		assert.deepEqual(await refusedText(await proxy(requests[name]())), silentRefusal(last), name);
	await beat();
	assert.equal(await readWriteRefusal(otherInstance), null, "a heartbeat on an open preview stopped it");
});

test("a stop pushed to one server instance refuses UI submits, replays, sign-ups and invite acceptances on every instance, with the STOP message", async () => {
	await beat();
	for (const name of WRITES) assert.ok(passes(await proxy(requests[name]())), `${name} was refused before any stop`);

	const stopped = await push({ stopped: true });
	assert.deepEqual([stopped.status, await stopped.json()], [200, { status: "ok", stopped: true }]);

	assert.deepEqual(await readWriteRefusal(otherInstance), STOP, "another instance's own pool does not read the stop");
	const cold = database.connect("runtime", { max: 1 });
	assert.deepEqual(await readWriteRefusal(cold), STOP, "a fresh instance does not read the stop");
	for (const name of WRITES) assert.deepEqual(await refusedText(await proxy(requests[name]())), stopRefusal, name);
	for (const name of READS) assert.ok(passes(await proxy(requests[name]())), `${name} was refused while stopped`);
	for (const path of uploads)
		assert.deepEqual(
			await refusedText(await uploadPost(path)),
			stopRefusal,
			`${path}, which the proxy skips so Next never cuts its body at 10 MB`,
		);
	assert.deepEqual(ran, [], "an upload handler ran while writes were stopped");
});

test("lifting the stop opens writes again on every instance, and each push is one audited flag change by qa-drive", async () => {
	await beat();
	await push({ stopped: true });
	const lifted = await push({ stopped: false });
	assert.deepEqual([lifted.status, await lifted.json()], [200, { status: "ok", stopped: false }]);
	assert.equal(await readWriteRefusal(otherInstance), null);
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

test("the heartbeat route refuses a call without this preview's cron secret, off QA previews and in production, and changes no data", async () => {
	await database.admin.execute(sql`DELETE FROM qa_drive_heartbeat`);
	const before = await records();
	const answers = [
		await beat(QA, ""),
		await beat(QA, `Bearer ${"d".repeat(64)}`),
		await beat({ ...QA, VERCEL_ENV: "production" }),
		await beat({ VERCEL_ENV: "preview", CRON_SECRET: SECRET }),
		await beat({ VERCEL_ENV: "preview", QA_PREVIEW_ID: "qa-main-e444" }),
	];
	assert.deepEqual(
		answers.map((a) => a.status),
		[401, 401, 404, 404, 503],
	);
	assert.deepEqual(await records(), before);
	assert.deepEqual(await readWriteRefusal(otherInstance), { kind: "drive-silent", message: driveSilentMessage(null) });
});

test("in production, on a non-QA preview and in local development the proxy never reads the stop or the heartbeat and refuses no write", async () => {
	await database.admin.execute(sql`DELETE FROM qa_drive_heartbeat`);
	await push({ stopped: true });
	try {
		for (const env of [
			{ VERCEL_ENV: "production", QA_PREVIEW_ID: "qa-main-e444" },
			{ VERCEL_ENV: "preview", QA_PREVIEW_ID: "" },
			{ VERCEL_ENV: undefined, QA_PREVIEW_ID: "" },
		]) {
			Object.assign(process.env, env);
			if (env.VERCEL_ENV === undefined) delete process.env.VERCEL_ENV;
			for (const name of WRITES)
				assert.ok(passes(await proxy(requests[name]())), `${name} refused on ${env.VERCEL_ENV ?? "local"}`);
		}
	} finally {
		Object.assign(process.env, QA);
		await push({ stopped: false });
	}
});
