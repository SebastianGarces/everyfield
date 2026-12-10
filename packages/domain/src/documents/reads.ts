import { dateText, meetingTitle } from "@everyfield/contracts/common";
import * as c from "@everyfield/contracts/documents";
import type { Database, Transaction } from "@everyfield/db/client";
import type { PrivateStorage } from "@everyfield/db/schema";
import "server-only";
import type { z } from "zod";
import type { RequestActor } from "../access/session.ts";
import {
	accountOpen,
	deny,
	parse,
	plantViewer,
	readPlant,
	rejectInput,
	settle,
	type PlantRead,
	type Reader,
} from "./access.ts";
import { library, templateView, type CatalogTemplate, type LibraryTemplate } from "./catalog.ts";
import {
	AGENDA_TEMPLATE,
	SIGN_IN_TEMPLATE,
	agendaKindOf,
	agendaMeetingOf,
	meetingKindsFor,
	meetingWhen,
	type AgendaKind,
} from "./agenda-meeting.ts";
import { readAgendaKind, readMeetingChoices, type MeetingRead } from "./meeting-read.ts";
import { ministryTemplateIds } from "./ministry-templates.ts";
import { cleanOverrides, resolveMerge, type ResolvedMerge } from "./merge.ts";
import { renderPreview } from "./library-render.ts";
import { RenderFailed, digestOf, renderEngineVersion } from "./render.ts";
import { templateTheme } from "./church-theme.ts";
import type { RenderTheme } from "./theme.ts";

function pageOf(version: string, templates: LibraryTemplate[]) {
	const views = templates.map(templateView);
	return {
		version,
		templateCount: views.length,
		formatCount: views.reduce((sum, template) => sum + template.formats.length, 0),
		templates: views,
	} satisfies z.output<typeof c.templatePage>;
}

function listed(
	templates: LibraryTemplate[],
	input: { category?: CatalogTemplate["category"]; phase?: number; format?: CatalogTemplate["formats"][number] },
) {
	return templates.filter((template) => {
		if (input.category && template.category !== input.category) return false;
		if (input.phase !== undefined && template.phase !== input.phase) return false;
		if (input.format && !template.formats.includes(input.format)) return false;
		return true;
	});
}

type Contextual = {
	wikiSlug?: string;
	category?: CatalogTemplate["category"];
	phase?: number;
	meetingId?: string;
	teamId?: string;
};

function matched(templates: LibraryTemplate[], input: Contextual, kind: AgendaKind | null) {
	if (input.meetingId && !input.teamId)
		return kind ? templates.filter((template) => template.id === AGENDA_TEMPLATE[kind]) : [];
	if (input.meetingId || input.teamId) return [];
	if (!input.wikiSlug && !input.category && input.phase === undefined) return [];
	return templates.filter((template) => {
		if (input.wikiSlug && template.relatedWikiSlug !== input.wikiSlug) return false;
		if (input.category && template.category !== input.category) return false;
		if (input.phase !== undefined && template.phase !== input.phase) return false;
		return true;
	});
}

export const documentsReader = {
	async "templates.list"(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.listTemplatesRequest, raw);
			if (!(await accountOpen(db, authority))) deny("unavailable");
			const loaded = await library();
			return pageOf(loaded.version, listed(loaded.templates, input));
		});
	},
	async "templates.get"(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.getTemplateRequest, raw);
			if (!(await accountOpen(db, authority))) deny("unavailable");
			const loaded = await library();
			const template = loaded.templates.find((item) => item.id === input.templateId);
			if (!template) deny("unavailable");
			return c.templateView.parse(templateView(template));
		});
	},
	async "templates.contextual"(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(async () => {
			const input = parse(c.contextualTemplatesRequest, raw);
			const viewer = input.meetingId && input.teamId ? null : plantViewer(authority);
			if (viewer && input.teamId) {
				const ids = await ministryTemplateIds(db, viewer, input.teamId);
				const loaded = await library();
				return pageOf(
					loaded.version,
					ids.flatMap((id) => loaded.templates.filter((template) => template.id === id)),
				);
			}
			if (viewer && input.meetingId) {
				const found = await readAgendaKind(db, viewer, input.meetingId);
				if (!found.open) deny("unavailable");
				const loaded = await library();
				return pageOf(loaded.version, matched(loaded.templates, input, found.kind));
			}
			if (!(await accountOpen(db, authority))) deny("unavailable");
			const loaded = await library();
			return pageOf(loaded.version, matched(loaded.templates, input, null));
		});
	},
	async resolveContext(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(() => contextOf(db, authority, raw, null));
	},
	async preview(
		db: Database | Transaction,
		authority: RequestActor,
		raw: unknown,
		storage: PrivateStorage | null = null,
	) {
		return settle(() => contextOf(db, authority, raw, { db, storage }));
	},
	async printAgenda(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(() => printAgenda(db, authority, raw));
	},
	async meetingChoices(db: Reader, authority: RequestActor, raw: unknown) {
		return settle(() => meetingChoices(db, authority, raw));
	},
};

async function meetingChoices(db: Reader, authority: RequestActor, raw: unknown) {
	const input = parse(c.meetingChoicesRequest, raw);
	const viewer = plantViewer(authority);
	if (!viewer) deny("unavailable");
	const kinds = meetingKindsFor(input.templateId);
	if (kinds.length === 0) return { applies: false, noun: "", meetings: [] };
	const found = await readMeetingChoices(db, viewer, kinds);
	if (!found) deny("unavailable");
	const thisYear = new Date().getUTCFullYear();
	const meetings = found.map((m) => ({ id: m.id, title: meetingTitle(m), when: meetingWhen(m, thisYear) }));
	const noun = kinds.map((kind) => `${kind} meetings`).join(" or ");
	return { applies: true, noun, meetings };
}

type Artifact = { db: Database | Transaction; storage: PrivateStorage | null };
async function contextOf(
	db: Reader,
	authority: RequestActor,
	raw: unknown,
	artifact: null,
): Promise<z.infer<typeof c.contextResult>>;
async function contextOf(
	db: Reader,
	authority: RequestActor,
	raw: unknown,
	artifact: Artifact,
): Promise<z.infer<typeof c.previewResult>>;
async function contextOf(db: Reader, authority: RequestActor, raw: unknown, artifact: Artifact | null) {
	const input = parse(c.resolveContextRequest, raw);
	const cleaned = cleanOverrides(input.overrides);
	if (!cleaned.ok) rejectInput(cleaned.path, cleaned.problem);
	const viewer = plantViewer(authority);
	if (!viewer) deny("unavailable");
	const row = await readPlant(db, viewer, {
		personId: input.personId ?? null,
		meetingId: input.meetingId ?? null,
		teamId: input.teamId ?? null,
	});
	if (!row.open) deny("unavailable");
	if (!row.subjectOk) deny("invalid_subject");
	const loaded = await library();
	const template = loaded.templates.find((item) => item.id === input.templateId);
	if (!template) deny("unavailable");
	if (!template.formats.includes(input.format)) rejectInput("format", "Format is not on this template.");
	const done = forSubject(loaded, template, input.format, cleaned.values, viewer.plantId, row, input.meetingId);
	if (!artifact) return c.contextResult.parse(done.value);
	const bytes = await done.render(artifact.db, artifact.storage, authority);
	return c.previewResult.parse({
		...done.value,
		brandKit: row.kit !== null,
		artifact: bytes ? bytes.toString("base64") : null,
		digest: bytes ? digestOf(bytes) : null,
		engineVersion: bytes ? renderEngineVersion() : null,
	});
}

type Loaded = Awaited<ReturnType<typeof library>>;
type OpenRead = Extract<PlantRead, { subjectOk: true }>;

export function forSubject(
	loaded: Loaded,
	template: LibraryTemplate,
	format: "pdf" | "docx" | "xlsx",
	overrides: Record<string, string>,
	plantId: string,
	row: OpenRead,
	meetingId: string | undefined,
) {
	const kinds = meetingKindsFor(template.id);
	const kind = row.meeting ? agendaKindOf(row.meeting) : null;
	if (kinds.length > 0 && meetingId && (!kind || !kinds.includes(kind))) deny("invalid_subject");
	const done = resolved(loaded, template, format, overrides, plantId, row);
	return {
		...done,
		render: async (db: Database | Transaction, storage: PrivateStorage | null, authority: RequestActor) => {
			const theme = await templateTheme(
				db,
				storage,
				authority,
				{ name: row.churchName ?? "", kit: row.kit },
				template.facts.documentClass,
			);
			return rendered(template, format, done.merge, kinds.length > 0 ? row.meeting : null, row.statement, theme);
		},
	};
}

function resolved(
	loaded: Loaded,
	template: CatalogTemplate,
	format: "pdf" | "docx" | "xlsx",
	overrides: Record<string, string>,
	plantId: string,
	row: OpenRead,
) {
	const thisYear = new Date().getUTCFullYear();
	const merge = resolveMerge(
		template,
		{
			churchName: row.churchName,
			pastorName: row.pastorName,
			launchDate: row.launchDate ? dateText(row.launchDate, thisYear) : null,
			meetingDate: row.meeting ? dateText(row.meeting.localDate, thisYear) : undefined,
		},
		overrides,
	);
	if (!merge.ok) rejectInput(merge.path, merge.problem);
	const value = {
		templateId: template.id,
		templateVersion: loaded.version,
		plantId,
		format,
		fields: merge.fields,
		missing: merge.missing,
		sources: template.relatedWikiSlug ? [template.relatedWikiSlug] : [],
		complete: merge.complete,
	};
	return { value, merge };
}

async function rendered(
	template: LibraryTemplate,
	format: "pdf" | "docx" | "xlsx",
	merge: Extract<ResolvedMerge, { ok: true }>,
	printFrom: MeetingRead | null,
	statement: string | null = null,
	theme?: RenderTheme,
) {
	try {
		const meeting = printFrom ? agendaMeetingOf(printFrom, new Date().getUTCFullYear()) : undefined;
		return await renderPreview(template, format, merge, theme, meeting, statement);
	} catch (error) {
		if (error instanceof RenderFailed) deny("render_failed");
		throw error;
	}
}

async function printAgenda(db: Reader, authority: RequestActor, raw: unknown) {
	const input = parse(c.printAgendaRequest, raw);
	const viewer = plantViewer(authority);
	if (!viewer) deny("unavailable");
	const row = await readPlant(db, viewer, { personId: null, meetingId: input.meetingId, teamId: null });
	if (!row.open) deny("unavailable");
	if (!row.subjectOk) deny("invalid_subject");
	const kind = row.meeting ? agendaKindOf(row.meeting) : null;
	if (!row.meeting || !kind) deny("invalid_subject");
	const loaded = await library();
	const templateId = input.sheet === "sign-in" ? SIGN_IN_TEMPLATE : AGENDA_TEMPLATE[kind];
	const template = loaded.templates.find((item) => item.id === templateId);
	if (!template) deny("unavailable");
	const done = resolved(loaded, template, "pdf", {}, viewer.plantId, row);
	const bytes = await rendered(template, "pdf", done.merge, row.meeting);
	if (!bytes) deny("render_failed");
	return {
		templateId: template.id,
		localDate: row.meeting.localDate,
		artifact: bytes.toString("base64"),
	} satisfies z.output<typeof c.agendaPrintResult>;
}
