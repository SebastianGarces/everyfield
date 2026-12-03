import { z } from "zod";
import { recordId, revision } from "../common/values.ts";
import { commandEnvelope } from "../common/writes.ts";
import { normalizedEmail } from "../identity/requests.ts";
import {
	hasHistoryEndpoint,
	networkOwner,
	organizationOwner,
	plantOwner,
	relationshipHistoryScope,
	relationshipPair,
	residentChoices,
	sharingCategory,
} from "./subjects.ts";

export const inviteRelationshipRequest = commandEnvelope(
	z.strictObject({ pair: relationshipPair, recipientEmail: normalizedEmail.pipe(z.string().max(320)) }),
);
const invitation = z.strictObject({ invitationId: recordId });
export const invitationCommandRequest = commandEnvelope(invitation);
export const respondInvitationRequest = commandEnvelope(
	invitation.extend({
		proof: z.string().min(1).max(4096),
		decision: z.enum(["accept", "decline"]),
	}),
);
export const acceptInvitationRequest = commandEnvelope(
	invitation.extend({
		proof: z.string().min(1).max(4096).optional(),
		decision: z.literal("accept"),
	}),
);
export const answerReceivedInvitationRequest = commandEnvelope(
	invitation.extend({ decision: z.enum(["accept", "decline"]) }),
);
export const declineInvitationRequest = commandEnvelope(invitation.extend({ decision: z.literal("decline") }));
export const endRelationshipRequest = commandEnvelope(
	z.strictObject({
		relationshipId: recordId,
		pair: relationshipPair,
		confirmed: z.literal(true),
		reason: z.string().trim().min(1).max(1000).nullable(),
	}),
);
const historyFilters = { pair: relationshipPair.optional(), after: recordId.optional() };
export const relationshipHistoryRequest = z
	.union([
		relationshipHistoryScope.options[0].extend(historyFilters),
		relationshipHistoryScope.options[1].extend(historyFilters),
		relationshipHistoryScope.options[2].extend(historyFilters),
		relationshipHistoryScope.options[3].extend(historyFilters),
	])
	.refine((value) => value.pair === undefined || hasHistoryEndpoint(value, value.pair));
export const readSharingRequest = z.strictObject({ plant: plantOwner, organization: organizationOwner });
export const setSharingRequest = commandEnvelope(
	readSharingRequest.extend({
		relationshipId: recordId,
		expectedConsentRevision: revision,
		category: sharingCategory,
		enabled: z.boolean(),
	}),
);

export const STATEMENT_OF_FAITH_MAX = 10_000;
const boundedText = z.string().trim().max(200).nullable();
export const GATHERING_NAME_MAX = 120;
export const GATHERING_DESCRIPTION_MAX = 2000;
export const gatheringMilestone = z
	.strictObject({
		offered: z.boolean(),
		name: z
			.string()
			.trim()
			.max(GATHERING_NAME_MAX)
			.transform((text) => text || null)
			.nullable(),
		description: z
			.string()
			.transform((text) => text.replace(/\r\n?/g, "\n").trim())
			.pipe(z.string().max(GATHERING_DESCRIPTION_MAX))
			.transform((text) => text || null)
			.nullable(),
	})
	.refine((v) => !v.offered || v.name !== null, { path: ["name"], message: "name_required" });
export type GatheringMilestone = z.infer<typeof gatheringMilestone>;
export const profileFields = z.strictObject({
	name: z.string().trim().min(1).max(200),
	city: boundedText,
	stateProvince: boundedText,
	country: boundedText,
	description: z.string().trim().max(5000).nullable(),
	contactEmail: normalizedEmail.pipe(z.string().max(320)).nullable(),
	contactPhone: z.string().trim().max(50).nullable(),
	statementOfFaith: z
		.string()
		.transform((text) => text.replace(/\r\n?/g, "\n").trim())
		.pipe(z.string().max(STATEMENT_OF_FAITH_MAX))
		.transform((text) => text || null)
		.nullable(),
	gatheringMilestone,
});
export const organizationProfileRequest = z.strictObject({ organization: organizationOwner });
export const updateOrganizationProfileRequest = commandEnvelope(
	organizationProfileRequest.extend({
		patch: profileFields.partial().refine((v) => Object.keys(v).length > 0),
	}),
);
export const reportingLocality = z.strictObject({
	city: boundedText,
	stateProvince: boundedText,
	country: boundedText,
});
export const correctReportingLocationRequest = commandEnvelope(
	z.strictObject({
		plant: plantOwner,
		locality: reportingLocality,
		referenceVersionId: recordId,
		regionItemId: recordId.nullable(),
	}),
);
export const residencySharingRequest = z.strictObject({ linkId: recordId });
export const setResidencySharingRequest = commandEnvelope(
	residencySharingRequest.extend({
		expectedConsentRevision: revision,
		choices: residentChoices,
	}),
);
export const leaveResidencyRequest = commandEnvelope(
	residencySharingRequest.extend({ expectedConsentRevision: revision }),
);
export const pipelineConsentRequest = z.strictObject({ relationshipId: recordId });
export const setPipelineConsentRequest = commandEnvelope(
	pipelineConsentRequest.extend({ sharePipelineTotals: z.boolean() }),
);
export const pipelineAggregateAccessRequest = z.strictObject({ network: networkOwner });
export const setDiscoverySharingRequest = commandEnvelope(
	z.strictObject({ relationshipId: recordId, expectedConsentRevision: revision, shareFoundations: z.boolean() }),
);
