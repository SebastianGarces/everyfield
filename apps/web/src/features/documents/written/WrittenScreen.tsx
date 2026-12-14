"use client";

import { WrittenSidebar } from "../native.tsx";
import { PageHeader, Skeleton } from "@everyfield/ui/controls";
import { Tag } from "@everyfield/ui/display";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { WrittenView } from "../model.ts";
import { NativeProse } from "./NativeProse.tsx";
import { OwnDocument, type OwnView } from "./OwnDocument.tsx";
import { CopiedNote, SECTION } from "./notes.tsx";

const NativeEditor = dynamic(() => import("./NativeEditor.tsx"), {
	ssr: false,
	loading: () => (
		<div aria-busy="true" className="col-span-full flex flex-col gap-4">
			<span className="sr-only" role="status">
				Loading the editor
			</span>
			<Skeleton className="h-14 w-72" />
			<Skeleton className="mx-auto h-12 w-full max-w-[816px]" />
			<Skeleton className="mx-auto h-[640px] w-full max-w-[816px] rounded-none" />
		</div>
	),
});

export function WrittenScreen({
	doc,
	scope,
	canEdit,
	canCreate,
	canStore,
}: {
	doc: WrittenView | null;
	scope: "church" | "account";
	canEdit: boolean;
	canCreate: boolean;
	canStore: boolean;
}) {
	const [view, setView] = useState<OwnView>("text");
	return (
		<>
			<PageHeader breadcrumb={[{ label: "Documents", href: "/documents" }]} title={SECTION[scope]} />
			<div className="grid items-start gap-5 lg:mt-[50px] lg:grid-cols-[340px_minmax(0,1fr)]">
				{canEdit && !doc?.archived ? (
					<NativeEditor key={doc?.id} doc={doc} scope={scope} canCreate={canCreate} canStore={canStore} />
				) : doc ? (
					<>
						<WrittenSidebar scope={scope} saved={doc} canCreate={canCreate} />
						<div className="flex min-w-0 flex-col gap-4 max-lg:row-start-1">
							<OwnDocument
								heading={<h2 className="font-title text-title-md text-ink wrap-anywhere">{doc.title}</h2>}
								saved={scope === "account" ? { id: doc.id, title: doc.title, revision: doc.revision } : null}
								canEdit={false}
								unsaved={false}
								view={view}
								onView={setView}
							>
								<div className="flex w-full max-w-[816px] flex-col gap-2 self-center">
									{doc.kind === "core_values" || doc.archived ? (
										<div className="flex flex-wrap gap-1.5">
											{doc.kind === "core_values" ? <Tag tone="green">Core values</Tag> : null}
											{doc.archived ? <Tag>Archived</Tag> : null}
										</div>
									) : null}
									{doc.copied ? <CopiedNote /> : null}
									<p className="text-sm text-text-2">
										{doc.archived
											? "This document is archived. Its text stays here to read."
											: "You can read this document. Only an Owner or an Admin can change it."}
									</p>
								</div>
								<NativeProse body={doc.body} label={doc.title} />
							</OwnDocument>
						</div>
					</>
				) : null}
			</div>
		</>
	);
}
