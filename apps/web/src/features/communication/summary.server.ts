import "server-only";
import { listPeopleRequest } from "@everyfield/contracts/people";
import { peopleReader, PeopleReadContext } from "@everyfield/domain/people";
import { communicationWriter as mail } from "@everyfield/domain/communication";
import type { WriteTx } from "@everyfield/domain/access";
import type { Viewer } from "./server.ts";
import type { HistoryItem } from "./model.ts";
import { aggregate, period, type Summary } from "./summary.ts";

async function missingEmails(tx: WriteTx, viewer: Viewer) {
	const ctx = new PeopleReadContext(viewer.authority);
	let page = 1,
		missing = 0,
		seen = 0;
	for (;;) {
		const result = await peopleReader.listPeople(
			tx,
			ctx,
			listPeopleRequest.parse({ page, limit: 100, archived: "exclude" }),
		);
		if (result.status !== "ok") return null;
		const { items, next, completeness, total } = result.value;
		seen += items.length;
		for (const person of items)
			if (person.lifecycle.state === "live" && person.email !== undefined && !person.email?.trim()) missing++;
		if (!next) return completeness === "complete" && seen === total ? missing : null;
		page = next;
	}
}
export async function readSummary(tx: WriteTx, viewer: Viewer): Promise<Summary | null> {
	const actor = viewer.authority;
	const items: HistoryItem[] = [];
	let cursor: string | null = null;
	let now: number | undefined;
	do {
		const result = await mail.listHistory(tx, actor, { limit: 100, ...(cursor ? { cursor } : {}) });
		if (result.status !== "ok") return null;
		now ??= Date.parse(result.value.asOf);
		items.push(...result.value.items);
		cursor = result.value.nextCursor;
		if (!cursor && !result.value.complete) return null;
	} while (cursor);
	const rows: Summary["rows"] = {};
	let follow: Summary["follow"] = null;
	const sends = [];
	for (const item of items) {
		if (!item.countsAsSent || !item.sentAt) continue;
		const communicationId = item.id;
		const result = await mail.getDeliveryTotals(tx, actor, { communicationId });
		if (result.status !== "ok") return null;
		const { sent, opened, delivered, reachable, bounced } = result.value;
		const counts = { sent, opened, delivered, reachable, bounced };
		rows[item.id] = counts;
		const people: (string | null)[] = [];
		if (period(item, now) === "current") {
			do {
				const recipients = await mail.listHistoryRecipients(tx, actor, {
					communicationId,
					limit: 100,
					...(cursor ? { cursor } : {}),
				});
				if (recipients.status !== "ok") return null;
				for (const recipient of recipients.value.items) people.push(recipient.personId);
				cursor = recipients.value.nextCursor;
				if (!cursor && !recipients.value.complete) return null;
			} while (cursor);
		}
		sends.push({ item, counts, people });
		if (!follow || Date.parse(item.sentAt) > Date.parse(follow.sentAt)) {
			const candidates = await mail.listResendCandidates(tx, actor, {
				communicationId,
				selection: "delivered_nonopeners",
			});
			if (candidates.status === "ok") {
				const { eligibleIds, excluded } = candidates.value;
				const unopened = eligibleIds.length + excluded.filter((left) => left.reason === "too_soon").length;
				follow = { id: item.id, subject: item.subject, sentAt: item.sentAt, unopened };
			}
		}
	}
	return { ...aggregate(sends, now), rows, follow, missing: await missingEmails(tx, viewer) };
}
