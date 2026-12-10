import { organizationSeatOf } from "@/server/request-context";
import { requireActor } from "@/server/sign-in";
import {
	loadMergedDestination,
	loadPipelineBoard,
	loadPipelineChoices,
	loadPipelineGoals,
	loadPipelinePerson,
} from "../pipeline-mount";
import { Button, Card, StatePanel } from "@everyfield/ui/controls";
import type { RequestActor } from "@everyfield/domain/access";
import { dayText } from "@everyfield/contracts/common";
import Link from "next/link";
import { UserMultipleIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { LANDING_ROUTE } from "@everyfield/contracts/identity";
import { NotAvailable } from "../../access/AccessStates";
import { PIPELINE_PATH, queryFromSearch } from "./model";
import { PersonRecord } from "./PersonRecord";
import { PipelineScreen } from "./PipelineScreen";

export const pipelineMetadata: Metadata = { title: "Pipeline", robots: { index: false, follow: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

const refused = (
	<div className="py-12">
		<Card className="mx-auto max-w-[560px]">
			<NotAvailable scope="page" homeHref={LANDING_ROUTE} />
		</Card>
	</div>
);

export async function PipelinePage({ searchParams }: { searchParams: Search }) {
	const seat = organizationSeatOf(await requireActor(PIPELINE_PATH));
	if (!seat) return refused;
	const [board, goals] = await Promise.all([
		loadPipelineBoard(seat.authority, queryFromSearch(await searchParams)),
		loadPipelineGoals(seat.authority),
	]);
	if (board.status !== "ok") return refused;
	return <PipelineScreen initial={board.value} goals={goals.status === "ok" ? goals.value : null} />;
}

export async function PipelinePersonPage({ params }: { params: Promise<{ personId: string }> }) {
	const { personId } = await params;
	const seat = organizationSeatOf(await requireActor(`${PIPELINE_PATH}/${personId}`));
	if (!seat) return refused;
	const [record, choices] = await Promise.all([
		loadPipelinePerson(seat.authority, personId),
		loadPipelineChoices(seat.authority),
	]);
	if (record.status !== "ok") return (await mergedAway(seat.authority, personId)) ?? refused;
	if (choices.status !== "ok") return refused;
	return (
		<PersonRecord
			initial={record.value}
			stages={choices.value.stages}
			staff={choices.value.staff}
			organization={choices.value.organizationName}
		/>
	);
}

async function mergedAway(authority: RequestActor, personId: string) {
	const destination = await loadMergedDestination(authority, personId);
	if (destination.status !== "ok" || destination.value.status !== "merged") return null;
	const { destinationId, mergeId } = destination.value;
	const kept = await loadPipelinePerson(authority, destinationId);
	const survivor = kept.status === "ok" ? kept.value : null;
	const entry = survivor?.history.find((h) => h.kind === "merged" && h.mergeId === mergeId);
	const merge = entry?.kind === "merged" ? entry : null;
	return (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<StatePanel
					icon={UserMultipleIcon}
					title={
						survivor && merge
							? `${merge.merged} was merged into ${survivor.name}`
							: "This person was merged into another record"
					}
					headingLevel="h1"
					actions={
						<Button asChild variant="primary">
							<Link href={`${PIPELINE_PATH}/${destinationId}`}>
								{survivor ? `Open ${survivor.name}` : "Open the kept record"}
							</Link>
						</Button>
					}
				>
					{survivor && merge
						? `They became one record on ${dayText(merge.on)}. Their stage history, enrollments and conversations are on ${survivor.name}’s record. To undo the merge, open ${survivor.name} and choose Review Unmerge in History.`
						: "Their stage history, enrollments and conversations are on the record they were merged into. To undo the merge, open that record and choose Review Unmerge in History."}
				</StatePanel>
			</Card>
		</div>
	);
}
