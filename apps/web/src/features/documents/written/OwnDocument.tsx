"use client";

import { Clock01Icon, Download01Icon, Edit02Icon, File02Icon, ViewIcon } from "@hugeicons/core-free-icons";
import { lost } from "@everyfield/contracts/common";
import {
	Button,
	InlineAlert,
	Dialog,
	DialogContent,
	DialogBody,
	DialogHeader,
	Menu,
	MenuTrigger,
	MenuContent,
	MenuItem,
	Skeleton,
	StatePanel,
} from "@everyfield/ui/controls";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import { createRead, useRead } from "../../../components/read.tsx";
import { loadProblem } from "../../../components/read-failed.ts";
import { ChurchPdf } from "../church/ChurchPdf.tsx";
import { loadVersion, loadVersions } from "../fetch.ts";
import { FORMAT_LABEL } from "../model.ts";
import { VersionList } from "../VersionList.tsx";
import { NativeProse } from "./NativeProse.tsx";
import { downloadOwnFile, ownFileHref, type OwnFormat } from "./own-file.ts";

export type OwnView = "text" | "preview" | "history";

const LETTER = { width: 612, height: 792 };
const FORMATS = ["pdf", "docx"] as const;

export function OwnDocument({
	sidebar,
	heading,
	saved,
	canEdit,
	unsaved,
	view,
	onView,
	children,
}: {
	sidebar: ReactNode;
	heading: ReactNode;
	saved: { id: string; title: string; revision: string } | null;
	canEdit: boolean;
	unsaved: boolean;
	view: OwnView;
	onView: (view: OwnView) => void;
	children: ReactNode;
}) {
	const shown = saved ? view : "text";
	return (
		<div className="grid items-start gap-5 lg:mt-[50px] lg:grid-cols-[340px_minmax(0,1fr)]">
			<div className="col-span-full flex min-h-9 flex-wrap items-center gap-3">
				{heading}
				{saved ? (
					<>
						<div className="ml-auto flex flex-wrap items-center gap-2">
							<Menu>
								<MenuTrigger asChild>
									<Button
										variant="secondary"
										size="sm"
										icon={shown === "preview" ? ViewIcon : canEdit ? Edit02Icon : File02Icon}
									>
										Document view
									</Button>
								</MenuTrigger>
								<MenuContent align="start">
									<MenuItem icon={Clock01Icon} onSelect={() => onView("history")}>
										Version history
									</MenuItem>
									<MenuItem icon={ViewIcon} onSelect={() => onView("preview")}>
										Preview
									</MenuItem>
									<MenuItem icon={canEdit ? Edit02Icon : File02Icon} onSelect={() => onView("text")}>
										{canEdit ? "Edit" : "Read"}
									</MenuItem>
								</MenuContent>
							</Menu>
							{shown === "history" ? null : <OwnDownloads documentId={saved.id} version={null} />}
						</div>
						{unsaved ? (
							<p role="status" className="text-sm text-text-2 text-pretty">
								Preview, downloads and version history use your last saved version. Your unsaved edits are not in them.
							</p>
						) : null}
					</>
				) : null}
			</div>
			{sidebar}
			<div className="flex min-w-0 flex-col gap-4 max-lg:row-start-2">
				{saved && shown === "preview" ? (
					<section aria-label="Preview" className="w-full max-w-[816px] self-center">
						<ChurchPdf
							key={saved.revision}
							canRetry
							title={saved.title}
							src={ownFileHref(saved.id, "pdf")}
							page={LETTER}
						/>
					</section>
				) : null}
				{saved && shown === "history" ? (
					<Dialog
						open
						onOpenChange={(open) => {
							if (!open) onView("text");
						}}
					>
						<DialogContent
							size="settings"
							className="right-3 left-auto h-[calc(100dvh-24px)] max-w-[1000px] translate-x-0 bg-surface"
						>
							<DialogHeader title="Version history" description={saved.title} />
							<DialogBody className="px-0 pb-0">
								<OwnVersions key={saved.revision} documentId={saved.id} />
							</DialogBody>
						</DialogContent>
					</Dialog>
				) : null}
				<div className={shown !== "preview" ? "flex flex-col gap-3" : "hidden"}>{children}</div>
			</div>
		</div>
	);
}

function OwnDownloads({ documentId, version }: { documentId: string; version: number | null }) {
	const [failed, download, pending] = useActionState(async (_: boolean, format: OwnFormat) => {
		return !(await downloadOwnFile(documentId, format, version));
	}, false);
	return (
		<div className="flex flex-col gap-2">
			<Menu>
				<MenuTrigger asChild>
					<Button variant="secondary" size="sm" icon={Download01Icon} loading={pending}>
						Download
					</Button>
				</MenuTrigger>
				<MenuContent align="end">
					{FORMATS.map((format) => (
						<MenuItem
							key={format}
							icon={Download01Icon}
							disabled={pending}
							aria-label={version === null ? undefined : `Download version ${version} as ${FORMAT_LABEL[format]}`}
							onSelect={() => startTransition(() => download(format))}
						>{`Download ${FORMAT_LABEL[format]}`}</MenuItem>
					))}
				</MenuContent>
			</Menu>
			<InlineAlert>
				{failed && !pending ? "The file did not download. Nothing was changed. Try again." : null}
			</InlineAlert>
		</div>
	);
}

const versionLists = createRead(loadVersions, { failed: () => lost });
const versions = createRead(loadVersion, { failed: () => lost });

function LoadFailed({ title, read, retry }: { title: string; read: { status: string }; retry: () => void }) {
	return (
		<StatePanel
			tone="error"
			title={title}
			headingLevel="h2"
			actions={
				<Button variant="secondary" onClick={retry}>
					Try again
				</Button>
			}
		>
			{loadProblem(read, "This is a loading problem.")} Nothing was changed.
		</StatePanel>
	);
}

function OwnVersions({ documentId }: { documentId: string }) {
	const list = useRead(versionLists, documentId);
	const [chosen, setChosen] = useState<number | null>(null);
	if (!list.value)
		return (
			<div aria-busy="true" className="flex flex-col gap-2">
				<span className="sr-only" role="status">
					Loading the version history
				</span>
				<Skeleton className="h-14 w-full max-w-[300px]" />
				<Skeleton className="h-14 w-full max-w-[300px]" />
			</div>
		);
	if (list.value.status !== "ok")
		return <LoadFailed title="The version history did not load" read={list.value} retry={list.retry} />;
	const { versions: rows, current, truncated } = list.value.value;
	const shown = chosen ?? current;
	return (
		<section aria-label="Version history" className="grid min-h-full lg:h-full lg:grid-cols-[minmax(0,1fr)_300px]">
			<div className="flex flex-col gap-2 lg:order-last lg:sticky lg:top-0 lg:self-stretch lg:border-l lg:border-line lg:bg-surface lg:px-2.5 lg:py-3">
				<VersionList
					heading="Saved versions"
					drawer
					noun="Version"
					rows={rows}
					current={current}
					shown={shown}
					onChoose={setChosen}
					heightClass="max-h-[min(60vh,560px)] max-lg:max-h-[232px]"
				/>
				{truncated ? (
					<p className="text-sm text-text-2 text-pretty">
						Only the newest {rows.length} versions are listed. Older versions are kept but not shown here.
					</p>
				) : null}
			</div>
			<OwnVersion key={shown} documentId={documentId} version={shown} current={shown === current} />
		</section>
	);
}

function OwnVersion({ documentId, version, current }: { documentId: string; version: number; current: boolean }) {
	const read = useRead(versions, documentId, version);
	return (
		<div className="flex min-w-0 flex-col gap-[18px] rounded-card bg-canvas p-3 lg:overflow-y-auto lg:px-6 lg:pt-0 lg:pb-7">
			<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:sticky lg:top-0 lg:z-10 lg:-mx-6 lg:rounded-t-card lg:border-b lg:border-line lg:bg-canvas lg:px-6 lg:py-3 lg:min-h-[86px]">
				<p role="status" className="text-sm text-text-2">
					<span className="font-semibold text-ink tabular-nums">Version {version}</span>
					{current ? ", your current version" : ", read-only"}
				</p>
				<OwnDownloads documentId={documentId} version={version} />
			</div>
			{read.value === undefined ? (
				<div aria-busy="true">
					<Skeleton className="h-[640px] w-full rounded-none" />
				</div>
			) : read.value.status === "ok" ? (
				<>
					{read.value.value.textRevision ? (
						<p className="text-sm text-text-2 text-pretty">
							This version was saved as plain text before the editor, so each line shows as a paragraph.
						</p>
					) : null}
					<NativeProse
						title={read.value.value.title}
						body={read.value.value.body}
						label={`${read.value.value.title}, version ${version}`}
					/>
				</>
			) : (
				<LoadFailed title={`Version ${version} did not load`} read={read.value} retry={read.retry} />
			)}
		</div>
	);
}
