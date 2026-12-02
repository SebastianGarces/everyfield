import { Tag } from "@everyfield/ui/display";

export function OriginalBadge({ by }: { by: string }) {
	return (
		<Tag tone="blue" className="h-[22px] px-2 text-xs">
			{by} article
		</Tag>
	);
}
