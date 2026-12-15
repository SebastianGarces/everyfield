import { churchDay } from "@everyfield/contracts/common";
import type { Item } from "./ActivityCard.tsx";
import { describe } from "./activity.ts";
import type { PersonRecords } from "./assessments/model.ts";
import type { CorrectedRecord } from "./assessments/RecordsSection.tsx";
import { STAGE_LABEL } from "./model.ts";

export function activityTitle(item: Item) {
	return item.kind === "note_removed" ? "Note deleted" : describe(item, "").title;
}

export function milestones(
	items: readonly Item[],
	records: PersonRecords | null,
	changes: readonly CorrectedRecord[],
	zone: string,
) {
	const rows = new Map<string, { id: string; day: string; title: string }>();
	for (const item of items) {
		const id =
			(item.kind === "activity" &&
				(item.action === "interview_recorded" || item.action === "commitment_recorded") &&
				item.recordId) ||
			item.id;
		rows.set(id, {
			id,
			day: churchDay(item.occurredAt, zone),
			title: item.kind === "stage_changed" ? STAGE_LABEL[item.to] : activityTitle(item),
		});
	}
	const entries: CorrectedRecord[] = [
		...(records?.interviews?.items ?? []).map((record) => ({ type: "interview" as const, record })),
		...(records?.commitments?.items ?? []).map((record) => ({ type: "commitment" as const, record })),
		...changes,
	];
	for (const entry of entries) {
		if (entry.type === "assessment") continue;
		const { id, occurredOn } = entry.record;
		if (entry.type === "commitment" && entry.record.voidedAt) rows.delete(id);
		else rows.set(id, { id, day: occurredOn, title: entry.type === "interview" ? "Interview" : "Commitment" });
	}
	return [...rows.values()]
		.sort((a, b) => b.day.localeCompare(a.day))
		.slice(0, 5)
		.reverse();
}
