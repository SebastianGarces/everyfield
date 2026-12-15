"use client";

import { Notification01Icon, NotificationOff01Icon, Settings02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	buttonVariants,
	Card,
	CardTitle,
	InlineAlert,
	IntentLink,
	PageHeader,
	SegmentedControl,
	Select,
} from "@everyfield/ui/controls";
import { EmailPause } from "../communication/OwnEmail.tsx";
import { StatusBadge, LoadableView } from "@everyfield/ui/display";
import { Icon } from "@everyfield/ui/foundations";
import { useAddress, writeAddress } from "../../components/location.ts";
import { useAreas, useClock, useFeed } from "./feed.tsx";
import {
	CATEGORIES,
	categoryLabel,
	groupByDay,
	timeLabel,
	parseQuery,
	querySearch,
	type Category,
	type FeedPage,
	type FeedQuery,
} from "./model.ts";
import { ItemsSkeleton, NotificationItem } from "./parts.tsx";
import { READ_FAILED } from "../../components/read-failed.ts";

const ANY = "any";

export function NotificationsScreen({ initial, initiallyFiltered }: { initial: FeedPage; initiallyFiltered: boolean }) {
	const query = parseQuery(useAddress().params);
	const feed = useFeed(query, initial, initiallyFiltered);
	const clock = useClock();

	const go = (next: FeedQuery) => {
		writeAddress(`/notifications${querySearch(next)}`, { replace: true });
		void feed.load(next);
	};
	const categorySelect = (
		<Select
			aria-label="Category"
			value={query.category ?? ANY}
			onValueChange={(v) => go({ ...query, category: v === ANY ? null : (v as Category) })}
			options={[
				{ value: ANY, label: "All categories" },
				...CATEGORIES.map((c) => ({ value: c, label: categoryLabel(c) })),
			]}
		/>
	);
	const ready = feed.state.status === "ready" ? feed.state.data : null;
	const areas = useAreas(ready?.areaSource ?? initial.at);
	const openShown = ready?.items.filter((i) => !i.read).length ?? 0;
	const markLabel = query.category ? "Mark shown as read" : "Mark all read";
	const canMark = query.category ? openShown > 0 : (ready?.unread ?? 0) > 0 || openShown > 0;

	return (
		<>
			<PageHeader
				size="xl"
				title="Notifications"
				subtitle="Reminders and updates for you. Change what you get in settings."
				actions={
					<>
						<IntentLink href="/settings/notifications" className={buttonVariants({ variant: "secondary" })}>
							<Icon icon={Settings02Icon} size={18} />
							Preferences
						</IntentLink>
						<Button variant="primary" icon={Tick02Icon} disabled={!canMark || feed.refreshing} onClick={feed.markAll}>
							{markLabel}
						</Button>
					</>
				}
			/>
			<div className="grid items-start gap-5 app-lg:grid-cols-[minmax(0,1fr)_300px]">
				<Card className="px-[18px] py-5">
					<div className="flex flex-wrap items-center gap-3 px-2 pb-1.5">
						<SegmentedControl
							label="Show"
							value={query.unread ? "unread" : "all"}
							onValueChange={(v) => go({ ...query, unread: v === "unread" })}
							options={[
								{ value: "all", label: "All" },
								{ value: "unread", label: "Unread", ...(ready ? { count: ready.unread } : {}) },
							]}
						/>
						{clock && ready ? (
							<span className="ml-auto text-sm text-text-3">
								Updated {timeLabel(new Date(ready.at).toISOString(), clock).replace("Just now", "just now")}
							</span>
						) : null}
					</div>
					<div className="pt-2 app-lg:hidden">{categorySelect}</div>
					<LoadableView
						state={feed.state}
						isEmpty={(d) => d.items.length === 0}
						loadingLabel="Loading notifications"
						skeleton={<ItemsSkeleton rows={5} />}
						empty={
							query.unread
								? {
										icon: Tick02Icon,
										title: "You are all caught up",
										text: query.category
											? `No unread ${categoryLabel(query.category).toLowerCase()}.`
											: "Nothing unread. New reminders and updates will show up here.",
										action: (
											<Button variant="secondary" size="sm" onClick={() => go({ ...query, unread: false })}>
												Show all
											</Button>
										),
									}
								: query.category
									? {
											icon: NotificationOff01Icon,
											title: `No ${categoryLabel(query.category).toLowerCase()} yet`,
											action: (
												<Button variant="secondary" size="sm" onClick={() => go({ ...query, category: null })}>
													Show all categories
												</Button>
											),
										}
									: {
											icon: Notification01Icon,
											title: "No notifications yet",
											text: "Task reminders, meeting updates and digests for you will show up here.",
										}
						}
					>
						{(data) => (
							<div
								aria-busy={feed.refreshing || undefined}
								className="transition-opacity duration-150 aria-busy:opacity-60"
							>
								{clock ? (
									groupByDay(data.items, clock).map((g) => (
										<section key={g.label} aria-labelledby={`day-${g.label}`}>
											<h2
												id={`day-${g.label}`}
												className="px-1 pt-[18px] pb-2 font-sans text-sm font-semibold tracking-normal text-text-2"
											>
												{g.label}
											</h2>
											<ul>
												{g.items.map((item) => (
													<NotificationItem key={item.id} item={item} clock={clock} onRead={feed.markOne} />
												))}
											</ul>
										</section>
									))
								) : (
									<ul aria-label="Notifications">
										{data.items.map((item) => (
											<NotificationItem key={item.id} item={item} clock={null} onRead={feed.markOne} />
										))}
									</ul>
								)}
								{data.nextCursor || data.more === "lost" || data.more === "failed" ? (
									<div className="flex flex-col items-center gap-2 pt-3">
										<InlineAlert tone="neutral">
											{data.more === "failed"
												? READ_FAILED
												: data.more === "lost"
													? "Older notifications did not load. Nothing was changed."
													: null}
										</InlineAlert>
										<Button
											variant="ghost"
											size="sm"
											disabled={feed.refreshing}
											loading={data.more === "loading"}
											onClick={feed.more}
										>
											{data.more === "lost" || data.more === "failed" ? "Try again" : "Load older"}
										</Button>
									</div>
								) : null}
							</div>
						)}
					</LoadableView>
				</Card>
				<aside className="flex min-w-0 flex-col gap-5">
					<Card size="sm" className={areas.counts?.size === 0 ? "max-app-lg:hidden" : undefined}>
						<CardTitle size="sm">By area</CardTitle>
						{areas.counts?.size ? (
							<dl className="mt-3">
								{Array.from(areas.counts, ([area, count]) => (
									<div
										key={area}
										className="flex items-center justify-between gap-3 border-t border-line py-3.5 first:border-t-0"
									>
										<dt className="text-text-2">{area}</dt>
										<dd>
											{count ? (
												<StatusBadge size="sm" status={area === "Tasks" ? "risk" : "measured"}>
													{count}
													<span className="sr-only"> unread</span>
												</StatusBadge>
											) : (
												<span className="text-sm text-text-3">All read</span>
											)}
										</dd>
									</div>
								))}
							</dl>
						) : areas.counts === null ? (
							<Button variant="ghost" onClick={areas.retry}>
								Try again
							</Button>
						) : null}
						<div className="mt-3 max-app-lg:hidden">{categorySelect}</div>
					</Card>
					<EmailPause />
				</aside>
			</div>
		</>
	);
}
