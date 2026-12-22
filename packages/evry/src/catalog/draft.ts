import type { Proposal } from "../proposals/review.ts";

type DraftPreview = {
	state: "preview";
	status: "available" | "not_found";
	facts: { church: string; signOff: string; getsIt: number; leftOut: number };
};
export type DraftOutcome = DraftPreview | DraftReviewOutcome;
export type DraftStatus = DraftPreview["status"] | DraftReviewOutcome["state"];

export function draftForModel(outcome: DraftPreview): Pick<DraftPreview, "status" | "facts">;
export function draftForModel(outcome: DraftReviewOutcome): { status: DraftReviewOutcome["state"] };
export function draftForModel(outcome: DraftOutcome) {
	return outcome.state === "preview" ? { status: outcome.status, facts: outcome.facts } : { status: outcome.state };
}

type DraftReviewOutcome =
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

export const DRAFT_APPROVAL =
	"Nothing is saved until you approve. Approving saves the draft in Messages without sending it.";
