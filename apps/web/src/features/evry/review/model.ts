import {
	accountAvatarPath,
	churchClock,
	churchMinute,
	counted,
	countWord,
	dayText,
	localChurchClock,
	personPhotoPath,
	zoneAbbr,
} from "@everyfield/contracts/common";
import { mailReport, type RecipientOutcome } from "@everyfield/contracts/communication";
import {
	invitationCode,
	invitationDelivery,
	signupCode,
	START_CHURCH,
	type InvitationDelivery,
} from "@everyfield/contracts/identity";
import { z } from "zod";
import { deliveryUndecided, deliveryView } from "../../identity/seats/delivery.ts";
import { CHANNEL_LABEL } from "../../followups/model.ts";
import {
	ROLE_LABEL,
	SHARING_CATEGORIES,
	SHARING_CATEGORY_LABEL,
	signupCodeEnds,
	signupCodeMade,
	signupCodeUse,
	ZONE_NAME,
} from "@everyfield/evry/labels";
import { SOURCE_LABEL, STAGE_LABEL, type SourceValue, type StageValue } from "../../people/model.ts";
import { CATEGORY_LABEL, PRIORITY_LABEL } from "../../tasks/model.ts";
import { TASK_REFUSAL, type ProjectedError } from "../conversation/model.ts";
import {
	CRITERION_LABEL,
	FIELD_LABEL as MERGE_FIELD_LABEL,
	LENS_LABEL,
	RATING_LABEL,
	RESULT_LABEL,
	type InterviewResult,
	type MergeField,
	type Rating,
} from "../../people/corrections/model.ts";

const INTELLIGENCE_OPERATIONS = ["intelligence.requestRefresh", "intelligence.submitFeedback"] as const;

const WIKI_EDITOR_OPERATIONS = [
	"wiki.organizationArticles.add",
	"wiki.organizationArticles.edit",
	"wiki.organizationArticles.publish",
	"wiki.organizationArticles.hide",
] as const;
export type WikiEditorOperation = (typeof WIKI_EDITOR_OPERATIONS)[number];
export const isWikiEditor = (operation: Operation): operation is WikiEditorOperation =>
	operation.startsWith("wiki.organizationArticles.");

const LAUNCH_OPERATIONS = [
	"launch.schedule",
	"launch.postpone",
	"launch.recordOutcome",
	"launch.submitDebrief",
	"launch.publishDebriefSummary",
	"launch.completeMilestone",
	"launch.reopenMilestone",
	"launch.addGuestAttendance",
	"launch.correctOutcome",
	"launch.saveDebriefDraft",
	"launch.saveDebriefSummaryDraft",
	"launch.correctGuestAttendance",
	"launch.setTeamGoal",
] as const;
export type LaunchOperation = (typeof LAUNCH_OPERATIONS)[number];
export const isLaunch = (operation: Operation): operation is LaunchOperation => operation.startsWith("launch.");

const ENROLLMENT_OPERATIONS = [
	"development.enroll",
	"development.updateEnrollment",
	"development.applyVersion",
	"development.confirmMilestone",
	"development.completeMilestone",
] as const;
const PIPELINE_OPERATIONS = [
	"pipeline.proposeStageMove",
	"pipeline.saveGoal",
	"pipeline.saveStages",
	"development.saveProgram",
	"development.draftNextVersion",
	...ENROLLMENT_OPERATIONS,
] as const;
export type PipelineOperation = (typeof PIPELINE_OPERATIONS)[number];
export const isPipeline = (operation: Operation): operation is PipelineOperation =>
	/^(pipeline|development)\./.test(operation);
const NETWORK_OPERATIONS = [
	"organizationIntelligence.requestRefresh",
	"organizationIntelligence.submitFeedback",
] as const;
export type NetworkOperation = (typeof NETWORK_OPERATIONS)[number];
export const isNetwork = (operation: Operation): operation is NetworkOperation =>
	operation.startsWith("organizationIntelligence.");
export const asksReason = (operation: Operation) => operation === "pipeline.proposeStageMove";
export function pipelineLink(review: Pick<Review, "operation" | "review">): { href: string; label: string } {
	const who = review.review.target;
	if (review.operation === "pipeline.saveGoal" || review.operation === "pipeline.saveStages")
		return { href: "/organization/pipeline", label: "Open Pipeline" };
	if (who?.href) return { href: who.href, label: `Open ${who.label}` };
	if (review.operation === "development.draftNextVersion" && who)
		return { href: `/organization/pipeline/programs/${who.id}`, label: "Open the program" };
	return review.operation === "pipeline.proposeStageMove" && who
		? { href: `/organization/pipeline/${who.id}`, label: `Open ${who.label}` }
		: { href: "/organization/pipeline/programs", label: "Open Programs" };
}
const TASK_OPERATIONS = [
	"tasks.create",
	"tasks.configureRecurrence",
	"tasks.edit",
	"tasks.complete",
	"tasks.completeOccurrence",
	"tasks.reopen",
	"tasks.changeStatus",
	"tasks.waive",
	"tasks.delete",
	"tasks.bulkComplete",
	"tasks.bulkReschedule",
	"tasks.createSubtask",
	"tasks.setSubtaskCompletion",
	"tasks.removeSubtask",
	"tasks.createFollowUp",
	"tasks.assignFollowUp",
	"tasks.reopenObligation",
	"tasks.importTemplate",
	"tasks.executeHandoff",
	"tasks.replacePrerequisites",
	"tasks.answerUpNext",
	"tasks.addSteps",
	"followups.recordOutcome",
	"followups.correctOutcome",
	"communication.correctContactLog",
] as const;

const TEAMS_TITLE = {
	"teams.create": "Add a ministry",
	"teams.edit": "Update a ministry",
	"teams.archive": "Archive a ministry",
	"teams.restore": "Restore a ministry",
	"teams.createRole": "Add a role",
	"teams.editRole": "Update a role",
	"teams.retireRole": "Retire a role",
	"teams.assignRole": "Fill a role",
	"teams.assignMember": "Add to a ministry",
	"teams.removeRole": "End a role",
	"teams.endMembership": "Leave a ministry",
	"teams.reactivateMembership": "Return to a role",
	"teams.appointLeader": "Appoint a leader",
	"teams.initialize": "Import ministries",
	"teams.importRoles": "Import roles",
	"teams.scheduleMeeting": "Schedule a team meeting",
	"teams.offerResponsibilities": "Playbook responsibilities",
	"teams.addResponsibility": "Add a responsibility",
	"teams.editResponsibility": "Update a responsibility",
	"teams.completeResponsibility": "Tick a responsibility",
	"teams.deleteResponsibility": "Remove a responsibility",
	"teams.createProgram": "Add a training program",
	"teams.correctProgram": "Correct a training program",
	"teams.setRequiredTrainingParticipants": "Set required training",
	"teams.attestCompletion": "Record a training completion",
	"teams.revokeCompletion": "Revoke a training completion",
	"teams.recompleteTraining": "Record training again",
} as const;
type TeamsOperation = keyof typeof TEAMS_TITLE;
const TEAMS_OPERATIONS = Object.keys(TEAMS_TITLE) as TeamsOperation[];
export const isTeams = (operation: Operation): operation is TeamsOperation => operation in TEAMS_TITLE;

const ONBOARDING_OPERATIONS = [
	"onboarding.declareJourney",
	"identity.answerLeadOnboarding",
	"onboarding.complete",
	"onboarding.createPlant",
	"discovery.create",
	"discovery.convertToPlant",
] as const;
const SETTINGS_OPERATIONS = [
	"seats.invite",
	"seats.resendInvitation",
	"seats.revokeInvitation",
	"seats.changeOrdinaryRole",
	"seats.remove",
	"plant.updateProfile",
	"plant.setTimezone",
	"church.digestSchedule.set",
	"organizations.correctReportingLocation",
	"privacy.setSharing",
	"associations.invite",
	"associations.resendInvitation",
	"associations.revokeInvitation",
	"associations.declineInvitation",
	"associations.end",
	"associations.createCode",
	"associations.revokeCode",
	"settings.saveSection",
	"account.finalizeAvatar",
	"account.removeAvatar",
	"account.requestDeletion",
	"organizations.updateProfile",
	...ONBOARDING_OPERATIONS,
] as const;
export type SettingsOperation = (typeof SETTINGS_OPERATIONS)[number];
const ORGANIZATION_OPERATIONS = [
	"people.addToHousehold",
	"people.createHouseholdWithHead",
	"people.updateHousehold",
	"people.deleteHousehold",
	"people.removeFromHousehold",
	"people.setHouseholdRole",
	"people.propagateAddress",
	"people.createTag",
	"people.updateTag",
	"people.deleteTag",
	"people.assignTag",
	"people.removeTag",
	"people.addSkill",
	"people.updateSkill",
	"people.removeSkill",
	"people.addNote",
	"people.editNote",
	"people.deleteNote",
	"people.executeBulkImport",
] as const;

const INVITATION_OPERATIONS = ["evry.prepareMeetingInvitation", "evry.reuseRecipe"] as const;
export type InvitationOperation = (typeof INVITATION_OPERATIONS)[number];
const OPERATIONS = [
	"people.createPerson",
	"people.updatePerson",
	"people.changeStatus",
	"people.deletePerson",
	"people.setPersonPhoto",
	"people.removePersonPhoto",
	"people.restorePerson",
	"people.recordAdultClassification",
	"people.correctAdultClassification",
	"people.reorderPipeline",
	"people.createInterview",
	"people.createAssessment",
	"people.createCommitment",
	"people.withdrawCommitment",
	"people.reactivateCommitment",
	"people.correctCommitmentLifecycle",
	"people.correctPersonRecord",
	"people.mergePeople",
	"people.unmergePeople",
	...ORGANIZATION_OPERATIONS,
	"communication.saveDraft",
	"communication.scheduleReviewed",
	"communication.rescheduleReviewed",
	"communication.cancelScheduledReviewed",
	"communication.replaceScheduledReviewed",
	...TASK_OPERATIONS,
	"communication.sendReviewed",
	"communication.executeResend",
	"communication.retryProvenFailed",
	"communication.deleteDraft",
	"communication.templates.create",
	"communication.templates.fork",
	"communication.templates.update",
	"communication.templates.archiveOrDelete",
	...INVITATION_OPERATIONS,
	"meetings.schedule",
	"meetings.edit",
	"meetings.changeStatus",
	"meetings.delete",
	"meetings.completePractice",
	"meetings.correctPracticeOccurrence",
	"meetings.correctOccurrence",
	"meetings.replaceAgenda",
	"meetings.populateKit",
	"meetings.updateKitItem",
	"meetings.inviteGuest",
	"meetings.removeGuest",
	"meetings.setInviter",
	"meetings.correctRsvp",
	"meetings.saveOwnRsvp",
	"meetings.createGuestContact",
	"meetings.createWalkInContact",
	"meetings.recordCard",
	"meetings.clearCard",
	"meetings.copyTeamRoster",
	"meetings.setAttendance",
	"meetings.checkIn",
	"meetings.clearAttendance",
	"meetings.captureAttendanceBatch",
	"meetings.finalizeAttendance",
	"meetings.reconcileAttendance",
	"meetings.recordEvaluation",
	"meetings.correctEvaluation",
	"meetings.addAttendeeNote",
	"venues.create",
	"venues.edit",
	"venues.correct",
	"venues.archive",
	"venues.restore",
	"documents.createFromTemplate",
	"documents.createMineFromTemplate",
	"documents.exportNative",
	"documents.archive",
	"documents.designateCoreValues",
	"documents.importTextOrWord",
	"documents.saveNative",
	"documents.generate",
	"notifications.markSelectedRead",
	"notifications.markAllVisibleRead",
	"notifications.setPreferences",
	"notifications.digestCadence.set",
	"notifications.oversightDigestCadence.set",
	"wiki.bookmarks.set",
	"wiki.feedback.setMine",
	"feedback.submit",
	...WIKI_EDITOR_OPERATIONS,
	...TEAMS_OPERATIONS,
	"phases.declare",
	"phases.transition",
	"signals.attest",
	"signals.correct",
	"signals.reaffirm",
	...SETTINGS_OPERATIONS,
	...PIPELINE_OPERATIONS,
	...LAUNCH_OPERATIONS,
	...NETWORK_OPERATIONS,
	...INTELLIGENCE_OPERATIONS,
] as const;
export const operation = z.enum(OPERATIONS);
export type Operation = z.infer<typeof operation>;

const change = z.object({ field: z.string(), before: z.unknown(), after: z.unknown() });
export type Change = z.infer<typeof change>;
const reviewedPerson = z.object({
	id: z.string(),
	label: z.string(),
	changes: z.array(change),
	unchanged: z.string().optional(),
});
const reviewedRow = z.object({
	row: z.number(),
	outcome: z.enum(["create", "create_and_review", "skip", "fail"]),
	label: z.string().nullable(),
	reason: z.string().nullable(),
});
export type ReviewedRow = z.infer<typeof reviewedRow>;
const personOutcome = z.object({
	id: z.string(),
	label: z.string(),
	outcome: z.enum(["changed", "unchanged"]),
	reason: z.string().optional(),
});
const importOutcome = z.object({
	status: z.enum(["in_progress", "complete", "partial"]),
	counts: z.object({ created: z.number(), skipped: z.number(), failed: z.number(), remaining: z.number() }),
	failed: z.array(z.object({ row: z.number(), reason: z.string() })),
});

export const shareCode = z.object({ code: invitationCode, link: z.url() });
export type InvitationShare = z.infer<typeof shareCode>;
export const signupShare = signupCode.extend({ link: z.url() });
export type SignupShare = z.infer<typeof signupShare>;

export const review = z.object({
	id: z.string(),
	conversationId: z.string(),
	operation,
	revision: z.number(),
	digest: z.string(),
	expiresAt: z.string(),
	approvedAt: z.string().nullable(),
	status: z.enum(["pending", "approved", "cancelled", "expired"]),
	review: z.object({
		target: z
			.object({
				kind: z.enum([
					"person",
					"retired_person",
					"message",
					"task",
					"team",
					"role",
					"training",
					"responsibility",
					"household",
					"tag",
					"meeting",
					"venue",
					"church",
					"plant",
					"seat",
					"invitation",
					"signup_code",
					"connection",
					"organization",
					"account",
					"article",
					"document",
					"template",
					"program",
				]),
				id: z.string(),
				label: z.string(),
				articleId: z.string().optional(),
				href: z.string().optional(),
				when: z.string().optional(),
			})
			.nullable(),
		changes: z.array(change),
		people: z.array(reviewedPerson).optional(),
		rows: z.array(reviewedRow).optional(),
		notes: z.array(z.string()).optional(),
		refusal: z.string().optional(),
		earlier: z.array(change).optional(),
		private: z.literal(true).optional(),
		withheld: z.literal(true).optional(),
	}),
	outcome: z.enum(["completed", "failed", "refused", "unknown"]).nullable(),
	executing: z.boolean(),
	receipt: z
		.object({
			receiptId: z.string().optional(),
			meetingId: z.string().optional(),
			revision: z.string().optional(),
			code: z.string().optional(),
			report: mailReport.optional(),
			people: z.array(personOutcome).optional(),
			import: importOutcome.optional(),
			current: z.array(z.object({ id: z.string(), label: z.string(), value: z.string().nullable() })).optional(),
			reached: z.literal(true).optional(),
			own: z.literal(true).optional(),
		})
		.nullable(),
	stale: z.enum(["message", "merge"]).nullable(),
	mailDelayed: z.literal(true).optional(),
	invitationDelivery: invitationDelivery.optional(),
	invitationShare: shareCode.optional(),
	signupCode: signupShare.optional(),
	now: z.string(),
	closed: z.literal(true).optional(),
});
export type Review = z.infer<typeof review>;

export const approveReply = z.object({ proposal: review, replayed: z.boolean() });
export const cancelReply = z.object({ proposal: review, cancelled: z.boolean() });
export const retryReply = z.object({ proposal: review, retried: z.boolean() });
export const checkReply = z.object({ proposal: review });

export type Phase =
	"pending" | "expired" | "cancelled" | "running" | "completed" | "refused" | "unconfirmed" | "withheld" | "closed";

export const approvalLeft = (review: Review) => Date.parse(review.expiresAt) - Date.parse(review.now);

export function phaseOf(review: Review, lapsed: boolean): Phase {
	if (review.outcome === "completed") return "completed";
	if (review.closed) return "closed";
	if (review.review.withheld) return "withheld";
	if (review.status === "cancelled") return "cancelled";
	if (review.status === "expired") return "expired";
	if (review.status === "pending") return lapsed ? "expired" : "pending";
	if (review.outcome === "refused") return "refused";
	if (review.outcome === "failed" || review.outcome === "unknown") return "unconfirmed";
	return "running";
}

export const retryable = (review: Review, lapsed: boolean) =>
	(review.outcome === "failed" || review.outcome === "unknown") && !lapsed;

const FIELD_LABEL: Record<string, string> = {
	prerequisites: "Waits on",
	displayName: "Name",
	pipelineStage: "Stage",
	programKind: "Kind",
	director: "Director",
	expectedLength: "Expected length",
	rhythm: "Meets",
	stages: "Stages",
	milestones: "Milestones",
	actualDate: "Launch Sunday",
	milestone: "Milestone",
	decisions: "Decisions",
	guestAnswer: "Guests not entered by name",
	wentWell: "What went well",
	toChange: "What to change",
	operations: "Operations",
	followUpPlan: "Follow-up plan",
	supportNeeded: "Support needed",
	summary: "Summary",
	addedMilestones: "Milestones added",
	changedMilestones: "Milestones changed",
	removedMilestones: "Milestones removed",
	milestoneOrder: "Milestone order",
	leaderTarget: "Leaders",
	plantTarget: "Churches",
	targetYear: "By the year",
	rationale: "Why this goal",
	countingFrom: "Counting from",
	goalCounts: "Counts",
	renamedStages: "Renamed",
	addedStages: "Added",
	removedStages: "Removed",
	stageOrder: "Order",
	program: "Program",
	cohort: "Cohort",
	startedOn: "Start",
	expectedEndOn: "Expected end",
	programStage: "Program stage",
	nextMeeting: "Next meeting",
	programVersion: "Version",
	milestoneProgress: "Progress",
	networkIntelligence: "Run",
	reportingPlace: "Place",
	reportingRegion: "Region",
	firstName: "First name",
	lastName: "Last name",
	email: "Email",
	phone: "Phone",
	street: "Street",
	city: "City",
	stateProvince: "State or province",
	postalCode: "Postal code",
	country: "Country",
	source: "Source",
	sourceDetails: "Source details",
	summaryNotes: "Notes",
	birthDate: "Birth date",
	stage: "Stage",
	adultClassification: "Age group",
	columnPlace: "Place in column",
	guestsNamed: "Guests named",
	launchTeamGoal: "Launch-team goal",
	reason: "Reason",
	photo: "Photo",
	state: "Status",
	occurredOn: "Date",
	...CRITERION_LABEL,
	result: "Result",
	nextSteps: "Next steps",
	...LENS_LABEL,
	total: "Total",
	kind: "Commitment",
	witness: "Witness",
	cardNotes: "Notes",
	document: "Signed document",
	commitment: "Commitment",
	effectiveOn: "From",
	cardVoided: "Voided",
	keeps: "Stays",
	mergesIn: "Merges in",
	moves: "Moves over",
	keptDetails: "Kept as is",
	staysWithMergedRecord: "Stays behind",
	attendanceChanges: "Attendance",
	openTasks: "Open tasks",
	openKitItems: "Kit items",
	comesBack: "Comes back",
	movesBack: "Moves back",
	detailsGoBack: "Details back",
	attendanceGoesBack: "Attendance back",
	staysWithKept: "Stays",
	bookmarked: "Bookmark",
	addedText: "Added text",
	articleText: "Text",
	organizationVersion: "Your version",
	feedback: "Your feedback",
	household: "Household",
	householdRole: "Role",
	householdAddress: "Address",
	address: "Address",
	name: "Name",
	tag: "Tag",
	createTag: "New tag",
	color: "Color",
	taggedPeople: "People with it",
	skill: "Skill",
	category: "Category",
	proficiency: "Level",
	notes: "Skill notes",
	note: "Note",
	status: "Status",
	title: "Title",
	priority: "Priority",
	due: "Due",
	owners: "Owners",
	recurrence: "Repeats",
	relatedTo: "Related to",
	nextOccurrence: "Next occurrence",
	outcome: "Outcome",
	occurredAt: "When",
	channel: "How",
	contactNote: "Note",
	followUp: "Follow-up",
	description: "Description",
	archived: "Archived",
	leadership: "Leadership role",
	timeCommitment: "Time commitment",
	desiredSkills: "Desired skills",
	responsibilityKey: "Playbook responsibility",
	retired: "Retired",
	filledBy: "Filled by",
	member: "Member",
	leader: "Leader",
	ministries: "Ministries",
	roles: "Roles",
	date: "Date",
	time: "Time",
	subtype: "Kind",
	offer: "Offer",
	responsibilities: "Responsibilities",
	responsibility: "Responsibility",
	text: "Text",
	done: "Done",
	required: "Required",
	requiredPeople: "Required people",
	person: "Person",
	completedOn: "Completed on",
	completedAgainOn: "Completed again on",
	completion: "Completion",
	phase: "Phase",
	direction: "Direction",
	openCriteria: "Not met yet",
	signal: "Signal",
	value: "Answer",
	asOf: "True as of",
	detail: "In your words",
	reference: "Written down in",
	type: "Type",
	when: "When",
	venue: "Venue",
	held: "Held",
	voided: "Counts",
	meetingNotes: "Notes",
	kitNote: "Note",
	evaluationNotes: "Notes",
	venueNotes: "Notes",
	removed: "Meetings",
	team: "Ministry",
	guests: "Guests",
	agenda: "Agenda",
	kit: "Vision kit",
	guest: "Guest",
	rsvp: "RSVP",
	invitedBy: "Invited by",
	yourRsvp: "Your RSVP",
	newPerson: "New person",
	attendance: "Attendance",
	possibleDuplicates: "Possible duplicates",
	card: "Response card",
	cardNote: "Card note",
	add: "Adds",
	remove: "Removes",
	attended: "Attended",
	noLongerAttended: "No longer attended",
	finalized: "Finalize",
	item: "Kit item",
	checked: "Checked",
	bringer: "Who brings it",
	average: "Average",
	attendanceScore: "Attendance",
	locationScore: "Location",
	logisticsScore: "Logistics",
	agendaScore: "Agenda",
	vibeScore: "Vibe",
	messageScore: "Message",
	closeScore: "Close",
	nextStepsScore: "Next steps",
	capacity: "Capacity",
	costDescription: "Cost",
	active: "Status",
	contactEmail: "Contact email",
	contactPhone: "Contact phone",
	statementOfFaith: "Statement of faith",
	invitation: "Invitation",
	role: "Role",
	access: "Access",
	timeZone: "Time zone",
	digestSchedule: "Church digest",
	connection: "Connection",
	codeUses: "Uses",
	codeDays: "Lasts",
	signupCode: "Sign-up code",
	recipientEmail: "Sent to",
	accountName: "Account name",
	accountPhoto: "Photo",
	warningDays: "Warning after (days)",
	alertDays: "Alert after (days)",
	account: "Your login",
	church: "Church",
	whereYouAre: "Where you are",
	launchDate: "Launch date",
	lead: "Lead",
	setup: "Setup",
	discovery: "Discovery",
	assessment: "Assessment",
	rating: "Your rating",
	comment: "Your comment",
	yourRole: "Your role",
	page: "Page",
	...SHARING_CATEGORY_LABEL,
	template: "Template",
	templateVersion: "Version",
	notice: "Notice",
	format: "Format",
	version: "Version",
	list: "Leaves",
	documentType: "Type",
	file: "File",
};
const KIND_LABEL: Record<string, string> = { core_group: "Core group", launch_team: "Launch team" };
const COMMITMENT_LABEL: Record<string, string> = { active: "Active", withdrawn: "Withdrawn", unknown: "Not recorded" };
function judgmentText(value: object): string | null {
	const v = value as { rating?: unknown; score?: unknown; notes?: unknown };
	const head =
		typeof v.score === "number"
			? `${v.score} of 5`
			: typeof v.rating === "string"
				? (RATING_LABEL[v.rating as Rating] ?? v.rating)
				: null;
	if (!head) return null;
	return typeof v.notes === "string" && v.notes ? `${head} · ${v.notes}` : head;
}
const MEETINGS_LABEL: Record<string, string> = { tasks: "Tasks it creates" };
const LAUNCH_LABEL: Record<string, string> = { guest: "Launch Sunday guest" };
export const fieldLabel = (field: string, operation?: string) =>
	field.startsWith("presence:")
		? field.slice("presence:".length)
		: ((operation?.startsWith("meetings.")
				? MEETINGS_LABEL[field]
				: operation?.startsWith("launch.")
					? LAUNCH_LABEL[field]
					: undefined) ??
			FIELD_LABEL[field] ??
			MERGE_FIELD_LABEL[field as MergeField] ??
			field);

const TEAM_STATE: Record<string, string> = { forming: "Forming", active: "Active", paused: "Paused" };
const DATE_FIELDS = new Set([
	"birthDate",
	"date",
	"completedOn",
	"completedAgainOn",
	"occurredOn",
	"effectiveOn",
	"asOf",
]);

const CAPITALIZED = new Set(["householdRole", "category", "proficiency", "color"]);
const CLASSIFICATION_LABEL: Record<string, string> = { adult: "Adult", child: "Child", unknown: "Not recorded" };

const TASK_STATUS: Record<string, string> = {
	not_started: "Not started",
	in_progress: "In progress",
	blocked: "Blocked",
	complete: "Complete",
	no_longer_needed: "No longer needed",
	deleted: "Deleted",
	added: "Added",
	removed: "Removed",
};
const OUTCOME: Record<string, string> = {
	contacted: "Contacted (a conversation happened)",
	attempted_no_contact: "Attempted, no conversation",
	administrative_completion: "Administrative completion",
	no_longer_needed: "No longer needed",
	withdrawn: "Withdrawn",
};
const CHANNEL: Record<string, string> = CHANNEL_LABEL;
const PRIORITY: Record<string, string> = PRIORITY_LABEL;
const CATEGORY: Record<string, string> = CATEGORY_LABEL;
const FREQUENCY: Record<string, string> = {
	daily: "Daily",
	weekly: "Weekly",
	biweekly: "Every two weeks",
	monthly: "Monthly",
	quarterly: "Quarterly",
	yearly: "Yearly",
};
const NONE: Record<string, string> = { owners: "Needs owner", due: "No due date", recurrence: "Doesn't repeat" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function clockText(localDate: string, localTime: string, zone?: string): string {
	if (zone?.includes("/")) return localChurchClock(localDate, localTime, zone);
	const clock = new Date(`2000-01-01T${localTime}:00Z`).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
		timeZone: "UTC",
	});
	return zone ? `${clock} ${zone}` : clock;
}
const FINISHED = /^(.*\d{1,2}:\d{2}\s[AP]M) (?:\((\S+\/\S+)\)|([A-Z]+))$/;
const SEASONS = ["2026-01-01T00:00:00Z", "2026-07-01T00:00:00Z"];
export function zonedText(value: string, churchZone?: string): string {
	const [, clock, named, short] = FINISHED.exec(value) ?? [];
	if (named) return `${clock} ${zoneAbbr(named, new Date(value.replace(/, \d{1,2}:.*$/, "")))}`;
	const season = churchZone && short ? SEASONS.find((at) => zoneAbbr(churchZone, at, "specific") === short) : undefined;
	return churchZone && season ? `${clock} ${zoneAbbr(churchZone, season)}` : value;
}

function localWhen(value: string): string {
	const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}):(\d{2}))?(?: (\S+))?$/.exec(value);
	if (!m) return value;
	const at = new Date(`${m[1]}T${m[2] ?? "00"}:${m[3] ?? "00"}:00Z`);
	if (Number.isNaN(at.getTime())) return value;
	const date = at.toLocaleDateString("en-US", {
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
	if (!m[2]) return date;
	return `${date}, ${clockText(m[1] ?? "", `${m[2]}:${m[3]}`, m[4])}`;
}
function repeats(value: string) {
	if (value === "stopped") return "Stops repeating";
	const all = value.split(", ");
	const zone = all.find((p) => p.includes("/"));
	const [rule = "", ...rest] = all.filter((p) => p !== zone);
	const [frequency = "", ...tail] = rule.split(" ");
	const head = [FREQUENCY[frequency] ?? frequency, ...tail].join(" ");
	const text = [head, ...rest.map((p) => p.replace(/^until (\S+)$/, (_, d: string) => `until ${localWhen(d)}`))].join(
		", ",
	);
	return zone ? `${text} (${zone})` : text;
}

const DIRECTION_TEXT: Record<string, string> = {
	forward: "Forward, to the next phase",
	skip_forward: "Forward, skipping a phase",
	backward: "Backward, to an earlier phase",
};
const ANSWER_TEXT: Record<string, string> = { yes: "Yes", not_yet: "Not yet", retracted: "Retracted" };
const named = (value: unknown, name: "name" | "label") =>
	value && typeof value === "object" && name in value ? String((value as Record<string, unknown>)[name]) : null;

const FINISHED_FIELDS = new Set(["when", "held", "nextMeeting"]);
export function valueText(field: string, value: unknown, churchZone?: string): string | null {
	if (value === null || value === undefined || value === "") return NONE[field] ?? null;
	if (field === "phase") return named(value, "name");
	if (field === "signal") return named(value, "label");
	if (field === "direction") return DIRECTION_TEXT[String(value)] ?? String(value);
	if (field === "value") return ANSWER_TEXT[String(value)] ?? String(value);
	if (field === "asOf" && value === "today") return "Today, when you approve";
	if (Array.isArray(value)) return value.length ? value.map(String).join("\n") : null;
	if (field === "photo") return `Photo ${photoRef(value)}`;
	if (typeof value === "boolean" && SHARED.has(field)) return value ? "Shared" : "Not shared";
	const word = WORDS[field]?.[String(value)];
	if (word) return word;
	if (field === "codeUses") return counted(Number(value), "account");
	if (field === "codeDays") return counted(Number(value), "day");
	if (field === "timeZone") return zoneText(String(value));
	if (field === "stage") return STAGE_LABEL[value as StageValue] ?? String(value);
	if (field === "source") return SOURCE_LABEL[value as SourceValue] ?? String(value);
	if (field === "adultClassification") return CLASSIFICATION_LABEL[String(value)] ?? String(value);
	if (field === "state")
		return value === "live"
			? "Current"
			: value === "retired"
				? "Removed"
				: (TEAM_STATE[String(value)] ?? String(value));
	if (field === "bookmarked") return value === true ? "Bookmarked" : "Not bookmarked";
	if (field === "feedback")
		return value === "helpful" ? "Helpful" : value === "unhelpful" ? "Not helpful" : String(value);
	if (typeof value === "boolean") return value ? "Yes" : "No";
	if (Array.isArray(value)) return value.map(String).join(", ");
	if (field === "category" && String(value) in CATEGORY) return CATEGORY[String(value)] ?? String(value);
	if (CAPITALIZED.has(field) && typeof value === "string") return value.charAt(0).toUpperCase() + value.slice(1);
	if (DATE_FIELDS.has(field) && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
		return dayText(value, { locale: "viewer" });
	if (field === "status" || field === "followUp") return TASK_STATUS[String(value)] ?? String(value);
	if (field === "outcome") return OUTCOME[String(value)] ?? String(value);
	if (field === "channel") return CHANNEL[String(value)] ?? String(value);
	if (field === "priority") return PRIORITY[String(value)] ?? String(value);
	if ((field === "due" || field === "occurredAt") && typeof value === "string") return localWhen(value);
	if (FINISHED_FIELDS.has(field) && typeof value === "string") return zonedText(value, churchZone);
	if (field === "recurrence" && typeof value === "string") return repeats(value);
	if (field === "relatedTo" && typeof value === "string" && UUID.test(value)) return "A linked record";
	if (field === "result") return RESULT_LABEL[value as InterviewResult] ?? String(value);
	if (field === "kind") return KIND_LABEL[String(value)] ?? String(value);
	if (field === "commitment") return COMMITMENT_LABEL[String(value)] ?? String(value);
	if (typeof value === "object") return judgmentText(value) ?? JSON.stringify(value);
	return String(value);
}

const SHARED = new Set<string>(SHARING_CATEGORIES);
const WORDS: Record<string, Record<string, string>> = {
	role: ROLE_LABEL,
	access: { ...ROLE_LABEL, removed: "Removed" },
	invitation: {
		pending: "Waiting",
		sent_again: "Sent again",
		new_link: "New link",
		same_link: "Same code and link",
		revoked: "Revoked",
		declined: "Declined",
	},
	signupCode: { open: "Open", revoked: "Revoked" },
	accountPhoto: { shown: "Your photo", none: "None, your initials show" },
	connection: {
		connected: "Connected",
		ended: "Ended",
		requested_church: "Sending church",
		requested_network: "Network",
		"sending church": "Asked to be your sending church",
		network: "Asked to connect as your network",
	},
	account: { active: "Active", deletion_requested: "Deletion requested" },
};
const zoneText = (zone: string) => (ZONE_NAME[zone] ? `${ZONE_NAME[zone]} (${zone})` : zone);

export const isSettings = (operation: Operation): operation is SettingsOperation =>
	/^(seats|plant|church|privacy|settings|associations|account|organizations|onboarding|discovery)\./.test(operation) ||
	operation === "identity.answerLeadOnboarding";
export function settingsLink(
	operation: SettingsOperation,
	target: Review["review"]["target"] = null,
): { href: string; label: string } {
	if (operation.startsWith("seats.")) return { href: "/settings/seats", label: "Open Seats" };
	if (
		/^(plant|church)\./.test(operation) ||
		operation === "organizations.correctReportingLocation" ||
		target?.kind === "church"
	)
		return { href: "/settings/church", label: "Open Church settings" };
	if (operation.startsWith("account.") || operation === "settings.saveSection")
		return { href: "/settings/account", label: "Open your account" };
	if (operation === "onboarding.createPlant" || operation === "discovery.convertToPlant")
		return { href: START_CHURCH, label: "Open setup" };
	if (/^(onboarding|discovery)\./.test(operation) || operation === "identity.answerLeadOnboarding")
		return { href: "/onboarding", label: "Open setup" };
	if (operation.startsWith("organizations."))
		return { href: "/settings/organization", label: "Open Organization profile" };
	return { href: "/settings/sharing", label: operation.endsWith("Code") ? "Open Sharing and privacy" : "Open Sharing" };
}

export const isPhoto = (operation: Operation) =>
	operation === "people.setPersonPhoto" || operation === "account.finalizeAvatar";
export const savedPhotoSrc = (target: { kind: string; id: string }, version: string) =>
	target.kind === "account" ? accountAvatarPath(target.id, version) : personPhotoPath(target.id, version);

const ITEM_FIELD: Partial<Record<Operation, string>> = {
	"tasks.bulkComplete": "status",
	"tasks.bulkReschedule": "due",
	"tasks.createSubtask": "status",
	"tasks.setSubtaskCompletion": "status",
	"tasks.removeSubtask": "status",
	"tasks.assignFollowUp": "owners",
	"tasks.importTemplate": "due",
	"tasks.executeHandoff": "owners",
	"tasks.answerUpNext": "step",
	"tasks.addSteps": "step",
};
export const itemField = (operation: Operation) => ITEM_FIELD[operation] ?? null;
const CREATES = new Set<Operation>([
	"people.createPerson",
	"tasks.create",
	"tasks.createFollowUp",
	"followups.recordOutcome",
]);
const NO_BEFORE = new Set(["reason", "contactNote", "nextOccurrence"]);
export const showsBefore = (review: Pick<Review, "operation">, change: Change) =>
	!afterOnly(review, change.field) &&
	!NO_BEFORE.has(change.field) &&
	!(
		(isMeetings(review.operation) ||
			isLaunch(review.operation) ||
			isPipeline(review.operation) ||
			isNetwork(review.operation)) &&
		(change.before === null || change.before === undefined)
	) &&
	!(
		(isDocument(review.operation) || review.operation === "communication.correctContactLog") &&
		change.before === null
	) &&
	!(
		isIntelligence(review.operation) &&
		(change.before === null || JSON.stringify(change.before) === JSON.stringify(change.after))
	) &&
	(change.before !== null && change.before !== undefined
		? true
		: !CREATES.has(review.operation) && !itemField(review.operation));

export const isTasks = (operation: Operation) => operation.startsWith("tasks.") || operation.startsWith("followups.");

export function invitationName(review: Review): string {
	const meeting = review.review.changes.find((c) => c.field === "meeting")?.after as { title?: unknown } | undefined;
	return typeof meeting?.title === "string" ? meeting.title : (review.review.target?.label ?? "Meeting invitation");
}

export function subjectName(review: Review): string {
	const { target, changes } = review.review;
	if (target) return target.label;
	if (review.operation === "tasks.create") return String(changes.find((c) => c.field === "title")?.after ?? "New task");
	if (review.operation === "documents.importTextOrWord" || review.operation === "documents.saveNative")
		return String(changes.find((c) => c.field === "title")?.after ?? "New document");
	const n = changes.length;
	if (review.operation === "tasks.assignFollowUp") return counted(n, "follow-up");
	return counted(n, "task");
}

export function delayedText(review: Review): string | null {
	if (!review.mailDelayed || review.outcome !== "completed") return null;
	const who = review.review.target?.label;
	switch (review.operation) {
		case "seats.invite":
			return `The invitation to ${String(review.review.changes.find((c) => c.field === "invitation")?.after ?? who)} is saved, but its email is delayed. You do not need to send it again unless it expires.`;
		case "seats.resendInvitation":
			return `The invitation to ${who} is saved, but its email is delayed. Its code and link stay the same. You do not need to resend it unless it expires.`;
		case "associations.resendInvitation":
			return `The invitation to ${who} is saved with a new link, but its email is delayed. The old link no longer works. You do not need to resend it unless it expires.`;
		case "associations.invite":
			return `The invitation to ${who} is saved, but its email is delayed. They have 30 days to accept. You do not need to send it again unless it expires.`;
		default:
			return null;
	}
}

const delivered = (review: Review): InvitationDelivery | null =>
	review.outcome === "completed" && !review.mailDelayed ? (review.invitationDelivery ?? null) : null;

const RESEND_ON_SEATS = "You can resend it from Seats and invitations.";
export function invitationEmail(review: Review, zone: string) {
	const delivery = delivered(review);
	if (!delivery) return null;
	const view = deliveryView(delivery, zone);
	if (delivery.state === "delayed")
		return {
			...view,
			state: delivery.state,
			detail: `The email has not gone out after 10 minutes. ${RESEND_ON_SEATS}`,
		};
	if (delivery.state === "not_sent")
		return { ...view, state: delivery.state, detail: `${view.detail} ${RESEND_ON_SEATS}` };
	return { ...view, state: delivery.state };
}

export function invitationShare(review: Review) {
	const share = review.outcome === "completed" ? review.invitationShare : undefined;
	if (!share) return null;
	const state = delivered(review)?.state;
	const unsent = review.mailDelayed || state === "delayed" || state === "not_sent";
	return {
		...share,
		lead: unsent
			? "Share the code or link with them instead. Either one works until the invitation expires."
			: "They can also join with this code or link.",
	};
}

const CODE_GONE =
	"This code no longer works, or you can't see it now. Sharing and privacy lists your organization's sign-up codes.";
export function signupCodeShown(review: Review, completed: boolean) {
	const code = review.signupCode;
	if (review.operation === "associations.createCode" && completed)
		return code ? { share: code, text: `${signupCodeUse(code)} · ${signupCodeEnds(code)}` } : { text: CODE_GONE };
	if (review.operation !== "associations.revokeCode" || !code) return null;
	return { code: code.code, text: `Made ${signupCodeMade(code)} · ${signupCodeUse(code)}` };
}

export const emailUndecided = (review: Review) => {
	const delivery = delivered(review);
	return !!delivery && deliveryUndecided(delivery);
};

const EMAIL_SAID: Record<InvitationDelivery["state"], string> = {
	sending: "Its email is sending.",
	sent: "Its email was sent.",
	delayed: `Its email is delayed and not sent. ${RESEND_ON_SEATS}`,
	not_sent: `Its email was not sent. ${RESEND_ON_SEATS}`,
};
function invitationSaved(review: Review): string | null {
	const delivery = delivered(review);
	if (!delivery) return null;
	const head =
		review.operation === "seats.invite"
			? `Saved. The invitation to ${String(review.review.changes.find((c) => c.field === "invitation")?.after ?? "them")} is created.`
			: `Saved. The invitation to ${review.review.target?.label ?? "them"} keeps its code and link.`;
	return `${head} ${EMAIL_SAID[delivery.state]}`;
}

const DELAYED_VALUE: Record<string, string> = {
	"sending church": "requested_church",
	network: "requested_network",
};
const delayedChange = (c: Change): Change => ({
	...c,
	field: c.field === "recipientEmail" ? "email" : c.field,
	after: c.field === "invitation" || c.field === "connection" ? (DELAYED_VALUE[String(c.after)] ?? c.after) : c.after,
});

export type DraftRow = {
	field: string;
	prepared: unknown;
	saved: unknown;
	draft: unknown;
	changed: boolean;
	already: boolean;
};
const HANDED_BACK = "openTasksNeedingOwner";
export function draftRows(review: Review): DraftRow[] | null {
	const { earlier, changes } = review.review;
	if (!earlier) return null;
	const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
	const fields = [...new Set([...earlier, ...changes].map((c) => c.field))].filter(
		(field) => field !== HANDED_BACK || changes.some((c) => c.field === HANDED_BACK),
	);
	return fields.map((field) => {
		const was = earlier.find((c) => c.field === field);
		const now = changes.find((c) => c.field === field);
		const saved = now ? now.before : was?.after;
		const draft = now ? now.after : was?.after;
		return {
			field,
			prepared: was ? was.before : undefined,
			saved,
			draft,
			changed: was ? !same(was.before, saved) : true,
			already: same(saved, draft),
		};
	});
}

export const shownNotes = (review: Review): string[] =>
	delivered(review) ||
	(delayedText(review) !== null &&
		(review.operation.startsWith("seats.") || review.operation === "associations.resendInvitation"))
		? []
		: (review.review.notes ?? []);

export function savedText(review: Review): string {
	const delayed = delayedText(review) ?? invitationSaved(review);
	if (delayed !== null) return delayed;
	const who = review.review.target?.label;
	if (isWikiEditor(review.operation)) return WIKI_EDITOR_SAVED[review.operation](who ?? "the article");
	const own = OWN_SAVED[review.operation];
	if (own) return `Saved. ${own(who ?? "This person", review.review.changes)}`;
	if (review.operation === "documents.generate") return `Saved. The ${who ?? "template"} file is made.`;
	if (review.operation === "documents.createMineFromTemplate")
		return `Saved. ${who ?? "The new document"} is in your Documents.`;
	if (review.operation === "people.restorePerson") return `Saved. ${who ?? "This person"} is back in People.`;
	if (review.operation === "launch.saveDebriefDraft" || review.operation === "launch.saveDebriefSummaryDraft")
		return "Saved as a draft. Nothing is submitted, published or shared.";
	if (!isTasks(review.operation)) return who ? `Saved. ${who} is updated.` : "Saved.";
	const name = subjectName(review);
	const status = review.review.changes.find((c) => c.field === "status")?.after;
	switch (review.operation) {
		case "tasks.create":
			return `Saved. ${name} is in Tasks.`;
		case "tasks.complete":
		case "tasks.completeOccurrence":
			return `Saved. ${name} is complete.`;
		case "tasks.reopen":
		case "tasks.reopenObligation":
			return `Saved. ${name} is open again.`;
		case "tasks.waive":
			return `Saved. ${name} is closed as no longer needed.`;
		case "tasks.changeStatus":
			return `Saved. ${name} is now ${(valueText("status", status) ?? "updated").toLowerCase()}.`;
		case "tasks.delete":
			return `Saved. ${name} is deleted.`;
		case "tasks.bulkComplete":
			return `Saved. ${name} ${countWord(review.review.changes.length, "is", "are")} complete.`;
		case "tasks.bulkReschedule":
			return `Saved. ${name} ${countWord(review.review.changes.length, "has", "have")} a new due date.`;
		case "tasks.createSubtask":
		case "tasks.setSubtaskCompletion":
		case "tasks.removeSubtask":
			return `Saved. The checklist of ${name} is updated.`;
		case "tasks.configureRecurrence":
			return `Saved. The schedule of ${name} is updated.`;
		case "tasks.createFollowUp":
			return `Saved. ${name} has a new follow-up.`;
		case "tasks.assignFollowUp":
			return "Saved. The follow-up owners are updated.";
		case "tasks.importTemplate":
			return `Saved. The ${name} tasks are in Tasks.`;
		case "tasks.executeHandoff":
			return "Saved. The follow-ups have their new owner.";
		case "tasks.replacePrerequisites":
			return `Saved. What ${name} waits on is updated.`;
		case "followups.recordOutcome":
			return `Saved. The contact with ${name} is logged.`;
		case "followups.correctOutcome":
		case "communication.correctContactLog":
			return `Saved. The contact log of ${name} is corrected.`;
		default:
			return `Saved. ${name} is updated.`;
	}
}

const OWN_SAVED: Partial<Record<Operation, (who: string, changes: readonly Change[]) => string>> = {
	"pipeline.saveGoal": () => "The sending goal is on your Pipeline page.",
	"pipeline.saveStages": () => "The pipeline stages are updated. No person moved.",
	"development.enroll": (who) => `${who} is enrolled.`,
	"development.updateEnrollment": (who, changes) => {
		const ended = changes.find((c) => c.field === "status")?.after;
		return ended ? `${who}'s enrollment has ended as ${String(ended)}.` : `${who}'s enrollment is updated.`;
	},
	"development.applyVersion": (who) => `${who} is on the current version.`,
	"development.confirmMilestone": (who) => `${who}'s milestone is confirmed.`,
	"development.completeMilestone": (who) => `${who}'s milestone is recorded as finished.`,
	"organizationIntelligence.requestRefresh": () => "Network Intelligence has a new run.",
	"organizationIntelligence.submitFeedback": () => "Your rating is updated.",
	"associations.createCode": (who) => `${who} has a new sign-up code.`,
	"associations.revokeCode": () => "The code and its link no longer work.",
	"organizations.correctReportingLocation": () => "The reporting place and Region are updated.",
};

const WIKI_EDITOR_SAVED: Record<WikiEditorOperation, (title: string) => string> = {
	"wiki.organizationArticles.add": (t) =>
		`Saved. Your draft of ${t} is in your Wiki editor. Churches keep seeing the Wiki's version.`,
	"wiki.organizationArticles.edit": (t) => `Saved. Your draft of ${t} is updated.`,
	"wiki.organizationArticles.publish": (t) => `Published. Churches that share your Wiki now see your version of ${t}.`,
	"wiki.organizationArticles.hide": (t) =>
		`Hidden. Churches no longer see your version of ${t}, and can open the Wiki's standard version instead.`,
};

export function openAfter(review: Review): { href: string; label: string } | null {
	const who = review.review.target;
	if (isInvitation(review.operation) && review.receipt?.meetingId)
		return { href: `/meetings/${review.receipt.meetingId}`, label: "Open the meeting" };
	if (review.review.withheld || isMail(review.operation)) return null;
	if (isWikiEditor(review.operation)) return who?.href ? { href: who.href, label: "Open the Wiki editor" } : null;
	if (!isTasks(review.operation))
		return (who?.kind === "person" || who?.kind === "retired_person") && review.operation !== "people.deletePerson"
			? { href: targetHref(who), label: `Open ${who.label}` }
			: null;
	if (who?.kind === "person") return { href: `/people/${who.id}`, label: `Open ${who.label}` };
	if (review.operation === "tasks.delete") return { href: "/tasks", label: "Open Tasks" };
	if (review.operation === "tasks.executeHandoff") return { href: "/tasks/follow-ups", label: "Open Follow-ups" };
	return who?.kind === "task"
		? { href: `/tasks?task=${who.id}`, label: "Open task" }
		: { href: "/tasks", label: "Open Tasks" };
}

export function screenFor(review: Review): { href: string; label: string } | null {
	if (review.review.withheld) return null;
	const who = review.review.target;
	if (isInvitation(review.operation) && !review.receipt?.meetingId)
		return { href: "/meetings", label: "Open Meetings" };
	if (isMeetings(review.operation))
		return who?.kind === "meeting"
			? { href: `/meetings/${who.id}`, label: "Open the meeting" }
			: { href: "/meetings", label: "Open Meetings" };
	if (review.operation === "people.executeBulkImport") return { href: "/people/import", label: "Open Import" };
	if (review.operation.startsWith("teams.")) return { href: "/ministries", label: "Open Ministries" };
	if (isMail(review.operation)) return { href: "/communication", label: "Open Messages" };
	if (review.operation.startsWith("notifications.mark")) return { href: "/notifications", label: "Open notifications" };
	if (isPipeline(review.operation)) return pipelineLink(review);
	if (isNetwork(review.operation)) return { href: "/network/intelligence", label: "Open Network Intelligence" };
	return (
		openAfter(review) ??
		(review.operation.startsWith("people.") ? { href: "/people", label: "Open People" } : areaScreen(review))
	);
}

function areaScreen({ operation, review }: Review): { href: string; label: string } | null {
	const who = review.target;
	if (isDocument(operation))
		return who?.href
			? { href: who.href, label: `Open ${who.label}` }
			: operation === "documents.createFromTemplate"
				? { href: "/documents/church", label: "Open Church documents" }
				: { href: "/documents", label: "Open Documents" };
	if (isWiki(operation))
		return who?.href ? { href: who.href, label: `Open ${who.label}` } : { href: "/wiki", label: "Open the Wiki" };
	if (isLaunch(operation)) return { href: "/launch", label: "Open Launch" };
	if (operation.startsWith("intelligence.")) return { href: "/intelligence", label: "Open Plant Intelligence" };
	if (isNotification(operation)) return { href: "/settings/notifications", label: "Open Notifications settings" };
	if (isSettings(operation) && !operation.startsWith("seats.")) return settingsLink(operation, who);
	return null;
}

export const approvable = (review: Pick<Review, "operation">, uploadShown: boolean) =>
	!isPhoto(review.operation) || uploadShown;

export function emptyText(field: string, after: boolean) {
	if (field === "photo") return "No photo";
	if (field === "feedback") return "No vote";
	if (["household", "householdRole", "prerequisites", "goalCounts"].includes(field)) return "None";
	if (field === "nextMeeting") return "Not set";
	if (field === "reportingRegion") return "No Region set";
	if (
		after &&
		["note", "skill", "category", "proficiency", "tag", "removedMilestones", "removedStages"].includes(field)
	)
		return "Removed";
	return "Empty";
}

export const photoRef = (value: unknown) => String(value).slice(0, 8).toUpperCase();

const handedBack = (changes: readonly Change[]) => Number(changes.find((c) => c.field === HANDED_BACK)?.after ?? 0);

const newLinkUntilSent =
	(operation: string) =>
	(c: Change): Change =>
		c.field === "invitation" && c.after === "sent_again"
			? { ...c, after: operation === "seats.resendInvitation" ? "same_link" : "new_link" }
			: c;
export const shownChanges = (review: Review) => {
	const delivery = delivered(review)?.state;
	const unsent = review.review.changes.map(newLinkUntilSent(review.operation));
	const changes =
		delayedText(review) !== null || (delivery !== undefined && delivery !== "sent")
			? unsent.map(delayedChange)
			: delivery === "sent"
				? review.review.changes
				: unsent;
	return changes.filter(
		(c) =>
			c.field !== HANDED_BACK &&
			c.field !== "createTag" &&
			!(c.field === "tag" && (review.operation === "people.assignTag" || review.operation === "people.removeTag")),
	);
};

const TITLE: Record<Operation, string> = {
	"evry.prepareMeetingInvitation": "Invite people to a meeting",
	"evry.reuseRecipe": "Repeat an invitation",
	...TEAMS_TITLE,
	"communication.saveDraft": "Save an email draft",
	"communication.scheduleReviewed": "Schedule an email",
	"communication.rescheduleReviewed": "Change the send time",
	"communication.cancelScheduledReviewed": "Cancel a scheduled email",
	"communication.replaceScheduledReviewed": "Replace a scheduled email",
	"communication.sendReviewed": "Send an email",
	"communication.executeResend": "Resend an email",
	"communication.retryProvenFailed": "Retry a failed email",
	"communication.deleteDraft": "Delete an email draft",
	"communication.templates.create": "Save an email template",
	"communication.templates.fork": "Copy a system template",
	"communication.templates.update": "Change an email template",
	"communication.templates.archiveOrDelete": "Remove an email template",
	"people.createPerson": "Add a person",
	"people.updatePerson": "Update a person",
	"people.changeStatus": "Change a stage",
	"people.deletePerson": "Remove a person",
	"people.restorePerson": "Bring a person back",
	"people.recordAdultClassification": "Record adult or child",
	"people.correctAdultClassification": "Correct adult or child",
	"people.reorderPipeline": "Change the order in a column",
	"people.setPersonPhoto": "Set a photo",
	"people.removePersonPhoto": "Remove a photo",
	"tasks.create": "Create a task",
	"tasks.configureRecurrence": "Repeat a task",
	"tasks.edit": "Edit a task",
	"tasks.complete": "Complete a task",
	"tasks.completeOccurrence": "Complete this occurrence",
	"tasks.reopen": "Reopen a task",
	"tasks.changeStatus": "Change a task's status",
	"tasks.waive": "Close as no longer needed",
	"tasks.delete": "Delete a task",
	"tasks.bulkComplete": "Complete tasks",
	"tasks.bulkReschedule": "Reschedule tasks",
	"tasks.createSubtask": "Update a checklist",
	"tasks.setSubtaskCompletion": "Update a checklist",
	"tasks.removeSubtask": "Update a checklist",
	"tasks.createFollowUp": "Add a follow-up",
	"tasks.assignFollowUp": "Assign follow-ups",
	"tasks.reopenObligation": "Reopen a follow-up",
	"tasks.importTemplate": "Import a checklist",
	"tasks.executeHandoff": "Hand off follow-ups",
	"tasks.replacePrerequisites": "Set what a task waits on",
	"tasks.answerUpNext": "Answer Up next steps",
	"tasks.addSteps": "Add an article's tasks",
	"followups.recordOutcome": "Log a contact",
	"followups.correctOutcome": "Correct a contact log entry",
	"communication.correctContactLog": "Correct a contact log entry",
	"people.createInterview": "Record an interview",
	"people.createAssessment": "Record a 4 C's assessment",
	"people.createCommitment": "Record a commitment",
	"people.withdrawCommitment": "Withdraw a commitment",
	"people.reactivateCommitment": "Reactivate a commitment",
	"people.correctCommitmentLifecycle": "Correct a commitment card",
	"people.correctPersonRecord": "Correct a record",
	"people.mergePeople": "Merge two people",
	"people.unmergePeople": "Undo a merge",
	"wiki.bookmarks.set": "Bookmark an article",
	"wiki.feedback.setMine": "Rate an article",
	"wiki.organizationArticles.add": "Draft your Wiki version",
	"wiki.organizationArticles.edit": "Change your Wiki draft",
	"wiki.organizationArticles.publish": "Publish your Wiki version",
	"wiki.organizationArticles.hide": "Hide your Wiki version",
	"seats.invite": "Invite someone",
	"seats.resendInvitation": "Resend an invitation",
	"seats.revokeInvitation": "Revoke an invitation",
	"seats.changeOrdinaryRole": "Change a role",
	"seats.remove": "Remove a seat",
	"plant.updateProfile": "Update the church profile",
	"plant.setTimezone": "Change the church time zone",
	"church.digestSchedule.set": "Change the church digest schedule",
	"privacy.setSharing": "Change what you share",
	"associations.invite": "Ask to connect",
	"associations.resendInvitation": "Resend a link invitation",
	"associations.revokeInvitation": "Withdraw a link invitation",
	"associations.declineInvitation": "Decline a link invitation",
	"associations.end": "End a connection",
	"associations.createCode": "Create a sign-up code",
	"associations.revokeCode": "Revoke a sign-up code",
	"settings.saveSection": "Change a setting",
	"account.finalizeAvatar": "Change your photo",
	"account.removeAvatar": "Remove your photo",
	"account.requestDeletion": "Delete your login",
	"organizations.updateProfile": "Update the organization profile",
	"pipeline.proposeStageMove": "Move to another stage",
	"pipeline.saveGoal": "Save a sending goal",
	"pipeline.saveStages": "Change pipeline stages",
	"development.saveProgram": "Create a program",
	"development.enroll": "Enroll in a program",
	"development.updateEnrollment": "Update an enrollment",
	"development.applyVersion": "Apply the current version",
	"development.confirmMilestone": "Confirm a milestone",
	"development.completeMilestone": "Record a finished milestone",
	"organizationIntelligence.requestRefresh": "Refresh Network Intelligence",
	"organizationIntelligence.submitFeedback": "Rate a pattern",
	"organizations.correctReportingLocation": "Correct the reporting Region",
	"launch.schedule": "Set Launch Sunday",
	"launch.postpone": "Postpone the launch",
	"launch.recordOutcome": "Record Launch Sunday",
	"launch.submitDebrief": "Submit the Launch debrief",
	"launch.publishDebriefSummary": "Publish the Launch summary",
	"launch.completeMilestone": "Complete a launch milestone",
	"launch.reopenMilestone": "Reopen a launch milestone",
	"launch.addGuestAttendance": "Name a Launch Sunday guest",
	"launch.correctOutcome": "Correct Launch Sunday",
	"launch.saveDebriefDraft": "Save the Launch debrief draft",
	"launch.saveDebriefSummaryDraft": "Save the Launch summary draft",
	"launch.correctGuestAttendance": "Correct a Launch Sunday guest",
	"launch.setTeamGoal": "Change the launch-team goal",
	"intelligence.requestRefresh": "Refresh Plant Intelligence",
	"intelligence.submitFeedback": "Rate a finding",
	"development.draftNextVersion": "Draft the next version",
	"onboarding.declareJourney": "Where your church is",
	"identity.answerLeadOnboarding": "Who leads your church",
	"onboarding.complete": "Finish setup",
	"onboarding.createPlant": "Start a church",
	"discovery.create": "Start a Discovery space",
	"discovery.convertToPlant": "Turn Discovery into a church",
	"documents.createFromTemplate": "New Church Document from a template",
	"documents.createMineFromTemplate": "New document from a template",
	"documents.exportNative": "Save a file of this document",
	"documents.archive": "Archive a document",
	"documents.designateCoreValues": "Mark as your core values",
	"documents.importTextOrWord": "New document from a file",
	"documents.saveNative": "Save a document",
	"documents.generate": "Make a file from a template",
	"notifications.markSelectedRead": "Mark notifications read",
	"notifications.markAllVisibleRead": "Mark all notifications read",
	"notifications.setPreferences": "Change notification settings",
	"notifications.digestCadence.set": "Change how often your digest comes",
	"notifications.oversightDigestCadence.set": "Change how often your oversight digest comes",
	"phases.declare": "Record the starting phase",
	"phases.transition": "Move the phase",
	"signals.attest": "Record a signal",
	"signals.correct": "Correct a signal",
	"signals.reaffirm": "Reaffirm a signal",
	"people.addToHousehold": "Add to a household",
	"people.createHouseholdWithHead": "Create a household",
	"people.updateHousehold": "Update a household",
	"people.deleteHousehold": "Delete a household",
	"people.removeFromHousehold": "Take out of a household",
	"people.setHouseholdRole": "Change a household role",
	"people.propagateAddress": "Update a household's address",
	"people.createTag": "Create a tag",
	"people.updateTag": "Update a tag",
	"people.deleteTag": "Delete a tag",
	"people.assignTag": "Tag people",
	"people.removeTag": "Take a tag off people",
	"people.addSkill": "Add a skill",
	"people.updateSkill": "Update a skill",
	"people.removeSkill": "Remove a skill",
	"people.addNote": "Add a note",
	"people.editNote": "Edit a note",
	"people.deleteNote": "Delete a note",
	"people.executeBulkImport": "Import people",
	"meetings.schedule": "Schedule a meeting",
	"meetings.edit": "Change a meeting",
	"meetings.changeStatus": "Change a meeting's status",
	"meetings.delete": "Delete a meeting",
	"meetings.completePractice": "Record a practice as held",
	"meetings.correctPracticeOccurrence": "Correct a practice",
	"meetings.correctOccurrence": "Correct whether it counts",
	"meetings.replaceAgenda": "Replace the agenda",
	"meetings.populateKit": "Add the Vision kit",
	"meetings.updateKitItem": "Update a kit item",
	"meetings.inviteGuest": "Add a guest",
	"meetings.removeGuest": "Remove a guest",
	"meetings.setInviter": "Set who invited a guest",
	"meetings.correctRsvp": "Correct an RSVP",
	"meetings.saveOwnRsvp": "Save your RSVP",
	"meetings.createGuestContact": "Add a new guest",
	"meetings.createWalkInContact": "Add a walk-in",
	"meetings.recordCard": "Record a response card",
	"meetings.clearCard": "Clear a response card",
	"meetings.copyTeamRoster": "Update guests from the ministry",
	"meetings.setAttendance": "Mark attendance",
	"meetings.checkIn": "Check someone in",
	"meetings.clearAttendance": "Clear attendance",
	"meetings.captureAttendanceBatch": "Mark attendance",
	"meetings.finalizeAttendance": "Finalize attendance",
	"meetings.reconcileAttendance": "Correct attendance",
	"meetings.recordEvaluation": "Record your evaluation",
	"meetings.correctEvaluation": "Correct your evaluation",
	"meetings.addAttendeeNote": "Add an attendee note",
	"venues.create": "Save a venue",
	"venues.edit": "Change a venue",
	"venues.correct": "Correct a venue",
	"venues.archive": "Archive a venue",
	"venues.restore": "Restore a venue",
	"feedback.submit": "Send feedback",
};
export const operationTitle = (operation: Operation) => TITLE[operation];
export const reviewTitle = (review: Pick<Review, "operation" | "review">) =>
	review.operation === "development.updateEnrollment" && review.review.changes.some((c) => c.field === "status")
		? "End an enrollment"
		: operationTitle(review.operation);

const MERGE_FACTS = new Set([
	"keeps",
	"keptDetails",
	"mergesIn",
	"moves",
	"staysWithMergedRecord",
	"attendanceChanges",
	"openTasks",
	"openKitItems",
	"comesBack",
	"movesBack",
	"detailsGoBack",
	"attendanceGoesBack",
	"staysWithKept",
]);
const CLASSIFIES = new Set<Operation>(["people.recordAdultClassification", "people.correctAdultClassification"]);
export const afterOnly = (review: Pick<Review, "operation">, field: string) =>
	field === "reason" ||
	(field === "occurredOn" && CLASSIFIES.has(review.operation)) ||
	MERGE_FACTS.has(field) ||
	(ADDS.has(review.operation) && field !== "stage");
export const isIntelligence = (operation: Operation) => /^(phases|signals)\./.test(operation);
export const intelligencePage = (operation: Operation) =>
	operation.startsWith("phases.")
		? { href: "/intelligence", label: "Open the phase journey" }
		: { href: "/intelligence/attestations", label: "Open attestations" };
export const openCriteria = (review: Review) => {
	const value = review.review.changes.find((c) => c.field === "openCriteria")?.after;
	return Array.isArray(value) ? (value as { label: string; status: string; reading?: string | null }[]) : null;
};

export type MailOperation = Exclude<Extract<Operation, `communication.${string}`>, "communication.correctContactLog">;
export const isMail = (operation: Operation): operation is MailOperation =>
	operation.startsWith("communication.") && operation !== "communication.correctContactLog";
export const isInvitation = (operation: Operation): operation is InvitationOperation =>
	operation === "evry.prepareMeetingInvitation" || operation === "evry.reuseRecipe";
export const sendsMail = (operation: Operation) => isMail(operation) || isInvitation(operation);
export const INVITATION_CONSEQUENCE =
	"Approving does every step above at once: the meeting, the guests, then the email to exactly these people. Accepted is not delivered: Messages shows each delivery when the email service reports it.";
export function invitationRefusalText(code: string | undefined): string {
	switch (code) {
		case "stale_review":
		case "revision_conflict":
			return "The meeting or the people changed since the review, so nothing was added or sent. Ask Evry to review it again.";
		case "access_denied":
			return "Your seat no longer allows this, so nothing was added or sent.";
		default:
			return "Everyfield refused this invitation, so nothing was added or sent.";
	}
}
export const isWiki = (operation: Operation) => operation.startsWith("wiki.");
export const targetHref = (target: NonNullable<Review["review"]["target"]>) => target.href ?? `/people/${target.id}`;
export const isMeetings = (operation: Operation) =>
	operation.startsWith("meetings.") || operation.startsWith("venues.");
type SendTime = { at: string; zone: string };
const asTime = (value: unknown): SendTime | null =>
	value && typeof value === "object" && "at" in value && "zone" in value ? (value as SendTime) : null;
export const sendTimeOf = (review: Review, side: "before" | "after") =>
	asTime(review.review.changes.find((c) => c.field === "sendAt")?.[side]);
const part = (at: string, zone: string, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat("en-US", { ...options, timeZone: zone }).format(new Date(at));
const zoneName = (at: string, zone: string) =>
	new Intl.DateTimeFormat("en-US", { timeZoneName: "longGeneric", timeZone: zone })
		.formatToParts(new Date(at))
		.find((p) => p.type === "timeZoneName")?.value ?? zone;
const sendTime = ({ at, zone }: SendTime) => `${part(at, zone, { weekday: "short" })}, ${churchClock(at, zone)}`;
export const sendTimeShort = ({ at, zone }: SendTime) =>
	`${part(at, zone, { weekday: "short", month: "short", day: "numeric" })}, ${churchClock(at, zone)}`;
export const sendTimeFull = ({ at, zone }: SendTime) => `${sendTimeShort({ at, zone })} (${zoneName(at, zone)})`;
export const reportTime = (at: string, review: Review) => {
	const zone = sendTimeOf(review, "after")?.zone;
	return zone ? sendTime({ at, zone }) : null;
};

const GROUP_LABEL: Record<string, string> = {
	all: "Everyone",
	core_group: "Core group",
	launch_team: "Launch team",
	leaders: "Leaders",
	prospects: "Prospects",
};
type AudienceValue = {
	groups: string[];
	teamIds: string[];
	personIds: string[];
	recipients: number;
	getsIt?: number;
	leftOut?: number;
};
const audienceOf = (value: unknown): AudienceValue | null =>
	value && typeof value === "object" && "recipients" in value ? (value as AudienceValue) : null;
function audienceArgs(value: unknown) {
	const a = audienceOf(value);
	return a && { groups: a.groups, teamIds: a.teamIds, personIds: a.personIds };
}
export function audienceText(value: unknown) {
	const a = audienceOf(value);
	if (!a) return null;
	const who = [
		...a.groups.map((g) => GROUP_LABEL[g] ?? g),
		...(a.teamIds.length ? [counted(a.teamIds.length, "team")] : []),
		...(a.personIds.length ? [counted(a.personIds.length, "person", "people")] : []),
	].join(", ");
	const count =
		a.getsIt === undefined
			? `${a.recipients} with an email address`
			: `${a.getsIt} ${countWord(a.getsIt, "gets", "get")} it`;
	return [who || "Nobody chosen", count, a.leftOut ? `${a.leftOut} left out` : null].filter(Boolean).join(" · ");
}
export const LEFT_OUT_REASON: Record<string, string> = {
	no_address: "No email address",
	blocked: "Blocked after a bounce",
	unsubscribed: "Unsubscribed",
	duplicate_address: "Same address as someone who gets it",
	cannot_be_emailed: "Can't be emailed now",
	still_checking: "Result still being checked",
	opened: "Opened it",
	not_delivered: "Delivery not confirmed",
	too_soon: "Sent less than 24 hours ago",
	delivered: "Already delivered",
	sent: "Sent, delivery not confirmed yet",
	checking: "Result still being checked",
	waiting: "Still waiting to send",
	cancelled: "Cancelled",
};

export const checkable = (review: Review) =>
	review.outcome === "completed" && review.receipt?.report?.confirmation === "not_confirmed";

const MAIL_PENDING: Record<MailOperation, string> = {
	"communication.saveDraft": "Review before saving",
	"communication.scheduleReviewed": "Review before scheduling",
	"communication.rescheduleReviewed": "Review the new time",
	"communication.cancelScheduledReviewed": "Review before cancelling",
	"communication.replaceScheduledReviewed": "Review the replacement",
	"communication.sendReviewed": "Review before sending",
	"communication.executeResend": "Review the resend",
	"communication.retryProvenFailed": "Review the retry",
	"communication.deleteDraft": "Review before deleting",
	"communication.templates.create": "Review the new template",
	"communication.templates.fork": "Review the copy",
	"communication.templates.update": "Review the template change",
	"communication.templates.archiveOrDelete": "Review before removing",
};
const MAIL_REFUSED: Record<string, string> = {
	"communication.scheduleReviewed": "Can't schedule this email",
	"communication.rescheduleReviewed": "Can't move this email",
	"communication.replaceScheduledReviewed": "Can't replace this email",
	"communication.sendReviewed": "Can't send this email",
	"communication.templates.update": "Can't edit this template",
};
export const MAIL_DISMISSED: Partial<Record<Operation, string>> = {
	"communication.saveDraft": "You closed this review. Nothing was saved.",
	"communication.scheduleReviewed": "You closed this review. The draft stays saved and is not scheduled.",
	"communication.rescheduleReviewed": "You closed this review. The message still sends at its set time.",
	"communication.cancelScheduledReviewed": "You closed this review. The message still sends at its set time.",
	"communication.replaceScheduledReviewed":
		"You closed this review. The message still sends as it was, at its set time.",
	"communication.sendReviewed": "You closed this review. Nothing was sent or saved.",
	"evry.prepareMeetingInvitation": "You closed this review. Nothing was created, added or sent.",
	"evry.reuseRecipe": "You closed this review. Nothing was added or sent.",
	"communication.executeResend": "You closed this review. Nothing was resent.",
	"communication.retryProvenFailed": "You closed this review. Nothing was sent again.",
	"communication.deleteDraft": "You closed this review. The draft stays saved.",
	"communication.templates.create": "You closed this review. No template was saved.",
	"communication.templates.fork": "You closed this review. No copy was made.",
	"communication.templates.update": "You closed this review. The template stays as it was.",
	"communication.templates.archiveOrDelete": "You closed this review. The template stays as it was.",
};
const removedTitle = (review: Review) =>
	review.review.changes.find((c) => c.field === "template")?.after === "deleted"
		? "Template deleted"
		: "Template archived";
const LOCAL_ONLY = new Set<Operation>([
	"communication.saveDraft",
	"communication.deleteDraft",
	"communication.templates.create",
	"communication.templates.fork",
	"communication.templates.update",
	"communication.templates.archiveOrDelete",
]);
const MERGED_TITLE = "Someone was merged or unmerged";
const UP_NEXT_PENDING: Record<string, string> = {
	add: "Review before adding",
	later: "Review before saving for later",
	decline: "Review before setting aside",
};
export const DECLINED_UP_NEXT = "Okay, nothing changed.";
export const declinesQuietly = (operation: Operation) =>
	operation === "tasks.answerUpNext" || operation === "tasks.addSteps" || operation === "phases.transition";
function upNextHead(review: Review, phase: string): { title: string; tone: "amber" | "green" } | null {
	if (review.operation !== "tasks.answerUpNext" && review.operation !== "tasks.addSteps") return null;
	const answer = review.operation === "tasks.addSteps" ? "add" : String(review.review.changes[0]?.after);
	if (phase === "pending" && !review.review.refusal && !review.stale)
		return { title: UP_NEXT_PENDING[answer] ?? "Review before saving", tone: "amber" };
	if (phase !== "completed") return null;
	const n = Number(review.receipt?.revision ?? review.review.changes.length);
	return {
		title:
			answer === "later"
				? `Saved ${n} for later.`
				: answer === "decline"
					? `Set aside ${n}.`
					: `Added ${counted(n, "task")}.`,
		tone: "green",
	};
}
export function mailHead(
	review: Review,
	phase: string,
): { title: string; tone: "amber" | "green" | "magenta" | "gray" } | null {
	const upNext = upNextHead(review, phase);
	if (upNext) return upNext;
	if (isInvitation(review.operation)) {
		if (phase === "pending")
			return {
				title: review.review.refusal
					? "Can't prepare this invitation"
					: review.stale === "merge"
						? MERGED_TITLE
						: "Review every step before approving",
				tone: "amber",
			};
		if (phase === "completed" && review.receipt?.report?.confirmation === "confirmed")
			return { title: "Guests added and invitation sent", tone: "green" };
	}
	if (!sendsMail(review.operation)) return null;
	if (phase === "pending" && isMail(review.operation))
		return {
			title:
				review.stale === "merge" && !review.review.refusal
					? MERGED_TITLE
					: review.stale
						? "Message changed"
						: review.review.refusal
							? (MAIL_REFUSED[review.operation] ?? "Can't do this")
							: MAIL_PENDING[review.operation],
			tone: "amber",
		};
	if (phase === "running")
		return {
			title: !LOCAL_ONLY.has(review.operation)
				? "Working with the email service…"
				: review.operation === "communication.deleteDraft" ||
					  review.operation === "communication.templates.archiveOrDelete"
					? "Removing…"
					: "Saving…",
			tone: "amber",
		};
	if (phase === "refused") return { title: "Refused", tone: "magenta" };
	if (phase === "cancelled") return { title: "Review closed", tone: "gray" };
	if (phase !== "completed") return null;
	const report = review.receipt?.report;
	if (!report)
		return {
			title:
				review.operation === "communication.deleteDraft"
					? "Draft deleted"
					: review.operation === "communication.templates.archiveOrDelete"
						? removedTitle(review)
						: review.operation.startsWith("communication.templates.")
							? "Template saved"
							: "Saved",
			tone: "green",
		};
	switch (report.kind) {
		case "schedule":
			if (report.confirmation === "confirmed")
				return { title: `Scheduled for ${reportTime(report.scheduledAt, review)}`, tone: "green" };
			return report.confirmation === "refused"
				? { title: "Not scheduled", tone: "magenta" }
				: { title: "Schedule not confirmed", tone: "amber" };
		case "reschedule":
			if (report.confirmation === "confirmed")
				return { title: `Moved to ${reportTime(report.scheduledAt, review)}`, tone: "green" };
			if (report.confirmation === "not_confirmed") return { title: "Time change not confirmed", tone: "amber" };
			return report.sent
				? { title: "Not moved: already sent", tone: "magenta" }
				: { title: "Nothing to move", tone: "gray" };
		case "cancel":
			if (report.confirmation === "not_confirmed") return { title: "Cancel not confirmed", tone: "amber" };
			if (report.cancelled) return { title: report.sent ? "Cancelled, some already sent" : "Cancelled", tone: "green" };
			return report.sent
				? { title: "Not cancelled: already sent", tone: "magenta" }
				: { title: "Nothing to cancel", tone: "gray" };
		case "replace":
			return report.confirmation === "confirmed"
				? { title: `Replacement scheduled for ${reportTime(report.scheduledAt, review)}`, tone: "green" }
				: { title: "Replacement not confirmed", tone: "amber" };
		case "send":
			if (report.confirmation === "confirmed") return { title: "Sent", tone: "green" };
			return report.confirmation === "not_confirmed"
				? { title: "Send not confirmed", tone: "amber" }
				: { title: "Not sent", tone: "magenta" };
		case "replace_stopped":
			return report.confirmation === "not_confirmed"
				? { title: "Not replaced: cancel not confirmed", tone: "amber" }
				: { title: "Not replaced", tone: "magenta" };
	}
}

export const RECIPIENT_OUTCOME: Record<RecipientOutcome, string> = {
	cancelled: "Cancelled",
	sent: "Already sent",
	open: "Cancel not confirmed",
};

export const isDocument = (operation: Operation) => operation.startsWith("documents.");

const DOCUMENT_CONSEQUENCE: Partial<Record<Operation, string>> = {
	"documents.createFromTemplate":
		"The new document opens in Church Documents for your church to edit. A template is starting text, not legal advice.",
	"documents.exportNative": "The file is saved with the document in Church Documents, where it downloads.",
	"documents.archive": "It leaves its list and stays readable. Nothing is deleted.",
	"documents.designateCoreValues": "Evry marks your own document. It never writes core values for your church.",
	"documents.importTextOrWord": "The new document opens in Documents with the file's text, for your church to edit.",
	"documents.generate":
		"Approving makes the file from exactly these values and saves it with your church's files. A template is starting text, not legal advice.",
};

const PRIVATE_DOCUMENT = "The new document opens in Documents. It's private: only you can open it.";

export function documentResult(review: Review): { href: string; label: string; file?: true } | null {
	if (
		review.operation === "documents.importTextOrWord" ||
		(review.operation === "documents.saveNative" && !review.review.target && !review.review.withheld)
	)
		return review.receipt?.receiptId
			? { href: `/documents/written/${review.receipt.receiptId}`, label: "Open the new document" }
			: null;
	const target = review.review.target;
	if (!target || review.review.withheld) return null;
	switch (review.operation) {
		case "documents.createFromTemplate":
			return review.receipt?.receiptId
				? { href: `/documents/church/${review.receipt.receiptId}`, label: "Open the new document" }
				: null;
		case "documents.createMineFromTemplate":
			return review.receipt?.receiptId
				? { href: `/documents/written/${review.receipt.receiptId}`, label: "Open the new document" }
				: null;
		case "documents.saveNative":
			return target.href ? { href: target.href, label: `Open ${target.label}` } : null;
		case "documents.generate":
			return review.receipt?.receiptId
				? { href: `/documents/files/${review.receipt.receiptId}`, label: "Download the file", file: true }
				: null;
		case "documents.exportNative":
			return { href: `/documents/church/${target.id}`, label: "Open in Church Documents" };
		case "documents.archive":
			return review.review.changes.find((c) => c.field === "list")?.after === "Church Documents"
				? { href: "/documents/church/archived", label: "Open archived documents" }
				: { href: "/documents", label: "Open Documents" };
		case "documents.designateCoreValues":
			return { href: `/documents/written/${target.id}`, label: `Open ${target.label}` };
		default:
			return null;
	}
}

export function documentRefusalText(code: string | undefined, own = false): string {
	switch (code) {
		case "revision_conflict":
		case "conflict":
			return "This changed after Evry prepared the review, so nothing was saved. Ask Evry to prepare it again.";
		case "access_denied":
			return `Your ${own ? "account" : "seat"} no longer allows this change, so nothing was saved.`;
		case "render_failed":
			return "The file could not be made, so nothing was saved. Try again later.";
		case "exports_paused":
			return "Saving exports is paused for now, so nothing was saved. Ask Evry to prepare it again later.";
		case "attachment_gone":
			return "The attached file is no longer available, so nothing was saved. Attach it again and ask Evry.";
		case "file_changed":
			return "The attached file changed after Evry prepared the review, so nothing was saved. Ask Evry to prepare it again.";
		default:
			return "Documents refused this change, so nothing was saved.";
	}
}

export function consequence(review: Review): string | null {
	if (review.operation === "documents.saveNative")
		return review.review.target
			? "Approving saves this as the document's current text."
			: review.review.private
				? PRIVATE_DOCUMENT
				: "The new document opens in Documents for your church to edit.";
	if (review.operation === "documents.importTextOrWord" && review.review.private) return PRIVATE_DOCUMENT;
	if (review.operation === "documents.createMineFromTemplate")
		return `${PRIVATE_DOCUMENT} Fill in the blanks there. A template is starting text, not legal advice.`;
	if (isDocument(review.operation)) return DOCUMENT_CONSEQUENCE[review.operation] ?? null;
	if (review.operation === "notifications.markSelectedRead" || review.operation === "notifications.markAllVisibleRead")
		return "Marking read doesn't complete or change any task.";
	const tasks = handedBack(review.review.changes);
	const owner = tasks > 0 ? `${counted(tasks, "open task")} will need a new owner.` : null;
	switch (review.operation) {
		case "people.createAssessment":
		case "people.withdrawCommitment":
		case "people.reactivateCommitment":
		case "people.correctCommitmentLifecycle":
		case "people.correctPersonRecord":
			return "Their stage stays as it is.";
		case "people.mergePeople":
			return "The merged record joins the person who stays. You can undo the merge from People while nothing changes since.";
		case "people.unmergePeople":
			return "Both people are separate again, as they were before the merge.";
	}
	if (review.operation === "meetings.delete") return "It leaves Meetings. Its history stays.";
	if (review.operation === "meetings.finalizeAttendance")
		return "Approving finalizes attendance and creates exactly the tasks listed.";
	if (review.operation === "people.changeStatus") return null;
	if (review.operation === "people.deletePerson")
		return ["They leave the current people list. Their history stays.", owner].filter(Boolean).join(" ");
	const direction = review.review.changes.find((c) => c.field === "direction")?.after;
	if (direction === "backward") return "This is a move backward. The phase journey keeps every earlier move.";
	if (review.operation === "phases.transition")
		return "You decide when the church moves. The exit criteria are advisory.";
	const created = review.review.changes.find((c) => c.field === "createTag")?.after;
	if (created) return `The tag ${String(created)} will be created.`;
	switch (review.operation) {
		case "people.updateHousehold":
			return "Members keep their own addresses.";
		case "people.removeFromHousehold":
			return "They keep their own address.";
		case "people.propagateAddress":
			return "Everyone listed gets the household's address. If anyone's record changes before you approve, nothing is changed for anyone.";
		case "people.deleteTag":
			return "It comes off everyone who has it. Their history keeps it.";
		case "people.executeBulkImport":
			return importSummary(review.review.rows ?? []);
	}
	return owner;
}

export function importSummary(rows: readonly ReviewedRow[]) {
	const n = (outcome: ReviewedRow["outcome"][]) => rows.filter((r) => outcome.includes(r.outcome)).length;
	const add = n(["create", "create_and_review"]);
	return [
		`${counted(add, "person", "people")} will be added`,
		n(["skip"]) ? `${counted(n(["skip"]), "row")} skipped` : null,
		n(["fail"]) ? `${counted(n(["fail"]), "row fails", "rows fail")}` : null,
	]
		.filter(Boolean)
		.join(" · ");
}

export const ROW_OUTCOME: Record<ReviewedRow["outcome"], string> = {
	create: "Add",
	create_and_review: "Add, review later",
	skip: "Skip",
	fail: "Fails",
};

export function peopleResult(review: Review): string | null {
	const people = review.receipt?.people;
	if (!people?.length) return null;
	const changed = people.filter((p) => p.outcome === "changed").length;
	if (changed === people.length) return people.length === 1 ? "Saved" : `Saved for all ${people.length}`;
	return `${changed} of ${people.length} changed`;
}

export type FieldKind = "text" | "long" | "date" | "email" | "choice";
const KIND: Record<string, FieldKind> = {
	summaryNotes: "long",
	sourceDetails: "long",
	reason: "long",
	birthDate: "date",
	asOf: "date",
	detail: "long",
	email: "email",
	stage: "choice",
	source: "choice",
	adultClassification: "choice",
};
export const fieldKind = (field: string): FieldKind => KIND[field] ?? "text";

export const CHOICES: Record<string, { value: string; label: string }[]> = {
	stage: Object.entries(STAGE_LABEL).map(([value, label]) => ({ value, label })),
	source: Object.entries(SOURCE_LABEL).map(([value, label]) => ({ value, label })),
	adultClassification: Object.entries(CLASSIFICATION_LABEL).map(([value, label]) => ({ value, label })),
};

export function choicesFor(field: string) {
	const choices = CHOICES[field];
	if (!choices) throw new Error(`The choice field ${field} has no choices`);
	return choices;
}
export const linkEdit = (link: CarryOver) => JSON.stringify({ carries: link.carries, share: link.share });

const FIXED = new Set([
	"photo",
	"state",
	"openTasksNeedingOwner",
	"phase",
	"direction",
	"openCriteria",
	"signal",
	"value",
]);
const REQUIRED = new Set(["displayName", "reason", "stage", "source", "adultClassification", "asOf", "detail"]);
export const isRequired = (field: string, birthDate = false) =>
	field === "adultClassification" ? !birthDate : REQUIRED.has(field);

export function hasBirthDate(review: Review, edits: Record<string, string>) {
	const c = review.review.changes.find((x) => x.field === "birthDate");
	if (!c) return false;
	return c.field in edits ? (edits[c.field] ?? "").trim() !== "" : Boolean(c.after);
}

const ADDS = new Set<Operation>([
	"people.createPerson",
	"people.addNote",
	"people.addSkill",
	"people.createTag",
	"people.createInterview",
	"people.createAssessment",
	"people.createCommitment",
	"seats.invite",
	"associations.invite",
	"associations.createCode",
	"onboarding.createPlant",
	"discovery.create",
	"discovery.convertToPlant",
	"development.saveProgram",
	"wiki.organizationArticles.add",
]);
export const seatsAccount = (operation: Operation) =>
	operation === "onboarding.createPlant" || operation === "discovery.convertToPlant";

export type CarryOver = {
	organizationId: string;
	organization: string;
	kind: string;
	carries: boolean;
	share: string[];
};
export function carryOver(c: Change): CarryOver | null {
	if (!c.field.startsWith("link:")) return null;
	const before = (c.before ?? {}) as { organization?: string; kind?: string };
	const after = (c.after ?? {}) as { carries?: boolean; share?: string[] };
	return {
		organizationId: c.field.slice("link:".length),
		organization: before.organization ?? "Organization",
		kind: before.kind ?? "",
		carries: after.carries === true,
		share: after.share ?? [],
	};
}
export function carryOverText(link: Pick<CarryOver, "carries" | "share">) {
	if (!link.carries) return "The connection ends.";
	const shares = SHARING_CATEGORIES.filter((k) => link.share.includes(k)).map((k) => SHARING_CATEGORY_LABEL[k]);
	return shares.length ? `Stays connected, sharing ${shares.join(", ")}` : "Stays connected. It sees nothing new.";
}

const REVISABLE = new Set<Operation>([
	"people.createPerson",
	"people.updatePerson",
	"people.changeStatus",
	"people.deletePerson",
	"people.setPersonPhoto",
	"people.removePersonPhoto",
	"discovery.convertToPlant",
	"phases.declare",
	"phases.transition",
	"signals.attest",
	"signals.correct",
	"signals.reaffirm",
]);
export const editableChanges = (review: Review) =>
	review.review.withheld || !REVISABLE.has(review.operation) || review.operation === "signals.reaffirm"
		? []
		: review.review.changes.filter((c) =>
				review.operation === "discovery.convertToPlant" ? carryOver(c) !== null : !FIXED.has(c.field),
			);

export function reviseInput(review: Review, edits: Record<string, string> = {}): unknown {
	if (!REVISABLE.has(review.operation) && !isMail(review.operation)) return null;
	const { target, changes } = review.review;
	if (
		review.stale === "merge" &&
		isMail(review.operation) &&
		changes.some((c) => audienceOf(c.after)?.personIds.length)
	)
		return null;
	const value = (c: Change) => {
		const edited = edits[c.field];
		if (edited === undefined) return c.after;
		const text = edited.trim();
		return text === "" ? null : text;
	};
	const after = (field: string) => {
		const c = changes.find((x) => x.field === field);
		return c ? value(c) : undefined;
	};
	if (review.operation === "people.createPerson")
		return Object.fromEntries(changes.map((c) => [c.field, value(c)]).filter(([, v]) => v !== null));
	if (review.operation === "discovery.convertToPlant") {
		const picks = changes.flatMap((c) => {
			const link = carryOver(c);
			if (!link) return [];
			const raw = edits[c.field];
			const edited = raw !== undefined ? (JSON.parse(raw) as Pick<CarryOver, "carries" | "share">) : link;
			return edited.carries ? [] : [link.organizationId];
		});
		const place = Object.fromEntries(
			(["city", "stateProvince", "country"] as const).flatMap((f) => (after(f) ? [[f, after(f)]] : [])),
		);
		return { name: after("church"), ...place, end: picks };
	}
	if (review.operation === "communication.saveDraft") {
		const audience = audienceArgs(after("audience"));
		return audience ? { subject: after("subject"), body: after("body"), audience } : null;
	}
	const key = (after("signal") as { key?: string } | undefined)?.key;
	const reference = after("reference");
	const signalFacts = () => ({
		key,
		value: after("value"),
		asOf: after("asOf"),
		detail: after("detail"),
		...(typeof reference === "string" ? { reference } : {}),
	});
	switch (review.operation) {
		case "phases.declare":
			return { phase: (after("phase") as { phase: number }).phase };
		case "phases.transition":
			return { toPhase: (after("phase") as { phase: number }).phase, reason: after("reason") };
		case "signals.attest":
			return signalFacts();
		case "signals.correct":
			return after("value") === "retracted" ? { action: "retract", key } : { action: "correct", ...signalFacts() };
		case "signals.reaffirm":
			return { key };
	}
	if (!target) return null;
	const personId = target.id;
	switch (review.operation) {
		case "wiki.bookmarks.set":
			return target.articleId ? { articleId: target.articleId, desired: after("bookmarked") !== false } : null;
		case "wiki.feedback.setMine":
			return target.articleId ? { articleId: target.articleId, vote: after("feedback") } : null;
		case "people.updatePerson":
			return { personId, patch: Object.fromEntries(changes.map((c) => [c.field, value(c)])) };
		case "people.changeStatus":
			return { personId, stage: after("stage"), reason: after("reason") };
		case "people.deletePerson":
			return { personId, reason: after("reason") };
		case "people.setPersonPhoto":
			return { personId, uploadId: after("photo") };
		case "people.removePersonPhoto":
			return { personId };
		case "communication.scheduleReviewed":
		case "communication.rescheduleReviewed": {
			const at = sendTimeOf(review, "after");
			return at ? { communicationId: target.id, sendAt: churchMinute(at.at, at.zone) } : null;
		}
		case "communication.cancelScheduledReviewed":
			return { communicationId: target.id };
		case "communication.replaceScheduledReviewed": {
			const audience = audienceArgs(after("audience"));
			const body = after("body");
			return {
				communicationId: target.id,
				...(typeof body === "string" ? { body } : {}),
				...(audience ? { audience } : {}),
			};
		}
		case "tasks.complete":
		case "tasks.completeOccurrence":
		case "tasks.reopen":
		case "tasks.delete":
			return target.kind === "task" ? { taskId: target.id } : null;
		case "tasks.changeStatus":
			return target.kind === "task" ? { taskId: target.id, status: after("status") } : null;
		case "tasks.waive": {
			const reason = after("reason");
			return target.kind === "task" ? { taskId: target.id, ...(typeof reason === "string" ? { reason } : {}) } : null;
		}
		default:
			return null;
	}
}

export function missingRequired(review: Review, edits: Record<string, string>) {
	const dated = hasBirthDate(review, edits);
	return (
		editableChanges(review).find((c) => isRequired(c.field, dated) && (edits[c.field] ?? "").trim() === "") ?? null
	);
}

export function settingsRefusalText(code: string | undefined): string {
	switch (code) {
		case "revision_conflict":
		case "conflict":
		case "stale_preview":
		case "stale_revision":
			return "This changed after Evry prepared the review, so nothing was saved. Ask Evry to prepare it again.";
		case "access_denied":
		case "unavailable":
		case "invitation_unavailable":
			return "Your seat no longer allows this change, or what it changes is gone, so nothing was saved.";
		case "region_unavailable":
		case "reference_unavailable":
			return "That Region is not one of the official choices for this place now, so nothing was saved. Ask Evry for the choices again.";
		case "protected_owner":
			return "The Owner's seat can't be changed here, so nothing was saved.";
		case "invitation_cooldown":
		case "resend_cooldown":
			return "An invitation can go again one minute after the last one, so nothing was sent. Ask again in a minute.";
		case "invitation_rate_limited":
		case "invitation_limit":
			return "This address already had 3 invitations in 30 days, so nothing was sent.";
		case "address_blocked":
			return "Email to this address bounced before, so nothing was sent.";
		case "already_active":
			return "You are already connected with this organization, so nothing was sent.";
		case "pending_invitation":
		case "address_pending":
			return "A request to this organization is already waiting, so nothing was sent.";
		case "already_declared":
			return "Where this church is was already declared, so nothing was saved. It can't be changed in setup.";
		case "active_seat_conflict":
			return "Your account already has a church seat, so no church was started.";
		case "association_resolution_required":
			return "You have a Discovery space, so nothing was started. Ask Evry to turn it into a church instead.";
		case "idempotency_conflict":
			return "A different change already used this review, so nothing was saved. Ask Evry to prepare it again.";
		case "manual_owner_exception_required":
			return "You are an Owner, so your church needs another Owner first. Nothing was changed.";
		case "source_unavailable":
			return "Settings are not available right now, so nothing was saved. Try again later.";
		default:
			return "Settings refused this change, so nothing was saved.";
	}
}

export function pipelineRefusalText(
	code: string | undefined,
	operation: PipelineOperation,
	who: string | null,
): string {
	const area = operation.startsWith("pipeline.") ? "The Pipeline" : "Programs";
	switch (code) {
		case "stale_review":
			return `${who ?? "This person"}'s enrollment or the program's version changed after Evry prepared this, so nothing was applied. Ask Evry to prepare it again.`;
		case "enrollment_ended":
			return `${who ?? "This person"}'s enrollment has already ended, so nothing was saved.`;
		case "already_enrolled":
			return `${who ?? "This person"} is already enrolled in this program, so nothing was saved.`;
		case "not_published":
			return "This program has no published version, so no one was enrolled.";
		case "linked_resident":
			return `${who ?? "This person"} has a linked account, so they mark this milestone themselves on My residency. Nothing was saved.`;
		case "stage_occupied":
			return "A stage this removes has people in it now, so nothing was saved. Move or remove them first, then ask Evry again.";
		case "revision_conflict":
			if (operation === "pipeline.saveGoal")
				return "This goal changed after Evry prepared this, so nothing was saved over it. Ask Evry to prepare it again.";
			if (operation === "pipeline.saveStages")
				return "The pipeline stages changed after Evry prepared this, so nothing was saved over them. Ask Evry to prepare it again.";
			if (
				operation !== "pipeline.proposeStageMove" &&
				operation !== "development.saveProgram" &&
				operation !== "development.draftNextVersion"
			)
				return `${who ?? "This person"}'s enrollment changed after Evry prepared this, so nothing was saved over it. Ask Evry to prepare it again.`;
			if (operation === "development.draftNextVersion")
				return "The program changed since Evry prepared this, so nothing was saved over it. Open the program to see it as it is now, or ask Evry to prepare it again.";
			return operation === "development.saveProgram"
				? "Programs changed after Evry prepared this, so nothing was created. Ask Evry to prepare it again."
				: `${who ?? "This person"}'s stage changed after Evry prepared this, so the move couldn't be applied and nothing moved. This is where they are now.`;
		case "access_denied":
			return "Your seat no longer allows this change, or what it changes is gone, so nothing was saved.";
		case "invalid_input":
			return `${area} didn't accept these values, so nothing was saved. Ask Evry to prepare it again.`;
		default:
			return `${area} refused this change, so nothing was saved.`;
	}
}

export function networkRefusalText(code: string | undefined): string {
	return code === "access_denied"
		? "Your seat no longer allows this, or you can no longer read this pattern, so nothing was saved."
		: "Network Intelligence refused this change, so nothing was saved. Ask Evry to prepare it again.";
}

export function launchRefusalText(code: string | undefined): string {
	switch (code) {
		case "stale_review":
			return "This milestone's prep tasks changed after Evry prepared this, so nothing was saved. This is how they are now. Ask Evry to prepare it again.";
		case "revision_conflict":
			return "The Launch plan changed after Evry prepared this, so nothing was saved. This is how it is now. Ask Evry to prepare it again.";
		case "already_guest":
			return "That Person is already named as a Launch Sunday guest, so nothing was saved. Ask Evry to prepare it again.";
		case "derived_evidence_only":
			return "This milestone follows the submitted debrief. It can't be checked off by hand.";
		case "access_denied":
			return "Your seat no longer allows this change, so nothing was saved.";
		case "source_unavailable":
			return "This server can't send Launch notifications, so nothing was saved. Mark it complete on the Launch plan.";
		default:
			return "The Launch plan refused this change, so nothing was saved.";
	}
}

export function refusalText(code: string | undefined, target: string | null, operation?: Operation): string {
	if (operation && isTasks(operation)) return taskRefusalText(code, target);
	const meetings = !!operation && isMeetings(operation);
	const who = target ?? (meetings ? "This meeting" : "this person");
	if (operation === "people.createCommitment")
		switch (code) {
			case "attachment_gone":
				return "The attached document is no longer available: attached files last 24 hours. Nothing was recorded. Attach it again and ask Evry again.";
			case "file_changed":
				return "A newer file with the same name was attached after Evry prepared this, so nothing was recorded. Ask Evry again with the file you mean.";
			case "attachment_used":
				return "The attached document is already the signed document of another commitment card, so nothing was recorded.";
		}
	if (meetings)
		switch (code) {
			case "revision_conflict":
			case "conflict":
				return `${who} changed after Evry prepared this, so nothing was saved. Ask Evry to prepare it again.`;
			case "access_denied":
				return "Your seat no longer allows this change, so nothing was saved.";
			case "status_transition":
				return "The meeting's status no longer allows this change, so nothing was saved.";
			case "practice_cancelled":
				return "A cancelled practice can't be corrected, so nothing was saved.";
			case "not_found":
			case "source_unavailable":
				return `${who} is no longer in Meetings, so nothing was saved.`;
			default:
				return "Meetings refused this change, so nothing was saved.";
		}
	if (operation === "people.reorderPipeline" && (code === "revision_conflict" || code === "conflict"))
		return "This pipeline column changed after Evry prepared this, so nothing moved. Ask Evry to prepare it again.";
	switch (code) {
		case "use_reviewed_unmerge":
			return `${who} was merged into another person, so nothing was restored. Use Unmerge on that person's page.`;
		case "revision_conflict":
		case "conflict":
			return `${who}'s record changed after Evry prepared this, so nothing was saved. Ask Evry to prepare it again.`;
		case "access_denied":
			return "Your seat no longer allows this change, so nothing was saved.";
		case "invalid_input":
		case "invalid_subject":
		case "unsupported_field":
			return "People did not accept these values, so nothing was saved. Ask Evry to prepare it again.";
		case "not_found":
		case "source_unavailable":
			return `${who} is no longer available, so nothing was saved.`;
		case "merge_blocked":
			return "This merge cannot run now, so nothing was merged. Ask Evry to review it again.";
		case "inverse_conflict":
			return "Something changed since the merge, so it was not undone. Ask Evry to review it again.";
		case "review_stale":
			return "People changed after Evry checked this file, so nothing was imported. Ask Evry to check it again.";
		case "file_changed":
			return "This file changed after Evry checked it, so nothing was imported. Ask Evry to check it again.";
		default:
			return "People refused this change, so nothing was saved.";
	}
}

function taskRefusalText(code: string | undefined, target: string | null): string {
	switch (code) {
		case "revision_conflict":
		case "conflict":
		case "stale":
			return `${target ?? "This"} changed after Evry prepared this, so nothing was saved. Ask Evry to prepare it again.`;
		case "access_denied":
		case "unauthorized":
			return "Your seat no longer allows this change, so nothing was saved.";
		case "not_assigned":
		case "owner_ineligible":
		case "assignee_ineligible":
			return `${TASK_REFUSAL[code]} Nothing was saved.`;
		case "open_successor":
			return "Another occurrence of this task is open, so nothing was saved.";
		case "stale_catalog":
			return "Everyfield's checklists changed after Evry prepared this, so nothing was created. Ask Evry to prepare it again.";
		case "dependency_cycle":
			return "That would make the tasks wait on each other in a cycle, so nothing was saved.";
		case "invalid_subject":
			return "Only a top-level task can wait on other tasks, so nothing was saved.";
		case "protected_owner":
			return "An Owner's follow-ups can't be handed off this way, so nothing was moved.";
		case "handoff_target_ineligible":
			return "That person can no longer own follow-ups, so nothing was moved. Ask Evry to prepare it again.";
		case "combined_follow_up":
			return "Two people were merged, so this follow-up became one with the other from the same meeting. Nothing was saved. Use the one that is left.";
		case "protected_source":
			return "A meeting made this task, so it can't be changed this way. Nothing was saved.";
		case "nonexistent_local_time":
		case "ambiguous_local_time":
			return "A clock change makes that time skip or repeat in your church's time zone, so nothing was saved. Ask Evry for another time.";
		case "invalid_input":
			return "Tasks did not accept these values, so nothing was saved. Ask Evry to prepare it again.";
		case "not_found":
		case "source_unavailable":
			return `${target ?? "This task"} is no longer available, so nothing was saved.`;
		default:
			return "Tasks refused this change, so nothing was saved.";
	}
}

export function wikiRefusalText(code: string | undefined, operation: Operation): string {
	if (isWikiEditor(operation))
		switch (code) {
			case "revision_conflict":
				return "The article changed in your Wiki editor after Evry prepared this, so nothing was saved. Open the editor to see it as it is now, or ask Evry to prepare it again.";
			case "access_denied":
				return "Your seat no longer allows editing this organization's Wiki, so nothing was saved.";
			default:
				return "The Wiki refused this change, so nothing was saved.";
		}
	switch (code) {
		case "revision_conflict":
			return "Your bookmark changed on the Wiki after Evry prepared this, so nothing was saved. Ask Evry to prepare it again.";
		case "access_denied":
			return "You can no longer read this article here, so nothing was saved.";
		default:
			return "The Wiki refused this change, so nothing was saved.";
	}
}

export function intelligenceRefusalText(code: string | undefined): string {
	switch (code) {
		case "revision_conflict":
		case "not_current":
			return "The phase or signal changed after Evry prepared this, so nothing was saved. Ask Evry to prepare it again.";
		case "already_declared":
			return "This church already has its starting phase, so nothing was saved. Ask Evry to move the phase instead.";
		case "no_change":
			return "The signal already has that answer, so nothing was saved.";
		case "access_denied":
			return "Your seat no longer allows this change, so nothing was saved. Only an Owner or Admin can change it.";
		case "invalid_input":
		case "invalid_reason":
		case "not_reaffirmable":
			return "Everyfield did not accept these values, so nothing was saved. Ask Evry to prepare it again.";
		default:
			return "Everyfield refused this change, so nothing was saved.";
	}
}

export function mailRefusalText(code: string | undefined): string {
	switch (code) {
		case "revision_conflict":
			return "This message changed since the review, so nothing was done and the email service was not asked. Ask Evry to review it again.";
		case "stale_review":
			return "The recipients or the content changed since the review, so nothing was sent to the email service. Ask Evry to review it again.";
		case "schedule_window_exceeded":
			return "Everyfield can hold an email for up to 30 days and can't send in the past. Pick another time.";
		case "access_denied":
			return "Your seat no longer allows email changes, so nothing was done.";
		case "mail_unavailable":
			return "This server cannot reach the email service, so nothing was done.";
		case "mail_paused":
			return "Sending email was paused before this went out, so nothing was sent. Ask Evry to prepare it again later.";
		case "not_found":
			return "This message is no longer in Messages, so nothing was done.";
		case "rsvp_needs_meeting":
			return "This email has an RSVP link and no open meeting, so nothing was done.";
		case "mailing_address_missing":
			return "Sending is held until your church has a mailing address, so nothing was sent. Add it in Church profile.";
		default:
			return "Messages refused this change, so nothing was done.";
	}
}

export function stoppedReason(code: string | undefined): string {
	switch (code) {
		case "stale_review":
			return "The recipients or the content changed since the review.";
		case "schedule_window_exceeded":
			return "The send time is no longer within the next 30 days.";
		case "rsvp_needs_meeting":
			return "This email has an RSVP link, and its meeting is no longer open.";
		case "mailing_address_missing":
			return "Your church has no mailing address in Church profile yet.";
		case "access_denied":
			return "Your seat no longer allows email changes.";
		case "provider_refused":
			return "The email service refused every recipient.";
		default:
			return "Messages refused the next step.";
	}
}

export function actionNotice(error: ProjectedError | "lost", mail: boolean): string {
	if (error === "lost") return "Not confirmed. Check your connection, then try again.";
	switch (error.code) {
		case "review_changed":
			if (mail) return "This message changed since the review. Nothing was done. Review it again.";
			return "This review changed in another window. Check it again before you approve.";
		case "review_expired":
			return "This review expired before it was approved. Nothing was changed.";
		case "review_closed":
			return "This review is already closed.";
		case "photo_unavailable":
			return "The uploaded photo is no longer available, so nothing was saved.";
		case "mail_paused":
			return "Sending email is paused for now, so nothing was sent. This change is still waiting. Approve it again later.";
		case "not_assigned":
		case "owner_ineligible":
		case "assignee_ineligible":
			return `${TASK_REFUSAL[error.code]} Nothing was changed.`;
		case "invalid_input":
			return "Some values are not valid. Check them, then update the review.";
		case "not_found":
			if (mail) return "This message is no longer waiting to send, so there is nothing to review again.";
		case "access_denied":
			return "Your seat no longer allows this, so Evry can't show the result.";
		default:
			return "This did not go through. Try again.";
	}
}

export const pollDelay = (attempt: number) => [350, 50, 50, 50, 50, 800, 1200][attempt] ?? 2000;

export const isNotification = (operation: Operation) => operation.startsWith("notifications.");

export type ReviewedNotice = { id: string; title: string; category: string; at: string; zone: string };
const isNotice = (value: unknown): value is ReviewedNotice =>
	!!value && typeof value === "object" && "id" in value && "title" in value && "at" in value;
export const reviewedNotices = (review: Review) =>
	review.review.changes.flatMap((c) => (c.field === "notice" && isNotice(c.before) ? [c.before] : []));

const NOTICE_CHANNEL: Record<string, string> = { email: "Email", in_app: "In-app" };
export function settingChanges(review: Review) {
	const groups = new Map<string, { channel: string; before: boolean; after: boolean }[]>();
	for (const c of review.review.changes) {
		const [category, channel] = c.field.split(".");
		if (!category || !channel || typeof c.before !== "boolean" || typeof c.after !== "boolean") continue;
		groups.set(category, [
			...(groups.get(category) ?? []),
			{ channel: NOTICE_CHANNEL[channel] ?? channel, before: c.before, after: c.after },
		]);
	}
	return [...groups].map(([category, channels]) => ({ category, channels }));
}

type DigestSlot = { cadence: string; weekday: number; hour: number };
const isSlot = (value: unknown): value is DigestSlot =>
	!!value && typeof value === "object" && "cadence" in value && "weekday" in value && "hour" in value;
const WEEKDAY = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const hourText = (hour: number) => `${hour % 12 || 12}:00 ${hour < 12 ? "AM" : "PM"}`;
export const digestSchedule = (value: unknown) =>
	isSlot(value)
		? value.cadence === "daily"
			? `Daily at ${hourText(value.hour)}`
			: `Weekly on ${WEEKDAY[value.weekday] ?? "Sundays"} at ${hourText(value.hour)}`
		: null;
