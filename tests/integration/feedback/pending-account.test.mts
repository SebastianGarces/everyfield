import "../platform/setup.mts";
import { appCookie, appModule, closeAppPools, inRequest, useApp } from "../target/wp-056/security-web.mts";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql } from "../../../packages/db/src/query.ts";
import { fixture, type Fixture } from "../identity/invitations-support.mts";
import { feedbackWriter } from "../../../packages/domain/src/feedback/index.ts";

type Reply = { status: string; code?: string; value?: Record<string, unknown> };
type Actions = { sendFeedback: (input: unknown) => Promise<Reply> };
type Reads = { GET: (request: Request) => Promise<Response> };

let f: Fixture;
let actions: Actions;
let reads: Reads;
before(async () => {
	f = await fixture();
	process.env.VERCEL_GIT_COMMIT_SHA = "4f2a9c1e0b7d";
	useApp(f.runtimeUrl);
	actions = await appModule<Actions>("features/feedback/actions.ts");
	reads = await appModule<Reads>("features/feedback/read.ts");
});
after(async () => {
	await closeAppPools();
	await f?.close();
});

async function signedUp(confirmed: boolean) {
	const a = await f.account("pending_domain");
	if (!confirmed) await f.admin.execute(sql`UPDATE auth_user SET email_verified=false WHERE id=${a.user}::uuid`);
	return { ...a, cookie: await appCookie(f.admin, a.session) };
}
type SignedUp = Awaited<ReturnType<typeof signedUp>>;
const send = (who: SignedUp, input: Record<string, unknown>) =>
	inRequest({ cookie: who.cookie }, () => actions.sendFeedback(input));
const context = (who: SignedUp) =>
	inRequest({ cookie: who.cookie }, async () => {
		const r = await reads.GET(new Request("https://app.everyfield.test/feedback/read?what=context"));
		return (await r.json()) as Reply;
	});
const rowsOf = async (query: ReturnType<typeof sql>) => (await f.admin.execute(query)).rows;
const input = (requestKey = randomUUID()) => ({
	requestKey,
	category: "bug",
	description: "Set up your church stops after the first step",
	page: "Documents",
	address: "/documents",
	browser: "Safari 19 · iOS",
	screenWidth: 390,
	screenHeight: 844,
	theme: "light",
});

test("AC:CASE-ADM-001 a confirmed account that has not set up a church sends feedback with no church or role", async () => {
	const planter = await signedUp(true);
	assert.deepEqual(await context(planter), {
		status: "ok",
		value: { church: null, role: null, replyTo: planter.email, appVersion: "4f2a9c1" },
	});
	const sent = input();
	const first = await send(planter, sent);
	assert.equal(first.status, "ok", JSON.stringify(first));
	assert.equal(first.value?.replyTo, planter.email);
	assert.equal(first.value?.page, "Documents");
	assert.deepEqual(await send(planter, sent), first);

	const saved = await rowsOf(
		sql`SELECT id, page_label, page_address, church_label, role_label, browser, screen_width, screen_height, theme,
 app_version, status FROM feedback WHERE account_id=${planter.id}::uuid`,
	);
	assert.deepEqual(saved, [
		{
			id: first.value?.id,
			page_label: "Documents",
			page_address: "/documents",
			church_label: null,
			role_label: null,
			browser: "Safari 19 · iOS",
			screen_width: 390,
			screen_height: 844,
			theme: "light",
			app_version: "4f2a9c1",
			status: "new",
		},
	]);
	const id = String(first.value?.id);
	assert.deepEqual(
		await rowsOf(sql`SELECT tenant_id, kind, producer_key, state FROM job WHERE subject_record_id=${id}::uuid`),
		[{ tenant_id: planter.id, kind: "feedback_publication", producer_key: `feedback/${id}`, state: "ready" }],
	);
	assert.deepEqual(
		await rowsOf(sql`SELECT tenant_id, actor_id, action, kind FROM audit_event WHERE subject_id=${id}::uuid`),
		[{ tenant_id: planter.id, actor_id: planter.id, action: "feedback.received", kind: "create" }],
	);
	const [account] = await rowsOf(sql`SELECT registration_state FROM account WHERE id=${planter.id}::uuid`);
	assert.equal(account?.registration_state, "pending_domain");
});

test("AC:CASE-ADM-001 an account whose email is not confirmed is told to confirm it and nothing is saved", async () => {
	const unconfirmed = await signedUp(false);
	assert.deepEqual(await context(unconfirmed), { status: "refused", code: "email_unconfirmed" });
	assert.deepEqual(await send(unconfirmed, input()), { status: "refused", code: "email_unconfirmed" });
	assert.deepEqual(await rowsOf(sql`SELECT id FROM feedback WHERE account_id=${unconfirmed.id}::uuid`), []);
});

test("AC:CASE-ADM-001 a pending account being deleted is refused and a request with no session is signed out", async () => {
	const removed = await signedUp(true);
	await f.admin
		.execute(sql`INSERT INTO lifecycle_witness(kind,opaque_subject_id,request_revision,state,witness_checkpoint,
		cleanup_state,request_id,requested_at,cancel_until) VALUES('account',${removed.id}::uuid,1,'pending_deletion',1,
		'not_started',${randomUUID()},statement_timestamp(),statement_timestamp()+interval '720 hours')`);
	assert.deepEqual(await send(removed, input()), { status: "signed_out" });
	const sender = { status: "pending_domain", session: removed.session, accountId: removed.id } as const;
	assert.deepEqual(await feedbackWriter.submit(f.db, sender, input(), { appVersion: null }), {
		status: "refused",
		error: { code: "access_denied" },
	});
	assert.deepEqual(await inRequest({}, () => actions.sendFeedback(input())), { status: "signed_out" });
	assert.deepEqual(await rowsOf(sql`SELECT id FROM feedback WHERE account_id=${removed.id}::uuid`), []);
});
