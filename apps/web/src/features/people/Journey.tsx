import {
	Button,
	Card,
	CardTitle,
	InsightCard,
	InsightTop,
	InsightPill,
	InsightTitle,
	InsightText,
	InsightFooter,
} from "@everyfield/ui/controls";
import { EvryBot } from "@everyfield/ui/foundations";
import { useChurchZone } from "../../components/church-zone.ts";
import { useEvryOpener } from "../../components/evry-opener.ts";
import type { Outcome } from "../../components/save/model.ts";
import type { Activities } from "./ActivityCard.tsx";
import type { PersonRecords } from "./assessments/model.ts";
import type { CorrectedRecord, PlantPerson } from "./assessments/RecordsSection.tsx";
import { LocalDay, When } from "./parts.tsx";
import { milestones } from "./milestones.ts";
import { STAGE_LABEL } from "./model.ts";
import { describe } from "./activity.ts";

export function Journey({
	history,
	records,
	corrected,
}: {
	history: Outcome<Activities>;
	records: PersonRecords | null;
	corrected: readonly CorrectedRecord[];
}) {
	const rows = milestones(history.status === "ok" ? history.value.items : [], records, corrected, useChurchZone());
	return (
		<Card className="app-lg:min-h-56">
			<CardTitle>Journey</CardTitle>
			{rows.length ? (
				<ol className="mt-11 grid grid-cols-5 gap-y-5 max-app-md:grid-cols-3 max-app-sm:grid-cols-2">
					{rows.map((row) => (
						<li key={row.id} className="group relative flex flex-col items-start gap-2 pr-3 text-sm text-text-2">
							<span aria-hidden="true" className="absolute inset-x-0 top-1.5 h-0.5 bg-line group-last:hidden" />
							<span
								aria-hidden="true"
								className="relative mb-1.5 size-3.5 rounded-full bg-green-500 ring-4 ring-surface group-last:bg-ink group-last:outline-1 group-last:outline-offset-4 group-last:outline-green-500"
							/>
							<LocalDay day={row.day} />
							<span className="text-md font-medium text-ink">{row.title}</span>
						</li>
					))}
				</ol>
			) : history.status === "ok" ? (
				<p className="mt-4 text-text-2">No activity yet.</p>
			) : null}
		</Card>
	);
}

export function PersonInsight({ history, person }: { history: Outcome<Activities>; person: PlantPerson }) {
	const open = useEvryOpener();
	const latest = history.status === "ok" ? history.value.items[0] : null;
	return (
		<InsightCard data-finish="soft" size="sm" className="min-h-[249px]">
			<InsightTop>
				<InsightPill>
					<EvryBot size="xs" />
					Evry summary
				</InsightPill>
			</InsightTop>
			<InsightTitle size="sm" className="mt-4">
				{person.displayName} · {STAGE_LABEL[person.stage]}
			</InsightTitle>
			<InsightText>
				{latest ? (
					<>
						{latest.kind === "note_removed" ? "Note deleted" : describe(latest, "").title} ·{" "}
						<When at={latest.occurredAt} />
					</>
				) : (
					<>
						Added <When at={person.createdAt} />
					</>
				)}
			</InsightText>
			{open ? (
				<InsightFooter>
					<Button size="sm" variant="glass" onClick={open}>
						Ask Evry
					</Button>
				</InsightFooter>
			) : null}
		</InsightCard>
	);
}
