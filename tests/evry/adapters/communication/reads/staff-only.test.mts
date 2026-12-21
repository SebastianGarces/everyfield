import "../../../../support/check-local.mts";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { COMMUNICATION_READS } from "../../../../../packages/evry/src/adapters/communication/reads/index.ts";
import type { EvryActor } from "../../../../../packages/evry/src/context/actor.ts";
import { REVIEWED_WRITES } from "../../../../../packages/evry/src/proposals/review.ts";
import type { ReviewedWrite } from "../../../../../packages/evry/src/proposals/types.ts";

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

test("INV-staff-history: a mail or invitation review card stays readable only while the reader's seat may run its write, so a seat changed to Member reads none of its subject or recipients", () => {
	const mailCards = (Object.values(REVIEWED_WRITES) as ReviewedWrite<unknown>[]).filter(
		(w) =>
			(w.operation.startsWith("communication.") && w.operation !== "communication.correctContactLog") ||
			w.operation === "evry.prepareMeetingInvitation" ||
			w.operation === "evry.reuseRecipe",
	);
	assert.ok(mailCards.length >= 10, "every mail and invitation write is covered");
	for (const write of mailCards) {
		for (const role of ["owner", "admin"] as const) assert.ok(write.allowed(seat(role)), `${role} ${write.operation}`);
		assert.equal(write.allowed(seat("member")), false, `member ${write.operation}`);
		assert.equal(write.allowed(seat(null, "organization")), false, `network ${write.operation}`);
	}
});
