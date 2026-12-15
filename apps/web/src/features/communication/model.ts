import { churchDay, counted, dayText } from "@everyfield/contracts/common";
import type { Outcome } from "@everyfield/contracts/common";
import type { hubStates as contractHubStates } from "@everyfield/contracts/communication";
import {
	audienceGroups,
	templateDescription,
	templateName,
	templateSubject,
} from "@everyfield/contracts/communication/values";
import { READ_FAILED } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";

type ContractHubState = (typeof contractHubStates)[number];

export { audienceGroups };
type AudienceGroup = (typeof audienceGroups)[number];

export const groupLabel: Record<AudienceGroup, string> = {
	core_group: "Core group",
	launch_team: "Launch team",
	leaders: "Leaders",
	prospects: "Prospects",
	all: "All people",
};

export const templateCategories = ["meeting_invitation", "meeting_reminder", "follow_up", "announcement"] as const;
export type TemplateCategory = (typeof templateCategories)[number];
export const categoryLabel: Record<TemplateCategory, string> = {
	meeting_invitation: "Meeting invitation",
	meeting_reminder: "Meeting reminder",
	follow_up: "Follow-up",
	announcement: "Announcement",
};

export const meetingTypes = ["vision_meeting", "orientation", "team_meeting"] as const;
export type MeetingType = (typeof meetingTypes)[number];
export const meetingLabel: Record<MeetingType, string> = {
	vision_meeting: "Vision Meeting",
	orientation: "Orientation",
	team_meeting: "Team meeting",
};

export type Audience = { groups: string[]; teamIds: string[]; personIds: string[] };
export const emptyAudience = (): Audience => ({ groups: [], teamIds: [], personIds: [] });

export type DraftState = "draft" | "reviewed" | "scheduled";
export type Draft = {
	communicationId: string;
	revision: string;
	state: DraftState;
	subject: string | null;
	bodyHtml: string | null;
	bodyText: string | null;
	audience: Audience;
	meetingId: string | null;
	templateId: string | null;
	templateSource: string | null;
};

export type Template = {
	templateId: string;
	revision: string;
	sourceKey: string | null;
	name: string;
	description: string | null;
	category: TemplateCategory;
	meetingType: MeetingType | null;
	subject: string;
	bodyHtml: string;
	archived: boolean;
	origin: "system" | "plant";
};

export type Team = { id: string; name: string };
export type Recipient = {
	id: string;
	displayName: string;
	email: string | null;
	unsubscribedAt: string | null;
	guardians: string[];
};
export type AudienceSummary = {
	resolvedDistinctPeople: number;
	eligibleRecipients: number;
	missingEmailExclusions: string[];
	duplicateAddressesRemoved: number;
	recipients: { id: string; displayName: string; email: string; guardianOf: string[] }[];
	complete: boolean;
	unsubscribedExclusions: { id: string; displayName: string; unsubscribedAt: string }[];
	childExclusions: { id: string; displayName: string }[];
	blockedExclusions: { id: string; displayName: string; reason: "hard_bounce" | "complaint" }[];
	guardianRoutes: { id: string; displayName: string; guardians: { id: string; displayName: string }[] }[];
};

export const unsubscribedReason = (iso: string, zone: string) =>
	`unsubscribed from this church's email on ${dayText(churchDay(iso, zone))}`;
const blockedReason = {
	hard_bounce: "address blocked after a bounce",
	complaint: "address blocked after a spam complaint",
} as const;

export type LeftOut = { key: string; name: string; why: string };

export function leftOutOf(summary: AudienceSummary | null, zone: string): LeftOut[] {
	if (!summary) return [];
	return [
		...summary.childExclusions.map((p) => ({ key: p.id, name: p.displayName, why: "marked as a child" })),
		...summary.unsubscribedExclusions.map((p) => ({
			key: p.id,
			name: p.displayName,
			why: unsubscribedReason(p.unsubscribedAt, zone),
		})),
		...summary.blockedExclusions.map((p) => ({ key: p.id, name: p.displayName, why: blockedReason[p.reason] })),
		...summary.missingEmailExclusions.map((name, index) => ({
			key: `${name}-${index}`,
			name,
			why: "no email address",
		})),
	];
}

export const CHILD_RULE = "Messages are not sent to people marked as a child.";

export function noRecipientReason(summary: AudienceSummary | null, fallback: string): string {
	const children = summary?.childExclusions ?? [];
	const [only] = children;
	if (summary && summary.eligibleRecipients === 0 && only)
		return children.length === 1 && summary.resolvedDistinctPeople === 1
			? `${only.displayName} is marked as a child. ${CHILD_RULE}`
			: `No one here can get this email. ${CHILD_RULE}`;
	return fallback;
}

export const TEMPLATE_LIMIT = {
	name: templateName.maxLength ?? undefined,
	description: templateDescription.unwrap().unwrap().maxLength ?? undefined,
	subject: templateSubject.maxLength ?? undefined,
} as const;

export function overLimitText(field: "name" | "subject", value: string): string | undefined {
	const max = TEMPLATE_LIMIT[field];
	if (max === undefined || value.trim().length <= max) return undefined;
	return `The ${field} can be up to ${max} characters. Shorten it, then save again.`;
}

export type PageData = {
	templates: Template[];
	teams: Team[];
	churchName: string;
	mailingAddress: string | null;
	origin: string;
};

function refusalText(code: string): string {
	switch (code) {
		case "access_denied":
			return "An Owner or Admin seat is required to change messages.";
		case "schedule_window_exceeded":
			return "Choose a send time from now through the next 30 days.";
		case "protected_source":
			return "System templates stay as they are. Fork the template to change a copy.";
		case "referenced":
			return "This template is used by a message. Archive it instead of deleting it.";
		case "not_found":
			return "That record is no longer here. Reload the page.";
		case "conflict":
			return "This record changed. Reload it, then try again.";
		case "stale_review":
			return "The message changed after review. Preview it again before you schedule it.";
		case "invalid_subject":
			return "That meeting or template is not in this church.";
		case "invalid_input":
			return "Check the subject, the message, and that at least one person can receive it.";
		case "children_only":
			return `Not sent. Everyone you chose who has an email address is marked as a child. ${CHILD_RULE}`;
		case "rsvp_needs_meeting":
			return "This message has an RSVP link. Start it from the meeting, or remove the RSVP line.";
		case "mailing_address_missing":
			return "Sending is held. Add your church's mailing address in Church profile, then send again. Nothing was sent.";
		case "unavailable":
			return "Email delivery is not set up on this server. Nothing was sent.";
		case "mail_paused":
			return "Sending email is paused for now. Nothing was sent, and this message did not change. Try again later.";
		default:
			return "Unable to save. Try again in a moment.";
	}
}

export function templateBinding(template: Template): { templateId: string | null; templateSource: string | null } {
	if (template.origin === "system") return { templateId: null, templateSource: template.sourceKey };
	return { templateId: template.templateId, templateSource: template.sourceKey };
}

export function originLabel(template: Template): string {
	if (template.origin === "system") return "System template";
	if (template.sourceKey) return "Church copy";
	return "Church template";
}

export function outcomeText<T>(result: Outcome<T> | ReadFailure): string | null {
	if (result.status === "ok") return null;
	if (result.status === "failed") return READ_FAILED;
	if (result.status === "lost") return "Unable to reach the church records. Try again in a moment.";
	return refusalText(result.code);
}

export type DeliveryReport = {
	status: "accepted" | "partial" | "uncertain" | "failed" | "accepted_unknown";
	acceptedCount: number;
	rejectedCount: number;
	unknownCount: number;
	unsubscribedCount: number;
	childCount: number;
	guardianCount: number;
};

type ProviderTally = { confirmedCount: number; sentCount: number; openCount: number };
export type CancelReport = ProviderTally & { scheduledCancel: "reconcile" | "confirmed" | "none" };
export type ReplaceReport = { replacementAllowed: boolean };
export type RescheduleReport = ProviderTally & {
	rescheduleStatus: "accepted" | "unknown";
	scheduledAt: string;
	heldAt: string | null;
};
type Restore = { at: string; actorName: string | null; reason: string };
export type SuppressionReport = {
	address: string;
	active: boolean;
	reason: "hard_bounce" | "complaint" | null;
	optedOutAt: string | null;
	restores: Restore[];
};
export type RestoreReport = { suppressionClears: number; optOutsLifted: number };

const counts = (report: DeliveryReport) =>
	`Accepted ${report.acceptedCount}. Refused ${report.rejectedCount}. No answer ${report.unknownCount}.` +
	leftOutNote(report.unsubscribedCount, report.childCount) +
	guardianNote(report.guardianCount);

export const leftOutNote = (unsubscribed: number, child: number) =>
	(unsubscribed > 0 ? ` Unsubscribed ${unsubscribed}.` : "") + (child > 0 ? ` Marked as a child ${child}.` : "");

export const GUARDIAN_LABEL = "Sent to a parent or guardian instead";
export const guardianNote = (count: number) => (count > 0 ? ` ${GUARDIAN_LABEL} ${count}.` : "");

export function refusedAllText(unsubscribed: number, refused: number, child: number): string {
	if (child > 0)
		return unsubscribed + refused === 0
			? `Every recipient is marked as a child. ${CHILD_RULE}`
			: `Some recipients are marked as a child. ${CHILD_RULE} The rest unsubscribed or the email service refused them.`;
	if (unsubscribed === 0) return `The email service refused all ${refused}.`;
	if (refused === 0) return "Every recipient unsubscribed from this church's email.";
	return "Some recipients unsubscribed from this church's email and the email service refused the rest.";
}

const refusedAll = (report: DeliveryReport, outcome: "sent" | "scheduled") =>
	`Not ${outcome}. ${refusedAllText(report.unsubscribedCount, report.rejectedCount, report.childCount)}`;

export function deliveryText(report: DeliveryReport): string {
	if (report.acceptedCount > 0) return `The email service accepted it and sends it now. ${counts(report)}`;
	if (report.unknownCount > 0)
		return `Not confirmed. The email service gave no answer. ${counts(report)} It was not sent again.`;
	return `${refusedAll(report, "sent")} ${counts(report)} The message stays saved in Messages.`;
}

export function scheduleText(report: DeliveryReport, when: string): string {
	if (report.acceptedCount > 0)
		return `Scheduled for ${when}. It goes to ${counted(report.acceptedCount, "person", "people")} then.${leftOutNote(report.unsubscribedCount, report.childCount)}${guardianNote(report.guardianCount)}`;
	if (report.unknownCount > 0)
		return `Not confirmed. The email service gave no answer. ${counts(report)} Check result to ask it again.`;
	return `${refusedAll(report, "scheduled")} ${counts(report)} The message stays saved in Messages.`;
}

const wentOut = (count: number) => `${count} already went out and cannot be recalled.`;
export const sentNote = (count: number) => (count > 0 ? ` ${wentOut(count)}` : "");

export function cancelText(report: CancelReport): string {
	if (report.scheduledCancel === "none") return "Nothing is waiting at the email service to cancel.";
	const sent = sentNote(report.sentCount);
	if (report.scheduledCancel === "reconcile")
		return `Cancel not confirmed. Confirmed ${report.confirmedCount}. Not confirmed ${report.openCount}.${sent} Check again to ask the email service.`;
	if (report.sentCount > 0)
		return report.confirmedCount === 0
			? `${wentOut(report.sentCount)} Nothing was cancelled.`
			: `${wentOut(report.sentCount)} The email service stopped the other ${report.confirmedCount}.`;
	if (report.confirmedCount === 0) return "Not cancelled.";
	return `Cancelled for ${counted(report.confirmedCount, "person", "people")}. No email went out.`;
}

export function replaceText(report: ReplaceReport): string {
	if (report.replacementAllowed)
		return "Every previous send is cancelled. Write a new message to send again. No email was sent.";
	return "A replacement stays blocked until every recipient is confirmed cancelled. No email was sent.";
}

export function rescheduleText(report: RescheduleReport, when: (iso: string) => string): string {
	const sent = sentNote(report.sentCount);
	if (report.rescheduleStatus === "unknown")
		return `Time change not confirmed. You asked for ${when(report.scheduledAt)}. The email service still holds ${report.heldAt ? when(report.heldAt) : "the earlier time"} for ${report.openCount}.${sent} Check again to ask the email service.`;
	if (report.sentCount > 0)
		return report.confirmedCount === 0
			? `${wentOut(report.sentCount)} The send time did not change.`
			: `${wentOut(report.sentCount)} The other ${report.confirmedCount} now wait for ${when(report.scheduledAt)}. This change did not send the email.`;
	return `The send time is now ${when(report.scheduledAt)}. This change did not send the email.`;
}

const blockedCause = {
	hard_bounce: "email to this address bounced",
	complaint: "an email to this address was marked as spam",
} as const;

export const ownEmailOff = (report: SuppressionReport) => report.active || report.optedOutAt !== null;

export function ownEmailText(report: SuppressionReport, zone: string): string {
	const causes = [
		...(report.optedOutAt ? [`you ${unsubscribedReason(report.optedOutAt, zone)}`] : []),
		...(report.active && report.reason ? [blockedCause[report.reason]] : []),
	];
	if (causes.length === 0) return "Church email is on. It reaches this address.";
	return `Church email to this address is off: ${causes.join(", and ")}. You still get updates in Everyfield.`;
}

export function restoreText(report: RestoreReport, current: SuppressionReport | undefined): string | null {
	if (!current || ownEmailOff(current)) return null;
	if (report.suppressionClears > 0 || report.optOutsLifted > 0)
		return "Church email reaches this address again. No new email was sent.";
	return "This address was already clear. No new email was sent.";
}

export const hubStates = [
	"draft",
	"scheduled",
	"held",
	"not_scheduled",
	"unsubscribed",
	"child",
	"sending",
	"sent",
	"logged",
	"cancelled",
	"cancel_unconfirmed",
	"time_unconfirmed",
	"failed",
	"unknown",
] as const satisfies readonly ContractHubState[];
export type HubState = (typeof hubStates)[number];
export const hubLabel: Record<HubState, string> = {
	draft: "Draft",
	scheduled: "Scheduled",
	held: "Held: no mailing address",
	not_scheduled: "Not scheduled",
	unsubscribed: "Not sent: unsubscribed",
	child: "Not sent: marked as a child",
	sending: "Sending",
	sent: "Sent",
	logged: "Logged",
	cancelled: "Cancelled",
	cancel_unconfirmed: "Cancel not confirmed",
	time_unconfirmed: "Time change not confirmed",
	failed: "Not sent",
	unknown: "Not confirmed",
};

export type HistoryItem = {
	counts?: Pick<DeliveryTotals, "opened" | "delivered" | "bounced">;
	id: string;
	subject: string | null;
	state: HubState;
	channel: "email";
	meetingId: string | null;
	createdAt: string;
	countsAsSent: boolean;
	rate: number | null;
	reachable: number;
	delivered: number;
	scheduledAt: string | null;
	sentAt: string | null;
	senderName: string | null;
};

export type HistoryPage = {
	summary?: import("./summary.ts").Summary;
	items: HistoryItem[];
	nextCursor: string | null;
	visibleCount: number;
	asOf: string;
	complete: boolean;
	limit: number;
	rate: number | null;
};

export type DeliveryTotals = {
	communicationId: string;
	state: HubState;
	selected: number;
	reachable: number;
	attempted: number;
	accepted: number;
	sent: number;
	delivered: number;
	opened: number;
	clicked: number;
	bounced: number;
	failed: number;
	suppressed: number;
	unsubscribed: number;
	child: number;
	guardian: number;
	unknown: number;
	cancelled: number;
	cancelOpen: number;
	asOf: string;
	rate: number | null;
	outcomes: ("accepted" | "unknown" | "rejected")[];
	sentForAll: boolean;
};

export type DetailRecipient = {
	personId: string | null;
	deliveryAddress: string | null;
	currentPersonAddress: string | null;
	deliveryStatus: string;
	sentTo: string | null;
	sentAt: string | null;
	deliveredAt: string | null;
	openedAt: string | null;
	clickedAt: string | null;
};

export type MessageDetail = {
	communicationId: string;
	revision: string;
	state: DraftState;
	subject: string | null;
	bodyHtml: string | null;
	bodyText: string | null;
	meetingId: string | null;
	scheduledAt: string | null;
	requestedAt: string | null;
	sentAt: string | null;
	senderName: string | null;
	deliveryAddress: string | null;
	currentPersonAddress: string | null;
	deliveryStatus: string | null;
	recipients: DetailRecipient[];
};

export type NamedRecipient = {
	personId: string | null;
	name: string | null;
	deliveryStatus: string;
	deliveryAddress: string | null;
};

export type MessageView = {
	detail: MessageDetail;
	totals: DeliveryTotals;
	recipients: NamedRecipient[];
	recipientsComplete: boolean;
};

export type ResendLeftOut = {
	name: string;
	reason: "too_soon" | "opened" | "not_delivered" | "not_failed" | "opted_out" | "suppressed" | "no_address";
	eligibleAt: string | null;
};

export type ResendReview = {
	communicationId: string;
	eligibleIds: string[];
	eligibleNames: string[];
	excluded: ResendLeftOut[];
	confirmedDelivery: boolean;
};

const resendReason: Record<ResendLeftOut["reason"], string> = {
	too_soon: "sent less than 24 hours ago",
	opened: "opened or clicked it",
	not_delivered: "delivery not confirmed",
	not_failed: "not refused or bounced",
	opted_out: "unsubscribed from this church's email",
	suppressed: "address blocked after a bounce or spam complaint",
	no_address: "no current email address",
};

export function resendWhy(left: ResendLeftOut, when: (iso: string | null) => string): string {
	const why = resendReason[left.reason];
	return left.eligibleAt ? `${why}. The follow-up can go from ${when(left.eligibleAt)}` : why;
}

export function resendNobody(review: ResendReview, when: (iso: string | null) => string): string {
	if (!review.confirmedDelivery)
		return "No delivery of this message is confirmed, so no follow-up can go. Nothing was saved.";
	const waits = review.excluded.flatMap((left) => (left.eligibleAt ? [left.eligibleAt] : [])).sort();
	const [first] = waits;
	if (first)
		return `Nobody can receive it yet. The first follow-up can go from ${when(first)}, 24 hours after it was sent.`;
	return "Nobody on this message can receive a follow-up. Each person's reason is below. Nothing was saved.";
}

export type SavedResend = {
	communicationId: string;
	eligibleIds: string[];
	eligibleNames: string[];
};

type ContactOutcome = "contacted" | "attempted_no_contact" | "administrative_completion" | "no_longer_needed";
export const contactLabel: Record<ContactOutcome, string> = {
	contacted: "Contacted",
	attempted_no_contact: "Attempt, no contact",
	administrative_completion: "Administrative completion",
	no_longer_needed: "No longer needed",
};

export type ContactRow = {
	outcomeId: string;
	outcome: ContactOutcome;
	occurredAt: string;
	voided: boolean;
	taskId: string | null;
};

export type PersonHistory = HistoryPage & {
	personId: string;
	lastConfirmedContactAt: string | null;
	emailOptOutAt: string | null;
	emailOptOuts: { optedOutAt: string; undoneAt: string | null }[];
	contacts: ContactRow[];
};

export type MeetingHistory = HistoryPage & { meetingId: string };

export type TrackingRow = { personId: string; name: string; deliveryStatus: string };

export function rateText(delivered: number, reachable: number, rate: number | null): string {
	if (rate === null || reachable === 0) return "No reachable recipients, so there is no delivery rate.";
	const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(rate);
	return `${delivered} delivered of ${reachable} reachable (${percent}).`;
}

export type MeetingContext = {
	id: string;
	type: MeetingType | "prelaunch_practice";
	title: string;
	when: string;
	place: string | null;
	sender: string;
	guests: { id: string; displayName: string }[];
};

export type HandoffResult = {
	communicationId: string;
	revision: string;
	scheduledAt: string;
	report: DeliveryReport | null;
	sendIssue: string | null;
};

export const scheduledNotSentText =
	"The email is saved, but the email service did not receive it. Open it from Messages to send it again.";

export type Route =
	| { kind: "history"; message: string | null; meeting: string | null; person: string | null }
	| { kind: "compose"; id: string | "new"; step: Step; handoff: Handoff | null }
	| { kind: "templates"; template: string | "new" | null }
	| { kind: "address" };
const steps = ["who", "write", "review"] as const;
export type Step = (typeof steps)[number];
export type Handoff = { meeting: string; template: string | null; recipients: "guests" | null };

type Query = Record<string, string | null | undefined>;

export function parseRoute(q: Query): Route {
	const step = steps.find((value) => value === q.step) ?? "who";
	if (q.compose) return { kind: "compose", id: q.compose, step, handoff: null };
	if (q.meeting && q.template) {
		return {
			kind: "compose",
			id: "new",
			step: "write",
			handoff: { meeting: q.meeting, template: q.template, recipients: q.recipients === "guests" ? "guests" : null },
		};
	}
	if (q.view === "templates") return { kind: "templates", template: q.template ?? null };
	if (q.view === "address") return { kind: "address" };
	return { kind: "history", message: q.message ?? null, meeting: q.meeting ?? null, person: q.person ?? null };
}

export function routeHref(route: Route): string {
	const params = new URLSearchParams();
	if (route.kind === "compose") {
		params.set("compose", route.id);
		params.set("step", route.step);
	} else if (route.kind === "templates") {
		params.set("view", "templates");
		if (route.template) params.set("template", route.template);
	} else if (route.kind === "address") {
		params.set("view", "address");
	} else {
		if (route.message) params.set("message", route.message);
		if (route.meeting) params.set("meeting", route.meeting);
		if (route.person) params.set("person", route.person);
	}
	const text = params.toString();
	return text ? `/communication?${text}` : "/communication";
}
