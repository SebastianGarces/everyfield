import "../runs-in/react-server.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { outcomeOf } from "../../../packages/evry/src/context/compile.ts";
import { proposalRow } from "../../../packages/evry/src/proposals/review.ts";

const queued = "2026-12-05T12:01:00.000Z";
const mail = (over: object, readAt = "2026-12-05T12:02:00.000Z") => ({
	mail_state: "pending",
	mail_created_at: queued,
	mail_accepted_at: null,
	mail_bounced_at: null,
	job_state: "ready",
	job_error: null,
	queued_at: queued,
	read_at: readAt,
	...over,
});
const card = (invitationDelivery: object | undefined, operation = "seats.invite") =>
	proposalRow.parse({
		id: "00000000-0000-4000-8000-000000000003",
		conversationId: "00000000-0000-4000-8000-000000000004",
		operation,
		revision: 1,
		digest: "d",
		expiresAt: "2026-12-05T12:15:00Z",
		approvedAt: queued,
		status: "approved",
		review: { target: { kind: "church", id: "00000000-0000-4000-8000-000000000001", label: "Hope" }, changes: [] },
		outcome: "completed",
		executing: false,
		stale: null,
		receipt: { receiptId: "00000000-0000-4000-8000-000000000002", revision: "1" },
		now: "2026-12-05T12:02:00Z",
		...(invitationDelivery ? { invitationDelivery } : {}),
	});
const told = (raw: object | undefined, operation?: string) =>
	outcomeOf({ ...card(raw, operation), delivery: null }, "America/Chicago");

const SEATS = "it can be resent from Settings, Seats and invitations";

test("accepted, scheduled, sent and delivered invitation mail all read as Sent at the accept time", () => {
	for (const mail_state of ["accepted", "scheduled", "sent"]) {
		const shown = card(mail({ mail_state, mail_accepted_at: "2026-12-05T12:01:20.000Z", job_state: "succeeded" }));
		assert.deepEqual(shown.invitationDelivery, { state: "sent", at: "2026-12-05T12:01:20.000Z" }, mail_state);
	}
	assert.equal(
		told(mail({ mail_state: "sent", mail_accepted_at: "2026-12-05T12:01:20.000Z", job_state: "succeeded" })),
		"approved and applied: the invitation is saved; its email was sent: the email provider accepted it at 2026-12-05 6:01 AM CT",
	);
});

test("Evry is told a queued invitation's email is still sending, never that it was sent", () => {
	for (const over of [{}, { job_state: "retry_wait" }, { mail_state: "refused", job_state: "retry_wait" }]) {
		const text = told(mail(over));
		assert.equal(
			text,
			"approved and applied: the invitation is saved; its email is still sending and has not been sent yet",
		);
		assert.doesNotMatch(text, /email was sent|accepted it/);
	}
	assert.equal(
		told(mail({}), "seats.resendInvitation"),
		"approved and applied: the invitation is saved; its email is still sending and has not been sent yet",
	);
});

test("an unsent invitation mail older than 10 minutes is told as delayed and not sent", () => {
	for (const mail_state of ["pending", "unknown", "dispatched"])
		assert.equal(
			told(mail({ mail_state }, "2026-12-05T12:11:01.000Z")),
			`approved and applied: the invitation is saved, but its email has not gone out after 10 minutes, so it is delayed and not sent; ${SEATS}`,
		);
});

test("each failure kind is told as not sent with its reason", () => {
	const kinds = [
		[{ mail_state: "refused", job_state: "failed" }, "the email provider refused it"],
		[{ mail_state: "failed", job_state: "failed" }, "the email could not be sent"],
		[{ mail_state: "cancelled", job_state: "cancelled" }, "the email could not be sent"],
		[{ mail_state: "sent", mail_accepted_at: queued, mail_bounced_at: queued }, "the email bounced"],
		[{ job_state: "failed", job_error: "suppressed" }, "the address is blocked after an earlier bounce or complaint"],
	] as const;
	for (const [over, reason] of kinds)
		assert.equal(
			told(mail(over)),
			`approved and applied: the invitation is saved, but its email was not sent (${reason}); ${SEATS}`,
		);
});

test("a completed review with no invitation delivery keeps the plain outcome", () => {
	assert.equal(told(undefined), "approved and applied");
	assert.equal(card(undefined).invitationDelivery, undefined);
});
