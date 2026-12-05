import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { setServerEnv } from "../../support/server-env.mts";
import { isTestDeployment } from "../../../packages/db/src/deployment.ts";
import type { Database } from "../../../packages/db/src/client.ts";
import type { ProviderKey } from "../../../packages/contracts/src/common/values.ts";
import { deliveryTransport, mailReady } from "../../../apps/web/src/server/mail/transport.ts";
import { createResendTransport } from "../../../apps/web/src/server/jobs/resend.ts";

const storedKey = (key: string) => key as ProviderKey;
const saved = { ...process.env };
const setEnv = (values: Record<string, string | undefined>) => {
	for (const name of ["RESEND_API_KEY", "VERCEL_ENV"]) delete process.env[name];
	setServerEnv();
	for (const [name, value] of Object.entries(values)) {
		if (value === undefined) delete process.env[name];
		else process.env[name] = value;
	}
};
afterEach(() => {
	for (const name of Object.keys(process.env)) if (!(name in saved)) delete process.env[name];
	Object.assign(process.env, saved);
});
const watchedOutbox = () => {
	const touched: string[] = [];
	const outbox = new Proxy(
		{},
		{
			get(_, property) {
				touched.push(String(property));
				throw new Error("production touched the outbox");
			},
		},
	) as Database;
	return { outbox, touched };
};

test("AC:CASE-COM-003 the capture outbox opens in local, development or preview, with or without a provider key", () => {
	assert.equal(isTestDeployment({}), true);
	assert.equal(isTestDeployment({ VERCEL_ENV: "development" }), true);
	assert.equal(isTestDeployment({ VERCEL_ENV: "preview" }), true);
	assert.equal(isTestDeployment({ VERCEL_ENV: "production" }), false);
	assert.equal(isTestDeployment({ VERCEL_ENV: "something-new" }), false);
	assert.equal(isTestDeployment({ RESEND_API_KEY: "re_live" }), true);
	assert.equal(isTestDeployment({ VERCEL_ENV: "preview", RESEND_API_KEY: "re_live" }), true);
	assert.equal(isTestDeployment({ VERCEL_ENV: "production", RESEND_API_KEY: "re_live" }), false);
	assert.equal(isTestDeployment({ VERCEL_ENV: "something-new", RESEND_API_KEY: "re_live" }), false);
});

test("AC:CASE-COM-003 production without a provider key is not ready, so nothing is recorded or sent", () => {
	setEnv({ VERCEL_ENV: "production" });
	assert.equal(mailReady(), null);
	setEnv({ VERCEL_ENV: "production", RESEND_API_KEY: "   " });
	assert.equal(mailReady(), null);
});

test("AC:CASE-COM-003 production sending posts to the provider unchanged and never touches the outbox", async () => {
	setEnv({ VERCEL_ENV: "production", RESEND_API_KEY: "re_live_key" });
	const ready = mailReady();
	assert.equal(ready?.apiKey, "re_live_key");
	const { outbox, touched } = watchedOutbox();
	const calls: string[] = [];
	const provider: typeof fetch = async (url) => {
		calls.push(String(url));
		return String(url).endsWith("/batch")
			? Response.json({ data: [{ id: "provider-1" }] })
			: Response.json({ id: "provider-2" });
	};
	const result = await deliveryTransport({ ...ready!, outbox }, provider, {
		settle: async () => assert.fail("a provider send settles nothing"),
	}).send(
		{
			key: storedKey("k-2"),
			messages: [{ to: "a@example.test", subject: "S", html: "<p>x</p>", text: "x" }],
			scheduledAt: null,
		},
		AbortSignal.timeout(1_000),
	);
	assert.deepEqual(result, { outcome: "ids", ids: ["provider-1"] });
	const queued = await createResendTransport("re_live_key", outbox, provider).send(
		{ from: "f@example.test", to: "b@example.test", subject: "S", html: "<p>y</p>", text: "y" },
		storedKey("k-3"),
		AbortSignal.timeout(1_000),
	);
	assert.deepEqual(queued, { kind: "accepted", id: "provider-2" });
	assert.deepEqual(calls, ["https://api.resend.com/emails/batch", "https://api.resend.com/emails"]);
	assert.deepEqual(touched, []);
});
