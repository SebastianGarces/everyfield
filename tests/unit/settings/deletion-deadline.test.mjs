import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { cancellationDeadline } from "../../../apps/web/src/features/settings/model.ts";

test("INV-dates: verified church and organization zones keep the local cancellation day after Eastern midnight", () => {
	const until = "2027-01-08T05:06:00.000Z";
	const expected = "Jan 7, 2027, 11:06 PM CT";
	assert.equal(cancellationDeadline("organization", until, "America/Chicago"), expected);
	assert.equal(cancellationDeadline("organization", until, "America/New_York", "America/Chicago"), expected);
	assert.equal(cancellationDeadline("workspace", until, "America/New_York", "America/Chicago"), expected);
});
