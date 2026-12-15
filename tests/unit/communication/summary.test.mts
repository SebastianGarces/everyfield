import assert from "node:assert/strict";
import { test } from "node:test";
import { rates } from "../../../apps/web/src/features/communication/summary.ts";

test("INV-history: compare aggregate open rates in points only when both periods have deliveries", () => {
	const counts = { opened: 2, delivered: 10, reachable: 14, previousOpened: 6, previousDelivered: 10 };
	assert.deepEqual(rates(counts), { delivery: 1000 / 14, open: 20, delta: -40 });
	assert.equal(rates({ ...counts, previousDelivered: 0 }).delta, null);
	assert.deepEqual(rates({ ...counts, delivered: 0, reachable: 0 }), { delivery: null, open: null, delta: null });
});
