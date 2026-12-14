import "../runs-in/render.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { invitationListResult } from "../../../packages/contracts/src/identity/invitations.ts";
import { deliveryView } from "../../../apps/web/src/features/identity/seats/delivery.ts";
import {
	awaitingDelivery,
	freshInvite,
	withInvitation,
	invitationText,
	withDeliveries,
	type SeatsData,
} from "../../../apps/web/src/features/identity/seats/model.ts";

const plant = { kind: "plant", id: "00000000-0000-4000-8000-000000000001" } as const;
const item = (id: string, revision: string, delivery: unknown) => ({
	status: "pending",
	invitationId: `00000000-0000-4000-8000-00000000000${id}`,
	subject: { purpose: "seat", workspace: plant, role: "member" },
	revision,
	inviterDescription: "Pat Owner",
	workspaceName: "Grace Church",
	expiresAt: "2027-01-04T05:00:00.000Z",
	recipientEmail: `person${id}@example.test`,
	sentAt: "2026-12-05T05:00:00.000Z",
	resendAvailableAt: "2026-12-05T05:01:00.000Z",
	code: null,
	delivery,
});
const list = (...items: unknown[]) =>
	invitationListResult.parse({ workspace: plant, items, used: [], next: null, completeness: "complete" });
const data = (invitations: ReturnType<typeof list>) => ({ invitations }) as unknown as SeatsData;

test("each delivery state reads as its own label, and Not sent says why in plain words", () => {
	const zone = "America/Chicago";
	assert.deepEqual(deliveryView({ state: "sending", since: "2026-12-05T05:00:00.000Z" } as never, zone), {
		status: "measured",
		label: "Sending",
		detail: "The email is on its way.",
	});
	const sent = deliveryView({ state: "sent", at: "2026-12-05T05:08:00.000Z" } as never, zone);
	assert.equal(sent.label, "Sent");
	assert.equal(sent.detail, "Email sent Dec 4, 11:08 PM CT.");
	assert.equal(deliveryView({ state: "delayed", since: "2026-12-05T05:00:00.000Z" } as never, zone).label, "Delayed");
	const reasons = {
		refused: "The email provider refused it.",
		failed: "The email could not be sent.",
		bounced: "The email bounced.",
		blocked: "This address is blocked after an earlier bounce or complaint.",
	} as const;
	for (const [reason, detail] of Object.entries(reasons))
		assert.deepEqual(deliveryView({ state: "not_sent", reason } as never, zone), {
			status: "risk",
			label: "Not sent",
			detail,
		});
});

test("the list keeps re-reading only while a row is Sending or Delayed", () => {
	const sent = item("1", "1", { state: "sent", at: "2026-12-05T05:08:00.000Z" });
	const failed = item("2", "1", { state: "not_sent", reason: "refused" });
	assert.equal(awaitingDelivery(data(list(sent, failed))), false);
	assert.equal(
		awaitingDelivery(data(list(sent, item("3", "1", { state: "sending", since: "2026-12-05T05:00:00.000Z" })))),
		true,
	);
	assert.equal(
		awaitingDelivery(data(list(item("3", "1", { state: "delayed", since: "2026-12-05T05:00:00.000Z" })))),
		true,
	);
});

test("a re-read updates each row's delivery in place and ignores a row whose revision moved on", () => {
	const sending = { state: "sending", since: "2026-12-05T05:00:00.000Z" };
	const held = data(list(item("1", "1", sending), item("2", "2", sending)));
	const fresh = list(
		item("1", "1", { state: "sent", at: "2026-12-05T05:01:00.000Z" }),
		item("2", "1", { state: "not_sent", reason: "refused" }),
	);
	const next = withDeliveries(held, fresh).invitations!.items;
	assert.deepEqual(
		next.map((i) => i.delivery),
		[{ state: "sent", at: "2026-12-05T05:01:00.000Z" }, sending],
	);
	assert.deepEqual(
		next.map((i) => i.recipientEmail),
		["person1@example.test", "person2@example.test"],
	);
});

test("a pending or expired row gives its expiry in church-local time with the zone, like a used row's join time", () => {
	const zone = "America/Chicago";
	const [pending] = list(item("1", "1", { state: "sending", since: "2026-12-05T05:00:00.000Z" })).items;
	assert.equal(invitationText(pending!, zone), "Member · sent Dec 4, 11:00 PM CT · expires Jan 3, 2027, 11:00 PM CT");
	assert.equal(
		invitationText({ ...pending!, status: "expired" } as never, zone),
		"Member · expired Jan 3, 2027, 11:00 PM CT",
	);
});

test("INV-seats: only managers can replace an expired seat with a fresh invitation for the same recipient and role", () => {
	const delivery = { state: "sent", at: "2026-12-05T05:08:00.000Z" };
	const invitations = list({
		...item("1", "3", delivery),
		status: "expired",
		subject: { purpose: "seat", workspace: plant, role: "admin" },
	});
	const current = { ...data(invitations), workspace: invitations.workspace, canManage: true, revision: "12" };
	const [row] = invitations.items;
	assert.ok(row);
	const requestKey = "seat-invite-00000000-0000-4000-8000-000000000002";
	assert.deepEqual(freshInvite(current, row)?.(requestKey), {
		requestKey,
		expectedRevision: "12",
		input: { workspace: plant, recipientEmail: "person1@example.test", role: "admin" },
	});
	assert.equal(freshInvite({ ...current, canManage: false }, row), null);
	assert.equal(freshInvite(current, { ...row, status: "pending" }), null);
	const fresh = {
		...row,
		status: "pending" as const,
		invitationId: list(item("2", "1", delivery)).items[0]!.invitationId,
	};
	assert.deepEqual(withInvitation(current, fresh).invitations?.items, [fresh]);
});
