import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { entryByline, overviewSubtitle } from "../../../apps/web/src/features/overview/model.ts";

const frame = { plantName: "Grace Church", phase: 2, role: "admin" };

test("with overview-role-subtitle off, the Overview subtitle names the church and phase as before", () => {
	assert.equal(overviewSubtitle(frame, false), "Grace Church · Phase 2 · Launch team");
});

test("with overview-role-subtitle on, the Overview subtitle also names the viewer's role", () => {
	assert.equal(overviewSubtitle(frame, true), "Grace Church · Phase 2 · Launch team · Admin");
	assert.equal(overviewSubtitle({ ...frame, role: "member" }, true), "Grace Church · Phase 2 · Launch team · Member");
});

for (const tz of ["UTC", "Asia/Tokyo"]) {
	test(`a Recent changes byline reads in church time with its zone, whatever the process clock (${tz})`, () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			const entry = { actor: { displayName: "Ana Ruiz" }, at: "2026-12-03T12:47:00.000Z" };
			assert.equal(entryByline(entry, "America/Chicago"), "Ana Ruiz · Thu Dec 3 · 6:47 AM CT");
			assert.equal(entryByline({ ...entry, actor: null }, "America/New_York"), "Everyfield · Thu Dec 3 · 7:47 AM ET");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
