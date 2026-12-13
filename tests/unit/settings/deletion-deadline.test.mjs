import assert from "node:assert/strict";
import { test } from "node:test";
import { cancellationDeadline } from "../../../apps/web/src/features/settings/model.ts";

test("INV-dates: organization cancellation uses its local date and the verified zone wins on reload", () => {
	const until = "2027-01-08T05:06:00.000Z";
	const expected = "Jan 7, 2027, 11:06 PM CT";
	assert.equal(cancellationDeadline("organization", until, "America/Chicago"), expected);
	assert.equal(cancellationDeadline("organization", until, "America/New_York", "America/Chicago"), expected);
});
