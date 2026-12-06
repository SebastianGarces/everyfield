import { z } from "zod";
import { instant } from "../common/time.ts";
import { recordId } from "../common/values.ts";

export const INVITATION_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const INVITATION_CODE_LENGTH = 6;
export const INVITATION_CODE_PATTERN = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export const invitationCode = z
	.string()
	.max(64)
	.transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
	.pipe(z.string().regex(INVITATION_CODE_PATTERN))
	.brand<"InvitationCode">();
export type InvitationCode = z.infer<typeof invitationCode>;

export const joinPath = (code: InvitationCode) => `/join/${code}` as const;
export const joinLink = (origin: string, code: InvitationCode) => new URL(joinPath(code), origin).href;

export const INVALID_CODE_LINE = "That code isn't valid. Check it or ask the person who invited you.";

export const EARLY_ACCESS_MAX_USES = 500;
export const EARLY_ACCESS_MAX_DAYS = 365;
export const createEarlyAccessInvitationRequest = z.strictObject({
	maxUses: z.number().int().min(1).max(EARLY_ACCESS_MAX_USES),
	days: z.number().int().min(1).max(EARLY_ACCESS_MAX_DAYS),
});
export const revokeEarlyAccessInvitationRequest = z.strictObject({ invitationId: recordId });

export const invitationUse = z.strictObject({
	displayName: z.string().min(1).max(200).nullable(),
	email: z.email().nullable(),
	at: instant,
});
export const earlyAccessInvitation = z.strictObject({
	invitationId: recordId,
	code: invitationCode,
	maxUses: z.number().int().min(1),
	uses: z.array(invitationUse),
	createdAt: instant,
	expiresAt: instant,
	revokedAt: instant.nullable(),
	state: z.enum(["open", "used", "expired", "revoked"]),
});
export type EarlyAccessInvitation = z.infer<typeof earlyAccessInvitation>;
export const earlyAccessInvitationList = z.strictObject({
	items: z.array(earlyAccessInvitation).max(200),
	zone: z.string().min(1),
});
