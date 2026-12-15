import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregate } from "../../../apps/web/src/features/communication/summary.ts";

const now = Date.UTC(2026, 11, 15);
function send(days: number, delivered: number, opened: number) {
	return {
		item: { countsAsSent: true, sentAt: new Date(now - days * 86400000).toISOString() },
		counts: { sent: delivered + 1, delivered, opened, bounced: 1, reachable: delivered + 2 },
		people: ["a", null, "a"],
	};
}
test("weights opens by deliveries, counts each known person once and includes each boundary once", () => {
	const recent = send(0, 1, 1);
	recent.people.push("b");
	const draft = send(1, 100, 99);
	draft.item.countsAsSent = false;
	assert.deepEqual(
		aggregate([recent, send(30, 9, 1), send(31, 2, 1), send(60, 8, 5), send(61, 40, 0), draft, send(-1, 20, 5)], now),
		{ messages: 2, audience: 2, sent: 12, delivery: 1000 / 14, open: 20, delta: -40, bounced: 2 },
	);
});
test("zero denominators and missing prior data leave rates and comparisons unavailable", () => {
	const empty = aggregate([], now);
	assert.equal(empty.delivery, null);
	assert.equal(empty.open, null);
	assert.equal(aggregate([send(3, 4, 0)], now).delta, null);
	assert.equal(aggregate([send(0, 0, 0), send(45, 2, 1)], now).delta, null);
});
