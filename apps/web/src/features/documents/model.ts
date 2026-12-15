import { zoneAbbr, type Lost } from "@everyfield/contracts/common";
import {
	MERGE_BYTES_MAX,
	contextResult,
	documentsError,
	ownedDocument,
	previewResult,
	savedExport,
	type documentCategory,
	type documentFormat,
	type generatedDocument,
	type ownedListItem,
	type templateView,
} from "@everyfield/contracts/documents";
import { z } from "zod";

export type Template = z.infer<typeof templateView>;
export type Format = z.infer<typeof documentFormat>;
export type Category = z.infer<typeof documentCategory>;
export type CategoryFilter = Category | "all";
export type FieldSource = z.infer<typeof contextResult>["fields"][number]["source"];

const resolved = z
	.object(contextResult.shape)
	.pick({ templateId: true, format: true, fields: true, missing: true, complete: true });
export type Resolved = z.infer<typeof resolved>;

export const previewReply = z.discriminatedUnion("status", [
	z.object({
		status: z.literal("ok"),
		value: resolved.extend({ artifact: previewResult.shape.artifact, brandKit: previewResult.shape.brandKit }),
	}),
	z.object({ status: z.literal("refused"), code: z.string(), path: z.string().optional() }),
]);
export type PreviewReply = z.infer<typeof previewReply> | Lost;

export type DocumentsQuery = {
	template: string | null;
	category: CategoryFilter;
	wiki: string | null;
	phase: number | null;
	q: string;
	format: Format | null;
	meeting: string | null;
};

type MeetingChoice = { id: string; title: string; when: string };
export type MeetingChoices = { applies: boolean; noun: string; meetings: MeetingChoice[] };
export const NO_MEETING = "none";
const MEETING_FIELDS = new Set(["meeting_date", "meeting_number"]);

export function pickedMeeting(choices: MeetingChoices | null, pick: string | null): string | null {
	if (!choices?.applies || pick === NO_MEETING) return null;
	return choices.meetings.some((meeting) => meeting.id === pick) ? pick : (choices.meetings[0]?.id ?? null);
}

export function formFields(template: Template, meetingId: string | null) {
	return meetingId ? template.mergeFields.filter((field) => !MEETING_FIELDS.has(field.key)) : template.mergeFields;
}

export const CATEGORIES: { value: CategoryFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "vision_meeting", label: "Vision Meetings" },
	{ value: "commitment", label: "Commitment" },
	{ value: "administrative", label: "Administrative" },
	{ value: "operational", label: "Launch" },
];

const CATEGORY_VALUES = new Set<string>(CATEGORIES.map((item) => item.value));
const FORMATS = new Set<string>(["pdf", "docx", "xlsx"]);

export const FORMAT_LABEL: Record<Format, string> = { pdf: "PDF", docx: "Word", xlsx: "Excel" };

export const SOURCE_LABEL: Record<Exclude<FieldSource, "absent">, string> = {
	church_name: "From church",
	pastor_name: "From pastor",
	launch_date: "From launch date",
	meeting: "From meeting",
	override: "Your text",
};

export const MIME: Record<Format, string> = {
	pdf: "application/pdf",
	docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

const FIELD_ERROR: Record<string, string> = {
	church_name: "Enter the church name.",
	pastor_name: "Enter the pastor name.",
	launch_date: "Enter the launch date.",
	meeting_date: "Enter the meeting date.",
	meeting_number: "Enter the meeting number.",
};

export function fieldError(key: string, label: string) {
	return FIELD_ERROR[key] ?? `Enter ${label}.`;
}

export function categoryLabel(category: Category) {
	return CATEGORIES.find((item) => item.value === category)?.label ?? category;
}

export function phaseText(phase: number | null) {
	return phase === null ? null : `Phase ${phase}`;
}

function isCategory(value: string): value is CategoryFilter {
	return CATEGORY_VALUES.has(value);
}

function isFormat(value: string): value is Format {
	return FORMATS.has(value);
}

export function parseQuery(params: Pick<URLSearchParams, "get">): DocumentsQuery {
	const category = params.get("category");
	const format = params.get("format");
	const phaseRaw = params.get("phase");
	const phase = phaseRaw !== null && /^[0-6]$/.test(phaseRaw) ? Number(phaseRaw) : null;
	const wiki = params.get("wiki")?.trim() || null;
	return {
		template: params.get("template"),
		category: category && isCategory(category) ? category : "all",
		wiki: wiki ? wiki.slice(0, 200) : null,
		phase,
		q: (params.get("q") ?? "").slice(0, 80),
		format: format && isFormat(format) ? format : null,
		meeting: params.get("meeting")?.trim().slice(0, 80) || null,
	};
}

export function queryHref(pathname: string, query: DocumentsQuery) {
	const params = new URLSearchParams();
	if (query.template) params.set("template", query.template);
	if (query.category !== "all") params.set("category", query.category);
	if (query.wiki) params.set("wiki", query.wiki);
	if (query.phase !== null) params.set("phase", String(query.phase));
	if (query.q) params.set("q", query.q);
	if (query.format) params.set("format", query.format);
	if (query.meeting) params.set("meeting", query.meeting);
	const search = params.toString();
	return search ? `${pathname}?${search}` : pathname;
}

export type TemplateFilter = {
	category: CategoryFilter;
	wiki: string | null;
	phase: number | null;
	q: string;
};

export function libraryOrder(templates: Template[]) {
	const rank = (template: Template) => CATEGORIES.findIndex((item) => item.value === template.category);
	return templates.toSorted((a, b) => rank(a) - rank(b));
}

export function filterTemplates(templates: Template[], filter: TemplateFilter) {
	const q = filter.q.trim().toLowerCase();
	return templates.filter((template) => {
		if (filter.category !== "all" && template.category !== filter.category) return false;
		if (filter.wiki && template.wikiSlug !== filter.wiki) return false;
		if (filter.phase !== null && template.phase !== filter.phase) return false;
		if (q && !`${template.name} ${template.description}`.toLowerCase().includes(q)) return false;
		return true;
	});
}

export function choose(templates: Template[], templateId: string | null) {
	if (templates.length === 0) return null;
	return templates.find((template) => template.id === templateId) ?? templates[0];
}

export function offeredFormat(template: Template, format: Format | null): Format {
	if (format && template.formats.includes(format)) return format;
	const first = template.formats[0];
	if (!first) throw new Error("Template has no format.");
	return first;
}

export function draftsFrom(resolved: Resolved | null) {
	const drafts: Record<string, string> = {};
	for (const field of resolved?.fields ?? []) drafts[field.key] = field.value ?? "";
	return drafts;
}

export function overridesOf(
	template: Template,
	drafts: Record<string, string>,
	resolved: Resolved | null,
	meetingId: string | null,
) {
	const overrides: Record<string, string> = {};
	for (const field of formFields(template, meetingId)) {
		const value = (drafts[field.key] ?? "").trim();
		if (!value) continue;
		const known =
			resolved?.templateId === template.id ? resolved.fields.find((item) => item.key === field.key) : undefined;
		const unchanged =
			known && known.source !== "override" && known.source !== "absent" && value === (known.value ?? "").trim();
		if (!unchanged) overrides[field.key] = value;
	}
	return overrides;
}

export function combinedTooLong(overrides: Record<string, string>) {
	const bytes = Object.values(overrides).reduce((sum, value) => sum + new TextEncoder().encode(value).length, 0);
	return bytes > MERGE_BYTES_MAX;
}

export const MERGE_TOO_LONG = `Shorten the fields. Together they must stay under ${MERGE_BYTES_MAX / 1024} KB.`;

export function mergeTooLong(code: string, path: string | undefined) {
	return code === "invalid_input" && path === "overrides";
}

export function fileName(name: string, format: Format) {
	const safe = name
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
	return `${safe || "document"}.${format}`;
}

export type SavedFile = Pick<
	z.infer<typeof generatedDocument>,
	"id" | "savedTemplateName" | "format" | "generatedAt" | "downloadName"
>;

export type OwnedView = Pick<z.infer<typeof ownedListItem>, "id" | "kind" | "title" | "archived">;

export type SavedRow = Pick<OwnedView, "title" | "kind"> & { id: string | null };

export function writtenRows(documents: OwnedView[], saved: SavedRow, query: string) {
	const search = query.trim().toLowerCase();
	return documents
		.map((row) => (row.id === saved.id ? { ...row, title: saved.title, kind: saved.kind } : row))
		.filter((row) => row.title.toLowerCase().includes(search));
}

const written = z
	.object(ownedDocument.shape)
	.pick({ id: true, kind: true, title: true, body: true, revision: true, archived: true, textRevision: true })
	.extend({ copied: z.boolean() });
export type WrittenView = z.infer<typeof written>;

export const writtenOutcome = z.discriminatedUnion("status", [
	z.object({ status: z.literal("ok"), value: written }),
	z.object({
		status: z.literal("refused"),
		code: z.enum(documentsError.options.map((error) => error.shape.code.value)),
		problem: z.string().optional(),
		path: z.string().optional(),
	}),
]);

export const exportResult = z.discriminatedUnion("status", [
	z.object({ status: z.literal("saved"), saved: savedExport }),
	z.object({ status: z.literal("refused"), message: z.string() }),
]);
export type ExportResult = z.infer<typeof exportResult> | Lost;
export function writtenView(value: z.infer<typeof ownedDocument>): WrittenView {
	return {
		id: value.id,
		kind: value.kind,
		title: value.title,
		body: value.body,
		revision: value.revision,
		archived: value.archived,
		textRevision: value.textRevision,
		copied: value.copiedFromHash !== null,
	};
}
export type CopySource = { id: string; title: string; revisionId: string };

export function documentProblem(code: string, problem: string | undefined, fallback: string) {
	if (code === "invalid_input" && problem) return problem;
	if (code === "unavailable" && problem) return problem;
	if (code === "conflict") return "This document changed. Reload it, then try again.";
	return fallback;
}

export function savedWhen(iso: string, zone: string) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	const text = new Intl.DateTimeFormat("en-US", { timeZone: zone, dateStyle: "medium", timeStyle: "short" }).format(
		date,
	);
	return `${text} ${zoneAbbr(zone, date)}`;
}

export function churchValues(resolved: Resolved | null): Record<string, string> {
	const values: Record<string, string> = {};
	for (const field of resolved?.fields ?? [])
		if (field.source !== "override" && field.source !== "absent" && field.value !== null)
			values[field.source] = field.value;
	return values;
}

const sorted = (record: Record<string, string>) => Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1));

export function renderKey(input: {
	templateId: string;
	version: string;
	format: Format;
	overrides: Record<string, string>;
	church: Record<string, string>;
}) {
	return JSON.stringify([input.templateId, input.version, input.format, sorted(input.overrides), sorted(input.church)]);
}
