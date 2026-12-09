import assert from "node:assert/strict";
import { test } from "node:test";
import {
	emailUndecided,
	fieldLabel,
	invitationEmail,
	invitationShare,
	review as reviewSchema,
	savedText,
	shownChanges,
	shownNotes,
	valueText,
} from "../../../apps/web/src/features/evry/review/model.ts";

const zone = "America/Chicago";
const SEATS = "You can resend it from Seats and invitations.";
const invite = (delivery: unknown, over: object = {}) =>
	reviewSchema.parse({
		id: "p",
		conversationId: "c",
		operation: "seats.invite",
		revision: 1,
		digest: "d",
		expiresAt: "2026-12-05T12:15:00Z",
		approvedAt: "2026-12-05T12:01:00Z",
		status: "approved",
		review: {
			target: { kind: "church", id: "00000000-0000-4000-8000-000000000001", label: "Hope Fellowship" },
			changes: [
				{ field: "invitation", before: null, after: "ana@example.test" },
				{ field: "role", before: null, after: "admin" },
			],
			notes: ["Everyfield emails ana@example.test a link to join as an Admin. It works for 30 days."],
		},
		outcome: "completed",
		executing: false,
		receipt: { receiptId: "00000000-0000-4000-8000-000000000002", revision: "1" },
		stale: null,
		now: "2026-12-05T12:02:00Z",
		...(delivery === undefined ? {} : { invitationDelivery: delivery }),
		...over,
	});
const resend = (delivery: unknown, over: object = {}) =>
	invite(delivery, {
		operation: "seats.resendInvitation",
		review: {
			target: { kind: "invitation", id: "00000000-0000-4000-8000-000000000002", label: "jordan@example.test" },
			changes: [{ field: "invitation", before: "pending", after: "sent_again" }],
			notes: ["Everyfield emails jordan@example.test the invitation again. Its code and link stay the same."],
		},
		...over,
	});
const oldLink = (text: string) => /new link|old link|earlier link|no longer works|stops working/i.test(text);

const sending = { state: "sending", since: "2026-12-05T12:01:00.000Z" };
const sent = { state: "sent", at: "2026-12-05T12:01:30.000Z" };
const delayed = { state: "delayed", since: "2026-12-05T12:01:00.000Z" };
const notSent = (reason: string) => ({ state: "not_sent", reason });

const said = (card: ReturnType<typeof invite>) => [
	savedText(card),
	...shownChanges(card).map((x) => `${fieldLabel(x.field)}: ${valueText(x.field, x.after)}`),
	...shownNotes(card),
	invitationEmail(card, zone),
];
const claimsSent = (text: string) => /\b(was |been |is )?sent\b(?! again)|Everyfield emails/i.test(text);

test("a completed invite card whose mail is queued says the invitation is saved and its email is Sending, never sent", () => {
	const card = invite(sending);
	assert.deepEqual(said(card), [
		"Saved. The invitation to ana@example.test is created. Its email is sending.",
		"Invitation: ana@example.test",
		"Role: Admin",
		{ status: "measured", label: "Sending", detail: "The email is on its way.", state: "sending" },
	]);
	assert.equal(claimsSent(JSON.stringify(said(card))), false);
	assert.equal(emailUndecided(card), true);
});

test("an invite card whose mail the provider accepted shows Sent with the accept time", () => {
	const card = invite(sent);
	assert.deepEqual(invitationEmail(card, zone), {
		status: "positive",
		label: "Sent",
		detail: "Email sent Dec 5, 6:01 AM CST.",
		state: "sent",
	});
	assert.equal(savedText(card), "Saved. The invitation to ana@example.test is created. Its email was sent.");
	assert.equal(emailUndecided(card), false);
});

test("a not-sent invite card gives Seats' reason for each failure kind and points to Seats and invitations", () => {
	const reasons = {
		refused: "The email provider refused it.",
		failed: "The email could not be sent.",
		bounced: "The email bounced.",
		blocked: "This address is blocked after an earlier bounce or complaint.",
	};
	for (const [reason, detail] of Object.entries(reasons)) {
		const card = invite(notSent(reason));
		assert.deepEqual(invitationEmail(card, zone), {
			status: "risk",
			label: "Not sent",
			detail: `${detail} ${SEATS}`,
			state: "not_sent",
		});
		assert.equal(
			savedText(card),
			`Saved. The invitation to ana@example.test is created. Its email was not sent. ${SEATS}`,
		);
		assert.equal(emailUndecided(card), false);
	}
});

test("a delayed invite card says Delayed, not sent, with the Seats pointer, and keeps re-reading", () => {
	const card = invite(delayed);
	assert.deepEqual(invitationEmail(card, zone), {
		status: "attention",
		label: "Delayed",
		detail: `The email has not gone out after 10 minutes. ${SEATS}`,
		state: "delayed",
	});
	assert.equal(
		savedText(card),
		`Saved. The invitation to ana@example.test is created. Its email is delayed and not sent. ${SEATS}`,
	);
	assert.equal(emailUndecided(card), true);
});

test("a resend card shows the new email's delivery, keeps the code and link, and says Sent again only once the provider accepted it", () => {
	for (const delivery of [sending, delayed, notSent("refused")]) {
		const lines = said(resend(delivery));
		assert.equal(lines[1], "Invitation: Same code and link");
		assert.equal(oldLink(JSON.stringify(lines)), false);
		assert.equal(JSON.stringify(lines).includes("Sent again"), false, JSON.stringify(delivery));
		assert.equal(JSON.stringify(lines).includes("Everyfield emails"), false);
	}
	assert.deepEqual(said(resend(sent)), [
		"Saved. The invitation to jordan@example.test keeps its code and link. Its email was sent.",
		"Invitation: Sent again",
		{ status: "positive", label: "Sent", detail: "Email sent Dec 5, 6:01 AM CST.", state: "sent" },
	]);
});

test("a resend review the Owner approves says the code and link stay the same, and nothing on it says the invitation was sent", () => {
	const pending = resend(undefined);
	for (const card of [
		{ ...pending, status: "pending", outcome: null, approvedAt: null },
		{ ...pending, status: "approved", outcome: null, executing: true },
	] as const) {
		const lines = shownChanges(card).map((x) => `${fieldLabel(x.field)}: ${valueText(x.field, x.after)}`);
		assert.deepEqual(lines, ["Invitation: Same code and link"]);
		assert.deepEqual(shownNotes(card), [
			"Everyfield emails jordan@example.test the invitation again. Its code and link stay the same.",
		]);
		assert.equal(JSON.stringify([...lines, ...shownNotes(card)]).includes("Sent again"), false);
		assert.equal(invitationShare(card), null);
	}
});

test("paused mail keeps the delayed card text, and a card without delivery reads as before", () => {
	const paused = invite(sending, { mailDelayed: true });
	assert.equal(invitationEmail(paused, zone), null);
	assert.equal(emailUndecided(paused), false);
	assert.equal(
		savedText(paused),
		"The invitation to ana@example.test is saved, but its email is delayed. You do not need to send it again unless it expires.",
	);
	const plain = invite(undefined);
	assert.equal(invitationEmail(plain, zone), null);
	assert.deepEqual(shownNotes(plain), plain.review.notes);
	assert.equal(savedText(plain), "Saved. Hope Fellowship is updated.");
	const pending = invite(sending, { status: "pending", outcome: null, approvedAt: null });
	assert.equal(invitationEmail(pending, zone), null);
	assert.deepEqual(shownNotes(pending), pending.review.notes);
});

const share = { code: "K7M2QX", link: "https://everyfield.test/join/K7M2QX" };
test("a completed invite card offers its code and link, and says to share them instead when the email did not go out", () => {
	const also = "They can also join with this code or link.";
	const instead = "Share the code or link with them instead. Either one works until the invitation expires.";
	assert.deepEqual(invitationShare(invite(sending, { invitationShare: share })), { ...share, lead: also });
	assert.deepEqual(invitationShare(invite(sent, { invitationShare: share })), { ...share, lead: also });
	for (const delivery of [delayed, notSent("blocked")])
		assert.deepEqual(invitationShare(invite(delivery, { invitationShare: share })), { ...share, lead: instead });
	assert.deepEqual(invitationShare(invite(sending, { invitationShare: share, mailDelayed: true })), {
		...share,
		lead: instead,
	});
});

test("an invite card shows no code before approval or once the server stops sending one", () => {
	assert.equal(invitationShare(invite(sending)), null);
	assert.equal(
		invitationShare(invite(undefined, { status: "pending", outcome: null, approvedAt: null, invitationShare: share })),
		null,
	);
	assert.throws(() => invite(sending, { invitationShare: { ...share, code: "not a code" } }));
});

test("a completed resend card offers the same code and link, and says to share them instead when its email did not go out", () => {
	const also = "They can also join with this code or link.";
	const instead = "Share the code or link with them instead. Either one works until the invitation expires.";
	assert.deepEqual(invitationShare(resend(sending, { invitationShare: share })), { ...share, lead: also });
	assert.deepEqual(invitationShare(resend(sent, { invitationShare: share })), { ...share, lead: also });
	for (const delivery of [delayed, notSent("blocked")])
		assert.deepEqual(invitationShare(resend(delivery, { invitationShare: share })), { ...share, lead: instead });
	const paused = resend(sending, { invitationShare: share, mailDelayed: true });
	assert.deepEqual(invitationShare(paused), { ...share, lead: instead });
	assert.equal(
		savedText(paused),
		"The invitation to jordan@example.test is saved, but its email is delayed. Its code and link stay the same. You do not need to resend it unless it expires.",
	);
	assert.equal(oldLink(JSON.stringify(said(paused))), false);
	assert.equal(invitationShare(resend(notSent("blocked"))), null);
});
