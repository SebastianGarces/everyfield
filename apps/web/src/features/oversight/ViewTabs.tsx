import { cn } from "@everyfield/ui/foundations";
import Link from "next/link";
import { type OrganizationKind, type OrganizationView, VIEWS } from "./model.ts";

export function ViewTabs({ kind, current }: { kind: OrganizationKind; current: OrganizationView }) {
	const tab = (active: boolean) =>
		cn(
			"inline-flex items-center gap-2 rounded-md px-3.5 py-2 font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ef-focus)]",
			active && "bg-surface-raised text-ink shadow-[var(--ef-shadow-raised)]",
		);
	const { label, tabs } = VIEWS[kind];
	return (
		<nav aria-label={label} className="mb-5 flex w-max max-w-full gap-1 rounded-card bg-surface-2 p-1">
			{tabs.map((t) => (
				<Link
					key={t.view}
					href={t.href}
					aria-current={current === t.view ? "page" : undefined}
					className={tab(current === t.view)}
				>
					{t.label}
				</Link>
			))}
		</nav>
	);
}
