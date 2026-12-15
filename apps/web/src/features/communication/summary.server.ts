import "server-only";
import type { historyQuery } from "@everyfield/contracts/communication";
import type { z } from "zod";
import { communicationWriter as mail, type CommunicationReply } from "@everyfield/domain/communication";
import type { WriteTx } from "@everyfield/domain/access";
import type { Viewer } from "./server.ts";
import type { HistoryItem, HistoryPage } from "./model.ts";
import { historySentAt, rates, type Summary } from "./summary.ts";

export async function historyWithMetrics(
	tx: WriteTx,
	viewer: Viewer,
	query: z.output<typeof historyQuery>,
): Promise<CommunicationReply<HistoryPage>> {
	const actor = viewer.authority;
	const page = await mail.listHistory(tx, actor, query);
	if (page.status !== "ok") return page;
	const { items, asOf } = page.value;
	const visible = items.filter(historySentAt).map((item) => item.id);
	const withCounts = (rows: Record<string, HistoryItem["counts"]>) =>
		items.map((item) => ({ ...item, counts: rows[item.id] }));
	if (query.cursor || query.query || query.state || query.channel || query.personId || query.meetingId) {
		if (!visible.length) return page;
		const result = await mail.readHistoryRows(tx, actor, visible);
		if (result.status !== "ok") return result;
		return { status: "ok" as const, value: { ...page.value, items: withCounts(result.value) } };
	}
	const metrics = await mail.readHistoryMetrics(tx, actor, asOf, visible);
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
		items: withCounts(rows),
		summary: { ...rates(metrics.value), messages, sent, bounced, audience, missing, follow },
	};
	return { status: "ok" as const, value };
}
