import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { historySentAt, rates } from "../../../apps/web/src/features/communication/summary.ts";

test("INV-history: compare aggregate open rates in points only when both periods have deliveries", () => {
	const counts = { opened: 2, delivered: 10, reachable: 14, previousOpened: 6, previousDelivered: 10 };
	assert.deepEqual(rates(counts), { delivery: 1000 / 14, open: 20, delta: -40 });
	assert.equal(rates({ ...counts, previousDelivered: 0 }).delta, null);
	assert.deepEqual(rates({ ...counts, delivered: 0, reachable: 0 }), { delivery: null, open: null, delta: null });
});

test("INV-history: the Sent column dates only qualifying sends in mixed history", () => {
	const createdAt = "2026-10-01T12:00:00Z";
	const sentAt = "2026-10-02T12:00:00Z";
	const items = [
		{ createdAt, countsAsSent: false, sentAt: null },
		{ createdAt, countsAsSent: true, sentAt },
		{ createdAt, countsAsSent: false, sentAt },
		{ createdAt, countsAsSent: true, sentAt: null },
	];
	assert.deepEqual(items.map(historySentAt), [null, sentAt, null, null]);
});
