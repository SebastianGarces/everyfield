import "./thumbnail.css";
import { cn } from "@everyfield/ui/foundations";
import type { Template } from "./model.ts";

function Rules({ sheet = false, grid = false }: { sheet?: boolean; grid?: boolean }) {
	const ruled = sheet || grid;
	return (
		<span className={cn("ef-template-lines", sheet && "ef-template-columns", grid && "ef-template-grid")}>
			<svg className="absolute inset-0 size-full" stroke="currentColor">
				{Array.from({ length: 12 }, (_, index) => {
					const y = ruled ? index * 8 + 0.5 : index * 7 + 1.5;
					return <line key={y} x2="100%" y1={y} y2={y} strokeWidth={ruled ? 1 : 3} />;
				})}
				{grid ? [0, 14, 28, 42, 56, 70].map((x) => <line key={x} x1={x + 0.5} x2={x + 0.5} y2="100%" />) : null}
			</svg>
		</span>
	);
}

export function Thumbnail({ template }: { template: Template }) {
	const card = template.id === "response-card" || template.id === "commitment-card";
	const sheet = template.id === "guest-sign-in-sheet";
	const paper = "ef-template-paper flex flex-col gap-1 bg-white px-2 py-[9px]";
	return (
		<span
			aria-hidden="true"
			className="relative grid h-[150px] place-items-center overflow-hidden rounded-card bg-surface-2"
		>
			{card ? (
				<span
					className={cn(paper, "absolute h-[66px] w-[104px] [transform:rotate(5deg)_translate(24px,18px)] opacity-90")}
				>
					<span className="h-[5px]" />
					<span className="h-[3px]" />
					<Rules />
				</span>
			) : null}
			<span
				className={cn(
					paper,
					card
						? "w-[104px] aspect-[5/3.2] [transform:rotate(-3deg)_translateY(4px)]"
						: "w-[92px] aspect-[8.5/11] [transform:rotate(-2deg)_translateY(10px)]",
				)}
			>
				<span
					className={cn(
						"h-[5px] w-3/5",
						template.category === "commitment"
							? "bg-green-700"
							: sheet || card
								? "bg-magenta-600"
								: template.formats.includes("xlsx")
									? "bg-amber-600"
									: "bg-blue-600",
					)}
				/>
				<span className="ef-template-rule h-[3px]" />
				<span className="ef-template-rule h-[3px] w-[70%]" />
				<Rules sheet={sheet} grid={template.formats.includes("xlsx")} />
			</span>
		</span>
	);
}
