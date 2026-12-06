import { counted, countWord } from "@everyfield/contracts/common";
import type { CitationView } from "@everyfield/contracts/intelligence";
import { Icon } from "@everyfield/ui/foundations";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { factSourceText, factText } from "./assessment-model.ts";

export function CitationBody({ view }: { view: CitationView }) {
	if (view.status === "unverifiable")
		return (
			<p className="text-sm text-ink-2">
				This evidence no longer matches what the assessment saved, so it isn&apos;t shown.
			</p>
		);
	if (view.status === "unavailable")
		return <p className="text-sm text-ink-2">You can no longer open this passage&apos;s source.</p>;
	if (view.kind === "fact")
		return (
			<>
				<p className="num text-[40px] leading-none text-ink" data-fact-value>
					{factText(view.value)}
				</p>
				<p className="text-sm text-text-2">
					{view.label}. {factSourceText(view.key, view.measuredOn)}
				</p>
				{view.people.shown.length || view.people.hidden ? (
					<div>
						<p className="text-sm font-medium text-ink">People counted</p>
						<ul className="mt-1.5 flex flex-col gap-1 text-sm">
							{view.people.shown.map((p) => (
								<li key={p.personId}>
									<Link href={`/people/${p.personId}`} className="inline-flex items-center gap-1 text-ink underline">
										{p.name}
										<Icon icon={ArrowRight01Icon} size={16} />
									</Link>
								</li>
							))}
						</ul>
						{view.people.hidden ? (
							<p className="mt-1.5 text-xs text-text-3" data-hidden-people={view.people.hidden}>
								{`${counted(view.people.hidden, "more person was", "more people were")} counted who ${countWord(view.people.hidden, "is", "are")} no longer in your records.`}
							</p>
						) : null}
					</div>
				) : null}
			</>
		);
	return (
		<>
			<p className="text-sm font-medium text-ink">
				{view.title}
				{view.section ? ` · ${view.section}` : ""}
			</p>
			<blockquote className="border-l-2 border-line-2 pl-3 text-sm whitespace-pre-line text-ink-2" data-passage>
				{view.text}
			</blockquote>
			<p className="text-xs text-text-3">
				{view.sourceKind === "global" ? "Everyfield methodology" : "Your network's Wiki"} · release{" "}
				{view.version.release}, revision {view.version.revision}
				{view.currentVersion ? "" : " · a newer version has been published since"}
			</p>
			<Link href={`/wiki/${view.slug}`} className="text-sm font-medium text-ink underline">
				Open the article
			</Link>
		</>
	);
}
