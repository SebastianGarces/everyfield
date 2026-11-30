import { z } from "zod";
import { operationId, recordId, requestKey } from "../common/values.ts";
import { phaseNumber } from "../phases/index.ts";
import { taskItem } from "./results.ts";
import { templateKey } from "./templates.ts";

export const RELEASE_CAUSES = ["phase", "launch_sunday", "first_vision_meeting", "step", "sign"] as const;
export const releaseCause = z.enum(RELEASE_CAUSES);
export type ReleaseCause = z.infer<typeof releaseCause>;
export const UP_NEXT_WEEKLY = 3;
export const LATER_DAYS = 14;
export const UP_NEXT_PATH = "/overview#up-next";

export const upNextSource = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("global"), name: z.string() }),
	z.strictObject({ kind: z.literal("organization"), organizationId: recordId, name: z.string() }),
]);
export const upNextStep = z.strictObject({
	key: templateKey,
	title: z.string(),
	reason: z.string(),
	subtasks: z.array(z.string()).max(10),
	article: z.strictObject({ slug: z.string(), title: z.string(), source: upNextSource }).nullable(),
});
export const readUpNextRequest = z.strictObject({});
const phaseRef = z.strictObject({ phase: phaseNumber, name: z.string() });
export const upNext = z.strictObject({
	plantName: z.string(),
	phase: phaseRef,
	steps: z.array(upNextStep).max(200),
	later: z.int().min(0),
	handled: z.boolean(),
	moved: z.boolean(),
	ready: z.strictObject({ next: phaseRef }).nullable(),
});

export const upNextAnswer = z.enum(["add", "later", "decline", "restore"]);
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
