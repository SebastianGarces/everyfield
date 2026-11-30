"use server";

import type { SendContext, StatusChange, SubmittedFeedback } from "@everyfield/contracts/feedback";
import { appVersion, feedbackWriter, run, send, type Run } from "./server.ts";

export type { Run };
export type DialogContext = SendContext & { appVersion: string | null };

export async function sendFeedback(input: unknown): Promise<Run<SubmittedFeedback>> {
	return send((db, sender) => feedbackWriter.submit(db, sender, input, { appVersion: appVersion() }));
}

export async function changeFeedbackStatus(input: unknown): Promise<Run<StatusChange>> {
	return run((db, authority) => feedbackWriter["admin.changeStatus"](db, authority, input));
}
