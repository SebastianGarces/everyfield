import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { realModelOptIn } from "../../integration/intelligence/real-model.mts";

const dev = "postgres://localhost/everyfield_ci";
const REAL = {
	EVERYFIELD_DISPOSABLE_DATABASE: "1",
	ASSESSMENT_EVAL_REAL_MODEL: "1",
	EVRY_MODEL: "gpt-6-luna",
	OPENAI_API_KEY: "sk-test-not-a-key",
	DATABASE_URL: dev,
};

test("INV-spend: the real-model evaluation runs only by opt-in, on disposable local Postgres, never on production", () => {
	assert.equal(
		realModelOptIn({ EVRY_MODEL: "gpt-6-luna", OPENAI_API_KEY: "sk", DATABASE_URL: dev }),
		null,
		"no opt-in, scripted",
	);
	assert.equal(realModelOptIn({ ...REAL, ASSESSMENT_EVAL_REAL_MODEL: "true" }), null, "only 1 opts in");
	const opted = realModelOptIn(REAL);
	assert.equal(opted?.meterUrl.hostname, "localhost");
	assert.equal(opted?.meterUrl.pathname, "/everyfield_ci");
	const refusals: [string, Record<string, string | undefined>, RegExp][] = [
		["production", { ...REAL, VERCEL_ENV: "production" }, /never on production/],
		["scripted switch", { ...REAL, EVRY_SCRIPTED_MODEL: "1" }, /EVRY_SCRIPTED_MODEL=1/],
		["another host", { ...REAL, DATABASE_URL: "postgres://u:p@ep-other-host.neon.tech/neondb" }, /DATABASE_URL/],
		["no disposable flag", { ...REAL, EVERYFIELD_DISPOSABLE_DATABASE: undefined }, /disposable/],
		["no database", { ...REAL, DATABASE_URL: undefined }, /disposable/],
		["no key", { ...REAL, OPENAI_API_KEY: undefined }, /OPENAI_API_KEY/],
		["another model", { ...REAL, EVRY_MODEL: "gpt-6" }, /gpt-6-luna/],
	];
	for (const [name, env, why] of refusals) assert.throws(() => realModelOptIn(env), why, name);
});
