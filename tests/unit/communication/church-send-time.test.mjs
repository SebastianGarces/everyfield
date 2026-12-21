import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { churchTime } from "../../../packages/contracts/src/common/church-time.ts";
import { instantOfInput } from "../../../apps/web/src/components/time.ts";
import { presets, windowBounds } from "../../../apps/web/src/features/communication/scheduleWindow.ts";
import { savedWhen } from "../../../apps/web/src/features/documents/model.ts";

process.env.TZ = "America/New_York";
const church = "America/Chicago";

test("a send time typed on an Eastern computer is read as church time and shown back unchanged", () => {
	const at = instantOfInput("2026-12-10T10:00", church);
	assert.equal(at?.toISOString(), "2026-12-10T16:00:00.000Z");
	assert.equal(churchTime(at.toISOString(), church, 2026), "Thu Dec 10 · 10:00 AM CT");
	assert.equal(instantOfInput("", church), null);
	assert.equal(instantOfInput("2026-12-10", church), null);
});

test("the quick send times name church time and land on the church's tomorrow and Sunday", () => {
	const now = Date.parse("2026-12-05T05:30:00Z");
	const [tomorrow, sunday] = presets(now, church);
	assert.equal(tomorrow.label, "Tomorrow, 9:00 AM CT");
	assert.equal(tomorrow.at.toISOString(), "2026-12-05T15:00:00.000Z", "it is still Dec 4 at the church");
	assert.equal(churchTime(tomorrow.at.toISOString(), church, 2026), "Sat Dec 5 · 9:00 AM CT");
	assert.equal(sunday.label, "Sunday, 8:00 AM CT");
	assert.equal(sunday.at.toISOString(), "2026-12-06T14:00:00.000Z");
});

test("the send window's earliest and latest times are church time", () => {
	const now = Date.parse("2026-12-04T15:00:00Z");
	assert.deepEqual(windowBounds(now, church), { min: "2026-12-04T09:00", max: "2027-01-03T09:00" });
});

test("a saved document's time reads in church time with its zone", () => {
	assert.equal(savedWhen("2026-12-04T23:36:00.000Z", church), "Dec 4, 2026, 5:36 PM CT");
});
