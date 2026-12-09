import { z } from "zod";
import { instant } from "../common/time.ts";
import { personId, recordId, requestKey } from "../common/values.ts";
import { commandEnvelope } from "../common/writes.ts";
import { displayName } from "../people/values.ts";
import {
	agenda,
	cardResponse,
	enteredTime,
	meetingId,
	meetingStatus,
	meetingSubtype,
	meetingType,
	meetingWindow,
	pageInput,
	preparation,
	reason,
	rsvpAnswer,
	venueFields,
	venueId,
	venuePatchFields,
} from "./values.ts";

const create = <T extends z.ZodType>(input: T) => z.strictObject({ requestKey, input });

export const venueChoice = z.discriminatedUnion("kind", [
	z.strictObject({ kind: z.literal("none") }),
	z.strictObject({ kind: z.literal("existing"), venueId }),
	z.strictObject({ kind: z.literal("new"), venue: z.strictObject(venueFields) }),
]);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const scheduleMeetingRequest = create(
	z
		.strictObject({
			type: meetingType,
			teamId: recordId.optional(),
			subtype: meetingSubtype.optional(),
			title: optionalText(200),
			notes: optionalText(5000),
			...enteredTime,
			venue: venueChoice.default({ kind: "none" }),
			guests: z
				.array(personId)
				.max(200)
				.refine((ids) => new Set(ids).size === ids.length, "duplicate_guest")
				.default([]),
		})
		.refine((v) => (v.type === "team_meeting") === (v.teamId !== undefined), {
			path: ["teamId"],
			message: "team_meeting_needs_one_team",
		})
		.refine((v) => v.subtype === undefined || v.type === "team_meeting", {
			path: ["subtype"],
			message: "subtype_only_for_team_meeting",
		}),
);
export const editMeetingRequest = commandEnvelope(
	z.strictObject({
		meetingId,
		patch: z
			.strictObject({
				title: optionalText(200),
				notes: optionalText(5000),
				date: enteredTime.date.optional(),
				time: enteredTime.time.optional(),
				offsetSeconds: enteredTime.offsetSeconds,
				venue: venueChoice.optional(),
			})
			.refine((p) => (p.date === undefined) === (p.time === undefined), "date_and_time_together"),
	}),
);
export const changeStatusRequest = commandEnvelope(z.strictObject({ meetingId, to: meetingStatus }));
export const deleteMeetingRequest = commandEnvelope(z.strictObject({ meetingId, reason }));
export const completePracticeRequest = commandEnvelope(z.strictObject({ meetingId, occurredAt: instant }));
export const correctPracticeRequest = commandEnvelope(
	z
		.strictObject({
			meetingId,
			state: z.enum(["completed", "not_completed"]),
			occurredAt: instant.optional(),
			reason,
		})
		.refine((v) => (v.state === "completed") === (v.occurredAt !== undefined), "occurred_at_with_completed"),
);
export const correctOccurrenceRequest = commandEnvelope(z.strictObject({ meetingId, voided: z.boolean(), reason }));
export const replaceAgendaRequest = commandEnvelope(z.strictObject({ meetingId, sections: agenda }));
export const populateKitRequest = commandEnvelope(z.strictObject({ meetingId }));
export const updateKitItemRequest = commandEnvelope(
	z.strictObject({
		meetingId,
		itemId: recordId,
		patch: z
			.strictObject({
				checked: z.boolean().optional(),
				assigneePersonId: personId.nullable().optional(),
				notes: z.string().trim().max(1000).nullable().optional(),
			})
			.refine((p) => Object.keys(p).length > 0, "empty_patch"),
	}),
);

export const inviteGuestRequest = create(
	z
		.strictObject({ meetingId, personId, inviterPersonId: personId.nullable().default(null) })
		.refine((v) => v.inviterPersonId !== v.personId, "self_inviter"),
);
const guest = { meetingId, personId };
export const removeGuestRequest = commandEnvelope(z.strictObject(guest));
export const setInviterRequest = commandEnvelope(
	z
		.strictObject({ ...guest, inviterPersonId: personId.nullable() })
		.refine((v) => v.inviterPersonId !== v.personId, "self_inviter"),
);
export const correctRsvpRequest = commandEnvelope(z.strictObject({ ...guest, rsvp: rsvpAnswer.nullable() }));
export const saveOwnRsvpRequest = create(z.strictObject({ meetingId, rsvp: rsvpAnswer }));
const contactFields = {
	displayName,
	email: z.string().trim().pipe(z.email().max(320)).nullable().default(null),
	phone: z.string().trim().max(40).nullable().default(null),
	country: z.string().trim().max(255).nullable().default(null),
};
const contact = { meetingId, ...contactFields };
export const createGuestContactRequest = create(
	z.strictObject({ ...contact, attendance: z.enum(["attended", "not_recorded"]).default("not_recorded") }),
);
export const createWalkInContactRequest = create(z.strictObject(contact));
export const addGuestsRequest = create(
	z
		.strictObject({
			meetingId,
			people: z
				.array(personId)
				.max(100)
				.refine((ids) => new Set(ids).size === ids.length, "duplicate_person")
				.default([]),
			contacts: z.array(z.strictObject(contactFields)).max(50).default([]),
		})
		.refine((v) => v.people.length + v.contacts.length > 0, "nobody_chosen"),
);
export const recordCardRequest = commandEnvelope(
	z.strictObject({
		...guest,
		response: cardResponse,
		notes: z.string().trim().max(2000).nullable().default(null),
		occurredAt: instant.optional(),
	}),
);
export const clearCardRequest = commandEnvelope(z.strictObject({ ...guest, reason }));
const reviewedPeople = z
	.array(personId)
	.max(500)
	.refine((ids) => new Set(ids).size === ids.length, "duplicate_person");
export const copyTeamRosterRequest = create(z.strictObject({ meetingId, add: reviewedPeople, remove: reviewedPeople }));
export const rsvpToken = z
	.string()
	.regex(/^[A-Za-z0-9_-]{43}$/)
	.brand<"RsvpToken">();
export const describeRsvpTokenRequest = z.strictObject({ token: rsvpToken });
export const answerRsvpTokenRequest = z.strictObject({ token: rsvpToken, rsvp: rsvpAnswer });

export const createVenueRequest = create(z.strictObject(venueFields));
const venuePatch = z
	.strictObject(venuePatchFields)
	.partial()
	.refine((p) => Object.keys(p).length > 0, "empty_patch");
export const editVenueRequest = commandEnvelope(z.strictObject({ venueId, patch: venuePatch }));
export const correctVenueRequest = commandEnvelope(z.strictObject({ venueId, patch: venuePatch, reason }));
export const archiveVenueRequest = commandEnvelope(z.strictObject({ venueId, reason: reason.optional() }));
export const restoreVenueRequest = commandEnvelope(z.strictObject({ venueId }));

export const listMeetingsRequest = z.strictObject({
	window: meetingWindow.default("all"),
	types: z.array(meetingType).max(8).default([]),
	statuses: z.array(meetingStatus).max(10).default([]),
	heldOnly: z.boolean().default(false),
	preparation: preparation.default("any"),
	teamId: recordId.optional(),
	search: z.string().trim().min(1).max(200).optional(),
	...pageInput,
});
export const meetingRequest = z.strictObject({ meetingId });
export const hasHistoryRequest = z.strictObject({ types: z.array(meetingType).max(8).default([]) });
export const listVenuesRequest = z.strictObject({
	archived: z.enum(["exclude", "include", "only"]).default("exclude"),
	search: z.string().trim().max(120).optional(),
	minCapacity: z.int().min(1).max(100_000).optional(),
	...pageInput,
});
export const venueRequest = z.strictObject({ venueId });
export const venueHistoryRequest = z.strictObject({ venueId, ...pageInput });
export const planNotificationsRequest = z.strictObject({ meetingId, asOf: instant });
