import type { SitePath } from "@everyfield/contracts/identity";
export const MY_RESIDENCY_PATH = "/my-residency";
export const readingPath = (id: string): SitePath => `${MY_RESIDENCY_PATH}/reading/${id}`;
export const milestoneAnchor = (id: string) => `milestone-${id}`;
export const milestonePath = (id: string) =>
	`${MY_RESIDENCY_PATH}?milestone=${encodeURIComponent(id)}#${milestoneAnchor(encodeURIComponent(id))}`;
