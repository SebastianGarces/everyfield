import type {
	IntelligenceGroup,
	IntelligenceView,
	PlantDirectoryRow,
	SectionKey,
} from "@everyfield/contracts/oversight";
import { PHASE_NAME } from "@everyfield/contracts/phases";
export type Report = IntelligenceView & {
	month: string;
	plants: (Pick<PlantDirectoryRow, "plantId" | "phase" | "path"> & { sections: SectionKey[] })[];
};

export function totals(group: IntelligenceGroup, report: Pick<Report, "month" | "plants">) {
	const ids = new Set(group.rows.map((r) => r.plantId));
	const plants = report.plants.filter((p) => ids.has(p.plantId));
	const phases = PHASE_NAME.map((name, i) => ({ name, count: plants.filter((p) => p.phase === i).length }));
	const months = Array.from({ length: 12 }, (_, i) => {
		const date = new Date(report.month + "-01T00:00:00Z");
		date.setUTCMonth(date.getUTCMonth() + i);
		const month = date.toISOString().slice(0, 7);
		return {
			month,
			label: date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
			count: plants.filter((p) => p.path.kind === "launch_sunday" && p.path.date?.startsWith(month)).length,
		};
	});
	return {
		phases,
		months,
		shared: group.rows.filter((r) => r.status === "shared").length,
		coverage: (key: SectionKey) => plants.filter((p) => p.sections.includes(key)).length,
	};
}
