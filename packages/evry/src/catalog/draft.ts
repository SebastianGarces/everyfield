import { z } from "zod";
import type { Proposal } from "../proposals/review.ts";

export type DraftPreview = {
	state: "preview";
	facts: { church: string; signOff: string; getsIt: number; leftOut: number };
};
export type DraftOutcome = DraftPreview | DraftReviewOutcome;
export type DraftReviewOutcome =
	| { state: "awaiting_approval" }
	| { state: "refused" }
	| { state: "cancelled" | "expired" }
	| { state: "running" | "queued" | "unknown" | "failed" }
	| { state: "saved" };

type DraftReview = Pick<Proposal, "status" | "outcome" | "executing" | "stale"> & {
	operation: string;
	review: { refusal?: string };
};

export function draftOutcome(r: DraftReview): DraftReviewOutcome | null {
	if (r.operation !== "communication.saveDraft") return null;
	if (r.status === "cancelled" || r.status === "expired") return { state: r.status };
	if (r.review.refusal || r.stale) return { state: "refused" };
	if (r.status === "pending") return { state: "awaiting_approval" };
	if (r.executing) return { state: "running" };
	if (r.outcome === "completed") return { state: "saved" };
	return { state: r.outcome ?? "queued" };
}

export const mailReviews = z.array(
	z.strictObject({
		subject: z.string().nullable(),
		draft: z.boolean(),
		state: z.enum(["awaiting_approval", "accepted", "delivered", "other"]),
		description: z.string(),
	}),
);
export type MailReview = z.infer<typeof mailReviews>[number];

export const DRAFT_APPROVAL =
	"Nothing is saved until you approve. Approving saves the draft in Messages without sending it.";
