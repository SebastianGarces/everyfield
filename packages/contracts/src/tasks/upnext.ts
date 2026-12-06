import { z } from "zod";
import { operationId, recordId, requestKey } from "../common/values.ts";
import { lensKey } from "../intelligence/views.ts";
import { articlePath } from "../wiki/index.ts";
import { phaseNumber } from "../phases/index.ts";
import { taskItem } from "./results.ts";
import { templateKey } from "./templates.ts";

export const UP_NEXT_WEEKLY = 3;
export const LATER_DAYS = 14;
export const UP_NEXT_PATH = "/overview#up-next";

const upNextSource = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("global"), name: z.string() }),
	z.strictObject({ kind: z.literal("organization"), organizationId: recordId, name: z.string() }),
]);
const upNextFinding = z.strictObject({ lens: lensKey, label: z.string(), standing: z.enum(["attention", "watch"]) });
export type UpNextFinding = z.infer<typeof upNextFinding>;
export const upNextStep = z.strictObject({
	key: templateKey,
	title: z.string(),
	reason: z.string(),
	article: z.strictObject({ slug: z.string(), title: z.string(), source: upNextSource }).nullable(),
	finding: upNextFinding.nullable(),
});
export type UpNextStep = z.infer<typeof upNextStep>;
export const upNextArticleHref = (a: NonNullable<UpNextStep["article"]>) =>
	`${articlePath(a.slug)}?source=${a.source.kind === "global" ? "global" : encodeURIComponent(a.source.organizationId)}`;
export const readUpNextRequest = z.strictObject({});
export const phaseRef = z.strictObject({ phase: phaseNumber, name: z.string() });
export const upNext = z.strictObject({
	plantName: z.string(),
	phase: phaseRef,
	steps: z.array(upNextStep).max(200),
	later: z.int().min(0),
	saved: z.array(upNextStep).max(200),
	handled: z.boolean(),
	moved: z.boolean(),
	ready: z.strictObject({ next: phaseRef }).nullable(),
	catchUp: z.strictObject({ intro: z.boolean() }).nullable(),
});

const upNextAnswer = z.enum(["add", "later", "decline", "restore"]);
export const answerUpNextRequest = z.strictObject({
	requestKey,
	input: z.strictObject({ stepKey: templateKey, answer: upNextAnswer }),
});
export const upNextAnswered = z.strictObject({
	receiptId: operationId,
	stepKey: templateKey,
	answer: upNextAnswer,
	task: taskItem.nullable(),
});
export const dismissPhaseReadyRequest = z.strictObject({
	requestKey,
	input: z.strictObject({ phase: phaseNumber }),
});
export const phaseReadyDismissed = z.strictObject({ receiptId: operationId, phase: phaseNumber });
