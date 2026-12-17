import type { Assessment, CitationView } from "@everyfield/contracts/intelligence";

export const visionInterval = "vision.daysSince";

export function citesVisionInterval(focus: Assessment["focus"]) {
	return focus.citations.some(({ kind, key }) => kind === "fact" && key === visionInterval);
}

export function focusDays(view: CitationView | undefined) {
	if (view?.status !== "verified" || view.kind !== "fact" || view.key !== visionInterval) return null;
	const days = view.value;
	return typeof days === "number" && Number.isSafeInteger(days) && days >= 0 ? { days, label: view.label } : null;
}
