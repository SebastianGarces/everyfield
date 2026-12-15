import { readsFrom, type ReadFailure } from "../../components/get-reads.ts";
import type { Feed, FeedPage, FeedQuery, Outcome, UnreadCount } from "./model.ts";
import type { GET } from "./read.ts";

const get = readsFrom<typeof GET>("/notifications/read");

export const readUnreadCount = (account: string): Promise<Outcome<UnreadCount> | ReadFailure> =>
	get("count", { account });
export const readFirstPage = (query: FeedQuery): Promise<Outcome<FeedPage> | ReadFailure> => get("page", query);
export const readMore = (query: FeedQuery, cursor: string): Promise<Outcome<Feed> | ReadFailure> =>
	get("more", { ...query, cursor });
export const readRevision = (): Promise<Outcome<{ revision: string }> | ReadFailure> => get("revision");

export async function readAreaItems(initial: Feed | null) {
	const all = { category: null, unread: false };
	const first = initial ? null : await readFirstPage(all);
	if (first && first.status !== "ok") return null;
	let page = first?.value.feed ?? initial;
	if (!page) return null;
	const rows = new Map(page.items.map((item) => [item.id, item]));
	while (page.nextCursor) {
		const more = await readMore(all, page.nextCursor);
		if (more.status !== "ok") return null;
		page = more.value;
		for (const item of page.items) rows.set(item.id, item);
	}
	return [...rows.values()];
}
