import { lost } from "@everyfield/contracts/common";
import { call, refusedOrLost, type Reply } from "../conversation/api.ts";
import {
	approveReply,
	cancelReply,
	checkReply,
	retryReply,
	review as reviewReply,
	type Operation,
	type Review,
} from "./model.ts";

export const readReview = (id: string) => call(reviewReply, `proposals/${id}`);
export async function approve(review: Pick<Review, "id" | "revision" | "digest">, reason?: string) {
	const send = () =>
		call(approveReply, `proposals/${review.id}/approve`, {
			method: "POST",
			body: { revision: review.revision, digest: review.digest, ...(reason ? { reason } : {}) },
		});
	const first = await send();
	return first.status === "lost" ? send() : first;
}
export const revise = (id: string, operation: Operation, revision: number, input: unknown) =>
	call(reviewReply, `proposals/${id}/revise`, { method: "POST", body: { operation, revision, input } });
export const cancel = (id: string) => call(cancelReply, `proposals/${id}/cancel`, { method: "POST", body: {} });
export const retry = (id: string) => call(retryReply, `proposals/${id}/retry`, { method: "POST", body: {} });

export async function readStagedPhoto(id: string): Promise<Reply<Blob>> {
	try {
		const r = await fetch(`/api/evry/proposals/${id}/photo`, { cache: "no-store" });
		if (r.ok) return { status: "ok", value: await r.blob() };
		return refusedOrLost(await r.json().catch(() => null));
	} catch {
		return lost;
	}
}

export const check = (id: string) => call(checkReply, `proposals/${id}/check`, { method: "POST", body: {} });
