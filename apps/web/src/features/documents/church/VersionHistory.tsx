"use client";

import { useState } from "react";
import { VersionList } from "../VersionList.tsx";
import { ChurchPdf } from "./ChurchPdf.tsx";
import type { RevisionRow } from "./server.ts";

type Props = {
	revisions: RevisionRow[];
	title: string;
	current: string;
	file: (format: string, revision: string) => string;
	page: { width: number; height: number };
};

export function VersionHistory({ revisions, title, current, file, page }: Props) {
	const [chosen, setChosen] = useState<number | null>(null);
	const shown = chosen ?? Number(current);
	const at = String(shown);
	return (
		<section aria-label="Version history" className="grid gap-5 lg:grid-cols-[minmax(240px,300px)_1fr] lg:items-start">
			<div className="flex flex-col gap-2 lg:sticky lg:top-[calc(var(--ef-topbar-h)+28px)]">
				<VersionList
					heading="Saved revisions"
					noun="Revision"
					rows={revisions.map((r) => ({ ...r, detail: `Saved by ${r.savedBy ?? "A former member"}` }))}
					current={Number(current)}
					shown={shown}
					onChoose={setChosen}
					heightClass="max-h-[min(60vh,560px)]"
				/>
			</div>
			<div className="flex min-w-0 flex-col gap-3">
				<p className="text-sm text-text-2">
					<span className="font-semibold text-ink tabular-nums">Revision {at}</span>, read-only
				</p>
				<ChurchPdf key={file("pdf", at)} title={`${title}, revision ${at}`} src={file("pdf", at)} page={page} />
			</div>
		</section>
	);
}
