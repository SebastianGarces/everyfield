import assert from "node:assert/strict";
import { test } from "node:test";
import { lost, type Lost } from "../../../packages/contracts/src/common/index.ts";

test("lost is the one frozen lost outcome", () => {
	const outcome: Lost = lost;
	assert.deepEqual(outcome, { status: "lost" });
	assert.equal(Object.isFrozen(lost), true);
	assert.throws(() => {
		(lost as { status: string }).status = "ok";
	}, TypeError);
});

test("a failed request caught with lost resolves to lost", async () => {
	assert.equal(await Promise.reject(new Error("offline")).catch(() => lost), lost);
});
