import { counted } from "@everyfield/contracts/common";
import { draftOutcome, SHARING_CATEGORY_LABEL } from "@everyfield/evry/labels";
import {
	digestSchedule,
	fieldLabel,
	invitationName,
	reviewedNotices,
	sendTimeOf,
	sendTimeShort,
	valueText,
	type Operation,
	type Review,
} from "./model.ts";

type Side = "before" | "after";

const row = (r: Review, field: string) => r.review.changes.find((c) => c.field === field);
const raw = (r: Review, field: string, side: Side = "after") => row(r, field)?.[side];
const told = (r: Review, field: string, side: Side = "after", churchZone?: string) => {
	const value = raw(r, field, side);
	return value === null || value === undefined || value === "" ? null : valueText(field, value, churchZone);
};
const who = (r: Review, otherwise = "this person") => r.review.target?.label ?? otherwise;
const quoted = (text: string | null | undefined, otherwise: string) => (text ? `“${text}”` : otherwise);
const the = (kind: string, name: string | null | undefined) => (name ? `the ${kind} “${name}”` : `the ${kind}`);
const labelled = (r: Review, otherwise: string) => quoted(r.review.target?.label, otherwise);
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const people = (n: number) => counted(n, "person", "people");
const portion = (n: number, total: number, one: string, many = `${one}s`) =>
	n < total ? `${n.toLocaleString("en-US")} of ${counted(total, one, many)}` : counted(n, one, many);
const listed = (names: readonly string[]) =>
	names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const savedCount = (r: Review) => Number(r.receipt?.revision ?? r.review.changes.length);

const TOLD_ALONE = new Set([
	"email",
	"phone",
	"street",
	"city",
	"stateProvince",
	"postalCode",
	"country",
	"birthDate",
	"source",
	"priority",
	"category",
	"due",
	"owners",
	"when",
	"venue",
	"capacity",
	"address",
	"contactEmail",
	"contactPhone",
	"cohort",
	"programStage",
	"expectedEndOn",
	"nextMeeting",
	"state",
]);
const ALONE_LABEL: Record<string, string> = { when: "time", due: "due date" };
const NAMES = new Set(["displayName", "name", "title"]);

function edited(r: Review, thing: string, kind = "", churchZone?: string) {
	const changed = r.review.changes.filter((c) => c.field !== "reason");
	const [only] = changed;
	const whole = `updated ${kind}${thing}`;
	if (!only || changed.length > 1) return whole;
	const after = told(r, only.field, "after", churchZone);
	const before = told(r, only.field, "before");
	if (NAMES.has(only.field) && before && after) return `renamed ${kind}${before} to ${after}`;
	if (!TOLD_ALONE.has(only.field) || after?.includes("\n")) return whole;
	const label = ALONE_LABEL[only.field] ?? lower(fieldLabel(only.field, r.operation));
	const what = r.review.target?.kind === "person" ? `${thing}'s ${label}` : `the ${label} of ${kind}${thing}`;
	return after ? `changed ${what} to ${after}` : `removed ${what}`;
}

function checklist(r: Review) {
	const task = who(r, "the task");
	const groups: [string, (what: string) => string][] = [
		["added", (x) => `added ${x} to the checklist of ${task}`],
		["complete", (x) => `checked off ${x} on the checklist of ${task}`],
		["not_started", (x) => `unchecked ${x} on the checklist of ${task}`],
		["removed", (x) => `removed ${x} from the checklist of ${task}`],
	];
	const did = groups.flatMap(([after, say]) => {
		const items = r.review.changes.filter((c) => c.after === after);
		return items.length
			? [say(items.length === 1 ? (items[0]?.field ?? "1 item") : counted(items.length, "item"))]
			: [];
	});
	return did.length === 1 ? String(did[0]) : `updated the checklist of ${task}`;
}

function tagged(r: Review, side: Side) {
	const tag = told(r, "tag", side) ?? "the tag";
	const list = r.receipt?.people ?? [];
	const changed = list.filter((p) => p.outcome === "changed").length;
	const adds = side === "after";
	if (!list.length) return adds ? `added the tag ${tag}` : `took off the tag ${tag}`;
	if (!changed)
		return adds
			? `checked the tag ${tag}. ${list.length === 1 ? `${list[0]?.label} already had it` : `All ${people(list.length)} already had it`}`
			: `checked the tag ${tag}. ${list.length === 1 ? `${list[0]?.label} didn't have it` : `None of the ${people(list.length)} had it`}`;
	const on = list.length === 1 ? String(list[0]?.label) : portion(changed, list.length, "person", "people");
	return adds ? `added the tag ${tag} to ${on}` : `took the tag ${tag} off ${on}`;
}

function movedIn(r: Review) {
	const list = r.receipt?.people ?? [];
	const changed = list.filter((p) => p.outcome === "changed").length;
	const home = who(r, "the household");
	return list.length
		? `updated the address of ${portion(changed, list.length, "person", "people")} in ${home}`
		: `updated the address of everyone in ${home}`;
}

function imported(r: Review) {
	const result = r.receipt?.import;
	if (!result) return "imported the people in your file";
	const { created, skipped, failed, remaining } = result.counts;
	if (result.status === "in_progress")
		return `started the import. ${people(created)} added so far, with ${remaining.toLocaleString("en-US")} still to add`;
	const left = [
		...(skipped ? [`skipped ${counted(skipped, "row")}`] : []),
		...(failed ? [`could not add ${counted(failed, "row")}`] : []),
		...(remaining ? [`did not add ${counted(remaining, "more row")}`] : []),
	];
	return `added ${people(created)} from your file${left.length ? `. I ${listed(left)}` : ""}`;
}

const email = (r: Review) => the("email", r.review.target?.label ?? told(r, "subject"));
const sendsAt = (r: Review, at: string) => {
	const zone = (sendTimeOf(r, "after") ?? sendTimeOf(r, "before"))?.zone;
	return zone ? sendTimeShort({ at, zone }) : null;
};
const reached = (accepted: number, refused: number, unknown: number) =>
	portion(accepted, accepted + refused + unknown, "person", "people");
const alreadySent = (n: number) => (n ? `. It had already gone to ${people(n)}` : "");

function mailed(r: Review): string | null {
	const report = r.receipt?.report;
	if (!report || report.confirmation !== "confirmed") {
		return report?.kind === "cancel" && report.confirmation === "none" && report.cancelled
			? `cancelled ${email(r)} for ${people(report.cancelled)}${alreadySent(report.sent)}`
			: null;
	}
	switch (report.kind) {
		case "schedule":
		case "replace": {
			const time = sendsAt(r, report.scheduledAt);
			const to = `${time ? ` for ${time}` : ""}, to ${reached(report.accepted, report.refused, report.unknown)}`;
			return report.kind === "schedule"
				? `scheduled ${email(r)}${to}`
				: `replaced ${email(r)} and scheduled the new version${to}`;
		}
		case "reschedule": {
			const time = sendsAt(r, report.scheduledAt);
			return `moved ${email(r)} to ${time ?? "its new time"}${alreadySent(report.sent)}`;
		}
		case "cancel":
			return report.cancelled ? `cancelled ${email(r)}${alreadySent(report.sent)}` : null;
		case "send":
			return `sent ${email(r)} to ${reached(report.accepted, report.refused, report.unknown)}`;
	}
}

const resent = (r: Review) => mailed(r)?.replace(/^sent /, "resent ") ?? null;

function invitedToMeeting(r: Review): string | null {
	const report = r.receipt?.report;
	if (report?.kind !== "send") return null;
	const meeting = raw(r, "meeting") as { isNew?: unknown } | undefined;
	const guests = raw(r, "guests");
	const added = Array.isArray(guests) ? guests.filter((g: { note?: unknown }) => !g.note).length : 0;
	const name = invitationName(r);
	const did = [
		...(meeting?.isNew === true ? [`scheduled ${name}`] : []),
		...(added ? [`added ${counted(added, "guest")}${meeting?.isNew === true ? "" : ` to ${name}`}`] : []),
	];
	const saved = listed([...did, `saved the invitation${did.length ? "" : ` to ${name}`}`]);
	if (report.confirmation === "confirmed" && report.accepted > 0)
		return `${saved}. Sent to ${reached(report.accepted, report.refused, report.unknown)}. Delivery not confirmed yet`;
	if (report.confirmation === "not_confirmed")
		return `${saved}. I can't confirm whether the email was sent. Check Messages`;
	return `${saved}. The invitation email has not gone out`;
}

const NOT_OUT = "Its email has not gone out";
const emailWaits = (r: Review) =>
	r.mailDelayed === true || r.invitationDelivery?.state === "delayed" || r.invitationDelivery?.state === "not_sent";
const emailed = (r: Review, did: string, unsent = did) => (emailWaits(r) ? `${unsent}. ${NOT_OUT}` : did);

function upNext(r: Review, answer: string) {
	const n = savedCount(r);
	const tasks = portion(n, r.review.changes.length, "task");
	const from = r.operation === "tasks.addSteps" && r.review.target ? ` from “${r.review.target.label}”` : "";
	if (answer === "later") return `saved ${tasks} for later`;
	if (answer === "decline") return `set aside ${tasks}`;
	return `added ${tasks}${from} to your list`;
}

function presence(r: Review) {
	const meeting = who(r, "the meeting");
	const rows = r.review.changes.filter((c) => c.field.startsWith("presence:"));
	const changed = rows.filter((c) => c.before !== c.after);
	const [only] = rows;
	if (rows.length === 1 && only)
		return `marked ${only.field.slice("presence:".length)} as ${lower(String(only.after))} for ${meeting}`;
	return rows.length
		? `marked attendance for ${portion(changed.length, rows.length, "person", "people")} for ${meeting}`
		: `updated the attendance of ${meeting}`;
}

function roster(r: Review) {
	const size = (field: string) => {
		const value = raw(r, field);
		return Array.isArray(value) ? value.length : 0;
	};
	const [add, remove] = [size("add"), size("remove")];
	const did = [...(add ? [`added ${add}`] : []), ...(remove ? [`removed ${remove}`] : [])];
	return `updated the guests of ${who(r, "the meeting")} from its ministry${did.length ? `. I ${listed(did)}` : ". No guest changed"}`;
}

const switched = (r: Review) =>
	Object.entries(SHARING_CATEGORY_LABEL).find(([key]) => r.review.changes.some((c) => c.field === key));

const roleOf = (r: Review) => {
	const [role, ...team] = who(r, "the role").split(" · ");
	return team.length ? `${role} in ${team.join(" · ")}` : String(role);
};
const signal = (r: Review) => quoted(told(r, "signal"), "the signal");
const digest = (r: Review, name: string) => {
	const slot = digestSchedule(r.review.changes[0]?.after);
	return slot ? `set ${name} to come ${lower(slot)}` : `changed how often ${name} comes`;
};
const named = (r: Review, field: string, otherwise: string) => told(r, field) ?? otherwise;

const LINE: Record<Operation, (r: Review, churchZone?: string) => string | null> = {
	"people.createPerson": (r) =>
		`added ${told(r, "displayName") ?? ([told(r, "firstName"), told(r, "lastName")].filter(Boolean).join(" ") || "the person")} to People`,
	"people.updatePerson": (r) => edited(r, who(r)),
	"people.changeStatus": (r) => `moved ${who(r)} to ${named(r, "stage", "the new stage")}`,
	"people.deletePerson": (r) => `removed ${who(r, "the person")} from People`,
	"people.setPersonPhoto": (r) => `set ${who(r)}'s photo`,
	"people.removePersonPhoto": (r) => `removed ${who(r)}'s photo`,
	"people.restorePerson": (r) => `brought ${who(r)} back to People`,
	"people.recordAdultClassification": (r) =>
		`recorded ${who(r)}'s age group as ${lower(named(r, "adultClassification", "given"))}`,
	"people.correctAdultClassification": (r) =>
		`corrected ${who(r)}'s age group to ${lower(named(r, "adultClassification", "what you gave"))}`,
	"people.reorderPipeline": (r) => {
		const place = told(r, "columnPlace");
		return `moved ${who(r)} to ${place ? `place ${place}` : "a new place"} in the column`;
	},
	"people.createInterview": (r) => `recorded ${who(r)}'s interview`,
	"people.createAssessment": (r) => `recorded ${who(r)}'s 4 C's assessment`,
	"people.createCommitment": (r) =>
		`recorded ${who(r)}'s ${told(r, "kind") ? `${lower(named(r, "kind", ""))} ` : ""}commitment`,
	"people.withdrawCommitment": (r) => `withdrew ${who(r)}'s commitment`,
	"people.reactivateCommitment": (r) => `reactivated ${who(r)}'s commitment`,
	"people.correctCommitmentLifecycle": (r) =>
		`${raw(r, "cardVoided") === true ? "voided" : "corrected"} ${who(r)}'s commitment card`,
	"people.correctPersonRecord": (r) => `corrected ${who(r)}'s record`,
	"people.mergePeople": (r) => `merged ${named(r, "mergesIn", "the other record")} into ${named(r, "keeps", who(r))}`,
	"people.unmergePeople": (r) =>
		`undid the merge. ${named(r, "comesBack", "The other person")} and ${who(r)} are separate people again`,

	"people.addToHousehold": (r) => `added ${who(r)} to ${named(r, "household", "the household")}`,
	"people.createHouseholdWithHead": (r) =>
		`created ${named(r, "household", "the household")} with ${who(r)} as its head`,
	"people.updateHousehold": (r) => edited(r, who(r, "the household")),
	"people.deleteHousehold": (r) => `deleted ${who(r, "the household")}`,
	"people.removeFromHousehold": (r) => `took ${who(r)} out of ${told(r, "household", "before") ?? "the household"}`,
	"people.setHouseholdRole": (r) =>
		`changed ${who(r)}'s household role to ${lower(named(r, "householdRole", "the new one"))}`,
	"people.propagateAddress": movedIn,
	"people.createTag": (r) => `created the tag ${named(r, "tag", "you asked for")}`,
	"people.updateTag": (r) => edited(r, who(r, "you chose"), "the tag "),
	"people.deleteTag": (r) => (r.review.target ? `deleted the tag ${who(r)}` : "deleted the tag"),
	"people.assignTag": (r) => tagged(r, "after"),
	"people.removeTag": (r) => tagged(r, "before"),
	"people.addSkill": (r) => `added the skill ${named(r, "skill", "you gave")} to ${who(r)}`,
	"people.updateSkill": (r) => `updated ${who(r)}'s skill${told(r, "skill") ? ` ${told(r, "skill")}` : ""}`,
	"people.removeSkill": (r) => `removed the skill ${told(r, "skill", "before") ?? "you chose"} from ${who(r)}`,
	"people.addNote": (r) => `added the note to ${who(r)}`,
	"people.editNote": (r) => `changed the note on ${who(r)}`,
	"people.deleteNote": (r) => `deleted the note from ${who(r)}`,
	"people.executeBulkImport": imported,

	"communication.saveDraft": (r) =>
		draftOutcome(r)?.state === "saved" ? `saved ${email(r)} as a draft. It has not been sent` : null,
	"communication.scheduleReviewed": mailed,
	"communication.rescheduleReviewed": mailed,
	"communication.cancelScheduledReviewed": mailed,
	"communication.replaceScheduledReviewed": mailed,
	"communication.sendReviewed": mailed,
	"communication.executeResend": resent,
	"communication.retryProvenFailed": resent,
	"communication.deleteDraft": (r) => `deleted ${the("email draft", told(r, "draft", "before"))}`,
	"communication.templates.create": (r) => `saved ${the("email template", told(r, "name"))}`,
	"communication.templates.fork": (r) =>
		`copied the system template. Your copy is ${quoted(told(r, "name"), "in your templates")}`,
	"communication.templates.update": (r) =>
		`updated ${the("email template", told(r, "name") ?? told(r, "name", "before"))}`,
	"communication.templates.archiveOrDelete": (r) =>
		`${raw(r, "template") === "deleted" ? "deleted" : "archived"} ${the("email template", r.review.target?.label)}`,
	"evry.prepareMeetingInvitation": invitedToMeeting,
	"evry.reuseRecipe": invitedToMeeting,

	"tasks.create": (r) => `added ${named(r, "title", "the task")} to Tasks`,
	"tasks.configureRecurrence": (r) =>
		raw(r, "recurrence") === "stopped"
			? `stopped ${who(r, "the task")} from repeating`
			: `set ${who(r, "the task")} to repeat ${lower(named(r, "recurrence", "on its new schedule"))}`,
	"tasks.edit": (r) => edited(r, who(r, "the task")),
	"tasks.complete": (r) => `marked ${who(r, "the task")} complete`,
	"tasks.completeOccurrence": (r) => `marked this occurrence of ${who(r, "the task")} complete`,
	"tasks.reopen": (r) => `reopened ${who(r, "the task")}`,
	"tasks.changeStatus": (r) => `marked ${who(r, "the task")} ${lower(named(r, "status", "with its new status"))}`,
	"tasks.waive": (r) => `closed ${who(r, "the task")} as no longer needed`,
	"tasks.delete": (r) => `deleted ${who(r, "the task")}`,
	"tasks.bulkComplete": (r) =>
		r.review.changes.length === 1 && savedCount(r) === 1
			? `marked ${r.review.changes[0]?.field} complete`
			: `marked ${portion(savedCount(r), r.review.changes.length, "task")} complete`,
	"tasks.bulkReschedule": (r) => {
		const due = valueText("due", r.review.changes[0]?.after);
		const n = r.review.changes.length;
		const what = n === 1 && savedCount(r) === 1 ? r.review.changes[0]?.field : portion(savedCount(r), n, "task");
		return due ? `moved ${what} to ${due}` : `moved ${what} to the new due date`;
	},
	"tasks.createSubtask": checklist,
	"tasks.setSubtaskCompletion": checklist,
	"tasks.removeSubtask": checklist,
	"tasks.createFollowUp": (r) => `created a follow-up for ${who(r)}`,
	"tasks.assignFollowUp": (r) => {
		const [only] = r.review.changes;
		const owner = valueText("owners", only?.after);
		const all = r.review.changes.every((c) => c.after === only?.after);
		const what =
			r.review.changes.length === 1 && only
				? `the follow-up with ${only.field}`
				: counted(r.review.changes.length, "follow-up");
		return owner && all && only?.after && only.after !== "Needs owner"
			? `assigned ${what} to ${owner}`
			: `changed who owns ${what}`;
	},
	"tasks.reopenObligation": (r) => `reopened ${who(r, "the follow-up")}`,
	"tasks.importTemplate": (r) =>
		`added ${portion(savedCount(r), r.review.changes.length, "task")} from ${who(r, "the checklist")} to Tasks`,
	"tasks.executeHandoff": (r) =>
		`moved ${portion(savedCount(r), r.review.changes.length, "follow-up")} to ${r.review.changes.length === 1 ? "its new owner" : "their new owner"}`,
	"tasks.replacePrerequisites": (r) => {
		const waits = raw(r, "prerequisites");
		return Array.isArray(waits) && waits.length
			? `set ${who(r, "the task")} to wait on ${waits.length === 1 ? String(waits[0]) : counted(waits.length, "task")}`
			: `cleared what ${who(r, "the task")} waits on`;
	},
	"tasks.answerUpNext": (r) => upNext(r, String(r.review.changes[0]?.after)),
	"tasks.addSteps": (r) => upNext(r, "add"),
	"followups.recordOutcome": (r) =>
		raw(r, "outcome") === "attempted_no_contact"
			? `logged that you tried to reach ${who(r)}`
			: raw(r, "outcome") === "contacted"
				? `logged your contact with ${who(r)}`
				: `closed the follow-up with ${who(r)}`,
	"followups.correctOutcome": (r) =>
		raw(r, "outcome") === "withdrawn"
			? `withdrew the entry from ${who(r)}'s contact log`
			: `corrected the entry in ${who(r)}'s contact log`,
	"communication.correctContactLog": (r) => `corrected the entry in ${who(r)}'s contact log`,

	"meetings.schedule": (r, churchZone) => {
		const when = told(r, "when", "after", churchZone);
		return `scheduled ${named(r, "title", "the meeting")}${when ? ` for ${when}` : ""}`;
	},
	"meetings.edit": (r, churchZone) => edited(r, who(r, "the meeting"), "", churchZone),
	"meetings.changeStatus": (r) =>
		raw(r, "status") === "Cancelled"
			? `cancelled ${who(r, "the meeting")}`
			: `marked ${who(r, "the meeting")} ${lower(named(r, "status", "with its new status"))}`,
	"meetings.delete": (r) => `deleted ${who(r, "the meeting")} from Meetings`,
	"meetings.completePractice": (r) => `recorded ${who(r, "the practice")} as held`,
	"meetings.correctPracticeOccurrence": (r) =>
		`corrected ${who(r, "the practice")}. It is now recorded as ${raw(r, "status") === "Completed" || raw(r, "held") ? "held" : "not held"}`,
	"meetings.correctOccurrence": (r) =>
		raw(r, "voided")
			? `voided ${who(r, "the meeting")}, so it no longer counts`
			: `restored ${who(r, "the meeting")}, so it counts again`,
	"meetings.replaceAgenda": (r) => `replaced the agenda of ${who(r, "the meeting")}`,
	"meetings.populateKit": (r) => `added the Vision kit checklist to ${who(r, "the meeting")}`,
	"meetings.updateKitItem": (r) => {
		const item = told(r, "item") ?? "the item";
		const only = r.review.changes.filter((c) => c.field !== "item");
		if (only.length === 1 && only[0]?.field === "checked")
			return `${only[0].after === "Checked" ? "checked off" : "unchecked"} ${item} in the kit for ${who(r, "the meeting")}`;
		return `updated ${item} in the kit for ${who(r, "the meeting")}`;
	},
	"meetings.inviteGuest": (r) =>
		raw(r, "note")
			? `checked the guest list. ${named(r, "guest", "That person")} was already on it for ${who(r, "the meeting")}`
			: `added ${named(r, "guest", "the guest")} to the guest list for ${who(r, "the meeting")}. No invitation was sent`,
	"meetings.removeGuest": (r) =>
		`removed ${told(r, "guest", "before") ?? "the guest"} from the guest list for ${who(r, "the meeting")}`,
	"meetings.setInviter": (r) => {
		const by = told(r, "invitedBy");
		const guest = named(r, "guest", "the guest");
		return by
			? `recorded that ${by} invited ${guest} to ${who(r, "the meeting")}`
			: `cleared who invited ${guest} to ${who(r, "the meeting")}`;
	},
	"meetings.correctRsvp": (r) =>
		`changed ${named(r, "guest", "the guest")}'s RSVP for ${who(r, "the meeting")} to ${lower(named(r, "rsvp", "no answer"))}`,
	"meetings.saveOwnRsvp": (r) =>
		`saved your RSVP for ${who(r, "the meeting")} as ${lower(named(r, "yourRsvp", "given"))}`,
	"meetings.createGuestContact": (r) =>
		`added ${named(r, "newPerson", "the new person")} to People and to the guest list for ${who(r, "the meeting")}`,
	"meetings.createWalkInContact": (r) =>
		`added ${named(r, "newPerson", "the new person")} to People as a walk-in at ${who(r, "the meeting")}`,
	"meetings.recordCard": (r) =>
		`recorded ${named(r, "guest", "the guest")}'s response card for ${who(r, "the meeting")}`,
	"meetings.clearCard": (r) => `cleared ${named(r, "guest", "the guest")}'s response card for ${who(r, "the meeting")}`,
	"meetings.copyTeamRoster": roster,
	"meetings.setAttendance": presence,
	"meetings.checkIn": presence,
	"meetings.clearAttendance": presence,
	"meetings.captureAttendanceBatch": presence,
	"meetings.finalizeAttendance": (r) => `finalized attendance for ${who(r, "the meeting")}`,
	"meetings.reconcileAttendance": (r) => `corrected attendance for ${who(r, "the meeting")}`,
	"meetings.recordEvaluation": (r) => `recorded your evaluation of ${who(r, "the meeting")}`,
	"meetings.correctEvaluation": (r) => `corrected your evaluation of ${who(r, "the meeting")}`,
	"meetings.addAttendeeNote": (r) =>
		`added the note about ${named(r, "person", "the attendee")} from ${who(r, "the meeting")}`,
	"venues.create": (r) => `saved the venue ${named(r, "name", "you described")}`,
	"venues.edit": (r) => edited(r, who(r, "the venue")),
	"venues.correct": (r) => `corrected ${who(r, "the venue")}`,
	"venues.archive": (r) => `archived ${who(r, "the venue")}`,
	"venues.restore": (r) => `restored ${who(r, "the venue")}`,

	"documents.createFromTemplate": (r) => `created ${labelled(r, "the document")} in Church Documents`,
	"documents.createMineFromTemplate": (r) => `created ${labelled(r, "the document")} in your Documents`,
	"documents.exportNative": (r) => {
		const format = told(r, "format");
		return `saved a ${format ? `${format} ` : ""}file of ${labelled(r, "the document")}`;
	},
	"documents.archive": (r) => `archived ${labelled(r, "the document")}`,
	"documents.designateCoreValues": (r) => `marked ${labelled(r, "the document")} as your core values`,
	"documents.importTextOrWord": (r) => `created ${quoted(told(r, "title"), "the document")} from your file`,
	"documents.saveNative": (r) =>
		r.review.target
			? `saved your changes to “${r.review.target.label}”`
			: `created ${quoted(told(r, "title"), "the document")}`,
	"documents.generate": (r) => {
		const format = told(r, "format");
		return `made the ${format ? `${format} ` : ""}file from ${labelled(r, "the template")}`;
	},

	"notifications.markSelectedRead": (r) => {
		const notices = reviewedNotices(r);
		return notices.length === 1
			? `marked the notification ${quoted(notices[0]?.title ?? null, "you chose")} read`
			: `marked ${counted(r.review.changes.length, "notification")} read`;
	},
	"notifications.markAllVisibleRead": () => "marked your unread notifications read",
	"notifications.setPreferences": () => "changed your notification settings",
	"notifications.digestCadence.set": (r) => digest(r, "your church digest"),
	"notifications.oversightDigestCadence.set": (r) => digest(r, "your oversight digest"),

	"wiki.bookmarks.set": (r) =>
		raw(r, "bookmarked") === false
			? `removed your bookmark from ${labelled(r, "the article")}`
			: `bookmarked ${labelled(r, "the article")}`,
	"wiki.feedback.setMine": (r) => {
		const article = labelled(r, "the article");
		const vote = told(r, "feedback");
		return vote ? `rated ${article} as ${lower(vote)}` : `removed your rating of ${article}`;
	},
	"feedback.submit": () => "sent your feedback to the Everyfield team",
	"wiki.organizationArticles.add": (r) =>
		`saved your version of ${labelled(r, "the article")} as a draft. It is not published`,
	"wiki.organizationArticles.edit": (r) =>
		`updated your draft of ${labelled(r, "the article")}. The change is not published`,
	"wiki.organizationArticles.publish": (r) => `published your version of ${labelled(r, "the article")}`,
	"wiki.organizationArticles.hide": (r) => `hid your version of ${labelled(r, "the article")}`,

	"teams.create": (r) => `added the ministry ${named(r, "name", "you asked for")}`,
	"teams.edit": (r) => edited(r, who(r, "the ministry")),
	"teams.archive": (r) => `archived ${who(r, "the ministry")}`,
	"teams.restore": (r) => `restored ${who(r, "the ministry")}`,
	"teams.createRole": (r) => `added the role ${named(r, "name", "you asked for")} to ${who(r, "the ministry")}`,
	"teams.editRole": (r) => `updated the role ${roleOf(r)}`,
	"teams.retireRole": (r) => `retired the role ${roleOf(r)}`,
	"teams.assignRole": (r) => `assigned ${named(r, "filledBy", "the person")} to ${roleOf(r)}`,
	"teams.assignMember": (r) => `added ${named(r, "member", "the person")} in ${who(r, "the ministry")}`,
	"teams.removeRole": (r) => `ended ${told(r, "filledBy", "before") ?? "the person"}'s time as ${roleOf(r)}`,
	"teams.endMembership": (r) => {
		const member = told(r, "member", "before");
		return `ended ${member ? `${member.split(" as ")[0]}'s` : "the person's"} time in ${who(r, "the ministry")}`;
	},
	"teams.reactivateMembership": (r) => `returned ${named(r, "filledBy", "the person")} to ${roleOf(r)}`,
	"teams.appointLeader": (r) =>
		`appointed ${named(r, "leader", "the person")} as the leader of ${who(r, "the ministry")}`,
	"teams.initialize": () => "imported the ministries you chose and their starter roles",
	"teams.importRoles": (r) => `imported the starter roles you chose into ${who(r, "the ministry")}`,
	"teams.scheduleMeeting": (r) => {
		const date = told(r, "date");
		return `scheduled a team meeting for ${who(r, "the ministry")}${date ? ` on ${date}` : ""}`;
	},
	"teams.offerResponsibilities": (r) =>
		raw(r, "offer") === "declined"
			? `declined the Playbook responsibilities for ${who(r, "the ministry")}`
			: `added the Playbook responsibilities you chose to ${who(r, "the ministry")}`,
	"teams.addResponsibility": (r) =>
		`added the responsibility ${quoted(told(r, "responsibility"), "you gave")} to ${who(r, "the ministry")}`,
	"teams.editResponsibility": (r) => `changed the responsibility to ${quoted(told(r, "text"), "your new wording")}`,
	"teams.completeResponsibility": (r) =>
		raw(r, "done") === false
			? `marked ${the("responsibility", r.review.target?.label)} as not done`
			: `marked ${the("responsibility", r.review.target?.label)} as done`,
	"teams.deleteResponsibility": (r) => `removed ${the("responsibility", r.review.target?.label)}`,
	"teams.createProgram": (r) =>
		`added the training program ${named(r, "name", "you asked for")}${r.review.target ? ` to ${r.review.target.label}` : ""}`,
	"teams.correctProgram": (r) => `corrected the training program ${who(r, "you chose")}`,
	"teams.setRequiredTrainingParticipants": (r) => `updated who is required to take ${who(r, "the training program")}`,
	"teams.attestCompletion": (r) =>
		`recorded that ${named(r, "person", "the person")} completed ${who(r, "the training program")}`,
	"teams.revokeCompletion": (r) => {
		const name = told(r, "completion", "before")?.replace(/: completed$/, "");
		return `revoked ${name ? `${name}'s` : "the"} completion of ${who(r, "the training program")}`;
	},
	"teams.recompleteTraining": (r) =>
		`recorded that ${named(r, "person", "the person")} completed ${who(r, "the training program")} again`,

	"phases.declare": (r) => `recorded ${named(r, "phase", "the phase you gave")} as your church's starting phase`,
	"phases.transition": (r) => `moved your church to the ${named(r, "phase", "new")} phase`,
	"signals.attest": (r) => `recorded your answer to ${signal(r)} as ${lower(named(r, "value", "given"))}`,
	"signals.correct": (r) =>
		raw(r, "value") === "retracted"
			? `retracted your answer to ${signal(r)}`
			: `corrected your answer to ${signal(r)} to ${lower(named(r, "value", "what you gave"))}`,
	"signals.reaffirm": (r) => `reaffirmed your answer to ${signal(r)}`,

	"seats.invite": (r) => {
		const to = named(r, "invitation", "the person");
		return emailed(r, `invited ${to}`, `made the invitation for ${to}`);
	},
	"seats.resendInvitation": (r) => emailed(r, `renewed the invitation to ${who(r)}`),
	"seats.revokeInvitation": (r) => `revoked the invitation to ${who(r)}`,
	"seats.changeOrdinaryRole": (r) => `changed ${who(r)}'s role to ${named(r, "role", "the new one")}`,
	"seats.remove": (r) => `removed ${who(r)}'s seat`,
	"plant.updateProfile": (r) => edited(r, who(r, "the church profile")),
	"plant.setTimezone": (r) => `changed the church's time zone to ${named(r, "timeZone", "the new one")}`,
	"church.digestSchedule.set": (r) => {
		const schedule = told(r, "digestSchedule");
		return `changed the church digest schedule${schedule ? ` to ${lower(schedule)}` : ""}`;
	},
	"organizations.correctReportingLocation": (r) =>
		`corrected the reporting Region to ${named(r, "reportingRegion", "the one you chose")}`,
	"privacy.setSharing": (r) => {
		const [key, label] = switched(r) ?? [];
		const to = who(r, "the organization");
		if (!key || !label) return `changed what you share with ${to}`;
		return raw(r, key) === true ? `started sharing ${label} with ${to}` : `stopped sharing ${label} with ${to}`;
	},
	"associations.invite": (r) =>
		emailed(
			r,
			`asked ${who(r, "the organization")} to connect`,
			`made the invitation for ${who(r, "the organization")} to connect`,
		),
	"associations.resendInvitation": (r) =>
		emailed(r, `renewed the invitation to ${who(r, "the organization")} with a new link`),
	"associations.revokeInvitation": (r) => `withdrew the invitation to ${who(r, "the organization")}`,
	"associations.declineInvitation": (r) => `declined the invitation from ${who(r, "the organization")}`,
	"associations.end": (r) => `ended the connection with ${who(r, "the organization")}`,
	"associations.createCode": (r) => `created a new sign-up code for ${who(r, "your organization")}`,
	"associations.revokeCode": () => "revoked the sign-up code. The code and its link no longer work",
	"settings.saveSection": (r) =>
		row(r, "accountName")
			? `changed your account name to ${named(r, "accountName", "the new one")}`
			: `set ${who(r, "the church")}'s inactivity warning to ${counted(Number(raw(r, "warningDays")), "day")} and its alert to ${counted(Number(raw(r, "alertDays")), "day")}`,
	"account.finalizeAvatar": () => "changed your photo",
	"account.removeAvatar": () => "removed your photo",
	"account.requestDeletion": () => "requested the deletion of your login",
	"organizations.updateProfile": (r) => edited(r, who(r, "the organization profile")),
	"onboarding.declareJourney": (r) => {
		const where = told(r, "whereYouAre");
		return `saved where your church is today${where ? `: ${where}` : ""}`;
	},
	"identity.answerLeadOnboarding": (r) => {
		const [role, team] = [told(r, "role"), told(r, "team")];
		return role && team ? `assigned you the ${role} role in ${team}` : "saved your answer about who leads your church";
	},
	"onboarding.complete": (r) => `finished setup for ${who(r, "your church")}`,
	"onboarding.createPlant": (r) => `started ${named(r, "church", "your church")} in Everyfield`,
	"discovery.create": () => "started your Discovery space",
	"discovery.convertToPlant": (r) => `turned your Discovery space into ${named(r, "church", "your church")}`,

	"pipeline.proposeStageMove": (r) => `moved ${who(r)} to ${named(r, "pipelineStage", "the new stage")}`,
	"pipeline.saveGoal": (r) =>
		r.review.target && r.review.target.label !== "New sending goal"
			? `updated the sending goal ${r.review.target.label}`
			: "saved your new sending goal",
	"pipeline.saveStages": () => "updated your pipeline stages. No person moved",
	"development.saveProgram": (r) => `saved the program ${who(r, "you described")} as a draft. It is not published`,
	"development.enroll": (r) => `enrolled ${who(r)} in ${named(r, "program", "the program")}`,
	"development.updateEnrollment": (r) => {
		const ended = told(r, "status");
		return ended ? `ended ${who(r)}'s enrollment as ${lower(ended)}` : `updated ${who(r)}'s enrollment`;
	},
	"development.applyVersion": (r) =>
		`moved ${who(r)} to ${named(r, "programVersion", "the current version")} of the program`,
	"development.confirmMilestone": (r) => `confirmed ${the("milestone", told(r, "milestone"))} for ${who(r)}`,
	"development.completeMilestone": (r) =>
		`recorded ${the("milestone", told(r, "milestone"))} as finished for ${who(r)}`,
	"development.draftNextVersion": (r) => `saved the ${lower(who(r, "draft of the next version"))}. It is not published`,

	"launch.schedule": (r) => `set Launch Sunday for ${named(r, "launchDate", "the new date")}`,
	"launch.postpone": () => "postponed Launch Sunday",
	"launch.recordOutcome": () => "recorded what happened on Launch Sunday",
	"launch.submitDebrief": () => "submitted the Launch debrief",
	"launch.publishDebriefSummary": () => "published the Launch summary",
	"launch.completeMilestone": (r) => `marked the launch milestone ${who(r, "you chose")} complete`,
	"launch.reopenMilestone": (r) => `reopened the launch milestone ${who(r, "you chose")}`,
	"launch.addGuestAttendance": (r) => `added ${who(r, "the guest")} as a Launch Sunday guest`,
	"launch.correctOutcome": () => "corrected what is recorded for Launch Sunday",
	"launch.saveDebriefDraft": () => "saved the Launch debrief as a draft. It is not submitted",
	"launch.saveDebriefSummaryDraft": () => "saved the Launch summary as a draft. It is not published",
	"launch.correctGuestAttendance": (r) => {
		const guest = told(r, "guest", "before") ?? "the guest";
		const now = told(r, "guest")?.split(" · ")[0];
		return now && now !== "Not a guest"
			? `replaced ${guest} with ${now} as a Launch Sunday guest`
			: `took ${guest} off the Launch Sunday guests`;
	},
	"launch.setTeamGoal": (r) =>
		raw(r, "launchTeamGoal") === "No goal"
			? "removed the launch-team goal"
			: `set the launch-team goal to ${named(r, "launchTeamGoal", "the new number")}`,

	"organizationIntelligence.requestRefresh": () => "asked for a new Network Intelligence run",
	"organizationIntelligence.submitFeedback": (r) => `saved your rating of ${labelled(r, "the pattern")}`,
	"intelligence.requestRefresh": () => "asked for a new Plant Intelligence assessment",
	"intelligence.submitFeedback": (r) => `saved your rating of ${labelled(r, "the finding")}`,
};

const REMOVES = new Set<Operation>([
	"people.deletePerson",
	"people.deleteHousehold",
	"people.deleteTag",
	"teams.deleteResponsibility",
]);

export const CANCELED_LINE = "Canceled. Nothing changed.";

export function doneText(review: Review, churchZone?: string): string | null {
	if (review.outcome !== "completed" || (review.review.withheld && !REMOVES.has(review.operation))) return null;
	const did = LINE[review.operation](review, churchZone);
	return did && `Done. I ${did}${/[.!?]”?$/.test(did) ? "" : "."}`;
}
