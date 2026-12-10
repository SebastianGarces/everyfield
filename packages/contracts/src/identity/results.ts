import { z } from "zod";
import { instant } from "../common/time.ts";
import {
	accountId,
	correlationId,
	defineSafeError,
	eventId,
	owner,
	recordId,
	safeError,
	sessionId,
} from "../common/values.ts";
import { invitationCode } from "./codes.ts";
import { accountKind } from "./requests.ts";

export const identityError = z.discriminatedUnion("code", [
	...safeError.options,
	defineSafeError("unauthenticated", {}, "never"),
	defineSafeError("invalid_credentials", {}, "never"),
	defineSafeError("invalid_proof", {}, "never"),
	defineSafeError("rate_limited", { retryAt: instant }, "same_request"),
	defineSafeError("admission_unavailable", {}, "same_request"),
	defineSafeError("idempotency_conflict", {}, "never"),
	defineSafeError("invalid_code", {}, "never"),
]);
export const passwordRecoveryResult = z.strictObject({
	status: z.literal("accepted"),
	mailDelayed: z.literal(true).optional(),
});
export const recoveryCompletedResult = z.strictObject({
	status: z.literal("password_reset"),
	next: z.literal("sign_in"),
});
export const emailVerifiedResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("email_verified") }),
	z.strictObject({ status: z.literal("already_confirmed") }),
]);
export const verificationLinkState = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("unused") }),
	z.strictObject({ status: z.literal("already_confirmed") }),
	z.strictObject({ status: z.literal("expired"), email: z.email() }),
	z.strictObject({ status: z.literal("unreadable") }),
]);
export type VerificationLinkState = z.infer<typeof verificationLinkState>;
export const signedOutResult = z.strictObject({ status: z.literal("signed_out") });
export const startedOverResult = z.strictObject({ status: z.literal("signed_out"), code: invitationCode.nullable() });
export const otherSessionsRevokedResult = z.strictObject({ status: z.literal("other_sessions_revoked") });
export const registrationResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("signed_in"), next: z.string().startsWith("/") }),
	z.strictObject({ status: z.literal("sign_in_required"), refusal: identityError.nullable() }),
	z.strictObject({ status: z.literal("pending_domain"), accountId }),
	z.strictObject({ status: z.literal("active"), accountId }),
]);
export const registrationStatus = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("pending_domain"), accountId }),
	z.strictObject({ status: z.literal("active"), accountId }),
]);
export const sessionResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("unauthenticated") }),
	z.strictObject({ status: z.literal("pending_domain"), accountId, sessionId, expiresAt: instant }),
	z.strictObject({ status: z.literal("active"), accountId, sessionId, expiresAt: instant }),
]);
export type SessionResult = z.infer<typeof sessionResult>;

export const registrationContext = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("unavailable") }),
	z.strictObject({
		status: z.literal("invitation"),
		kind: accountKind,
		organizationName: z.string().min(1).max(200).nullable(),
	}),
]);
export const registrationOptions = z.strictObject({
	mode: z.enum(["open", "invite_only"]),
	kinds: z.array(accountKind),
	invitation: registrationContext,
});

export const credentialOutcome = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("refused"), correlationId }),
	z.strictObject({ status: z.literal("unknown"), correlationId }),
	z.strictObject({
		status: z.literal("succeeded"),
		correlationId,
		accountId,
		action: z.enum(["password_reset", "password_changed", "email_changed"]),
		reporting: z.discriminatedUnion("status", [
			z.strictObject({ status: z.literal("recorded"), eventId, mailIntentId: recordId }),
			z.strictObject({ status: z.literal("pending_investigation") }),
		]),
	}),
]);
export type CredentialOutcome = z.infer<typeof credentialOutcome>;

export const retainedAttribution = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("account"), accountId }),
	z.strictObject({ kind: z.literal("removed_account") }),
]);
export const retainedHistoryReference = z.strictObject({
	owner: owner.transform((value, ctx) => {
		if (value.kind === "plant" || value.kind === "organization") return value;
		ctx.addIssue({ code: "custom", message: "Expected a plant or organization owner" });
		return z.NEVER;
	}),
	attribution: retainedAttribution,
});
