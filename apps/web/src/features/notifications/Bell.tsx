"use client";

import { Notification01Icon } from "@hugeicons/core-free-icons";
import {
	Button,
	buttonVariants,
	EmptyState,
	IntentLink,
	Popover,
	PopoverAnchor,
	PopoverContent,
	StatePanel,
} from "@everyfield/ui/controls";
import { useRef, useState, type MouseEvent, type RefObject } from "react";
import { useClock, useCountRefresh, useFeed } from "./feed.tsx";
import { ItemsSkeleton, NotificationItem } from "./parts.tsx";

const ALL = { unread: false, category: null } as const;
const SHOWN = 6;

export function useNotificationBell() {
	const [open, setOpen] = useState(false);
	const anchor = useRef<HTMLElement | null>(null);
	const feed = useFeed(ALL, null);
	const clock = useClock();
	const refreshCount = useCountRefresh();

	const show = (event?: MouseEvent<HTMLElement>) => {
		if (event) anchor.current = event.currentTarget;
		setOpen(true);
		void feed.load(ALL);
	};

	const element = (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverAnchor virtualRef={anchor as RefObject<HTMLElement>} />
			<PopoverContent
				label="Notifications"
				align="end"
				sideOffset={10}
				alignOffset={-8}
				className="flex w-[360px] flex-col"
				onCloseAutoFocus={(e) => {
					e.preventDefault();
					anchor.current?.focus();
				}}
			>
				<div className="flex items-center justify-between gap-3 px-2.5 pt-2.5 pb-2">
					<h2 className="font-sans text-md font-semibold text-ink">Notifications</h2>
					<Button
						variant="ghost"
						size="sm"
						disabled={feed.state.status !== "ready" || !feed.state.data.unread}
						onClick={feed.markAll}
					>
						Mark all read
					</Button>
				</div>
				<div className="max-h-[min(440px,calc(100dvh-180px))] overflow-y-auto">
					{feed.state.status === "loading" ? (
						<div aria-busy="true">
							<span className="sr-only" role="status">
								Loading notifications
							</span>
							<ItemsSkeleton rows={3} />
						</div>
					) : feed.state.status === "error" ? (
						<StatePanel
							tone="error"
							title="Notifications did not load"
							icon={feed.state.icon}
							headingLevel="h3"
							actions={
								<Button variant="secondary" size="sm" onClick={feed.state.onRetry}>
									Try again
								</Button>
							}
						>
							{feed.state.text ?? "Nothing was changed. Try again in a moment."}
						</StatePanel>
					) : feed.state.data.items.length === 0 ? (
						<EmptyState icon={Notification01Icon} title="No notifications yet">
							Reminders and updates for you will show up here.
						</EmptyState>
					) : (
						<ul aria-label="Latest notifications">
							{feed.state.data.items.slice(0, SHOWN).map((item) => (
								<NotificationItem
									key={item.id}
									item={item}
									clock={clock}
									onRead={feed.markOne}
									onOpen={() => setOpen(false)}
									compact
								/>
							))}
						</ul>
					)}
				</div>
				<IntentLink
					href="/notifications"
					onClick={() => {
						setOpen(false);
						if (feed.state.status === "error") refreshCount();
					}}
					className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-1.5 w-full" })}
				>
					See all notifications
				</IntentLink>
			</PopoverContent>
		</Popover>
	);
	return { unread: feed.count ?? 0, open: show, expanded: open, refresh: refreshCount, element };
}
