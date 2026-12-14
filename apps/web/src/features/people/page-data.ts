import "server-only";
import type { Database, Transaction } from "@everyfield/db/client";
import { listPeopleRequest, type PeopleContext } from "@everyfield/contracts/people";

import {
	listDuplicatePairs,
	readDirectory,
	peopleReader,
	readPersonPage as readPersonPageData,
	type PersonPageParts,
} from "@everyfield/domain/people";

import { isFiltered, listRequest, pageCount, pairsToReview, type PeopleQuery } from "./model.ts";
import type { WriteTx } from "@everyfield/domain/access";

export type PeopleData =
	Extract<Awaited<ReturnType<typeof readDirectory>>, { status: "ok" }>["value"] | { kind: "failed" };
export type PeopleView = { query: PeopleQuery; data: PeopleData; workspaceEmpty: boolean; review: string | null };

export async function readPeoplePage(
	tx: WriteTx,
	ctx: PeopleContext,
	query: PeopleQuery,
	{ pairs = false } = {},
): Promise<PeopleView> {
	const review = pairs ? await readReview(tx, ctx) : null;
	const result = await readDirectory(tx, ctx, listPeopleRequest.parse(listRequest(query)));
	if (result.status !== "ok") return { review, query, data: { kind: "failed" }, workspaceEmpty: false };
	const data = result.value;
	if (data.kind === "list") query = { ...query, page: Math.min(query.page, pageCount(data.page.total ?? 0)) };
	return {
		review,
		query,
		data,
		workspaceEmpty: !isFiltered(query) && Object.values(data.summary.stages).every((n) => !n),
	};
}

async function readReview(tx: WriteTx, ctx: PeopleContext) {
	const r = await listDuplicatePairs(tx, ctx);
	return pairsToReview(r.status === "ok" ? r.value : null);
}

export async function readPersonPage(
	db: Database | Transaction,
	ctx: PeopleContext,
	personId: Parameters<typeof peopleReader.getPerson>[2]["personId"],
	parts?: PersonPageParts,
) {
	return readPersonPageData(db, ctx, { personId }, 50, parts);
}
