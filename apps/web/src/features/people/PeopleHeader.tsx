import { PageHeader } from "@everyfield/ui/controls";
import type { ReactNode } from "react";

export function PeopleHeader({ actions }: { actions?: ReactNode }) {
	return (
		<PageHeader
			size="xl"
			title="People"
			subtitle="Everyone you have met, from first visit to leader."
			actions={actions}
		/>
	);
}
