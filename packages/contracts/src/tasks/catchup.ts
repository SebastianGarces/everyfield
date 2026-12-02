import { z } from "zod";
import { operationId, requestKey } from "../common/values.ts";
import { taskItem } from "./results.ts";
import { templateKey } from "./templates.ts";
import { phaseRef, upNextStep } from "./upnext.ts";

export const CATCH_UP_PATH = "/overview/catch-up";

export const readCatchUpRequest = z.strictObject({});
export const catchUp = z.strictObject({
	groups: z
		.array(
			z.strictObject({
				phase: phaseRef,
				steps: z
					.array(upNextStep.omit({ finding: true }))
					.min(1)
					.max(200),
			}),
		)
		.max(7),
});

export const catchUpAnswer = z.enum(["done", "decline", "add", "restore"]);
const stepKeys = z
	.array(templateKey)
	.min(1)
	.max(200)
	.refine((keys) => new Set(keys).size === keys.length, "Each step once");
export const answerCatchUpRequest = z.strictObject({
	requestKey,
	input: z.strictObject({ stepKeys, answer: catchUpAnswer }),
});
export const catchUpAnswered = z.strictObject({
	receiptId: operationId,
	stepKeys,
	answer: catchUpAnswer,
	tasks: z.array(taskItem).max(200),
});
export const dismissCatchUpRequest = z.strictObject({ requestKey, input: z.strictObject({}) });
export const catchUpDismissed = z.strictObject({ receiptId: operationId });
