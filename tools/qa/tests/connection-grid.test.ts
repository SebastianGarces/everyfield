import { test } from "node:test";
import assert from "node:assert/strict";
import { report, verify } from "../run-connections.ts";

test("INV-tenancy: a denied-action regression stays visible alongside every remaining connection cell", () => {
	const lines = report((id) => {
		if (id === "CONN.01.ML") assert.fail("Unexpected diagnostic that must stay private");
		verify(id !== "CONN.01.MB", "P0 action succeeded");
		return "refused";
	});
	assert.equal(new Set(lines.map((line) => line.split(" ")[0])).size, 34);
	assert.deepEqual(
		lines.filter((l) => l.includes("FAIL")),
		["CONN.01.ML | Member team lead | FAIL QA app check failed", "CONN.01.MB | Member | FAIL P0 action succeeded"],
	);
	assert.match(lines.at(-1)!, /^CONN.04.TR .* PASS/);
});
