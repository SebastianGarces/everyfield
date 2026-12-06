import { z } from "zod";
import { meetingTemplateTypes, templateCategories } from "./catalog.ts";

export const communicationStates = ["draft", "reviewed", "scheduled"] as const;
export const resendExclusions = [
	"too_soon",
	"opened",
	"not_delivered",
	"not_failed",
	"opted_out",
	"suppressed",
	"no_address",
] as const;
export const MAIL_BATCH_LIMIT = 100;
export const SUBJECT_LIMIT = 500;
export const BODY_LIMIT = 100_000;
export const audienceGroups = ["core_group", "launch_team", "leaders", "prospects", "all"] as const;

export const audienceInput = z.strictObject({
	groups: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
	teamIds: z.array(z.uuid()).max(200).default([]),
	personIds: z.array(z.uuid()).max(500).default([]),
});
export type AudienceInput = z.infer<typeof audienceInput>;

const optionalText = (max: number) =>
	z
		.string()
		.trim()
		.max(max)
		.nullable()
		.transform((value) => (value ? value : null))
		.optional();

export const templateName = z.string().trim().min(1).max(255);
export const templateDescription = z.string().trim().max(1000).nullable().optional();
export const templateSubject = z.string().trim().min(1).max(500);
export const templateBody = z.string().trim().min(1).max(100_000);
export const templateCategory = z.enum(templateCategories);
export const meetingTemplateType = z.enum(meetingTemplateTypes);

export const templateDraft = z.strictObject({
	name: templateName,
	description: templateDescription,
	category: templateCategory,
	meetingType: meetingTemplateType.nullable().optional(),
	subject: templateSubject,
	bodyHtml: templateBody,
});
export type TemplateDraft = z.infer<typeof templateDraft>;

export const draftInput = z.strictObject({
	communicationId: z.uuid().optional(),
	subject: optionalText(SUBJECT_LIMIT),
	bodyHtml: z.string().max(BODY_LIMIT).nullable().optional(),
	audience: audienceInput.optional(),
	meetingId: z.uuid().nullable().optional(),
	templateId: z.uuid().nullable().optional(),
	templateSource: z.string().trim().min(1).max(80).nullable().optional(),
});

export const mergeFields = z.record(z.string().regex(/^[a-z0-9_]+$/), z.string().max(500));
