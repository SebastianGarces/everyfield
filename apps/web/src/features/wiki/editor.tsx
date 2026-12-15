"use client";

import { articlePath, organizationBodyFits } from "@everyfield/contracts/wiki";
import {
	Button,
	Dialog,
	DialogContent,
	PageHeader,
	DialogHeader,
	DialogBody,
	DialogFooter,
	Field,
	InlineAlert,
	Select,
	Textarea,
	toast,
} from "@everyfield/ui/controls";
import { StatusBadge } from "@everyfield/ui/display";
import {
	LeftToRightListBulletIcon,
	AddSquareIcon,
	MinusSignSquareIcon,
	Edit02Icon,
	ViewOffIcon,
} from "@hugeicons/core-free-icons";
import { Icon, useFocusRequest } from "@everyfield/ui/foundations";
import { type ReactNode, useReducer, useRef, useState, useTransition } from "react";
import { hideWikiSource, publishWikiArticle, saveWikiDraft, type OrgResult } from "./actions.ts";
import {
	articleTextChanged,
	changedSectionLabels,
	editorBlocksFromBody,
	editorHasText,
	editorWriteBody,
	type EditorBlock,
	type FixedBlock,
	type ReviewSection,
} from "./model.ts";
import { ArticleBlocks } from "./prose.tsx";
import { StepsEditor, useStepList, type StepsView } from "./steps-editor.tsx";
import "./editor.css";

export const reviewHeading = "mb-1.5 font-sans text-xs font-semibold tracking-[0.06em] text-text-3 uppercase";

function SectionText({ title, section }: { title: string; section: ReviewSection }) {
	return (
		<div className="space-y-2 px-3 pt-2 pb-4">
			<h4 className={reviewHeading}>{title}</h4>
			<p className="font-semibold">{section.heading}</p>
			{section.blocks.map((block, index) =>
				block.kind === "fixed" ? (
					<ArticleBlocks key={index} blocks={[block.block]} size="sm" />
				) : (
					<p key={index} className="whitespace-pre-wrap">
						{block.text}
					</p>
				),
			)}
		</div>
	);
}

type Row = { key: string; block: EditorBlock };
type TextBlock = Exclude<EditorBlock, { kind: "fixed" }>;
type ArticleState = "published" | "hide" | "draft" | "inherited" | null;
type Kind = "paragraph" | "heading" | "subheading" | "quote" | "list" | "numbered";

const KINDS: { value: Kind; label: string }[] = [
	{ value: "paragraph", label: "Paragraph" },
	{ value: "heading", label: "Heading" },
	{ value: "subheading", label: "Subheading" },
	{ value: "quote", label: "Quote" },
	{ value: "list", label: "List" },
	{ value: "numbered", label: "Numbered list" },
];

const EMPTY_TEXT = "Add article text before you save.";
const LONG_TEXT = "Shorten the article. It is too long to save.";

const FIXED_NAME: Record<FixedBlock["kind"], string> = {
	table: "Table",
	callout: "Callout",
	code: "Code",
	diagram: "Diagram",
};

function kindValue(block: TextBlock): Kind {
	if (block.kind === "heading") return block.level === 3 ? "subheading" : "heading";
	if (block.kind === "list") return block.ordered ? "numbered" : "list";
	if (block.kind === "quote") return "quote";
	return "paragraph";
}

function applyKind(block: TextBlock, value: Kind): EditorBlock {
	const text = block.text;
	if (value === "heading") return { kind: "heading", level: 2, text };
	if (value === "subheading") return { kind: "heading", level: 3, text };
	if (value === "quote") return { kind: "quote", text };
	if (value === "list") return { kind: "list", ordered: false, text };
	if (value === "numbered") return { kind: "list", ordered: true, text };
	return { kind: "paragraph", text };
}

function textLabel(block: TextBlock): string {
	if (block.kind === "heading") return block.level === 3 ? "Subheading" : "Heading";
	if (block.kind === "quote") return "Quote";
	if (block.kind === "list") return "List items";
	return "Paragraph";
}

type Doc = { rows: Row[]; next: number; focus: { key: string; n: number } | null };

type Edit =
	| { type: "update"; key: string; block: EditorBlock }
	| { type: "move"; index: number; direction: -1 | 1 }
	| { type: "remove"; key: string }
	| { type: "add" }
	| { type: "focus"; key: string };

function seedDoc({ body, contentType }: { body: string | null; contentType: string }): Doc {
	const parsed = body ? editorBlocksFromBody(contentType, body) : [];
	const blocks = parsed.length ? parsed : [{ kind: "paragraph" as const, text: "" }];
	return {
		rows: blocks.map((block, index) => ({ key: `block-${index + 1}`, block })),
		next: blocks.length + 1,
		focus: null,
	};
}

const focusOn = (doc: Doc, key: string): Doc["focus"] => ({ key, n: (doc.focus?.n ?? 0) + 1 });

function edit(doc: Doc, change: Edit): Doc {
	const { rows } = doc;
	if (change.type === "update")
		return { ...doc, rows: rows.map((row) => (row.key === change.key ? { ...row, block: change.block } : row)) };
	if (change.type === "focus") return { ...doc, focus: focusOn(doc, change.key) };
	if (change.type === "add") {
		const key = `block-${doc.next}`;
		return {
			rows: [...rows, { key, block: { kind: "paragraph", text: "" } }],
			next: doc.next + 1,
			focus: focusOn(doc, key),
		};
	}
	if (change.type === "remove") {
		if (rows.length < 2) return doc;
		const index = rows.findIndex((row) => row.key === change.key);
		const landing = rows[Math.max(0, index - 1)]?.key;
		return {
			...doc,
			rows: rows.filter((row) => row.key !== change.key),
			focus: landing ? focusOn(doc, landing) : doc.focus,
		};
	}
	const target = change.index + change.direction;
	const row = rows[change.index];
	const other = rows[target];
	if (!row || !other) return doc;
	const next = rows.slice();
	next[change.index] = other;
	next[target] = row;
	return { ...doc, rows: next, focus: focusOn(doc, row.key) };
}

function failureCopy(status: Exclude<OrgResult["status"], "ok">): string {
	if (status === "conflict") return "Someone else saved this article. Reload the page, then try again.";
	if (status === "denied" || status === "invalid") return "This article cannot be edited.";
	if (status === "review") return "This change needs a review before it can be saved.";
	return "That did not save. Try again.";
}

function successCopy(kind: "save" | "publish" | "hide", state: ArticleState): string {
	if (kind === "publish") return "Article published.";
	if (kind === "hide") return "Source hidden.";
	if (state === "hide") return "Draft saved. This source stays hidden until you publish it.";
	return "Draft saved.";
}

function FixedView({ block }: { block: FixedBlock }) {
	const name = FIXED_NAME[block.kind];
	return (
		<div className="flex flex-col gap-2">
			<p className="text-sm text-text-2">{name}. It stays as it is when you save. You can move it or remove it.</p>
			<div className="border-l-2 border-line pl-4">
				<ArticleBlocks blocks={[block]} size="sm" className="[&>aside]:my-0 [&>aside]:bg-transparent [&>aside]:p-0" />
			</div>
		</div>
	);
}

function TextFields({
	compact,
	block,
	index,
	error,
	focusRequest,
	onChange,
}: {
	compact: boolean;
	block: TextBlock;
	index: number;
	error: string | undefined;
	focusRequest: number;
	onChange: (block: EditorBlock) => void;
}) {
	const typography =
		block.kind === "heading"
			? block.level === 3
				? "font-title text-[19px] leading-tight text-ink"
				: "font-display text-[26px] leading-tight text-ink"
			: index === 0
				? "text-[18px] leading-[1.7] text-ink"
				: "text-base leading-[1.7]";
	const focusText = useFocusRequest<HTMLTextAreaElement>(focusRequest);
	return (
		<>
			<Field
				className={compact ? "lg:[&>label]:sr-only" : undefined}
				label={textLabel(block)}
				hint={block.kind === "list" ? "Put one item on each line." : undefined}
				error={error}
			>
				<Textarea
					className={`[field-sizing:content] ${compact ? "lg:min-h-0 lg:py-0 lg:disabled:bg-surface lg:resize-none lg:scroll-mt-44" : ""} min-h-12 bg-surface px-0 py-1 text-ink-2 shadow-none focus-visible:bg-surface-raised ${typography}`}
					ref={focusText}
					value={block.text}
					rows={block.kind === "paragraph" || block.kind === "list" ? 5 : 2}
					onChange={(event) => onChange({ ...block, text: event.target.value })}
				/>
			</Field>
		</>
	);
}

export { edit as editBlocks, seedDoc as seedBlocks };

export function BlockList({
	title,
	doc,
	dispatch,
	locked,
	error,
}: {
	title?: string;
	doc: Doc;
	dispatch: (change: Edit) => void;
	locked: boolean;
	error: string | undefined;
}) {
	const { rows } = doc;
	const [current, setCurrent] = useState<string | null>(null);
	const active = Math.max(
		0,
		rows.findIndex((row) => row.key === current),
	);
	const controls = (index: number, body?: ReactNode) => {
		const toolbar = body === undefined;
		const row = rows[index];
		if (!row) return null;
		const { block, key } = row;
		const onChange = (block: EditorBlock) => dispatch({ type: "update", key, block });
		return (
			<>
				{block.kind === "fixed" ? null : (
					<Field
						className={
							toolbar
								? "w-44 [&>label]:sr-only"
								: title
									? "lg:scroll-mt-44 lg:[&:not(:focus-within,:has([aria-expanded=true]))]:sr-only"
									: undefined
						}
						label={`Block ${index + 1} type`}
					>
						<Select
							className={toolbar ? "h-9 bg-transparent shadow-none" : undefined}
							options={KINDS}
							value={kindValue(block)}
							onValueChange={(value) => onChange(applyKind(block, value as Kind))}
						/>
					</Field>
				)}
				{body}
				<div
					className={
						!toolbar && title
							? "flex flex-wrap gap-2 lg:scroll-mt-44 lg:not-focus-within:sr-only"
							: "flex flex-wrap gap-2"
					}
				>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={index === 0}
						onClick={() => dispatch({ type: "move", index, direction: -1 })}
					>
						Move up
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={index === rows.length - 1}
						onClick={() => dispatch({ type: "move", index, direction: 1 })}
					>
						Move down
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={rows.length < 2}
						onClick={() => dispatch({ type: "remove", key: row.key })}
					>
						Remove
					</Button>
				</div>
			</>
		);
	};
	return (
		<>
			{title ? (
				<>
					<fieldset
						disabled={locked}
						className="sticky top-24 z-[2] mb-1 flex min-w-0 flex-wrap items-center gap-2 rounded-card bg-surface-raised p-1.5 shadow-raised max-lg:hidden"
					>
						<legend className="sr-only">Block {active + 1}</legend>
						<span aria-hidden className="px-2 text-sm font-medium">
							Block {active + 1}
						</span>
						{controls(active)}
					</fieldset>
					<h2 className="font-display text-[38px] leading-[1.12] tracking-[-0.02em] text-ink max-app-sm:text-[28px]">
						{title}
					</h2>
				</>
			) : null}
			<ol className={title ? "flex max-w-[700px] flex-col gap-8 lg:gap-3.5 lg:min-h-[520px]" : "flex flex-col gap-8"}>
				{rows.map((row, index) => (
					<li key={row.key} className={title && row.block.kind === "heading" ? "lg:mt-5 lg:-mb-1" : undefined}>
						<fieldset
							className={
								title && index === active
									? "min-w-0 flex flex-col gap-2 lg:border-l-2 lg:border-blue-500 lg:-ml-6 lg:pl-[22px]"
									: "min-w-0 flex flex-col gap-2"
							}
							disabled={locked}
							onFocus={title ? () => setCurrent(row.key) : undefined}
						>
							<legend className={title ? "text-sm font-medium text-ink lg:sr-only" : "text-sm font-medium text-ink"}>
								Block {index + 1}
							</legend>
							{controls(
								index,
								row.block.kind === "fixed" ? (
									<div tabIndex={title ? 0 : undefined}>
										<FixedView block={row.block.block} />
									</div>
								) : (
									<TextFields
										compact={Boolean(title)}
										block={row.block}
										index={index}
										error={
											error &&
											!row.block.text.trim() &&
											rows.findIndex((item) => item.block.kind !== "fixed" && !item.block.text.trim()) === index
												? error
												: undefined
										}
										focusRequest={doc.focus?.key === row.key ? doc.focus.n : 0}
										onChange={(block) => dispatch({ type: "update", key: row.key, block })}
									/>
								),
							)}
						</fieldset>
					</li>
				))}
			</ol>
			<div>
				<Button type="button" variant="outline" disabled={locked} onClick={() => dispatch({ type: "add" })}>
					Add a paragraph
				</Button>
			</div>
		</>
	);
}

export function WikiEditor({
	reader,
	breadcrumb,
	back,
	subtitle,
	title,
	articleId,
	slug,
	organizationId,
	revision: initialRevision,
	state: initialState,
	initialBody,
	initialContentType,
	baselineBody,
	baselineContentType,
	steps,
}: {
	reader: ReactNode;
	breadcrumb?: { label: string; href?: string }[];
	back: ReactNode;
	subtitle: string;
	title: string;
	articleId: string;
	slug: string;
	organizationId: string;
	revision: string;
	state: ArticleState;
	initialBody: string | null;
	initialContentType: string;
	baselineBody: string | null;
	baselineContentType: string;
	steps: StepsView;
}) {
	const stepList = useStepList(steps);
	const [doc, dispatch] = useReducer(edit, { body: initialBody, contentType: initialContentType }, seedDoc);
	const [saved, setSaved] = useState({ revision: initialRevision, state: initialState });
	const [notice, setNotice] = useState({ status: "", error: "" });
	const [confirm, setConfirm] = useState<"publish" | "hide" | null>(null);

	const [saving, startSave] = useTransition();
	const lock = useRef(false);
	const { rows } = doc;
	const baseline = baselineBody ? editorBlocksFromBody(baselineContentType, baselineBody) : [];
	const blocks = rows.map((row) => row.block);
	const textChanged = articleTextChanged(baseline, blocks);

	function writeBody(): string {
		return editorWriteBody(initialBody, initialContentType, blocks);
	}

	function problem(): string | null {
		if (!editorHasText(blocks)) return EMPTY_TEXT;
		if (!organizationBodyFits(writeBody())) return LONG_TEXT;
		return null;
	}

	async function commit(kind: "save" | "publish" | "hide"): Promise<string | null> {
		if (lock.current) return "Wait for the current save to finish.";
		if (kind !== "hide") {
			const invalid = problem();
			if (invalid) return invalid;
		}
		lock.current = true;
		setNotice((current) => ({ ...current, error: "" }));
		const command = {
			requestKey: crypto.randomUUID(),
			expectedRevision: saved.revision,
			articleId,
			organizationId,
			body: writeBody(),
			steps: stepList.steps(),
			cachePath: articlePath(slug).slice(0, 400),
		};
		try {
			const result =
				kind === "hide"
					? await hideWikiSource(command)
					: kind === "publish"
						? await publishWikiArticle(command)
						: await saveWikiDraft(command);
			if (result.status !== "ok") return failureCopy(result.status);
			setSaved({ revision: result.revision, state: result.state });
			setNotice({ status: successCopy(kind, result.state), error: "" });
			if (kind === "publish" && command.steps.length)
				toast({
					tone: "success",
					message: `Published. Church plants reading ${steps.organizationName}'s version will see your suggested tasks.`,
				});
			return null;
		} catch {
			return "That did not save. Try again.";
		} finally {
			lock.current = false;
		}
	}

	function showProblem(message: string) {
		setNotice({ status: "", error: message });
		const key = rows[0]?.key;
		if (message === EMPTY_TEXT && key) dispatch({ type: "focus", key });
	}

	function save() {
		const invalid = problem();
		if (invalid) {
			showProblem(invalid);
			return;
		}
		if (!stepList.check()) return;
		startSave(async () => {
			const message = await commit("save");
			if (message) showProblem(message);
		});
	}

	function openPublish() {
		const message = problem();
		if (message) {
			showProblem(message);
			return;
		}
		if (!stepList.check()) return;
		setNotice((current) => ({ ...current, error: "" }));
		setConfirm("publish");
	}

	function openHide() {
		setNotice((current) => ({ ...current, error: "" }));
		setConfirm("hide");
	}

	const formError = confirm ? "" : notice.error;
	function closeReview() {
		if (saving || lock.current) return;
		setConfirm(null);
		setNotice((current) => ({ ...current, error: "" }));
	}
	const hiding = confirm === "hide";
	const changes = confirm === "publish" && textChanged ? changedSectionLabels(baseline, blocks) : [];
	const locked = saving || confirm !== null;
	const canHide = saved.revision !== "0" && saved.state !== "hide";

	return (
		<div data-wiki-editor>
			{hiding && reader ? <div inert>{reader}</div> : null}
			<div hidden={hiding && Boolean(reader)}>
				<PageHeader
					title={`Edit ${title}`}
					breadcrumb={breadcrumb}
					subtitle={
						<span className="inline-flex flex-wrap items-center gap-3">
							{saved.state === "draft" ? (
								<StatusBadge status="attention" size="sm">
									Draft
								</StatusBadge>
							) : null}
							{subtitle}
						</span>
					}
					actions={
						<Button
							type="button"
							variant="primary"
							className={confirm ? "disabled:opacity-100" : undefined}
							disabled={locked}
							onClick={openPublish}
						>
							Review and publish
						</Button>
					}
				/>
				<div className="mb-5 flex min-h-[72px] flex-wrap items-center justify-between gap-3 rounded-card bg-surface-raised px-5 py-3 shadow-card">
					<p className="text-sm text-ink">Your list goes live when you publish this article.</p>
					{back}
				</div>
				<form
					className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
					aria-label="Organization version"
					onSubmit={(event) => event.preventDefault()}
				>
					<div className="min-w-0 rounded-card bg-surface px-6 pt-[22px] pb-11 shadow-card max-app-sm:px-4 sm:px-11">
						<div className="flex flex-col gap-3.5">
							<BlockList
								title={title}
								doc={doc}
								dispatch={dispatch}
								locked={locked}
								error={formError === EMPTY_TEXT ? formError : undefined}
							/>
						</div>
					</div>
					<aside className="contents lg:sticky lg:top-24 lg:flex lg:h-[calc(100dvh-116px)] lg:min-h-80 lg:flex-col lg:gap-4">
						<div className="min-w-0 rounded-card bg-surface px-[22px] py-5 shadow-card lg:flex-1 lg:overflow-y-auto lg:[&_div:has(>input:not(:focus))]:bg-surface lg:[&_textarea:not(:focus)]:bg-surface">
							<StepsEditor sidebar view={steps} state={stepList} disabled={locked} />
						</div>
						<div className="sticky bottom-0 z-[2] flex flex-col gap-3 rounded-card bg-surface px-[22px] py-5 shadow-card lg:static lg:order-first lg:gap-4">
							<p className="font-title text-[19px] leading-tight text-ink">{steps.organizationName}</p>
							<InlineAlert>{formError && formError !== EMPTY_TEXT ? formError : null}</InlineAlert>
							<p role="status" className="empty:sr-only text-sm text-text-2">
								{notice.status}
							</p>

							<div className="flex flex-wrap gap-3">
								<Button type="button" loading={saving} disabled={locked && !saving} onClick={save}>
									Save draft
								</Button>

								{canHide ? (
									<Button type="button" variant="danger" disabled={locked} onClick={openHide}>
										Hide this source
									</Button>
								) : null}
							</div>
						</div>
					</aside>
				</form>
			</div>
			<Dialog
				open={confirm !== null}
				onOpenChange={(open) => {
					if (!open) closeReview();
				}}
			>
				<DialogContent size="sm">
					<DialogHeader
						title={hiding ? "Hide this source?" : "Publish this article?"}
						description={
							<>
								{title} · {steps.organizationName}
							</>
						}
						closable={!saving}
					/>
					<DialogBody className="pt-1.5">
						{hiding ? (
							<>
								<h3 className={reviewHeading}>What happens</h3>
								<ul className="list-disc pl-5 leading-[1.7]">
									<li>Readers of this source see that it is hidden, not its text.</li>
									<li>People can still open another published source.</li>
									<li>You can publish this source again later.</li>
								</ul>
							</>
						) : (
							<>
								<h3 className={reviewHeading}>What changes</h3>
								<div className="mb-[22px] flex flex-col gap-2">
									{changes.map(({ label, prior, current }, index) => (
										<details key={index} className="group rounded-card bg-surface-2 text-ink">
											<summary className="grid cursor-pointer rounded-card grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
												{!current ? (
													<Icon icon={MinusSignSquareIcon} size={16} className="text-magenta-600" />
												) : prior ? (
													<Icon icon={Edit02Icon} size={16} className="text-blue-600" />
												) : (
													<Icon icon={AddSquareIcon} size={16} className="text-green-700" />
												)}
												{label}
												<span className="text-sm group-open:hidden">Show</span>
												<span className="hidden text-sm group-open:inline">Hide</span>
											</summary>
											{prior ? <SectionText title="Before" section={prior} /> : null}
											{current ? <SectionText title="Draft" section={current} /> : null}
										</details>
									))}
									<p className="grid grid-cols-[26px_minmax(0,1fr)] items-center gap-2.5 rounded-card bg-surface-2 px-3 py-2.5 text-ink">
										<Icon icon={LeftToRightListBulletIcon} size={16} className="text-text-2" />
										Your list goes live when you publish this article.
									</p>
								</div>
								<h3 className={reviewHeading}>Who sees it</h3>
								<p>{steps.organizationName}</p>
								<p>Readers of this wiki will see this version.</p>
								<p className="mt-4 text-sm text-ink">Finished readers will see Updated since you read it.</p>
							</>
						)}
						<InlineAlert>{notice.error}</InlineAlert>
					</DialogBody>
					<DialogFooter>
						<Button type="button" variant="ghost" disabled={saving} onClick={closeReview}>
							Cancel
						</Button>
						<Button
							type="button"
							variant={hiding ? "danger" : "primary"}
							loading={saving}
							onClick={() => {
								if (confirm)
									startSave(async () => {
										const error = await commit(confirm);
										if (error) setNotice((current) => ({ ...current, error }));
										else setConfirm(null);
									});
							}}
						>
							{hiding ? (
								<>
									<Icon icon={ViewOffIcon} size={18} />
									Hide this source
								</>
							) : (
								"Publish article"
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
