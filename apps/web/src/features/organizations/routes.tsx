import { signIn } from "@/server/sign-in";
import type { Metadata } from "next";
import { Card } from "@everyfield/ui/controls";
import { NotAvailable } from "../access/AccessStates";
import {
	idsIn,
	namesFor,
	readSentInvitations,
	query,
	readHistory,
	readDiscoverySharing,
	readPipelineConsents,
	readOrganizationCodes,
	readPlantSharing,
	readSharedFoundations,
	receivedFor,
	ownResidencyLinks,
	scopeOf,
	subjectFacts,
	targetsFor,
	viewerOf,
} from "./mount";
import { pipelineAggregateAccessRequest } from "@everyfield/contracts/organizations";
import { receivedIds, withdrawnIds } from "./connection-reads";
import { organizationSeat } from "@/server/request-context";
import { ProductFrameLayout } from "@/features/shell/routes";
import { RealRespond, WithdrawnOrganizationRequest } from "./RealRespond";
import { RealSharing, type SharingPageData } from "./RealSharing";
import { sharingPrompts } from "../wiki/prompts.ts";

export const sharingMetadata: Metadata = { title: "Sharing and privacy", robots: { index: false, follow: false } };
export const respondMetadata: Metadata = { title: "Connection request", robots: { index: false, follow: false } };

export async function SharingPage() {
	const who = await viewerOf();
	if (who.kind === "signed_out") signIn("/settings/sharing");
	const refused = (
		<div className="py-12">
			<Card className="mx-auto max-w-[560px]">
				<NotAvailable scope="page" homeHref="/onboarding" />
			</Card>
		</div>
	);
	if (who.kind !== "viewer") return refused;
	const { mount: m, viewer } = who;
	const listed = viewer.kind !== "account";
	const [
		residencies,
		facts,
		targets,
		pipeline,
		aggregate,
		history,
		sent,
		received,
		sharing,
		discovery,
		foundations,
		prompts,
		codes,
	] = await Promise.all([
		ownResidencyLinks(),
		listed ? subjectFacts(m.db, viewer, null) : { revision: "0", zone: null },
		viewer.canManage ? targetsFor(m.db, viewer, new Set()) : Promise.resolve([]),
		readPipelineConsents(m.db, who.authority),
		viewer.kind === "sending_network" && viewer.selected.kind === "organization"
			? query(m, who.authority, viewer.selected, (tx, s, o) =>
					m.adapter["pipelineSharing.checkAggregateAccess"](
						tx,
						s,
						o,
						pipelineAggregateAccessRequest.parse({ network: viewer.selected }),
					),
				)
			: Promise.resolve(null),
		listed ? readHistory(m.db, who.authority, scopeOf(viewer)) : null,
		listed ? readSentInvitations(m.db, who.authority, viewer, scopeOf(viewer)) : { pending: [], withdrawn: [] },
		receivedFor(m, who.authority, viewer),
		listed ? readPlantSharing(m.db, who.authority) : {},
		listed ? readDiscoverySharing(m.db, who.authority) : {},
		listed ? readSharedFoundations(m.db, who.authority) : {},
		viewer.kind === "plant" ? sharingPrompts(who.authority) : [],
		viewer.selected.kind === "organization" && viewer.canManage
			? query(m, who.authority, viewer.selected, readOrganizationCodes)
			: null,
	]);
	if (!listed && residencies.length === 0) return refused;
	const { pending, withdrawn } = sent;
	const names = await namesFor(m.db, viewer, [
		...(history?.status === "available" ? idsIn(history) : []),
		...pending.map((p) => p.pair.organization.id),
		...received.flatMap(receivedIds),
		...withdrawn.flatMap(withdrawnIds),
	]);
	const data: SharingPageData = {
		kind: viewer.kind,
		canManage: viewer.canManage,
		zone: facts.zone,
		revision: facts.revision,
		names,
		targets,
		pipeline,
		aggregate: aggregate?.status === "ok" ? aggregate.value : null,
		residencies,
		connections: history ? { history, pending, received, sharing, discovery, foundations, withdrawn } : null,
		prompts,
		codes: codes?.status === "ok" && codes.value ? { ...codes.value, origin: m.origin } : null,
	};
	return <RealSharing data={data} />;
}

type Search = Promise<Record<string, string | string[] | undefined>>;
export async function RespondPage({ searchParams }: { searchParams: Search }) {
	const raw = (await searchParams).invitation;
	const seat = await organizationSeat();
	return (
		<RealRespond
			invitationId={typeof raw === "string" ? raw : null}
			withdrawnPage={
				seat ? (
					<ProductFrameLayout>
						<WithdrawnOrganizationRequest />
					</ProductFrameLayout>
				) : null
			}
		/>
	);
}
