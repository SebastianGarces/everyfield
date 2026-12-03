import "../runs-in/render-module-mocks.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { afterPick } = await import("../../../apps/web/src/features/tasks/AssigneePicker.tsx");

const YOU = "11111111-1111-4111-8111-111111111111";
const MARIA = "22222222-2222-4222-8222-222222222222";
const BEN = "33333333-3333-4333-8333-333333333333";

test("the first pick in New task swaps out the creator it started with", () => {
	assert.deepEqual(afterPick([YOU], [YOU, MARIA], YOU), [MARIA]);
});

test("once swapped, picking yourself and another person adds them", () => {
	assert.deepEqual(afterPick([MARIA], [MARIA, YOU], undefined), [MARIA, YOU]);
	assert.deepEqual(afterPick([MARIA, YOU], [MARIA, YOU, BEN], undefined), [MARIA, YOU, BEN]);
});

test("a field already holding more than the creator only adds", () => {
	assert.deepEqual(afterPick([YOU, BEN], [YOU, BEN, MARIA], YOU), [YOU, BEN, MARIA]);
});

test("removing the creator is a removal, not a swap", () => {
	assert.deepEqual(afterPick([YOU], [], YOU), []);
});

test("without a starting value, as in editing and the other pickers, a pick adds", () => {
	assert.deepEqual(afterPick([YOU], [YOU, MARIA], undefined), [YOU, MARIA]);
});
