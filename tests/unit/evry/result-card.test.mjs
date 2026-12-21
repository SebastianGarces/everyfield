import "../../support/check-local.mts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { cardView } from "../../../apps/web/src/features/evry/conversation/resultView.ts";

const H = "11111111-1111-4111-8111-111111111111";
const P1 = "22222222-2222-4222-8222-222222222222";
const P2 = "33333333-3333-4333-8333-333333333333";
const household = (id = H, memberCount = "2", city = "North Ridgeville") => ({
	kind: "household",
	id,
	label: "Okafor household",
	fields: { name: "Okafor household", city, memberCount, revision: "1" },
});
const member = (id, label, role) => ({ kind: "person", id, label, fields: { role, city: null, householdId: H } });
const result = (operation, rows, extra = {}) => ({
	operation,
	status: "available",
	rows,
	total: rows.length,
	page: 1,
	next: null,
	completeness: "complete",
	exclusions: [],
	...extra,
});

test("AC:EVRY-CONTEXT-BOUNDS INV-households-card: one household reads as a Households card with city, member count and no link", () => {
	const view = cardView("people.listHouseholds", result("people.listHouseholds", [household()]), null);
	assert.equal(view.title, "Households");
	assert.equal(view.summary, "1 household");
	assert.equal(view.icon, "household");
	assert.deepEqual(view.facts, []);
	const [row] = view.rows;
	assert.deepEqual(
		[row.name, row.line, row.avatar, row.href, row.mark],
		["Okafor household", "North Ridgeville · 2 members", "household", null, null],
	);
});

test("INV-households-card: the count words, 'N of M', the member word and a missing city", () => {
	const two = cardView(
		"people.listHouseholds",
		result("people.listHouseholds", [household(H, "1"), household(P1, "3", "")]),
		null,
	);
	assert.equal(two.summary, "2 households");
	assert.deepEqual(
		two.rows.map((r) => r.line),
		["North Ridgeville · 1 member", "3 members"],
	);
	const page = cardView(
		"people.listHouseholds",
		result("people.listHouseholds", [household()], { total: 30, completeness: "partial", next: 2 }),
		null,
	);
	assert.equal(page.summary, "1 of 30");
	assert.deepEqual(page.facts, ["More households match. Ask Evry for page 2."]);
});

test("INV-households-card: an empty result says so in household words", () => {
	const view = cardView("people.listHouseholds", result("people.listHouseholds", []), null);
	assert.equal(view.summary, "0 households");
	assert.deepEqual(view.facts, ["No household in this church matches, or you can't see them."]);
	const withheld = cardView(
		"people.listHouseholds",
		result("people.listHouseholds", [], { total: null, completeness: "partial", withheldRows: 1 }),
		null,
	);
	assert.deepEqual(withheld.facts, [
		"No household in this church matches, or you can't see them.",
		"1 row is no longer available and not shown.",
		"Only the first matches are shown.",
	]);
});

test("INV-household-detail: titles, a people count, member roles and links; the household row has none", () => {
	const rows = [household(), member(P1, "James Okafor", "head"), member(P2, "Ruth Allen", "spouse")];
	const one = cardView("people.getHousehold", result("people.getHousehold", rows), null);
	assert.equal(one.title, "Household");
	assert.equal(one.summary, "2 people");
	const members = cardView("people.getHouseholdMembers", result("people.getHouseholdMembers", rows), null);
	assert.equal(members.title, "Household members");
	assert.equal(members.summary, "2 people");
	assert.deepEqual(
		one.rows.map((r) => [r.name, r.line, r.href]),
		[
			["Okafor household", "North Ridgeville · 2 members", null],
			["James Okafor", "Head", `/people/${P1}`],
			["Ruth Allen", "Spouse", `/people/${P2}`],
		],
	);
	assert.ok(one.rows.filter((r) => r.avatar === "household").every((r) => r.href === null));
	assert.equal(
		cardView(
			"people.getHouseholdMembers",
			result("people.getHouseholdMembers", [household(), member(P1, "James Okafor", "head")]),
			null,
		).summary,
		"1 person",
	);
});

test("INV-household-detail: only person rows link; a person row keeps its city and stage", () => {
	const person = cardView(
		"people.listPeople",
		result("people.listPeople", [
			{ kind: "person", id: P1, label: "Alex", fields: { city: "Chicago", stage: "prospect" } },
		]),
		null,
	);
	assert.deepEqual(
		[person.title, person.summary, person.rows[0].href, person.rows[0].mark],
		["People", "1 person", `/people/${P1}`, { kind: "stage", stage: "prospect" }],
	);
});

test("a message read is a Messages card with the send time, no person wording and no avatar", () => {
	const friday = {
		kind: "message",
		id: H,
		label: "Friday note",
		fields: {
			state: "scheduled",
			sendsAt: "Fri 2026-11-06 09:00",
			sendsAtInstant: "2026-11-06T15:00:00Z",
			zone: "America/Chicago",
		},
	};
	const draft = { kind: "message", id: P1, label: "Untitled draft", fields: { state: "draft", sendsAt: null } };
	const view = cardView("communication.list", result("communication.list", [friday, draft]), null);
	assert.equal(view.title, "Messages");
	assert.equal(view.summary, "2 messages");
	assert.equal(view.icon, "message");
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.avatar, r.href]),
		[
			["Friday note", "Sends Fri, Nov 6, 9:00 AM CT", null, null],
			["Untitled draft", "Draft", null, null],
		],
	);
	const none = cardView("communication.list", result("communication.list", [], { status: "not_found" }), null);
	assert.deepEqual(none.facts.slice(0, 1), ["No draft or scheduled message in this church matches."]);
});

test("INV-communication-child-card: the email cards word a left-out child and a routed child as the Messages record does", () => {
	const children = [
		["marked as a child", "Not sent: marked as a child"],
		["sent to a parent or guardian instead", "Sent to a parent or guardian instead"],
	];
	for (const [operation, title] of [
		["communication.get", "Email results"],
		["communication.meetingRecipientTracking", "Who got the meeting's emails"],
	]) {
		const people = children.map(([value], i) => ({
			kind: "person",
			id: [P1, P2][i],
			label: `Child ${i}`,
			fields: { result: value, deliveredAt: null, openedAt: null },
		}));
		const view = cardView(operation, result(operation, people), null);
		assert.equal(view.title, title);
		assert.deepEqual(
			view.rows.map((r) => r.line),
			children.map(([, line]) => line),
		);
	}
	const emails = children.map(([value], i) => ({
		kind: "message",
		id: [P1, P2][i],
		label: "Family night",
		fields: { result: value, sentAt: "Mon 2026-11-09 08:00", deliveredAt: null, openedAt: null },
	}));
	const view = cardView("communication.forPerson", result("communication.forPerson", emails), null);
	assert.equal(view.title, "Emails");
	assert.deepEqual(
		view.rows.map((r) => r.line),
		children.map(([, line]) => `${line} · Mon 2026-11-09 08:00`),
	);
});

const T1 = "44444444-4444-4444-8444-444444444441";
const T2 = "44444444-4444-4444-8444-444444444442";
const T3 = "44444444-4444-4444-8444-444444444443";
const tag = (id, name, linkedPeople) => ({
	kind: "tag",
	id,
	label: name,
	fields: { name, color: "blue", linkedPeople, revision: "1" },
});
const linksNoPerson = (view) => view.rows.every((r) => r.href === null && r.avatar !== "person");

test("INV-result-card-tags: listTags is a Tags card with tag rows, a tag count and no person link or avatar", () => {
	const three = cardView(
		"people.listTags",
		result("people.listTags", [tag(T1, "Volunteers", "12"), tag(T2, "Worship team", "1"), tag(T3, "New", "0")]),
		null,
	);
	assert.equal(three.title, "Tags");
	assert.equal(three.summary, "3 tags");
	assert.equal(three.icon, "tag");
	assert.deepEqual(
		three.rows.map((r) => [r.name, r.line, r.avatar, r.href, r.mark]),
		[
			["Volunteers", "12 people", "tag", null, null],
			["Worship team", "1 person", "tag", null, null],
			["New", "0 people", "tag", null, null],
		],
	);
	assert.deepEqual(three.facts, []);
	assert.equal(
		cardView("people.listTags", result("people.listTags", [tag(T1, "Volunteers", "12")]), null).summary,
		"1 tag",
	);
	assert.deepEqual(cardView("people.listTags", result("people.listTags", []), null).facts, [
		"This church has no tags yet, or you can't see them.",
	]);
});

test("INV-result-card-person-fields: a person's tags and skills have their own titles and nouns and no /people/ link", () => {
	const tags = cardView(
		"people.getPersonTags",
		result("people.getPersonTags", [
			{ kind: "tag", id: T1, label: "Volunteers", fields: { name: "Volunteers", color: "blue" } },
			{ kind: "tag", id: T2, label: "Greeters", fields: { name: "Greeters", color: "green" } },
		]),
		null,
	);
	assert.deepEqual([tags.title, tags.summary, tags.icon], ["Assigned tags", "2 tags", "tag"]);
	assert.deepEqual(
		tags.rows.map((r) => [r.name, r.line]),
		[
			["Volunteers", null],
			["Greeters", null],
		],
	);
	assert.ok(linksNoPerson(tags));
	const skill = (id, name, category, proficiency) => ({
		kind: "skill",
		id,
		label: name,
		fields: { name, category, proficiency },
	});
	const skills = cardView(
		"people.getPersonSkills",
		result(
			"people.getPersonSkills",
			[skill(T1, "Guitar", "worship", "advanced"), skill(T2, "Sound desk", "tech", null)],
			{
				exclusions: ["skill notes"],
			},
		),
		null,
	);
	assert.deepEqual([skills.title, skills.summary, skills.icon], ["Skills", "2 skills", "skill"]);
	assert.deepEqual(
		skills.rows.map((r) => [r.name, r.line, r.avatar]),
		[
			["Guitar", "Worship · Advanced", "skill"],
			["Sound desk", "Tech", "skill"],
		],
	);
	assert.ok(linksNoPerson(skills));
	assert.deepEqual(skills.facts, ["Not included: skill notes."]);
	assert.equal(
		cardView("people.getPersonSkills", result("people.getPersonSkills", [skill(T1, "Guitar", "worship", null)]), null)
			.summary,
		"1 skill",
	);
});

test("INV-result-card-history: getActivities is a History card that names what happened, with no note text and no people wording", () => {
	const at = "2026-11-03T12:00:00.000Z";
	const activity = (id, label, fields) => ({
		kind: "activity",
		id,
		label,
		fields: { personId: P1, occurredAt: at, ...fields },
	});
	const rows = [
		activity(T1, "Note", { kind: "note", revision: "2" }),
		activity(T2, "Note removed", { kind: "note_removed", revision: "3" }),
		activity(T3, "Stage", { kind: "stage_changed", from: "prospect", to: "attendee" }),
		activity(H, "commitment_recorded", {
			kind: "activity",
			action: "commitment_recorded",
			from: null,
			to: null,
			householdFrom: null,
			householdTo: null,
		}),
		activity(P2, "updated", {
			kind: "activity",
			action: "updated",
			from: null,
			to: null,
			householdFrom: null,
			householdTo: "Okafor household (head)",
		}),
	];
	const view = cardView(
		"people.getActivities",
		result("people.getActivities", rows, {
			total: null,
			completeness: "partial",
			next: 2,
			exclusions: ["note bodies"],
		}),
		null,
	);
	assert.deepEqual([view.title, view.summary, view.icon], ["History", "5 activities", "activity"]);
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line]),
		[
			["Note added", "Nov 3, 2026"],
			["Note removed", "Nov 3, 2026"],
			["Stage changed", "Prospect → Attendee · Nov 3, 2026"],
			["Commitment recorded", "Nov 3, 2026"],
			["Details changed", "No household → Okafor household (head) · Nov 3, 2026"],
		],
	);
	assert.ok(linksNoPerson(view));
	assert.deepEqual(view.facts, ["More activities match. Ask Evry for page 2.", "Not included: note bodies."]);
	assert.doesNotMatch(JSON.stringify(view), /\bpeople\b|\bperson\b/i);
	assert.equal(cardView("people.getActivities", result("people.getActivities", [rows[0]]), null).summary, "1 activity");
});

test("INV-result-card-pipeline: getPipelineData is a Pipeline card of linked people with stage marks", () => {
	const card = (id, label, stage) => ({
		kind: "person",
		id,
		label,
		fields: { city: "Austin", stage, column: stage, inactivity: "none", coverage: "uncovered" },
	});
	const view = cardView(
		"people.getPipelineData",
		result("people.getPipelineData", [card(P1, "James Okafor", "interviewed"), card(P2, "Ruth Allen", "prospect")], {
			total: 30,
			completeness: "partial",
			next: 2,
			exclusions: ["email", "phone"],
		}),
		null,
	);
	assert.deepEqual([view.title, view.summary, view.icon], ["Pipeline", "2 of 30", "people"]);
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.avatar, r.href, r.mark]),
		[
			["James Okafor", "Austin", "person", `/people/${P1}`, { kind: "stage", stage: "interviewed" }],
			["Ruth Allen", "Austin", "person", `/people/${P2}`, { kind: "stage", stage: "prospect" }],
		],
	);
	assert.deepEqual(view.facts, ["More people match. Ask Evry for page 2.", "Not included: email, phone."]);
});

const DIGEST = "a".repeat(64);
test("INV-result-card-import: the template, a preview and a receipt read as a file and its rows, not as people", () => {
	const template = cardView(
		"people.generateCsvTemplate",
		result(
			"people.generateCsvTemplate",
			[
				{
					kind: "file",
					id: "people-import-template.csv",
					label: "people-import-template.csv",
					fields: { mediaType: "text/csv; charset=utf-8", columns: "first_name,last_name,email,phone\r\n" },
				},
			],
			{ exclusions: ["church data"] },
		),
		null,
	);
	assert.deepEqual([template.title, template.summary, template.icon], ["Import template", "1 file", "file"]);
	assert.deepEqual(
		template.rows.map((r) => [r.name, r.line, r.avatar, r.href]),
		[["people-import-template.csv", "4 columns", "file", null]],
	);
	assert.deepEqual(template.facts, ["Not included: church data."]);

	const file = {
		kind: "file",
		id: DIGEST,
		label: "Import preview",
		fields: {
			fileDigest: DIGEST,
			reviewDigest: DIGEST,
			rows: "3",
			valid: "2",
			invalid: "1",
			existingDuplicates: "1",
			withinFileDuplicates: "1",
		},
	};
	const valid = (n, name, suggested, extra = {}) => ({
		kind: "import",
		id: String(n),
		label: name,
		fields: {
			status: "valid",
			suggested,
			duplicatePersonIds: null,
			withinFileDuplicateOf: null,
			problems: null,
			...extra,
		},
	});
	const preview = cardView(
		"people.previewImport",
		result(
			"people.previewImport",
			[
				file,
				valid(2, "Ada Park", "create_and_review", { duplicatePersonIds: P1 }),
				{
					kind: "import",
					id: "3",
					label: "Row 3",
					fields: {
						status: "invalid",
						suggested: null,
						duplicatePersonIds: null,
						withinFileDuplicateOf: null,
						problems: "name_required,invalid_email",
					},
				},
				valid(4, "Ada Park", "skip", { withinFileDuplicateOf: "2" }),
				{ kind: "person", id: P1, label: "Ada Parker", fields: { match: "exact" } },
			],
			{ total: 3, exclusions: ["contact values", "notes"] },
		),
		null,
	);
	assert.deepEqual([preview.title, preview.summary, preview.icon], ["Import preview", "3 rows", "file"]);
	assert.deepEqual(
		preview.rows.map((r) => [r.name, r.line, r.avatar, r.href, r.mark]),
		[
			["Your file", "2 valid rows · 1 invalid row · 1 possible duplicate", "file", null, null],
			["Row 2", "Ada Park · Add, then review the possible duplicate", null, null, null],
			["Row 3", "Name required · Email not valid", null, null, { kind: "status", text: "Invalid", warn: true }],
			["Row 4", "Ada Park · Same as row 2 · Skip suggested", null, null, null],
			["Ada Parker", null, "person", `/people/${P1}`, { kind: "match", exact: true }],
		],
	);

	const receipt = cardView(
		"people.getImportReceipt",
		result(
			"people.getImportReceipt",
			[
				{ kind: "file", id: H, label: "partial", fields: { created: "1", skipped: "1", failed: "1", remaining: "0" } },
				{ kind: "import", id: "2", label: "created", fields: { status: "created", personId: P1, reason: null } },
				{ kind: "person", id: P1, label: "Imported person", fields: { row: "2" } },
				{ kind: "import", id: "3", label: "skipped", fields: { status: "skipped", personId: null, reason: null } },
				{
					kind: "import",
					id: "4",
					label: "failed",
					fields: { status: "failed", personId: null, reason: "email: the email address is not valid" },
				},
			],
			{ total: 3 },
		),
		null,
	);
	assert.deepEqual([receipt.title, receipt.summary], ["Import results", "3 rows"]);
	assert.deepEqual(
		[receipt.lead?.name, receipt.lead?.line, receipt.lead?.href, receipt.lead?.mark],
		["Import partly complete", "1 added · 1 skipped · 1 failed", null, null],
	);
	assert.deepEqual(
		receipt.rows.map((r) => [r.name, r.line, r.href, r.mark]),
		[
			["Row 2", null, `/people/${P1}`, { kind: "status", text: "Added", warn: false }],
			["Row 3", null, null, { kind: "status", text: "Skipped", warn: false }],
			["Row 4", "email: the email address is not valid", null, { kind: "status", text: "Failed", warn: true }],
		],
	);
	for (const view of [template, preview, receipt]) assert.doesNotMatch(view.summary, /person|people/);
});

test("INV-result-card-export: exportPeople is a count card: the export count, no rows and where the file is", () => {
	const exported = (matched) =>
		result(
			"people.exportPeople",
			[
				{
					kind: "file",
					id: "export",
					label: "people-2026-11-11.csv",
					fields: {
						matched: String(matched),
						returned: String(matched),
						completeness: "complete",
						mediaType: "text/csv; charset=utf-8",
					},
				},
			],
			{ total: matched, exclusions: ["contact values", "notes", "csv bytes"] },
		);
	const view = cardView("people.exportPeople", exported(203), null);
	assert.deepEqual(
		[view.title, view.summary, view.icon, view.rows, view.facts],
		["Directory export", "203 people", "file", [], ["Download the file from the People page."]],
	);
	assert.equal(cardView("people.exportPeople", exported(1), null).summary, "1 person");
});

test("INV-result-card-duplicate-pairs: listDuplicatePairs is a Duplicates to review card that counts pairs: each imported person links to their page with the person they may duplicate", () => {
	const pair = (id, label, mayDuplicate) => ({
		kind: "person",
		id,
		label,
		fields: { mayDuplicateId: P2, mayDuplicate },
	});
	const exclusions = ["pairs marked not a duplicate", "retired or merged people", "pairs no import flagged"];
	const view = cardView(
		"people.listDuplicatePairs",
		result(
			"people.listDuplicatePairs",
			[pair(P1, "John Smith", "Jon Smith"), pair(H, "Casey Brooks", "Casey Morgan")],
			{
				exclusions,
			},
		),
		null,
	);
	assert.deepEqual([view.title, view.summary, view.icon], ["Duplicates to review", "2 pairs", "people"]);
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.avatar, r.href, r.mark]),
		[
			["John Smith", "May duplicate Jon Smith", "person", `/people/${P1}`, null],
			["Casey Brooks", "May duplicate Casey Morgan", "person", `/people/${H}`, null],
		],
	);
	assert.deepEqual(view.facts, [
		"Not included: pairs marked not a duplicate, retired or merged people, pairs no import flagged.",
	]);
	const partial = cardView(
		"people.listDuplicatePairs",
		result("people.listDuplicatePairs", [pair(P1, "John Smith", "Jon Smith")], {
			total: null,
			completeness: "partial",
		}),
		null,
	);
	assert.equal(partial.summary, "1 pair");
	assert.equal(partial.facts[0], "Only the first matches are shown.");
	const none = cardView("people.listDuplicatePairs", result("people.listDuplicatePairs", []), null);
	assert.deepEqual(
		[none.summary, none.facts],
		["0 pairs", ["No import has flagged a possible duplicate that still needs review."]],
	);
});

test("INV-result-card-tasks: task rows say due, owner and overdue in words and open the task in Tasks", () => {
	const T1 = "44444444-4444-4444-8444-444444444444";
	const task = (id, label, fields) => ({ kind: "task", id, label, fields: { status: "not_started", ...fields } });
	const view = cardView(
		"tasks.list",
		result("tasks.list", [
			task(T1, "Order launch banners", { due: "2026-10-09", overdue: true, owners: "Ana Rivera", needsOwner: false }),
			task(P1, "Research sound systems", { due: null, overdue: false, owners: null, needsOwner: true }),
			task(P2, "Pray for the launch", {
				due: "2026-11-15 09:30 America/Chicago",
				owners: "you",
				status: "in_progress",
			}),
			task(H, "Set out chairs", { owners: null, needsOwner: true, parentId: T1 }),
		]),
		null,
	);
	assert.equal(view.title, "Tasks");
	assert.equal(view.summary, "4 tasks");
	assert.equal(view.icon, "task");
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.mark, r.avatar, r.href]),
		[
			[
				"Order launch banners",
				"Due Oct 9 · Ana Rivera",
				{ kind: "status", text: "Overdue", warn: true },
				"task",
				`/tasks?task=${T1}`,
			],
			["Research sound systems", "Needs owner", null, "task", `/tasks?task=${P1}`],
			[
				"Pray for the launch",
				"Due Nov 15, 9:30 AM CT · Yours",
				{ kind: "status", text: "In progress", warn: false },
				"task",
				`/tasks?task=${P2}`,
			],
			["Set out chairs", "Needs owner", null, "task", `/tasks?task=${T1}`],
		],
	);
	const count = cardView(
		"tasks.count",
		result(
			"tasks.count",
			[
				{ kind: "tally", id: "status:not_started", label: "not_started", fields: { count: 3, of: "tasks" } },
				{ kind: "tally", id: "checklist", label: "checklist rows", fields: { count: 2, complete: 1 } },
			],
			{ total: 5 },
		),
		null,
	);
	assert.equal(count.summary, "5 tasks");
	assert.deepEqual(
		count.rows.map((r) => [r.name, r.line]),
		[
			["Not started", "3 tasks"],
			["Checklist items", "1 of 2 items done"],
		],
	);
});

test("INV-result-card-phases: the journey names the current phase and its start, and a criterion without data says so", () => {
	const journey = cardView(
		"phases.readHistory",
		result("phases.readHistory", [
			{
				kind: "phase",
				id: "current",
				label: "Core Group Development",
				fields: { current: true, phase: "1", since: "2026-08-03", timeZone: "America/Chicago", declarable: false },
			},
			{
				kind: "phase",
				id: "entry:1",
				label: "Discovery",
				fields: {
					entry: "movement",
					direction: "backward",
					reason: "Starting over",
					by: "Nate Ellis",
					on: "2026-04-01",
				},
			},
		]),
		null,
	);
	assert.deepEqual(
		[journey.title, journey.summary, journey.icon],
		["Phase journey", "Core Group Development", "phase"],
	);
	assert.equal(journey.rows[0].line, "Current phase · since Aug 3, 2026");
	assert.deepEqual(journey.rows[1].mark, { kind: "status", text: "Backward", warn: true });
	assert.ok(journey.rows.every((r) => r.href === null));

	const readiness = cardView(
		"phases.readReadiness",
		result("phases.readReadiness", [
			{ kind: "phase", id: "1", label: "Core Group Development", fields: { next: "Launch Team Formation" } },
			{ kind: "criterion", id: "committed_adults", label: "30 committed adults", fields: { status: "no data yet" } },
			{ kind: "criterion", id: "worship_leader", label: "Worship leader identified", fields: { status: "met" } },
		]),
		null,
	);
	assert.deepEqual([readiness.title, readiness.summary], ["Exit criteria", "2 criteria"]);
	assert.deepEqual(
		readiness.rows.map((r) => [r.name, r.line]),
		[
			["Core Group Development", "Before Launch Team Formation"],
			["30 committed adults", "No data yet"],
			["Worship leader identified", "Met"],
		],
	);

	const criteria = cardView(
		"intelligence.readExitCriteria",
		result("intelligence.readExitCriteria", [
			{ kind: "phase", id: "1", label: "Core Group Development", fields: { next: "Launch Team Formation" } },
			{
				kind: "criterion",
				id: "committed_adults",
				label: "30 committed adults",
				fields: { status: "not met", reading: "18 of 30 committed adults" },
			},
			{
				kind: "criterion",
				id: "geographic_area",
				label: "Geographic area set",
				fields: { status: "no data yet", reading: null },
			},
		]),
		null,
	);
	assert.deepEqual(
		criteria.rows.map((r) => [r.name, r.line]),
		[
			["Core Group Development", "Before Launch Team Formation"],
			["30 committed adults", "Not met · 18 of 30 committed adults"],
			["Geographic area set", "No data yet"],
		],
	);

	const steps = cardView(
		"intelligence.readJourney",
		result("intelligence.readJourney", [
			{
				kind: "phase",
				id: "d1",
				label: "Launch Sunday scheduled",
				fields: {
					entry: "launch_date",
					fromDate: null,
					toDate: "2027-03-07",
					reason: null,
					by: "Nate",
					on: "2026-10-01",
				},
			},
			{
				kind: "phase",
				id: "m1",
				label: "Core Group Development",
				fields: { entry: "movement", direction: "forward", reason: "Weekly meetings", by: "Nate", on: "2026-08-03" },
			},
		]),
		null,
	);
	assert.deepEqual(
		steps.rows.map((r) => [r.name, r.line]),
		[
			["Launch Sunday scheduled", "to Mar 7, 2027 · Nate · Oct 1, 2026"],
			["Moved to Core Group Development", "Weekly meetings · Nate · Aug 3, 2026"],
		],
	);
});

test("INV-result-card-corrections: a correction row lists each field old to new, and a row in another shape breaks nothing", async () => {
	const { cardView } = await import("../../../apps/web/src/features/evry/conversation/resultView.ts");
	const row = (changes) => ({
		kind: "correction",
		id: "c1",
		label: "interview corrected 2026-11-13",
		fields: { recordType: "interview", correctedAt: "2026-11-13T18:00:00Z", reason: null, changes },
	});
	const result = (rows) => ({
		operation: "people.listRecordCorrections",
		status: "available",
		rows,
		total: rows.length,
		page: 1,
		next: null,
		completeness: "complete",
		exclusions: [],
	});
	const view = cardView(
		"people.listRecordCorrections",
		result([row(JSON.stringify([{ field: "occurredOn", old: "2026-11-12", new: "2026-10-02" }]))]),
		null,
	);
	assert.deepEqual(view.rows[0].details, [{ label: "Date", value: "2026-11-12 → 2026-10-02" }]);
	assert.equal(view.summary, "1 correction");
	assert.equal(
		cardView("people.listRecordCorrections", result([row("occurredOn: a -> b")]), null).rows[0].details,
		undefined,
	);
});

const M1 = "44444444-4444-4444-8444-444444444444";
const M2 = "55555555-5555-4555-8555-555555555555";
const M3 = "66666666-6666-4666-8666-666666666666";

test("INV-meetings-not-recorded: a Vision night with no attendance recorded says not recorded on the trend card, never 0 attended", () => {
	const point = (id, date, attended) => ({ kind: "item", id, label: "Vision Meeting", fields: { date, attended } });
	const view = cardView(
		"meetings.attendanceTrend",
		result("meetings.attendanceTrend", [
			point(M1, "2026-10-29", "18"),
			point(M2, "2026-11-05", "not recorded"),
			point(M3, "2026-11-08", "24"),
		]),
		null,
	);
	assert.equal(view.title, "Attendance trend");
	assert.deepEqual(
		view.rows.map((r) => [r.line, r.mark?.text ?? null]),
		[
			["Oct 29, 2026 · 18 attended", null],
			["Nov 5, 2026 · Not recorded", "Not recorded"],
			["Nov 8, 2026 · 24 attended", null],
		],
	);
	assert.equal(JSON.stringify(view).includes("0 attended"), false);
});

test("INV-meetings-rsvp: guests on an RSVP card are marked by their answer, never as attended, and link to their person", () => {
	const guest = (id, label, rsvp) => ({ kind: "person", id, label, fields: { rsvp, invitedBy: null } });
	const view = cardView(
		"meetings.listGuests",
		result("meetings.listGuests", [
			guest(P1, "Kevin Walsh", "yes"),
			guest(P2, "Joy Lee", "no"),
			guest(H, "Elena Garcia", "no answer"),
		]),
		null,
	);
	assert.equal(view.title, "RSVPs");
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.mark?.text, r.href]),
		[
			["Kevin Walsh", "RSVP yes", `/people/${P1}`],
			["Joy Lee", "RSVP no", `/people/${P2}`],
			["Elena Garcia", "No answer", `/people/${H}`],
		],
	);
	assert.equal(/attend/i.test(JSON.stringify(view.rows)), false);
	assert.match(view.facts.join(" "), /an RSVP is not attendance/i);
});

test("INV-meetings-list: a meetings list row says when and where in the church's words, marks a cancelled one and opens the meeting", () => {
	const meeting = (id, label, status) => ({
		kind: "meeting",
		id,
		label,
		fields: { status, when: "Thu, Nov 12, 2026, 7:00 PM CST", venue: "Coffee shop" },
	});
	const view = cardView(
		"meetings.list",
		result("meetings.list", [
			meeting(M1, "Coffee with Pastor Nate", "cancelled"),
			meeting(M2, "Vision Meeting #4", "planning"),
		]),
		null,
	);
	assert.deepEqual([view.title, view.summary], ["Meetings", "2 meetings"]);
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.mark?.text ?? null, r.href]),
		[
			["Coffee with Pastor Nate", "Thu, Nov 12, 2026, 7:00 PM CST · Coffee shop", "Cancelled", `/meetings/${M1}`],
			["Vision Meeting #4", "Thu, Nov 12, 2026, 7:00 PM CST · Coffee shop", null, `/meetings/${M2}`],
		],
	);
});

test('INV-result-card-zones: every time whose saved value names a zone reads as "7:00 PM CT", and one saved without a zone gains none', () => {
	const line = (operation, kind, fields, churchZone) => {
		const view = cardView(
			operation,
			result(operation, [{ kind, id: H, label: "Row", fields }]),
			null,
			undefined,
			churchZone,
		);
		return (view.lead ?? view.rows[0]).line;
	};
	const due = (value) => line("tasks.list", "task", { due: value });
	const followUp = (value) => line("tasks.listFollowUps", "follow_up", { owners: "you", due: value });
	const meeting = (when, zone, churchZone) => line("meetings.list", "meeting", { when, zone }, churchZone);
	const activity = (when, churchZone) => line("dashboard.activity", "activity", { by: "Ana", when }, churchZone);
	const about = (startsAt, churchZone) => line("communication.forMeeting", "meeting", { startsAt }, churchZone);
	const sent = (fields) => line("communication.forMeeting", "message", fields);
	const chicago = "America/Chicago";
	const cases = [
		[due("2026-12-09 15:00 America/Chicago"), "Due Dec 9, 3:00 PM CT"],
		[due("2026-07-09 15:00 America/Chicago"), "Due Jul 9, 3:00 PM CT"],
		[due("2026-12-09 00:05 America/New_York"), "Due Dec 9, 12:05 AM ET"],
		[due("2026-07-09 12:00 America/Phoenix"), "Due Jul 9, 12:00 PM MST"],
		[due("2026-12-09 15:00"), "Due Dec 9, 3:00 PM"],
		[due("2026-12-09"), "Due Dec 9"],
		[followUp("2026-12-09 15:00 America/Chicago"), "Yours · Due Dec 9, 3:00 PM CT"],
		[followUp("2026-12-09"), "Yours · Due Dec 9"],
		[meeting("Thu, Nov 12, 2026, 7:00 PM CST", chicago), "Thu, Nov 12, 2026, 7:00 PM CT"],
		[meeting("Sun, Jul 12, 2026, 7:00 PM CDT", chicago), "Sun, Jul 12, 2026, 7:00 PM CT"],
		[meeting("Thu, Nov 12, 2026, 7:00 PM EST", "America/New_York", chicago), "Thu, Nov 12, 2026, 7:00 PM ET"],
		[meeting("Sun, Jul 12, 2026, 7:00 PM MST", "America/Phoenix", chicago), "Sun, Jul 12, 2026, 7:00 PM MST"],
		[meeting("Thu, Nov 12, 2026, 7:00 PM CST", undefined, chicago), "Thu, Nov 12, 2026, 7:00 PM CT"],
		[activity("Sat, Dec 5, 2026, 9:00 AM CST", chicago), "Ana · Sat, Dec 5, 2026, 9:00 AM CT"],
		[activity("Sat, Dec 5, 2026, 9:00 AM CST", "America/New_York"), "Ana · Sat, Dec 5, 2026, 9:00 AM CST"],
		[activity("Sat, Dec 5, 2026, 9:00 AM CST"), "Ana · Sat, Dec 5, 2026, 9:00 AM CST"],
		[about("Thu 2026-11-12 19:00 America/Chicago"), "Thu, Nov 12 at 7:00 PM CT"],
		[about("Thu 2026-11-12 19:00 CST", chicago), "Thu, Nov 12 at 7:00 PM CT"],
		[about("Thu 2026-11-12 19:00", chicago), "Thu, Nov 12 at 7:00 PM"],
		[sent({ state: "sent", sentAt: "2026-11-10 09:00 America/Chicago" }), "Sent · Sent 2026-11-10, 9:00 AM CT"],
		[
			sent({ state: "scheduled", scheduledFor: "2026-11-10 17:30 America/New_York" }),
			"Scheduled · Sends 2026-11-10, 5:30 PM ET",
		],
		[
			line("mail.suppression.listForSelf", "history", { at: "2026-11-10 09:00 America/Chicago", by: "Ana" }),
			"2026-11-10, 9:00 AM CT · By Ana",
		],
		[
			line("people.getImportReceipt", "file", { importedAt: "Sat, Nov 28, 2026, 11:00 AM CST" }, chicago),
			"0 added · 0 skipped · 0 failed · Sat, Nov 28, 2026, 11:00 AM CT",
		],
	];
	for (const [shown, expected] of cases) assert.equal(shown, expected);
	assert.ok(
		line("communication.deliveryTotals", "tally", { asOf: "2026-11-10 14:00 America/Chicago" }).endsWith(
			"As of 2026-11-10, 2:00 PM CT",
		),
	);
});

test("INV-result-card-follow-ups: follow-up, contact log and account rows name owners, outcomes and roles in words", () => {
	const follow = cardView(
		"tasks.listFollowUpOwners",
		result("tasks.listFollowUpOwners", [
			{
				kind: "follow_up",
				id: H,
				label: "Daniel Cruz",
				fields: {
					personId: P1,
					needsOwner: true,
					owners: null,
					due: "2026-11-12",
					overdue: true,
					from: "meeting: Interest night",
					lastOutcome: "attempted_no_contact",
				},
			},
		]),
		null,
	);
	assert.equal(follow.summary, "1 follow-up");
	assert.deepEqual(
		follow.rows.map((r) => [r.name, r.line, r.mark, r.avatar, r.photoFor, r.href]),
		[
			[
				"Daniel Cruz",
				"Nobody assigned · Due Nov 12 · From Interest night · Last: Attempt, no conversation",
				{ kind: "status", text: "Overdue", warn: true },
				"person",
				P1,
				`/people/${P1}`,
			],
		],
	);
	const contact = (id, outcome, channel, state = "effective") => ({
		kind: "contact",
		id,
		label: outcome,
		fields: { personId: P1, outcome, channel, occurredAt: "2026-11-05T21:30:00.000Z", recordedBy: "Ana Rivera", state },
	});
	const log = cardView(
		"followups.listContactHistory",
		result("followups.listContactHistory", [
			contact(H, "contacted", "phone"),
			contact(P2, "attempted_no_contact", "text", "corrected"),
			contact(P1, "administrative_completion", null),
		]),
		null,
	);
	assert.equal(log.title, "Contact log");
	assert.equal(log.summary, "3 entries");
	assert.deepEqual(
		log.rows.map((r) => [r.name, r.line, r.mark?.text ?? null, r.href]),
		[
			["Call: conversation", "Nov 5, 2026 · Recorded by Ana Rivera", null, `/people/${P1}`],
			["Attempt, no conversation", "Nov 5, 2026 · Text message · Recorded by Ana Rivera", "Corrected", `/people/${P1}`],
			["Admin completion", "Nov 5, 2026 · Recorded by Ana Rivera", null, `/people/${P1}`],
		],
	);
	const seats = cardView(
		"tasks.eligibleAssignees",
		result("tasks.eligibleAssignees", [
			{ kind: "account", id: H, label: "Nate Ellis", fields: { role: "owner", canOwnFollowUps: true, you: true } },
			{ kind: "account", id: P1, label: "Carlos Mendez", fields: { role: "member", canOwnFollowUps: false } },
		]),
		null,
	);
	assert.equal(seats.summary, "2 accounts");
	assert.deepEqual(
		seats.rows.map((r) => [r.name, r.line, r.avatar, r.photoFor, r.href]),
		[
			["Nate Ellis", "You · Owner · Can own follow-ups", "person", null, null],
			["Carlos Mendez", "Member · Can't own follow-ups", "person", null, null],
		],
	);
});

test("INV-meetings-agenda: the agenda card leads with the app's print link, opened in a new tab, then the saved sections in order", () => {
	const view = cardView(
		"meetings.readAgenda",
		result("meetings.readAgenda", [
			{ kind: "meeting", id: M1, label: "Launch team orientation", fields: { print: `/meetings/${M1}/agenda` } },
			{
				kind: "item",
				id: "s1",
				label: "Welcome and coffee",
				fields: { order: "1", minutes: "15", starts: "4:00 PM CT" },
			},
			{
				kind: "item",
				id: "s2",
				label: "Our story and vision",
				fields: { order: "2", minutes: "20", starts: "4:15 PM CT" },
			},
		]),
		null,
	);
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.href, r.newTab ?? false]),
		[
			["Print agenda", "Launch team orientation", `/meetings/${M1}/agenda`, true],
			["Welcome and coffee", "4:00 PM CT · 15 min", null, false],
			["Our story and vision", "4:15 PM CT · 20 min", null, false],
		],
	);
});

test("INV-meetings-agenda: an agenda card saved with bare 24-hour starts shows them in its own meeting's zone, or without a zone when none was saved", () => {
	const lines = (saved) =>
		cardView(
			"meetings.readAgenda",
			result("meetings.readAgenda", [
				{ kind: "meeting", id: M1, label: "Vision night", fields: { print: `/meetings/${M1}/agenda`, ...saved } },
				{ kind: "item", id: "s1", label: "Welcome", fields: { order: "1", minutes: "10", starts: "18:30" } },
				{ kind: "item", id: "s2", label: "Fellowship", fields: { order: "2", minutes: "30", starts: "00:05" } },
			]),
			null,
		)
			.rows.slice(1)
			.map((r) => r.line);
	assert.deepEqual(lines({ date: "2026-12-13", zone: "America/Chicago" }), [
		"6:30 PM CT · 10 min",
		"12:05 AM CT · 30 min",
	]);
	assert.deepEqual(lines({ date: "2026-07-12", zone: "America/Chicago" }), [
		"6:30 PM CT · 10 min",
		"12:05 AM CT · 30 min",
	]);
	assert.deepEqual(lines({ date: "2026-07-12", zone: "America/Phoenix" }), [
		"6:30 PM MST · 10 min",
		"12:05 AM MST · 30 min",
	]);
	assert.deepEqual(lines({ date: "2026-12-13" }), ["6:30 pm · 10 min", "12:05 am · 30 min"]);
});

test("INV-result-card-zones: a time saved with its zone in words shows it once, and a day stays a day", () => {
	const line = (operation, kind, fields, churchZone = "America/Chicago") => {
		const answer = result(operation, [{ kind, id: H, label: "Row", fields }]);
		const view = cardView(operation, answer, null, undefined, churchZone);
		return (view.lead ?? view.rows[0]).line;
	};
	const message = (fields) => line("communication.forMeeting", "message", fields);
	for (const [shown, expected] of [
		[line("tasks.list", "task", { due: "2026-12-09 3:00 PM CT" }), "Due Dec 9, 3:00 PM CT"],
		[line("tasks.list", "task", { due: "2026-07-09 12:00 PM MST" }), "Due Jul 9, 12:00 PM MST"],
		[line("tasks.list", "task", { due: "2026-12-09" }), "Due Dec 9"],
		[
			line("tasks.listFollowUps", "follow_up", { owners: "you", due: "2026-12-09 3:00 PM CT" }),
			"Yours · Due Dec 9, 3:00 PM CT",
		],
		[line("meetings.list", "meeting", { when: "Thu, Nov 12, 2026, 7:00 PM CT" }), "Thu, Nov 12, 2026, 7:00 PM CT"],
		[
			line("dashboard.activity", "activity", { by: "Ana", when: "Sat, Dec 5, 2026, 9:00 AM CT" }),
			"Ana · Sat, Dec 5, 2026, 9:00 AM CT",
		],
		[
			line("communication.forMeeting", "meeting", { startsAt: "Thu, Nov 12, 2026, 7:00 PM CT" }),
			"Thu, Nov 12 at 7:00 PM CT",
		],
		[message({ state: "sent", sentAt: "2026-11-10 9:00 AM CT" }), "Sent · Sent 2026-11-10, 9:00 AM CT"],
		[
			message({ state: "scheduled", scheduledFor: "2026-11-10 5:30 PM ET" }),
			"Scheduled · Sends 2026-11-10, 5:30 PM ET",
		],
		[
			line("mail.suppression.listForSelf", "history", { at: "2026-11-10 9:00 AM CT", by: "Ana" }),
			"2026-11-10, 9:00 AM CT · By Ana",
		],
		[
			line("people.getImportReceipt", "file", { importedAt: "Sat, Nov 28, 2026, 11:00 AM CT" }),
			"0 added · 0 skipped · 0 failed · Sat, Nov 28, 2026, 11:00 AM CT",
		],
	])
		assert.equal(shown, expected);
	assert.match(
		line("notifications.feed", "notice", { category: "task_due", at: "Wed, Dec 9, 7:00 AM CT" }),
		/Wed, Dec 9, 7:00 AM CT$/,
	);
	const history = line("people.getActivities", "activity", { kind: "note", occurredAt: "2026-12-09 11:30 PM CT" });
	assert.match(history, /Dec 9, 2026$/);
	assert.ok(
		line("communication.deliveryTotals", "tally", { asOf: "2026-11-10 2:00 PM CT" }).endsWith(
			"As of 2026-11-10, 2:00 PM CT",
		),
	);
});

test("INV-result-card-dates: calendar cards name the local date and time, the zone and a repeated or skipped time", () => {
	const date = (operation, fields) =>
		cardView(
			operation,
			result(operation, [{ kind: "date", id: "d", label: String(fields.local ?? "d"), fields }]),
			null,
		);
	const today = date("calendar.getContext", {
		zone: "America/Chicago",
		today: "2026-10-13",
		weekday: "Tuesday",
		offset: "-05:00",
		zoneName: "CDT",
	});
	assert.deepEqual([today.title, today.summary, today.icon], ["Today", "1 date", "date"]);
	assert.deepEqual(
		today.rows.map((r) => [r.name, r.line, r.mark, r.href]),
		[["Tuesday · 2026-10-13", "America/Chicago · CDT", null, null]],
	);
	const fold = date("calendar.resolve", {
		status: "ambiguous",
		local: "2026-11-01T01:30",
		zone: "America/New_York",
		option1: "Sun, Nov 1, 2026, 1:30 AM EDT",
		option2: "Sun, Nov 1, 2026, 1:30 AM EST",
	});
	assert.equal(fold.title, "Date check");
	assert.deepEqual(
		fold.rows.map((r) => [r.name, r.line, r.mark]),
		[["Sun, Nov 1, 2026, 1:30 AM ET", "Happens twice", null]],
	);
	const gap = date("calendar.resolve", { status: "nonexistent", local: "2027-03-14T02:30", zone: "America/New_York" });
	assert.deepEqual([gap.rows[0].name, gap.rows[0].line], ["Sun, Mar 14, 2027, 2:30 AM ET", "Skipped by the clocks"]);
	const exact = date("calendar.resolve", {
		status: "exact",
		local: "2026-11-20T09:00",
		zone: "America/New_York",
		shows: "Fri, Nov 20, 2026, 9:00 AM EST",
	});
	assert.deepEqual(
		exact.rows.map((r) => [r.name, r.line, r.mark]),
		[["Fri, Nov 20, 2026, 9:00 AM ET", null, null]],
	);
	const named = date("calendar.resolve", {
		status: "exact",
		local: "2026-11-20T09:00",
		shows: "Fri, Nov 20, 2026, 9:00 AM ET",
	});
	assert.deepEqual([named.rows[0].name, named.rows[0].line], ["Fri, Nov 20, 2026, 9:00 AM ET", null]);
	const now = date("calendar.getContext", { today: "2026-10-13", weekday: "Tuesday", zoneName: "CT" });
	assert.deepEqual([now.rows[0].name, now.rows[0].line], ["Tuesday · 2026-10-13", "CT"]);
});

test("INV-result-card-launch-guests: a guest name's People matches are listed under the named guests, never counted as guests", () => {
	const guest = (id, label) => ({ kind: "person", id, label, fields: { guest: "Launch Sunday first-time guest" } });
	const match = {
		kind: "person",
		id: P2,
		label: "Maria Lopez",
		fields: { match: "Maria Lopez", detail: null, alreadyGuest: false },
	};
	const view = cardView(
		"launch.readDebrief",
		result("launch.readDebrief", [guest(H, "Ana Silva"), guest(P1, "Ben Cho"), match], { total: 2 }),
		null,
	);
	assert.equal(view.summary, "2 named guests");
	assert.deepEqual(
		view.rows.map((r) => r.name),
		["Ana Silva", "Ben Cho", "Maria Lopez"],
	);
});

test("INV-evry-recipes: suggested follow-up steps say what to ask for and link nowhere, so no step runs from the list", () => {
	const step = (id, label, say) => ({
		kind: "step",
		id,
		label,
		fields: { order: 1, operation: id, say, review: "its own review card" },
	});
	const view = cardView(
		"evry.readWorkflowHint",
		result("evry.readWorkflowHint", [
			step(
				"meetings.finalizeAttendance",
				"Mark who came and finalize attendance",
				"mark <names> as attended and finalize",
			),
			step("tasks.createFollowUp", "Create a follow-up with each first-time guest", "create a follow-up with <name>"),
		]),
		null,
	);
	assert.equal(view.title, "Suggested steps");
	assert.deepEqual(
		view.rows.map((r) => [r.name, r.line, r.href, r.mark]),
		[
			["Mark who came and finalize attendance", 'Say "mark <names> as attended and finalize"', null, null],
			["Create a follow-up with each first-time guest", 'Say "create a follow-up with <name>"', null, null],
		],
	);
});

test("an account's empty document results speak of its own documents, a church's of the church", () => {
	const empty = (facts) => ({
		...result("documents.listOwned", []),
		status: "not_found",
		...(facts && { facts }),
	});
	const summary = (facts) => JSON.stringify(cardView("documents.listOwned", empty(facts), null));
	assert.match(summary({ own: true }), /No document of yours matches\./);
	assert.doesNotMatch(summary({ own: true }), /church/);
	assert.match(summary(null), /No document in this church matches/);
});

test("a Discovery template's blanks read as left for the planter, and a church template's fields keep their source", () => {
	const lines = (fields) =>
		cardView(
			"documents.templates.get",
			result("documents.templates.get", [
				{ kind: "template", id: "bylaws", label: "Bylaws", fields: { about: "How the church plant is governed." } },
				{ kind: "item", id: "f", label: "[church name]", fields },
			]),
			null,
		).rows.map((r) => r.line);
	assert.equal(lines({ blank: true, filledBy: "the user" }).at(-1), "Left blank for you to fill in");
	assert.equal(
		lines({ key: "church_name", required: true, filledFrom: "church details" }).at(-1),
		"Required · Filled from church details",
	);
});

test("INV-result-card-tasks: an empty task list names the filter that matched none and never says Not found; a missing task still does", () => {
	const empty = (facts) =>
		cardView("tasks.list", result("tasks.list", [], { total: 0, exclusions: ["deleted tasks"], facts }), null);
	const base = { mine: false, due: "any", search: null, followUps: "include", narrowed: false };
	const cases = [
		[{ ...base, mine: true }, "None assigned to you."],
		[{ ...base, due: "this_week" }, "None due in the next 7 days or overdue."],
		[{ ...base, mine: true, due: "today" }, "None assigned to you and due today or overdue."],
		[{ ...base, search: "budget" }, "None matching “budget”."],
		[{ ...base, narrowed: true }, "None with the status or category asked for."],
		[{ ...base, mine: true, followUps: "exclude" }, "None assigned to you, leaving out follow-ups."],
		[{ ...base, mine: true, followUps: "only" }, "No follow-up assigned to you."],
		[{ ...base, followUps: "exclude" }, "This church has no open tasks apart from follow-ups."],
		[base, "This church has no open tasks."],
	];
	for (const [facts, said] of cases) {
		const view = empty(facts);
		assert.equal(view.summary, "0 tasks");
		assert.deepEqual(view.facts, [said, "Not included: deleted tasks."]);
		assert.doesNotMatch(JSON.stringify(view), /Not found|No task in this church matches/);
	}
	const missing = cardView("tasks.get", result("tasks.get", [], { status: "not_found" }), null);
	assert.equal(missing.summary, "Not found");
	assert.deepEqual(missing.facts, ["This task is not available, or you can't see it."]);
});

test("INV-communication-preview-card: Who it reaches counts the people who get the email, not the rows", () => {
	const meeting = {
		kind: "meeting",
		id: H,
		label: "Vision Night",
		fields: { startsAt: null, type: "vision_meeting", place: null },
	};
	const leo = { kind: "person", id: P1, label: "Leo Pratt", fields: { leftOut: "no_address" } };
	const sara = { kind: "person", id: P2, label: "Sara Nunez", fields: { leftOut: "unsubscribed" } };
	const header = (people) =>
		cardView(
			"communication.preview",
			result("communication.preview", [meeting, ...people], { total: people.length }),
			null,
		).summary;
	assert.equal(header([leo, sara]), "0 people get it");
	assert.equal(header([leo, { ...sara, fields: { leftOut: null } }]), "1 person gets it");
	assert.equal(
		header([
			{ ...leo, fields: { leftOut: null } },
			{ ...sara, fields: { leftOut: null } },
		]),
		"2 people get it",
	);
});

test("INV-communication-preview-card: Who it reaches names only the meeting the email is about, not the church's other matches", () => {
	const meeting = (id, label, startsAt, type) => ({
		kind: "meeting",
		id,
		label,
		fields: { startsAt, type, place: null },
	});
	const rows = [
		meeting(H, "Vision Meeting #4", "Mon 2026-12-07 19:00 CT", "vision_meeting"),
		meeting(P1, "Launch team orientation", "Thu 2026-12-10 16:00 CT", "vision_meeting"),
		meeting(P2, "Worship team training", "Sat 2026-12-12 18:30 CT", "team_meeting"),
		{ kind: "person", id: "44444444-4444-4444-8444-444444444444", label: "Leo Pratt", fields: { leftOut: null } },
	];
	const view = cardView("communication.preview", result("communication.preview", rows, { total: 1 }), null);
	assert.deepEqual(
		[view.lead, ...view.rows].map((r) => [r.name, r.line]),
		[
			["Vision Meeting #4", "Mon, Dec 7 at 7:00 PM CT"],
			["Leo Pratt", "Gets it"],
		],
	);
	assert.equal(view.summary, "1 person gets it");
});

test("INV-communication-preview-card: the meeting reads as a weekday, date and clock time, and a blocked address is left out", () => {
	const meeting = {
		kind: "meeting",
		id: H,
		label: "QA vision meeting",
		fields: { startsAt: "Mon 2026-12-07 18:30", type: "vision_meeting", place: "Travis Elementary cafeteria" },
	};
	const leo = { kind: "person", id: P1, label: "Leo Pratt", fields: { leftOut: "blocked" } };
	const sara = { kind: "person", id: P2, label: "Sara Nunez", fields: { leftOut: null } };
	const view = cardView(
		"communication.preview",
		result("communication.preview", [meeting, leo, sara], { total: 2, exclusions: ["email addresses"] }),
		null,
	);
	assert.deepEqual(
		[view.lead, ...view.rows].map((r) => [r.name, r.line]),
		[
			["QA vision meeting", "Mon, Dec 7 at 6:30 PM"],
			["Leo Pratt", "Left out: Blocked after a bounce"],
			["Sara Nunez", "Gets it"],
		],
	);
	assert.ok(!view.rows.some((r) => /\d{4}-\d{2}-\d{2}/.test(r.line ?? "")));
});

test("INV-communication-preview-card: Show all counts the 58 people, not the meeting row above them", () => {
	const meeting = {
		kind: "meeting",
		id: H,
		label: "Vision Meeting #4",
		fields: { startsAt: "Mon 2026-12-07 19:00 CT", type: "vision_meeting", place: null },
	};
	const people = Array.from({ length: 58 }, (_, n) => ({
		kind: "person",
		id: `77777777-7777-4777-8777-${String(n).padStart(12, "0")}`,
		label: `Prospect ${n + 1}`,
		fields: { leftOut: n < 4 ? "no_address" : null },
	}));
	const view = cardView(
		"communication.preview",
		result("communication.preview", [meeting, ...people], { total: 58 }),
		null,
	);
	assert.equal(view.summary, "54 people get it");
	assert.equal(view.lead?.name, "Vision Meeting #4");
	assert.equal(view.rows.length, 58);
	assert.ok(view.rows.every((r) => r.name.startsWith("Prospect ")));
});

test("BUG-2e41b0b94: a default invitation explains the wording source while an empty template list stays empty", () => {
	const op = "communication.templates.list";
	const preview = cardView(op, result(op, [], { facts: { preview: "You're invited to Vision night" } }), null);
	assert.equal(preview.summary, "Default wording");
	assert.deepEqual(preview.facts, ["Your church hasn’t saved an invitation for this meeting type."]);
	const empty = cardView(op, result(op, []), null);
	assert.equal(empty.summary, "0 templates");
	assert.deepEqual(empty.facts, ["No email template is available."]);
});
