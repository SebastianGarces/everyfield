import { plantOwner } from "../people/values.ts";
import { z } from "zod";
import { organizationOwner, tenantOwner } from "../access/results.ts";
import { instant } from "../common/time.ts";
import { accountId, defineSafeError, personId, recordId, revision, safeError, sameOwner } from "../common/values.ts";
import { commandEnvelope } from "../common/writes.ts";
import { relationshipPair, residentChoices } from "../organizations/subjects.ts";
import { normalizedEmail } from "./requests.ts";
import { invitationCode, invitationUse } from "./codes.ts";

export const ordinarySeatRole = z.enum(["admin", "member"]);
export const seatInvitationSubject = z.strictObject({
	purpose: z.literal("seat"),
	workspace: tenantOwner,
	role: ordinarySeatRole,
});
export const residentInvitationSubject = z.strictObject({
	purpose: z.literal("residency_link"),
	organization: organizationOwner,
	personId,
});
export const invitationSubject = z.discriminatedUnion("purpose", [
	seatInvitationSubject,
	residentInvitationSubject,
	z.strictObject({ purpose: z.literal("association"), pair: relationshipPair }),
]);
const proof = z.string().min(1).max(4096);
const addressedEmail = normalizedEmail.pipe(z.string().max(320));
const invitationIdInput = z.strictObject({ invitationId: recordId });

export const inviteSeatRequest = commandEnvelope(
	z.strictObject({ workspace: tenantOwner, recipientEmail: addressedEmail, role: ordinarySeatRole }),
);
export const inviteResidentRequest = commandEnvelope(
	z.strictObject({ organization: organizationOwner, personId, recipientEmail: addressedEmail }),
);
export const resendInvitationRequest = commandEnvelope(invitationIdInput);
export const revokeInvitationRequest = commandEnvelope(invitationIdInput);
export const describeInvitationRequest = z.strictObject({ proof });
export const acceptSeatInvitationRequest = commandEnvelope(invitationIdInput.extend({ proof }));
export const acceptOfferedSeatInvitationRequest = commandEnvelope(invitationIdInput);
export const respondResidentInvitationRequest = commandEnvelope(
	z.discriminatedUnion("decision", [
		invitationIdInput.extend({ proof, decision: z.literal("accept"), choices: residentChoices }),
		invitationIdInput.extend({ proof, decision: z.literal("decline") }),
	]),
);
export const listInvitationsRequest = z.strictObject({ workspace: tenantOwner, after: recordId.optional() });

const unavailable = z.strictObject({ status: z.literal("unavailable") });
const description = {
	invitationId: recordId,
	subject: invitationSubject,
	revision,
	inviterDescription: z.string().trim().min(1).max(500),
	workspaceName: z.string().trim().min(1).max(200),
	expiresAt: instant,
};
export const invitationDescriptionResult = z.union([
	unavailable,
	z.strictObject({ status: z.literal("pending"), ...description }),
	z.strictObject({
		status: z.literal("expired"),
		inviterDescription: description.inviterDescription,
		workspaceName: description.workspaceName,
		ownerName: z.string().trim().min(1).max(200).nullable(),
		expiresAt: instant,
	}),
]);
export const invitationCodeContext = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("invalid") }),
	z.strictObject({ status: z.literal("rate_limited"), retryAt: instant }),
	z.strictObject({ status: z.literal("early_access"), code: invitationCode }),
	z.strictObject({
		status: z.literal("organization"),
		code: invitationCode,
		organizationName: z.string().trim().min(1).max(200),
	}),
	z.strictObject({
		status: z.literal("seat"),
		code: invitationCode,
		description: z.strictObject({ status: z.literal("pending"), ...description }),
		zone: z.string(),
	}),
]);
export type InvitationCodeContext = z.infer<typeof invitationCodeContext>;

export const invitationViewerFit = z.discriminatedUnion("fit", [
	z.strictObject({ fit: z.literal("recipient") }),
	z.strictObject({ fit: z.literal("other_account"), recipientEmail: addressedEmail }),
	z.strictObject({ fit: z.literal("seated") }),
	z.strictObject({ fit: z.literal("linked") }),
]);
const sent = {
	...description,
	recipientEmail: addressedEmail,
	sentAt: instant,
	resendAvailableAt: instant,
	code: invitationCode.nullable(),
};
export const pendingInvitation = z.strictObject({ status: z.literal("pending"), ...sent });
export const invitationDelivery = z.discriminatedUnion("state", [
	z.strictObject({ state: z.literal("sending"), since: instant }),
	z.strictObject({ state: z.literal("delayed"), since: instant }),
	z.strictObject({ state: z.literal("sent"), at: instant }),
	z.strictObject({ state: z.literal("not_sent"), reason: z.enum(["refused", "failed", "bounced", "blocked"]) }),
]);
export const listedInvitation = z.strictObject({
	status: z.enum(["pending", "expired"]),
	...sent,
	delivery: invitationDelivery,
});
export const usedInvitation = z.strictObject({
	invitationId: recordId,
	role: ordinarySeatRole,
	recipientEmail: addressedEmail,
	joined: invitationUse,
});
export const invitationListResult = z
	.strictObject({
		workspace: tenantOwner,
		items: z.array(listedInvitation).max(100),
		used: z.array(usedInvitation).max(100),
		next: recordId.nullable(),
		completeness: z.enum(["complete", "partial"]),
	})
	.refine((v) =>
		v.items.every((i) =>
			i.subject.purpose === "seat"
				? sameOwner(i.subject.workspace, v.workspace)
				: i.subject.purpose === "residency_link" && sameOwner(i.subject.organization, v.workspace),
		),
	);
export const invitationSentResult = z.strictObject({ invitation: pendingInvitation });
export const invitationRevokedResult = z.strictObject({
	status: z.literal("revoked"),
	invitationId: recordId,
	revision,
});

const acceptedSeat = z.discriminatedUnion("kind", [
	z.strictObject({
		kind: z.literal("plant"),
		workspace: plantOwner,
		seatId: recordId,
		role: ordinarySeatRole,
		personId,
	}),
	z.strictObject({
		kind: z.literal("organization"),
		workspace: organizationOwner,
		seatId: recordId,
		role: ordinarySeatRole,
	}),
]);
export const seatInvitationAcceptedResult = z.strictObject({
	status: z.literal("accepted"),
	invitationId: recordId,
	accountId,
	registrationState: z.literal("active"),
	seat: acceptedSeat,
});
export const residentInvitationDecisionResult = z.union([
	z.strictObject({
		status: z.literal("accepted"),
		invitationId: recordId,
		linkId: recordId,
		organization: organizationOwner,
		personId,
		consentRevision: revision,
		choices: residentChoices,
	}),
	z.strictObject({ status: z.literal("declined"), invitationId: recordId }),
]);
export const invitationError = z.discriminatedUnion("code", [
	...safeError.options,
	defineSafeError("invitation_unavailable", {}, "never"),
	defineSafeError("already_linked", {}, "never"),
	defineSafeError("already_seated", {}, "never"),
	defineSafeError("invitation_rate_limited", { retryAt: instant }, "same_request"),
	defineSafeError("invitation_cooldown", { retryAt: instant }, "same_request"),
	defineSafeError("idempotency_conflict", {}, "never"),
	defineSafeError("address_blocked", {}, "never"),
]);
export type InvitationSubject = z.infer<typeof invitationSubject>;
export type InvitationViewerFit = z.infer<typeof invitationViewerFit>;
export type InvitationDelivery = z.infer<typeof invitationDelivery>;
