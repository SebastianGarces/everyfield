"use client";

import {
	Archive02Icon,
	FileImportIcon,
	FloppyDiskIcon,
	MoreHorizontalIcon,
	Refresh01Icon,
	StarIcon,
} from "@hugeicons/core-free-icons";
import {
	Button,
	ConfirmDialog,
	Field,
	IconButton,
	InlineAlert,
	Input,
	Menu,
	MenuContent,
	MenuItem,
	MenuTrigger,
	MenuSeparator,
	ProblemText,
} from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import { focusOnMount } from "@everyfield/ui/foundations";
import { EditorContent, EditorContext, useEditor, useEditorState } from "@tiptap/react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { writeAddress } from "../../../components/location.ts";
import {
	armLeaveHold,
	leaveHoldMark,
	leaveNow,
	leaveRequestNow,
	movePage,
	SAVE_SHORTCUT,
	shortcutMark,
} from "../../../components/save/leave.ts";
import { useLocalStore, useStore } from "../../../components/store.ts";
import { archiveOwnedDocument, designateOwnedDocument, saveOwnedDocument } from "../actions.ts";
import "../church/editor/editor.css";
import { nativeExtensions } from "../church/editor/extensions.ts";
import { BlockControls } from "../church/editor/LayoutControls.tsx";
import { TABLE_REFUSED } from "../church/editor/TableControls.tsx";
import { BlockShortcuts, LeaveDialog, SaveStatusText, type SaveStatus } from "../church/editor/session.tsx";
import { EditorToolbar } from "../church/editor/Toolbar.tsx";
import { importWritten } from "../fetch.ts";
import { documentProblem, type WrittenView } from "../model.ts";
import { WrittenSidebar } from "./WrittenSidebar.tsx";
import { OwnDocument } from "./OwnDocument.tsx";
import { CopiedNote, TextRevisionNote } from "./notes.tsx";
import {
	EMPTY,
	createNativeEditorStore,
	forgetMoved,
	keepForMove,
	sameDoc,
	takeMoved,
	toEditor,
} from "./NativeEditor.store.ts";

const PORTS = {
	church: { save: saveOwnedDocument, importFile: importWritten, designate: designateOwnedDocument },
	account: {
		save: (raw: unknown) => saveOwnedDocument(raw, true),
		importFile: (file: File, params: Record<string, string>) => importWritten(file, { ...params, scope: "account" }),
		designate: (id: string, revision: string) => designateOwnedDocument(id, revision, true),
	},
};

export default function NativeEditor({
	doc,
	scope,
	canCreate,
	canStore,
}: {
	doc: WrittenView | null;
	scope: "church" | "account";
	canCreate: boolean;
	canStore: boolean;
}) {
	const router = useRouter();
	const [moved] = useState(() => takeMoved(doc?.id));
	const store = useLocalStore(
		() =>
			moved?.store ??
			createNativeEditorStore({
				doc,
				port: {
					...PORTS[scope],
					created: (id, editor, kept) => {
						const href = `/documents/written/${id}`;
						if (leaveRequestNow()) return writeAddress(href, { replace: true });
						keepForMove(id, kept, editor);
						movePage(href, () => router.replace(href, { scroll: false }));
					},
				},
			}),
	);
	const actions = useStore(store, (state) => state.actions);
	const saved = useStore(store, (state) => state.saved);
	const title = useStore(store, (state) => state.title);
	const phase = useStore(store, (state) => state.phase);
	const errors = useStore(store, (state) => state.errors);
	const note = useStore(store, (state) => state.note);
	const refused = useStore(store, (state) => state.refused);
	const view = useStore(store, (state) => state.view);
	const [archiveOpen, setArchiveOpen] = useState(false);
	const fileInput = useRef<HTMLInputElement>(null);

	const editor = useEditor({
		extensions: [...nativeExtensions(), BlockShortcuts],
		content: moved?.body ?? toEditor(doc?.body ?? EMPTY),
		immediatelyRender: true,
		editorProps: {
			attributes: {
				"aria-label": "Document text",
				"aria-multiline": "true",
				role: "textbox",
				spellcheck: "true",
			},
		},
		onCreate: ({ editor: created }) => {
			actions.began(created);
			if (actions.unsaved(created)) armLeaveHold();
		},
		onUpdate: ({ editor: changed }) => {
			actions.settle();
			if (actions.unsaved(changed)) armLeaveHold();
		},
		onSelectionUpdate: actions.settle,
	});

	const bodyChanged =
		useEditorState({
			editor,
			selector: ({ editor: current }) => !!current && !sameDoc(saved.doc, current.state.doc),
		}) ?? false;
	const changed = bodyChanged || title.trim() !== saved.title;
	const status: SaveStatus =
		phase.kind === "saving"
			? { kind: "saving" }
			: phase.kind === "failed"
				? { kind: "failed", reason: phase.reason }
				: changed
					? { kind: "dirty" }
					: { kind: "saved" };

	const save = useCallback(async () => (editor ? actions.save(editor) : false), [editor, actions]);
	const editorContext = useMemo(() => ({ editor }), [editor]);
	const settleMoved = useCallback(
		(paper: HTMLDivElement | null) => {
			if (!paper || !doc || !moved) return;
			forgetMoved(doc.id);
			if (editor && moved.caret !== null) editor.chain().setTextSelection(moved.caret).focus().run();
		},
		[doc, moved, editor],
	);
	function reload() {
		leaveNow(() => window.location.reload());
	}

	async function archive() {
		const base = store.getState().saved;
		if (!base.id) return;
		const result = await archiveOwnedDocument(base.id, base.revision, scope === "account");
		if (result.status !== "ok")
			return {
				refused: documentProblem(
					result.status === "refused" ? result.code : "lost",
					result.status === "refused" ? result.problem : undefined,
					"This document was not archived. Try again.",
				),
			};
		router.push("/documents");
	}

	const busy = phase.kind === "saving";
	const conflict = phase.kind === "failed" && phase.conflict;
	return (
		<EditorContext.Provider value={editorContext}>
			<div {...leaveHoldMark(changed)}>
				<OwnDocument
					sidebar={<WrittenSidebar scope={scope} saved={saved} canCreate={canCreate} />}
					heading={
						<>
							<h2 className="sr-only">{title.trim() || (saved.id ? saved.title : "New document")}</h2>
							{conflict ? (
								<p
									role="status"
									aria-live="polite"
									className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm"
								>
									<span className="text-magenta-600 text-pretty">Not saved. {phase.reason}</span>
									<Button variant="outline" size="sm" icon={Refresh01Icon} onClick={reload}>
										Discard my edits and reload
									</Button>
								</p>
							) : saved.id || status.kind !== "saved" ? (
								<SaveStatusText
									status={status}
									revision={scope === "account" ? null : saved.revision}
									accepted={null}
									onRetry={() => void save()}
								/>
							) : (
								<p role="status" className="text-sm text-text-2">
									New document. Nothing is saved yet.
								</p>
							)}
							{saved.kind === "core_values" ? <Tag tone="green">Core values</Tag> : null}
						</>
					}
					saved={
						scope === "account" && saved.id ? { id: saved.id, title: saved.title, revision: saved.revision } : null
					}
					canEdit
					unsaved={changed}
					view={view}
					onView={actions.show}
				>
					{doc?.copied || saved.textRevision ? (
						<div className="flex w-full max-w-[816px] flex-col gap-2 self-center">
							{doc?.copied ? <CopiedNote /> : null}
							{saved.textRevision ? <TextRevisionNote /> : null}
						</div>
					) : null}
					<div className="flex min-h-10 w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 self-center">
						{changed && saved.id ? (
							<p className="max-w-sm text-sm leading-5 text-text-2">
								Save your edits before you import a file or use this document as core values.
							</p>
						) : null}
						<form
							className="ml-auto flex flex-wrap items-center gap-2"
							{...shortcutMark(SAVE_SHORTCUT)}
							onSubmit={(event) => {
								event.preventDefault();
								const fromButton = (event.nativeEvent as SubmitEvent).submitter !== null;
								void save().then((ok) => ok && fromButton && editor?.view.focus());
							}}
						>
							{!saved.id ? (
								<Button
									variant="secondary"
									size="sm"
									icon={FileImportIcon}
									disabled={!canStore || busy || bodyChanged}
									onClick={() => fileInput.current?.click()}
								>
									Import a text or Word file
								</Button>
							) : null}
							<input
								ref={fileInput}
								type="file"
								tabIndex={-1}
								aria-hidden="true"
								accept=".txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
								className="hidden"
								onChange={(event) => {
									const file = event.target.files?.[0];
									event.target.value = "";
									if (file && editor) actions.importFile(editor, file);
								}}
							/>
							{saved.id && saved.kind === "native" ? (
								<Button
									size="sm"
									variant="primary"
									icon={StarIcon}
									disabled={busy || changed}
									onClick={() => void actions.designate(scope)}
								>
									Use as core values
								</Button>
							) : null}
							<Button
								size="sm"
								variant={saved.id ? "secondary" : "primary"}
								icon={FloppyDiskIcon}
								loading={busy}
								disabled={!changed && phase.kind !== "failed"}
								type="submit"
							>
								Save
							</Button>
							{saved.id ? (
								<Menu>
									<MenuTrigger asChild>
										<IconButton icon={MoreHorizontalIcon} label="More actions" size="sm" />
									</MenuTrigger>
									<MenuContent align="end" sideOffset={6} className="min-w-[236px] [&_[role=menuitem]]:min-h-[38px]">
										<MenuItem
											icon={FileImportIcon}
											disabled={!canStore || busy || changed}
											onSelect={() => fileInput.current?.click()}
										>
											Import a text or Word file
										</MenuItem>
										<MenuSeparator />
										<MenuItem icon={Archive02Icon} onSelect={() => setArchiveOpen(true)}>
											Archive document
										</MenuItem>
									</MenuContent>
								</Menu>
							) : null}
						</form>
					</div>
					{!canStore ? (
						<p className="w-full max-w-[816px] self-center text-sm text-text-2">
							Import is not available right now. You can still type and save the text.
						</p>
					) : null}
					{note ? (
						<p role="status" className="w-full max-w-[816px] self-center text-sm text-text-2 text-pretty">
							{note}
						</p>
					) : null}
					<div className="flex min-w-0 flex-col gap-3.5 rounded-card lg:shadow-[inset_0_0_0_1px_var(--ef-line)] lg:bg-canvas lg:px-[4%] lg:pt-3.5 lg:pb-14">
						<div className="sticky top-[calc(var(--ef-topbar-h)+34px)] z-20 w-fit max-w-full self-center overflow-hidden rounded-card bg-surface-raised shadow-[var(--ef-shadow-raised),inset_0_0_0_1px_var(--ef-line)]">
							{editor ? (
								<>
									<EditorToolbar editor={editor} />
									<BlockControls editor={editor} palette={null} />
									{refused ? (
										<div className="px-3 py-2">
											<ProblemText data-table-refused="">{TABLE_REFUSED}</ProblemText>
										</div>
									) : null}
								</>
							) : (
								<div className="h-12" />
							)}
						</div>
						<InlineAlert className="w-full max-w-[816px] self-center">{errors.body}</InlineAlert>
						<div className="ef-sheet ef-native">
							<div className="ef-paper" ref={moved ? settleMoved : undefined}>
								<div className="mb-4">
									<Field label="Title" className="[&>label]:sr-only" error={errors.title}>
										<Input
											placeholder="New document"
											boxClassName="bg-transparent px-0 shadow-none"
											className="font-display text-[34px] font-medium text-ink-fixed max-sm:text-title-lg"
											ref={doc && !moved?.titleFocused ? undefined : focusOnMount}
											value={title}
											maxLength={200}
											onChange={(event) => {
												actions.typeTitle(event.target.value);
												if (editor && actions.unsaved(editor)) armLeaveHold();
											}}
										/>
									</Field>
								</div>
								<EditorContent editor={editor} />
							</div>
						</div>
					</div>
				</OwnDocument>
			</div>
			<LeaveDialog onSave={save} />
			<ConfirmDialog
				open={archiveOpen}
				onOpenChange={setArchiveOpen}
				tone="danger"
				title="Archive this document?"
				description={
					<>
						<strong>{saved.title}</strong> It leaves the list of documents and stops counting as core values. Every
						saved version stays stored.{changed ? " Edits you have not saved are discarded." : null}
					</>
				}
				confirmLabel="Archive document"
				onConfirm={archive}
			/>
		</EditorContext.Provider>
	);
}
