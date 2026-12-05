"use client";

import { Link01Icon, LockKeyIcon, MailRemove01Icon, Unlink01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@everyfield/ui/controls";
import { Icon } from "@everyfield/ui/foundations";
import { useState } from "react";
import { NotAvailable } from "../access/AccessStates";
import { historyReason, subjectOf, UNKNOWN_ACCOUNT } from "./model";
import { formatDay } from "../../components/dates.ts";
import type { History, HistoryItem, NameOf, RelationshipPair, Withdrawn } from "./port";
import { READ_FAILED, thrownRead } from "../../components/read-failed.ts";

export type ReadHistory = (after: string | null) => Promise<{ status: "unavailable" } | History>;

export function otherSide(scope: History["scope"], pair: RelationshipPair, nameOf: NameOf): string {
	const fromOrganization = "organization" in scope && scope.organization.id === pair.organization.id;
	return fromOrganization ? nameOf(subjectOf(pair)) : nameOf(pair.organization);
}

type Entry = { kind: "event"; item: HistoryItem } | { kind: "withdrawn"; item: Withdrawn };

export function HistoryList({
	first,
	withdrawn,
	read,
	nameOf,
	zone,
}: {
	first: History;
	withdrawn: Withdrawn[];
	read: ReadHistory;
	nameOf: NameOf;
	zone: string;
}) {
	const [pages, setPages] = useState<History[]>([first]);
	const [state, setState] = useState<"idle" | "loading" | "lost" | "failed" | "refused">("idle");
	const last = pages.at(-1);
	if (!last) throw new Error("The history has no first page");
	const entries: Entry[] = [
		...pages.flatMap((p) => p.items.map((item) => ({ kind: "event" as const, item }))),
		...withdrawn.map((item) => ({ kind: "withdrawn" as const, item })),
	].sort((a, b) => b.item.occurredAt.localeCompare(a.item.occurredAt));

	if (state === "refused") return <NotAvailable scope="section" />;

	const more = async () => {
		setState("loading");
		try {
			const page = await read(last.next);
			if (page.status === "unavailable") return setState("refused");
			setPages([...pages, page]);
			setState("idle");
		} catch (error) {
			setState(thrownRead(error).status);
		}
	};

	return (
		<div>
			{entries.length === 0 ? (
				<p className="py-4 text-text-2">No connection history yet.</p>
			) : (
				<ol className="flex flex-col">
					{entries.map((entry) =>
						entry.kind === "event" ? (
							<HistoryRow
								key={entry.item.id}
								item={entry.item}
								name={otherSide(first.scope, entry.item.pair, nameOf)}
								nameOf={nameOf}
								zone={zone}
							/>
						) : (
							<WithdrawnRow
								key={entry.item.id}
								item={entry.item}
								scope={first.scope}
								nameOf={nameOf}
								zone={zone}
							/>
						),
					)}
				</ol>
			)}
			<div aria-live="polite" className="empty:sr-only">
				{state === "lost" || state === "failed" ? (
					<p className="mt-3 text-sm text-magenta-600">
						{state === "failed" ? READ_FAILED : "Earlier history did not load. Nothing was changed."}
					</p>
				) : null}
			</div>
			{last.next ? (
				<Button variant="secondary" size="sm" className="mt-3" loading={state === "loading"} onClick={more}>
					{state === "lost" || state === "failed" ? "Try again" : "Show earlier history"}
				</Button>
			) : last.completeness === "partial" ? (
				<p className="mt-3 text-sm text-text-3">History before this was not recorded.</p>
			) : null}
		</div>
	);
}

export function actorName(
	item: Pick<HistoryItem, "actor" | "pair"> & { by: "subject" | "organization" },
	nameOf: NameOf,
) {
	if (item.actor.kind !== "account") return "a deleted account";
	const known = nameOf({ kind: "account", id: item.actor.accountId });
	if (known !== UNKNOWN_ACCOUNT) return known;
	return item.by === "organization" ? nameOf(item.pair.organization) : nameOf(subjectOf(item.pair));
}

function WithdrawnRow({
	item,
	scope,
	nameOf,
	zone,
}: {
	item: Withdrawn;
	scope: History["scope"];
	nameOf: NameOf;
	zone: string;
}) {
	const name = otherSide(scope, item.pair, nameOf);
	const received = "organization" in scope && scope.organization.id === item.pair.organization.id;
	return (
		<li className="flex gap-3.5 border-t border-line py-3.5 first:border-t-0">
			<span
				aria-hidden="true"
				className="grid size-9 flex-none place-items-center rounded-pill bg-surface-2 text-text-2"
			>
				<Icon icon={MailRemove01Icon} size={16} />
			</span>
			<div className="min-w-0 flex-1">
				<p className="font-medium text-ink">
					{received ? `Invitation from ${name} withdrawn` : `Invitation to ${name} withdrawn`}
				</p>
				<p className="text-sm text-text-3">
					<time dateTime={item.occurredAt}>{formatDay(item.occurredAt, zone)}</time> · by{" "}
					{actorName({ ...item, by: "subject" }, nameOf)}
				</p>
			</div>
		</li>
	);
}

function HistoryRow({ item, name, nameOf, zone }: { item: HistoryItem; name: string; nameOf: NameOf; zone: string }) {
	const approved = item.event === "approved";
	const reason = historyReason(item);
	const actor = actorName(item, nameOf);
	const occurred = formatDay(item.occurredAt, zone);
	const recorded = formatDay(item.recordedAt, zone);
	return (
		<li className="flex gap-3.5 border-t border-line py-3.5 first:border-t-0">
			<span
				aria-hidden="true"
				className={
					approved
						? "grid size-9 flex-none place-items-center rounded-pill bg-green-100 text-green-700"
						: "grid size-9 flex-none place-items-center rounded-pill bg-surface-2 text-text-2"
				}
			>
				<Icon icon={approved ? Link01Icon : Unlink01Icon} size={16} />
			</span>
			<div className="min-w-0 flex-1">
				<p className="font-medium text-ink">{approved ? `Connected with ${name}` : `Connection with ${name} ended`}</p>
				<p className="text-sm text-text-3">
					<time dateTime={item.occurredAt}>{occurred}</time> · by {actor}
					{recorded !== occurred ? ` · recorded ${recorded}` : null}
				</p>
				{reason?.kind === "text" ? (
					<p className="mt-1.5 border-l-2 border-line-2 pl-3 text-sm text-text-2 [overflow-wrap:anywhere]">
						{reason.text}
					</p>
				) : reason ? (
					<p className="mt-1.5 flex items-center gap-1.5 text-sm text-text-3">
						<Icon icon={LockKeyIcon} size={16} />
						{reason.text}
					</p>
				) : null}
			</div>
		</li>
	);
}
