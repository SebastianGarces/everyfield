import type { ReactElement } from "react";
import type { OrganizationSeat } from "@/server/request-context";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { Card } from "@everyfield/ui/controls";
import { NotAvailable } from "../../access/AccessStates";

const refused = (
	<div className="py-12">
		<Card className="mx-auto max-w-[560px]">
			<NotAvailable scope="page" homeHref={LANDING_ROUTE} />
		</Card>
	</div>
);

export async function pipelinePage(
	seat: OrganizationSeat | null,
	render: (seat: OrganizationSeat) => Promise<ReactElement | null>,
) {
	if (!seat) return refused;
	return (await render(seat)) ?? refused;
}
