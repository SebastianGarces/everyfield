import { z } from "zod";
import { instant, localDate } from "../common/time.ts";
import { accountId, operationId, recordId, requestKey } from "../common/values.ts";
import { phaseNumber } from "../phases/index.ts";
import { taskItem } from "./results.ts";
import { category, priority } from "./values.ts";

export const templateKey = z
	.string()
	.max(80)
	.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const catalogVersion = z.int().min(1);
const unique = (keys: readonly string[]) => new Set(keys).size === keys.length;

export const checklistSummary = z.strictObject({
	key: templateKey,
	name: z.string(),
	description: z.string(),
	phase: phaseNumber,
	category,
	taskCount: z.int().min(1),
});
export const templateTask = z.strictObject({
	key: templateKey,
	title: z.string(),
	description: z.string(),
	priority,
	due: localDate,
	inTasks: z.boolean(),
});
export const checklistPreview = checklistSummary.extend({ tasks: z.array(templateTask).min(1).max(100) });

export const listTemplatesRequest = z.strictObject({});
export const templateCatalog = z.strictObject({
	catalogVersion,
	currentPhase: phaseNumber,
	checklists: z.array(checklistSummary).max(100),
});
export const previewTemplateRequest = z.strictObject({ checklistKey: templateKey });
export const templatePreview = z.strictObject({ catalogVersion, anchorDate: localDate, checklist: checklistPreview });
export const importTemplateRequest = z.strictObject({
	requestKey,
	input: z.strictObject({
		catalogVersion,
		checklistKey: templateKey,
		itemKeys: z.array(templateKey).min(1).max(100).refine(unique),
	}),
});
export const templateImport = z.strictObject({
	receiptId: operationId,
	checklistKey: templateKey,
	catalogVersion,
	tasks: z.array(taskItem).max(100),
	skipped: z.int().min(0),
});

export const readPhaseOfferRequest = z.strictObject({ transitionId: recordId.optional() });
export const offerTransition = z.strictObject({
	id: recordId,
	fromPhase: phaseNumber,
	toPhase: phaseNumber,
	occurredAt: instant,
	anchorDate: localDate,
});
export const wikiRecommendation = z.strictObject({
	slug: z.string(),
	title: z.string(),
	excerpt: z.string().nullable(),
});
export const offerAnswer = z.strictObject({
	answer: z.enum(["accepted", "declined"]),
	answeredAt: instant,
	accepted: z.array(templateKey).max(20),
	declined: z.array(templateKey).max(20),
	tasks: z.array(z.strictObject({ id: recordId, title: z.string() })).max(200),
});
export const phaseOffer = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("none") }),
	z.strictObject({
		status: z.literal("open"),
		transition: offerTransition,
		catalogVersion,
		checklists: z.array(checklistPreview).min(1).max(20),
		recommendations: z.array(wikiRecommendation).max(50),
	}),
	z.strictObject({ status: z.literal("answered"), transition: offerTransition, answer: offerAnswer }),
]);
export const acceptPhaseOfferRequest = z.strictObject({
	requestKey,
	input: z.strictObject({
		transitionId: recordId,
		catalogVersion,
		checklistKeys: z.array(templateKey).min(1).max(20).refine(unique),
	}),
});
export const declinePhaseOfferRequest = z.strictObject({
	requestKey,
	input: z.strictObject({ transitionId: recordId }),
});
export const offerAnswered = z.strictObject({
	receiptId: operationId,
	transitionId: recordId,
	answer: offerAnswer,
	created: z.array(taskItem).max(200),
	skipped: z.int().min(0),
});

const MAX_STEPS_ADDED = 30;
export const STEP_LIMITS = { title: 200, reason: 120, description: 1000, subtasks: 10, steps: 30 } as const;
const oneLine = /^[^\r\n]*$/;
export const listedStep = z.strictObject({
	key: templateKey,
	title: z
		.string()
		.max(STEP_LIMITS.title)
		.regex(oneLine)
		.refine((t) => t.trim().length > 0),
	description: z.string().max(STEP_LIMITS.description),
	reason: z.string().max(STEP_LIMITS.reason).regex(oneLine),
	subtasks: z
		.array(
			z
				.string()
				.max(STEP_LIMITS.title)
				.regex(oneLine)
				.refine((t) => t.trim().length > 0),
		)
		.max(STEP_LIMITS.subtasks),
});
export const stepList = z
	.array(listedStep)
	.max(STEP_LIMITS.steps)
	.refine((rows) => unique(rows.map((r) => r.key)));
export type ListedStep = z.infer<typeof listedStep>;
export const organizationStepKey = (organizationId: string, suffix: string) => `org-${organizationId}-${suffix}`;
export const ownsStepKey = (organizationId: string, key: string) => key.startsWith(`org-${organizationId}-`);

export const stepSource = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("global") }),
	z.strictObject({ kind: z.literal("organization"), organizationId: z.uuid() }),
]);
export const namedStepSource = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("global") }),
	z.strictObject({ kind: z.literal("organization"), organizationId: z.uuid(), name: z.string() }),
]);
export const addStepsRequest = z.strictObject({
	requestKey,
	input: z.strictObject({
		stepKeys: z.array(templateKey).min(1).max(MAX_STEPS_ADDED).refine(unique),
		assigneeId: accountId,
		from: z.strictObject({ organizationId: z.uuid(), articleId: z.uuid() }).optional(),
	}),
});
export const stepsAdded = z.strictObject({
	receiptId: operationId,
	assignee: z.strictObject({ accountId, displayName: z.string() }),
	added: z.array(z.strictObject({ stepKey: templateKey, task: taskItem })).max(MAX_STEPS_ADDED),
	skipped: z.array(templateKey).max(MAX_STEPS_ADDED),
});
export const suggestedStep = z.strictObject({
	key: templateKey,
	title: z.string(),
	reason: z.string(),
	subtasks: z.array(z.string()).max(10),
});
export const articleStepsRequest = z.strictObject({ articleId: recordId, source: stepSource });
export const articleStepList = z.strictObject({
	source: namedStepSource,
	steps: z.array(suggestedStep).max(STEP_LIMITS.steps),
});
export const stepStatesRequest = z.strictObject({
	stepKeys: z.array(templateKey).max(STEP_LIMITS.steps).refine(unique),
});
export const stepStates = z.strictObject({
	states: z.array(z.strictObject({ key: templateKey, taskId: recordId, done: z.boolean() })).max(MAX_STEPS_ADDED),
});
export const stepOriginRequest = z.strictObject({ taskId: recordId });
export const stepOrigin = z.strictObject({ slug: z.string(), title: z.string(), source: namedStepSource }).nullable();
