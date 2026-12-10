import { sql as querySql } from "../../../packages/db/node_modules/drizzle-orm/index.js";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { cookie, fixture, register } from "./support.mts";

const pg = createRequire(new URL("../../../packages/db/package.json", import.meta.url))("pg") as {
	Client: { prototype: { query: (...args: unknown[]) => unknown } };
};
const REGISTRATION_STATEMENTS = 18;

let f: Awaited<ReturnType<typeof fixture>>;
before(async () => {
	f = await fixture();
});
after(async () => {
	if (f) await f.close();
});

async function counted<T>(work: () => Promise<T>): Promise<{ value: T; statements: number }> {
	const query = pg.Client.prototype.query;
	let statements = 0;
	pg.Client.prototype.query = function (this: unknown, ...args: unknown[]) {
		statements++;
		return Reflect.apply(query, this, args);
	};
	try {
		return { value: await work(), statements };
	} finally {
		pg.Client.prototype.query = query;
	}
}

test("INV-census: one new-address registration reaches its signed-in pending session in one request and at most 18 statements", async () => {
	f.setIp("127.0.9.1");
	const { value: response, statements } = await counted(() =>
		register(f, "one-request@example.test", "plant_precreation"),
	);
	assert.deepEqual([response.status, await response.json()], [200, { status: "signed_in", next: "/onboarding" }]);
	const session = await (await f.req("get-session", undefined, cookie(response))).json();
	assert.equal(session.status, "pending_domain");
	assert.ok(
		statements <= REGISTRATION_STATEMENTS,
		`registration sent ${statements} statements, more than ${REGISTRATION_STATEMENTS}: the budget reserve, the intent, Better Auth's sign-up transaction (5), the user read back, the pending account transaction (4), the budget finish, then the login budget reserve, Better Auth's user and password reads and its session insert, and the login budget clear`,
	);
	assert.equal(f.pendingDeliveryCount(), 1, "the confirmation email is queued once, after the response");
});

test("a new-address registration whose confirmation email cannot be queued still signs the account in, and reports the failure", async () => {
	f.setIp("127.0.9.2");
	const email = "mail-down@example.test";
	f.setMailFault(true);
	let response: Response;
	try {
		response = await register(f, email);
		await f.runDeliveryRequests();
	} finally {
		f.setMailFault(false);
	}
	assert.deepEqual([response.status, await response.json()], [200, { status: "signed_in", next: "/onboarding" }]);
	assert.equal((await (await f.req("get-session", undefined, cookie(response))).json()).status, "pending_domain");
	const queued = await f.db.execute<{ n: number }>(
		querySql`SELECT count(*)::int n FROM mail m JOIN account a ON a.id=m.tenant_id JOIN auth_user u ON u.id=a.auth_user_id
			WHERE u.email=${email} AND m.purpose='email_verification'`,
	);
	assert.equal(queued.rows[0]!.n, 0);
	assert.ok(f.diagnostics.some((d) => (d as { outcome?: string }).outcome === "delivery_failed"));
});
