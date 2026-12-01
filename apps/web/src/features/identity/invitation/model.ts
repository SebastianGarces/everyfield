import {
	acceptSeatInvitationRequest,
	invitationDescriptionResult,
	respondResidentInvitationRequest,
	type InvitationSubject,
} from "@everyfield/contracts/identity";
import { z } from "zod";

export type Description = Extract<z.infer<typeof invitationDescriptionResult>, { status: "pending" }>;
export type SeatCommand = ReturnType<typeof acceptSeatInvitationRequest.parse>;
export type ResidentCommand = ReturnType<typeof respondResidentInvitationRequest.parse>;
export type Role = Extract<InvitationSubject, { purpose: "seat" }>["role"];

export const ROLE_TEXT: Record<Role, { name: string; withArticle: string; detail: string }> = {
	admin: {
		name: "Admin",
		withArticle: "an Admin",
		detail: "You can see people, meetings and tasks, and make changes.",
	},
	member: {
		name: "Member",
		withArticle: "a Member",
		detail: "You can read what your seat allows and work on tasks assigned to you.",
	},
};

export function formatExpiry(instant: string): string {
	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZoneName: "short",
	}).format(new Date(instant));
}

export function joinTitle(d: Description): string {
	return d.subject.purpose === "seat" ? `Join ${d.workspaceName}` : `Link your account to ${d.workspaceName}`;
}

export const invitationRead = z.object({
	description: z.unknown(),
	session: z.enum(["signed_out", "pending_domain", "active", "unavailable"]),
	mailDelayed: z.literal(true).optional(),
});
export type InvitationRead = z.infer<typeof invitationRead>;

export const reply = z.discriminatedUnion("status", [
	z.object({ status: z.literal("ok"), value: z.unknown(), mailDelayed: z.literal(true).optional() }),
	z.object({ status: z.literal("refused"), code: z.string(), retryAt: z.string().nullable() }),
]);
export type Reply = z.infer<typeof reply>;

const holding = { proof: z.string(), workspaceName: z.string() };
export const held = z.discriminatedUnion("kind", [
	z.object({ ...holding, kind: z.literal("seat"), command: acceptSeatInvitationRequest }),
	z.object({ ...holding, kind: z.literal("resident"), command: respondResidentInvitationRequest }),
]);
export type Held = z.infer<typeof held>;
