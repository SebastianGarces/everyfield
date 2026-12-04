import { organizationSeatOf } from "@/server/request-context";
import { requireActor } from "@/server/sign-in";
import { pipelinePeopleRead } from "../pipeline-mount";
import { listOrganizationDuplicatePairs } from "@everyfield/domain/people";
import { Button, Card, StatePanel } from "@everyfield/ui/controls";
import Link from "next/link";
import type { Metadata } from "next";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { NotAvailable } from "../../access/AccessStates";
import { PIPELINE_PATH } from "../board/model";
import { DuplicatesScreen } from "./DuplicatesScreen";

export const duplicatesMetadata: Metadata = { title: "Possible duplicates", robots: { index: false, follow: false } };
const PATH = `${PIPELINE_PATH}/duplicates`;

export async function DuplicatesPage() {
	const seat = organizationSeatOf(await requireActor(PATH));
	const pairs = seat ? await pipelinePeopleRead(listOrganizationDuplicatePairs) : null;
	if (pairs?.status !== "ok")
		return (
			<div className="py-12">
				<Card className="mx-auto max-w-[560px]">
					<NotAvailable scope="page" homeHref={LANDING_ROUTE} />
				</Card>
			</div>
		);
	return <DuplicatesScreen pairs={pairs.value} />;
}

export const exportDeniedMetadata: Metadata = {
	title: "Export not available",
	robots: { index: false, follow: false },
};

export function ExportDeniedPage() {
	return (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<StatePanel
					tone="lock"
					title="You don’t have access to export the pipeline"
					headingLevel="h1"
					actions={
						<Button asChild variant="primary">
							<Link href={PIPELINE_PATH}>Back to the pipeline</Link>
						</Button>
					}
				>
					Only an Admin can download the pipeline. Ask one of your Admins if you need the file.
				</StatePanel>
			</Card>
		</div>
	);
}
