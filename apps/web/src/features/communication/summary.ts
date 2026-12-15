import type { DeliveryTotals, HistoryItem } from "./model.ts";
type Counts = Pick<DeliveryTotals, "sent" | "opened" | "delivered" | "reachable" | "bounced">;
type Send = Pick<HistoryItem, "sentAt" | "countsAsSent">;
const windowMs = 30 * 24 * 60 * 60 * 1000;
export function period(item: Send, now: number) {
	if (!item.sentAt || !item.countsAsSent) return null;
	const age = now - Date.parse(item.sentAt);
	if (!(age >= 0)) return null;
	return age <= windowMs ? "current" : age <= 2 * windowMs ? "prior" : null;
}
export function rate(n: number, d: number) {
	return d ? (100 * n) / d : null;
}
export function aggregate(sends: { item: Send; counts: Counts; people: (string | null)[] }[], now: number) {
	const people = new Set<string>();
	let messages = 0,
		sent = 0,
		reachable = 0,
		delivered = 0,
		opened = 0,
		bounced = 0,
		previousOpened = 0,
		previousDelivered = 0;
	for (const { item, counts, people: ids } of sends) {
		switch (period(item, now)) {
			case "prior":
				previousOpened += counts.opened;
				previousDelivered += counts.delivered;
				break;
			case "current":
				messages++;
				sent += counts.sent;
				reachable += counts.reachable;
				delivered += counts.delivered;
				opened += counts.opened;
				bounced += counts.bounced;
				for (const id of ids) if (id) people.add(id);
		}
	}
	const open = rate(opened, delivered),
		prior = rate(previousOpened, previousDelivered);
	return {
		messages,
		sent,
		audience: people.size,
		bounced,
		delivery: rate(delivered, reachable),
		open,
		delta: open === null || prior === null ? null : Math.round(open - prior),
	};
}
export type Summary = ReturnType<typeof aggregate> & {
	missing: number | null;
	rows: Record<string, Counts>;
	follow: { id: string; subject: string | null; sentAt: string; unopened: number } | null;
};
