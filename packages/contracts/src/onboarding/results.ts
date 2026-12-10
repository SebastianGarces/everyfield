import { z } from "zod";
import { instant, localDate } from "../common/time.ts";
import { defineSafeError, eventId, personId, recordId, revision, safeError, sameOwner } from "../common/values.ts";
import { organizationOwner, plantOwner, sharingCategory, sharingChoices } from "../organizations/subjects.ts";
import { phaseNumber as phase } from "../phases/index.ts";
import { catalogVersion, templateKey } from "../tasks/index.ts";
import { foundationReading, ownDiscoveryReading } from "./reading.ts";
import { documentCarryForwardProposal, journeyAnswer, launchAnswer } from "./requests.ts";

export const creationEntry = z.strictObject({
	kind: z.literal("church_creation"),
	eventId,
	fromPhase: z.null(),
	toPhase: z.literal(1),
	recordedAt: instant,
});
const creationFields = {
	plant: plantOwner,
	revision,
	materialRevision: revision,
	ownerSeat: z.strictObject({ seatId: recordId, role: z.literal("owner"), personId }),
	creation: creationEntry,
};
export const selfStartSharing = z.record(sharingCategory, z.literal(false));
export const createPlantResult = z.discriminatedUnion("status", [
	z.strictObject({
		status: z.literal("created"),
		...creationFields,
		initialSharing: selfStartSharing,
		currentPhase: z.literal(1),
	}),
	z.strictObject({
		status: z.literal("existing"),
		...creationFields,
		initialSharing: selfStartSharing,
		currentPhase: phase,
	}),
]);

export const conversionRelationship = z.strictObject({
	relationshipId: recordId,
	organization: organizationOwner,
	revision,
	consentRevision: revision,
	choices: sharingChoices,
});
export const discoveryRelationship = conversionRelationship.extend({ fromCode: z.boolean() });
const everyCategory = Object.fromEntries(sharingCategory.options.map((k) => [k, true])) as z.output<
	typeof sharingChoices
>;
export const carriedChoices = (r: Pick<z.output<typeof discoveryRelationship>, "fromCode" | "choices">) =>
	r.fromCode ? everyCategory : r.choices;
const conversionFields = {
	discoveryId: recordId,
	...creationFields,
	relationships: z.array(conversionRelationship).max(100),
	convertedAt: instant,
	documentProposals: z.array(documentCarryForwardProposal).max(100),
};
export const convertDiscoveryResult = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("converted"), ...conversionFields, currentPhase: z.literal(1) }),
	z.strictObject({ status: z.literal("existing"), ...conversionFields, currentPhase: phase }),
]);

const savedJourney = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("pending") }),
	z.strictObject({ status: z.literal("saved"), value: journeyAnswer, savedAt: instant }),
]);
const leadAssignment = z.strictObject({ teamId: recordId, roleId: recordId, personId });
const recordedLead = z.discriminatedUnion("answer", [
	z.strictObject({
		answer: z.literal("yes"),
		assignment: leadAssignment,
		seniorPastor: z.enum(["filled", "occupied"]).optional(),
		savedAt: instant,
	}),
	z.strictObject({ answer: z.literal("no"), savedAt: instant }),
	z.strictObject({ answer: z.literal("skip"), savedAt: instant }),
]);
export const leadSetup = z.union([z.strictObject({ answer: z.literal("pending") }), recordedLead]);
const savedLaunch = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("pending") }),
	z.strictObject({ status: z.literal("saved"), value: launchAnswer, savedAt: instant }),
]);
const completion = z.discriminatedUnion("status", [
	z.strictObject({ status: z.literal("unfinished") }),
	z.strictObject({ status: z.literal("completed"), completedAt: instant, materialRevision: revision }),
]);
const setupFacts = {
	plant: plantOwner,
	revision,
	materialRevision: revision,
	currentPhase: phase,
	lead: leadSetup,
	journey: savedJourney,
	launch: savedLaunch,
	scheduledLaunchDate: localDate.nullable(),
	scheduleRevision: revision,
	peopleStep: z.enum(["pending", "saved", "skipped"]),
	completion,
	reading: foundationReading,
	values: z.enum(["missing", "recorded"]),
	practiceService: z.enum(["missing", "planned"]),
	promotionPlan: z.enum(["missing", "chosen"]),
};
export const resumeResult = z.union([
	z.strictObject({ status: z.literal("unavailable") }),
	z
		.strictObject({ status: z.literal("available"), ...setupFacts, basics: z.literal("created") })
		.refine((v) => v.reading.status !== "complete" || sameOwner(v.plant, v.reading.plant)),
]);
export const leadAnswerResult = z.strictObject({ plant: plantOwner, revision, lead: recordedLead });
export const journeyResult = z.strictObject({
	plant: plantOwner,
	revision,
	currentPhase: phase,
	journey: savedJourney,
	launch: savedLaunch,
	scheduledLaunchDate: localDate.nullable(),
	scheduleRevision: revision,
});
export const completeOnboardingResult = z.strictObject({
	plant: plantOwner,
	revision,
	completion: completion.options[1],
});

const discoveryProfile = z.strictObject({
	discoveryId: recordId,
	revision,
	relationships: z.array(discoveryRelationship).max(100),
	reading: ownDiscoveryReading,
	documentProposals: z.array(documentCarryForwardProposal).max(100),
});
export const discoveryProfileResult = z.union([
	z.strictObject({ status: z.literal("unavailable") }),
	z.strictObject({ status: z.literal("active"), profile: discoveryProfile }),
	z.strictObject({ status: z.literal("converted"), discoveryId: recordId, plant: plantOwner, convertedAt: instant }),
]);
export const discoverySteps = z.strictObject({
	discoveryId: recordId,
	revision,
	catalogVersion,
	steps: z
		.array(
			z.strictObject({
				key: templateKey,
				title: z.string().min(1),
				description: z.string(),
				articleSlug: z.string().min(1),
				doneAt: instant.nullable(),
			}),
		)
		.max(20),
});
export const createDiscoveryResult = z.strictObject({ status: z.literal("active"), profile: discoveryProfile });
export const onboardingError = z.discriminatedUnion("code", [
	...safeError.options,
	defineSafeError("active_seat_conflict", {}, "refresh"),
	defineSafeError("association_resolution_required", {}, "refresh"),
	defineSafeError("already_declared", {}, "refresh"),
	defineSafeError("idempotency_conflict", {}, "never"),
]);
