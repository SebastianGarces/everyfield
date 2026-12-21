import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextRevision, revision, type Revision } from "../../../packages/contracts/src/common/index.ts";

test("nextRevision returns the next revision, past Number precision, and each result is a valid revision", () => {
	const cases: [string, string][] = [
		["0", "1"],
		["41", "42"],
		["9007199254740993", "9007199254740994"],
	];
	for (const [from, to] of cases) {
		const next: Revision = nextRevision(from);
		assert.equal(next, to);
		assert.equal(revision.safeParse(next).success, true);
	}
});
