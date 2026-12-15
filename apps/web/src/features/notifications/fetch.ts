import { createRead } from "../../components/read.tsx";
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

const all = { category: null, unread: false };

export function createAreaReader() {
	const history = createRead(readAreaItems, { failed: () => null, keep: Boolean, limit: 1, fresh: Infinity });
	return async (source: FeedPage | number) => {
		if (typeof source === "number") {
			const first = await readFirstPage(all);
			if (first.status !== "ok") return null;
			source = first.value;
		}
		const { feed, revision, unread } = source;
		return history.get({ feed, revision, unread });
	};
}

async function readAreaItems({ feed }: Omit<FeedPage, "at">) {
	let page = feed;
	const rows = new Map(page.items.map((item) => [item.id, item]));
	while (page.nextCursor) {
		const more = await readMore(all, page.nextCursor);
		if (more.status !== "ok") return null;
		page = more.value;
		for (const item of page.items) rows.set(item.id, item);
	}
	return [...rows.values()];
}
