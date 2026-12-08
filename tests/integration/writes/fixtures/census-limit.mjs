import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkSamples } from "../budgets.mjs";
import { censusPhases, withinLimit } from "../limit.mjs";

const directory = process.env.CENSUS_FIXTURE;
const limit = Number(process.env.CENSUS_LIMIT);
const files = ["census-passing.mjs", ...process.env.CENSUS_SUITE.split(",")].map((name) =>
	fileURLToPath(new URL(name, import.meta.url)),
);
const { NODE_TEST_CONTEXT, ...env } = process.env;

test("the census", async () => {
	const phases = censusPhases({ directory, cwd: directory, env, files });
	let proved = false;
	const value = await withinLimit({ limit, phases }, async (pending, attempt) => {
		if (!proved) {
			const requests = await phases.run("requests", ["-e", "console.log('proved')"], []);
			if (requests.exit !== 0) throw Error("requests failed");
			proved = true;
		}
		const label = attempt === 1 ? "behaviors" : "behaviors-retry";
		const behaviors = await phases.run(
			label,
			["--test", "--test-concurrency=" + files.length, ...phases.reporters(label), ...pending],
			[],
		);
		if (behaviors.exit !== 0) throw Error("behaviors failed: " + behaviors.evidence);
		return "passed";
	});
	const { rows, limits } = JSON.parse(process.env.CENSUS_SAMPLES ?? '{"rows":[],"limits":{}}');
	assert.deepEqual(checkSamples(rows, limits), []);
	console.log("the census " + value);
});
