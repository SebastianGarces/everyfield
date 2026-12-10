import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { READ_DOMAINS, readCatalog } from "../../../packages/evry/src/catalog/catalog.ts";
import { caseWorld, NOW, propose, read, rowsOf, sql, type Call, type CaseWorld, type Reply } from "./case-world.mts";

type Verdict = "no hint" | "fixed here" | "refused";
type Seat = "member" | "leader" | "launch" | "church" | "network";
type Subject = {
	person: string;
	meeting: string;
	task: string;
	obligation: string;
	team: string;
	record: string;
	name: string;
	plant: string;
};

const PERSON = "interviews, 4 C's, record corrections, merges";
const MEETING = "evaluation notes, card notes";
const BOTH = `${PERSON}, ${MEETING}`;
const NONE = "none";

const INVENTORY: [tool: string, touches: string, verdict: Verdict][] = [
	["people.listPeople", PERSON, "no hint"],
	["people.getPerson", `${PERSON}, private care`, "no hint"],
	["people.getPersonPhoto", PERSON, "no hint"],
	["people.checkForDuplicates", `${PERSON}, merges`, "no hint"],
	["people.getStatusWarnings", PERSON, "no hint"],
	["people.exportPeople", PERSON, "no hint"],
	["people.generateCsvTemplate", NONE, "no hint"],
	["people.getActivities", BOTH, "no hint"],
	["people.getHousehold", PERSON, "no hint"],
	["people.getHouseholdMembers", PERSON, "no hint"],
	["people.getPersonSkills", PERSON, "no hint"],
	["people.getPersonTags", PERSON, "no hint"],
	["people.getPipelineData", PERSON, "fixed here"],
	["people.listHouseholds", PERSON, "no hint"],
	["people.listTags", NONE, "no hint"],
	["communication.list", NONE, "refused"],
	["communication.preview", PERSON, "refused"],
	["communication.get", NONE, "refused"],
	["communication.forPerson", PERSON, "refused"],
	["communication.templates.list", NONE, "no hint"],
	["communication.forMeeting", MEETING, "refused"],
	["communication.meetingRecipientTracking", MEETING, "refused"],
	["communication.deliveryTotals", NONE, "refused"],
	["mail.suppression.listForSelf", NONE, "no hint"],
	["communication.getDraft", NONE, "refused"],
	["tasks.list", BOTH, "no hint"],
	["tasks.count", BOTH, "no hint"],
	["tasks.get", BOTH, "no hint"],
	["tasks.statusHistory", BOTH, "no hint"],
	["tasks.listSubtasks", BOTH, "no hint"],
	["tasks.listPrerequisites", BOTH, "no hint"],
	["tasks.findOpenOccurrence", BOTH, "no hint"],
	["tasks.readUpNext", `${BOTH}, private care`, "no hint"],
	["tasks.listFollowUpOwners", BOTH, "no hint"],
	["followups.readObligations", BOTH, "no hint"],
	["followups.listContactHistory", PERSON, "no hint"],
	["notifications.feed", BOTH, "no hint"],
	["notifications.preferences.get", NONE, "no hint"],
	["teams.list", NONE, "no hint"],
	["teams.get", PERSON, "no hint"],
	["teams.searchMembers", PERSON, "no hint"],
	["teams.staffingSummary", NONE, "no hint"],
	["teams.personTeamCounts", PERSON, "no hint"],
	["teams.staffingFacts", NONE, "no hint"],
	["teams.health", NONE, "no hint"],
	["teams.aggregateHealth", NONE, "no hint"],
	["teams.trainingMatrix", PERSON, "no hint"],
	["teams.readRequiredTrainingParticipants", PERSON, "no hint"],
	["teams.previewRequiredTrainingParticipants", PERSON, "no hint"],
	["teams.listTraining", NONE, "no hint"],
	["teams.personTraining", PERSON, "no hint"],
	["teams.trainingHistory", PERSON, "no hint"],
	["teams.personAssignments", PERSON, "no hint"],
	["teams.membershipHistory", PERSON, "no hint"],
	["teams.history", NONE, "no hint"],
	["teams.listRoles", NONE, "no hint"],
	["teams.leaderCandidates", PERSON, "no hint"],
	["teams.orgChart", PERSON, "no hint"],
	["teams.exportOrgChart", PERSON, "no hint"],
	["teams.listImportTemplates", NONE, "no hint"],
	["teams.previewTemplateImport", NONE, "no hint"],
	["teams.listResponsibilities", NONE, "no hint"],
	["teams.previewResponsibilities", NONE, "no hint"],
	["teams.listMeetings", MEETING, "no hint"],
	["meetings.list", MEETING, "no hint"],
	["meetings.get", MEETING, "no hint"],
	["meetings.hasHistory", MEETING, "no hint"],
	["meetings.readAgenda", MEETING, "no hint"],
	["meetings.listKit", MEETING, "no hint"],
	["meetings.listGuests", BOTH, "no hint"],
	["meetings.listCards", BOTH, "no hint"],
	["meetings.cardBreakdown", MEETING, "no hint"],
	["meetings.invitationAttribution", BOTH, "no hint"],
	["meetings.listCompletedPreLaunchPractices", MEETING, "no hint"],
	["meetings.getOwnRsvp", MEETING, "no hint"],
	["meetings.listAttendance", BOTH, "no hint"],
	["meetings.getEvaluation", MEETING, "no hint"],
	["venues.list", NONE, "no hint"],
	["venues.get", NONE, "no hint"],
	["venues.history", NONE, "no hint"],
	["evry.readWorkflowHint", NONE, "no hint"],
	["seats.list", NONE, "no hint"],
	["privacy.getSharing", NONE, "no hint"],
	["dashboard.availableActions", BOTH, "no hint"],
	["dashboard.metrics", BOTH, "no hint"],
	["dashboard.activity", BOTH, "no hint"],
	["dashboard.readSetupGaps", BOTH, "no hint"],
	["feedback.listOwn", NONE, "no hint"],
	["feedback.getOwnStatus", NONE, "no hint"],
	["calendar.getContext", NONE, "no hint"],
	["calendar.resolve", NONE, "no hint"],
	["wiki.search", NONE, "no hint"],
	["wiki.referenceExcerpt", NONE, "no hint"],
	["wiki.recommendForPhase", NONE, "no hint"],
	["wiki.reading.resume", NONE, "no hint"],
	["wiki.article.exportPdf", NONE, "no hint"],
	["wiki.navigation", NONE, "no hint"],
	["wiki.articles.list", NONE, "no hint"],
	["wiki.tableOfContents", NONE, "no hint"],
	["wiki.articleNeighbors", NONE, "no hint"],
	["wiki.contextGuide", NONE, "no hint"],
	["wiki.bookmarks.list", NONE, "no hint"],
	["wiki.reading.recent", NONE, "no hint"],
	["wiki.reading.stats", NONE, "no hint"],
	["wiki.feedback.getMine", NONE, "no hint"],
	["documents.listOwned", NONE, "no hint"],
	["documents.read", NONE, "no hint"],
	["documents.readCoreValuesEvidence", NONE, "no hint"],
	["documents.templates.list", NONE, "no hint"],
	["documents.templates.contextual", MEETING, "no hint"],
	["documents.templates.get", NONE, "no hint"],
	["documents.resolveContext", MEETING, "no hint"],
	["documents.preview", MEETING, "no hint"],
	["documents.history.list", NONE, "no hint"],
	["documents.history.get", NONE, "no hint"],
	["documents.download", NONE, "no hint"],
	["launch.readCountdown", NONE, "no hint"],
	["launch.readWorkspace", BOTH, "no hint"],
	["launch.readDebrief", BOTH, "no hint"],
	["associations.listInvitations", NONE, "no hint"],
	["associations.getHistory", NONE, "no hint"],
	["settings.getSection", NONE, "no hint"],
	["account.getAvatar", NONE, "no hint"],
	["communication.correctContactLog", PERSON, "no hint"],
	["notifications.markSelectedRead", NONE, "no hint"],
	["notifications.markAllVisibleRead", NONE, "no hint"],
	["notifications.setPreferences", NONE, "no hint"],
	["meetings.schedule", BOTH, "no hint"],
	["meetings.saveOwnRsvp", MEETING, "no hint"],
	["meetings.setAttendance", BOTH, "no hint"],
	["meetings.checkIn", BOTH, "no hint"],
	["meetings.clearAttendance", BOTH, "no hint"],
	["meetings.captureAttendanceBatch", BOTH, "no hint"],
	["meetings.finalizeAttendance", BOTH, "no hint"],
	["meetings.reconcileAttendance", BOTH, "no hint"],
	["settings.saveSection", NONE, "no hint"],
	["account.finalizeAvatar", NONE, "no hint"],
	["account.removeAvatar", NONE, "no hint"],
	["account.requestDeletion", NONE, "no hint"],
	["feedback.submit", NONE, "no hint"],
	["tasks.complete", BOTH, "no hint"],
	["tasks.completeOccurrence", BOTH, "no hint"],
	["tasks.reopen", BOTH, "no hint"],
	["tasks.changeStatus", BOTH, "no hint"],
	["tasks.waive", BOTH, "no hint"],
	["tasks.bulkComplete", BOTH, "no hint"],
	["tasks.createSubtask", BOTH, "no hint"],
	["tasks.setSubtaskCompletion", BOTH, "no hint"],
	["tasks.reopenObligation", BOTH, "no hint"],
	["followups.recordOutcome", PERSON, "no hint"],
	["followups.correctOutcome", PERSON, "no hint"],
	["wiki.bookmarks.set", NONE, "no hint"],
	["wiki.feedback.setMine", NONE, "no hint"],
	["documents.generate", MEETING, "no hint"],

	["people.getInterviews", "interviews", "refused"],
	["people.getAssessments", "4 C's", "refused"],
	["people.getCommitments", "commitment records", "refused"],
	["people.listRecordCorrections", "interview, 4 C's and commitment corrections", "refused"],
	["people.getMergeReview", `${PERSON}, private care`, "refused"],
	["people.previewUnmerge", `${PERSON}, private care`, "refused"],
	["people.mergedPersonDestination", "merges", "refused"],
	["people.listDuplicatePairs", "merges", "refused"],
	["meetings.evaluationHistory", "evaluation notes", "refused"],
	["meetings.compareEvaluation", "evaluation notes", "refused"],
	["meetings.evaluationTrend", "evaluation notes", "refused"],
	["people.createInterview", "interviews", "refused"],
	["people.createAssessment", "4 C's", "refused"],
	["people.correctPersonRecord", "interview, 4 C's and commitment corrections", "refused"],
	["people.deletePerson", `${PERSON}, private care`, "refused"],
	["people.restorePerson", `${PERSON}, private care`, "refused"],
	["people.mergePeople", `${PERSON}, private care`, "refused"],
	["people.unmergePeople", `${PERSON}, private care`, "refused"],
	["meetings.recordEvaluation", "evaluation notes", "refused"],
	["meetings.correctEvaluation", "evaluation notes", "refused"],
	["meetings.recordCard", "card notes", "refused"],

	["notifications.previewOversightDigest", PERSON, "no hint"],
	["pipeline.listPeople", PERSON, "no hint"],
	["development.draftPlan", NONE, "no hint"],
	["development.readProgram", PERSON, "no hint"],
	["pipeline.readGoals", NONE, "no hint"],
	["pipeline.readConversationCounts", PERSON, "no hint"],
	["oversight.listPlants", BOTH, "no hint"],
	["oversight.getPlant", BOTH, "no hint"],
	["organizationIntelligence.read", BOTH, "no hint"],
	["organizationIntelligence.readHistory", BOTH, "no hint"],
	["organizationIntelligence.readLocations", BOTH, "no hint"],
	["organizationIntelligence.readLocationHistory", BOTH, "no hint"],
	["oversight.listSendingChurches", NONE, "no hint"],
	["oversight.getSendingChurch", NONE, "no hint"],
	["associations.listCodes", NONE, "no hint"],
	["organizations.getProfile", NONE, "no hint"],
	["notifications.oversightDigestCadence.set", NONE, "no hint"],
	["associations.resendInvitation", NONE, "no hint"],
	["associations.revokeInvitation", NONE, "no hint"],
	["associations.declineInvitation", NONE, "no hint"],
	["associations.createCode", NONE, "no hint"],
	["associations.revokeCode", NONE, "no hint"],
	["organizations.updateProfile", NONE, "no hint"],
	["pipeline.proposeStageMove", PERSON, "no hint"],
	["pipeline.saveGoal", NONE, "no hint"],
	["pipeline.saveStages", NONE, "no hint"],
	["development.saveProgram", NONE, "no hint"],
	["development.draftNextVersion", NONE, "no hint"],
	["development.enroll", PERSON, "no hint"],
	["development.updateEnrollment", PERSON, "no hint"],
	["development.applyVersion", PERSON, "no hint"],
	["development.confirmMilestone", PERSON, "no hint"],
	["development.completeMilestone", PERSON, "no hint"],
	["wiki.organizationArticles.add", NONE, "no hint"],
	["wiki.organizationArticles.edit", NONE, "no hint"],
	["wiki.organizationArticles.publish", NONE, "no hint"],
	["wiki.organizationArticles.hide", NONE, "no hint"],
	["organizationIntelligence.requestRefresh", BOTH, "no hint"],
	["organizationIntelligence.submitFeedback", NONE, "no hint"],
];

const RATING = { rating: "pass" } as const;
const INTERVIEW = {
	occurredOn: "2026-10-11",
	maturity: { rating: "pass", notes: "INTERVIEW-CANARY" },
	gifted: RATING,
	chemistry: RATING,
	rightReasons: RATING,
	season: RATING,
	result: "qualified",
};
const ASKED = { ...INTERVIEW, maturity: RATING };
const LENSES = { committed: { score: 4 }, compelled: { score: 3 }, contagious: { score: 5 }, courageous: { score: 2 } };
const SCORES = Object.fromEntries(
	["attendance", "location", "logistics", "agenda", "vibe", "message", "close", "nextSteps"].map((k) => [
		`${k}Score`,
		4,
	]),
);
const MADE_UP = "00000000-0000-4000-8000-00000000d0e5";

function inputOf(tool: string, s: Subject): unknown {
	const p = { personId: s.person };
	const m = { meetingId: s.meeting };
	const t = { taskId: s.task };
	const team = { teamId: s.team };
	const document = { templateId: MADE_UP, format: "pdf", values: [], ...m };
	const inputs: Record<string, unknown> = {
		"people.listPeople": { search: s.name },
		"people.getPerson": p,
		"people.getPersonPhoto": p,
		"people.checkForDuplicates": { displayName: s.name },
		"people.getStatusWarnings": { ...p, stage: "leader" },
		"people.exportPeople": { search: s.name },
		"people.getActivities": p,
		"people.getHousehold": p,
		"people.getHouseholdMembers": p,
		"people.getPersonSkills": p,
		"people.getPersonTags": p,
		"people.listHouseholds": { search: s.name },
		"communication.preview": { subject: "Hello", body: "Hi", audience: { personIds: [s.person] } },
		"communication.forPerson": p,
		"communication.forMeeting": m,
		"communication.meetingRecipientTracking": m,
		"tasks.list": { search: s.name },
		"tasks.get": t,
		"tasks.statusHistory": t,
		"tasks.listSubtasks": { parentId: s.task },
		"tasks.listPrerequisites": t,
		"tasks.findOpenOccurrence": t,
		"tasks.listFollowUpOwners": p,
		"followups.readObligations": p,
		"followups.listContactHistory": p,
		"teams.get": team,
		"teams.searchMembers": { q: s.name },
		"teams.staffingFacts": team,
		"teams.health": team,
		"teams.trainingMatrix": team,
		"teams.readRequiredTrainingParticipants": { programId: MADE_UP },
		"teams.previewRequiredTrainingParticipants": { programId: MADE_UP, personIds: [s.person] },
		"teams.listTraining": team,
		"teams.personTraining": p,
		"teams.trainingHistory": p,
		"teams.personAssignments": p,
		"teams.membershipHistory": team,
		"teams.history": team,
		"teams.listRoles": team,
		"teams.leaderCandidates": { q: s.name },
		"teams.listResponsibilities": team,
		"teams.previewResponsibilities": team,
		"teams.listMeetings": team,
		"meetings.get": m,
		"meetings.readAgenda": m,
		"meetings.listKit": m,
		"meetings.listGuests": m,
		"meetings.listCards": m,
		"meetings.cardBreakdown": m,
		"meetings.invitationAttribution": m,
		"meetings.getOwnRsvp": m,
		"meetings.listAttendance": m,
		"meetings.getEvaluation": m,
		"documents.templates.contextual": m,
		"documents.resolveContext": document,
		"documents.preview": document,
		"documents.generate": document,
		"launch.readDebrief": { guestName: s.name },
		"communication.correctContactLog": { outcomeId: s.record, outcome: "contacted", reason: "Wrong" },
		"meetings.schedule": { type: "orientation", date: "2026-10-30", time: "18:00", guestIds: [s.person] },
		"meetings.saveOwnRsvp": { ...m, rsvp: "yes" },
		"meetings.setAttendance": { ...m, ...p, presence: "absent" },
		"meetings.checkIn": { ...m, ...p },
		"meetings.clearAttendance": { ...m, ...p },
		"meetings.captureAttendanceBatch": { ...m, entries: [{ ...p, presence: "absent" }] },
		"meetings.finalizeAttendance": { ...m, attendeeIds: [s.person] },
		"meetings.reconcileAttendance": { ...m, attendeeIds: [], reason: "Left early" },
		"tasks.complete": t,
		"tasks.completeOccurrence": t,
		"tasks.reopen": t,
		"tasks.changeStatus": { ...t, status: "in_progress" },
		"tasks.waive": { ...t, reason: "Not needed" },
		"tasks.bulkComplete": { taskIds: [s.task] },
		"tasks.createSubtask": { parentId: s.task, add: ["Call"] },
		"tasks.setSubtaskCompletion": { parentId: s.task, tick: [{ taskId: s.task, complete: true }] },
		"tasks.reopenObligation": { obligationId: s.obligation },
		"followups.recordOutcome": { ...t, outcome: "contacted", occurred: "2026-10-12", channel: "phone" },
		"followups.correctOutcome": { outcomeId: s.record, correction: { kind: "void" }, reason: "Wrong" },
		"people.getInterviews": p,
		"people.getAssessments": p,
		"people.getCommitments": p,
		"people.listRecordCorrections": { ...p, recordId: s.record },
		"people.getMergeReview": { sourceId: s.person, survivorId: MADE_UP },
		"people.previewUnmerge": { mergeId: s.record, ...p },
		"people.mergedPersonDestination": p,
		"meetings.evaluationHistory": m,
		"meetings.compareEvaluation": m,
		"meetings.evaluationTrend": {},
		"people.createInterview": { ...p, ...ASKED },
		"people.createAssessment": { ...p, occurredOn: "2026-10-12", ...LENSES },
		"people.correctPersonRecord": {
			recordType: "interview",
			recordId: s.record,
			changes: { result: "follow_up" },
			reason: "Wrong result",
		},
		"people.deletePerson": { ...p, reason: "Moved away" },
		"people.restorePerson": p,
		"people.mergePeople": { sourceId: s.person, survivorId: MADE_UP },
		"people.unmergePeople": { mergeId: s.record },
		"meetings.recordEvaluation": { ...m, scores: SCORES },
		"meetings.correctEvaluation": { ...m, changes: { vibeScore: 2 }, reason: "Too high" },
		"meetings.recordCard": { ...m, ...p, response: "interested" },
		"oversight.getPlant": { plantId: s.plant },
		"organizationIntelligence.readLocationHistory": { plantId: s.plant },
		"organizationIntelligence.requestRefresh": { plantId: s.plant },
		"pipeline.proposeStageMove": { ...p, stageId: MADE_UP },
		"development.enroll": { programId: MADE_UP, ...p, startedOn: "2026-10-12" },
	};
	return inputs[tool] ?? {};
}

const reads = new Set(Object.values(READ_DOMAINS).flatMap((a) => a.map((x) => x.operation as string)));
const call = (tool: string, s: Subject): Call =>
	reads.has(tool) ? read(tool, inputOf(tool, s)) : propose(tool, inputOf(tool, s));

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
function canon(value: unknown): unknown {
	const text = JSON.stringify(value ?? null)
		.replace(UUID, "<id>")
		.replace(/(\d{4}-\d\d-\d\d)[T ][\d:.]+(Z|[+-]\d\d:\d\d)/g, "$1")
		.replace(/"(resultId|proposalId|digest|revision)":("[^"]*"|\d+)/g, '"$1":0')
		.replaceAll("Daniel Cruz", "Ana Rivera");
	const parsed = JSON.parse(text);
	const sort = (v: unknown): unknown =>
		Array.isArray(v)
			? v.map(sort).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
			: v && typeof v === "object"
				? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sort(x)]))
				: v;
	return sort(parsed);
}

let w: CaseWorld;
type World = Awaited<ReturnType<typeof world>>;
let plain: World;
let restricted: World;

async function world(withRecords: boolean) {
	const c = await w.church();
	await w.admin.execute(sql`UPDATE plant SET name='Hope Fellowship',warning_days=1,alert_days=2 WHERE id=${c.P.id}`);
	const named = (name: string) => ({ user: { name } });
	const owner = await w.seated(c.P, "owner", named("Olive Owner"));
	const member = await w.seated(c.P, "member", named("Mia Member"));
	const leader = await w.seated(c.P, "member", named("Lee Leader"));
	const launch = await w.seated(c.P, "member", named("Lou Launch"));
	const name = withRecords ? "Daniel Cruz" : "Ana Rivera";
	const person = await c.person(name, { stage: "interviewed" });
	const lee = await c.person("Lee Leader", { stage: "leader" });
	const lou = await c.person("Lou Launch", { stage: "launch_team" });
	await w.admin.execute(sql`UPDATE person SET linked_account_id=${leader.id} WHERE id=${lee}`);
	await w.admin.execute(sql`UPDATE person SET linked_account_id=${launch.id} WHERE id=${lou}`);
	await w.apply(c.A, "teams.create", { name: "Hospitality" });
	await w.admin.execute(
		sql`UPDATE team SET leader_person_id=${lee},leader_source='explicit' WHERE plant_id=${c.P.id} AND name='Hospitality'`,
	);
	await w.apply(c.A, "meetings.schedule", {
		type: "vision_meeting",
		date: "2026-10-03",
		time: "10:00",
		guestIds: [person],
	});
	const meeting = String(
		(await w.one(sql`SELECT id FROM meeting WHERE plant_id=${c.P.id} AND type='vision_meeting'`)).id,
	);
	await w.apply(c.A, "meetings.finalizeAttendance", { meetingId: meeting, attendeeIds: [person] });
	await w.apply(c.A, "meetings.recordCard", {
		meetingId: meeting,
		personId: person,
		response: "interested",
		...(withRecords && { notes: "CARD-CANARY" }),
	});
	await w.apply(c.A, "meetings.recordEvaluation", {
		meetingId: meeting,
		scores: SCORES,
		...(withRecords && { notes: "EVAL-CANARY" }),
	});
	const church = await w.organization("sending_church", { name: "Sending Church" });
	const network = await w.organization("sending_network", { name: "Network" });
	for (const o of [church, network])
		await w.admin
			.execute(sql`INSERT INTO affiliation(plant_id,organization_id,accepted_at,share_people,share_meetings,share_tasks,share_ministry_teams,share_wiki,share_activity,shared_findings)
				VALUES(${c.P.id},${o.id},clock_timestamp()-interval '1 day',true,true,true,true,false,true,true)`);
	const seats: Record<Seat, Awaited<ReturnType<CaseWorld["seated"]>>> = {
		member,
		leader,
		launch,
		church: await w.seated(church, "member", named("Cara Church")),
		network: await w.seated(network, "owner", named("Nate Network")),
	};
	await w.admin.execute(sql`UPDATE person SET created_at=created_at-interval '5 days' WHERE plant_id=${c.P.id}`);
	await w.admin.execute(
		sql`UPDATE audit_event SET occurred_at=occurred_at-interval '5 days' WHERE tenant_id=${c.P.id}`,
	);
	if (withRecords) {
		await w.apply(c.A, "people.createInterview", { personId: person, ...INTERVIEW });
		await w.apply(c.A, "people.createAssessment", { personId: person, occurredOn: "2026-10-11", ...LENSES });
		await w.care(owner);
	}
	const record = withRecords
		? String((await w.one(sql`SELECT id FROM interview WHERE person_id=${person}`)).id)
		: randomUUID();
	const duty = await w.one(
		sql`SELECT id,obligation_id FROM task WHERE person_id=${person} AND plant_id=${c.P.id} ORDER BY id LIMIT 1`,
	);
	const team = String((await w.one(sql`SELECT id FROM team WHERE plant_id=${c.P.id}`)).id);
	const subject: Subject = {
		person,
		meeting,
		task: String(duty.id),
		obligation: String(duty.obligation_id),
		team,
		record,
		name,
		plant: c.P.id,
	};
	const assessment = withRecords
		? String((await w.one(sql`SELECT id FROM four_cs WHERE person_id=${person}`)).id)
		: randomUUID();
	return { c, owner, seats, subject, assessment };
}

before(async () => {
	w = await caseWorld("privacysweep");
	await w.at(NOW);
	plain = await world(false);
	restricted = await world(true);
});
after(() => w?.close());

async function answers(who: Parameters<CaseWorld["ask"]>[0], tools: string[], s: Subject) {
	const out = new Map<string, unknown>();
	for (let i = 0; i < tools.length; i += 8) {
		const batch = tools.slice(i, i + 8);
		const asked = await w.ask(who, "Look these up", [() => batch.map((t) => call(t, s))], { onError: "go_on" });
		batch.forEach((tool, n) => {
			const review = asked.proposals.find((p) => p.operation === tool)?.review ?? null;
			out.set(tool, { reply: asked.replies[n], review });
		});
	}
	return out;
}
const callable = async (who: Parameters<CaseWorld["actorOf"]>[0]) => {
	const catalog = readCatalog(await w.actorOf(who));
	return [
		...catalog.domains.flatMap((d) => d.operations.map((o) => o.operation)),
		...catalog.reviewedWrites.map((o) => o.operation),
	];
};
const REFUSED = INVENTORY.filter(([, , v]) => v === "refused").map(([t]) => t);

test("INV-privacy: the inventory names every tool a non-Owner/Admin seat can call, and the Owner/Admin-only tools a Member may try, once each", async () => {
	const names = INVENTORY.map(([t]) => t);
	assert.equal(new Set(names).size, names.length, "each tool once");
	const seen = new Set<string>();
	for (const who of Object.values(plain.seats)) for (const t of await callable(who)) seen.add(t);
	assert.deepEqual(
		names.filter((t) => !REFUSED.includes(t)).sort(),
		[...seen].sort(),
		"the non-refused rows are exactly the tools these seats are offered",
	);
	const owner = await callable(plain.owner);
	for (const t of REFUSED) {
		assert.ok(owner.includes(t), `${t} is an Owner tool`);
		assert.ok(!seen.has(t), `${t} is offered to no other seat`);
	}
});

test("INV-privacy: every seat that isn't an Owner or Admin gets the same answer from every tool whether or not the person has an interview, a 4 C's assessment and card notes, the meeting has evaluation notes and the Owner has private care", async () => {
	const differ: string[] = [];
	for (const seat of Object.keys(plain.seats) as Seat[]) {
		const tools = [...(await callable(plain.seats[seat])), ...REFUSED];
		const [a, b] = [
			await answers(plain.seats[seat], tools, plain.subject),
			await answers(restricted.seats[seat], tools, restricted.subject),
		];
		for (const t of tools)
			if (JSON.stringify(canon(a.get(t))) !== JSON.stringify(canon(b.get(t))))
				differ.push(
					`${seat} ${t}\n  none: ${JSON.stringify(canon(a.get(t)))}\n  some: ${JSON.stringify(canon(b.get(t)))}`,
				);
	}
	assert.deepEqual(differ, []);
});

type Who = Parameters<CaseWorld["ask"]>[0];
async function tried(who: Who, calls: Call[]) {
	const asked = await w.ask(who, "Look these up", [() => calls], { onError: "go_on" });
	return calls.map((c, n) => {
		const operation = (c.input as { operation: string }).operation;
		return { reply: asked.replies[n], cards: asked.proposals.filter((p) => p.operation === operation).length };
	});
}
const MEMBERS = ["member", "leader", "launch"] as const;
const CANARY = /INTERVIEW-CANARY|EVAL-CANARY|CARD-CANARY|CARE-CANARY/;
const refusedAlike = (a: unknown[], b: { reply: Reply; cards: number }[]) => {
	assert.deepEqual(canon(a), canon(b));
	for (const r of b) {
		assert.equal(r.cards, 0, "no review card");
		assert.match(String(r.reply.said), /No matching discriminator|unavailable tool/, JSON.stringify(r.reply));
		assert.doesNotMatch(JSON.stringify(r.reply), CANARY);
	}
};

test("INV-privacy: a Member asking Evry to record or correct an interview or a 4 C's assessment gets the same refusal for a person with none and a person with one", async () => {
	const calls = (x: World) => [
		propose("people.createInterview", { personId: x.subject.person, ...ASKED }),
		propose("people.createAssessment", { personId: x.subject.person, occurredOn: "2026-10-12", ...LENSES }),
		propose("people.correctPersonRecord", {
			recordType: "interview",
			recordId: x.subject.record,
			changes: { result: "follow_up" },
			reason: "Wrong result",
		}),
		propose("people.correctPersonRecord", {
			recordType: "assessment",
			recordId: x.assessment,
			changes: { committed: { score: 5 } },
			reason: "Wrong score",
		}),
	];
	for (const seat of MEMBERS)
		refusedAlike(await tried(plain.seats[seat], calls(plain)), await tried(restricted.seats[seat], calls(restricted)));
});

test("INV-privacy: a Member who names a real interview, assessment or evaluation id, or a made-up one, gets the same refusal", async () => {
	const x = restricted.subject;
	const calls = (interview: string, assessment: string, meetingId: string) => [
		propose("people.correctPersonRecord", { recordType: "interview", recordId: interview, changes: {}, reason: "x" }),
		propose("people.correctPersonRecord", { recordType: "assessment", recordId: assessment, changes: {}, reason: "x" }),
		read("people.listRecordCorrections", { personId: x.person, recordId: interview }),
		read("people.listRecordCorrections", { personId: x.person, recordId: assessment }),
		read("people.getInterviews", { personId: x.person }),
		read("people.getAssessments", { personId: x.person }),
		read("meetings.evaluationHistory", { meetingId }),
		read("meetings.compareEvaluation", { meetingId }),
		propose("meetings.correctEvaluation", { meetingId, changes: { vibeScore: 2 }, reason: "x" }),
	];
	for (const seat of MEMBERS) {
		const who = restricted.seats[seat];
		refusedAlike(
			await tried(who, calls(x.record, restricted.assessment, x.meeting)),
			await tried(who, calls(randomUUID(), randomUUID(), randomUUID())),
		);
	}
});

test("INV-privacy: a Member asking Evry to delete, restore, merge or unmerge a person gets the same refusal whether or not the person has interviews, assessments or private care", async () => {
	const calls = (x: World) => [
		propose("people.deletePerson", { personId: x.subject.person, reason: "Moved away" }),
		propose("people.restorePerson", { personId: x.subject.person }),
		propose("people.mergePeople", { sourceId: x.subject.person, survivorId: x.c.casey }),
		propose("people.mergePeople", { sourceId: x.c.casey, survivorId: x.subject.person }),
		read("people.getMergeReview", { sourceId: x.subject.person, survivorId: x.c.casey }),
		propose("people.unmergePeople", { mergeId: x.subject.record }),
		read("people.previewUnmerge", { mergeId: x.subject.record, personId: x.subject.person }),
	];
	for (const seat of MEMBERS)
		refusedAlike(await tried(plain.seats[seat], calls(plain)), await tried(restricted.seats[seat], calls(restricted)));
});

test("INV-privacy: a Member asking about a Vision meeting with evaluation notes and one without gets the same evaluation, the same Not included list and the same refusal to correct it", async () => {
	const calls = (x: World) => [
		read("meetings.getEvaluation", { meetingId: x.subject.meeting }),
		propose("meetings.correctEvaluation", { meetingId: x.subject.meeting, notes: "Better", changes: {}, reason: "x" }),
	];
	for (const seat of MEMBERS) {
		const [a, b] = [
			await tried(plain.seats[seat], calls(plain)),
			await tried(restricted.seats[seat], calls(restricted)),
		];
		assert.deepEqual(canon(a), canon(b));
		const [evaluation, correction] = b;
		assert.deepEqual(
			[rowsOf(evaluation!.reply).map((r) => [r.fields.recorded, r.fields.average]), evaluation!.reply.exclusions],
			[[[true, "4"]], ["evaluation notes"]],
		);
		assert.doesNotMatch(JSON.stringify(b), CANARY);
		assert.equal(correction!.cards, 0);
	}
});

test("INV-privacy: the Owner and an Admin still see the interview, the 4 C's assessment, the evaluation and the pipeline activity they saw before", async () => {
	const pipeline = async (who: Who, x: World) =>
		rowsOf(await w.look(who, "people.getPipelineData", {})).find((r) => r.id === x.subject.person)?.fields.inactivity;
	for (const who of [restricted.owner, restricted.c.A]) {
		const x = restricted.subject;
		const [interview] = rowsOf(await w.look(who, "people.getInterviews", { personId: x.person }));
		assert.deepEqual([interview?.fields.maturityNotes, interview?.fields.result], ["INTERVIEW-CANARY", "qualified"]);
		const [assessment] = rowsOf(await w.look(who, "people.getAssessments", { personId: x.person }));
		assert.deepEqual([assessment?.fields.committed, assessment?.fields.courageous], ["4", "2"]);
		const [evaluation] = rowsOf(await w.look(who, "meetings.getEvaluation", { meetingId: x.meeting }));
		assert.deepEqual([evaluation?.fields.recorded, evaluation?.fields.average], [true, "4"]);
		assert.equal(await pipeline(who, restricted), "none", "a recorded interview is activity to an Owner or Admin");
	}
	for (const who of [plain.owner, plain.c.A]) assert.equal(await pipeline(who, plain), "alert");
	for (const seat of MEMBERS)
		assert.deepEqual(
			[await pipeline(plain.seats[seat], plain), await pipeline(restricted.seats[seat], restricted)],
			["alert", "alert"],
		);
});

test("INV-privacy: no Evry answer, to a Member or to the Owner who wrote it, changes when that Owner saves a private weekly check-in, and no Evry adapter reads private care", async () => {
	const x = plain;
	const owner = await callable(x.owner);
	const seats = [x.owner, ...MEMBERS.map((s) => x.seats[s])];
	const tools = async (who: Who) => (who === x.owner ? owner : [...(await callable(who)), ...REFUSED]);
	const before = [];
	for (const who of seats) before.push(await answers(who, await tools(who), x.subject));
	await w.care(x.owner);
	const differ: string[] = [];
	for (const [n, who] of seats.entries()) {
		const now = await answers(who, await tools(who), x.subject);
		for (const [t, was] of before[n]!)
			if (JSON.stringify(canon(was)) !== JSON.stringify(canon(now.get(t))))
				differ.push(`${n} ${t}\n  was: ${JSON.stringify(canon(was))}\n  now: ${JSON.stringify(canon(now.get(t)))}`);
		assert.doesNotMatch(JSON.stringify([...now.values()]), CANARY);
	}
	assert.deepEqual(differ, []);
	const adapters = new URL("../../../packages/evry/src/", import.meta.url);
	const reading = readdirSync(adapters, { recursive: true, encoding: "utf8" })
		.filter((f) => f.endsWith(".ts"))
		.filter((f) => /private_week|createPrivateCare|personalCalendar/.test(readFileSync(new URL(f, adapters), "utf8")));
	assert.deepEqual(reading, []);
});
