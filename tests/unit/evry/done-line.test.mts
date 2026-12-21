import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { doneText } from "../../../apps/web/src/features/evry/review/done.ts";
import { operation, review as reviewSchema, type Operation } from "../../../apps/web/src/features/evry/review/model.ts";

type Row = [field: string, after: unknown, before?: unknown];
type Case = { on?: [kind: string, label: string]; rows?: Row[]; saved?: object; says: string };
const ID = "00000000-0000-4000-8000-000000000001";
const maria: Case["on"] = ["person", "Maria Santos"];
const santos: Case["on"] = ["household", "The Santos family"];
const task: Case["on"] = ["task", "Order launch banners"];
const night: Case["on"] = ["meeting", "Vision Night"];
const hall: Case["on"] = ["venue", "Hope Hall"];
const welcome: Case["on"] = ["team", "Welcome"];
const usher: Case["on"] = ["role", "Usher · Welcome"];
const training: Case["on"] = ["training", "Safety basics"];
const duty: Case["on"] = ["responsibility", "Greet every guest"];
const hope: Case["on"] = ["church", "Hope Fellowship"];
const grace: Case["on"] = ["connection", "Grace Austin"];
const asked: Case["on"] = ["invitation", "Grace Austin"];
const you: Case["on"] = ["account", "Sam Rivera"];
const article: Case["on"] = ["article", "Discern your calling"];
const paper: Case["on"] = ["document", "Vision statement"];
const easter: Case["on"] = ["message", "Easter plans"];
const at = (iso: string) => ({ at: iso, zone: "America/Chicago" });
const friday = at("2026-12-11T15:00:00Z");
const counts = { accepted: 18, refused: 0, unknown: 0 };
const one = (label: string, outcome = "changed") => ({ id: label, label, outcome });

const review = (op: Operation, c: Omit<Case, "says">, over: object = {}) =>
	reviewSchema.parse({
		id: "p",
		conversationId: "c",
		operation: op,
		revision: 1,
		digest: "d",
		expiresAt: "2026-12-10T12:15:00Z",
		approvedAt: "2026-12-10T12:01:00Z",
		status: "approved",
		review: {
			target: c.on ? { kind: c.on[0], id: ID, label: c.on[1] } : null,
			changes: (c.rows ?? []).map(([field, after, before = null]) => ({ field, before, after })),
		},
		outcome: "completed",
		executing: false,
		receipt: { receiptId: ID, revision: "1", ...c.saved },
		stale: null,
		now: "2026-12-10T12:02:00Z",
		...over,
	});
const says = (op: Operation, c: Omit<Case, "says">, over?: object) => doneText(review(op, c, over), "America/Chicago");

const SAID: Record<Operation, Case> = {
	"people.createPerson": {
		rows: [
			["displayName", "Nora Quinn"],
			["stage", "prospect"],
		],
		says: "added Nora Quinn to People",
	},
	"people.updatePerson": {
		on: maria,
		rows: [["city", "Dallas", "Austin"]],
		says: "changed Maria Santos's city to Dallas",
	},
	"people.changeStatus": {
		on: maria,
		rows: [
			["stage", "core_group", "attendee"],
			["reason", "Ready"],
		],
		says: "moved Maria Santos to Core group",
	},
	"people.deletePerson": { on: maria, rows: [["state", "retired", "live"]], says: "removed Maria Santos from People" },
	"people.setPersonPhoto": { on: maria, rows: [["photo", ID]], says: "set Maria Santos's photo" },
	"people.removePersonPhoto": { on: maria, rows: [["photo", null, ID]], says: "removed Maria Santos's photo" },
	"people.restorePerson": {
		on: ["retired_person", "Maria Santos"],
		rows: [["state", "live", "retired"]],
		says: "brought Maria Santos back to People",
	},
	"people.recordAdultClassification": {
		on: maria,
		rows: [["adultClassification", "adult", "unknown"]],
		says: "recorded Maria Santos's age group as adult",
	},
	"people.correctAdultClassification": {
		on: maria,
		rows: [["adultClassification", "child", "adult"]],
		says: "corrected Maria Santos's age group to child",
	},
	"people.reorderPipeline": {
		on: maria,
		rows: [["columnPlace", "2 of 5", "4 of 5"]],
		says: "moved Maria Santos to place 2 of 5 in the column",
	},
	"people.createInterview": { on: maria, rows: [["result", "qualified"]], says: "recorded Maria Santos's interview" },
	"people.createAssessment": { on: maria, rows: [["total", 16]], says: "recorded Maria Santos's 4 C's assessment" },
	"people.createCommitment": {
		on: maria,
		rows: [["kind", "core_group"]],
		says: "recorded Maria Santos's core group commitment",
	},
	"people.withdrawCommitment": {
		on: maria,
		rows: [["commitment", "withdrawn", "active"]],
		says: "withdrew Maria Santos's commitment",
	},
	"people.reactivateCommitment": {
		on: maria,
		rows: [["commitment", "active", "withdrawn"]],
		says: "reactivated Maria Santos's commitment",
	},
	"people.correctCommitmentLifecycle": {
		on: maria,
		rows: [["occurredOn", "2026-11-01", "2026-11-02"]],
		says: "corrected Maria Santos's commitment card",
	},
	"people.correctPersonRecord": { on: maria, rows: [["nextSteps", "Call"]], says: "corrected Maria Santos's record" },
	"people.mergePeople": {
		on: maria,
		rows: [
			["keeps", "Maria Santos"],
			["mergesIn", "M. Santos"],
		],
		says: "merged M. Santos into Maria Santos",
	},
	"people.unmergePeople": {
		on: maria,
		rows: [["comesBack", "M. Santos"]],
		says: "undid the merge. M. Santos and Maria Santos are separate people again",
	},
	"people.addToHousehold": {
		on: maria,
		rows: [["household", "The Santos family"]],
		says: "added Maria Santos to The Santos family",
	},
	"people.createHouseholdWithHead": {
		on: maria,
		rows: [["household", "The Santos family"]],
		says: "created The Santos family with Maria Santos as its head",
	},
	"people.updateHousehold": {
		on: santos,
		rows: [["name", "The Reyes family", "The Santos family"]],
		says: "renamed The Santos family to The Reyes family",
	},
	"people.deleteHousehold": {
		on: santos,
		rows: [["household", null, "The Santos family"]],
		says: "deleted The Santos family",
	},
	"people.removeFromHousehold": {
		on: maria,
		rows: [["household", null, "The Santos family"]],
		says: "took Maria Santos out of The Santos family",
	},
	"people.setHouseholdRole": {
		on: maria,
		rows: [["householdRole", "spouse", "other"]],
		says: "changed Maria Santos's household role to spouse",
	},
	"people.propagateAddress": {
		on: santos,
		saved: { people: [one("Maria Santos"), one("Luis Santos"), one("Ana Santos", "unchanged")] },
		says: "updated the address of 2 of 3 people in The Santos family",
	},
	"people.createTag": { rows: [["tag", "Volunteers"]], says: "created the tag Volunteers" },
	"people.updateTag": {
		on: ["tag", "Volunteers"],
		rows: [["name", "Helpers", "Volunteers"]],
		says: "renamed the tag Volunteers to Helpers",
	},
	"people.deleteTag": {
		on: ["tag", "Volunteers"],
		rows: [["tag", null, "Volunteers"]],
		says: "deleted the tag Volunteers",
	},
	"people.assignTag": {
		on: ["tag", "Volunteers"],
		rows: [["tag", "Volunteers"]],
		saved: { people: [one("Maria Santos")] },
		says: "added the tag Volunteers to Maria Santos",
	},
	"people.removeTag": {
		on: ["tag", "Volunteers"],
		rows: [["tag", null, "Volunteers"]],
		saved: { people: [one("Maria Santos")] },
		says: "took the tag Volunteers off Maria Santos",
	},
	"people.addSkill": { on: maria, rows: [["skill", "Guitar"]], says: "added the skill Guitar to Maria Santos" },
	"people.updateSkill": {
		on: maria,
		rows: [
			["skill", "Guitar", "Guitar"],
			["proficiency", "expert", "beginner"],
		],
		says: "updated Maria Santos's skill Guitar",
	},
	"people.removeSkill": {
		on: maria,
		rows: [["skill", null, "Guitar"]],
		says: "removed the skill Guitar from Maria Santos",
	},
	"people.addNote": {
		on: maria,
		rows: [["note", "Wants to help with the kids team"]],
		says: "added the note to Maria Santos",
	},
	"people.editNote": { on: maria, rows: [["note", "New", "Old"]], says: "changed the note on Maria Santos" },
	"people.deleteNote": { on: maria, rows: [["note", null, "Old"]], says: "deleted the note from Maria Santos" },
	"people.executeBulkImport": {
		saved: { import: { status: "complete", counts: { created: 12, skipped: 0, failed: 0, remaining: 0 }, failed: [] } },
		says: "added 12 people from your file",
	},

	"communication.saveDraft": {
		rows: [["subject", "Easter plans"]],
		says: "saved the email “Easter plans” as a draft. It has not been sent",
	},
	"communication.scheduleReviewed": {
		on: easter,
		rows: [["sendAt", friday]],
		saved: { report: { kind: "schedule", confirmation: "confirmed", scheduledAt: friday.at, ...counts } },
		says: "scheduled the email “Easter plans” for Fri, Dec 11, 9:00 AM CT, to 18 people",
	},
	"communication.rescheduleReviewed": {
		on: easter,
		rows: [["sendAt", friday, at("2026-12-12T15:00:00Z")]],
		saved: { report: { kind: "reschedule", confirmation: "confirmed", scheduledAt: friday.at, open: 0, sent: 0 } },
		says: "moved the email “Easter plans” to Fri, Dec 11, 9:00 AM CT",
	},
	"communication.cancelScheduledReviewed": {
		on: easter,
		saved: { report: { kind: "cancel", confirmation: "confirmed", cancelled: 18, sent: 0, open: 0 } },
		says: "cancelled the email “Easter plans”",
	},
	"communication.replaceScheduledReviewed": {
		on: easter,
		rows: [["sendAt", friday]],
		saved: { report: { kind: "replace", confirmation: "confirmed", scheduledAt: friday.at, ...counts } },
		says: "replaced the email “Easter plans” and scheduled the new version for Fri, Dec 11, 9:00 AM CT, to 18 people",
	},
	"communication.sendReviewed": {
		rows: [["subject", "Easter plans"]],
		saved: { report: { kind: "send", confirmation: "confirmed", ...counts, leftOut: 0 } },
		says: "sent the email “Easter plans” to 18 people",
	},
	"communication.executeResend": {
		on: easter,
		saved: { report: { kind: "send", confirmation: "confirmed", ...counts, accepted: 1, leftOut: 0 } },
		says: "resent the email “Easter plans” to 1 person",
	},
	"communication.retryProvenFailed": {
		on: easter,
		saved: { report: { kind: "send", confirmation: "confirmed", ...counts, accepted: 2, leftOut: 0 } },
		says: "resent the email “Easter plans” to 2 people",
	},
	"communication.deleteDraft": {
		rows: [["draft", null, "Easter plans"]],
		says: "deleted the email draft “Easter plans”",
	},
	"communication.templates.create": { rows: [["name", "Welcome"]], says: "saved the email template “Welcome”" },
	"communication.templates.fork": {
		rows: [["name", "My welcome"]],
		says: "copied the system template. Your copy is “My welcome”",
	},
	"communication.templates.update": {
		rows: [["name", "Welcome", "Welcome"]],
		says: "updated the email template “Welcome”",
	},
	"communication.templates.archiveOrDelete": {
		on: ["template", "Welcome"],
		rows: [["template", "archived", "Welcome"]],
		says: "archived the email template “Welcome”",
	},
	"evry.prepareMeetingInvitation": {
		rows: [
			["meeting", { title: "Vision Night", when: "Fri", venue: null, isNew: true }],
			["guests", [{ name: "Maria Santos" }, { name: "Luis Santos" }]],
		],
		saved: { report: { kind: "send", confirmation: "confirmed", ...counts, accepted: 2, leftOut: 0 } },
		says: "scheduled Vision Night, added 2 guests and saved the invitation. Sent to 2 people. Delivery not confirmed yet",
	},
	"evry.reuseRecipe": {
		on: night,
		rows: [
			["meeting", { title: "Vision Night", when: "Fri", venue: null, isNew: false }],
			["guests", [{ name: "Maria Santos", note: "Already on the guest list" }, { name: "Luis Santos" }]],
		],
		saved: { report: { kind: "send", confirmation: "confirmed", ...counts, accepted: 2, leftOut: 0 } },
		says: "added 1 guest to Vision Night and saved the invitation. Sent to 2 people. Delivery not confirmed yet",
	},

	"tasks.create": { rows: [["title", "Order launch banners"]], says: "added Order launch banners to Tasks" },
	"tasks.configureRecurrence": {
		on: task,
		rows: [["recurrence", "weekly on Mondays, America/Chicago"]],
		says: "set Order launch banners to repeat weekly on Mondays (America/Chicago)",
	},
	"tasks.edit": {
		on: task,
		rows: [["due", "2026-12-18 America/Chicago", "2026-12-11 America/Chicago"]],
		says: "changed the due date of Order launch banners to Fri, Dec 18, 2026",
	},
	"tasks.complete": {
		on: task,
		rows: [["status", "complete", "not_started"]],
		says: "marked Order launch banners complete",
	},
	"tasks.completeOccurrence": {
		on: task,
		rows: [["status", "complete", "not_started"]],
		says: "marked this occurrence of Order launch banners complete",
	},
	"tasks.reopen": { on: task, rows: [["status", "not_started", "complete"]], says: "reopened Order launch banners" },
	"tasks.changeStatus": {
		on: task,
		rows: [["status", "in_progress", "not_started"]],
		says: "marked Order launch banners in progress",
	},
	"tasks.waive": {
		on: task,
		rows: [["status", "no_longer_needed", "not_started"]],
		says: "closed Order launch banners as no longer needed",
	},
	"tasks.delete": { on: task, rows: [["status", "deleted", "not_started"]], says: "deleted Order launch banners" },
	"tasks.bulkComplete": {
		rows: [
			["Order launch banners", "complete", "not_started"],
			["Buy coffee", "complete", "in_progress"],
		],
		saved: { revision: "2" },
		says: "marked 2 tasks complete",
	},
	"tasks.bulkReschedule": {
		rows: [
			["Order launch banners", "2026-12-18 America/Chicago"],
			["Buy coffee", "2026-12-18 America/Chicago"],
		],
		saved: { revision: "2" },
		says: "moved 2 tasks to Fri, Dec 18, 2026",
	},
	"tasks.createSubtask": {
		on: task,
		rows: [["Print bulletins", "added"]],
		says: "added Print bulletins to the checklist of Order launch banners",
	},
	"tasks.setSubtaskCompletion": {
		on: task,
		rows: [["Print bulletins", "complete", "not_started"]],
		says: "checked off Print bulletins on the checklist of Order launch banners",
	},
	"tasks.removeSubtask": {
		on: task,
		rows: [["Print bulletins", "removed", "not_started"]],
		says: "removed Print bulletins from the checklist of Order launch banners",
	},
	"tasks.createFollowUp": {
		on: maria,
		rows: [["followUp", "Follow up with Maria Santos"]],
		says: "created a follow-up for Maria Santos",
	},
	"tasks.assignFollowUp": {
		on: ["task", "Follow up with Maria Santos"],
		rows: [["Maria Santos", "Sam Rivera", "Needs owner"]],
		says: "assigned the follow-up with Maria Santos to Sam Rivera",
	},
	"tasks.reopenObligation": {
		on: ["task", "Follow up with Maria Santos"],
		rows: [["status", "not_started", "complete"]],
		says: "reopened Follow up with Maria Santos",
	},
	"tasks.importTemplate": {
		on: ["template", "Core group checklist"],
		rows: [
			["Find a venue", "Dec 18"],
			["Buy coffee", "Dec 20"],
		],
		saved: { revision: "2" },
		says: "added 2 tasks from Core group checklist to Tasks",
	},
	"tasks.executeHandoff": {
		on: ["account", "Sam Rivera's follow-ups"],
		rows: [
			["Maria Santos", "Ana Reyes", "Sam Rivera"],
			["Luis Santos", "Ana Reyes", "Sam Rivera"],
		],
		saved: { revision: "2" },
		says: "moved 2 follow-ups to their new owner",
	},
	"tasks.replacePrerequisites": {
		on: task,
		rows: [["prerequisites", ["Approve the design"], []]],
		says: "set Order launch banners to wait on Approve the design",
	},
	"tasks.answerUpNext": {
		on: ["plant", "Hope Fellowship"],
		rows: [
			["Find a venue", "add"],
			["Buy coffee", "add"],
		],
		saved: { revision: "2" },
		says: "added 2 tasks to your list",
	},
	"tasks.addSteps": {
		on: article,
		rows: [["Write your story", null]],
		saved: { revision: "1" },
		says: "added 1 task from “Discern your calling” to your list",
	},
	"followups.recordOutcome": {
		on: maria,
		rows: [["outcome", "contacted"]],
		says: "logged your contact with Maria Santos",
	},
	"followups.correctOutcome": {
		on: maria,
		rows: [["outcome", "attempted_no_contact", "contacted"]],
		says: "corrected the entry in Maria Santos's contact log",
	},
	"communication.correctContactLog": {
		on: maria,
		rows: [["outcome", "contacted", "attempted_no_contact"]],
		says: "corrected the entry in Maria Santos's contact log",
	},

	"meetings.schedule": {
		rows: [
			["title", "Vision Night"],
			["when", "Fri, Dec 18, 2026, 7:00 PM CST"],
		],
		says: "scheduled Vision Night for Fri, Dec 18, 2026, 7:00 PM CT",
	},
	"meetings.edit": {
		on: night,
		rows: [["when", "Fri, Dec 18, 2026, 7:00 PM CST", "Thu, Dec 17, 2026, 7:00 PM CST"]],
		says: "changed the time of Vision Night to Fri, Dec 18, 2026, 7:00 PM CT",
	},
	"meetings.changeStatus": { on: night, rows: [["status", "Cancelled", "Planning"]], says: "cancelled Vision Night" },
	"meetings.delete": {
		on: night,
		rows: [["removed", "Removed from Meetings"]],
		says: "deleted Vision Night from Meetings",
	},
	"meetings.completePractice": {
		on: ["meeting", "Practice 1"],
		rows: [["status", "Completed", "Planning"]],
		says: "recorded Practice 1 as held",
	},
	"meetings.correctPracticeOccurrence": {
		on: ["meeting", "Practice 1"],
		rows: [["held", null, "Fri, Dec 4, 2026, 7:00 PM CST"]],
		says: "corrected Practice 1. It is now recorded as not held",
	},
	"meetings.correctOccurrence": {
		on: night,
		rows: [["voided", "Voided"]],
		says: "voided Vision Night, so it no longer counts",
	},
	"meetings.replaceAgenda": {
		on: night,
		rows: [["agenda", ["Welcome (5 min)"], []]],
		says: "replaced the agenda of Vision Night",
	},
	"meetings.populateKit": {
		on: night,
		rows: [["kit", "20 checklist items to prepare"]],
		says: "added the Vision kit checklist to Vision Night",
	},
	"meetings.updateKitItem": {
		on: night,
		rows: [
			["item", "Name tags"],
			["checked", "Checked", "Not checked"],
		],
		says: "checked off Name tags in the kit for Vision Night",
	},
	"meetings.inviteGuest": {
		on: night,
		rows: [
			["guest", "Maria Santos"],
			["rsvp", "no answer"],
		],
		says: "added Maria Santos to the guest list for Vision Night. No invitation was sent",
	},
	"meetings.removeGuest": {
		on: night,
		rows: [["guest", "Removed from the guest list", "Maria Santos"]],
		says: "removed Maria Santos from the guest list for Vision Night",
	},
	"meetings.setInviter": {
		on: night,
		rows: [
			["guest", "Maria Santos"],
			["invitedBy", "Luis Santos"],
		],
		says: "recorded that Luis Santos invited Maria Santos to Vision Night",
	},
	"meetings.correctRsvp": {
		on: night,
		rows: [
			["guest", "Maria Santos"],
			["rsvp", "yes", "no"],
		],
		says: "changed Maria Santos's RSVP for Vision Night to yes",
	},
	"meetings.saveOwnRsvp": { on: night, rows: [["yourRsvp", "yes"]], says: "saved your RSVP for Vision Night as yes" },
	"meetings.createGuestContact": {
		on: night,
		rows: [["newPerson", "Nora Quinn"]],
		says: "added Nora Quinn to People and to the guest list for Vision Night",
	},
	"meetings.createWalkInContact": {
		on: night,
		rows: [["newPerson", "Nora Quinn"]],
		says: "added Nora Quinn to People as a walk-in at Vision Night",
	},
	"meetings.recordCard": {
		on: night,
		rows: [
			["guest", "Maria Santos"],
			["card", "interested"],
		],
		says: "recorded Maria Santos's response card for Vision Night",
	},
	"meetings.clearCard": {
		on: night,
		rows: [
			["guest", "Maria Santos"],
			["card", "Cleared", "Recorded"],
		],
		says: "cleared Maria Santos's response card for Vision Night",
	},
	"meetings.copyTeamRoster": {
		on: ["meeting", "Welcome team night"],
		rows: [
			["add", ["Maria Santos", "Luis Santos"]],
			["remove", ["Ana Reyes"]],
		],
		says: "updated the guests of Welcome team night from its ministry. I added 2 and removed 1",
	},
	"meetings.setAttendance": {
		on: night,
		rows: [["presence:Maria Santos", "Excused", "Absent"]],
		says: "marked Maria Santos as excused for Vision Night",
	},
	"meetings.checkIn": {
		on: night,
		rows: [["presence:Maria Santos", "Attended", "Absent"]],
		says: "marked Maria Santos as attended for Vision Night",
	},
	"meetings.clearAttendance": {
		on: night,
		rows: [["presence:Maria Santos", "Absent", "Attended"]],
		says: "marked Maria Santos as absent for Vision Night",
	},
	"meetings.captureAttendanceBatch": {
		on: night,
		rows: [
			["presence:Maria Santos", "Attended", "Absent"],
			["presence:Luis Santos", "Attended", "Absent"],
			["presence:Ana Reyes", "Attended", "Attended"],
		],
		says: "marked attendance for 2 of 3 people for Vision Night",
	},
	"meetings.finalizeAttendance": {
		on: night,
		rows: [["attended", ["Maria Santos"]]],
		says: "finalized attendance for Vision Night",
	},
	"meetings.reconcileAttendance": {
		on: night,
		rows: [["attended", ["Maria Santos"]]],
		says: "corrected attendance for Vision Night",
	},
	"meetings.recordEvaluation": {
		on: night,
		rows: [["average", "4.5"]],
		says: "recorded your evaluation of Vision Night",
	},
	"meetings.correctEvaluation": {
		on: night,
		rows: [["average", "4.5", "4"]],
		says: "corrected your evaluation of Vision Night",
	},
	"meetings.addAttendeeNote": {
		on: night,
		rows: [
			["person", "Maria Santos"],
			["note", "Asked about kids"],
		],
		says: "added the note about Maria Santos from Vision Night",
	},
	"venues.create": { rows: [["name", "Hope Hall"]], says: "saved the venue Hope Hall" },
	"venues.edit": { on: hall, rows: [["capacity", "120", "80"]], says: "changed the capacity of Hope Hall to 120" },
	"venues.correct": { on: hall, rows: [["capacity", "120", "80"]], says: "corrected Hope Hall" },
	"venues.archive": { on: hall, rows: [["active", "Archived", "Active"]], says: "archived Hope Hall" },
	"venues.restore": { on: hall, rows: [["active", "Active", "Archived"]], says: "restored Hope Hall" },

	"documents.createFromTemplate": {
		on: ["template", "Bylaws"],
		says: "created “Bylaws” in Church Documents",
	},
	"documents.createMineFromTemplate": { on: ["template", "Bylaws"], says: "created “Bylaws” in your Documents" },
	"documents.exportNative": {
		on: paper,
		rows: [["format", "PDF"]],
		says: "saved a PDF file of “Vision statement”",
	},
	"documents.archive": { on: paper, rows: [["list", "Church Documents"]], says: "archived “Vision statement”" },
	"documents.designateCoreValues": { on: paper, says: "marked “Vision statement” as your core values" },
	"documents.importTextOrWord": {
		rows: [["title", "Vision statement"]],
		says: "created “Vision statement” from your file",
	},
	"documents.saveNative": {
		on: paper,
		rows: [["text", "New", "Old"]],
		says: "saved your changes to “Vision statement”",
	},
	"documents.generate": {
		on: ["template", "Vision flyer"],
		rows: [["format", "PDF"]],
		says: "made the PDF file from “Vision flyer”",
	},

	"notifications.markSelectedRead": {
		rows: [
			["notice", "read", { id: "n1", title: "Task due", category: "task_due", at: friday.at, zone: friday.zone }],
			["notice", "read", { id: "n2", title: "Task late", category: "task_due", at: friday.at, zone: friday.zone }],
		],
		says: "marked 2 notifications read",
	},
	"notifications.markAllVisibleRead": { rows: [["unread", 0, 5]], says: "marked your unread notifications read" },
	"notifications.setPreferences": {
		rows: [["task_due.email", false, true]],
		says: "changed your notification settings",
	},
	"notifications.digestCadence.set": {
		rows: [["planter_digest.cadence", { cadence: "daily", weekday: 1, hour: 7 }]],
		says: "set your church digest to come daily at 7:00 AM",
	},
	"notifications.oversightDigestCadence.set": {
		rows: [["oversight_digest.cadence", "Weekly on Mondays at 7:00 AM ET"]],
		says: "set your oversight digest to come weekly on Mondays at 7:00 AM ET",
	},
	"wiki.bookmarks.set": { on: article, rows: [["bookmarked", true, false]], says: "bookmarked “Discern your calling”" },
	"wiki.feedback.setMine": {
		on: article,
		rows: [["feedback", "unhelpful"]],
		says: "rated “Discern your calling” as not helpful",
	},
	"feedback.submit": {
		on: ["account", "Feedback to the Everyfield team"],
		rows: [["feedback", "I like it"]],
		says: "sent your feedback to the Everyfield team",
	},
	"wiki.organizationArticles.add": {
		on: article,
		rows: [["addedText", "Ours"]],
		says: "saved your version of “Discern your calling” as a draft. It is not published",
	},
	"wiki.organizationArticles.edit": {
		on: article,
		rows: [["articleText", "New", "Old"]],
		says: "updated your draft of “Discern your calling”. The change is not published",
	},
	"wiki.organizationArticles.publish": {
		on: article,
		rows: [["organizationVersion", "Published", "Draft"]],
		says: "published your version of “Discern your calling”",
	},
	"wiki.organizationArticles.hide": {
		on: article,
		rows: [["organizationVersion", "Hidden", "Published"]],
		says: "hid your version of “Discern your calling”",
	},

	"teams.create": { rows: [["name", "Welcome"]], says: "added the ministry Welcome" },
	"teams.edit": { on: welcome, rows: [["state", "paused", "active"]], says: "changed the status of Welcome to Paused" },
	"teams.archive": { on: welcome, rows: [["archived", true, false]], says: "archived Welcome" },
	"teams.restore": { on: welcome, rows: [["archived", false, true]], says: "restored Welcome" },
	"teams.createRole": { on: welcome, rows: [["name", "Usher"]], says: "added the role Usher to Welcome" },
	"teams.editRole": { on: usher, rows: [["leadership", true, false]], says: "updated the role Usher in Welcome" },
	"teams.retireRole": { on: usher, rows: [["retired", true, false]], says: "retired the role Usher in Welcome" },
	"teams.assignRole": {
		on: usher,
		rows: [["filledBy", "Maria Santos"]],
		says: "assigned Maria Santos to Usher in Welcome",
	},
	"teams.assignMember": {
		on: welcome,
		rows: [["member", "Maria Santos as Usher"]],
		says: "added Maria Santos as Usher in Welcome",
	},
	"teams.removeRole": {
		on: usher,
		rows: [["filledBy", null, "Maria Santos"]],
		says: "ended Maria Santos's time as Usher in Welcome",
	},
	"teams.endMembership": {
		on: welcome,
		rows: [["member", null, "Maria Santos as Usher, Greeter"]],
		says: "ended Maria Santos's time in Welcome",
	},
	"teams.reactivateMembership": {
		on: usher,
		rows: [["filledBy", "Maria Santos"]],
		says: "returned Maria Santos to Usher in Welcome",
	},
	"teams.appointLeader": {
		on: welcome,
		rows: [["leader", "Maria Santos"]],
		says: "appointed Maria Santos as the leader of Welcome",
	},
	"teams.initialize": {
		rows: [["ministries", "worship, kids"]],
		says: "imported the ministries you chose and their starter roles",
	},
	"teams.importRoles": {
		on: welcome,
		rows: [["roles", "usher"]],
		says: "imported the starter roles you chose into Welcome",
	},
	"teams.scheduleMeeting": {
		on: welcome,
		rows: [
			["date", "2026-12-18"],
			["time", "19:00"],
		],
		says: "scheduled a team meeting for Welcome on Dec 18, 2026",
	},
	"teams.offerResponsibilities": {
		on: welcome,
		rows: [["offer", "accepted", "open"]],
		says: "added the Playbook responsibilities you chose to Welcome",
	},
	"teams.addResponsibility": {
		on: welcome,
		rows: [["responsibility", "Greet every guest"]],
		says: "added the responsibility “Greet every guest” to Welcome",
	},
	"teams.editResponsibility": {
		on: duty,
		rows: [["text", "Greet each guest by name", "Greet every guest"]],
		says: "changed the responsibility to “Greet each guest by name”",
	},
	"teams.completeResponsibility": {
		on: duty,
		rows: [["done", true, false]],
		says: "marked the responsibility “Greet every guest” as done",
	},
	"teams.deleteResponsibility": {
		on: duty,
		rows: [["responsibility", null, "Greet every guest"]],
		says: "removed the responsibility “Greet every guest”",
	},
	"teams.createProgram": {
		on: welcome,
		rows: [["name", "Safety basics"]],
		says: "added the training program Safety basics to Welcome",
	},
	"teams.correctProgram": {
		on: training,
		rows: [["required", true, false]],
		says: "corrected the training program Safety basics",
	},
	"teams.setRequiredTrainingParticipants": {
		on: training,
		rows: [["requiredPeople", "Maria Santos"]],
		says: "updated who is required to take Safety basics",
	},
	"teams.attestCompletion": {
		on: training,
		rows: [["person", "Maria Santos"]],
		says: "recorded that Maria Santos completed Safety basics",
	},
	"teams.revokeCompletion": {
		on: training,
		rows: [["completion", "Maria Santos: revoked", "Maria Santos: completed"]],
		says: "revoked Maria Santos's completion of Safety basics",
	},
	"teams.recompleteTraining": {
		on: training,
		rows: [["person", "Maria Santos"]],
		says: "recorded that Maria Santos completed Safety basics again",
	},

	"phases.declare": {
		on: hope,
		rows: [["phase", { phase: 2, name: "Launch Team Formation" }]],
		says: "recorded Launch Team Formation as your church's starting phase",
	},
	"phases.transition": {
		on: hope,
		rows: [["phase", { phase: 2, name: "Launch Team Formation" }]],
		says: "moved your church to the Launch Team Formation phase",
	},
	"signals.attest": {
		on: hope,
		rows: [
			["signal", { key: "k", label: "Written core values" }],
			["value", "not_yet"],
		],
		says: "recorded your answer to “Written core values” as not yet",
	},
	"signals.correct": {
		on: hope,
		rows: [
			["signal", { key: "k", label: "Written core values" }],
			["value", "yes", "not_yet"],
		],
		says: "corrected your answer to “Written core values” to yes",
	},
	"signals.reaffirm": {
		on: hope,
		rows: [["signal", { key: "k", label: "Written core values" }]],
		says: "reaffirmed your answer to “Written core values”",
	},

	"seats.invite": { on: hope, rows: [["invitation", "ana@example.test"]], says: "invited ana@example.test" },
	"seats.resendInvitation": {
		on: ["invitation", "jordan@example.test"],
		rows: [["invitation", "sent_again", "pending"]],
		says: "renewed the invitation to jordan@example.test",
	},
	"seats.revokeInvitation": {
		on: ["invitation", "jordan@example.test"],
		rows: [["invitation", "revoked", "pending"]],
		says: "revoked the invitation to jordan@example.test",
	},
	"seats.changeOrdinaryRole": {
		on: ["seat", "Ana Reyes"],
		rows: [["role", "admin", "member"]],
		says: "changed Ana Reyes's role to Admin",
	},
	"seats.remove": {
		on: ["seat", "Ana Reyes"],
		rows: [["access", "removed", "member"]],
		says: "removed Ana Reyes's seat",
	},
	"plant.updateProfile": {
		on: hope,
		rows: [["city", "Dallas", "Austin"]],
		says: "changed the city of Hope Fellowship to Dallas",
	},
	"plant.setTimezone": {
		on: hope,
		rows: [["timeZone", "Etc/Example", "America/Chicago"]],
		says: "changed the church's time zone to Etc/Example",
	},
	"church.digestSchedule.set": {
		on: hope,
		rows: [["digestSchedule", "Weekly on Mondays at 7:00 AM ET", "Daily at 7:00 AM"]],
		says: "changed the church digest schedule to weekly on Mondays at 7:00 AM ET",
	},
	"organizations.correctReportingLocation": {
		on: ["church", "Reporting Region"],
		rows: [["reportingRegion", "Travis County, Texas"]],
		says: "corrected the reporting Region to Travis County, Texas",
	},
	"privacy.setSharing": {
		on: grace,
		rows: [["people", true, false]],
		says: "started sharing People totals with Grace Austin",
	},
	"associations.invite": {
		on: ["organization", "Grace Austin"],
		rows: [["connection", "sending church"]],
		says: "asked Grace Austin to connect",
	},
	"associations.resendInvitation": {
		on: asked,
		rows: [["invitation", "sent_again", "pending"]],
		says: "renewed the invitation to Grace Austin with a new link",
	},
	"associations.revokeInvitation": {
		on: asked,
		rows: [["invitation", "revoked", "pending"]],
		says: "withdrew the invitation to Grace Austin",
	},
	"associations.declineInvitation": {
		on: asked,
		rows: [["invitation", "declined", "pending"]],
		says: "declined the invitation from Grace Austin",
	},
	"associations.end": {
		on: grace,
		rows: [["connection", "ended", "connected"]],
		says: "ended the connection with Grace Austin",
	},
	"associations.createCode": {
		on: ["organization", "Grace Austin"],
		rows: [["codeUses", 5]],
		says: "created a new sign-up code for Grace Austin",
	},
	"associations.revokeCode": {
		on: ["signup_code", "Sign-up code made Dec 1"],
		rows: [["signupCode", "revoked", "open"]],
		says: "revoked the sign-up code. The code and its link no longer work",
	},
	"settings.saveSection": {
		on: hope,
		rows: [
			["warningDays", 14, 10],
			["alertDays", 30, 30],
		],
		says: "set Hope Fellowship's inactivity warning to 14 days and its alert to 30 days",
	},
	"account.finalizeAvatar": { on: you, rows: [["photo", ID]], says: "changed your photo" },
	"account.removeAvatar": { on: you, rows: [["accountPhoto", "none", "shown"]], says: "removed your photo" },
	"account.requestDeletion": {
		on: you,
		rows: [["account", "deletion_requested", "active"]],
		says: "requested the deletion of your login",
	},
	"organizations.updateProfile": {
		on: ["organization", "Grace Austin"],
		rows: [["contactEmail", "hello@example.test", "old@example.test"]],
		says: "changed the contact email of Grace Austin to hello@example.test",
	},
	"onboarding.declareJourney": {
		on: hope,
		rows: [["whereYouAre", "Still discerning"]],
		says: "saved where your church is today: Still discerning",
	},
	"identity.answerLeadOnboarding": {
		on: hope,
		rows: [
			["lead", "Yes"],
			["role", "Lead pastor"],
			["team", "Leadership"],
		],
		says: "assigned you the Lead pastor role in Leadership",
	},
	"onboarding.complete": {
		on: hope,
		rows: [["setup", "Finished", "Not finished"]],
		says: "finished setup for Hope Fellowship",
	},
	"onboarding.createPlant": {
		on: you,
		rows: [["church", "Hope Fellowship"]],
		says: "started Hope Fellowship in Everyfield",
	},
	"discovery.create": { on: you, rows: [["discovery", "Discovery space"]], says: "started your Discovery space" },
	"discovery.convertToPlant": {
		on: you,
		rows: [["church", "Hope Fellowship"]],
		says: "turned your Discovery space into Hope Fellowship",
	},

	"pipeline.proposeStageMove": {
		on: maria,
		rows: [["pipelineStage", "Resident", "Apprentice"]],
		says: "moved Maria Santos to Resident",
	},
	"pipeline.saveGoal": {
		on: ["organization", "New sending goal"],
		rows: [["leaderTarget", 5]],
		says: "saved your new sending goal",
	},
	"pipeline.saveStages": {
		on: ["organization", "Pipeline stages"],
		rows: [["addedStages", ["Coach"]]],
		says: "updated your pipeline stages. No person moved",
	},
	"development.saveProgram": {
		on: ["organization", "Residency"],
		rows: [["name", "Residency"]],
		says: "saved the program Residency as a draft. It is not published",
	},
	"development.draftNextVersion": {
		on: ["program", "Draft of Version 2"],
		rows: [["addedMilestones", ["Preach"]]],
		says: "saved the draft of Version 2. It is not published",
	},
	"development.enroll": { on: maria, rows: [["program", "Residency"]], says: "enrolled Maria Santos in Residency" },
	"development.updateEnrollment": {
		on: maria,
		rows: [["status", "Withdrawn", "Active"]],
		says: "ended Maria Santos's enrollment as withdrawn",
	},
	"development.applyVersion": {
		on: maria,
		rows: [["programVersion", "Version 2", "Version 1"]],
		says: "moved Maria Santos to Version 2 of the program",
	},
	"development.confirmMilestone": {
		on: maria,
		rows: [["milestone", "Preach once"]],
		says: "confirmed the milestone “Preach once” for Maria Santos",
	},
	"development.completeMilestone": {
		on: maria,
		rows: [["milestone", "Preach once"]],
		says: "recorded the milestone “Preach once” as finished for Maria Santos",
	},

	"launch.schedule": {
		on: hope,
		rows: [["launchDate", "Sun, Mar 7, 2027"]],
		says: "set Launch Sunday for Sun, Mar 7, 2027",
	},
	"launch.postpone": { on: hope, rows: [["launchDate", "Postponed"]], says: "postponed Launch Sunday" },
	"launch.recordOutcome": { on: hope, rows: [["attendance", 80]], says: "recorded what happened on Launch Sunday" },
	"launch.submitDebrief": { on: hope, rows: [["wentWell", "Music"]], says: "submitted the Launch debrief" },
	"launch.publishDebriefSummary": { on: hope, rows: [["summary", "Good"]], says: "published the Launch summary" },
	"launch.completeMilestone": {
		on: ["church", "Venue confirmed"],
		rows: [["milestone", "Complete", "Not complete"]],
		says: "marked the launch milestone Venue confirmed complete",
	},
	"launch.reopenMilestone": {
		on: ["church", "Venue confirmed"],
		rows: [["milestone", "Not complete", "Complete"]],
		says: "reopened the launch milestone Venue confirmed",
	},
	"launch.addGuestAttendance": {
		on: ["church", "Maria Santos"],
		rows: [["guest", "Maria Santos · maria@example.test"]],
		says: "added Maria Santos as a Launch Sunday guest",
	},
	"launch.correctOutcome": {
		on: ["church", "Launch Sunday"],
		rows: [["attendance", 82, 80]],
		says: "corrected what is recorded for Launch Sunday",
	},
	"launch.saveDebriefDraft": {
		on: ["church", "Launch debrief"],
		rows: [["wentWell", "Music"]],
		says: "saved the Launch debrief as a draft. It is not submitted",
	},
	"launch.saveDebriefSummaryDraft": {
		on: ["church", "Launch summary"],
		rows: [["summary", "Good"]],
		says: "saved the Launch summary as a draft. It is not published",
	},
	"launch.correctGuestAttendance": {
		on: ["church", "Maria Santos"],
		rows: [["guest", "Mary Santos · mary@example.test", "Maria Santos"]],
		says: "replaced Maria Santos with Mary Santos as a Launch Sunday guest",
	},
	"launch.setTeamGoal": {
		on: hope,
		rows: [["launchTeamGoal", "40 people", "No goal"]],
		says: "set the launch-team goal to 40 people",
	},

	"organizationIntelligence.requestRefresh": {
		on: ["organization", "Grace Austin"],
		says: "asked for a new Network Intelligence run",
	},
	"organizationIntelligence.submitFeedback": {
		on: ["organization", "Few core groups"],
		rows: [["rating", "Useful"]],
		says: "saved your rating of “Few core groups”",
	},
	"intelligence.requestRefresh": { on: hope, says: "asked for a new Plant Intelligence assessment" },
	"intelligence.submitFeedback": {
		on: ["church", "Follow-up is slow"],
		rows: [["rating", "Useful"]],
		says: "saved your rating of “Follow-up is slow”",
	},
};

test("AC:done-line-every-operation: each operation a review card can carry says in its own sentence what was done", () => {
	assert.deepEqual(Object.keys(SAID).sort(), [...operation.options].sort());
	for (const op of operation.options) {
		const { says: expected, ...c } = SAID[op];
		const line = `Done. I ${expected}.`;
		assert.equal(says(op, c), line, op);
		assert.doesNotMatch(line, /null|undefined|NaN|\[object| {2}|\.\.|[0-9a-f]{8}-/, line);
	}
});

const people = (changed: number, total: number) =>
	Array.from({ length: total }, (_, n) => one(`Person ${n + 1}`, n < changed ? "changed" : "unchanged"));
const tasks = (n: number, after: unknown): Row[] => Array.from({ length: n }, (_, i) => [`Task ${i + 1}`, after]);

test("AC:done-line-counts: a change to several people or tasks gives the count that really changed", () => {
	const tag: Case["on"] = ["tag", "Volunteers"];
	const tagged = (changed: number, total: number) =>
		says("people.assignTag", { on: tag, rows: [["tag", "Volunteers"]], saved: { people: people(changed, total) } });
	assert.equal(tagged(18, 18), "Done. I added the tag Volunteers to 18 people.");
	assert.equal(tagged(16, 18), "Done. I added the tag Volunteers to 16 of 18 people.");
	assert.equal(tagged(0, 3), "Done. I checked the tag Volunteers. All 3 people already had it.");
	assert.equal(tagged(0, 1), "Done. I checked the tag Volunteers. Person 1 already had it.");
	assert.equal(
		says("people.removeTag", {
			on: tag,
			rows: [["tag", null, "Volunteers"]],
			saved: { people: people(2, 5) },
		}),
		"Done. I took the tag Volunteers off 2 of 5 people.",
	);
	assert.equal(
		says("people.propagateAddress", { on: santos, saved: { people: people(3, 3) } }),
		"Done. I updated the address of 3 people in The Santos family.",
	);
	const bulk = (op: Operation, n: number, after: unknown) =>
		says(op, { rows: tasks(18, after), saved: { revision: `${n}` } });
	assert.equal(bulk("tasks.bulkComplete", 16, "complete"), "Done. I marked 16 of 18 tasks complete.");
	assert.equal(
		bulk("tasks.bulkReschedule", 16, "2026-12-18 America/Chicago"),
		"Done. I moved 16 of 18 tasks to Fri, Dec 18, 2026.",
	);
	assert.equal(bulk("tasks.executeHandoff", 16, "Ana Reyes"), "Done. I moved 16 of 18 follow-ups to their new owner.");
	assert.equal(
		says("tasks.createSubtask", {
			on: task,
			rows: [
				["Print", "added"],
				["Fold", "added"],
			],
		}),
		"Done. I added 2 items to the checklist of Order launch banners.",
	);
	assert.equal(
		says("tasks.createSubtask", {
			on: task,
			rows: [
				["Print", "added"],
				["Fold", "complete"],
			],
		}),
		"Done. I updated the checklist of Order launch banners.",
	);
});

test("AC:done-line-import: an import gives the number of people added, and says what is left or failed", () => {
	const imported = (status: string, created: number, skipped: number, failed: number, remaining: number) =>
		says("people.executeBulkImport", {
			saved: { import: { status, counts: { created, skipped, failed, remaining }, failed: [] } },
		});
	assert.equal(imported("complete", 1, 0, 0, 0), "Done. I added 1 person from your file.");
	assert.equal(
		imported("partial", 16, 1, 2, 0),
		"Done. I added 16 people from your file. I skipped 1 row and could not add 2 rows.",
	);
	assert.equal(
		imported("in_progress", 40, 0, 0, 200),
		"Done. I started the import. 40 people added so far, with 200 still to add.",
	);
});

test("AC:done-line-email: an email's line says only what the email service confirmed", () => {
	const mail = (op: Operation, report: object) =>
		says(op, { on: easter, rows: [["sendAt", friday]], saved: { report } });
	const scheduledAt = friday.at;
	const some = { accepted: 16, refused: 1, unknown: 1 };
	assert.equal(
		mail("communication.scheduleReviewed", { kind: "schedule", confirmation: "confirmed", scheduledAt, ...some }),
		"Done. I scheduled the email “Easter plans” for Fri, Dec 11, 9:00 AM CT, to 16 of 18 people.",
	);
	assert.equal(
		mail("communication.sendReviewed", { kind: "send", confirmation: "confirmed", ...some, leftOut: 3 }),
		"Done. I sent the email “Easter plans” to 16 of 18 people.",
	);
	assert.equal(
		mail("communication.rescheduleReviewed", {
			kind: "reschedule",
			confirmation: "confirmed",
			scheduledAt,
			open: 0,
			sent: 2,
		}),
		"Done. I moved the email “Easter plans” to Fri, Dec 11, 9:00 AM CT. It had already gone to 2 people.",
	);
	assert.equal(
		mail("communication.cancelScheduledReviewed", {
			kind: "cancel",
			confirmation: "confirmed",
			cancelled: 5,
			sent: 1,
			open: 0,
		}),
		"Done. I cancelled the email “Easter plans”. It had already gone to 1 person.",
	);
	const unsure: [Operation, object][] = [
		...(["not_confirmed", "refused"] as const).flatMap((confirmation): [Operation, object][] => [
			["communication.scheduleReviewed", { kind: "schedule", confirmation, scheduledAt, ...some, accepted: 0 }],
			["communication.sendReviewed", { kind: "send", confirmation, ...some, accepted: 0, leftOut: 0 }],
			["communication.executeResend", { kind: "send", confirmation, ...some, accepted: 0, leftOut: 0 }],
			["communication.retryProvenFailed", { kind: "send", confirmation, ...some, accepted: 0, leftOut: 0 }],
		]),
		...(["not_confirmed", "none"] as const).flatMap((confirmation): [Operation, object][] => [
			["communication.rescheduleReviewed", { kind: "reschedule", confirmation, scheduledAt, open: 2, sent: 1 }],
			["communication.cancelScheduledReviewed", { kind: "cancel", confirmation, cancelled: 0, sent: 1, open: 2 }],
		]),
		[
			"communication.replaceScheduledReviewed",
			{ kind: "replace", confirmation: "not_confirmed", scheduledAt, ...some, accepted: 0 },
		],
		...(["not_confirmed", "blocked", "refused"] as const).map((confirmation): [Operation, object] => [
			"communication.replaceScheduledReviewed",
			{ kind: "replace_stopped", confirmation, cancelled: 1, sent: 0, open: 1, people: [] },
		]),
	];
	for (const [op, report] of unsure) assert.equal(mail(op, report), null, `${op} ${JSON.stringify(report)}`);
	assert.equal(says("communication.sendReviewed", { on: easter }), null, "no report, no claim");
});

test("AC:done-line-invitation: an invitation whose email has not gone out says so and never that it was sent", () => {
	const invited: Omit<Case, "says"> = { on: hope, rows: [["invitation", "ana@example.test"]] };
	const delivery = (state: string) =>
		state === "not_sent"
			? { state, reason: "bounced" }
			: state === "sent"
				? { state, at: "2026-12-10T12:01:30.000Z" }
				: { state, since: "2026-12-10T12:01:00.000Z" };
	const out = "Done. I made the invitation for ana@example.test. Its email has not gone out.";
	for (const state of ["sending", "sent"])
		assert.equal(
			says("seats.invite", invited, { invitationDelivery: delivery(state) }),
			"Done. I invited ana@example.test.",
		);
	for (const state of ["delayed", "not_sent"])
		assert.equal(says("seats.invite", invited, { invitationDelivery: delivery(state) }), out);
	assert.equal(says("seats.invite", invited, { mailDelayed: true }), out);

	const jordan: Omit<Case, "says"> = { on: ["invitation", "jordan@example.test"] };
	assert.equal(
		says("seats.resendInvitation", jordan, { invitationDelivery: delivery("delayed") }),
		"Done. I renewed the invitation to jordan@example.test. Its email has not gone out.",
	);
	assert.equal(
		says("associations.invite", { on: ["organization", "Grace Austin"] }, { mailDelayed: true }),
		"Done. I made the invitation for Grace Austin to connect. Its email has not gone out.",
	);
	assert.equal(
		says("associations.resendInvitation", { on: asked }, { mailDelayed: true }),
		"Done. I renewed the invitation to Grace Austin with a new link. Its email has not gone out.",
	);

	const meeting = (confirmation: string, accepted: number, isNew = true) =>
		says("evry.prepareMeetingInvitation", {
			rows: [
				["meeting", { title: "Vision Night", when: "Fri", venue: null, isNew }],
				["guests", [{ name: "Maria Santos" }, { name: "Luis Santos" }]],
			],
			saved: { report: { kind: "send", confirmation, accepted, refused: 2 - accepted, unknown: 0, leftOut: 0 } },
		});
	assert.equal(
		meeting("confirmed", 1, false),
		"Done. I added 2 guests to Vision Night and saved the invitation. Sent to 1 of 2 people. Delivery not confirmed yet.",
	);
	assert.equal(
		meeting("refused", 0),
		"Done. I scheduled Vision Night, added 2 guests and saved the invitation. The invitation email has not gone out.",
	);
	assert.equal(
		meeting("not_confirmed", 0),
		"Done. I scheduled Vision Night, added 2 guests and saved the invitation. I can't confirm whether the email was sent. Check Messages.",
	);
});

test("AC:done-line-up-next: an Up next answer says whether tasks were added, saved for later or set aside", () => {
	const answered = (answer: string, saved: string) =>
		says("tasks.answerUpNext", {
			on: ["plant", "Hope Fellowship"],
			rows: tasks(3, answer),
			saved: { revision: saved },
		});
	assert.equal(answered("add", "3"), "Done. I added 3 tasks to your list.");
	assert.equal(answered("add", "2"), "Done. I added 2 of 3 tasks to your list.");
	assert.equal(answered("later", "3"), "Done. I saved 3 tasks for later.");
	assert.equal(answered("decline", "3"), "Done. I set aside 3 tasks.");
	assert.equal(
		says("tasks.addSteps", { on: article, rows: tasks(2, null), saved: { revision: "0" } }),
		"Done. I added 0 of 2 tasks from “Discern your calling” to your list.",
	);
});

test("AC:done-line-variants: an operation with two outcomes says the one that happened", () => {
	const variants: [Operation, Omit<Case, "says">, string][] = [
		["people.updatePerson", { on: maria, rows: [["phone", null, "555 0100"]] }, "removed Maria Santos's phone"],
		[
			"people.updatePerson",
			{
				on: maria,
				rows: [
					["city", "Dallas"],
					["phone", "555 0100"],
				],
			},
			"updated Maria Santos",
		],
		["people.updatePerson", { on: maria, rows: [["summaryNotes", "Sings"]] }, "updated Maria Santos"],
		[
			"people.updatePerson",
			{ on: maria, rows: [["displayName", "Maria Reyes", "Maria Santos"]] },
			"renamed Maria Santos to Maria Reyes",
		],
		[
			"people.correctCommitmentLifecycle",
			{ on: maria, rows: [["cardVoided", true, false]] },
			"voided Maria Santos's commitment card",
		],
		[
			"tasks.configureRecurrence",
			{ on: task, rows: [["recurrence", "stopped"]] },
			"stopped Order launch banners from repeating",
		],
		[
			"tasks.replacePrerequisites",
			{ on: task, rows: [["prerequisites", [], ["X"]]] },
			"cleared what Order launch banners waits on",
		],
		[
			"tasks.edit",
			{ on: ["task", "Call Bob."], rows: [["title", "Call Bob?", "Call Bob."]] },
			"renamed Call Bob. to Call Bob?",
		],
		[
			"followups.recordOutcome",
			{ on: maria, rows: [["outcome", "attempted_no_contact"]] },
			"logged that you tried to reach Maria Santos",
		],
		[
			"followups.recordOutcome",
			{ on: maria, rows: [["outcome", "no_longer_needed"]] },
			"closed the follow-up with Maria Santos",
		],
		[
			"followups.correctOutcome",
			{ on: maria, rows: [["outcome", "withdrawn"]] },
			"withdrew the entry from Maria Santos's contact log",
		],
		[
			"meetings.correctOccurrence",
			{ on: night, rows: [["voided", null, "Voided"]] },
			"restored Vision Night, so it counts again",
		],
		[
			"meetings.copyTeamRoster",
			{
				on: night,
				rows: [
					["add", []],
					["remove", []],
				],
			},
			"updated the guests of Vision Night from its ministry. No guest changed",
		],
		[
			"wiki.bookmarks.set",
			{ on: article, rows: [["bookmarked", false, true]] },
			"removed your bookmark from “Discern your calling”",
		],
		[
			"teams.completeResponsibility",
			{ on: duty, rows: [["done", false, true]] },
			"marked the responsibility “Greet every guest” as not done",
		],
		[
			"teams.offerResponsibilities",
			{ on: welcome, rows: [["offer", "declined", "open"]] },
			"declined the Playbook responsibilities for Welcome",
		],
		[
			"signals.correct",
			{
				on: hope,
				rows: [
					["signal", { label: "Core values" }],
					["value", "retracted", "yes"],
				],
			},
			"retracted your answer to “Core values”",
		],
		["privacy.setSharing", { on: grace, rows: [["tasks", false, true]] }, "stopped sharing Tasks with Grace Austin"],
		[
			"settings.saveSection",
			{ on: you, rows: [["accountName", "Sam R.", "Sam Rivera"]] },
			"changed your account name to Sam R.",
		],
		[
			"development.updateEnrollment",
			{ on: maria, rows: [["status", "Completed", "Active"]] },
			"ended Maria Santos's enrollment as completed",
		],
		[
			"development.updateEnrollment",
			{ on: maria, rows: [["cohort", "Winter", "Fall"]] },
			"updated Maria Santos's enrollment",
		],
		[
			"launch.correctGuestAttendance",
			{ on: ["church", "Maria Santos"], rows: [["guest", "Not a guest", "Maria Santos"]] },
			"took Maria Santos off the Launch Sunday guests",
		],
		[
			"launch.setTeamGoal",
			{ on: hope, rows: [["launchTeamGoal", "No goal", "40 people"]] },
			"removed the launch-team goal",
		],
		[
			"communication.templates.archiveOrDelete",
			{ on: ["template", "Welcome"], rows: [["template", "deleted"]] },
			"deleted the email template “Welcome”",
		],
	];
	for (const [op, c, expected] of variants)
		assert.equal(says(op, c), `Done. I ${expected}${/[.?]$/.test(expected) ? "" : "."}`, op);
});

test("AC:done-line-unsaved: a card that is not saved, or whose record is withheld, has no line; a change that removed its own record names nothing", () => {
	for (const op of operation.options) {
		const { says: _, ...c } = SAID[op];
		for (const over of [
			{ status: "pending", outcome: null, approvedAt: null },
			{ status: "approved", outcome: null, executing: true },
			{ outcome: "refused" },
			{ outcome: "failed" },
			{ outcome: "unknown" },
			{ status: "cancelled", outcome: null },
			{ status: "expired", outcome: null },
		])
			assert.equal(says(op, c, over), null, op);
	}
	const withheld = { review: { target: null, changes: [], withheld: true } };
	const removed: Partial<Record<Operation, string>> = {
		"people.deletePerson": "Done. I removed the person from People.",
		"people.deleteHousehold": "Done. I deleted the household.",
		"people.deleteTag": "Done. I deleted the tag.",
		"teams.deleteResponsibility": "Done. I removed the responsibility.",
	};
	for (const op of operation.options) assert.equal(says(op, SAID[op], withheld), removed[op] ?? null, op);
});
