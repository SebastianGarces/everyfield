import type { HistoryItem } from "./model.ts";

export function historySentAt(item: Pick<HistoryItem, "countsAsSent" | "sentAt">) {
	return item.countsAsSent ? item.sentAt : null;
}

export function rate(n: number, d: number) {
	return d ? (100 * n) / d : null;
}

export function rates(counts: {
	delivered: number;
	reachable: number;
	opened: number;
	previousOpened: number;
	previousDelivered: number;
}) {
	const open = rate(counts.opened, counts.delivered);
	const prior = rate(counts.previousOpened, counts.previousDelivered);
	return {
		delivery: rate(counts.delivered, counts.reachable),
		open,
		delta: open === null || prior === null ? null : Math.round(open - prior),
	};
}

export type Summary = ReturnType<typeof rates> & {
	messages: number;
	sent: number;
	bounced: number;
	audience: number;
	missing: number | null;
	follow: { id: string; subject: string | null; sentAt: string; unopened: number } | null;
};
