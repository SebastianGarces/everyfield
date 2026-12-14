"use client";

import { Clock01Icon, Download01Icon, File02Icon, Folder01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	Card,
	EmptyState,
	Field,
	IntentLink,
	Input,
	PageHeader,
	SearchInput,
	SegmentedControl,
	Select,
	Skeleton,
	StatePanel,
} from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import { cn, Icon } from "@everyfield/ui/foundations";
import { MERGE_VALUE_MAX } from "@everyfield/contracts/documents";
import { startTransition, useActionState, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { addressHash, fullAddress, writeAddress, useAddress } from "../../components/location.ts";
import { createRead, useRead } from "../../components/read.tsx";
import { generateDocument } from "./actions.ts";
import type { DocumentOutcome } from "./outcome.ts";
import { loadMeetingChoices, resolveDocument } from "./fetch.ts";
import { createChurchDocument, type ChurchActionResult } from "./church/actions.ts";
import { PdfPreview } from "./PdfPreview.tsx";
import { Thumbnail } from "./Thumbnail.tsx";
import { RENDER_FAILED, bytesOf, downloadBytes, sharedPreview, type PreviewAlias } from "./preview-client.ts";
import {
	CATEGORIES,
	FORMAT_LABEL,
	MERGE_TOO_LONG,
	mergeTooLong,
	SOURCE_LABEL,
	categoryLabel,
	choose,
	churchValues,
	combinedTooLong,
	documentProblem,
	draftsFrom,
	fieldError,
	filterTemplates,
	formFields,
	NO_MEETING,
	offeredFormat,
	overridesOf,
	parseQuery,
	phaseText,
	pickedMeeting,
	queryHref,
	renderKey,
	type DocumentsQuery,
	type Format,
	type MeetingChoices,
	type OwnedView,
	type PreviewReply,
	type Resolved,
	type Template,
} from "./model.ts";
import { MyDocuments, NativeDocuments, WrittenLink } from "./native.tsx";
import { SavedHistory, savedDocuments } from "./saved.tsx";
import { READ_FAILED, READ_FAILED_ICON } from "../../components/read-failed.ts";
import type { ReadFailure } from "../../components/get-reads.ts";
import { lost, type Lost } from "@everyfield/contracts/common";

type PreviewState =
	| { kind: "idle" }
	| { kind: "pdf"; bytes: Uint8Array; key: string; brandKit: boolean }
	| { kind: "office" }
	| { kind: "message"; text: string };

type Props = {
	templates: Template[];
	version: string;
	context: Resolved | null;
	meetings: MeetingChoices | null;
	canPreview: boolean;
	canEdit: boolean;
	canStore: boolean;
	written: "church" | "account" | null;
	mine: DocumentOutcome<OwnedView[]> | null;
	textTemplates: readonly string[];
};

function failureText(code: string, path?: string) {
	if (mergeTooLong(code, path)) return MERGE_TOO_LONG;
	if (code === "unavailable")
		return "Preview uses the church name, the pastor, and the launch date. This account has no current church seat.";
	return RENDER_FAILED;
}

const problemText = (reply: { status: "refused"; code: string; path?: string } | Lost | ReadFailure) =>
	reply.status === "refused"
		? failureText(reply.code, reply.path)
		: reply.status === "failed"
			? READ_FAILED
			: failureText("lost");

type PreviewRequest = {
	templateId: string;
	format: Format;
	meetingId: string | null;
	overrides: Record<string, string>;
	key: string;
	alias: PreviewAlias | null;
	signature: string;
	failed?: string;
};
type Edits = { templateId: string | null; values: Record<string, string> };
type Note = { edits: Edits; format: Format | null; text: string };
type Job = {
	templateId: string;
	format: Format;
	meetingId: string | null;
	overrides: Record<string, string>;
	key: string;
	signature: string;
	edits: Edits;
};

const resolutionsOfVisit = () =>
	createRead((templateId: string, format: Format) => resolveDocument(templateId, format), {
		failed: (): DocumentOutcome<Resolved> | ReadFailure => lost,
		fresh: Infinity,
	});

const meetingsOfVisit = () =>
	createRead((templateId: string) => loadMeetingChoices(templateId), {
		failed: (): DocumentOutcome<MeetingChoices> | ReadFailure => lost,
		fresh: Infinity,
	});

const previews = createRead(
	(
		templateId: string,
		format: Format,
		overrides: Record<string, string>,
		key: string,
		alias: PreviewAlias | null,
		meetingId: string | null,
	) => sharedPreview(key, templateId, format, overrides, alias, meetingId),
	{ failed: (): PreviewReply => lost, limit: 1 },
);

const signatureOf = (
	templateId: string,
	format: Format,
	overrides: Record<string, string>,
	resolved: Resolved,
	meetingId: string | null,
) => JSON.stringify([templateId, format, overrides, churchValues(resolved), meetingId]);

function requestFor(
	template: Template,
	format: Format,
	overrides: Record<string, string>,
	version: string,
	resolved: Resolved,
	opened: Record<string, string>,
	meetingId: string | null,
): PreviewRequest {
	const church = churchValues(resolved);
	const plain = format === "pdf" && Object.keys(overrides).length === 0;
	const keyOf = (values: Record<string, string>) =>
		renderKey({ templateId: template.id, version, format, overrides, church: values });
	return {
		templateId: template.id,
		format,
		meetingId,
		overrides,
		key: keyOf(church),
		alias: plain ? { key: keyOf(opened), church } : null,
		signature: signatureOf(template.id, format, overrides, resolved, meetingId),
	};
}

function missingFields(template: Template, drafts: Record<string, string>, meetingId: string | null) {
	return formFields(template, meetingId).filter((field) => field.required && !(drafts[field.key] ?? "").trim());
}

function openingRequest(
	template: Template,
	format: Format,
	resolved: Resolved,
	version: string,
	opened: Record<string, string>,
	meetingId: string | null,
): PreviewRequest | null {
	const drafts = draftsFrom(resolved);
	if (missingFields(template, drafts, meetingId).length > 0) return null;
	const overrides = overridesOf(template, drafts, resolved, meetingId);
	if (combinedTooLong(overrides)) return null;
	return requestFor(template, format, overrides, version, resolved, opened, meetingId);
}

const choicesOf = (reply: DocumentOutcome<MeetingChoices> | ReadFailure | undefined) =>
	reply?.status === "ok" ? reply.value : null;

const FORMAT_TAG = "h-5 px-1.5 text-xs font-bold";
const PANEL_ID = "selected-template";

const showPanel = (panel: HTMLElement | null) => {
	if (panel && getComputedStyle(panel).position !== "sticky") panel.scrollIntoView({ block: "start" });
};

const landWhenLinked = (panel: HTMLElement | null) => {
	if (addressHash() === `#${PANEL_ID}`) showPanel(panel);
};

export function DocumentsScreen({
	templates,
	version,
	context,
	meetings,
	canPreview,
	canEdit,
	canStore,
	written,
	mine,
	textTemplates,
}: Props) {
	const address = useAddress();
	const query = parseQuery(address.params);
	const filtered = filterTemplates(templates, query);
	const selected = choose(filtered, query.template);
	const activeFormat = selected
		? offeredFormat(selected, query.template === null || query.template === selected.id ? query.format : null)
		: null;
	const [{ church, resolutions, meetingReads }] = useState(() => {
		const opened = {
			church: churchValues(context),
			resolutions: resolutionsOfVisit(),
			meetingReads: meetingsOfVisit(),
		};
		const template = context && templates.find((item) => item.id === context.templateId);
		if (canPreview && context && template) {
			opened.resolutions.seed({ status: "ok", value: context }, context.templateId, offeredFormat(template, null));
			if (meetings) opened.meetingReads.seed({ status: "ok", value: meetings }, context.templateId);
		}
		return opened;
	});
	const [edits, setEdits] = useState<Edits>(() => ({ templateId: selected?.id ?? null, values: {} }));
	const [request, setRequest] = useState<PreviewRequest | null>(() =>
		canPreview && context && selected && activeFormat && context.templateId === selected.id
			? openingRequest(selected, activeFormat, context, version, church, pickedMeeting(meetings, query.meeting))
			: null,
	);
	const opening = useRef<string | null>(null);
	const saveKeys = useRef<Map<string, string>>(null);
	const createKeys = useRef<Map<string, string>>(null);
	const [downloading, startDownload] = useTransition();

	const resolution = useRead(
		canPreview && selected ? resolutions : null,
		selected?.id ?? "",
		selected ? offeredFormat(selected, null) : "pdf",
	);
	const resolvedNow =
		resolution.value ??
		(resolution.status === "idle" && canPreview && context && context.templateId === selected?.id
			? ({ status: "ok", value: context } as const)
			: undefined);
	const current = resolvedNow?.status === "ok" ? resolvedNow.value : null;
	const listed = useRead(canPreview && selected ? meetingReads : null, selected?.id ?? "");
	const choices = choicesOf(listed.value);
	const meetingId = pickedMeeting(choices, query.meeting);

	const drafts = { ...draftsFrom(current), ...(edits.templateId === selected?.id ? edits.values : {}) };
	const overrides = selected ? overridesOf(selected, drafts, current, meetingId) : {};
	const tooLong = combinedTooLong(overrides);
	const missing = selected && (current || !canPreview) ? missingFields(selected, drafts, meetingId) : [];
	const ready = Boolean(
		selected &&
		activeFormat &&
		canPreview &&
		current &&
		resolution.status !== "loading" &&
		listed.status !== "loading" &&
		missing.length === 0 &&
		!tooLong,
	);
	const signature =
		selected && activeFormat && current ? signatureOf(selected.id, activeFormat, overrides, current, meetingId) : "";

	const shown =
		request && selected && request.templateId === selected.id && request.format === activeFormat ? request : null;
	const reading = shown && !shown.failed ? shown : null;
	const reply = useRead(
		reading ? previews : null,
		reading?.templateId ?? "",
		reading?.format ?? "pdf",
		reading?.overrides ?? {},
		reading?.key ?? "",
		reading?.alias ?? null,
		reading?.meetingId ?? null,
	);
	const artifact = reply.value?.status === "ok" ? reply.value.value.artifact : null;
	const bytes = useMemo(() => (artifact ? bytesOf(artifact) : null), [artifact]);
	const preview: PreviewState =
		resolvedNow && resolvedNow.status !== "ok"
			? { kind: "message", text: problemText(resolvedNow) }
			: shown?.failed
				? { kind: "message", text: shown.failed }
				: !shown || reply.value === undefined
					? { kind: "idle" }
					: reply.value.status !== "ok"
						? { kind: "message", text: problemText(reply.value) }
						: !bytes
							? { kind: "message", text: RENDER_FAILED }
							: shown.format !== "pdf"
								? { kind: "office" }
								: { kind: "pdf", bytes, key: shown.signature, brandKit: reply.value.value.brandKit };

	const [saveNote, save, saving] = useActionState(async (_: Note | null, job: Job): Promise<Note> => {
		const result = await generateDocument(job.templateId, job.format, job.overrides, job.key, job.meetingId).catch(
			() => lost,
		);
		if (result.status !== "ok") {
			if (result.status === "refused" && result.code === "conflict") saveKeys.current?.delete(job.signature);
			return {
				edits: job.edits,
				format: job.format,
				text: documentProblem(
					result.status === "refused" ? result.code : "lost",
					result.status === "refused" ? result.problem : undefined,
					"This file did not save. Nothing was stored.",
				),
			};
		}
		void savedDocuments.refresh();
		return { edits: job.edits, format: job.format, text: `Saved ${result.value.savedTemplateName} for your church.` };
	}, null);

	const [createNote, create, creating] = useActionState(
		async (previous: Note | null, job: Job): Promise<Note | null> => {
			const result: ChurchActionResult | undefined = await createChurchDocument(
				job.templateId,
				job.key,
				job.overrides,
			).catch(() => lost);
			if (!result) return previous;
			return {
				edits: job.edits,
				format: null,
				text: result.status === "refused" ? result.message : "The connection dropped. Nothing was made. Try again.",
			};
		},
		null,
	);

	function open(template: Template | null) {
		setEdits({ templateId: template?.id ?? null, values: {} });
		setRequest(null);
		opening.current = template?.id ?? null;
		if (!template || !canPreview) return;
		const format = offeredFormat(template, null);
		const before = resolutions.peek(template.id, format)?.value;
		void Promise.all([resolutions.refresh(template.id, format), meetingReads.refresh(template.id)]).then(
			([result, found]) => {
				if (opening.current !== template.id) return;
				const picked = pickedMeeting(choicesOf(found), null);
				if (result.status === "ok") {
					const next = openingRequest(template, format, result.value, version, church, picked);
					setRequest((previous) => (previous?.templateId === template.id ? previous : next));
					return;
				}
				if (before?.status !== "ok") return;
				resolutions.patch(() => before, template.id, format);
				setRequest({
					...requestFor(template, format, {}, version, before.value, church, picked),
					failed: problemText(result),
				});
			},
		);
	}

	function navigate(change: Partial<DocumentsQuery>) {
		const next = { ...query, ...change };
		const nextSelected = choose(filterTemplates(templates, next), next.template);
		if (nextSelected?.id !== selected?.id) {
			next.format = null;
			next.meeting = null;
			open(nextSelected ?? null);
		}
		const { hash } = new URL(fullAddress(), window.location.origin);
		writeAddress(`${queryHref(address.pathname, next)}${hash}`, { replace: true });
	}

	function select(id: string) {
		navigate({ template: id });
		showPanel(document.getElementById(PANEL_ID));
	}

	function chooseMeeting(pick: string) {
		navigate({ meeting: pick });
		const id = pickedMeeting(choices, pick);
		if (!selected || !activeFormat || !current || !canPreview) return;
		const next = overridesOf(selected, drafts, current, id);
		if (missingFields(selected, drafts, id).length > 0 || combinedTooLong(next)) return;
		setRequest(requestFor(selected, activeFormat, next, version, current, church, id));
	}

	function runPreview(download: boolean) {
		if (!selected || !activeFormat || !ready) return;
		if (!current) return;
		const next = requestFor(selected, activeFormat, overrides, version, current, church, meetingId);
		if (!download) {
			if (next.meetingId && reading?.signature === next.signature) reply.retry();
			else setRequest(next);
			return;
		}
		const name = selected.name;
		startDownload(async () => {
			const result = await sharedPreview(
				next.key,
				next.templateId,
				next.format,
				next.overrides,
				next.alias,
				next.meetingId,
			);
			if (result.status === "ok" && result.value.artifact) downloadBytes(name, next.format, result.value.artifact);
			else setRequest({ ...next, failed: result.status === "ok" ? RENDER_FAILED : problemText(result) });
		});
	}

	function job(keys: { current: Map<string, string> | null }): Job | null {
		if (!selected || !activeFormat) return null;
		const known = (keys.current ??= new Map());
		const key = known.get(signature) ?? crypto.randomUUID();
		known.set(signature, key);
		return { templateId: selected.id, format: activeFormat, meetingId, overrides, key, signature, edits };
	}

	function runSave() {
		if (!ready || !canStore) return;
		const next = job(saveKeys);
		if (next) startTransition(() => save(next));
	}

	function runCreate() {
		if (!ready || !canEdit) return;
		const next = job(createKeys);
		if (next) startTransition(() => create(next));
	}

	const searchEmpty = query.q.trim().length > 0 && filtered.length === 0;
	const wikiEmpty = !searchEmpty && filtered.length === 0 && (query.wiki !== null || query.phase !== null);

	return (
		<>
			<PageHeader
				size="xl"
				className={written === "church" && !canEdit ? "lg:pt-3.5" : undefined}
				title="Documents"
				subtitle="Print-ready templates from the Playbook, filled in with your church's details."
				actions={
					<>
						{written === "church" ? (
							<Button variant="ghost" asChild>
								<IntentLink href="/documents/church">
									<Icon icon={Folder01Icon} size={18} />
									Church documents
								</IntentLink>
							</Button>
						) : null}
						{written ? <WrittenLink written={written} /> : null}
						<Button variant="secondary" asChild>
							<a href="#saved" data-scroll="instant">
								<Icon icon={Clock01Icon} size={18} />
								History
							</a>
						</Button>
					</>
				}
			/>
			{mine ? <MyDocuments initial={mine} /> : null}
			<div className="flex flex-wrap items-center justify-between gap-3 mb-[18px]">
				<SegmentedControl
					wrap
					className="w-fit"
					label="Category"
					value={query.category}
					onValueChange={(next) => navigate({ category: next })}
					options={CATEGORIES.map((item) => ({
						value: item.value,
						label: item.value === "all" ? item.label + " " + templates.length : item.label,
					}))}
				/>
				<div className="w-full sm:w-[280px]">
					<SearchInput
						aria-label="Search templates"
						placeholder="Search templates"
						value={query.q}
						maxLength={80}
						onChange={(event) => navigate({ q: event.target.value })}
					/>
				</div>
			</div>
			<section
				aria-labelledby="templates-heading"
				className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]"
			>
				<h2 id="templates-heading" className="sr-only">
					Templates
				</h2>
				<div className="flex min-w-0 flex-col gap-4">
					{searchEmpty ? (
						<Card>
							<EmptyState
								icon={Search01Icon}
								title={`No templates for "${query.q.trim()}"`}
								headingLevel="h3"
								action={
									<Button variant="secondary" onClick={() => navigate({ q: "" })}>
										Clear search
									</Button>
								}
							>
								Try another name, or clear the search.
							</EmptyState>
						</Card>
					) : wikiEmpty ? (
						<Card>
							<EmptyState
								icon={File02Icon}
								title="No templates match this article"
								headingLevel="h3"
								action={
									<Button
										variant="secondary"
										onClick={() => navigate({ wiki: null, phase: null, category: "all", q: "" })}
									>
										Show all templates
									</Button>
								}
							>
								The link names an article that has no template in this library.
							</EmptyState>
						</Card>
					) : filtered.length === 0 ? (
						<Card>
							<EmptyState
								icon={File02Icon}
								title="No templates in this category"
								headingLevel="h3"
								action={
									<Button variant="secondary" onClick={() => navigate({ category: "all" })}>
										Show all templates
									</Button>
								}
							>
								Choose another category to see the rest of the library.
							</EmptyState>
						</Card>
					) : (
						<div role="group" aria-label="Templates" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
							{filtered.map((template) => {
								const pressed = template.id === selected?.id;
								const phase = phaseText(template.phase);
								return (
									<Card
										key={template.id}
										size="sm"
										className={cn(
											"sm:min-h-[296px] gap-3 transition-shadow hover:shadow-md",
											pressed && "ring-2 ring-ink",
											"has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus",
										)}
									>
										<button
											type="button"
											aria-pressed={pressed}
											aria-labelledby={`template-${template.id}-name`}
											aria-describedby={`template-${template.id}-meta`}
											onClick={() => select(template.id)}
											className="min-w-0 flex flex-col items-stretch gap-3 text-left outline-none after:absolute after:inset-0"
										>
											<Thumbnail template={template} />
											<span className="min-w-0 flex flex-col">
												<span
													id={`template-${template.id}-meta`}
													className="flex flex-wrap items-center justify-between gap-1 text-xs text-text-3"
												>
													<span>
														{categoryLabel(template.category)}
														{phase ? ` · ${phase}` : ""}
													</span>
													{template.formats.map((item) => (
														<Tag key={item} className={FORMAT_TAG} tone={item === "pdf" ? "magenta" : "blue"}>
															{FORMAT_LABEL[item]}
														</Tag>
													))}
												</span>
												<span
													id={`template-${template.id}-name`}
													className="mt-1.5 text-md font-semibold leading-5 text-ink"
												>
													{template.name}
												</span>
												<span className="mt-2 line-clamp-2 text-sm text-text-2">{template.description}</span>
											</span>
										</button>
									</Card>
								);
							})}
						</div>
					)}
				</div>
				{/* Allow the preview, gap and saved list (600 + 20 + 336) to scroll above an 80px bottom gutter. */}
				<aside
					ref={landWhenLinked}
					id={PANEL_ID}
					className="scroll-mt-20 min-w-0 lg:sticky lg:top-[min(100px,calc(100dvh-1036px))]"
				>
					<Card className="gap-4">
						{selected && activeFormat ? (
							<TemplatePanel
								template={selected}
								format={activeFormat}
								choices={choices?.applies ? choices : null}
								meetingId={meetingId}
								onMeeting={chooseMeeting}
								drafts={drafts}
								resolved={current}
								canPreview={canPreview}
								tooLong={tooLong}
								missing={missing.map((field) => field.key)}
								busy={downloading || resolution.status === "loading" || reply.status === "loading"}
								ready={ready}
								preview={preview}
								stale={preview.kind === "pdf" && preview.key !== signature}
								canStore={canStore}
								saving={saving}
								saveNote={saveNote?.edits === edits && saveNote.format === activeFormat ? saveNote.text : null}
								make={textTemplates.includes(selected.id) && canPreview ? (canEdit ? "both" : "member") : "save"}
								creating={creating}
								createNote={createNote?.edits === edits && !creating ? createNote.text : null}
								onDraft={(key, value) =>
									setEdits((previous) => ({
										templateId: selected.id,
										values: { ...(previous.templateId === selected.id ? previous.values : {}), [key]: value },
									}))
								}
								onPreview={() => runPreview(false)}
								onDownload={() => runPreview(true)}
								onSave={runSave}
								onCreate={runCreate}
							/>
						) : (
							<EmptyState icon={File02Icon} title="Select a template" headingLevel="h2">
								Choose a template to fill in the church details and preview the file.
							</EmptyState>
						)}
					</Card>
					<SavedHistory enabled={canPreview} />
				</aside>
			</section>
			{written ? <NativeDocuments written={written} canEdit={canEdit} /> : null}
		</>
	);
}

function TemplatePanel({
	template,
	format,
	choices,
	meetingId,
	onMeeting,
	drafts,
	resolved,
	canPreview,
	canStore,
	tooLong,
	missing,
	busy,
	saving,
	ready,
	preview,
	stale,
	saveNote,
	make,
	creating,
	createNote,
	onDraft,
	onPreview,
	onDownload,
	onSave,
	onCreate,
}: {
	template: Template;
	format: Format;
	choices: MeetingChoices | null;
	meetingId: string | null;
	onMeeting: (pick: string) => void;
	drafts: Record<string, string>;
	resolved: Resolved | null;
	canPreview: boolean;
	canStore: boolean;
	tooLong: boolean;
	missing: string[];
	busy: boolean;
	saving: boolean;
	ready: boolean;
	preview: PreviewState;
	stale: boolean;
	saveNote: string | null;
	make: "save" | "both" | "member";
	creating: boolean;
	createNote: string | null;
	onDraft: (key: string, value: string) => void;
	onPreview: () => void;
	onDownload: () => void;
	onSave: () => void;
	onCreate: () => void;
}) {
	return (
		<div className={cn("flex flex-col gap-4", format === "pdf" && canPreview && "lg:min-h-[545px]")}>
			<div className="grid min-h-[55px] grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2">
				<h2 className="col-span-2 font-title text-title-md leading-[1.2] tracking-[-0.02em] text-ink wrap-anywhere">
					{template.name}
				</h2>
				<p className="mt-1 text-sm text-text-3">
					{[categoryLabel(template.category), phaseText(template.phase)].filter(Boolean).join(" · ")}
				</p>
				<div className="flex items-center gap-1 mt-1">
					<Tag className={FORMAT_TAG} tone={format === "pdf" ? "magenta" : "blue"}>
						{FORMAT_LABEL[format]}
					</Tag>
					{template.fillable ? (
						<Tag className={FORMAT_TAG} tone="green">
							Fillable
						</Tag>
					) : null}
				</div>
			</div>
			{format === "pdf" && template.pageSize ? (
				<div className="flex flex-col gap-2">
					{preview.kind === "pdf" ? (
						<div className="grid min-h-[180px] place-items-center bg-surface-2 py-3">
							<div
								className={cn(
									"w-full",
									template.pageSize.width < template.pageSize.height ? "max-w-[104px]" : "max-w-[196px]",
								)}
							>
								<PdfPreview
									key={preview.key}
									title={template.name}
									pageSize={template.pageSize}
									bytes={preview.bytes}
								/>
							</div>
						</div>
					) : preview.kind === "message" ? (
						<StatePanel
							tone="error"
							title="Preview unavailable"
							icon={preview.text === READ_FAILED ? READ_FAILED_ICON : undefined}
							headingLevel="h3"
						>
							{preview.text}
						</StatePanel>
					) : canPreview ? (
						<div
							role="status"
							aria-busy="true"
							style={{ aspectRatio: `${template.pageSize.width} / ${template.pageSize.height}` }}
							className="relative w-full"
						>
							<span className="sr-only">Loading preview</span>
							<Skeleton shape="block" className="absolute inset-0 rounded-none" />
						</div>
					) : null}
				</div>
			) : null}
			<div className="flex flex-col gap-3">
				{choices ? <MeetingPicker choices={choices} meetingId={meetingId} onMeeting={onMeeting} /> : null}
				{formFields(template, meetingId).map((field) => {
					const value = drafts[field.key] ?? "";
					const known = resolved?.fields.find((item) => item.key === field.key);
					const same = known ? value.trim() === (known.value ?? "").trim() : false;
					const shown =
						value.trim().length === 0
							? null
							: same && known && known.source !== "absent" && known.source !== "override"
								? SOURCE_LABEL[known.source]
								: SOURCE_LABEL.override;
					const invalid = field.required && missing.includes(field.key);
					return (
						<Field key={field.key} label={field.label} error={invalid ? fieldError(field.key, field.label) : undefined}>
							<Input
								value={value}
								boxClassName="h-10"
								trailing={
									shown ? (
										<Tag className="h-[22px] text-xs" tone="green">
											{shown}
										</Tag>
									) : null
								}
								maxLength={MERGE_VALUE_MAX}
								onChange={(event) => onDraft(field.key, event.target.value)}
							/>
						</Field>
					);
				})}
			</div>
			{preview.kind === "pdf" && (stale || !preview.brandKit) ? (
				<p className="text-sm text-text-2">
					{stale ? "The fields changed. Update the preview to see them. " : ""}
					{preview.brandKit ? "" : "No brand kit yet. Your church name stands in for a logo."}
				</p>
			) : null}
			{tooLong ? (
				<p role="status" className="text-sm font-medium text-magenta-600">
					{MERGE_TOO_LONG}
				</p>
			) : null}
			{canPreview ? null : (
				<p className="text-sm text-text-2">
					Preview uses the church name, the pastor, and the launch date. This account has no current church seat.
				</p>
			)}
			{canPreview && make === "save" ? (
				<Button
					className="self-start"
					size="sm"
					variant="outline"
					loading={saving}
					disabled={!ready || !canStore}
					onClick={onSave}
				>
					Save for your church
				</Button>
			) : null}
			<div className="mt-auto flex flex-wrap justify-between gap-2 pt-3">
				<Button size="sm" variant="secondary" loading={busy} disabled={!ready} onClick={onPreview}>
					{preview.kind === "pdf" ? "Update preview" : "Preview"}
				</Button>
				<Button size="sm" variant="primary" icon={Download01Icon} loading={busy} disabled={!ready} onClick={onDownload}>
					Download {FORMAT_LABEL[format]}
				</Button>
			</div>
			{make === "both" ? (
				<section aria-labelledby="make-heading" className="flex flex-col gap-3 border-t border-line pt-4">
					<h3 id="make-heading" className="font-sans text-sm font-medium tracking-normal text-ink">
						Make a document for your church
					</h3>
					<MakeOption
						id="make-save"
						note="Saves a finished PDF in History. It can't be edited."
						button={
							<Button
								variant="primary"
								loading={saving}
								disabled={!ready || !canStore || creating}
								onClick={onSave}
								aria-describedby="make-save"
								className="w-full sm:w-56"
							>
								Save for your church
							</Button>
						}
					/>
					<MakeOption
						id="make-create"
						note="Makes a Church Document you can edit, then export as PDF or Word."
						button={
							<Button
								variant="secondary"
								loading={creating}
								disabled={!ready || saving}
								onClick={onCreate}
								aria-describedby="make-create"
								className="w-full sm:w-56"
							>
								Create Church Document
							</Button>
						}
					/>
				</section>
			) : null}
			{make === "member" ? (
				<p className="text-sm text-text-2">
					An Owner or Admin makes documents from templates. You can preview and download this one.
				</p>
			) : null}
			{createNote ? (
				<p role="status" className="text-sm font-medium text-magenta-600">
					{createNote}
				</p>
			) : null}
			{canPreview && !canStore && make !== "member" ? (
				<p className="text-sm text-text-2">
					Saving for your church is not available right now. A preview download stays on this device.
				</p>
			) : null}
			{saveNote ? (
				<p role="status" className="text-sm text-text-2">
					{saveNote}
				</p>
			) : null}
			{preview.kind === "office" ? (
				<p role="status" className="text-sm text-text-2">
					Excel opens in its own app. Download the file to check it.
				</p>
			) : null}
			{preview.kind === "message" && format !== "pdf" ? (
				<p role="status" className="text-sm text-text-2">
					{preview.text}
				</p>
			) : null}
		</div>
	);
}

function MeetingPicker({
	choices,
	meetingId,
	onMeeting,
}: {
	choices: MeetingChoices;
	meetingId: string | null;
	onMeeting: (pick: string) => void;
}) {
	if (choices.meetings.length === 0)
		return (
			<p className="text-sm text-text-2">
				Your church has no {choices.noun} yet, so this prints blank to fill in by hand.
			</p>
		);
	return (
		<Field label="Meeting" hint={meetingId ? "Prints this meeting's name, date and time." : undefined}>
			<Select
				value={meetingId ?? NO_MEETING}
				onValueChange={onMeeting}
				options={[
					...choices.meetings.map((meeting) => ({ value: meeting.id, label: `${meeting.title} · ${meeting.when}` })),
					{ value: NO_MEETING, label: "No meeting: blank, to fill in by hand" },
				]}
				className="*:first:min-w-0 *:first:flex-1"
				renderValue={(option) => {
					const meeting = choices.meetings.find((item) => item.id === option.value);
					return (
						<span className="flex items-baseline gap-1">
							<span className="w-0 flex-1 truncate">{meeting ? meeting.title : option.label}</span>
							{meeting ? <span className="flex-none text-xs text-text-2">{meeting.when}</span> : null}
						</span>
					);
				}}
			/>
		</Field>
	);
}

function MakeOption({ id, note, button }: { id: string; note: string; button: ReactNode }) {
	return (
		<div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
			{button}
			<p id={id} className="text-sm text-text-2 text-pretty">
				{note}
			</p>
		</div>
	);
}
