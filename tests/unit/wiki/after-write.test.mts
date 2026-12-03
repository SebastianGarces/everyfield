import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { afterWrite } from "../../../apps/web/src/features/wiki/model.ts";

const ok = (slug: string | null) => ({ status: "ok" as const, revision: "1", state: "published" as const, slug });

test("a published new article opens its own page, not the editor", () => {
	assert.deepEqual(afterWrite("publish", ok("prayer-team"), null), { kind: "open", path: "/wiki/prayer-team" });
});

test("publishing an existing article opens its page under the new slug", () => {
	assert.deepEqual(afterWrite("publish", ok("prayer-team-2"), "prayer-team"), {
		kind: "open",
		path: "/wiki/prayer-team-2",
	});
	assert.deepEqual(afterWrite("publish", ok(null), "prayer-team"), { kind: "open", path: "/wiki/prayer-team" });
});

test("saving a new draft keeps the editor and moves the address to its edit path", () => {
	assert.deepEqual(afterWrite("save", ok("prayer-team"), null), { kind: "address", path: "/wiki/prayer-team/edit" });
});

test("saving a known draft stays put", () => {
	assert.equal(afterWrite("save", ok("prayer-team"), "prayer-team"), null);
});

test("a failed publish or save goes nowhere", () => {
	for (const status of ["conflict", "denied", "invalid", "review"] as const) {
		assert.equal(afterWrite("publish", { status }, "prayer-team"), null);
		assert.equal(afterWrite("save", { status }, null), null);
	}
	assert.equal(afterWrite("publish", { status: "lost" }, null), null);
});
