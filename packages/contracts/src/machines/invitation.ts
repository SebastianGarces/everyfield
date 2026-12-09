import { machine } from "./machine.ts";

export const invitationPurposes = [
	"seat",
	"plant_church",
	"plant_network",
	"church_network",
	"discovery_church",
	"discovery_network",
	"residency_link",
] as const;

export type InvitationSubject = {
	readonly purpose: (typeof invitationPurposes)[number];
	readonly tenant: "plant" | "organization" | "account";
	readonly fresh: boolean;
};

const relationship = (s: InvitationSubject) => s.purpose !== "seat" && s.purpose !== "residency_link";

export const invitationMachine = machine({
	id: "invitation",
	table: "invitation",
	column: "state",
	states: ["pending", "accepted", "declined", "expired", "revoked"],
	events: [
		"seats.invite",
		"residency.invite",
		"associations.invite",
		"seats.resendInvitation",
		"seats.revokeInvitation",
		"seats.acceptInvitation",
		"residency.respondInvitation",
		"pipeline.removePerson",
		"associations.resendInvitation",
		"associations.revokeInvitation",
		"associations.acceptInvitation",
		"associations.respondInvitation",
		"associations.declineInvitation",
	],
	refusal: "invitation_unavailable",
	refusalCodes: [
		{ event: "residency.respondInvitation", from: "accepted", code: "already_linked" },
		{ event: "associations.resendInvitation", code: "unavailable" },
		{ event: "associations.revokeInvitation", code: "unavailable" },
		{ event: "associations.acceptInvitation", code: "unavailable" },
		{ event: "associations.respondInvitation", code: "unavailable" },
		{ event: "associations.declineInvitation", code: "unavailable" },
	],
	initial: [
		{ event: "seats.invite", to: "pending", when: "seat" },
		{ event: "residency.invite", to: "pending", when: "residency" },
		{ event: "associations.invite", to: "pending", when: "relationship" },
	],
	guards: {
		seat: (s: InvitationSubject) => s.purpose === "seat",
		residency: (s: InvitationSubject) => s.purpose === "residency_link",
		seatOrResidency: (s: InvitationSubject) => !relationship(s),
		relationship,
		workspace: (s: InvitationSubject) => s.tenant !== "account",
		organization: (s: InvitationSubject) => s.tenant === "organization",
		withinThirtyDays: (s: InvitationSubject) => s.fresh,
	},
	facts: ["withinThirtyDays"],
	subjects: {
		seat: { purpose: "seat", tenant: "plant", fresh: true },
		staleSeat: { purpose: "seat", tenant: "plant", fresh: false },
		organizationSeat: { purpose: "seat", tenant: "organization", fresh: true },
		staleOrganizationSeat: { purpose: "seat", tenant: "organization", fresh: false },
		residency: { purpose: "residency_link", tenant: "organization", fresh: true },
		staleResidency: { purpose: "residency_link", tenant: "organization", fresh: false },
		plantRelationship: { purpose: "plant_church", tenant: "plant", fresh: true },
		stalePlantRelationship: { purpose: "plant_church", tenant: "plant", fresh: false },
		churchRelationship: { purpose: "church_network", tenant: "organization", fresh: true },
		staleChurchRelationship: { purpose: "church_network", tenant: "organization", fresh: false },
		discoveryRelationship: { purpose: "discovery_church", tenant: "account", fresh: true },
		staleDiscoveryRelationship: { purpose: "discovery_church", tenant: "account", fresh: false },
	},
	edges: [
		{ event: "seats.revokeInvitation", from: "pending", to: "revoked", when: ["seatOrResidency", "withinThirtyDays"] },
		{ event: "seats.acceptInvitation", from: "pending", to: "accepted", when: ["seat", "withinThirtyDays"] },
		{
			event: "residency.respondInvitation",
			from: "pending",
			to: ["accepted", "declined"],
			when: ["residency", "withinThirtyDays"],
		},
		{
			event: "associations.revokeInvitation",
			from: "pending",
			to: "revoked",
			when: ["relationship", "withinThirtyDays"],
		},
		{
			event: "associations.acceptInvitation",
			from: "pending",
			to: "accepted",
			when: ["relationship", "withinThirtyDays"],
		},
		{
			event: "associations.respondInvitation",
			from: "pending",
			to: ["accepted", "declined"],
			when: ["relationship", "withinThirtyDays"],
		},
		{
			event: "associations.declineInvitation",
			from: "pending",
			to: "declined",
			when: ["relationship", "withinThirtyDays"],
		},
		{ event: "seats.invite", from: "pending", to: "revoked", sweep: true, when: ["seat", "withinThirtyDays"] },
		{
			event: "seats.invite",
			from: "pending",
			to: "expired",
			sweep: true,
			when: "workspace",
			unless: "withinThirtyDays",
		},
		{
			event: "residency.invite",
			from: "pending",
			to: "expired",
			sweep: true,
			when: "organization",
			unless: "withinThirtyDays",
		},
		{
			event: "associations.invite",
			from: "pending",
			to: "expired",
			sweep: true,
			when: "relationship",
			unless: "withinThirtyDays",
		},
		{ event: "pipeline.removePerson", from: "pending", to: "revoked", sweep: true, when: "residency" },
	],
	stays: [
		{ event: "seats.resendInvitation", in: ["pending"], when: ["seatOrResidency", "withinThirtyDays"] },
		{ event: "associations.resendInvitation", in: ["pending"], when: ["relationship", "withinThirtyDays"] },
	],
	unchangedIsNoop: [],
	notes: [
		"`withinThirtyDays`: a seat or residency invitation was created, and a relationship invitation was last sent, less than 720 hours before the database clock. Resending a relationship invitation restarts its 30 days. Nothing expires an invitation on a timer: an invite to the same address in the same tenant sweeps the older stale ones.",
		"Delivery: each pending seat or residency invitation on Seats and invitations shows the delivery of its latest email, the `mail` row whose logical key is `invitation/<id>/<revision>` (a resend makes a new one). It is not an invitation state and writes nothing.",
		'Delivery `sent` ("Sent" with the accept time): the provider accepted the mail (`mail.state` `accepted`, `scheduled` or `sent`; a `sent` or `delivered` callback keeps it there).',
		'Delivery `not_sent` ("Not sent" with a reason and Resend): `bounced` when a bounce callback set `bounced_at`, even after the provider accepted it; `blocked` when the mail job ended `failed` with `suppressed` (address blocked after a bounce or complaint); `refused` when the provider refused it and the job ended `failed`; `failed` when the mail or its job ended `failed` or `cancelled` any other way.',
		'Delivery `sending`: the mail is `pending`, `dispatched`, `unknown` or `refused` with a retry still due, and was queued 10 minutes ago or less. `delayed`: the same after more than 10 minutes; the row shows "Delayed" with Resend.',
		"Evry: an approved `seats.invite` or `seats.resendInvitation` card shows the same delivery states and reasons as Seats, read with the same mapping from the `mail` row of the invitation and revision in that approval's receipt (`invitation/<receiptId>/<revision>`), so a later resend never changes an earlier card. The card points to Seats and invitations for a `not_sent` or `delayed` email, re-reads each minute while `sending` or `delayed`, and Evry's context names the state. While outbound mail is paused the card keeps its delayed text.",
		"Resend inside the one-minute resend wait goes through only for a `not_sent` or `delayed` row: it takes a send from the address budget (3 in 30 days, `invitation_rate_limited`) and refuses a blocked address (`address_blocked`); a `sending` or `sent` row is refused with `invitation_cooldown`. Resend after the wait works as before and takes no budget.",
	],
	proof: "tests/integration/identity/invitation-machine.test.mts",
});
