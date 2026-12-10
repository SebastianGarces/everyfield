import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { scriptedModel } from "../../../packages/evry-scripted/src/scripted.ts";

async function weeklyReminderDue(clock: string) {
	const reply = await scriptedModel().doGenerate({
		prompt: [
			{ role: "system", content: `Current time (trusted server clock): ${clock}. ` },
			{ role: "user", content: [{ type: "text", text: "remind me every monday to review the pipeline" }] },
		],
		tools: ["tasks_read", "propose_change"].map((name) => ({ type: "function", name, inputSchema: {} })),
	} as never);
	const call = reply.content.find((c) => c.type === "tool-call");
	assert.ok(call?.type === "tool-call");
	return JSON.parse(call.input).input.due;
}

for (const tz of ["Asia/Tokyo", "Pacific/Auckland", "UTC", "America/Los_Angeles"]) {
	test(`a weekly reminder is due on the church's next Monday with the process clock in ${tz}`, async () => {
		const before = process.env.TZ;
		process.env.TZ = tz;
		try {
			assert.equal(await weeklyReminderDue("2026-11-16T03:00:00.000Z"), "2026-11-16");
			assert.equal(await weeklyReminderDue("2026-11-17T02:00:00.000Z"), "2026-11-16");
			assert.equal(await weeklyReminderDue("2026-11-17T06:00:00.000Z"), "2026-11-23");
			assert.equal(await weeklyReminderDue("2026-03-08T07:30:00.000Z"), "2026-03-09");
			assert.equal(await weeklyReminderDue("2026-03-10T04:30:00.000Z"), "2026-03-09");
		} finally {
			if (before === undefined) delete process.env.TZ;
			else process.env.TZ = before;
		}
	});
}
