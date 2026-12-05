import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { toastDuration } = await import("../../../packages/ui/src/controls/Toaster.tsx");

const undo = { label: "Undo", onSelect() {} };

test("a toast that offers an action stays 10 seconds, so a phone user, who has no hover to pause it, can read it and tap the action", () => {
	assert.equal(toastDuration({ action: undo }), 10_000);
	assert.equal(toastDuration({ tone: "info", action: undo }), 10_000);
});

test("a plain toast leaves after 5 seconds, an error toast stays until closed, and a set duration wins", () => {
	assert.equal(toastDuration({}), 5000);
	assert.equal(toastDuration({ tone: "error" }), Infinity);
	assert.equal(toastDuration({ tone: "error", action: undo }), Infinity);
	assert.equal(toastDuration({ action: undo, duration: 3000 }), 3000);
});
