import { z } from "zod";
import { instant, localDate, timeZone } from "../common/time.ts";
import { accountAvatarPath, type AppAssetPath } from "../common/assets.ts";
import { accountId, defineSafeError, personId, recordId, revision, safeError } from "../common/values.ts";
import { normalizedEmail } from "../identity/requests.ts";
import { organizationProfileResult, sharingResult } from "../organizations/results.ts";
import { organizationOwner, plantOwner } from "../organizations/subjects.ts";
import { notificationSettings, plantSettings, settingsName, timezonePreference } from "./values.ts";

export const avatarReference = z.strictObject({ accountId, versionId: recordId });
export function avatarRoute(value: z.infer<typeof avatarReference>): AppAssetPath {
	return accountAvatarPath(value.accountId, value.versionId);
}
export const avatarResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("absent") }),
	z.strictObject({ status: z.literal("available"), avatar: avatarReference }),
]);
export const avatarUploadResult = z.strictObject({ uploadId: recordId, expiresAt: instant });
export const pendingEmailChange = z.strictObject({ requestId: recordId, email: normalizedEmail });
export const sectionResult = z.discriminatedUnion("section", [
	z.strictObject({
		section: z.literal("account"),
		accountId,
		revision,
		name: settingsName,
		email: normalizedEmail,
		avatar: avatarResult,
		personalTimezone: timezonePreference.default({ status: "unconfirmed" }),
		pendingEmail: pendingEmailChange.nullable().default(null),
	}),
	z.strictObject({ section: z.literal("notifications"), accountId, revision, values: notificationSettings }),
	z.strictObject({ section: z.literal("plant"), plant: plantOwner, revision, values: plantSettings }),
	z.strictObject({ section: z.literal("teams"), plant: plantOwner, teamId: recordId, revision, name: settingsName }),
	z.strictObject({ section: z.literal("organization"), values: organizationProfileResult }),
	z.strictObject({ section: z.literal("affiliations"), values: sharingResult }),
]);
const savedCurrentSection = z.discriminatedUnion("section", [
	sectionResult.options[0],
	sectionResult.options[1],
	sectionResult.options[2],
	sectionResult.options[3],
	z.strictObject({ section: z.literal("organization"), values: organizationProfileResult.options[1] }),
	z.strictObject({ section: z.literal("affiliations"), values: sharingResult.options[1] }),
]);
export const savedSectionResult = z.strictObject({ current: savedCurrentSection });
const changedInstant = z.strictObject({ id: recordId, before: instant, after: instant });
const keptInstant = z.strictObject({ id: recordId, kind: z.enum(["meeting", "message", "task"]), at: instant });
export const plantTimezonePreview = z
	.strictObject({
		previewId: recordId,
		plant: plantOwner,
		expectedRevision: revision,
		asOf: instant,
		expiresAt: instant,
		oldZone: timeZone,
		newZone: timeZone,
		meetings: z.array(changedInstant).max(100),
		tasks: z.array(changedInstant).max(100),
		digests: z.array(changedInstant).max(100),
		reminders: z.array(changedInstant).max(100),
		kept: z.array(keptInstant).max(300),
		preservedTaskDates: z.array(z.strictObject({ id: recordId, date: localDate })).max(100),
		completeness: z.enum(["complete", "bounded"]),
		warnings: z.array(z.enum(["dst_fold_earlier", "dst_gap_shifted", "more_results"])).max(3),
	})
	.refine((v) => v.expiresAt > v.asOf);
const savedPlantTimezone = { plant: plantOwner, timeZone, revision };
export const plantTimezoneResult = z.discriminatedUnion("status", [
	z.strictObject({
		status: z.literal("changed"),
		...savedPlantTimezone,
		replanIntentId: recordId,
	}),
	z.strictObject({
		status: z.literal("noop"),
		...savedPlantTimezone,
	}),
]);
const leadPerson = z.strictObject({ personId, name: z.string() });
export const leadPlanterRead = z.strictObject({
	revision,
	canEdit: z.boolean(),
	lead: z.strictObject({ roleId: recordId, holder: leadPerson.nullable() }).nullable(),
	people: z.array(leadPerson),
});
export const leadPlanterResult = z.strictObject({ plant: plantOwner, revision, personId });
export const settingsError = z.discriminatedUnion("code", [
	...safeError.options,
	defineSafeError("stale_preview", {}, "refresh"),
	defineSafeError("proof_invalid", {}, "never"),
	defineSafeError("deadline_passed", {}, "never"),
	defineSafeError("manual_owner_exception_required", {}, "never"),
]);
export type LeadPlanterRead = z.infer<typeof leadPlanterRead>;
export type SectionResult = z.infer<typeof sectionResult>;
export type PendingEmailChange = z.infer<typeof pendingEmailChange>;
export type EmailChangeRequested = {
	status: "verification_requested";
	mailDelayed?: true;
	pending: PendingEmailChange;
};
export type SettingsError = z.infer<typeof settingsError>;
export { organizationOwner };
