import "../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { composePreviewEnv } from "../../.agents/skills/verify-preview/scripts/preview-env.mjs";

test("INV-preview: a remote setting in any layer stops preview composition without exposing values", () => {
	const local = { DATABASE_URL: "postgres://localhost/everyfield_ci" };
	const remote = { IDENTITY_AUTH_DATABASE_URL: "postgres://hidden.example/db" };
	for (const layers of [
		[remote, local],
		[local, remote],
		[local, {}, remote],
	]) {
		assert.throws(
			() => composePreviewEnv(layers[0], layers[1], layers[2]),
			(e: Error) => e.message.includes("IDENTITY_AUTH_DATABASE_URL") && !e.message.includes("hidden"),
		);
	}
});

test("OPS-76: the composed preview env trusts the preview's own URL whatever the env files hold; an explicit config wins", () => {
	const env = {
		IDENTITY_SECRET: "main-secret",
		IDENTITY_ORIGIN: "https://stale.localhost",
		DATABASE_URL: "postgres://localhost/everyfield_ci",
	};
	assert.equal(env.IDENTITY_ORIGIN, "https://stale.localhost");
	const fixed = { CI: "true" };
	const composed = composePreviewEnv(env, fixed);
	assert.equal(composed.IDENTITY_ORIGIN, "${PREVIEW_URL}");
	assert.equal(composed.CI, "true");
	assert.equal(composed.DATABASE_URL, env.DATABASE_URL);
	assert.equal(
		composePreviewEnv(env, fixed, { IDENTITY_ORIGIN: "http://explicit.test" }).IDENTITY_ORIGIN,
		"http://explicit.test",
	);
});

test("a preview env lacking identity settings gets throwaway ones beneath the env files' values, so it boots", () => {
	const env = {
		IDENTITY_SECRET: "main-secret",
		IDENTITY_ORIGIN: "https://stale.localhost",
		DATABASE_URL: "postgres://localhost/everyfield_ci",
	};
	const composed = composePreviewEnv(env, { CI: "true" });
	assert.equal(composed.IDENTITY_SECRET, "main-secret");
	assert.equal(composed.IDENTITY_ORIGIN, "${PREVIEW_URL}");
	assert.equal(composed.IDENTITY_MAIL_FROM, "preview@example.test");
	assert.match(composed.IDENTITY_MAIL_KEY, /^[a-f0-9]{64}$/);
	assert.match(composed.IDENTITY_ADDRESS_KEY, /^[a-f0-9]{64}$/);
	assert.notEqual(composed.IDENTITY_MAIL_KEY, composed.IDENTITY_ADDRESS_KEY);
	assert.equal(new URL(composed.IDENTITY_DATABASE_URL).port, "1");
	assert.equal(new URL(composed.IDENTITY_AUTH_DATABASE_URL).port, "1");
	assert.equal(composed.DATABASE_URL, env.DATABASE_URL);
});
