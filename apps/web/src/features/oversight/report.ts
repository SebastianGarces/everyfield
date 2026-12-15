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
	const first = Number(report.month.slice(5)) - 1;
	const year = Number(report.month.slice(0, 4));
	const months = Array.from({ length: 12 }, (_, i) => {
		const index = first + i;
		const month = String(year + Math.floor(index / 12)) + "-" + String((index % 12) + 1).padStart(2, "0");
		return {
			month,
			label: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index % 12],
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
