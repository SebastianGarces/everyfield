import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { COMMUNICATION_READS } from "../../../../../packages/evry/src/adapters/communication/reads/index.ts";
import type { EvryActor } from "../../../../../packages/evry/src/context/actor.ts";

const seat = (role: EvryActor["role"], kind: "plant" | "organization" = "plant") =>
	({
		owner: { kind, id: randomUUID() },
		role,
		seatId: role ? randomUUID() : null,
		accountId: randomUUID(),
	}) as unknown as EvryActor;

test("INV-staff-history: Evry offers message history, detail, tracking, totals and drafts only to an Owner or Admin, and templates and one's own address to every seat", () => {
	const actors = {
		owner: seat("owner"),
		admin: seat("admin"),
		member: seat("member"),
		network: seat(null, "organization"),
	};
	const offered = Object.fromEntries(
		Object.entries(actors).map(([name, actor]) => [
			name,
			COMMUNICATION_READS.filter((read) => read.allowed(actor))
				.map((read) => read.operation)
				.sort(),
		]),
	);
	const staffOnly = [
		"communication.deliveryTotals",
		"communication.forMeeting",
		"communication.forPerson",
		"communication.get",
		"communication.getDraft",
		"communication.list",
		"communication.meetingRecipientTracking",
		"communication.preview",
	];
	const everySeat = ["communication.templates.list", "mail.suppression.listForSelf"];
	for (const name of ["owner", "admin"])
		for (const op of [...staffOnly, ...everySeat]) assert.ok(offered[name]!.includes(op), `${name} ${op}`);
	assert.deepEqual(offered.member, everySeat);
	assert.deepEqual(offered.network, []);
});
