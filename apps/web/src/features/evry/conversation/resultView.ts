import { z } from "zod";
import { counted, dayText, localChurchClock, localDate, timeText } from "@everyfield/contracts/common";
import { fourCs, interviewCriteria } from "@everyfield/contracts/people";
import { correctedFieldLabel, correctedValueText } from "../../people/corrections/model.ts";
import { CLOCK, clockText, fieldLabel, LEFT_OUT_REASON, sendTimeShort, valueText, zonedText } from "../review/model.ts";
import { CHANNEL_LABEL } from "../../followups/model.ts";
import { CLASSIFICATIONS, parseQuery, querySearch, STAGE_LABEL, STAGES, type StageValue } from "../../people/model.ts";
import { CATEGORY_LABEL } from "../../tasks/model.ts";
import { CATEGORY_TEXT } from "../../settings/model.ts";
import type { REVIEW_ONLY_KINDS, SourceResult, SourceRow } from "./model.ts";

type Kind = Exclude<SourceRow["kind"], (typeof REVIEW_ONLY_KINDS)[number]>;
export type Glyph = "person" | "people" | Exclude<Kind, "person" | "import">;

type OpView = {
	title: string;
	noun: readonly [string, string];
	icon: Glyph;
	counts: Kind | "all";
	shownOnly?: true;
	totalOnly?: true;
	quiet?: true;
	countIf?: (row: SourceRow) => boolean;
	headed?: true;
	lead?: Kind;
	beside?: (row: SourceRow) => boolean;
	empty: string;
	countAnswer?: string;
	summary?: (result: SourceResult) => string;
	emptyLinks?: readonly { href: string; label: string }[];
};

const NO_PERSON = "No person in this church matches, or you can't see them.";
const NO_HOUSEHOLD = "No household in this church matches, or you can't see them.";
const people = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["person", "people"],
	icon: "person",
	counts: "person",
	empty: NO_PERSON,
	...rest,
});
const meetings = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["meeting", "meetings"],
	icon: "meeting",
	counts: "meeting",
	empty: "No meeting in this church matches, or you can't see it.",
	...rest,
});
const items = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["item", "items"],
	icon: "meeting",
	counts: "item",
	empty: "Nothing to show for this meeting.",
	...rest,
});
const venues = (title: string): OpView => ({
	title,
	noun: ["venue", "venues"],
	icon: "venue",
	counts: "venue",
	empty: "No saved venue matches.",
});
const documents = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["document", "documents"],
	icon: "document",
	counts: "document",
	empty: "No document in this church matches, or you can't see it.",
	...rest,
});
const rows = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["row", "rows"],
	icon: "file",
	counts: "import",
	empty: "This file has no rows to show.",
	...rest,
});
const calendar = (title: string): OpView => ({
	title,
	noun: ["date", "dates"],
	icon: "date",
	counts: "date",
	empty: "This church's calendar is not available.",
});

const task = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["task", "tasks"],
	icon: "task",
	counts: "task",
	empty: "No task in this church matches, or you can't see it.",
	...rest,
});
const followUps = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["follow-up", "follow-ups"],
	icon: "follow_up",
	counts: "follow_up",
	empty: "No open follow-up matches, or you can't see it.",
	...rest,
});

const records = (
	title: string,
	noun: readonly [string, string],
	empty: string,
	rest: Partial<OpView> = {},
): OpView => ({ title, noun, icon: "record", counts: "record", empty, ...rest });

const wiki = (title: string, rest: Partial<OpView> & Pick<OpView, "empty">): OpView => ({
	title,
	noun: ["article", "articles"],
	icon: "article",
	counts: "article",
	...rest,
});

const libraryTemplate = (title: string): OpView => ({
	title,
	noun: ["template", "templates"],
	icon: "template",
	counts: "template",
	quiet: true,
	empty: "That template is not in the library.",
});
const madeFiles = (title: string, empty: string): OpView => ({
	title,
	noun: ["file", "files"],
	icon: "file",
	counts: "file",
	empty,
});
const settings = (title: string, empty: string): OpView => ({
	title,
	noun: ["setting", "settings"],
	icon: "setting",
	counts: "setting",
	quiet: true,
	empty,
});

const VIEWS: Record<string, OpView> = {
	"people.listPeople": people("People"),
	"people.getPerson": people("Person"),
	"people.getPersonPhoto": people("Photo"),
	"people.checkForDuplicates": people("Possible duplicates"),
	"people.listDuplicatePairs": people("Duplicates to review", {
		noun: ["pair", "pairs"],
		empty: "No import has flagged a possible duplicate that still needs review.",
	}),
	"people.getPipelineData": people("Pipeline"),
	"evry.selectReturnedRows": people("Selected people"),
	"people.getStatusWarnings": people("Before a stage move"),
	"people.listHouseholds": {
		title: "Households",
		noun: ["household", "households"],
		icon: "household",
		counts: "household",
		empty: NO_HOUSEHOLD,
	},
	"people.getHousehold": people("Household", { icon: "household", shownOnly: true, empty: NO_HOUSEHOLD }),
	"people.getHouseholdMembers": people("Household members", {
		icon: "household",
		shownOnly: true,
		empty: NO_HOUSEHOLD,
	}),
	"people.listTags": {
		title: "Tags",
		noun: ["tag", "tags"],
		icon: "tag",
		counts: "tag",
		empty: "This church has no tags yet, or you can't see them.",
	},
	"people.getPersonTags": {
		title: "Assigned tags",
		noun: ["tag", "tags"],
		icon: "tag",
		counts: "tag",
		empty: "This person has no tags, or you can't see them.",
	},
	"people.getPersonSkills": {
		title: "Skills",
		noun: ["skill", "skills"],
		icon: "skill",
		counts: "skill",
		empty: "This person has no skills recorded, or you can't see them.",
	},
	"people.getActivities": {
		title: "History",
		noun: ["activity", "activities"],
		icon: "activity",
		counts: "activity",
		empty: "This person has no history to show, or you can't see it.",
	},
	"people.generateCsvTemplate": {
		title: "Import template",
		noun: ["file", "files"],
		icon: "file",
		counts: "file",
		empty: "The import template is not available.",
	},
	"people.previewImport": rows("Import preview"),
	"people.getImportReceipt": rows("Import results", { lead: "file", empty: "No import found, or you can't see it." }),
	"people.exportPeople": people("Directory export", {
		icon: "file",
		countAnswer: "Download the file from the People page.",
	}),
	"people.getInterviews": records("Interviews", ["interview", "interviews"], "This person has no recorded interview."),
	"people.getAssessments": records(
		"4 C's assessments",
		["assessment", "assessments"],
		"This person has no recorded 4 C's assessment.",
	),
	"people.getCommitments": records("Commitment", ["card", "cards"], "This person has no commitment recorded.", {
		countIf: (row) => row.fields.record === "commitment",
	}),
	"people.getCommitmentDownload": records(
		"Signed document",
		["document", "documents"],
		"This card has no signed document on file.",
	),
	"people.getMergeReview": {
		title: "Merge review",
		noun: ["person", "people"],
		icon: "merge",
		counts: "person",
		shownOnly: true,
		empty: NO_PERSON,
	},
	"people.previewUnmerge": records("Undo merge", ["merge", "merges"], "No merge in this church matches.", {
		icon: "merge",
		counts: "merge",
	}),
	"people.listRecordCorrections": records(
		"Corrections",
		["correction", "corrections"],
		"No record of this person was corrected.",
		{
			icon: "correction",
			counts: "correction",
		},
	),
	"people.mergedPersonDestination": records("Where this record leads", ["record", "records"], NO_PERSON, {
		icon: "merge",
		counts: "merge",
	}),
	"phases.readHistory": {
		title: "Phase journey",
		noun: ["entry", "entries"],
		icon: "phase",
		counts: "phase",
		empty: "This church's phase journey is not available.",
		summary: (result) => result.rows.find((r) => r.id === "current")?.label ?? "Not found",
	},
	"phases.readCatalog": {
		title: "Phases",
		noun: ["phase", "phases"],
		icon: "phase",
		counts: "phase",
		empty: "The phases are not available.",
	},
	"phases.readReadiness": {
		title: "Exit criteria",
		noun: ["criterion", "criteria"],
		icon: "criterion",
		counts: "criterion",
		shownOnly: true,
		empty: "This phase has no exit criteria.",
	},
	"intelligence.readExitCriteria": {
		title: "Exit criteria",
		noun: ["criterion", "criteria"],
		icon: "criterion",
		counts: "criterion",
		shownOnly: true,
		empty: "This phase has no exit criteria.",
	},
	"intelligence.readJourney": {
		title: "Journey",
		noun: ["step", "steps"],
		icon: "phase",
		counts: "phase",
		empty: "This church's journey is not available.",
	},
	"signals.listDefinitions": {
		title: "Signals",
		noun: ["signal", "signals"],
		icon: "signal",
		counts: "signal",
		empty: "The signals are not available.",
	},
	"signals.getHistory": {
		title: "Signal history",
		noun: ["entry", "entries"],
		icon: "signal",
		counts: "signal",
		empty: "No signal has been recorded yet.",
	},
	"seats.list": {
		title: "Seats",
		noun: ["seat", "seats"],
		icon: "seat",
		counts: "seat",
		empty: "No one has a seat in this church.",
	},
	"seats.listInvitations": {
		title: "Invitations",
		noun: ["invitation", "invitations"],
		icon: "invitation",
		counts: "invitation",
		empty: "No invitation is waiting.",
	},
	"privacy.getSharing": {
		title: "Sharing",
		noun: ["connection", "connections"],
		icon: "connection",
		counts: "connection",
		empty: "This church is not connected with that organization.",
	},
	"onboarding.getResume": {
		title: "Setup",
		noun: ["step", "steps"],
		icon: "step",
		counts: "step",
		empty: "This church has no setup in progress for you.",
	},
	"evry.readWorkflowHint": {
		title: "Suggested steps",
		noun: ["step", "steps"],
		icon: "step",
		counts: "step",
		empty: "Your role can't take any of these steps.",
	},
	"dashboard.availableActions": {
		title: "Next steps",
		noun: ["step", "steps"],
		icon: "step",
		counts: "step",
		empty: "Overview offers you no next steps right now.",
	},
	"dashboard.readSetupGaps": {
		title: "Setup steps",
		noun: ["open step", "open steps"],
		icon: "step",
		counts: "step",
		empty: "Every setup step is done.",
	},
	"dashboard.metrics": {
		title: "Overview counts",
		noun: ["count", "counts"],
		icon: "item",
		counts: "item",
		empty: "Overview's counts are not available.",
	},
	"dashboard.activity": {
		title: "Recent changes",
		noun: ["change", "changes"],
		icon: "activity",
		counts: "activity",
		shownOnly: true,
		empty: "Nothing has changed in this church yet.",
	},
	"feedback.listOwn": {
		title: "Sent feedback",
		noun: ["feedback", "feedback"],
		icon: "item",
		counts: "item",
		empty: "You haven't sent any feedback yet.",
	},
	"feedback.getOwnStatus": {
		title: "Feedback",
		noun: ["feedback", "feedback"],
		icon: "item",
		counts: "item",
		empty: "That feedback isn't one you sent.",
	},
	"discovery.getProfile": {
		title: "Discovery space",
		noun: ["linked organization", "linked organizations"],
		icon: "relationship",
		counts: "relationship",
		empty: "No sending church or network is linked yet.",
	},
	"pipeline.listPeople": {
		title: "Pipeline",
		noun: ["stage", "stages"],
		icon: "stage",
		counts: "stage",
		shownOnly: true,
		empty: "This pipeline has no stages yet.",
	},
	"launch.readCountdown": {
		title: "Launch Sunday",
		noun: ["date", "dates"],
		icon: "item",
		counts: "item",
		shownOnly: true,
		empty: "The Launch plan couldn't be loaded.",
	},
	"launch.readWorkspace": {
		title: "Launch milestones",
		noun: ["milestone", "milestones"],
		icon: "milestone",
		counts: "milestone",
		empty: "No launch milestone matches.",
	},
	"launch.readJournal": {
		title: "Launch history",
		noun: ["change", "changes"],
		icon: "activity",
		counts: "activity",
		empty: "No Launch changes in that time.",
	},
	"launch.readDebrief": people("Launch Sunday outcome", {
		noun: ["named guest", "named guests"],
		beside: (r) => r.fields.match !== undefined,
		empty: "No first-time guest names to show here.",
	}),
	"intelligence.readCommittedAdultCohort": items("Committed adults", {
		icon: "item",
		empty: "Plant Intelligence couldn't measure committed adults.",
	}),
	"intelligence.readScorecard": items("Plant Intelligence scorecard", {
		noun: ["lens or criterion", "lenses and criteria"],
		icon: "item",
		empty: "No assessment has been published yet.",
	}),
	"intelligence.readAssessment": items("Latest assessment", {
		noun: ["finding", "findings"],
		icon: "item",
		empty: "No assessment has been published yet.",
	}),
	"intelligence.readAssessmentDelta": items("What changed", {
		noun: ["change", "changes"],
		icon: "item",
		empty: "Nothing measured changed since the assessment before.",
	}),
	"intelligence.readAssessmentHistory": items("Assessments over time", {
		noun: ["assessment", "assessments"],
		icon: "item",
		shownOnly: true,
		empty: "No assessment has been published yet.",
	}),
	"intelligence.readAssessmentRun": items("Assessment", {
		noun: ["finding or lens", "findings and lenses"],
		icon: "item",
		empty: "That assessment isn't available.",
	}),
	"intelligence.readColdStartGuidance": items("Where to start", {
		noun: ["step", "steps"],
		icon: "item",
		empty: "Your records show no gap to act on yet.",
	}),
	"intelligence.readOwnFeedback": items("Your ratings", {
		noun: ["rating", "ratings"],
		icon: "item",
		empty: "You gave no rating yet.",
	}),
	"geography.listReportingRegionCandidates": items("Reporting Regions", {
		noun: ["Region", "Regions"],
		icon: "item",
		empty: "The official Region list has no Region for that place.",
	}),
	"oversight.listSendingChurches": items("Sending churches", {
		noun: ["sending church", "sending churches"],
		icon: "item",
		empty: "No sending church is linked to this network yet.",
	}),
	"oversight.getSendingChurch": items("Sending church", {
		noun: ["church plant", "church plants"],
		icon: "item",
		empty: "No church plant is linked to both that church and this network.",
	}),
	"pipeline.readGoals": items("Sending goals", {
		noun: ["goal", "goals"],
		icon: "item",
		empty: "This organization has no sending goal yet.",
	}),
	"pipeline.readConversationCounts": items("Leadership conversations", {
		noun: ["period", "periods"],
		icon: "item",
		empty: "No conversation counts to show.",
	}),
	"oversight.listPlants": items("Your church plants", {
		noun: ["church plant", "church plants"],
		icon: "item",
		empty: "No church plant is linked to this organization yet.",
	}),
	"oversight.getPlant": items("Church plant totals", {
		noun: ["church plant", "church plants"],
		icon: "item",
		empty: "That church plant isn't linked to this organization.",
	}),
	"organizationIntelligence.read": items("Network Intelligence", {
		noun: ["pattern", "patterns"],
		icon: "item",
		empty: "No pattern: each needs two or more church plants with the same finding.",
	}),
	"organizationIntelligence.readHistory": items("Network Intelligence by place", {
		noun: ["row", "rows"],
		icon: "item",
		empty: "Network Intelligence hasn't run yet.",
	}),
	"organizationIntelligence.readLocations": items("Where your church plants are", {
		noun: ["church plant", "church plants"],
		icon: "item",
		empty: "No church plant is linked to this organization yet.",
	}),
	"organizationIntelligence.readLocationHistory": items("Saved locations", {
		noun: ["location", "locations"],
		icon: "item",
		empty: "That church plant has no saved location here.",
	}),
	"development.draftPlan": {
		title: "Who can direct a program",
		noun: ["staff member", "staff members"],
		icon: "seat",
		counts: "seat",
		empty: "Only an Owner or Admin sees who may direct a program.",
	},
	"development.readProgram": items("Programs", {
		noun: ["item", "items"],
		icon: "training",
		empty: "This organization has no program yet.",
	}),
	"communication.list": {
		title: "Messages",
		noun: ["message", "messages"],
		icon: "message",
		counts: "message",
		empty: "No draft or scheduled message in this church matches.",
	},
	"tasks.list": task("Tasks"),
	"tasks.readUpNext": task("Up next and your tasks", {
		noun: ["item", "items"],
		counts: "all",
		empty: "Nothing new in Up next right now, and no open tasks.",
	}),
	"tasks.count": task("Task count", { icon: "tally", counts: "tally", totalOnly: true }),
	"tasks.get": task("Task", { quiet: true, empty: "This task is not available, or you can't see it." }),
	"tasks.statusHistory": {
		title: "Status history",
		noun: ["change", "changes"],
		icon: "history",
		counts: "history",
		empty: "This task has no status changes to show, or you can't see it.",
	},
	"tasks.listSubtasks": task("Checklist", {
		noun: ["item", "items"],
		empty: "This task has no checklist, or you can't see it.",
	}),
	"tasks.listPrerequisites": task("Waits on", { empty: "This task doesn't wait on another task." }),
	"tasks.prerequisiteCandidates": task("Tasks it could wait on", { empty: "No other task matches." }),
	"tasks.findOpenOccurrence": task("Open occurrence", {
		quiet: true,
		empty: "This task doesn't repeat, or every occurrence of it is settled.",
	}),
	"tasks.eligibleAssignees": {
		title: "Who can hold tasks",
		noun: ["account", "accounts"],
		icon: "person",
		counts: "account",
		empty: "Nobody in this church has a seat that can hold tasks.",
	},
	"tasks.relationOptions": {
		title: "Link options",
		noun: ["match", "matches"],
		icon: "task",
		counts: "all",
		empty: "Nothing in this church matches that name.",
	},
	"tasks.listTemplates": {
		title: "Task checklists",
		noun: ["checklist", "checklists"],
		icon: "template",
		counts: "template",
		empty: "No checklist is available.",
	},
	"tasks.previewTemplate": {
		title: "Checklist preview",
		noun: ["task", "tasks"],
		icon: "template",
		counts: "template",
		quiet: true,
		empty: "This checklist is not available.",
	},
	"tasks.importReceipt": {
		title: "Checklist imports",
		noun: ["import", "imports"],
		icon: "template",
		counts: "template",
		empty: "No checklist was imported yet, or you can't see it.",
	},
	"tasks.listFollowUpOwners": followUps("Follow-ups"),
	"tasks.planHandoff": followUps("Handoff plan", { empty: "This account holds no open follow-ups." }),
	"followups.readObligations": followUps("Meeting follow-ups", {
		empty: "No meeting follow-up matches, or you can't see it.",
	}),
	"followups.listContactHistory": {
		title: "Contact log",
		noun: ["entry", "entries"],
		icon: "contact",
		counts: "contact",
		empty: "Nothing is recorded in this contact log. That doesn't prove nobody reached out.",
	},
	"tasks.followUpCoverage": people("Follow-up coverage"),
	"communication.preview": people("Who it reaches", {
		lead: "meeting",
		empty: "Nobody in this church is in that audience, or you can't see them.",
		summary: (result) =>
			counted(
				result.rows.filter((r) => r.kind === "person" && r.fields.leftOut == null).length,
				"person gets it",
				"people get it",
			),
	}),
	"communication.get": people("Email results", {
		icon: "message",
		empty: "No email in Messages matches, or you can't see it.",
	}),
	"communication.getDraft": {
		title: "Email",
		noun: ["email", "emails"],
		icon: "message",
		counts: "message",
		empty: "No email in Messages matches, or you can't see it.",
	},
	"communication.forPerson": {
		title: "Emails",
		noun: ["email", "emails"],
		icon: "message",
		counts: "message",
		shownOnly: true,
		empty: "Messages has no email to this person.",
	},
	"communication.templates.list": {
		title: "Email templates",
		noun: ["template", "templates"],
		icon: "template",
		counts: "template",
		empty: "No email template is available.",
	},
	"communication.forMeeting": {
		title: "Emails about a meeting",
		noun: ["email", "emails"],
		icon: "message",
		counts: "message",
		empty: "No meeting matches, or Messages has no email about it.",
	},
	"communication.meetingRecipientTracking": people("Who got the meeting's emails", {
		icon: "message",
		empty: "No meeting matches, or no email about it has gone to anyone.",
	}),
	"communication.deliveryTotals": {
		title: "Delivery totals",
		noun: ["email", "emails"],
		icon: "message",
		counts: "tally",
		quiet: true,
		empty: "No email in Messages matches, or you can't see it.",
	},
	"communication.listAudienceTeams": {
		title: "Teams you can email",
		noun: ["team", "teams"],
		icon: "team",
		counts: "team",
		empty: "This church has no team an email can go to yet.",
	},
	"communication.searchRecipients": people("Who can get email", {
		icon: "message",
		empty: "No live person in this church matches.",
	}),
	"mail.suppression.listForSelf": {
		title: "Your email address",
		noun: ["address", "addresses"],
		icon: "setting",
		counts: "setting",
		quiet: true,
		empty: "Your account's email address isn't verified.",
	},
	"communication.resendCandidates": people("Resend", {
		icon: "message",
		shownOnly: true,
		empty: "That email is not in Messages, or you can't see it.",
	}),
	"meetings.list": meetings("Meetings", { empty: "No meeting in this church matches." }),
	"meetings.get": meetings("Meeting"),
	"meetings.hasHistory": items("Meeting history", { noun: ["answer", "answers"] }),
	"meetings.readAgenda": items("Agenda", { noun: ["section", "sections"], empty: "This meeting has no saved agenda." }),
	"meetings.listKit": items("Vision kit", { empty: "No kit item matches." }),
	"meetings.listGuests": people("RSVPs", { icon: "meeting", empty: "This meeting has no guests yet." }),
	"meetings.listCards": people("Response cards", { icon: "meeting", empty: "No response card is recorded." }),
	"meetings.cardBreakdown": items("Card responses", { noun: ["group", "groups"] }),
	"meetings.invitationAttribution": people("Invited by", { icon: "meeting", empty: "This meeting has no guests yet." }),
	"meetings.communicationContext": people("Invitation", { icon: "meeting", shownOnly: true }),
	"meetings.listCompletedPreLaunchPractices": items("Practices held", { noun: ["answer", "answers"] }),
	"meetings.getOwnRsvp": items("Your RSVP", {
		noun: ["answer", "answers"],
		empty: "You're not a guest of this meeting.",
	}),
	"meetings.listAttendance": people("Attendance", { icon: "meeting", shownOnly: true }),
	"meetings.attendanceSummary": items("Attendance summary", { noun: ["summary", "summaries"] }),
	"meetings.getEvaluation": items("Evaluation", { noun: ["evaluation", "evaluations"] }),
	"meetings.evaluationHistory": items("Evaluation history", {
		noun: ["entry", "entries"],
		empty: "No evaluation is recorded.",
	}),
	"meetings.evaluationTrend": items("Evaluation trend", {
		noun: ["meeting", "meetings"],
		empty: "No meeting has an evaluation.",
	}),
	"meetings.compareEvaluation": items("Evaluation compared", { noun: ["comparison", "comparisons"] }),
	"meetings.attendanceTrend": items("Attendance trend", {
		noun: ["meeting", "meetings"],
		empty: "No held meeting matches.",
	}),
	"meetings.summaryStats": items("Meetings summary", { noun: ["summary", "summaries"] }),
	"meetings.linkedTaskProgress": items("Meeting tasks", { noun: ["summary", "summaries"] }),
	"meetings.readAnalytics": items("Meeting report", { noun: ["report", "reports"] }),
	"meetings.previewRosterImport": people("Guest list update", {
		icon: "meeting",
		empty: "The guest list already matches the ministry.",
	}),
	"venues.list": venues("Venues"),
	"venues.get": venues("Venue"),
	"venues.history": items("Venue history", {
		icon: "venue",
		noun: ["change", "changes"],
		empty: "No change is recorded.",
	}),
	"notifications.feed": {
		title: "Notifications",
		noun: ["notification", "notifications"],
		icon: "notice",
		counts: "notice",
		empty: "You have no notifications that match.",
	},
	"notifications.preferences.get": {
		title: "Notification settings",
		noun: ["category", "categories"],
		icon: "setting",
		counts: "setting",
		empty: "Your notification settings are not available.",
	},
	"notifications.previewPlanterDigest": {
		title: "Next church digest",
		noun: ["open item", "open items"],
		icon: "digest",
		counts: "digest",
		headed: true,
		empty: "Your church digest is turned off, so no digest is coming.",
	},
	"notifications.previewOversightDigest": {
		title: "Next oversight digest",
		noun: ["line", "lines"],
		icon: "digest",
		counts: "digest",
		headed: true,
		shownOnly: true,
		empty: "Your oversight digest has nothing owed yet.",
	},
	"calendar.getContext": calendar("Today"),
	"calendar.resolve": calendar("Date check"),
	"wiki.search": wiki("Wiki articles", { empty: "No Wiki article to show." }),
	"wiki.referenceExcerpt": wiki("From the Wiki", { empty: "This article is not in your Wiki, or you can't read it." }),
	"wiki.recommendForPhase": wiki("Suggested reading", { empty: "The Wiki has no suggestions for your phase." }),
	"wiki.reading.resume": wiki("Where you left off", { empty: "You haven't opened a Wiki article yet." }),
	"wiki.navigation": wiki("What's in the Wiki", {
		noun: ["section", "sections"],
		counts: "item",
		empty: "The Wiki has no articles yet.",
	}),
	"wiki.articles.list": wiki("Wiki articles", { empty: "The Wiki has no articles there." }),
	"wiki.tableOfContents": wiki("Sections in this article", {
		noun: ["section", "sections"],
		empty: "This article has no sections, or you can't read it.",
	}),
	"wiki.articleNeighbors": wiki("Around this article", { empty: "Nothing comes before or after this article." }),
	"wiki.contextGuide": wiki("Page guide", {
		noun: ["guide", "guides"],
		empty: "That page has no guide.",
	}),
	"wiki.bookmarks.list": wiki("Your bookmarks", { empty: "You haven't bookmarked a Wiki article yet." }),
	"wiki.reading.recent": wiki("Read recently", { empty: "You haven't opened a Wiki article yet." }),
	"wiki.reading.stats": wiki("Your Wiki reading", {
		noun: ["phase", "phases"],
		counts: "item",
		empty: "The Wiki has no phase articles yet.",
	}),
	"wiki.feedback.getMine": wiki("Your Wiki feedback", { empty: "You haven't left feedback on a Wiki article yet." }),
	"wiki.article.exportPdf": wiki("Wiki PDF", {
		noun: ["file", "files"],
		empty: "This article is not in your Wiki, or you can't read it.",
	}),
	"documents.listOwned": documents("Documents"),
	"documents.read": documents("Document", { empty: "That document is not in this church, or you can't see it." }),
	"documents.readCoreValuesEvidence": documents("Core values", {
		empty: "No document is marked as your core values yet. Mark one of your written documents in Documents.",
		emptyLinks: [
			{ href: "/documents", label: "Documents" },
			{ href: "/documents/church", label: "Church Documents" },
		],
	}),
	"documents.templates.list": {
		title: "Templates",
		noun: ["template", "templates"],
		icon: "template",
		counts: "template",
		empty: "No template matches.",
	},
	"documents.templates.contextual": {
		title: "Templates that fit",
		noun: ["template", "templates"],
		icon: "template",
		counts: "template",
		empty: "No library template fits that.",
	},
	"documents.templates.get": libraryTemplate("Template"),
	"documents.resolveContext": libraryTemplate("Filled in"),
	"documents.preview": libraryTemplate("Preview"),
	"documents.history.list": madeFiles("Files made", "No file has been made yet."),
	"documents.history.get": madeFiles("File", "That file is not available."),
	"documents.download": madeFiles("Download", "That file is not available to download."),
	"settings.getSection": settings("Settings", "Your seat can't read these settings."),
	"organizations.getProfile": settings("Organization profile", "The profile is not available."),
	"account.getAvatar": {
		title: "Your photo",
		noun: ["photo", "photos"],
		icon: "account",
		counts: "account",
		summary: (result) => (result.rows[0]?.fields.photo === "available" ? "" : "No photo"),
		empty: "You have no account photo.",
	},
	"associations.listInvitations": {
		title: "Link invitations",
		noun: ["invitation", "invitations"],
		icon: "invitation",
		counts: "invitation",
		empty: "No link invitation is waiting.",
	},
	"associations.listCodes": {
		title: "Sign-up codes",
		noun: ["code", "codes"],
		icon: "signup_code",
		counts: "signup_code",
		empty: "No sign-up codes yet.",
	},
	"associations.getHistory": {
		title: "Link history",
		noun: ["entry", "entries"],
		icon: "relationship",
		counts: "relationship",
		empty: "No link is recorded.",
	},
};
const DEFAULT_INVITATION: OpView = {
	title: "Invitation",
	noun: ["template", "templates"],
	icon: "template",
	counts: "template",
	summary: () => "Default wording",
	empty: "Your church hasn’t saved an invitation for this meeting type.",
};
const NEVER_EMAILED = people("No email recorded", {
	empty: "Every live person in this church has had an email from Messages.",
});
const ministries = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["ministry", "ministries"],
	icon: "team",
	counts: "team",
	empty: "No ministry in this church matches, or you can't see it.",
	...rest,
});
const roles = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["role", "roles"],
	icon: "role",
	counts: "role",
	empty: "No role matches, or you can't see it.",
	...rest,
});
const programs = (title: string, rest: Partial<OpView> = {}): OpView => ({
	title,
	noun: ["program", "programs"],
	icon: "training",
	counts: "training",
	empty: "No training program matches, or you can't see it.",
	...rest,
});
const TEAM_VIEWS: Record<string, OpView> = {
	"teams.list": ministries("Ministries"),
	"teams.get": people("Ministry roster", {
		icon: "team",
		shownOnly: true,
		empty: "This ministry has no one serving now.",
	}),
	"teams.searchMembers": people("Serving in ministries", { icon: "team" }),
	"teams.staffingSummary": ministries("Staffing"),
	"teams.personTeamCounts": people("Serving on several ministries", {
		icon: "team",
		empty: "No one serves on that many ministries now.",
	}),
	"teams.staffingFacts": ministries("Staffing facts"),
	"teams.health": ministries("Ministry health"),
	"teams.aggregateHealth": ministries("Ministry health"),
	"teams.trainingMatrix": people("Required training", { icon: "training", shownOnly: true }),
	"teams.readRequiredTrainingParticipants": people("Required training", { icon: "training", shownOnly: true }),
	"teams.previewRequiredTrainingParticipants": people("Proposed required list", { icon: "training", shownOnly: true }),
	"teams.listTraining": programs("Training programs"),
	"teams.personTraining": people("Ministries and training", { icon: "training" }),
	"teams.trainingHistory": {
		title: "Training history",
		noun: ["entry", "entries"],
		icon: "training",
		counts: "activity",
		empty: "This person has no training recorded.",
	},
	"teams.personAssignments": roles("Ministry roles", { empty: "This person holds no ministry role." }),
	"teams.membershipHistory": people("Past members", { icon: "team", empty: "No one has left this ministry." }),
	"teams.history": {
		title: "Ministry history",
		noun: ["change", "changes"],
		icon: "activity",
		counts: "activity",
		empty: "This ministry has no changes recorded.",
	},
	"teams.listRoles": roles("Roles"),
	"teams.leaderCandidates": people("Possible leaders"),
	"teams.orgChart": ministries("Organization view"),
	"teams.exportOrgChart": {
		title: "Organization view",
		noun: ["file", "files"],
		icon: "file",
		counts: "file",
		empty: "The organization view is not available.",
	},
	"teams.listImportTemplates": {
		title: "Ministry templates",
		noun: ["template", "templates"],
		icon: "template",
		counts: "template",
		empty: "No ministry template is available.",
	},
	"teams.previewTemplateImport": {
		title: "Import preview",
		noun: ["template", "templates"],
		icon: "template",
		counts: "template",
		empty: "Nothing to import.",
	},
	"teams.listResponsibilities": {
		title: "Responsibilities",
		noun: ["responsibility", "responsibilities"],
		icon: "responsibility",
		counts: "responsibility",
		empty: "This ministry has no responsibilities yet.",
	},
	"teams.previewResponsibilities": {
		title: "Suggested responsibilities",
		noun: ["suggestion", "suggestions"],
		icon: "responsibility",
		counts: "template",
		empty: "No Playbook responsibilities are waiting for this ministry.",
	},
	"teams.listMeetings": {
		title: "Team meetings",
		noun: ["meeting", "meetings"],
		icon: "meeting",
		counts: "meeting",
		empty: "This ministry has no team meetings.",
	},
};
Object.assign(VIEWS, TEAM_VIEWS);

export const FALLBACK = { title: "Records", noun: ["record", "records"] } as const;
const fallback: OpView = {
	...FALLBACK,
	icon: "file",
	counts: "person",
	empty: "Nothing in this church matches, or you can't see it.",
};
function localName(local: string, zone: string | null) {
	const [, date, time] = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(local) ?? [];
	if (!date || !time) return local;
	return `${dayText(date, { weekday: "short" })}, ${clockText(date, time, zone ?? undefined)}`;
}
const DATE_STATUS: Record<string, string> = {
	ambiguous: "Happens twice",
	nonexistent: "Skipped by the clocks",
	invalid_date: "Not a date",
};
const RESULT: Record<string, string> = {
	waiting: "Waiting for its send time",
	checking: "Result still being checked",
	sent: "Sent, delivery not confirmed yet",
	delivered: "Delivered",
	opened: "Delivered, open recorded",
	bounced: "Bounced",
	failed: "Not sent",
	cancelled: "Cancelled",
	unsubscribed: "Unsubscribed, not sent",
	"marked as a child": "Not sent: marked as a child",
	"sent to a parent or guardian instead": "Sent to a parent or guardian instead",
};
const CAN_EMAIL: Record<string, string> = {
	can_email: "Can get email",
	no_address: "No email address",
	unsubscribed: "Unsubscribed from this church's email",
	"marked as a child": "Marked as a child, so no email goes to them",
	"sent to a parent or guardian instead": "Email goes to a parent or guardian instead",
};
const MESSAGE_STATE: Record<string, string> = {
	draft: "Draft",
	scheduled: "Scheduled",
	held: "Held",
	sending: "Sending",
	sent: "Sent",
	cancelled: "Cancelled",
	failed: "Failed",
	unknown: "Not confirmed",
};
const HOUSEHOLD_DETAIL = new Set(["people.getHousehold", "people.getHouseholdMembers"]);
const ROLE: Record<string, string> = { head: "Head", spouse: "Spouse", child: "Child", other: "Other" };
const SKILL: Record<string, string> = {
	worship: "Worship",
	tech: "Tech",
	admin: "Admin",
	teaching: "Teaching",
	hospitality: "Hospitality",
	leadership: "Leadership",
	other: "Other",
};
const LEVEL: Record<string, string> = {
	beginner: "Beginner",
	intermediate: "Intermediate",
	advanced: "Advanced",
	expert: "Expert",
};
const ACTION: Record<string, string> = { created: "Added to People", updated: "Details changed" };
const SUGGESTED: Record<string, string> = {
	create: "Ready to add",
	create_and_review: "Add, then review the possible duplicate",
	skip: "Skip suggested",
};
const PROBLEM: Record<string, string> = {
	name_required: "Name required",
	invalid_email: "Email not valid",
	too_long: "Value too long",
	invalid_source: "Source not recognized",
	column_count: "Wrong number of columns",
};
const RECEIPT: Record<string, string> = {
	complete: "Import complete",
	partial: "Import partly complete",
	in_progress: "Import in progress",
};
const ROW_OUTCOME: Record<string, string> = {
	created: "Added",
	skipped: "Skipped",
	remaining: "Not added yet",
};

const text = (value: unknown) => (typeof value === "string" && value ? value : null);
const LOCAL_START = /^[A-Z][a-z]{2} (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(?: (\S+))?$/;
const LONG_START = /^([A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}), \d{4}, (\d{1,2}:\d{2} [AP]M \S+)$/;
const startsText = (value: unknown, churchZone?: string) => {
	const [, named, clock] = (typeof value === "string" && LONG_START.exec(value)) || [];
	if (named && clock) return `${named} at ${clock}`;
	const m = typeof value === "string" ? LOCAL_START.exec(value) : null;
	const day = m?.[1];
	if (!m || !day) return text(value);
	return zonedText(
		`${dayText(day, { weekday: "short", year: "never" })} at ${clockText(day, m[2] ?? "", m[3])}`,
		churchZone,
	);
};
const STAMP = new RegExp(`^(\\d{4}-\\d{2}-\\d{2}) (${CLOCK}) (\\S+)$`);
const stampText = (value: unknown) => {
	const [, date, time, zone] = (typeof value === "string" && STAMP.exec(value)) || [];
	return date && time ? `${date}, ${clockText(date, time, zone)}` : text(value);
};
const finished = (value: unknown, churchZone?: string) => zonedText(text(value) ?? "", churchZone) || null;
const num = (value: unknown) =>
	typeof value === "number" ? value : typeof value === "string" && value !== "" ? Number(value) : Number.NaN;
const joined = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ") || null;
const stage = (value: unknown) => (typeof value === "string" ? (STAGE_LABEL[value as StageValue] ?? value) : null);
const words = (value: string) => {
	const s = value.replaceAll("_", " ");
	return s.charAt(0).toUpperCase() + s.slice(1);
};
const label = (table: Record<string, string>, value: unknown) =>
	typeof value === "string" && value ? (table[value] ?? words(value)) : null;
const phaseDay = (value: unknown) =>
	typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dayText(value) : null;
const ENTRY: Record<string, string> = {
	creation: "Started in",
	initial_declaration: "Declared as",
	movement: "Moved to",
	launch_sunday: "Held",
	launch_date: "",
};
const CRITERION: Record<string, string> = {
	Met: "Met",
	"Not met": "Not met",
	Unknown: "Unknown",
	"Not tracked": "Not tracked",
	met: "Met",
	"not met": "Not met",
	"no data yet": "No data yet",
	"not tracked": "Not tracked",
};
const SIGNAL_KIND: Record<string, string> = {
	answered: "Recorded",
	corrected: "Corrected",
	retracted: "Retracted",
	reaffirmed: "Still true",
};
const ANSWER: Record<string, string> = { yes: "Yes", not_yet: "Not yet" };
const categoryText = (value: unknown) =>
	typeof value === "string" ? (CATEGORY_TEXT[value as keyof typeof CATEGORY_TEXT]?.label ?? words(value)) : null;
const civilDay = (value: unknown) =>
	typeof value === "string" && localDate.safeParse(value).success ? dayText(value) : null;
const day = (value: unknown) => {
	const local = typeof value === "string" ? STAMP.exec(value) : null;
	if (local) return civilDay(local[1]);
	const at = typeof value === "string" ? new Date(value) : null;
	return at && !Number.isNaN(at.getTime())
		? at.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
		: null;
};

const LOCAL_DAY = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})(?:[ T](${CLOCK})(?: (\\S+))?)?`);
const localDay = (value: unknown) => {
	const m = typeof value === "string" ? LOCAL_DAY.exec(value) : null;
	if (!m || !localDate.safeParse(m[1]).success) return null;
	const date = dayText(m[1] ?? "", { year: "never" });
	return m[2] ? `${date}, ${clockText(m[1] ?? "", m[2], m[3])}` : date;
};
const due = (value: unknown) => (localDay(value) ? `Due ${localDay(value)}` : null);
const owners = (value: unknown) => {
	const names = text(value);
	return names === "you" ? "Yours" : names;
};
const TASK_STATUS: Record<string, string> = {
	not_started: "Not started",
	in_progress: "In progress",
	blocked: "Blocked",
	complete: "Complete",
	no_longer_needed: "No longer needed",
};
const OBLIGATION_STATE: Record<string, string> = {
	open: "Open",
	complete: "Complete",
	no_longer_needed: "No longer needed",
	superseded: "Replaced",
};
const OUTCOME: Record<string, string> = {
	contacted: "Conversation",
	attempted_no_contact: "Attempt, no conversation",
	administrative_completion: "Admin completion",
	no_longer_needed: "No longer needed",
};
const CHANNEL: Record<string, string> = CHANNEL_LABEL;
const CONVERSATION_BY: Record<string, string> = {
	phone: "Call",
	text: "Text",
	in_person: "In person",
	video: "Video call",
	email: "Email",
};
const ROLE_WORD: Record<string, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const CATEGORY: Record<string, string> = CATEGORY_LABEL;
const COVERAGE: Record<string, string> = {
	needs_owner: "Follow-up needs an owner",
	uncovered: "No open follow-up",
};
const capital = (value: unknown) => {
	const s = text(value);
	return s ? s.charAt(0).toUpperCase() + s.slice(1) : null;
};
const keyWords = (value: string) =>
	/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(value) ? words(value.replaceAll("-", " ")) : value;

type RowMark =
	| { kind: "stage"; stage: string }
	| { kind: "match"; exact: boolean }
	| { kind: "status"; text: string; warn: boolean }
	| null;
export type RowView = {
	key: string;
	name: string;
	line: string | null;
	mark: RowMark;
	avatar: Exclude<Kind, "import"> | null;
	photoFor: string | null;
	href: string | null;
	details?: { label: string; value: string }[];
	download?: true;
	newTab?: true;
	file?: string;
	quote?: string;
	preview?: TemplateFill;
	ownPhoto?: true;
	invitation?: string;
	signupCode?: string;
	people?: string[];
	peopleShown?: string;
};
export type TemplateFill = {
	templateId: string;
	title: string;
	format: "pdf" | "docx" | "xlsx";
	overrides: Record<string, string>;
	meetingId: string | null;
	page: { width: number; height: number } | null;
};
export type CardView = {
	title: string;
	summary: string;
	icon: Glyph;
	lead: RowView | null;
	rows: RowView[];
	facts: string[];
	links: { href: string; label: string }[];
	whole: boolean;
	showAll: { href: string; label: string } | null;
};

const peopleListFilters = z.strictObject({
	search: z.string().optional(),
	stages: z.array(z.enum(STAGES)).optional(),
	adultClassification: z.enum(CLASSIFICATIONS).optional(),
	page: z.unknown().optional(),
	limit: z.unknown().optional(),
});
function peopleListHref(input: unknown): string | null {
	const filters = peopleListFilters.safeParse(input);
	if (!filters.success) return null;
	const { search = "", stages = [], adultClassification = null } = filters.data;
	return `/people${querySearch({ ...parseQuery(new URLSearchParams()), search: search.trim(), stages, classification: adultClassification })}`;
}

const WIKI_READING = new Set(["wiki.reading.resume", "wiki.bookmarks.list", "wiki.reading.recent"]);
const WIKI_VOTE: Record<string, string> = {
	helpful: "You found it helpful",
	unhelpful: "You found it not helpful",
	none: "No feedback from you",
};
function wikiLine(operation: string, { label, fields }: SourceRow): string | null {
	if (operation === "wiki.tableOfContents") return label;
	if (operation === "wiki.feedback.getMine") return WIKI_VOTE[String(fields.vote)] ?? null;
	if (operation === "wiki.articleNeighbors")
		return joined(
			fields.relation === "previous" ? "Previous" : fields.relation === "next" ? "Next" : "Related",
			text(fields.section),
		);
	return null;
}
const TASK_DUE: Record<string, string> = {
	overdue: "overdue",
	today: "due today or overdue",
	this_week: "due in the next 7 days or overdue",
	undated: "without a due date",
};
function noTasks(facts: Record<string, unknown>) {
	const filters = [
		facts.mine === true ? "assigned to you" : null,
		typeof facts.due === "string" ? (TASK_DUE[facts.due] ?? null) : null,
		typeof facts.search === "string" ? `matching “${facts.search}”` : null,
		facts.narrowed === true ? "with the status or category asked for" : null,
	].filter((f) => f !== null);
	const only = facts.followUps === "only";
	const apart = facts.followUps === "exclude";
	if (!filters.length)
		return `This church has no open ${only ? "follow-ups" : apart ? "tasks apart from follow-ups" : "tasks"}.`;
	return `${only ? "No follow-up" : "None"} ${filters.join(" and ")}${apart ? ", leaving out follow-ups" : ""}.`;
}
function emptyText(view: OpView, operation: string, facts: Record<string, unknown>): string {
	if (operation === "tasks.list") return noTasks(facts);
	if (operation === "associations.listCodes" && text(facts.refused)) return String(facts.refused);
	if (operation === "wiki.contextGuide" && text(facts.page)) return `${String(facts.page)} has no guide.`;
	if (operation === "wiki.articles.list" && text(facts.section))
		return facts.sectionFound === false
			? `The Wiki has no section called ${String(facts.section)}.`
			: `The Wiki has no articles in ${String(facts.section)}.`;
	if (operation === "wiki.referenceExcerpt" && text(facts.unknownSection))
		return `This article has no section called ${String(facts.unknownSection)}.`;
	if (facts.own === true && view.counts === "document") return "No document of yours matches.";
	return view.empty;
}
function wikiFacts(operation: string, facts: Record<string, unknown>): string[] {
	if (operation === "wiki.navigation") return [`${counted(num(facts.articles), "article")} in all.`];
	if (operation === "wiki.articleNeighbors")
		return [
			...(facts.firstArticle === true ? ["This is the first article. Nothing comes before it."] : []),
			...(facts.lastArticle === true ? ["This is the last article. Nothing comes after it."] : []),
		];
	if (operation === "wiki.reading.stats")
		return [
			`${num(facts.articlesRead)} of ${counted(num(facts.articlesTotal), "article")} read.`,
			num(facts.discoveryTotal) > 0
				? `Discovery reading: ${num(facts.discoveryRead)} of ${counted(num(facts.discoveryTotal), "article")} read${facts.discoveryComplete === true ? ", complete" : ""}.`
				: "There is no Discovery reading yet.",
		];
	return [];
}

const plainExcerpt = (excerpt: string) =>
	excerpt
		.replace(/<\/?[A-Za-z][^>]*>/g, "")
		.replace(/^#{1,6}\s+/gm, "")
		.replace(/\*\*|__|`/g, "")
		.replace(/^[ \t]*\|[ \t|:]*-[ \t|:-]*\|[ \t]*\n?/gm, "")
		.replace(/^[ \t]*\|(.*)\|[ \t]*$/gm, (_, row: string) =>
			row
				.split("|")
				.map((cell) => cell.trim())
				.filter(Boolean)
				.join(" · "),
		)
		.replace(/\n{3,}/g, "\n\n")
		.trim();

function activityLine(fields: Record<string, unknown>) {
	const stageChange = fields.from && fields.to ? `${stage(fields.from)} → ${stage(fields.to)}` : null;
	const home =
		fields.householdFrom || fields.householdTo
			? `${text(fields.householdFrom) ?? "No household"} → ${text(fields.householdTo) ?? "No household"}`
			: null;
	return joined(stageChange, home, day(fields.occurredAt));
}

const corrected = z.array(z.object({ field: z.string(), old: z.unknown(), new: z.unknown() }));
function correctionDetails(value: unknown) {
	let raw: unknown = null;
	try {
		raw = typeof value === "string" ? JSON.parse(value) : null;
	} catch {}
	const parsed = corrected.safeParse(raw);
	return parsed.success
		? parsed.data.map((c) => ({
				label: correctedFieldLabel(c.field),
				value: `${correctedValueText(c.old)} → ${correctedValueText(c.new)}`,
			}))
		: undefined;
}
const detail = (field: string, value: unknown) => {
	const v = valueText(field, value);
	return v ? { label: fieldLabel(field), value: v } : null;
};
const details = (...items: ({ label: string; value: string } | null)[]) =>
	items.filter((x): x is { label: string; value: string } => x !== null);
function recordRow(row: SourceRow, plain: Pick<RowView, "key" | "mark" | "href" | "photoFor">): RowView {
	const f = row.fields;
	const judged = (k: string, score: boolean) =>
		detail(
			k,
			score ? { score: Number(f[k]), notes: f[`${k}Notes`] ?? null } : { rating: f[k], notes: f[`${k}Notes`] ?? null },
		);
	switch (f.record) {
		case "interview":
			return {
				...plain,
				name: `Interview on ${valueText("occurredOn", f.occurredOn) ?? "an unknown date"}`,
				line: valueText("result", f.result),
				avatar: "record",
				details: details(
					...interviewCriteria.map((k) => judged(k, false)),
					detail("result", f.result),
					detail("nextSteps", f.nextSteps),
				),
			};
		case "assessment":
			return {
				...plain,
				name: `4 C's on ${valueText("occurredOn", f.occurredOn) ?? "an unknown date"}`,
				line: typeof f.total === "string" ? `Total ${f.total} of 20` : null,
				avatar: "record",
				details: details(...fourCs.map((k) => judged(k, true)), detail("total", f.total)),
			};
		case "commitment_status":
			return {
				...plain,
				name: `Commitment: ${valueText("commitment", f.state) ?? "Not recorded"}`,
				line: f.effectiveOn ? `Since ${valueText("effectiveOn", f.effectiveOn)}` : null,
				avatar: "record",
			};
		case "commitment":
			return {
				...plain,
				name: `${valueText("kind", f.kind) ?? "Commitment"} card, signed ${valueText("occurredOn", f.occurredOn) ?? ""}`.trim(),
				line: joined(f.voided === true ? "Voided" : null, f.document === "attached" ? "Signed document on file" : null),
				avatar: "record",
				details: details(detail("witness", f.witness), detail("cardNotes", f.notes)),
			};
		case "commitment_document":
			return {
				...plain,
				name: "Download the signed document",
				line: joined(
					text(f.mediaType) === "application/pdf" ? "PDF" : text(f.mediaType) ? "Image" : null,
					num(f.byteCount) > 0 ? `${Math.max(1, Math.round(num(f.byteCount) / 1024))} KB` : null,
				),
				avatar: "file",
				href: text(f.href),
				download: true,
			};
	}
	return { ...plain, name: row.label, line: null, avatar: "record" };
}

const overridesIn = z.record(z.string(), z.string());
function templateFill(row: SourceRow): TemplateFill | undefined {
	const f = row.fields;
	if (f.rendered !== true || typeof f.overrides !== "string") return undefined;
	const overrides = overridesIn.safeParse(JSON.parse(f.overrides));
	const width = num(f.pageWidth);
	const height = num(f.pageHeight);
	return overrides.success
		? {
				templateId: row.id,
				title: row.label,
				format: f.format === "xlsx" || f.format === "docx" ? f.format : "pdf",
				overrides: overrides.data,
				meetingId: text(f.meetingId),
				page: width > 0 && height > 0 ? { width, height } : null,
			}
		: undefined;
}
const SETTING_LABEL: Record<string, string> = {
	name: "Name",
	email: "Sign-in email",
	street: "Street",
	city: "City",
	stateProvince: "State or province",
	country: "Country",
	description: "Description",
	contactEmail: "Contact email",
	contactPhone: "Contact phone",
	statementOfFaith: "Statement of faith",
	gatheringMilestone: "Gathering milestone",
	timeZone: "Time zone",
	schedule: "Goes out",
	warningDays: "Warning after",
	alertDays: "Alert after",
};
const settingDetails = (fields: Record<string, unknown>) =>
	Object.entries(SETTING_LABEL).flatMap(([key, label]) => {
		const value = fields[key];
		if (value === undefined) return [];
		const shown =
			typeof value === "number"
				? counted(value, "day")
				: key === "timeZone"
					? valueText("timeZone", value)
					: (text(value) ?? "Not set");
		return [{ label, value: shown ?? "Not set" }];
	});

function rowView(operation: string, row: SourceRow, churchZone?: string): RowView {
	const { fields } = row;
	const key = `${row.kind}:${row.id}`;
	const plain = { key, mark: null, href: null, photoFor: null } as const;
	switch (row.kind) {
		case "household": {
			const members = num(fields.memberCount);
			return {
				...plain,
				name: row.label,
				line: joined(text(fields.city), Number.isFinite(members) ? counted(members, "member") : null),
				avatar: "household",
			};
		}
		case "tag": {
			const linked = num(fields.linkedPeople);
			return {
				...plain,
				name: row.label,
				line: Number.isFinite(linked) ? counted(linked, "person", "people") : null,
				avatar: "tag",
			};
		}
		case "skill":
			return {
				...plain,
				name: row.label,
				line: joined(label(SKILL, fields.category), label(LEVEL, fields.proficiency)),
				avatar: "skill",
			};
		case "activity": {
			if (operation === "launch.readJournal")
				return {
					...plain,
					href: "/launch",
					name: row.label,
					line: joined(
						fields.change === "date" ? `${text(fields.from) ?? "No date"} → ${text(fields.to) ?? "No date"}` : null,
						joined(text(fields.by), text(fields.on)),
					),
					avatar: "activity",
				};
			if (operation === "dashboard.activity")
				return {
					...plain,
					href: text(fields.href),
					name: row.label,
					line: joined(text(fields.by), finished(fields.when, churchZone)),
					avatar: "activity",
				};
			const kind = fields.kind;
			const name =
				kind === "note"
					? "Note added"
					: kind === "note_removed"
						? "Note removed"
						: kind === "stage_changed"
							? "Stage changed"
							: (ACTION[String(fields.action)] ?? words(String(fields.action ?? row.label)));
			return { ...plain, name, line: activityLine(fields), avatar: "activity" };
		}
		case "file": {
			if (operation.startsWith("documents."))
				return {
					...plain,
					name: row.label,
					line: joined(
						text(fields.format),
						text(fields.madeAt) ? `Made ${day(String(fields.madeAt))}` : null,
						text(fields.fromDocument),
						num(fields.size) > 0 ? `${Math.max(1, Math.round(num(fields.size) / 1024))} KB` : null,
					),
					mark: { kind: "status", text: "Ready", warn: false },
					avatar: "file",
					href: text(fields.href) ?? text(fields.documentLink),
					...(text(fields.href) && { download: true as const }),
				};
			if (operation === "people.previewImport")
				return {
					...plain,
					name: "Your file",
					line: joined(
						counted(num(fields.valid) || 0, "valid row"),
						counted(num(fields.invalid) || 0, "invalid row"),
						num(fields.existingDuplicates) > 0 ? counted(num(fields.existingDuplicates), "possible duplicate") : null,
					),
					avatar: "file",
				};
			if (operation === "people.getImportReceipt")
				return {
					...plain,
					name: RECEIPT[row.label] ?? words(row.label),
					line: joined(
						`${num(fields.created) || 0} added`,
						`${num(fields.skipped) || 0} skipped`,
						`${num(fields.failed) || 0} failed`,
						num(fields.remaining) > 0 ? `${num(fields.remaining)} not added yet` : null,
						finished(fields.importedAt, churchZone),
					),
					avatar: "file",
				};
			const columns = text(fields.columns)?.trim().split(",").length ?? null;
			return {
				...plain,
				name: row.label,
				line: columns ? counted(columns, "column") : null,
				avatar: "file",
			};
		}
		case "import": {
			const name = `Row ${row.id}`;
			if (operation === "people.getImportReceipt") {
				const personId = text(fields.personId);
				const failed = fields.status === "failed";
				return {
					key,
					name,
					line: failed ? (text(fields.reason) ?? "Not valid") : null,
					mark: {
						kind: "status",
						text: failed ? "Failed" : (ROW_OUTCOME[String(fields.status)] ?? "Unknown"),
						warn: failed,
					},
					avatar: null,
					photoFor: null,
					href: personId ? `/people/${personId}` : null,
				};
			}
			if (fields.status === "invalid")
				return {
					...plain,
					name,
					line: joined(
						...String(fields.problems ?? "")
							.split(",")
							.filter(Boolean)
							.map((code) => PROBLEM[code] ?? words(code)),
					),
					mark: { kind: "status", text: "Invalid", warn: true },
					avatar: null,
				};
			const twin = text(fields.withinFileDuplicateOf);
			return {
				...plain,
				name,
				line: joined(row.label, twin ? `Same as row ${twin}` : null, SUGGESTED[String(fields.suggested)] ?? null),
				avatar: null,
			};
		}
		case "team": {
			if (operation === "tasks.relationOptions") return { ...plain, name: row.label, line: "Team", avatar: "team" };
			const percent = (v: unknown) => (typeof v === "number" ? `${v}%` : null);
			const health =
				"staffingPercent" in fields
					? joined(
							`Staffing ${percent(fields.staffingPercent) ?? "unknown"}`,
							`Training ${percent(fields.trainingPercent) ?? "unknown"}`,
							`Attendance ${percent(fields.attendancePercent) ?? "unknown"}`,
							typeof fields.windowFrom === "string" && typeof fields.windowTo === "string"
								? `${civilDay(fields.windowFrom)} – ${civilDay(fields.windowTo)}`
								: null,
						)
					: null;
			const staffing =
				typeof fields.roles === "number"
					? joined(
							`${fields.filledRoles} of ${counted(fields.roles, "role")} filled`,
							counted(Number(fields.people), "person", "people"),
						)
					: null;
			const leader =
				fields.leaderStatus === "none"
					? "No leader"
					: fields.leaderStatus === "unavailable"
						? "Leader unavailable"
						: text(fields.leader)
							? `Led by ${fields.leader}`
							: null;
			const composite = fields.composite;
			return {
				...plain,
				name: row.label,
				line:
					health ??
					joined(
						leader,
						staffing ?? (typeof fields.people === "number" ? counted(fields.people, "person", "people") : null),
					),
				mark:
					"composite" in fields
						? {
								kind: "status",
								text: typeof composite === "number" ? `Composite ${composite}` : "Unknown",
								warn: false,
							}
						: fields.leaderStatus === "none"
							? { kind: "status", text: "No leader", warn: true }
							: fields.archived === true
								? { kind: "status", text: "Archived", warn: false }
								: null,
				avatar: "team",
				href: operation === "teams.staffingFacts" ? null : `/ministries/${row.id}`,
			};
		}
		case "role":
			return {
				...plain,
				name: row.label,
				line: joined(
					text(fields.team),
					text(fields.filledBy) ? `Filled by ${fields.filledBy}` : null,
					text(fields.since) ? `Since ${civilDay(fields.since)}` : null,
					text(fields.ended) ? `Ended ${civilDay(fields.ended)}` : null,
				),
				mark:
					fields.open === true
						? { kind: "status", text: "Open", warn: true }
						: fields.retired === true
							? { kind: "status", text: "Retired", warn: false }
							: fields.current === false
								? { kind: "status", text: "Past", warn: false }
								: null,
				avatar: "role",
			};
		case "training":
			return {
				...plain,
				name: row.label,
				line:
					typeof fields.of === "number"
						? `${fields.complete} of ${fields.of} finished`
						: fields.required === false && fields.requiredPeople === 0
							? null
							: typeof fields.requiredPeople === "number"
								? joined(
										`${fields.finished} of ${counted(fields.requiredPeople, "required person", "required people")} finished`,
										fields.churchWide === true ? "Church-wide" : null,
									)
								: typeof fields.people === "number"
									? counted(fields.people, "person", "people")
									: null,
				mark: fields.required === false ? { kind: "status", text: "Optional", warn: false } : null,
				avatar: "training",
			};
		case "responsibility":
			return {
				...plain,
				name: row.label,
				line: text(fields.doneOn) ? `Done ${civilDay(fields.doneOn)}` : null,
				mark: fields.done === true ? { kind: "status", text: "Done", warn: false } : null,
				avatar: "responsibility",
			};
		case "template":
			if (operation.startsWith("tasks.")) return templateView(operation, row, key);
			if (operation === "documents.preview")
				return {
					...plain,
					name: row.label,
					line: fields.rendered === true ? "Nothing is saved yet" : "No preview to show",
					avatar: "template",
					preview: templateFill(row),
				};
			if (operation.startsWith("documents.") && operation !== "documents.templates.list")
				return {
					...plain,
					name: row.label,
					line: joined(text(fields.about), text(fields.formats), text(fields.notice)),
					avatar: "template",
				};
			if (operation.startsWith("documents."))
				return {
					...plain,
					name: row.label,
					line: joined(typeof fields.version === "string" ? `Version ${fields.version}` : null, text(fields.notice)),
					avatar: "template",
				};
			return {
				...plain,
				name: row.label,
				line:
					"origin" in fields
						? fields.origin === "system"
							? "System template · copy it to edit"
							: "Church template"
						: fields.alreadyHere === true
							? joined("Already here", text(fields.newRoles) ? `Adds ${fields.newRoles}` : "Nothing new")
							: joined(text(fields.newRoles) ? `Adds ${fields.newRoles}` : null, text(fields.roles)),
				avatar: "template",
			};
		case "message":
			if (operation === "communication.forMeeting")
				return {
					...plain,
					name: row.label,
					line: joined(
						label(MESSAGE_STATE, fields.state) ?? text(fields.state),
						text(fields.sentAt)
							? `Sent ${stampText(fields.sentAt)}`
							: text(fields.scheduledFor)
								? `Sends ${stampText(fields.scheduledFor)}`
								: null,
					),
					avatar: null,
				};
			if (typeof fields.result === "string")
				return {
					...plain,
					name: row.label,
					line: joined(RESULT[fields.result] ?? fields.result, text(fields.sentAt)),
					avatar: null,
				};
			if (typeof fields.results === "string")
				return { ...plain, name: row.label, line: joined(text(fields.sentAt), fields.results), avatar: null };
			if ("tooSoon" in fields)
				return {
					...plain,
					name: row.label,
					line: fields.tooSoon ? `Can resend from ${text(fields.resendFrom)}` : joined("Sent", text(fields.sentAt)),
					avatar: null,
				};
			return {
				...plain,
				name: row.label,
				line:
					typeof fields.sendsAtInstant === "string" && typeof fields.zone === "string"
						? `Sends ${sendTimeShort({ at: fields.sendsAtInstant, zone: fields.zone })}`
						: "Draft",
				avatar: null,
			};
		case "task":
			return taskView(operation, row, key);
		case "tally": {
			if (operation === "communication.deliveryTotals")
				return {
					...plain,
					name: row.label,
					line: joined(
						`Sent ${num(fields.sent)} of ${num(fields.recipients)}`,
						`Delivered ${num(fields.delivered)}`,
						`Opened ${num(fields.opened)}`,
						`Bounced ${num(fields.bounced)}`,
						`Failed ${num(fields.failed)}`,
						`Unsubscribed ${num(fields.unsubscribed)}`,
						`Still being checked ${num(fields.stillChecking)}`,
						text(fields.asOf) ? `As of ${stampText(fields.asOf)}` : null,
					),
					avatar: "tally",
				};
			const n = num(fields.count);
			const done = num(fields.complete);
			return {
				...plain,
				name: row.id === "checklist" ? "Checklist items" : (label(TASK_STATUS, row.label) ?? ""),
				line: Number.isFinite(done)
					? `${done.toLocaleString()} of ${counted(n || 0, "item")} done`
					: counted(n || 0, "task"),
				avatar: "tally",
			};
		}
		case "history":
			if (operation === "mail.suppression.listForSelf")
				return {
					...plain,
					name: "Restored",
					line: joined(stampText(fields.at), text(fields.by) ? `By ${fields.by}` : null, text(fields.reason)),
					avatar: "history",
				};
			return {
				...plain,
				name: fields.from ? `${label(TASK_STATUS, fields.from)} → ${label(TASK_STATUS, fields.to)}` : "Created",
				line: joined(
					day(fields.occurredAt),
					text(fields.by) ? `By ${fields.by}` : null,
					text(fields.mergedBy) ? `Merge by ${fields.mergedBy}` : null,
					text(fields.unmergedBy) ? `Unmerge by ${fields.unmergedBy}` : null,
				),
				avatar: "history",
			};
		case "follow_up":
			return followUpView(operation, row, key);
		case "contact": {
			const outcome = String(fields.outcome ?? row.label);
			const by = CONVERSATION_BY[String(fields.channel)];
			const personId = text(fields.personId);
			return {
				key,
				name: outcome === "contacted" ? (by ? `${by}: conversation` : "Conversation") : (label(OUTCOME, outcome) ?? ""),
				line: joined(
					day(fields.occurredAt),
					outcome === "contacted" ? null : label(CHANNEL, fields.channel),
					text(fields.recordedBy) ? `Recorded by ${fields.recordedBy}` : null,
				),
				mark:
					fields.state === "corrected"
						? { kind: "status", text: "Corrected", warn: false }
						: fields.state === "voided"
							? { kind: "status", text: "Withdrawn", warn: false }
							: null,
				avatar: "contact",
				photoFor: null,
				href: personId ? `/people/${personId}` : null,
			};
		}
		case "account":
			if (operation === "account.getAvatar")
				return {
					...plain,
					name: row.label,
					line: fields.photo === "available" ? "Your account photo" : "No photo. Your initials show instead.",
					avatar: fields.photo === "available" ? null : "person",
					...(fields.photo === "available" && { ownPhoto: true as const }),
				};
			return {
				...plain,
				name: row.label,
				line: joined(
					fields.you === true ? "You" : null,
					label(ROLE_WORD, fields.role),
					fields.canOwnFollowUps === true
						? "Can own follow-ups"
						: fields.canOwnFollowUps === false
							? "Can't own follow-ups"
							: null,
					fields.canTakeThem === true ? "Can take them" : null,
				),
				avatar: "person",
			};
		case "record":
			return recordRow(row, plain);
		case "merge": {
			const blocked = text(fields.blocked);
			return {
				...plain,
				name: row.label,
				line: blocked
					? null
					: joined(
							text(fields.moves) ? `Moves over: ${text(fields.moves)}` : null,
							text(fields.movesBack) ? `Moves back: ${text(fields.movesBack)}` : null,
							fields.status === "merged" ? "Merged into another person" : null,
						),
				mark: blocked ? { kind: "status", text: "Can't run", warn: true } : null,
				avatar: "merge",
				details: blocked ? [{ label: "Why", value: blocked }] : undefined,
			};
		}
		case "correction":
			return {
				...plain,
				name: `${words(String(fields.recordType ?? "Record"))} corrected ${day(fields.correctedAt) ?? ""}`.trim(),
				line: text(fields.reason),
				avatar: "correction",
				details: correctionDetails(fields.changes),
			};
		case "phase": {
			if (fields.current === true && operation === "phases.readHistory")
				return {
					...plain,
					name: row.label,
					line: joined("Current phase", phaseDay(fields.since) ? `since ${phaseDay(fields.since)}` : null),
					mark: { kind: "status", text: "Now", warn: false },
					avatar: "phase",
				};
			if (typeof fields.entry === "string")
				return {
					...plain,
					name: `${ENTRY[fields.entry] ?? words(fields.entry)} ${row.label}`.trim(),
					line: joined(
						phaseDay(fields.toDate) ? `to ${phaseDay(fields.toDate)}` : null,
						text(fields.reason),
						text(fields.by),
						phaseDay(fields.on),
					),
					mark: fields.direction === "backward" ? { kind: "status", text: "Backward", warn: true } : null,
					avatar: "phase",
				};
			if (operation === "phases.readReadiness" || operation === "intelligence.readExitCriteria")
				return {
					...plain,
					name: row.label,
					line: text(fields.next) ? `Before ${text(fields.next)}` : "Final phase",
					avatar: "phase",
				};
			const criteria = text(fields.exitCriteria)?.split("; ").length ?? 0;
			return {
				...plain,
				name: `${text(fields.phase) ?? ""} ${row.label}`.trim(),
				line: criteria ? counted(criteria, "exit criterion", "exit criteria") : "Final phase",
				avatar: "phase",
			};
		}
		case "criterion": {
			const status = CRITERION[String(fields.status)];
			return { ...plain, name: row.label, line: joined(status ?? null, text(fields.reading)), avatar: "criterion" };
		}
		case "signal":
			if (operation === "intelligence.readAssessmentHistory")
				return {
					...plain,
					name: row.label,
					line: joined(
						text(fields.value),
						`Measured ${String(fields.measuredOn)}, formula ${String(fields.formulaVersion)}`,
					),
					mark: { kind: "status", text: String(fields.standing), warn: fields.standing === "Attention" },
					avatar: "signal",
				};
			if (operation === "signals.getHistory")
				return {
					...plain,
					name: row.label,
					line: joined(
						SIGNAL_KIND[String(fields.kind)] ?? null,
						ANSWER[String(fields.value)] ?? null,
						phaseDay(fields.asOf) ? `as of ${phaseDay(fields.asOf)}` : null,
						text(fields.by),
					),
					avatar: "signal",
				};
			return {
				...plain,
				name: row.label,
				line: joined(text(fields.description), fields.reaffirms === true ? "Renew every 30 days" : null),
				avatar: "signal",
			};
		case "meeting": {
			if (operation === "tasks.relationOptions")
				return { ...plain, name: row.label, line: "Meeting", avatar: "meeting", href: `/meetings/${row.id}` };
			if (!operation.startsWith("meetings."))
				return {
					...plain,
					name: row.label,
					line: text(fields.startsAt)
						? startsText(fields.startsAt, churchZone)
						: joined(civilDay(fields.date), text(fields.status) ? words(String(fields.status)) : null),
					avatar: "meeting",
					href: `/meetings/${row.id}`,
				};
			const status = text(fields.status);
			if (typeof fields.print === "string")
				return { ...plain, name: "Print agenda", line: row.label, avatar: "meeting", href: fields.print, newTab: true };
			if (operation === "meetings.readAgenda")
				return {
					...plain,
					name: row.label,
					line: "Printing is for Vision Meeting agendas",
					avatar: "meeting",
					href: `/meetings/${row.id}`,
				};
			return {
				...plain,
				name: row.label,
				line: joined(finished(fields.when, text(fields.zone) ?? churchZone), text(fields.venue)),
				mark: status === "cancelled" ? { kind: "status", text: "Cancelled", warn: true } : null,
				avatar: "meeting",
				href: `/meetings/${row.id}`,
			};
		}
		case "venue":
			return {
				...plain,
				name: row.label,
				line: joined(text(fields.address), fields.active === false ? "Archived" : null),
				avatar: "venue",
			};
		case "item":
			return {
				...plain,
				href:
					operation === "wiki.navigation"
						? "/wiki"
						: /^(dashboard|feedback|organizationIntelligence|oversight)\.|\.readColdStartGuidance$/.test(operation)
							? text(fields.href)
							: null,
				name: row.label,
				line: itemLine(operation, fields),
				mark: itemMark(operation, fields),
				avatar: null,
			};
		case "seat":
			return {
				...plain,
				href: "/settings/seats",
				name: row.label,
				line: joined(text(fields.role), fields.you === true ? "You" : null),
				avatar: null,
			};
		case "invitation":
			if (operation === "associations.listInvitations")
				return {
					...plain,
					href: fields.direction === "sent" ? "/settings/sharing" : null,
					name: row.label,
					line: joined(
						fields.direction === "sent" ? "Sent" : "Received",
						text(fields.otherSide),
						typeof fields.expiresAt === "string" ? `Expires ${day(fields.expiresAt)}` : null,
					),
					mark: { kind: "status", text: "Pending", warn: false },
					avatar: null,
				};
			return {
				...plain,
				href: "/settings/seats",
				name: row.label,
				line: joined(
					text(fields.role),
					typeof fields.expiresAt === "string" ? `Expires ${day(fields.expiresAt)}` : null,
				),
				avatar: null,
				invitation: row.id,
			};
		case "signup_code": {
			const joined = text(fields.joined);
			const shown = text(fields.joinedShown);
			return {
				...plain,
				name: row.label,
				line: [text(fields.uses), text(fields.ends)].filter(Boolean).join(" · "),
				mark: { kind: "status", text: String(fields.state), warn: false },
				avatar: null,
				signupCode: row.id,
				...(joined && { people: joined.split("\n") }),
				...(shown && { peopleShown: `${shown}. Sharing and privacy lists everyone.` }),
			};
		}
		case "connection":
			return {
				...plain,
				href: "/settings/sharing",
				name: row.label,
				line:
					typeof fields.shared === "string"
						? fields.shared === "nothing"
							? "Shares nothing"
							: `Shares ${fields.shared}`
						: "Owners and Admins choose what is shared",
				avatar: null,
			};
		case "step":
			if (operation.startsWith("dashboard."))
				return { ...plain, href: text(fields.href), name: row.label, line: "From Overview", avatar: null };
			if (operation === "evry.readWorkflowHint")
				return { ...plain, name: row.label, line: `Say "${text(fields.say)}"`, avatar: null };
			if (operation === "tasks.readUpNext")
				return {
					...plain,
					href: text(fields.articleHref) || "/overview#up-next",
					name: row.label,
					line: joined(text(fields.reason), fields.suggestedBy ? `Suggested by ${text(fields.suggestedBy)}` : null),
					avatar: null,
				};
			return {
				...plain,
				href: "/onboarding",
				name: row.label,
				line: text(fields.answer),
				mark: { kind: "status", text: fields.status === "saved" ? "Saved" : "Open", warn: fields.status !== "saved" },
				avatar: null,
			};
		case "milestone": {
			const overdue = Number(fields.overdueTasks ?? 0);
			return {
				...plain,
				href: "/launch",
				name: row.label,
				line: joined(
					`${String(fields.done)} of ${counted(Number(fields.total ?? 0), "task")} done`,
					overdue ? `${overdue} overdue` : null,
				),
				mark: fields.completed
					? { kind: "status", text: "Complete", warn: false }
					: fields.needsReview
						? { kind: "status", text: "Needs review", warn: true }
						: { kind: "status", text: "Open", warn: overdue > 0 },
				avatar: null,
			};
		}
		case "stage": {
			const all = Number(fields.count ?? 0);
			const shown = typeof fields.matching === "number" && fields.matching !== all ? `, ${fields.matching} listed` : "";
			return {
				...plain,
				href: "/organization/pipeline",
				name: row.label,
				line: `${counted(all, "person", "people")}${shown}`,
				avatar: null,
			};
		}
		case "relationship":
			if (operation === "associations.getHistory")
				return {
					...plain,
					name: row.label,
					line: joined(
						text(fields.entry),
						typeof fields.on === "string" ? day(fields.on) : null,
						text(fields.reason) ? `Reason: ${String(fields.reason)}` : null,
					),
					avatar: null,
				};
			return {
				...plain,
				href: "/onboarding",
				name: row.label,
				line: `${text(fields.relationship)} · ${typeof fields.shares === "string" ? `Shares ${fields.shares}` : "Shares nothing"}`,
				avatar: null,
			};
		case "date": {
			if (operation === "calendar.getContext")
				return {
					...plain,
					name: joined(text(fields.weekday), text(fields.today)) ?? row.label,
					line: joined(text(fields.zone), text(fields.zoneName)),
					avatar: "date",
				};
			const status = String(fields.status);
			return {
				...plain,
				name:
					status === "invalid_date"
						? row.label
						: (status === "exact" && !fields.zone && text(fields.shows)) ||
							localName(String(fields.local ?? row.label), text(fields.zone)),
				line: status === "exact" ? null : (DATE_STATUS[status] ?? "Not a date"),
				avatar: "date",
			};
		}
		case "document":
			return {
				...plain,
				name: row.label,
				line: joined(
					text(fields.type),
					fields.archived === true ? "Archived" : null,
					text(fields.updatedOn) ? `Changed ${civilDay(fields.updatedOn)}` : null,
				),
				avatar: "document",
				href: text(fields.link),
			};
		case "notice":
			return {
				...plain,
				name: row.label,
				line: joined(categoryText(fields.category), text(fields.at)),
				mark: fields.read === false ? { kind: "status", text: "Unread", warn: false } : null,
				avatar: "notice",
			};
		case "setting": {
			if (operation === "settings.getSection" || operation === "organizations.getProfile")
				return {
					...plain,
					name: row.label,
					line: null,
					href:
						row.id === "account"
							? "/settings/account"
							: row.id === "organization"
								? "/settings/organization"
								: "/settings/church",
					avatar: "setting",
					details: settingDetails(fields),
				};
			if (operation === "mail.suppression.listForSelf")
				return {
					...plain,
					name: row.label,
					line: fields.blocked ? "Blocked from Everyfield email. Restore it in Messages." : "Not blocked",
					avatar: "setting",
				};
			const cadence = text(fields.cadence);
			return {
				...plain,
				name: categoryText(row.id) ?? row.label,
				line: joined(
					fields.email ? `Email ${String(fields.email)}` : null,
					fields.inApp ? `In-app ${String(fields.inApp)}` : null,
					cadence ? (cadence === "daily" ? "Daily" : "Weekly") : null,
				),
				avatar: "setting",
			};
		}
		case "digest":
			return row.id === "next"
				? {
						...plain,
						name: row.label,
						line: joined(
							text(fields.sendsAt)
								? `${fields.sent === false ? "Would send" : "Sends"} ${String(fields.sendsAt)}`
								: null,
							fields.sent === false ? "Not sent: nothing to report" : null,
						),
						avatar: "digest",
					}
				: { ...plain, name: row.label, line: null, avatar: null };
		case "article": {
			const whose =
				fields.source === "network"
					? "Your network's version"
					: fields.source === "church"
						? "Your sending church's version"
						: null;
			const line =
				operation === "wiki.search"
					? text(fields.snippet)
					: WIKI_READING.has(operation)
						? joined(text(fields.read) && `${String(fields.read)} read`, fields.completed === true ? "Finished" : null)
						: operation === "wiki.recommendForPhase"
							? text(fields.phase)
							: operation === "wiki.article.exportPdf"
								? "Download the PDF"
								: text(fields.section);
			return {
				...plain,
				...(operation === "wiki.tableOfContents" || operation === "wiki.articleNeighbors"
					? { key: `${key}:${String(fields.position ?? fields.relation)}` }
					: {}),
				name: operation === "wiki.tableOfContents" ? plainExcerpt(String(fields.heading)) : row.label,
				line: joined(wikiLine(operation, row) ?? line, whose),
				avatar: "article",
				href: operation === "wiki.article.exportPdf" ? null : text(fields.href),
				...(operation === "wiki.article.exportPdf" && text(fields.pdfHref) ? { file: text(fields.pdfHref) ?? "" } : {}),
				...((operation === "wiki.referenceExcerpt" || operation === "wiki.contextGuide") && text(fields.excerpt)
					? { quote: plainExcerpt(text(fields.excerpt) ?? "") }
					: {}),
			};
		}
		case "person":
			break;
	}
	if (operation === "pipeline.listPeople")
		return {
			key,
			name: row.label,
			line: joined(
				text(fields.stage),
				typeof fields.lastMovedOn === "string" ? `Last moved ${civilDay(fields.lastMovedOn)}` : null,
				typeof fields.responsible === "string" ? `With ${fields.responsible}` : null,
			),
			mark: null,
			avatar: "person",
			photoFor: null,
			href: `/organization/pipeline/${row.id}`,
		};
	const meetingMark = personMark(operation, fields);
	if (meetingMark !== undefined)
		return {
			key,
			name: row.label,
			line: typeof fields.invitedBy === "string" ? `Invited by ${fields.invitedBy}` : null,
			mark: meetingMark,
			avatar: "person",
			photoFor: row.id,
			href: `/people/${row.id}`,
		};
	const href = `/people/${row.id}`;
	if (operation === "people.getPersonPhoto")
		return {
			key,
			name: fields.photo === "available" ? "Has a photo" : "No photo",
			line: fields.photo === "available" ? "Open the person's page to see it" : null,
			mark: null,
			avatar: null,
			photoFor: null,
			href,
		};
	if (operation === "people.getMergeReview")
		return {
			key,
			name: row.label,
			line: fields.role === "stays" ? "Stays" : "Merges in",
			mark: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (operation === "people.listDuplicatePairs")
		return {
			key,
			name: row.label,
			line: typeof fields.mayDuplicate === "string" ? `May duplicate ${fields.mayDuplicate}` : null,
			mark: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (typeof fields.match === "string")
		return {
			key,
			name: row.label,
			line: null,
			mark: { kind: "match", exact: fields.match === "exact" },
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (operation === "tasks.followUpCoverage")
		return {
			key,
			name: row.label,
			line:
				fields.coverage === "owned"
					? text(fields.owners)
						? `Followed up by ${fields.owners}`
						: "Has an open follow-up"
					: (COVERAGE[String(fields.coverage)] ?? null),
			mark: typeof fields.stage === "string" ? { kind: "stage", stage: fields.stage } : null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (operation === "communication.searchRecipients")
		return {
			key,
			name: row.label,
			line: CAN_EMAIL[String(fields.email)] ?? String(fields.email),
			mark: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if ("leftOut" in fields || "result" in fields || fields.email === "no email recorded")
		return {
			key,
			name: row.label,
			line:
				typeof fields.leftOut === "string"
					? `Left out: ${LEFT_OUT_REASON[fields.leftOut] ?? fields.leftOut}`
					: typeof fields.result === "string"
						? (RESULT[fields.result] ?? fields.result)
						: fields.email === "no email recorded"
							? "No email recorded"
							: "Gets it",
			mark: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (operation.startsWith("teams."))
		return {
			key,
			name: row.label,
			line:
				typeof fields.complete === "string"
					? text(fields.program)
					: typeof fields.ministries === "number"
						? joined(counted(fields.ministries, "ministry", "ministries"), text(fields.names))
						: joined(
								text(fields.role)
									? text(fields.team)
										? `${fields.role} · ${fields.team}`
										: String(fields.role)
									: null,
								text(fields.currentMinistries),
								text(fields.ended) ? `Ended ${civilDay(fields.ended)}` : null,
							),
			mark:
				typeof fields.complete === "string"
					? {
							kind: "status",
							text: fields.complete === "yes" ? "Finished" : "Not finished",
							warn: fields.complete !== "yes",
						}
					: typeof fields.stage === "string" && !("role" in fields)
						? { kind: "stage", stage: fields.stage }
						: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	if (HOUSEHOLD_DETAIL.has(operation))
		return {
			key,
			name: row.label,
			line: typeof fields.role === "string" ? (ROLE[fields.role] ?? fields.role) : null,
			mark: null,
			avatar: "person",
			photoFor: row.id,
			href,
		};
	return {
		key,
		name: row.label,
		line: typeof fields.city === "string" ? fields.city : null,
		mark: typeof fields.stage === "string" ? { kind: "stage", stage: fields.stage } : null,
		avatar: "person",
		photoFor: row.id,
		href,
	};
}

function taskView(operation: string, row: SourceRow, key: string): RowView {
	const { fields } = row;
	const child = text(fields.parentId) !== null;
	const deleted = fields.deleted === true;
	const settled = fields.status === "complete" || fields.status === "no_longer_needed";
	const mark: RowMark = deleted
		? { kind: "status", text: "Deleted", warn: false }
		: fields.overdue === true && !settled
			? { kind: "status", text: "Overdue", warn: true }
			: fields.blocking === true
				? { kind: "status", text: "Not done yet", warn: true }
				: fields.status && fields.status !== "not_started"
					? { kind: "status", text: label(TASK_STATUS, fields.status) ?? "", warn: false }
					: null;
	const owner = fields.needsOwner === true ? "Needs owner" : owners(fields.owners);
	const line = joined(
		due(fields.due),
		owner,
		fields.followUp === true && text(fields.person) ? `Follow-up with ${fields.person}` : capital(fields.relatedTo),
		text(fields.checklist),
		fields.status === "complete" ? (day(fields.completedAt) ? `Done ${day(fields.completedAt)}` : null) : null,
	);
	return {
		key,
		name: row.label,
		line,
		mark,
		avatar: "task",
		photoFor: null,
		href: deleted ? null : `/tasks?task=${child ? String(fields.parentId) : row.id}`,
	};
}

function followUpView(operation: string, row: SourceRow, key: string): RowView {
	const { fields } = row;
	const personId = text(fields.personId);
	const owner = fields.needsOwner === true ? "Nobody assigned" : owners(fields.owners);
	const origin = text(fields.from);
	const from = origin?.startsWith("meeting: ") ? `From ${origin.slice(9)}` : origin ? capital(origin) : null;
	const obligation = operation === "followups.readObligations";
	const open = obligation ? fields.state === "open" : true;
	const mark: RowMark =
		fields.overdue === true && open
			? { kind: "status", text: "Overdue", warn: true }
			: obligation && fields.state !== "open"
				? { kind: "status", text: label(OBLIGATION_STATE, fields.state) ?? "", warn: false }
				: null;
	const line = obligation
		? joined(
				text(fields.meeting)
					? `From ${fields.meeting}${localDay(fields.meetingDate) ? ` (${localDay(fields.meetingDate)})` : ""}`
					: null,
				open ? owner : null,
				open ? due(fields.due) : null,
				fields.completedWith ? (label(OUTCOME, fields.completedWith) ?? null) : null,
				fields.contacted === true ? "Contact recorded" : null,
			)
		: joined(owner, due(fields.due), from, fields.lastOutcome ? `Last: ${label(OUTCOME, fields.lastOutcome)}` : null);
	return {
		key,
		name: row.label,
		line,
		mark,
		avatar: personId ? "person" : "follow_up",
		photoFor: personId,
		href: personId ? `/people/${personId}` : null,
	};
}

function templateView(operation: string, row: SourceRow, key: string): RowView {
	const { fields } = row;
	const plain = { key, mark: null, href: null, photoFor: null, avatar: "template" } as const;
	if (operation === "tasks.importReceipt")
		return {
			...plain,
			name: keyWords(row.label),
			line: joined(
				capital(fields.receipt),
				day(fields.at),
				counted(num(fields.tasksCreated) || 0, "task created", "tasks created"),
			),
		};
	const tasks = num(fields.taskCount);
	if (!Number.isFinite(tasks))
		return { ...plain, name: row.label, line: joined(due(fields.due), label({}, fields.priority)), avatar: null };
	return {
		...plain,
		name: row.label,
		line: joined(`Phase ${fields.phase}`, label(CATEGORY, fields.category), counted(tasks, "task")),
		mark:
			fields.currentPhase !== undefined && fields.currentPhase === fields.phase
				? { kind: "status", text: "Current phase", warn: false }
				: null,
	};
}

const RSVP_TEXT: Record<string, string> = { yes: "RSVP yes", no: "RSVP no", "no answer": "No answer" };
const PRESENCE_TEXT: Record<string, string> = { attended: "Attended", absent: "Absent", excused: "Excused" };
function personMark(operation: string, fields: Record<string, unknown>): RowMark | undefined {
	if (!operation.startsWith("meetings.")) return undefined;
	const value = (table: Record<string, string>, key: unknown) =>
		typeof key === "string" ? (table[key] ?? words(key)) : null;
	const say = (t: string | null, warn = false): RowMark => (t ? { kind: "status", text: t, warn } : null);
	if (operation === "meetings.listAttendance") return say(value(PRESENCE_TEXT, fields.presence));
	if (operation === "meetings.listCards") return say(typeof fields.card === "string" ? words(fields.card) : null);
	if (operation === "meetings.previewRosterImport")
		return say(
			fields.change === "add" ? "Adds" : fields.change === "remove" ? "Removes" : "Stays",
			fields.change === "remove",
		);
	return say(value(RSVP_TEXT, fields.rsvp), fields.rsvp === "no");
}
function itemLine(operation: string, f: Record<string, unknown>): string | null {
	switch (operation) {
		case "dashboard.metrics":
			return String(f.count);
		case "wiki.navigation":
			return counted(num(f.articles), "article");
		case "wiki.reading.stats":
			return `${num(f.read)} of ${num(f.total)} read`;
		case "feedback.listOwn":
		case "feedback.getOwnStatus":
			return joined(`Sent ${String(f.sent)}`, text(f.status));
		case "documents.templates.get":
			return f.blank === true
				? "Left blank for you to fill in"
				: joined(f.required === true ? "Required" : "Optional", `Filled from ${String(f.filledFrom)}`);
		case "documents.resolveContext":
		case "documents.preview":
			return f.value === null
				? f.required === true
					? "Missing, needed before a file can be made"
					: "Left blank"
				: joined(text(f.value), text(f.from));
		case "meetings.readAgenda":
			return joined(text(f.starts), text(f.minutes) ? `${f.minutes as string} min` : null);
		case "meetings.listKit":
			return joined(typeof f.category === "string" ? words(f.category) : null, text(f.assignee));
		case "meetings.attendanceTrend":
			return joined(
				civilDay(f.date),
				f.attended === "not recorded" ? "Not recorded" : `${String(f.attended)} attended`,
			);
		case "meetings.evaluationTrend":
			return joined(civilDay(f.date), `Average ${String(f.average)}`);
		case "meetings.getEvaluation":
			return f.recorded === false ? "No evaluation recorded yet" : `Average ${String(f.average)} of 5`;
		case "meetings.listCompletedPreLaunchPractices":
			return `${String(f.held)} held`;
		case "meetings.getOwnRsvp":
			return typeof f.rsvp === "string" ? (RSVP_TEXT[f.rsvp] ?? f.rsvp) : null;
		case "meetings.hasHistory":
			return f.hasHistory ? "Meetings are on record" : "No meeting on record";
		case "intelligence.readCommittedAdultCohort":
			return joined(
				f.exact === null ? `At least ${String(f.known)}` : String(f.exact),
				typeof f.needsClassifying === "number" && f.needsClassifying
					? counted(f.needsClassifying, "needs classifying", "need classifying")
					: null,
				text(f.measuredOn) ? `Measured ${String(f.measuredOn)}` : null,
			);
		case "intelligence.readScorecard":
			return joined(text(f.standing), text(f.evidence));
		case "intelligence.readAssessment":
			return joined(text(f.severity), text(f.cites));
		case "intelligence.readAssessmentDelta":
			return `${String(f.before)} → ${String(f.after)}`;
		case "intelligence.readAssessmentHistory":
			return joined(
				text(f.phase),
				...Object.entries(f).flatMap(([k, v]) =>
					k === "latest" || k === "phase" || v === null ? [] : [`${k}: ${String(v)}`],
				),
			);
		case "intelligence.readAssessmentRun":
			return f.role ? joined(text(f.severity), text(f.cites)) : joined(text(f.standing), text(f.evidence));
		case "intelligence.readColdStartGuidance":
			return text(f.detail);
		case "intelligence.readOwnFeedback":
			return joined(text(f.rating), text(f.comment), `Assessment measured ${String(f.assessment)}`);
		case "geography.listReportingRegionCandidates":
			return f.saved === true ? "Saved now" : null;
		case "oversight.listSendingChurches":
			return counted(Number(f.plants), "linked plant");
		case "oversight.getSendingChurch":
			return joined(
				`Health ${String(f.health)}`,
				f.launchSunday
					? `Launch Sunday ${String(f.launchSunday)}`
					: joined(text(f.milestone), text(f.milestoneProgress)),
				text(f.place),
			);
		case "pipeline.readGoals":
			return joined(`Counting from ${civilDay(String(f.countingFrom))}`, text(f.counts) ?? "No counts chosen");
		case "pipeline.readConversationCounts":
			return counted(Number(f.count), "conversation");
		case "oversight.listPlants":
			return joined(`Health ${String(f.health)}`, `Launch ${String(f.launch)}`, text(f.region));
		case "oversight.getPlant":
			return joined(`People ${String(f.people)}`, `Tasks ${String(f.tasks)}`, `Launch ${String(f.launch)}`);
		case "organizationIntelligence.read":
			return joined(text(f.group), text(f.plants));
		case "organizationIntelligence.readHistory":
			return f.row === "run"
				? f.latest
					? "Latest run"
					: "Earlier run"
				: joined(text(f.change), text(f.level), text(f.group), text(f.plants), text(f.noPattern));
		case "organizationIntelligence.readLocations":
			return joined(
				[f.city, f.stateProvince, f.country].filter((x) => typeof x === "string" && x).join(", ") || null,
				text(f.region),
				f.findings === "Not shared" ? "Not shared" : null,
			);
		case "organizationIntelligence.readLocationHistory":
			return joined(text(f.region), text(f.effective) ? `From ${String(f.effective)}` : null);
		case "launch.readCountdown":
			return joined(
				text(f.status),
				text(f.plannedDate),
				typeof f.daysLeft === "number" ? counted(f.daysLeft, "day left", "days left") : null,
			);
		case "launch.readWorkspace":
			return joined(
				text(f.milestone),
				typeof f.dueDate === "string" ? `Due ${f.dueDate}` : "No due date",
				text(f.assignees),
			);
		case "development.readProgram":
			if (f.part === "program")
				return joined(
					`Directed by ${String(f.director)}`,
					typeof f.publishedVersion === "number" ? `Version ${f.publishedVersion} published` : "Not published",
					f.draft ? "Draft in progress" : null,
				);
			if (f.part === "candidate") return "Can be enrolled";
			if (f.part === "enrollment")
				return joined(
					text(f.cohort),
					text(f.stage),
					`Version ${String(f.version)}`,
					f.status === "Active" ? null : text(f.status),
				);
			if (f.progress) return text(f.progress);
			if (f.part === "stage" && f.minMonths === undefined)
				return joined(`Version ${String(f.version)}`, f.current ? "Current stage" : "Stage");
			return joined(
				`Version ${String(f.version)}`,
				f.part === "stage"
					? `Stage, months ${String(f.minMonths)}–${String(f.maxMonths)}`
					: f.part === "milestone"
						? "Milestone"
						: "Reading",
			);
		default: {
			const parts = Object.entries(f)
				.filter(([, v]) => typeof v === "string" && v !== "")
				.slice(0, 4)
				.map(([k, v]) => `${words(k.replace(/([A-Z])/g, " $1").toLowerCase())} ${String(v)}`);
			return parts.join(" · ") || null;
		}
	}
}
function itemMark(operation: string, f: Record<string, unknown>): RowMark {
	if (operation === "meetings.listKit")
		return { kind: "status", text: f.checked ? "Checked" : "Needed", warn: !f.checked };
	if (operation === "launch.readWorkspace" && f.overdue === true)
		return { kind: "status", text: "Overdue", warn: true };
	if (operation === "meetings.attendanceTrend" && f.attended === "not recorded")
		return { kind: "status", text: "Not recorded", warn: true };
	return null;
}

function shownRows(operation: string, view: OpView, result: SourceResult) {
	if (view.countAnswer) return [];
	if (operation === "people.getImportReceipt") return result.rows.filter((r) => r.kind !== "person");
	if (operation === "communication.preview") {
		const about = result.rows.find((r) => r.kind === "meeting");
		return result.rows.filter((r) => r.kind !== "meeting" || r === about);
	}
	if (operation === "teams.get")
		return ["team", "person", "role"].flatMap((kind) => result.rows.filter((r) => r.kind === kind));
	return result.rows;
}

const CLOCK_24H = /^\d{2}:\d{2}$/;
function zonedAgenda(rows: SourceRow[]): SourceRow[] {
	const { date, zone } = rows.find((r) => r.kind === "meeting")?.fields ?? {};
	return rows.map((row) => {
		const { starts } = row.fields;
		if (typeof starts !== "string" || !CLOCK_24H.test(starts)) return row;
		const shown =
			typeof date === "string" && typeof zone === "string" ? localChurchClock(date, starts, zone) : timeText(starts);
		return { ...row, fields: { ...row.fields, starts: shown } };
	});
}

export function cardView(
	operation: string,
	result: SourceResult,
	originalTotal: number | null,
	input?: unknown,
	churchZone?: string,
): CardView {
	const view =
		operation === "communication.forPerson" && result.rows.some((r) => r.kind === "person")
			? NEVER_EMAILED
			: operation === "communication.templates.list" && result.total === 0 && text(result.facts?.preview)
				? DEFAULT_INVITATION
				: (VIEWS[operation] ?? fallback);
	const [one, many] = view.noun;
	const shown = shownRows(operation, view, result);
	const listed = operation === "meetings.readAgenda" ? zonedAgenda(shown) : shown;
	const lead = listed.find((r) => r.kind === view.lead) ?? null;
	const rows = listed.filter((r) => r !== lead);
	const rowCount = view.countAnswer
		? 0
		: rows.filter(
				(r, n) =>
					(view.counts === "all" || r.kind === view.counts) &&
					!(view.headed && n === 0) &&
					!view.beside?.(r) &&
					(!view.countIf || view.countIf(r)),
			).length;
	const photo = operation === "people.getPersonPhoto";
	const missing = result.status === "not_found" || ((photo || view.quiet) && !rows.length);
	const summary = missing
		? "Not found"
		: view.summary
			? view.summary(result)
			: photo || view.quiet
				? ""
				: view.countAnswer || view.totalOnly
					? counted(result.total ?? 0, one, many)
					: view.shownOnly || result.total === null || result.total === rowCount
						? counted(rowCount, one, many)
						: `${rowCount.toLocaleString()} of ${result.total.toLocaleString()}`;
	const facts: string[] = [];
	const totals = result.facts ?? {};
	if (missing || !result.rows.length) facts.push(emptyText(view, operation, totals));
	if (!missing) facts.push(...wikiFacts(operation, totals));
	if (result.withheldRows)
		facts.push(`${counted(result.withheldRows, "row is", "rows are")} no longer available and not shown.`);
	if (operation === "associations.listCodes" && !missing && result.completeness === "partial")
		facts.push(
			`This list is partial. In all: ${counted(result.total ?? rowCount, "code")} and ${counted(num(totals.joinedInAll), "person", "people")} joined.${result.next !== null ? ` Ask Evry for page ${result.next}.` : ""}`,
		);
	else if (result.completeness === "partial")
		facts.push(
			result.next !== null
				? `More ${many} match. Ask Evry for page ${result.next}.`
				: "Only the first matches are shown.",
		);
	if (operation === "documents.preview" && totals.rendered === false)
		facts.push(
			typeof totals.missing === "string"
				? `Still needed for a preview: ${totals.missing}. Nothing was made.`
				: "The preview could not be made. Nothing was saved.",
		);
	if (typeof totals.phase === "string")
		facts.push(
			`${String(totals.church ?? "Your church")} is in ${totals.phase}.${typeof totals.launchDate === "string" ? ` Launch date ${totals.launchDate}.` : ""}${typeof totals.resumeAt === "string" && !totals.finished ? ` Setup picks up at ${totals.resumeAt}.` : ""}`,
		);
	if (operation === "pipeline.listPeople" && typeof totals.asOf === "string")
		facts.push(
			typeof totals.measured === "string"
				? `As of ${civilDay(totals.asOf)}. ${totals.measured}`
				: `As of ${civilDay(totals.asOf)}.`,
		);
	if (operation === "launch.readDebrief" && totals.recorded === true)
		facts.push(
			`Launch Sunday ${String(totals.actualDate)}: attendance ${typeof totals.attendance === "number" ? totals.attendance.toLocaleString("en-US") : "not recorded"}.${typeof totals.guestsNotNamed === "number" && totals.guestsNotNamed > 0 ? ` The debrief says ${counted(totals.guestsNotNamed, "guest isn't", "guests aren't")} entered by name.` : ""}`,
		);
	if (typeof totals.discoveryClosedOn === "string")
		facts.push(`Your Discovery space closed on ${totals.discoveryClosedOn}, when it became this church.`);
	if (typeof totals.foundationsRead === "number")
		facts.push(`${totals.foundationsRead} of ${Number(totals.foundationsTotal)} foundation articles read.`);
	if (typeof totals.roles === "number")
		facts.push(
			`${counted(totals.roles, "role")} in all: ${totals.filledRoles} filled, ${totals.openRoles} open. ${Number(totals.peopleServing).toLocaleString()} serving, each counted once however many roles they hold.`,
		);
	if (typeof totals.measuredMinistries === "number")
		facts.push(
			`${totals.measuredMinistries} of ${counted(Number(totals.ministries), "ministry", "ministries")} measured${typeof totals.composite === "number" ? `; their composite is ${totals.composite}` : ""}. A ministry with a missing measure is Unknown.`,
		);
	if (typeof totals.minTeams === "number")
		facts.push(`On ${totals.minTeams} or more current ministries. A count to look at, never a limit.`);
	const whole = result.completeness === "complete" && (result.total === null || result.total <= result.rows.length);
	const href = operation === "people.listPeople" && !missing && !whole ? peopleListHref(input) : null;
	if (operation === "evry.selectReturnedRows") {
		if (originalTotal !== null) facts.push(`Picked from ${counted(originalTotal, "match", "matches")}.`);
	} else if (view.countAnswer) {
		if (!missing) facts.push(view.countAnswer);
	} else if (operation === "meetings.listGuests" && !missing) {
		facts.push(
			"An RSVP is not attendance. Email opens aren’t shown. Meetings doesn’t offer a Maybe reply yet. Open the meeting’s Guests tab to see saved replies.",
		);
	} else if (result.exclusions.length) facts.push(`Not included: ${result.exclusions.join(", ")}.`);
	return {
		title: view.title,
		summary,
		icon: view.icon === "person" && rows.length > 1 ? "people" : view.icon,
		lead: lead && rowView(operation, lead, churchZone),
		rows: rows.map((row) => rowView(operation, row, churchZone)),
		facts,
		links: missing || !result.rows.length ? [...(view.emptyLinks ?? [])] : [],
		whole,
		showAll:
			href !== null && result.total !== null ? { href, label: `Show all ${result.total.toLocaleString()}` } : null,
	};
}
