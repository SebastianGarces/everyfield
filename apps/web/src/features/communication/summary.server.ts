import "server-only";
import { communicationWriter as mail } from "@everyfield/domain/communication";
import type { WriteTx } from "@everyfield/domain/access";
import type { Viewer } from "./server.ts";
import type { HistoryPage } from "./model.ts";
import { rates, type Summary } from "./summary.ts";

export async function historyWithMetrics(tx: WriteTx, viewer: Viewer, query: unknown) {
	const actor = viewer.authority;
	const page = await mail.listHistory(tx, actor, query);
	if (page.status !== "ok") return page;
	const { items, asOf } = page.value;
	const metrics = await mail.readHistoryMetrics(
		tx,
		actor,
		asOf,
		items.map((item) => item.id),
	);
	if (metrics.status !== "ok") return metrics;
	const { latest, rows, messages, sent, bounced, audience, missing } = metrics.value;
	let follow: Summary["follow"] = null;
	if (latest) {
		const candidates = await mail.listResendCandidates(tx, actor, {
			communicationId: latest.id,
			selection: "delivered_nonopeners",
		});
		if (candidates.status === "ok") {
			const { eligibleIds, excluded } = candidates.value;
			follow = {
				...latest,
				unopened: eligibleIds.length + excluded.filter((left) => left.reason === "too_soon").length,
			};
		}
	}
	const value: HistoryPage = {
		...page.value,
		items: items.map((item) => ({ ...item, counts: rows[item.id] })),
		summary: { ...rates(metrics.value), messages, sent, bounced, audience, missing, follow },
	};
	return { status: "ok" as const, value };
}
