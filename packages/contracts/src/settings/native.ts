import { z } from "zod";
import { instant, timeZone } from "../common/time.ts";
import { owner, recordId, revision, sessionId, tenantId } from "../common/values.ts";
import { commandEnvelope } from "../common/writes.ts";
import { normalizedEmail } from "../identity/requests.ts";

import { timezonePreference } from "./values.ts";
export { changePasswordRequest } from "../identity/requests.ts";
export { credentialOutcome, retainedAttribution, retainedHistoryReference } from "../identity/results.ts";

export const requestEmailChange = z.strictObject({ newEmail: normalizedEmail });
export const confirmEmailChange = z.strictObject({ proof: z.string().min(1).max(4096) });
const organizationSubject = z.strictObject({ kind: z.literal("organization"), id: tenantId });
export const deletionSubject = z.union([owner.options[0], owner.options[1], organizationSubject]);
const deletionRequest = {
	subject: deletionSubject,
	requestId: recordId,
	revision,
	requestedAt: instant,
	cancelUntil: instant,
};
export const deletionStatus = z
	.discriminatedUnion("status", [
		z.strictObject({ status: z.literal("pending_deletion"), ...deletionRequest }),
		z.strictObject({ status: z.literal("cancelled"), ...deletionRequest, cancelledAt: instant }),
		z.strictObject({ status: z.literal("purging"), ...deletionRequest }),
		z.strictObject({ status: z.literal("purged"), ...deletionRequest, livePurgedAt: instant, copyExpiresAt: instant }),
	])
	.refine((v) => Date.parse(v.cancelUntil) === Date.parse(v.requestedAt) + 30 * 86400000, {
		message: "invalid_cancellation_deadline",
	})
	.refine((v) => v.status !== "cancelled" || (v.cancelledAt >= v.requestedAt && v.cancelledAt < v.cancelUntil), {
		message: "invalid_cancellation_time",
	})
	.refine(
		(v) =>
			v.status !== "purged" ||
			(v.livePurgedAt >= v.cancelUntil &&
				v.copyExpiresAt >= v.livePurgedAt &&
				Date.parse(v.copyExpiresAt) <= Date.parse(v.livePurgedAt) + 7 * 86400000),
		{ message: "invalid_purge_horizon" },
	);
export type RestrictedDeletionContext = { kind: "restricted_deletion"; handle: z.infer<typeof sessionId> };
const deletionStatusRequest = z.strictObject({ subject: deletionSubject, requestId: recordId });
export const getAccountDeletionStatusRequest = deletionStatusRequest.extend({
	subject: deletionSubject.and(owner.options[0]),
});
export const getWorkspaceDeletionStatusRequest = deletionStatusRequest.extend({
	subject: deletionSubject.and(owner.options[1]),
});
export const getOrganizationDeletionStatusRequest = deletionStatusRequest.extend({ subject: organizationSubject });
export const cancelAccountDeletionRequest = commandEnvelope(getAccountDeletionStatusRequest);
export const openAccountDeletionRequest = z.strictObject({
	email: normalizedEmail,
	password: z.string().min(1).max(1024),
});
export const cancelWorkspaceDeletionRequest = commandEnvelope(getWorkspaceDeletionStatusRequest);
export const cancelOrganizationDeletionRequest = commandEnvelope(getOrganizationDeletionStatusRequest);
export const previewPersonalTimezoneRequest = z.strictObject({ timeZone });
export const setPersonalTimezoneRequest = commandEnvelope(
	z.strictObject({ timeZone, previewId: recordId, confirmed: z.literal(true) }),
);
export const personalTimezonePreview = z
	.strictObject({
		previewId: recordId,
		preference: timezonePreference,
		expectedRevision: revision,
		newZone: timeZone,
		asOf: instant,
		expiresAt: instant,
	})
	.refine((v) => v.expiresAt > v.asOf);
export const personalTimezoneResult = z.strictObject({ preference: timezonePreference.options[1] });
export type DeletionStatus = z.infer<typeof deletionStatus>;
