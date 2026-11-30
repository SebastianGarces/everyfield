import "server-only";
import type { z } from "zod";
import { outcomeOf, type Outcome } from "@everyfield/contracts/common";
import type { FeedbackReply, feedbackErrorCode } from "@everyfield/contracts/feedback";
import type { Database } from "@everyfield/db/client";
import type { RequestActor } from "@everyfield/domain/access";
import { feedbackWriter, type FeedbackSender } from "@everyfield/domain/feedback";
import { requestDatabase } from "@/server/database";
import { githubConfig } from "@/server/jobs/github";
import { getViewer } from "@/server/request-context";
import type { PublicationSetup } from "./model.ts";
import { operatorMailConfigured } from "./mail.ts";
import { LOST, transient } from "../../server/platform/transient.ts";

export { appVersion } from "../../server/app-version.ts";

export const publicationSetup = (): PublicationSetup => ({
	publication: githubConfig() !== null,
	mail: operatorMailConfigured(),
});

export type Run<T> = Outcome<T, z.infer<typeof feedbackErrorCode>> | { status: "signed_out" };

type Viewer = Awaited<ReturnType<typeof getViewer>>;
type Operation<T, A> = (db: Database, authority: A) => Promise<FeedbackReply<T>>;

export const run = async <T>(operation: Operation<T, RequestActor>) => runAs(await getViewer(), operation);
export const send = async <T>(operation: Operation<T, FeedbackSender>) => sendAs(await getViewer(), operation);

export const runAs = <T>(viewer: Viewer, operation: Operation<T, RequestActor>) => runWith(viewer.authority, operation);

export const sendAs = <T>(viewer: Viewer, operation: Operation<T, FeedbackSender>) =>
	runWith(
		viewer.authority ??
			(viewer.status === "pending_domain"
				? { status: "pending_domain", session: viewer.sessionId, accountId: viewer.accountId }
				: null),
		operation,
	);

async function runWith<T, A>(authority: A | null, operation: Operation<T, A>): Promise<Run<T>> {
	if (!authority) return { status: "signed_out" };
	const db = requestDatabase();
	return transient(
		{ component: "feedback", outcome: "failed" },
		async () => outcomeOf(await operation(db, authority)),
		LOST,
	);
}

export { feedbackWriter };
