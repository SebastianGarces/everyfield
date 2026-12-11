import { PeopleReadContext, peopleCsv, peopleReader, personFields } from "@everyfield/domain/people";
import {
	activityRequest,
	exportPeopleRequest,
	householdRequest,
	importLimits,
	importReceiptRequest,
	listHouseholdsRequest,
	listPeopleRequest,
	listTagsRequest,
	personFieldsRequest,
	pipelineColumn,
	stage,
	type activity,
	type activitiesResult,
	type householdResult,
	type importPreview,
	type importReceipt,
	type latestImportReceipt,
	type peopleExport,
	type personSkillsResult,
	type personTagsResult,
	type pipelineResult,
	type tagsResult,
	type householdsPage,
} from "@everyfield/contracts/people";
import { z } from "zod";
import type { EvryActor } from "../../../context/actor.ts";
import { EvryRefusal } from "../../../context/errors.ts";
import { personRow } from "../../../catalog/person-row.ts";
import { localWhen } from "../../../catalog/labels.ts";
import { localTime, ownerZone } from "../../clock.ts";
import type { ReadAdapter, SourceResult, SourceRow } from "../../../catalog/types.ts";

type Activity = z.infer<typeof activity>;
type Reply<T> = { status: "ok"; value: T } | { status: "refused"; error: { code: string } };

const inPlant = (actor: EvryActor) => actor.owner.kind === "plant" && actor.role !== null;
const ownerOrAdmin = (actor: EvryActor) =>
	actor.owner.kind === "plant" && (actor.role === "owner" || actor.role === "admin");
const readCtx = (actor: EvryActor) => new PeopleReadContext(actor.authority);
const row = (
	kind: Exclude<SourceRow["kind"], "person">,
	id: string,
	label: string,
	fields: Record<string, string | null>,
): SourceRow => ({
	kind,
	id,
	label,
	fields,
});
const result = (
	operation: string,
	status: SourceResult["status"],
	rows: SourceRow[],
	total: number | null,
	page: number,
	next: number | null,
	completeness: SourceResult["completeness"],
	exclusions: string[],
): SourceResult => ({ operation, status, rows, total, page, next, completeness, exclusions });
const missing = (operation: string, exclusions: string[] = []): SourceResult =>
	result(operation, "not_found", [], 0, 1, null, "complete", exclusions);
const FIXABLE = new Set([
	"invalid_input",
	"file_too_large",
	"row_limit_exceeded",
	"unsupported_file_content",
	"malformed_csv_quoting",
	"csv_header_invalid",
]);
function valueOf<T>(reply: Reply<T>): T | null {
	if (reply.status === "ok") return reply.value;
	if (reply.error.code === "source_unavailable") throw new EvryRefusal("source_unavailable");
	if (FIXABLE.has(reply.error.code)) throw new EvryRefusal("invalid_input");
	return null;
}

const pageInput = {
	page: z.int().min(1).max(100_000).optional().describe("Page number of a previous result's next page"),
	limit: z.int().min(1).max(100).optional(),
};
const personInput = z.strictObject({ personId: z.uuid() });
const searchInput = z.strictObject({
	search: z.string().trim().max(255).optional().describe("Name, email or phone text to match"),
	...pageInput,
});
const ADDRESS = ["street", "postal code", "state", "country", "email", "phone"];
const MEMBER_CONTACT = ["members' email", "members' phone"];
const CONTACT = ["contact values", "notes"];
const ACTIVITY = ["note bodies", "internal reasons", "private care", "account ids", "assessment record ids"];

function membership(value: { name: string; role: string } | null | undefined): string | null {
	return value ? `${value.name} (${value.role})` : null;
}
function activityRows(personId: string, items: Activity[], zone: string): SourceRow[] {
	const rows: SourceRow[] = [];
	for (const item of items) {
		if (item.kind === "follow_up" || item.kind === "card") continue;
		const fields: Record<string, string | null> = { personId, occurredAt: localTime(item.occurredAt, zone) };
		let label: string = item.kind;
		if (item.kind === "note" || item.kind === "note_removed") {
			fields.kind = item.kind;
			fields.revision = item.revision;
			label = item.kind === "note" ? "Note" : "Note removed";
		} else if (item.kind === "stage_changed") {
			fields.kind = "stage_changed";
			fields.from = item.from;
			fields.to = item.to;
			label = "Stage";
		} else {
			fields.kind = "activity";
			fields.action = item.action;
			fields.from = item.stage?.from ?? null;
			fields.to = item.stage?.to ?? null;
			fields.householdFrom = membership(item.household?.from);
			fields.householdTo = membership(item.household?.to);
			label = item.action;
		}
		rows.push(row("activity", item.id, label, fields));
	}
	return rows;
}
function householdRows(actor: EvryActor, value: z.infer<typeof householdResult>): SourceRow[] {
	if (value.status !== "available") return [];
	const home = value.household;
	const household = row("household", home.id, home.name, {
		name: home.name,
		street: home.street,
		city: home.city,
		stateProvince: home.stateProvince,
		postalCode: home.postalCode,
		country: home.country,
		memberCount: String(home.memberCount),
		revision: home.revision,
	});
	const members = value.members.map((member) =>
		personRow(actor, member.personId, member.displayName, {
			role: member.role,
			city: member.city ?? null,
			householdId: home.id,
		}),
	);
	return [household, ...members];
}
function pipelineRows(actor: EvryActor, value: z.infer<typeof pipelineResult>): SourceRow[] {
	return value.groups.flatMap((group) =>
		group.cards.map((card) =>
			personRow(actor, card.person.id, card.person.displayName, {
				city: card.person.city ?? null,
				stage: card.person.stage,
				column: group.column,
				inactivity: card.inactivity.level,
				coverage: card.coverage === "covered" ? "open follow-up" : "no open follow-up",
			}),
		),
	);
}
function previewRows(actor: EvryActor, value: z.infer<typeof importPreview>): SourceRow[] {
	const seen = new Set<string>();
	const people: SourceRow[] = [];
	const imports = value.rows.map((item) => {
		if (item.status === "invalid")
			return row("import", String(item.row), `Row ${item.row}`, {
				status: "invalid",
				suggested: null,
				duplicatePersonIds: null,
				withinFileDuplicateOf: null,
				problems: item.problems.map((problem) => problem.code).join(","),
			});
		for (const hint of item.existingDuplicates) {
			if (seen.has(hint.personId)) continue;
			seen.add(hint.personId);
			people.push(personRow(actor, hint.personId, hint.displayName, { match: "exact" }));
		}
		return row("import", String(item.row), item.values.displayName, {
			status: "valid",
			suggested: item.suggested,
			duplicatePersonIds: item.existingDuplicates.map((hint) => hint.personId).join(",") || null,
			withinFileDuplicateOf: item.withinFileDuplicateOf === null ? null : String(item.withinFileDuplicateOf),
			problems: null,
		});
	});
	return [
		row("file", value.fileDigest, "Import preview", {
			fileDigest: value.fileDigest,
			reviewDigest: value.reviewDigest,
			rows: String(value.counts.rows),
			valid: String(value.counts.valid),
			invalid: String(value.counts.invalid),
			existingDuplicates: String(value.counts.existingDuplicates),
			withinFileDuplicates: String(value.counts.withinFileDuplicates),
		}),
		...imports,
		...people,
	];
}
const PROBLEM: Record<string, string> = {
	name_required: "a first or last name is required",
	invalid_email: "the email address is not valid",
	too_long: "a value is too long",
	invalid_source: "the source is not one People knows",
	column_count: "the row has the wrong number of columns",
};
export const problemText = (problems: readonly { column: string | null; code: string }[]) =>
	problems
		.map((p) => (p.column ? `${p.column}: ${PROBLEM[p.code] ?? p.code}` : (PROBLEM[p.code] ?? p.code)))
		.join("; ");
export const failure = (item: Extract<z.infer<typeof importReceipt>["rows"][number], { status: "failed" }>) =>
	item.reason === "row_write_failed" ? "the import could not write this row" : problemText(item.problems) || "invalid";
function receiptRows(
	actor: EvryActor,
	value: z.infer<typeof importReceipt>,
	found: { requestKey: string; importedAt: string } | null = null,
): SourceRow[] {
	const rows = [
		row("file", value.importId, value.status, {
			...(found && { requestKey: found.requestKey, importedAt: found.importedAt }),
			created: String(value.counts.created),
			skipped: String(value.counts.skipped),
			failed: String(value.counts.failed),
			remaining: String(value.counts.remaining),
		}),
	];
	for (const item of value.rows) {
		const personId = item.status === "created" ? item.personId : null;
		rows.push(
			row("import", String(item.row), item.status, {
				status: item.status,
				personId,
				reason: item.status === "failed" ? failure(item) : null,
			}),
		);
		if (personId) rows.push(personRow(actor, personId, "Imported person", { row: String(item.row) }));
	}
	return rows;
}

const listHouseholdsInput = searchInput;
const SEVERAL_HOUSEHOLDS =
	"Several households match this search. Ask which one the user means, naming each with its city, before reading any of them, and give no street address until they choose.";
export const listHouseholds: ReadAdapter<z.infer<typeof listHouseholdsInput>> = {
	operation: "people.listHouseholds",
	description:
		"List households in this church, or those matching a family name, with the exact matched total and the next page when more exist. For a family's address, such as the Thompsons', search households by their surname and read the household (people.getHousehold): a household's address is on the household, not on each person.",
	input: listHouseholdsInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const request = listHouseholdsRequest.parse({ ...input, limit: input.limit ?? 24, page: input.page ?? 1 });
		const found = valueOf<z.infer<typeof householdsPage>>(
			await personFields.listHouseholds(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.listHouseholds", ADDRESS);
		const listed = result(
			"people.listHouseholds",
			"available",
			found.items.map((home) =>
				row("household", home.id, home.name, {
					name: home.name,
					city: home.city ?? null,
					memberCount: String(home.memberCount),
					revision: home.revision,
				}),
			),
			found.total,
			request.page,
			found.next,
			found.next ? "partial" : "complete",
			ADDRESS,
		);
		return request.search && found.total !== null && found.total > 1
			? { ...listed, facts: { ...listed.facts, note: SEVERAL_HOUSEHOLDS } }
			: listed;
	},
};

function readHousehold(
	operation: "people.getHousehold" | "people.getHouseholdMembers",
): ReadAdapter<z.infer<typeof householdRequest>> {
	return {
		operation,
		description:
			operation === "people.getHousehold"
				? "Read one household in this church, by its id or by a person's id, with its recorded address and live members."
				: "Read the live members of one household in this church, by its id or by a person's id.",
		input: householdRequest,
		allowed: inPlant,
		async invoke(tx, actor, input) {
			const request = householdRequest.parse(input);
			const reply =
				operation === "people.getHousehold"
					? await personFields.getHousehold(tx, readCtx(actor), request)
					: await personFields.getHouseholdMembers(tx, readCtx(actor), request);
			const found = valueOf<z.infer<typeof householdResult>>(reply);
			if (!found) return missing(operation, MEMBER_CONTACT);
			const rows = householdRows(actor, found);
			return result(operation, "available", rows, rows.length, 1, null, "complete", MEMBER_CONTACT);
		},
	};
}
export const getHousehold = readHousehold("people.getHousehold");
export const getHouseholdMembers = readHousehold("people.getHouseholdMembers");

export const listTags: ReadAdapter<z.infer<typeof listTagsRequest>> = {
	operation: "people.listTags",
	description: "List the tags in this church and how many live people carry each one.",
	input: listTagsRequest,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const found = valueOf<z.infer<typeof tagsResult>>(
			await personFields.listTags(tx, readCtx(actor), listTagsRequest.parse(input)),
		);
		if (!found) return missing("people.listTags");
		return result(
			"people.listTags",
			"available",
			found.items.map((tag) =>
				row("tag", tag.id, tag.name, {
					name: tag.name,
					color: tag.color,
					linkedPeople: String(tag.linkedPeople),
					revision: tag.revision,
				}),
			),
			found.items.length,
			1,
			null,
			"complete",
			[],
		);
	},
};

export const getPersonTags: ReadAdapter<z.infer<typeof personInput>> = {
	operation: "people.getPersonTags",
	description: "Read the tags one person in this church carries, by an id from an earlier result.",
	input: personInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const request = personFieldsRequest.parse(input);
		const found = valueOf<z.infer<typeof personTagsResult>>(
			await personFields.getPersonTags(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.getPersonTags");
		return result(
			"people.getPersonTags",
			"available",
			found.tags.map((tag) => row("tag", tag.id, tag.name, { name: tag.name, color: tag.color })),
			found.tags.length,
			1,
			null,
			"complete",
			[],
		);
	},
};

export const getPersonSkills: ReadAdapter<z.infer<typeof personInput>> = {
	operation: "people.getPersonSkills",
	description: "Read one person's skills in this church, by an id from an earlier result. Skill notes stay out.",
	input: personInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const request = personFieldsRequest.parse(input);
		const found = valueOf<z.infer<typeof personSkillsResult>>(
			await personFields.getPersonSkills(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.getPersonSkills", ["skill notes"]);
		return result(
			"people.getPersonSkills",
			"available",
			found.skills.map((skill) =>
				row("skill", skill.id, skill.name, {
					name: skill.name,
					category: skill.category,
					proficiency: skill.proficiency,
				}),
			),
			found.skills.length,
			1,
			null,
			"complete",
			["skill notes"],
		);
	},
};

const activityInput = z.strictObject({
	personId: z.uuid(),
	...pageInput,
	kinds: z
		.array(z.enum(["note", "activity", "follow_up"]))
		.max(3)
		.optional(),
});
export const getActivities: ReadAdapter<z.infer<typeof activityInput>> = {
	operation: "people.getActivities",
	description:
		"Read one person's history in this church: notes without their text, stage changes and household changes. Merged history shows on the survivor. Care notes stay out.",
	input: activityInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const request = activityRequest.parse({ ...input, limit: input.limit ?? 24, page: input.page ?? 1 });
		const found = valueOf<z.infer<typeof activitiesResult>>(
			await peopleReader.getActivities(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.getActivities", ACTIVITY);
		const rows = activityRows(found.personId, found.items, await ownerZone(tx, actor));
		return result(
			"people.getActivities",
			"available",
			rows,
			found.completeness === "complete" ? rows.length : null,
			request.page,
			found.next,
			found.completeness,
			ACTIVITY,
		);
	},
};

const COMMITTED = ["core_group", "launch_team", "leader"] as const;
const pipelineInput = z.strictObject({
	search: z.string().trim().max(255).optional().describe("Name, email or phone text to match"),
	stages: z.array(stage).max(7).optional(),
	column: pipelineColumn.optional().describe("Read this pipeline column only"),
	...pageInput,
});
const PIPELINE_NOTE =
	"Give each column's count from its column fact and, where stage facts are present, each of those stages' count too, not only their names.";
export const getPipelineData: ReadAdapter<z.infer<typeof pipelineInput>> = {
	operation: "people.getPipelineData",
	description:
		"Read this church's pipeline board: name, city, stage, column, inactivity and coverage, with each column's exact count in facts. The core_group column also holds launch team and leaders: facts count each stage when the whole column is on the page; otherwise list people by stage. Cards are one page of each column. It does not rank people or return contact values.",
	input: pipelineInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		const request = listPeopleRequest.parse({ ...input, limit: input.limit ?? 24, page: input.page ?? 1 });
		const found = valueOf<z.infer<typeof pipelineResult>>(
			await peopleReader.getPipelineData(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.getPipelineData", ["email", "phone", "notes", "birth date", "duty ids"]);
		const known = found.groups.every((group) => group.total !== null);
		const total = known ? found.groups.reduce((sum, group) => sum + (group.total ?? 0), 0) : null;
		const next = found.groups.reduce<number | null>(
			(soonest, group) => (group.next !== null && (soonest === null || group.next < soonest) ? group.next : soonest),
			null,
		);
		const facts: NonNullable<SourceResult["facts"]> = {};
		for (const group of found.groups) if (group.total !== null) facts[`column.${group.column}`] = group.total;
		const core = found.groups.find((group) => group.column === "core_group");
		if (core && core.total !== null && core.cards.length === core.total)
			for (const s of COMMITTED) facts[`stage.${s}`] = core.cards.filter((card) => card.person.stage === s).length;
		facts.note = PIPELINE_NOTE;
		return {
			...result(
				"people.getPipelineData",
				"available",
				pipelineRows(actor, found),
				total,
				request.page,
				next,
				found.completeness,
				["email", "phone", "notes", "birth date", "duty ids", "private care"],
			),
			facts,
		};
	},
};

const templateInput = z.strictObject({});
export const generateCsvTemplate: ReadAdapter<z.infer<typeof templateInput>> = {
	operation: "people.generateCsvTemplate",
	description:
		"Return the people import header. It contains column names only and no church data. Give the user its columns as one line they can paste as a spreadsheet's first row; there is no file to link.",
	input: templateInput,
	allowed: inPlant,
	async invoke() {
		const file = peopleCsv.generateCsvTemplate();
		return result(
			"people.generateCsvTemplate",
			"available",
			[
				row("file", file.filename, file.filename, {
					mediaType: file.mediaType,
					columns: file.text,
				}),
			],
			1,
			1,
			null,
			"complete",
			["church data"],
		);
	},
};

const previewInput = z
	.strictObject({
		attachmentId: z.uuid().optional().describe("A file attached in this conversation, by its attachmentId"),
		file: z.string().min(1).max(importLimits.bytes).optional().describe("CSV text the user pasted into the message"),
	})
	.refine((v) => (v.attachmentId === undefined) !== (v.file === undefined), "attachmentId or file");
export const previewImport: ReadAdapter<z.infer<typeof previewInput>> = {
	operation: "people.previewImport",
	description:
		"Check a people CSV for this church, attached in this conversation or pasted: each row's status, the suggested choice and duplicate people. It writes nothing and returns no contact values.",
	input: previewInput,
	allowed: ownerOrAdmin,
	load: async (input, files) => (input.attachmentId ? files.read(input.attachmentId) : undefined),
	async invoke(tx, actor, input, _native, loaded) {
		const value = previewInput.parse(input);
		const bytes = loaded instanceof Uint8Array ? loaded : new TextEncoder().encode(value.file ?? "");
		const found = valueOf<z.infer<typeof importPreview>>(
			await peopleCsv.previewImport(tx, readCtx(actor), { file: bytes }),
		);
		if (!found) return missing("people.previewImport", CONTACT);
		const rows = previewRows(actor, found);
		return result("people.previewImport", "available", rows, found.counts.rows, 1, null, "complete", CONTACT);
	},
};

const receiptInput = z.strictObject({
	requestKey: z
		.string()
		.min(1)
		.max(200)
		.optional()
		.describe("Leave out to read this church's most recent import, with when it ran"),
});
export const getImportReceipt: ReadAdapter<z.infer<typeof receiptInput>> = {
	operation: "people.getImportReceipt",
	description:
		"Read a people import's row outcomes: created, skipped and failed counts and each failed row's reason. Without a request key it reads the most recent import and says when it ran. Contact values stay out.",
	input: receiptInput,
	allowed: ownerOrAdmin,
	async invoke(tx, actor, input) {
		const latest = input.requestKey
			? null
			: valueOf<z.infer<typeof latestImportReceipt>>(await peopleCsv.getLatestImportReceipt(tx, readCtx(actor)));
		const found = input.requestKey
			? valueOf<z.infer<typeof importReceipt>>(
					await peopleCsv.getImportReceipt(tx, readCtx(actor), importReceiptRequest.parse(input)),
				)
			: latest?.status === "available"
				? latest.receipt
				: null;
		if (!found) return missing("people.getImportReceipt", CONTACT);
		const ran =
			latest?.status === "available"
				? { requestKey: latest.requestKey, importedAt: localWhen(latest.importedAt, await ownerZone(tx, actor)) }
				: null;
		const rows = receiptRows(actor, found, ran);
		return result("people.getImportReceipt", "available", rows, found.rows.length, 1, null, "complete", CONTACT);
	},
};

const exportInput = z.strictObject({
	search: z.string().trim().max(255).optional().describe("Name, email or phone text to match"),
	stages: z.array(stage).max(7).optional(),
});
export const exportPeople: ReadAdapter<z.infer<typeof exportInput>> = {
	operation: "people.exportPeople",
	description:
		"Count the people this church's directory export would contain. The file itself stays in the app, with its contact values and notes.",
	input: exportInput,
	allowed: inPlant,
	async invoke(tx, actor, input) {
		if (!ownerOrAdmin(actor)) return missing("people.exportPeople", ["Only an Owner or Admin can export people."]);
		const request = exportPeopleRequest.parse(input);
		const found = valueOf<Omit<z.infer<typeof peopleExport>, "text">>(
			await peopleCsv.countExport(tx, readCtx(actor), request),
		);
		if (!found) return missing("people.exportPeople", ["contact values", "notes", "csv bytes"]);
		return result(
			"people.exportPeople",
			"available",
			[
				row("file", "export", found.filename, {
					matched: String(found.receipt.matched),
					returned: String(found.receipt.returned),
					completeness: found.receipt.completeness,
					mediaType: found.mediaType,
				}),
			],
			found.receipt.matched,
			1,
			null,
			found.receipt.completeness,
			["contact values", "notes", "csv bytes"],
		);
	},
};

export const ORGANIZATION_READS = [
	exportPeople,
	generateCsvTemplate,
	getActivities,
	getHousehold,
	getHouseholdMembers,
	getImportReceipt,
	getPersonSkills,
	getPersonTags,
	getPipelineData,
	listHouseholds,
	listTags,
	previewImport,
] as const;
