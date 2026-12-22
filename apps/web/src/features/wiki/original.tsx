"use client";

import { PHASE_NAME } from "@everyfield/contracts/phases";
import { ORIGINAL_ARTICLE_LIMIT, organizationBodyFits } from "@everyfield/contracts/wiki";
import { Button, ConfirmDialog, Field, InlineAlert, Input, Select, Textarea, toast } from "@everyfield/ui/controls";
import { useRouter } from "next/navigation";
import { useReducer, useRef, useState, useTransition } from "react";
import { publishOriginalArticle, saveOriginalArticle, type OrgResult } from "./actions.ts";
import { reviewHeading, BlockList, editBlocks, seedBlocks } from "./editor.tsx";
import { afterWrite, editorHasText, editorWriteBody, type OriginalDraft } from "./model.ts";
import { StepsEditor, useStepList, type StepsView } from "./steps-editor.tsx";
import { writeAddress } from "../../components/location.ts";
import "./editor.css";

const NO_TITLE = "Add a title.";
const NO_PHASE = "Pick the phase this article belongs to.";
const NO_BODY = "Write the article before you publish.";
const TOO_LONG = "Shorten the article. It is too long to save.";

const PHASES = PHASE_NAME.map((name, phase) => ({ value: String(phase), label: `Phase ${phase}: ${name}` }));

type Fields = { title: string; phase: string; sectionId: string; excerpt: string };
type Problems = { title?: string; phase?: string; body?: string; form?: string };
type Progress = { articleId: string; revision: string; slug: string | null; status: string; problems: Problems };

function failureCopy(status: Exclude<OrgResult["status"], "ok">): string {
	if (status === "conflict") return "Someone else saved this article. Reload the page, then try again.";
	if (status === "denied") return "This article cannot be edited.";
	if (status === "invalid") return "Check the fields above, then try again.";
	if (status === "review") return "This change needs a review before it can be saved.";
	return "That did not save. Try again.";
}

export function OriginalEditor({
	organizationId,
	organizationName,
	sections,
	draft,
}: {
	organizationId: string;
	organizationName: string;
	sections: { id: string; name: string }[];
	draft: OriginalDraft | null;
}) {
	const [fields, setFields] = useState<Fields>({
		title: draft?.title ?? "",
		phase: draft?.phase == null ? "" : String(draft.phase),
		sectionId: draft?.sectionId ?? sections[0]?.id ?? "",
		excerpt: draft?.excerpt ?? "",
	});
	const [progress, setProgress] = useState<Progress>({
		articleId: draft?.articleId ?? crypto.randomUUID(),
		revision: draft?.revision ?? "0",
		slug: draft?.slug ?? null,
		status: "",
		problems: {},
	});
	const [confirming, setConfirming] = useState(false);
	const [doc, dispatch] = useReducer(editBlocks, { body: draft?.body || null, contentType: "safe_nodes" }, seedBlocks);
	const [saving, startSave] = useTransition();
	const view: StepsView = {
		organizationId,
		organizationName,
		steps: draft?.steps ?? [],
		everyfield: [],
		fresh: false,
		original: true,
	};
	const stepList = useStepList(view);
	const lock = useRef(false);
	const router = useRouter();
	const blocks = doc.rows.map((row) => row.block);
	const body = () => (editorHasText(blocks) ? editorWriteBody(null, "safe_nodes", blocks) : "");
	const set = (change: Partial<Fields>) => setFields((current) => ({ ...current, ...change }));

	function check(kind: "save" | "publish"): Problems {
		const problems: Problems = {};
		if (!fields.title.trim()) problems.title = NO_TITLE;
		if (kind === "publish" && !fields.phase) problems.phase = NO_PHASE;
		if (kind === "publish" && !editorHasText(blocks)) problems.body = NO_BODY;
		if (!organizationBodyFits(body())) problems.form = TOO_LONG;
		return problems;
	}

	function show(problems: Problems) {
		setProgress((current) => ({ ...current, status: "", problems }));
		const first = doc.rows[0]?.key;
		if (problems.body && !problems.title && !problems.phase && first) dispatch({ type: "focus", key: first });
	}

	async function commit(kind: "save" | "publish"): Promise<string | null> {
		if (lock.current) return "Wait for the current save to finish.";
		lock.current = true;
		const command = {
			requestKey: crypto.randomUUID(),
			expectedRevision: progress.revision,
			articleId: progress.articleId,
			organizationId,
			body: body(),
			steps: stepList.steps(),
			article: {
				title: fields.title.trim(),
				phase: fields.phase ? Number(fields.phase) : null,
				sectionId: fields.sectionId,
				excerpt: fields.excerpt.trim(),
			},
		};
		try {
			const result = kind === "publish" ? await publishOriginalArticle(command) : await saveOriginalArticle(command);
			if (result.status !== "ok") return failureCopy(result.status);
			const next = afterWrite(kind, result, progress.slug);
			setProgress((current) => ({
				...current,
				revision: result.revision,
				slug: result.slug ?? current.slug,
				status: kind === "publish" ? "" : "Draft saved.",
				problems: {},
			}));
			if (kind === "publish") toast({ tone: "success", message: "Published." });
			if (next?.kind === "open") router.replace(next.path);
			if (next?.kind === "address") writeAddress(next.path, { replace: true });
			return null;
		} catch {
			return "That did not save. Try again.";
		} finally {
			lock.current = false;
		}
	}

	function save() {
		const problems = check("save");
		if (Object.keys(problems).length) return show(problems);
		if (!stepList.check()) return;
		startSave(async () => {
			const message = await commit("save");
			if (message) setProgress((current) => ({ ...current, status: "", problems: { form: message } }));
		});
	}

	function openPublish() {
		const problems = check("publish");
		if (Object.keys(problems).length) return show(problems);
		if (!stepList.check()) return;
		setProgress((current) => ({ ...current, problems: {} }));
		setConfirming(true);
	}

	const { problems } = progress;
	const locked = saving || confirming;
	return (
		<div data-wiki-editor className="rounded-card bg-surface px-6 py-8 shadow-card max-app-sm:px-4 sm:px-11">
			<form
				className="mx-auto flex max-w-[700px] flex-col gap-8"
				aria-label="New article"
				noValidate
				onSubmit={(event) => event.preventDefault()}
			>
				<fieldset className="flex flex-col gap-5" disabled={locked}>
					<legend className="sr-only">About this article</legend>
					<Field label="Title" error={problems.title}>
						<Input
							value={fields.title}
							maxLength={ORIGINAL_ARTICLE_LIMIT.title}
							onChange={(event) => set({ title: event.target.value })}
						/>
					</Field>
					<Field
						label="Phase"
						hint="Church plants in this phase see this article's suggested tasks in Up next."
						error={problems.phase}
					>
						<Select
							options={PHASES}
							value={fields.phase}
							placeholder="Pick a phase"
							onValueChange={(phase) => set({ phase })}
						/>
					</Field>
					<Field label="Section">
						<Select
							options={sections.map((section) => ({ value: section.id, label: section.name }))}
							value={fields.sectionId}
							onValueChange={(sectionId) => set({ sectionId })}
						/>
					</Field>
					<Field label="Short summary · Shown in Wiki lists" optional>
						<Textarea
							value={fields.excerpt}
							rows={2}
							maxLength={ORIGINAL_ARTICLE_LIMIT.excerpt}
							onChange={(event) => set({ excerpt: event.target.value })}
						/>
					</Field>
				</fieldset>
				<section aria-label="Article" className="flex flex-col gap-8 border-t border-line pt-8">
					<h2 className="font-title text-[22px] tracking-[-0.02em] text-ink">Article</h2>
					<BlockList doc={doc} dispatch={dispatch} locked={locked} error={problems.body} />
				</section>
				<StepsEditor view={view} state={stepList} disabled={locked} />
				<div className="sticky bottom-0 z-[2] -mx-6 -mb-8 flex flex-col gap-3 rounded-b-card border-t border-line bg-surface px-6 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] max-app-sm:-mx-4 max-app-sm:px-4 sm:-mx-11 sm:px-11">
					<InlineAlert>{problems.form ?? null}</InlineAlert>
					<p role="status" className="min-h-6 text-sm text-text-2">
						{progress.status}
					</p>
					<div className="flex flex-wrap gap-3">
						<Button type="button" loading={saving} disabled={locked && !saving} onClick={save}>
							Save draft
						</Button>
						<Button type="button" variant="primary" disabled={locked} onClick={openPublish}>
							Publish
						</Button>
					</div>
				</div>
				<ConfirmDialog
					layout="review"
					open={confirming}
					onOpenChange={setConfirming}
					title="Publish to your church plants?"
					description={`${fields.title} · ${organizationName}`}
					review={
						<>
							<h3 className={reviewHeading}>About this article</h3>
							<dl className="mb-[22px] flex flex-col gap-2 text-ink">
								{[
									["Title", fields.title],
									["Phase", PHASES.find((phase) => phase.value === fields.phase)?.label],
									["Section", sections.find((section) => section.id === fields.sectionId)?.name],
								].map(([label, value]) => (
									<div key={label} className="flex gap-3 rounded-card bg-surface-2 px-3 py-2.5">
										<dt className="w-16 shrink-0 text-text-2">{label}</dt>
										<dd>{value}</dd>
									</div>
								))}
							</dl>
							<h3 className={reviewHeading}>Who sees it</h3>
							<p>
								Church plants connected to {organizationName} that share the Wiki with you will see this article under{" "}
								{organizationName}.
							</p>
						</>
					}
					confirmLabel="Publish"
					onConfirm={async () => {
						const message = await commit("publish");
						if (message) return { refused: message };
					}}
				/>
			</form>
		</div>
	);
}
